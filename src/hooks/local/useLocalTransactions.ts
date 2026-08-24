// src/hooks/useLocalTransactions.ts

import { useState, useEffect, useCallback, useRef } from 'react';
import * as Crypto from 'expo-crypto';
import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';

import { db } from '@/src/database/db';
import { PlannedTransactionsRepository } from '@/src/repositories/PlannedTransactionsRepository';
import { PersonalAccountsRepository } from '@/src/repositories/PersonalAccountsRepository';
import { syncTransactions } from '@/src/services/syncTransactions';
import { syncAllPending } from '@/src/services/sync/syncAllPending';

// Códigos de transaction_types cuyo efecto sobre personal_accounts.debit se
// aplica al crear una transacción real (ver comentario en createTransaction).
const EXPENSE_CODE = 'GCD';
const INCOME_CODE = 'IDD';
const TRANSFER_CODE = 'TEC';

type Filters = {
    type_id?: string;

    origin_account_id?: string;
    limit?: number;
};

// Aplica (direction=1) o revierte (direction=-1) el efecto de una transacción
// sobre el saldo real (debit) de las cuentas involucradas. Usada tanto al
// crear una transacción como al editar/revertir una cuota ya pagada, para
// que el cálculo de saldo nunca pueda desincronizarse entre esos flujos.
async function applyBalanceEffect(
    payload: { type_id: string; amount: number; origin_account_id?: string | null; destination_account_id?: string | null },
    direction: 1 | -1
) {
    const amount = (Number(payload.amount) || 0) * direction;

    const typeRow = await db.getFirstAsync<{ code: string }>(
        'SELECT code FROM system_types WHERE id = ?',
        [payload.type_id]
    );
    const typeCode = typeRow?.code;

    if (typeCode === EXPENSE_CODE) {
        if (payload.origin_account_id) {
            await PersonalAccountsRepository.adjustDebit(payload.origin_account_id, -amount);
        }
    } else if (typeCode === INCOME_CODE) {
        const incomeAccountId = payload.origin_account_id || payload.destination_account_id;
        if (incomeAccountId) {
            await PersonalAccountsRepository.adjustDebit(incomeAccountId, amount);
        }
    } else if (typeCode === TRANSFER_CODE) {
        if (payload.origin_account_id) {
            await PersonalAccountsRepository.adjustDebit(payload.origin_account_id, -amount);
        }
        if (payload.destination_account_id) {
            await PersonalAccountsRepository.adjustDebit(payload.destination_account_id, amount);
        }
    }
}

