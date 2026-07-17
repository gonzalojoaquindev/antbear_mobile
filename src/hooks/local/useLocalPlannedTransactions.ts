import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { PlannedTransactionsRepository } from '@/src/repositories/PlannedTransactionsRepository';
import { ScheduledTransactionsRepository } from '@/src/repositories/ScheduledTransactionsRepository';
import { createPlannedTransactionOffline } from '@/src/services/plannedTransactions/createPlannedTransactionsOffline';
import { syncAllPending } from '@/src/services/sync/syncAllPending';
import { syncPlannedTransactions } from '@/src/services/syncPlannedTransactions';
import { syncScheduledTransactions } from '@/src/services/syncScheduledTransactions';

export function useLocalPlannedTransactions() {

    const { user } = useAuth();
    const { isInternetReachable } = useNetworkStatus();
    const [plannedTransactions, setPlannedTransactions] = useState<any[]>([]);
    const [plannedTransactionTypes, setPlannedTransactionTypes] = useState<any[]>([]);
    const [transactionTypes, setTransactionTypes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    /* =====================================================
       FETCH
    ===================================================== */

    const fetchPlannedTransactions =
        useCallback(async () => {

            try {

                setLoading(true);
                setError(null);

                if (!user?.id) {
                    setPlannedTransactions([]);
                    return;
                }

                const rows =
                    await PlannedTransactionsRepository.getAll(user.id);

                setPlannedTransactions(rows as any[]);

            } catch (err) {

                console.error(
                    '❌ Error loading planned transactions',
                    err
                );

                setError(
                    'Error cargando transacciones planificadas'
                );

            } finally {

                setLoading(false);

            }

        }, [user?.id]);

    /* =====================================================
       INITIAL LOAD
    ===================================================== */

    useEffect(() => {

        fetchPlannedTransactions();
        fetchPlannedTransactionTypes();
        fetchTransactionTypes();

    }, [fetchPlannedTransactions]);

    const isSyncingRef = useRef(false);

    useEffect(() => {
        if (!user?.id || !isInternetReachable || isSyncingRef.current) {
            return;
        }

        const synchronizePending = async () => {
            isSyncingRef.current = true;
            try {
                await syncAllPending();
                await fetchPlannedTransactions();
            } catch (err) {
                console.warn('⚠️ Error sincronizando pendientes al reconectar:', err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        synchronizePending();
    }, [isInternetReachable, user?.id, fetchPlannedTransactions]);

    /* =====================================================
       CREATE
    ===================================================== */

    const createPlannedTransaction =
        async (payload: any) => {
            if (!user?.id) {
                return {
                    data: null,
                    error: {
                        message: 'Usuario no autenticado'
                    }
                };
            }

            try {
                console.log('Creando transacción planificada:',
                    payload
                );
                const id = await createPlannedTransactionOffline({ ...payload, user_id: user.id });

                await fetchPlannedTransactions();

                // Sincronizar si hay internet
                if (isInternetReachable) {
                    try {
                        await syncPlannedTransactions();
                        await syncScheduledTransactions();
                        console.log('✅ Sincronización automática completada');
                    } catch (syncErr) {
                        console.warn('⚠️ Error en sincronización automática:', syncErr);
                        // No fallar la creación si falla la sync
                    }
                }

                return {
                    data: id,
                    error: null
                };

            } catch (err) {

                console.error(
                    '❌ Error creating planned transacción planificada',
                    err
                );

                return {
                    data: null,
                    error: {
                        message:
                            'Error creando transacción planificada'
                    }
                };

            }

        };

    /* =====================================================
       UPDATE
    ===================================================== */

    const updatePlannedTransaction =
        async (
            id: string,
            payload: any
        ) => {

            if (!user?.id) {
                return {
                    data: null,
                    error: {
                        message: 'Usuario no autenticado'
                    }
                };
            }

            try {

                await PlannedTransactionsRepository.update(
                    id,
                    {
                        ...payload,
                        user_id: user.id
                    }
                );

                await fetchPlannedTransactions();

                if (isInternetReachable) {
                    try {
                        await syncAllPending();
                        console.log('✅ Sincronización automática completada tras actualizar planned transaction');
                    } catch (syncErr) {
                        console.warn('⚠️ Error en sincronización automática tras actualizar planned transaction:', syncErr);
                    }
                }

                return {
                    data: true,
                    error: null
                };

            } catch (err) {

                console.error(
                    '❌ Error updating planned transaction',
                    err
                );

                return {
                    data: null,
                    error: {
                        message:
                            'Error actualizando transacción planificada'
                    }
                };

            }

        };

    /* =====================================================
       DELETE
    ===================================================== */

    const deletePlannedTransaction =
        async (id: string) => {

            try {
                await PlannedTransactionsRepository.softDelete(id);
                await ScheduledTransactionsRepository.softDeleteByPlannedId(id);
                await fetchPlannedTransactions();

                if (isInternetReachable) {
                    try {
                        await syncAllPending();
                        console.log('✅ Sincronización automática completada tras eliminar planned transaction');
                    } catch (syncErr) {
                        console.warn('⚠️ Error en sincronización automática tras eliminar planned transaction:', syncErr);
                    }
                }

                return {
                    error: null
                };
            } catch (err) {
                console.error(
                    '❌ Error deleting planned transaction',
                    err
                );
                return {
                    error: {
                        message:
                            'Error eliminando transacción planificada'
                    }
                };

            }

        };

    /* =====================================================
       FETCH PLANNED TRANSACTION TYPES
    ===================================================== */
    const fetchPlannedTransactionTypes = useCallback(
        async () => {
            try {
                const data =
                    await PlannedTransactionsRepository.fetchPlannedTypes();
                setPlannedTransactionTypes(data as any[]);
            } catch (err) {

                console.error(
                    '❌ Error loading TYPOS planned transactions',
                    err
                );

                setError(
                    'Error cargando tipos de transacciones planificadas'
                );

            } finally {
                setLoading(false);
            }
        }, []);

    /* =====================================================
   FETCH  TRANSACTION TYPES
===================================================== */
    const fetchTransactionTypes = useCallback(
        async () => {
            try {
                const data =
                    await PlannedTransactionsRepository.fetchTransactionTypes();
                setTransactionTypes(data as any[]);
            } catch (err) {

                console.error(
                    '❌ Error loading TYPOS planned transactions',
                    err
                );

                setError(
                    'Error cargando tipos de transacciones planificadas'
                );

            } finally {
                setLoading(false);
            }
        }, []);
    /* =====================================================
       RETURN
    ===================================================== */

    return {

        plannedTransactions,
        plannedTransactionTypes,
        transactionTypes,

        loading,
        error,

        fetchPlannedTransactions,
        reload: fetchPlannedTransactions,

        createPlannedTransaction,
        updatePlannedTransaction,
        deletePlannedTransaction,

    };

}