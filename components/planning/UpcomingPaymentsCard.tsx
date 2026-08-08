import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CalendarClock } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface UpcomingPaymentsCardProps {
    scheduledTransactions: any[];
    limit?: number;
}

function resolveAmount(item: any): number {
    return Number(item.amount ?? 0);
}

export function UpcomingPaymentsCard({ scheduledTransactions, limit = 5 }: UpcomingPaymentsCardProps) {
    const { upcoming, paidByPlan, totalPlanned } = useMemo(() => {
        const paidByPlan = new Map<string, number>();
        scheduledTransactions.forEach((s) => {
            if (s.status === 'paid' && s.planned_id) {
                paidByPlan.set(s.planned_id, (paidByPlan.get(s.planned_id) ?? 0) + resolveAmount(s));
            }
        });

        const upcoming = scheduledTransactions
            .filter((s) => s.status === 'pending' && s.scheduled_date)
            .sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime())
            .slice(0, limit);

        const totalPlanned = upcoming.reduce((sum, s) => sum + resolveAmount(s), 0);

        return { upcoming, paidByPlan, totalPlanned };
    }, [scheduledTransactions, limit]);

    if (upcoming.length === 0) {
        return (
            <Card>
                <View style={styles.header}>
                    <View style={styles.titleRow}>
                        <CalendarClock size={18} color={colors.primary} />
                        <Text style={styles.title}>Próximos pagos</Text>
                    </View>
                </View>
                <Text style={styles.emptyText}>No tienes pagos programados próximamente.</Text>
            </Card>
        );
    }

    return (
        <Card>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <CalendarClock size={18} color={colors.primary} />
                    <Text style={styles.title}>Próximos pagos</Text>
                </View>
                <Text style={styles.totalText}>{formatCurrency(totalPlanned)}</Text>
            </View>

            <View style={styles.list}>
                {upcoming.map((item) => {
                    const planned = resolveAmount(item);
                    const paid = paidByPlan.get(item.planned_id) ?? 0;
                    const date = new Date(item.scheduled_date);

                    return (
                        <View key={item.id} style={styles.row}>
                            <View style={styles.dateBox}>
                                <Text style={styles.dateDay}>{date.getDate()}</Text>
                                <Text style={styles.dateMonth}>
                                    {date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}
                                </Text>
                            </View>

                            <View style={styles.info}>
                                <Text style={styles.itemTitle} numberOfLines={1}>
                                    {item.title || item.category_name || 'Sin título'}
                                </Text>
                                <Text style={styles.itemCategory} numberOfLines={1}>
                                    {item.category_icon ? `${item.category_icon} ` : ''}
                                    {item.category_name || 'Sin categoría'}
                                </Text>
                            </View>

                            <View style={styles.amounts}>
                                <Text style={styles.plannedAmount}>{formatCurrency(planned)}</Text>
                                {paid > 0 && (
                                    <Text style={styles.paidAmount}>{formatCurrency(paid)} pagado</Text>
                                )}
                            </View>
                        </View>
                    );
                })}
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    title: { ...typography.h4, color: colors.textPrimary },
    totalText: { ...typography.h4, color: colors.primary, fontSize: 15 },
    emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
    list: { gap: spacing.sm + 2 },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    dateBox: {
        width: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgInput,
        borderRadius: radius.md, paddingVertical: spacing.xs,
    },
    dateDay: { ...typography.h4, color: colors.textPrimary, fontSize: 16, lineHeight: 19 },
    dateMonth: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', fontSize: 10 },
    info: { flex: 1 },
    itemTitle: { ...typography.bodySmall, color: colors.textPrimary, fontWeight: '600' },
    itemCategory: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
    amounts: { alignItems: 'flex-end' },
    plannedAmount: { ...typography.bodySmall, color: colors.textPrimary, fontWeight: '600' },
    paidAmount: { ...typography.caption, color: colors.success, marginTop: 1, fontSize: 10 },
});
