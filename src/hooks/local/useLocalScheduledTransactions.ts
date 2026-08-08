import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { ScheduledTransactionsRepository } from '@/src/repositories/ScheduledTransactionsRepository';
import { syncAllPending } from '@/src/services/sync/syncAllPending';
import { syncScheduledTransactions } from '@/src/services/syncScheduledTransactions';
import { syncScheduledTransactionNotifications } from '@/src/services/notifications/scheduledTransactionNotifications';

export function useLocalScheduledTransactions() {

    const { user } = useAuth();
    const { isInternetReachable } = useNetworkStatus();
    const [scheduledTransactions, setScheduledTransactions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchScheduledTransactions = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            if (!user?.id) {
                setScheduledTransactions([]);
                return;
            }

            const rows = await ScheduledTransactionsRepository.getAll(user.id);
            setScheduledTransactions(rows as any[]);

            // No se espera: no debe demorar la carga en pantalla, y ya
            // maneja sus propios errores internamente.
            syncScheduledTransactionNotifications(rows as any[]);

        } catch (err) {
            console.error('❌ Error loading scheduled transactions', err);
            setError('Error cargando transacciones programadas');
            setScheduledTransactions([]);
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        fetchScheduledTransactions();
    }, [fetchScheduledTransactions]);

    const isSyncingRef = useRef(false);

    useEffect(() => {
        if (!user?.id || !isInternetReachable || isSyncingRef.current) {
            return;
        }

        const synchronizePending = async () => {
            isSyncingRef.current = true;
            try {
                await syncAllPending();
                await fetchScheduledTransactions();
            } catch (err) {
                console.warn('⚠️ Error sincronizando pendientes al reconectar:', err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        synchronizePending();
    }, [isInternetReachable, user?.id, fetchScheduledTransactions]);

    const createScheduledTransaction =
        async (payload: {
            planned_id: string;
            repetition?: number;
            planned_date: string;
            title?: string;
            notes?: string;
            executed?: boolean;
            execution_date?: string;
            status?: string;
            real_amount?: number;
            real_date?: string;
        }) => {
            try {
                const id = await ScheduledTransactionsRepository.create(payload);
                await fetchScheduledTransactions();

                // Sincronizar si hay internet, sin bloquear la UI
                if (isInternetReachable) {
                    syncScheduledTransactions()
                        .then(() => console.log('✅ Sincronización de transacción programada completada'))
                        .catch((syncErr) => console.warn('⚠️ Error en sincronización automática:', syncErr));
                }

                return {
                    data: id,
                    error: null
                };
            } catch (err) {
                console.error('❌ Error creating scheduled transaction', err);
                return {
                    data: null,
                    error: {
                        message: 'Error creando transacción programada'
                    }
                };
            }
        };

    const updateScheduledTransaction =
        async (
            id: string,
            payload: {
                planned_id: string;
                repetition?: number;
                title?: string;
                notes?: string;
                executed?: boolean;
                execution_date?: string;
                status?: string;

            }
        ) => {
            try {
                await ScheduledTransactionsRepository.update(id, payload);
                await fetchScheduledTransactions();

                // Sincronizar si hay internet, sin bloquear la UI
                if (isInternetReachable) {
                    syncScheduledTransactions()
                        .then(() => console.log('✅ Sincronización de actualización completada'))
                        .catch((syncErr) => console.warn('⚠️ Error en sincronización automática:', syncErr));
                }

                return {
                    data: true,
                    error: null
                };
            } catch (err) {
                console.error('❌ Error updating scheduled transaction', err);
                return {
                    data: null,
                    error: {
                        message: 'Error actualizando transacción programada'
                    }
                };
            }
        };

    const deleteScheduledTransaction =
        async (id: string) => {
            try {
                await ScheduledTransactionsRepository.softDelete(id);
                await fetchScheduledTransactions();

                // Sin bloquear la UI
                if (isInternetReachable) {
                    syncAllPending()
                        .then(() => console.log('✅ Sincronización automática completada tras eliminar scheduled transaction'))
                        .catch((syncErr) => console.warn('⚠️ Error en sincronización automática tras eliminar scheduled transaction:', syncErr));
                }

                return {
                    error: null
                };
            } catch (err) {
                console.error('❌ Error deleting scheduled transaction', err);
                return {
                    error: {
                        message: 'Error eliminando transacción programada'
                    }
                };
            }
        };

    return {
        scheduledTransactions,
        loading,
        error,
        fetchScheduledTransactions,
        reload: fetchScheduledTransactions,
        createScheduledTransaction,
        updateScheduledTransaction,
        deleteScheduledTransaction
    };
}
