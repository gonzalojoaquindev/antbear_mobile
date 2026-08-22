import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuth } from '@/src/context/AuthContext';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { API_URL } from '@/src/config/apiConfig';
import { SharedBudgetsRepository } from '@/src/repositories/SharedBudgetsRepository';
import { SharedBudgetMembersRepository } from '@/src/repositories/SharedBudgetMembersRepository';
import { syncAllPending } from '@/src/services/sync/syncAllPending';
import { syncSharedBudgets } from '@/src/services/syncSharedBudgets';
import { syncSharedBudgetMembers } from '@/src/services/syncSharedBudgetMembers';
import { AccountingPeriod } from '@/src/utils/accountingPeriod';

export interface SharedBudgetMemberProgress {
    user_id: string;
    user_name: string | null;
    expected_amount: number | null;
    status: 'invited' | 'active' | 'declined';
    isMe: boolean;
    spent: number;
}

export interface SharedBudgetWithProgress {
    id: string;
    owner_id: string;
    name: string;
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
    target_amount: number;
    currency: string;
    notes: string | null;
    isOwner: boolean;
    members: SharedBudgetMemberProgress[];
    totalSpent: number;
    percentUsed: number;
    exceededBy: number;
    // false si no se pudo calcular el aporte de los demás (sin conexión) —
    // a diferencia de un presupuesto personal, esto no se puede inferir
    // solo con datos locales, el servidor tiene que cruzar a los miembros.
    progressAvailable: boolean;
}