export function useLocalTransactions(
    filters: Filters = {}
) {

    const { user } = useAuth();
    const { isInternetReachable } = useNetworkStatus();
    const [transactions, setTransactions] = useState<any[]>([]);
    const [transactionTypes, setTransactionTypes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    /* =====================================================
       LOAD FROM SQLITE
    ===================================================== */

    const fetchTransactions = useCallback(async () => {

        try {
            setLoading(true);
            setError(null);
            const conditions: string[] = [
                't.deleted_at IS NULL'
            ];

            const params: any[] = [];
            if (filters.type_id) {
                conditions.push('t.type_id = ?');
                params.push(filters.type_id);
            }

            if (filters.origin_account_id) {
                conditions.push('t.origin_account_id = ?');
                params.push(filters.origin_account_id);
            }

            if (!user?.id) {
                setTransactions([]);
                return;
            }

            conditions.push('t.user_id = ?');
            params.push(user.id);

            const limit = filters.limit || 10;
            params.push(limit);

            const query = `
                SELECT
                    t.*,
                    tt.name AS type_name,
                    tt.code AS type_code,
                    pa.name AS origin_account_name,
                    cat.name AS category_name,
                    cat.icon AS category_icon,
                    cat.color AS category_color,
                    subcat.id AS subcategory_id,
                    subcat.name AS subcategory_name,
                    subcat.icon AS subcategory_icon,
                    ben.name AS benefited_name

                FROM transactions t
                LEFT JOIN system_types tt
                    ON tt.id = t.type_id
                LEFT JOIN personal_accounts pa
                    ON pa.id = t.origin_account_id
                LEFT JOIN categories cat
                    ON cat.id = t.category_id
                LEFT JOIN subcategories subcat
                    ON subcat.id = t.subcategory_id
                LEFT JOIN benefited ben
                    ON ben.id = t.benefited_id
                WHERE ${conditions.join(' AND ')}
                ORDER BY datetime(t.execution_date) DESC
                LIMIT ?
      `;

            const rows = await db.getAllAsync(
                query,
                params
            );

            setTransactions(rows as any[]);
            /*    console.log('✅ Transacciones cargadas', rows); */

        } catch (err) {
            console.error('❌ Error loading transactions', err);
            setError('Error cargando transacciones');
        } finally {
            setLoading(false);
        }

    }, [JSON.stringify(filters), user?.id]);

    /* =====================================================
       INITIAL LOAD
    ===================================================== */

    useEffect(() => {
        fetchTransactions();
        fetchTransactionTypes();
    }, [fetchTransactions]);

    const isSyncingRef = useRef(false);

    useEffect(() => {
        if (!user?.id || !isInternetReachable || isSyncingRef.current) {
            return;
        }

        const synchronizePending = async () => {
            isSyncingRef.current = true;
            try {
                await syncAllPending();
                await fetchTransactions();
            } catch (err) {
                console.warn('⚠️ Error sincronizando transacciones pendientes al reconectar:', err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        synchronizePending();
    }, [isInternetReachable, user?.id, fetchTransactions]);

    /* =====================================================
       CREATE
    ===================================================== */

    const createTransaction = async (
        payload: any
    ) => {
        try {
            if (!user?.id) {
                return {
                    data: null,
                    error: {
                        message: 'Usuario no autenticado'
                    }
                };
            }

            console.log('Creando transacción con payload: ', payload);
            // payload.id: permite que el caller (ej. confirmar un movimiento
            // importado de la bandeja de Fintoc) conozca el id de antemano
            // para vincularlo sin depender del shape de retorno. Ningún otro
            // caller pasa este campo hoy, así que no cambia nada existente.
            const id = payload.id || Crypto.randomUUID();
            const amount = Number(payload.amount) || 0;

            await db.execAsync('BEGIN');
            try {
                await db.runAsync(
                    `
        INSERT INTO transactions (
          id,
          type_id,
          origin_account_id,
          destination_account_id,
          category_id,
          subcategory_id,
          benefited_id,
          user_id,
          amount,
          title,
          notes,
          execution_date,
          currency_id,
          scheduled_id,
          scheduled,
          sync_status,
          sync_action,
          created_at,
          updated_at
        )
        VALUES (
  ?, ?, ?, ?, ?, ?, ?, ?,
  ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
)
        `,
                    [
                        id,
                        payload.type_id,
                        payload.origin_account_id,
                        payload.destination_account_id || null,
                        payload.category_id || null,
                        payload.subcategory_id || null,
                        payload.benefited_id || null,
                        user.id,
                        amount,
                        payload.title || null,
                        payload.notes || null,
                        payload.execution_date || new Date().toISOString(),
                        payload.currency_id || 'd78be6db-39d2-4ca5-9ce6-3b793313f083',
                        payload.scheduled_id || null,
                        payload.scheduled ? 1 : 0,
                        'pending',
                        'create',
                        new Date().toISOString(),
                        new Date().toISOString(),
                    ]
                );

                // Reflejar el efecto de la transacción en el saldo real (debit) de
                // las cuentas involucradas: gasto resta de origen, ingreso suma a
                // la cuenta que recibe el dinero, transferencia resta de origen y
                // suma a destino.
                //
                // Para ingresos, distintos flujos guardan la cuenta que recibe el
                // dinero en campos distintos: NewTransactionForm la guarda en
                // destination_account_id, mientras que MarkPaidModal (al marcar una
                // cuota planificada como pagada) siempre usa origin_account_id sin
                // importar el tipo. Por eso se toma el que esté presente.
                await applyBalanceEffect(payload, 1);

                await db.execAsync('COMMIT');
            } catch (err) {
                await db.execAsync('ROLLBACK');
                throw err;
            }

            await fetchTransactions();

            // Sincronizar si hay internet
            if (isInternetReachable) {
                try {
                    await syncTransactions();
                    console.log('✅ Sincronización de transacción completada');
                } catch (syncErr) {
                    console.warn('⚠️ Error en sincronización automática:', syncErr);
                    // No fallar la creación si falla la sync
                }
            }

            return {
                data: true,
                error: null
            };

        } catch (err) {
            console.error('❌ Error creando la transaccion', err);
            return {
                data: null,
                error: { message: 'Error creando transacción' }
            };

        }

    };

    /* =====================================================
       UPDATE
    ===================================================== */

    const updateTransaction = async (
        id: string,
        payload: any
    ) => {

        try {

            await db.runAsync(
                `
        UPDATE transactions
        SET
          type_id = ?,
          origin_account_id = ?,
          destination_account_id = ?,
          subcategory_id = ?,
          amount = ?,
          title = ?,
          notes = ?,
          execution_date = ?,
          currency_id = ?,
          sync_status = ?,
          sync_action = ?,
          updated_at = ?
        WHERE id = ?
        `,
                [
                    payload.type_id,
                    payload.origin_account_id,
                    payload.destination_account_id || null,
                    payload.subcategory_id || null,
                    payload.amount || 0,
                    payload.title || null,
                    payload.notes || null,
                    payload.execution_date || new Date().toISOString(),
                    payload.currency_id || 'CLP',
                    'pending',
                    'update',
                    new Date().toISOString(),
                    id
                ]
            );

            await fetchTransactions();

            if (isInternetReachable) {
                try {
                    await syncAllPending();
                    console.log('✅ Sincronización automática completada tras actualizar transacción');
                } catch (syncErr) {
                    console.warn('⚠️ Error en sincronización automática tras actualizar transacción:', syncErr);
                }
            }

            return {
                data: true,
                error: null
            };

        } catch (err) {

            console.error(
                '❌ Error updating transaction',
                err
            );

            return {
                data: null,
                error: {
                    message:
                        'Error actualizando transacción'
                }
            };

        }

    };

    /* =====================================================
       DELETE
    ===================================================== */

    const deleteTransaction = async (
        id: string
    ) => {

        try {

            await db.runAsync(
                `
        UPDATE transactions
        SET
          deleted_at = ?,
          sync_status = ?,
          sync_action = ?
        WHERE id = ?
        `,
                [
                    new Date().toISOString(),
                    'pending',
                    'delete',
                    id
                ]
            );

            await fetchTransactions();

            if (isInternetReachable) {
                try {
                    await syncAllPending();
                    console.log('✅ Sincronización automática completada tras eliminar transacción');
                } catch (syncErr) {
                    console.warn('⚠️ Error en sincronización automática tras eliminar transacción:', syncErr);
                }
            }

            return {
                error: null
            };

        } catch (err) {

            console.error(
                '❌ Error deleting transaction',
                err
            );

            return {
                error: {
                    message:
                        'Error eliminando transacción'
                }
            };

        }

    };

    /* =====================================================
       CUOTAS PAGADAS: EDITAR / REVERTIR
    ===================================================== */

    const getTransactionByScheduledId = async (scheduledId: string) => {
        return await db.getFirstAsync<any>(
            'SELECT * FROM transactions WHERE scheduled_id = ? AND deleted_at IS NULL',
            [scheduledId]
        );
    };

    const revertPaidTransaction = async (scheduledId: string) => {
        try {
            const existing = await getTransactionByScheduledId(scheduledId);

            if (!existing) {
                return {
                    data: null,
                    error: { message: 'No se encontró la transacción registrada para esta cuota' }
                };
            }

            await db.execAsync('BEGIN');
            try {
                await applyBalanceEffect(existing, -1);

                await db.runAsync(
                    `
        UPDATE transactions
        SET
          deleted_at = ?,
          sync_status = ?,
          sync_action = ?,
          updated_at = ?
        WHERE id = ?
        `,
                    [
                        new Date().toISOString(),
                        'pending',
                        'delete',
                        new Date().toISOString(),
                        existing.id
                    ]
                );

                await db.execAsync('COMMIT');
            } catch (err) {
                await db.execAsync('ROLLBACK');
                throw err;
            }

            await fetchTransactions();

            if (isInternetReachable) {
                try {
                    await syncAllPending();
                    console.log('✅ Sincronización automática completada tras revertir transacción');
                } catch (syncErr) {
                    console.warn('⚠️ Error en sincronización automática tras revertir transacción:', syncErr);
                }
            }

            // transactionId: para que el llamador (planning.tsx) sepa qué
            // transacción se revirtió y pueda encontrar TODAS las cuotas que
            // apuntaban a ella (settled_transaction_id) en el caso de un
            // "pago total" que cubría varias — no solo la que se le pasó.
            return { data: true, error: null, transactionId: existing.id };

        } catch (err) {
            console.error('❌ Error revirtiendo transacción', err);
            return {
                data: null,
                error: { message: 'Error revirtiendo transacción' }
            };
        }
    };

    const updatePaidScheduledTransaction = async (
        scheduledId: string,
        payload: any
    ) => {
        try {
            const existing = await getTransactionByScheduledId(scheduledId);

            if (!existing) {
                return {
                    data: null,
                    error: { message: 'No se encontró la transacción registrada para esta cuota' }
                };
            }

            const amount = Number(payload.amount) || 0;

            await db.execAsync('BEGIN');
            try {
                await applyBalanceEffect(existing, -1);
                await applyBalanceEffect({ ...payload, amount }, 1);

                await db.runAsync(
                    `
        UPDATE transactions
        SET
          type_id = ?,
          origin_account_id = ?,
          destination_account_id = ?,
          category_id = ?,
          subcategory_id = ?,
          benefited_id = ?,
          amount = ?,
          title = ?,
          notes = ?,
          execution_date = ?,
          sync_status = ?,
          sync_action = ?,
          updated_at = ?
        WHERE id = ?
        `,
                    [
                        payload.type_id,
                        payload.origin_account_id || null,
                        payload.destination_account_id || null,
                        payload.category_id || null,
                        payload.subcategory_id || null,
                        payload.benefited_id || null,
                        amount,
                        payload.title || null,
                        payload.notes || null,
                        payload.execution_date || new Date().toISOString(),
                        'pending',
                        'update',
                        new Date().toISOString(),
                        existing.id
                    ]
                );

                await db.execAsync('COMMIT');
            } catch (err) {
                await db.execAsync('ROLLBACK');
                throw err;
            }

            await fetchTransactions();

            if (isInternetReachable) {
                try {
                    await syncAllPending();
                    console.log('✅ Sincronización automática completada tras editar transacción de cuota pagada');
                } catch (syncErr) {
                    console.warn('⚠️ Error en sincronización automática tras editar transacción de cuota pagada:', syncErr);
                }
            }

            return { data: true, error: null };

        } catch (err) {
            console.error('❌ Error editando transacción de cuota pagada', err);
            return {
                data: null,
                error: { message: 'Error editando cuota pagada' }
            };
        }
    };

    const fetchTransactionTypes = useCallback(
        async () => {
            try {
                const data =
                    await PlannedTransactionsRepository.fetchTransactionTypes();
                setTransactionTypes(data as any[]);
            } catch (err) {

                console.error(
                    '❌ Error loading TYPOS transactions',
                    err
                );

                setError(
                    'Error cargando tipos de transacciones '
                );

            } finally {
                setLoading(false);
            }
        }, []);



    return {

        transactions,
        transactionTypes,
        loading,
        error,

        fetchTransactions,
        reload: fetchTransactions,

        createTransaction,
        updateTransaction,
        deleteTransaction,

        getTransactionByScheduledId,
        revertPaidTransaction,
        updatePaidScheduledTransaction,
    };
}