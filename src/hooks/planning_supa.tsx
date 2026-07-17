import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../context/AuthContext';

const PLAN_SELECT = `
  *,
  subcategory:subcategories(id,name,icon),
  category:categories(id,name,icon,color),
  benefited:benefited(id,name,type),
  type_transaction:transactions_type(id,name),
  type_planned:planned_transactions_type(id,name)
`;

export function usePlanning() {
    const { user } = useAuth();
    const [planned, setPlanned] = useState<any[]>([]);
    const [scheduled, setScheduled] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchPlanned = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        const { data, error: err } = await supabase
            .from('planned_transactions')
            .select(PLAN_SELECT)
            .eq('user_id', user.id)
            .is('deleted_at', null)
            .order('created_at', { ascending: false });
        if (err) setError(err.message);
        else setPlanned(data || []);
        setLoading(false);
    }, [user]);

    const fetchScheduled = useCallback(async () => {
        if (!user) return;
        const { data } = await supabase
            .from('scheduled_transactions')
            .select(`*, planned:planned_transactions(id,description,type,category:categories(name,color,icon)), real_transaction:transactions(id,amount,date)`)
            .eq('user_id', user.id)
            .order('planned_date', { ascending: true });
        setScheduled(data || []);
    }, [user]);

    useEffect(() => { fetchPlanned(); fetchScheduled(); }, [fetchPlanned, fetchScheduled]);

    // Generate scheduled entries from a plan
    const generateScheduled = async (plan: any) => {
        if (!plan?.id) return;
        const amount = parseFloat(plan.expense ?? plan.income ?? plan.amount ?? 0) || 0;
        const repeatInterval = plan.every ?? plan.repeat_interval ?? 1;
        const intervalType = plan.interval ?? plan.repeat_type ?? 'none';
        const startDate = plan.firts_payment ?? plan.start_date;

        if (!startDate) return;

        if (!plan.repeat || intervalType === 'none') {
            await supabase.from('scheduled_transactions').insert({
                user_id: user!.id,
                planned_transaction_id: plan.id,
                planned_amount: amount,
                planned_date: startDate,
                status: 'pending',
            });
        } else {
            const entries: any[] = [];
            let current = new Date(startDate + 'T12:00:00');
            const maxEnd = plan.deadline
                ? new Date(plan.deadline + 'T12:00:00')
                : new Date(current.getFullYear() + 1, current.getMonth(), current.getDate());
            const maxEnds = plan.ends ?? 60;

            while (current <= maxEnd && entries.length < maxEnds) {
                entries.push({
                    user_id: user!.id,
                    planned_transaction_id: plan.id,
                    planned_amount: amount,
                    planned_date: current.toISOString().split('T')[0],
                    status: 'pending',
                });
                const ri = Number(repeatInterval) || 1;
                if (intervalType === 'dia' || intervalType === 'daily')
                    current.setDate(current.getDate() + ri);
                else if (intervalType === 'semana' || intervalType === 'weekly')
                    current.setDate(current.getDate() + 7 * ri);
                else if (intervalType === 'mes' || intervalType === 'monthly')
                    current.setMonth(current.getMonth() + ri);
                else if (intervalType === 'año' || intervalType === 'annual')
                    current.setFullYear(current.getFullYear() + ri);
                else break;
            }
            if (entries.length > 0) await supabase.from('scheduled_transactions').insert(entries);
        }
        await fetchScheduled();
    };

    const createPlanned = async (payload: any) => {
        const { data, error: err } = await supabase
            .from('planned_transactions')
            .insert({ ...payload, user_id: user!.id })
            .select(PLAN_SELECT)
            .single();
        if (!err && data) {
            setPlanned(prev => [data, ...prev]);
            try {
                await generateScheduled(data);
            } catch (genErr) {
                console.error('generateScheduled error:', genErr);
            }
        }
        return { data, error: err };
    };

    const updateScheduled = async (id: string, payload: any) => {
        const { data, error: err } = await supabase
            .from('scheduled_transactions')
            .update({ ...payload, updated_at: new Date().toISOString() })
            .eq('id', id).eq('user_id', user!.id)
            .select().single();
        if (!err) setScheduled(prev => prev.map((s: any) => s.id === id ? { ...s, ...data } : s));
        return { data, error: err };
    };

    const updatePlanned = async (id: string, payload: any) => {
        const { data, error: err } = await supabase
            .from('planned_transactions')
            .update({ ...payload, updated_at: new Date().toISOString() })
            .eq('id', id).eq('user_id', user!.id)
            .select(PLAN_SELECT)
            .single();
        if (!err && data) setPlanned(prev => prev.map((p: any) => p.id === id ? data : p));
        return { data, error: err };
    };

    const deletePlanned = async (id: string) => {
        const { error: err } = await supabase
            .from('planned_transactions')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', id).eq('user_id', user!.id);
        if (!err) {
            setPlanned(prev => prev.filter((p: any) => p.id !== id));
            setScheduled(prev => prev.filter((s: any) => s.planned_transaction_id !== id));
        }
        return { error: err };
    };

    return { planned, scheduled, loading, error, fetchPlanned, fetchScheduled, createPlanned, updatePlanned, updateScheduled, deletePlanned };
}