// El "aporte" de cada miembro NO se marca a mano: se infiere de transacciones
// reales, igual que un presupuesto personal — pero cruzando a todos los
// miembros, lo que solo el servidor puede calcular (ver GET
// /shared-budgets/:id/progress). Por eso este hook, a diferencia de
// useLocalBudgets, necesita conexión para mostrar el aporte de los demás.
export function useLocalSharedBudgets(period: AccountingPeriod, periodYear: number, periodMonth: number) {

    const { user, session } = useAuth();
    const { isInternetReachable } = useNetworkStatus();

    const [sharedBudgets, setSharedBudgets] = useState<SharedBudgetWithProgress[]>([]);
    const [pendingInvites, setPendingInvites] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchProgress = useCallback(async (sharedBudgetId: string) => {
        const response = await fetch(
            `${API_URL}/shared-budgets/${sharedBudgetId}/progress?startDate=${encodeURIComponent(period.start.toISOString())}&endDate=${encodeURIComponent(period.end.toISOString())}`,
            { headers: { Authorization: `Bearer ${session}` } }
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ budget: any; members: any[] }>;
    }, [session, period.start, period.end]);

    const fetchSharedBudgets = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);

            if (!user?.id) {
                setSharedBudgets([]);
                setPendingInvites([]);
                return;
            }

            const budgets = await SharedBudgetsRepository.getAllByPeriod(periodYear, periodMonth) as any[];

            const withProgress: SharedBudgetWithProgress[] = await Promise.all(
                budgets.map(async (b) => {
                    const target = Number(b.target_amount ?? 0);
                    const base = {
                        ...b,
                        target_amount: target,
                        isOwner: b.owner_id === user.id,
                    };

                    if (!isInternetReachable) {
                        return { ...base, members: [], totalSpent: 0, percentUsed: 0, exceededBy: 0, progressAvailable: false };
                    }

                    try {
                        const { members } = await fetchProgress(b.id);
                        const memberViews: SharedBudgetMemberProgress[] = members
                            .filter((m: any) => m.member_status !== 'declined')
                            .map((m: any) => ({
                                user_id: m.user_id,
                                user_name: m.user_name,
                                expected_amount: m.expected_amount != null ? Number(m.expected_amount) : null,
                                status: m.member_status,
                                isMe: m.user_id === user.id,
                                spent: Number(m.spent ?? 0),
                            }));

                        const totalSpent = memberViews.reduce((sum, m) => sum + m.spent, 0);
                        const percentUsed = target > 0 ? Math.min(100, Math.round((totalSpent / target) * 1000) / 10) : 0;
                        const exceededBy = Math.max(0, totalSpent - target);

                        return { ...base, members: memberViews, totalSpent, percentUsed, exceededBy, progressAvailable: true };
                    } catch (progressErr) {
                        console.warn('⚠️ No se pudo calcular el progreso del presupuesto compartido', b.id, progressErr);
                        return { ...base, members: [], totalSpent: 0, percentUsed: 0, exceededBy: 0, progressAvailable: false };
                    }
                })
            );

            setSharedBudgets(withProgress);
            setPendingInvites(await SharedBudgetMembersRepository.getPendingInvites(user.id));

        } catch (err) {
            console.error('❌ Error loading shared budgets', err);
            setError('Error cargando presupuestos compartidos');
        } finally {
            setLoading(false);
        }
    }, [user?.id, periodYear, periodMonth, isInternetReachable, fetchProgress]);

    useEffect(() => {
        fetchSharedBudgets();
    }, [fetchSharedBudgets]);

    const isSyncingRef = useRef(false);

    useEffect(() => {
        if (!user?.id || !isInternetReachable || isSyncingRef.current) {
            return;
        }

        const synchronizePending = async () => {
            isSyncingRef.current = true;
            try {
                await syncAllPending();
                await fetchSharedBudgets();
            } catch (err) {
                console.warn('⚠️ Error sincronizando presupuestos compartidos al reconectar:', err);
            } finally {
                isSyncingRef.current = false;
            }
        };

        synchronizePending();
    }, [isInternetReachable, user?.id, fetchSharedBudgets]);

    const createSharedBudget = async (payload: {
        name: string;
        category_id?: string;
        subcategory_id?: string;
        origin_account_id?: string;
        target_amount: number;
        currency?: string;
        notes?: string;
        expected_amount?: number;
    }) => {
        if (!user?.id) {
            return { data: null, error: { message: 'Usuario no autenticado' } };
        }

        try {
            const id = await SharedBudgetsRepository.create({
                ...payload,
                owner_id: user.id,
                owner_name: user.name,
                owner_email: user.email,
                period_year: periodYear,
                period_month: periodMonth,
            });

            await fetchSharedBudgets();

            if (isInternetReachable) {
                syncSharedBudgets().catch((err) => console.warn('⚠️ Error sincronizando presupuesto compartido:', err));
            }

            return { data: id, error: null };
        } catch (err) {
            console.error('❌ Error creando presupuesto compartido', err);
            return { data: null, error: { message: 'Error creando presupuesto compartido' } };
        }
    };

    // Requiere conexión: la búsqueda del invitado por email pasa por el
    // backend, no hay forma de resolverla contra el SQLite local.
    const inviteMember = async (sharedBudgetId: string, email: string, expectedAmount?: number) => {
        if (!isInternetReachable) {
            return { error: { message: 'Necesitas conexión a internet para invitar' } };
        }

        try {
            const response = await fetch(`${API_URL}/shared-budget-members/invite`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${session}`,
                },
                body: JSON.stringify({ shared_budget_id: sharedBudgetId, email, expected_amount: expectedAmount }),
            });

            const data = await response.json();
            if (!response.ok) {
                return { error: { message: data.message || 'No se pudo enviar la invitación' } };
            }

            return { error: null, message: data.message as string };
        } catch (err: any) {
            return { error: { message: err?.message || 'Error de conexión' } };
        }
    };

    const respondToInvite = async (memberId: string, status: 'active' | 'declined') => {
        try {
            await SharedBudgetMembersRepository.respondToInvite(memberId, status);
            await fetchSharedBudgets();

            if (isInternetReachable) {
                syncSharedBudgetMembers().catch((err) => console.warn('⚠️ Error sincronizando membresía:', err));
            }

            return { error: null };
        } catch (err) {
            console.error('❌ Error respondiendo invitación', err);
            return { error: { message: 'Error respondiendo la invitación' } };
        }
    };

    const deleteSharedBudget = async (id: string) => {
        try {
            await SharedBudgetsRepository.softDelete(id);
            await fetchSharedBudgets();

            if (isInternetReachable) {
                syncSharedBudgets().catch((err) => console.warn('⚠️ Error sincronizando presupuesto compartido:', err));
            }

            return { error: null };
        } catch (err) {
            console.error('❌ Error eliminando presupuesto compartido', err);
            return { error: { message: 'Error eliminando presupuesto compartido' } };
        }
    };

    return {
        sharedBudgets,
        pendingInvites,
        loading,
        error,
        reload: fetchSharedBudgets,
        createSharedBudget,
        inviteMember,
        respondToInvite,
        deleteSharedBudget,
    };
}
