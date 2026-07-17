// src/hooks/useLocalTransactions.ts

import { useState, useEffect, useCallback, useRef } from 'react';
import * as Crypto from 'expo-crypto';
import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';

import { db } from '@/src/database/db';
import { PlannedTransactionsRepository } from '@/src/repositories/PlannedTransactionsRepository';
import { syncTransactions } from '@/src/services/syncTransactions';
import { syncAllPending } from '@/src/services/sync/syncAllPending';

type Filters = {
    type_id?: string;

    origin_account_id?: string;
    limit?: number;
};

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
            const id = Crypto.randomUUID();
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
                    payload.amount || 0,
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
    };
}