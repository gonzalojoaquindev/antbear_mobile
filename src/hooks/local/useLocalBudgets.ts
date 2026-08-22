import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { BudgetsRepository } from '@/src/repositories/BudgetsRepository';
import { syncAllPending } from '@/src/services/sync/syncAllPending';
import { syncBudgets } from '@/src/services/syncBudgets';
import { AccountingPeriod } from '@/src/utils/accountingPeriod';

const WARNING_THRESHOLD = 80;

export type BudgetStatus = 'ok' | 'warning' | 'exceeded';

export interface BudgetWithProgress {
    id: string;
    user_id: string | null;
    category_id: string | null;
    category_name: string | null;
    category_icon: string | null;
    category_color: string | null;
    subcategory_id: string | null;
    subcategory_name: string | null;
    subcategory_icon: string | null;
    origin_account_id: string | null;
    origin_account_name: string | null;
    period_year: number;
    period_month: number;
    amount: number;
    notes: string | null;
    spent: number;
    remaining: number;
    percentUsed: number;
    status: BudgetStatus;
}

function resolveStatus(percentUsed: number): BudgetStatus {
    if (percentUsed > 100) return 'exceeded';
    if (percentUsed >= WARNING_THRESHOLD) return 'warning';
    return 'ok';
}

// Combina los presupuestos del período con el gasto real por categoría
// (sumado desde `transactions`) para calcular avance, restante/excedido y
// estado. Sigue el mismo shape que el resto de hooks useLocal*: sin
// reactividad automática, hay que llamar reload() tras cada mutación.
export function useLocalBudgets(period: AccountingPeriod, periodYear: number, periodMonth: number) {

    const { user } = useAuth();
    const { isInternetReachable } = useNetworkStatus();

    const [budgets, setBudgets] = useState<BudgetWithProgress[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchBudgets = useCallback(async () => {

        try {
            setLoading(true);
            setError(null);

            if (!user?.id) {
                setBudgets([]);
                return;
            }

            const rows = await BudgetsRepository.getAllByPeriod(user.id, periodYear, periodMonth) as any[];

            // Cada presupuesto puede calzar por una regla distinta
            // (subcategoría vs. categoría, con o sin cuenta de origen), así
            // que el gasto se calcula uno por uno en vez de con una sola
            // consulta agregada para todos.
            const withProgress: BudgetWithProgress[] = await Promise.all(
                rows.map(async (b) => {
                    const amount = Number(b.amount ?? 0);
                    const spent = await BudgetsRepository.getSpentForBudget(
                        user.id,
                        { category_id: b.category_id, subcategory_id: b.subcategory_id, origin_account_id: b.origin_account_id },
                        period.start.toISOString(),
                        period.end.toISOString()
                    );
                    const percentUsed = amount > 0 ? Math.round((spent / amount) * 1000) / 10 : 0;

                    return {
                        ...b,
                        amount,
                        spent,
                        remaining: amount - spent,
                        percentUsed,
                        status: resolveStatus(percentUsed),
                    };
                })
            );

            setBudgets(withProgress);

        } catch (err) {
            console.error('❌ Error loading budgets', err);
            setError('Error cargando presupuestos');
        } finally {
            setLoading(false);
        }

    }, [user?.id, periodYear, periodMonth, period.start, period.end]);

    useEffect(() => {
        fetchBudgets();
    }, [fetchBudgets]);

    const isSyncingRef = useRef(false);

    useEffect(() => {
        if (!user?.id || !isInternetReachable || isSyncingRef.current) {
            return;
        }

        const synchronizePending = async () => {
            isSyncingRef.current = true;
            try {
                await syncAllPending();
                await fetchBudgets();
            } catch (err) {
                console.warn('⚠️ Error sincronizando presupuestos pendientes al reconectar:', err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        synchronizePending();
    }, [isInternetReachable, user?.id, fetchBudgets]);

    const createBudget = async (payload: { category_id: string; subcategory_id?: string; origin_account_id?: string; amount: number; notes?: string }) => {
        if (!user?.id) {
            return { data: null, error: { message: 'Usuario no autenticado' } };
        }

        try {
            const id = await BudgetsRepository.create({
                ...payload,
                user_id: user.id,
                period_year: periodYear,
                period_month: periodMonth,
            });

            await fetchBudgets();

            if (isInternetReachable) {
                syncBudgets().catch((syncErr) => console.warn('⚠️ Error en sincronización automática de presupuestos:', syncErr));
            }

            return { data: id, error: null };
        } catch (err) {
            console.error('❌ Error creating budget', err);
            return { data: null, error: { message: 'Error creando presupuesto' } };
        }
    };

    const updateBudget = async (id: string, payload: { category_id: string; subcategory_id?: string; origin_account_id?: string; amount: number; notes?: string }) => {
        try {
            await BudgetsRepository.update(id, {
                ...payload,
                period_year: periodYear,
                period_month: periodMonth,
            });

            await fetchBudgets();

            if (isInternetReachable) {
                syncBudgets().catch((syncErr) => console.warn('⚠️ Error en sincronización automática de presupuestos:', syncErr));
            }

            return { data: true, error: null };
        } catch (err) {
            console.error('❌ Error updating budget', err);
            return { data: null, error: { message: 'Error actualizando presupuesto' } };
        }
    };

    const deleteBudget = async (id: string) => {
        try {
            await BudgetsRepository.softDelete(id);
            await fetchBudgets();

            if (isInternetReachable) {
                syncBudgets().catch((syncErr) => console.warn('⚠️ Error en sincronización automática de presupuestos:', syncErr));
            }

            return { error: null };
        } catch (err) {
            console.error('❌ Error deleting budget', err);
            return { error: { message: 'Error eliminando presupuesto' } };
        }
    };

    const totals = budgets.reduce(
        (acc, b) => {
            acc.budgeted += b.amount;
            acc.spent += b.spent;
            return acc;
        },
        { budgeted: 0, spent: 0 }
    );

    return {
        budgets,
        loading,
        error,
        reload: fetchBudgets,
        createBudget,
        updateBudget,
        deleteBudget,
        totals: {
            ...totals,
            available: totals.budgeted - totals.spent,
        },
    };
}
