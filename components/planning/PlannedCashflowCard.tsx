import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { BookOpen } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface PlannedCashflowCardProps {
    scheduledTransactions: any[];
    transactionTypes: any[];
    categories: any[];
}

const CHART_COLORS = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#EC4899', '#14B8A6', '#F97316', '#6366F1',
    '#84CC16', '#E11D48',
];

const INCOME_CODES = ['IDD'];
const EXPENSE_CODES = ['GCD', 'GCC', 'PCD'];

function resolveAmount(item: any): number {
    return Number(item.amount ?? 0);
}

function resolveTypeCode(item: any, transactionTypes: any[]): string | null {
    return transactionTypes.find((tt: any) => tt.id === item.type_transaction_id)?.code ?? null;
}

function isSameMonth(dateStr: string, ref: Date): boolean {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
}

function formatMonthLabel(date: Date): string {
    const label = date.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
}

interface CategoryRow { id: string; name: string; icon: string | null; color: string; amount: number; }

export function PlannedCashflowCard({ scheduledTransactions, transactionTypes, categories }: PlannedCashflowCardProps) {
    const now = useMemo(() => new Date(), []);

    const { incomeRows, expenseRows, incomeTotal, expenseTotal } = useMemo(() => {
        const incomeMap = new Map<string, CategoryRow>();
        const expenseMap = new Map<string, CategoryRow>();

        scheduledTransactions.forEach((item) => {
            if (item.status === 'cancelled') return;
            if (!isSameMonth(item.scheduled_date, now)) return;

            const code = resolveTypeCode(item, transactionTypes);
            const isIncome = code != null && INCOME_CODES.includes(code);
            const isExpense = code != null && EXPENSE_CODES.includes(code);
            if (!isIncome && !isExpense) return;

            const map = isIncome ? incomeMap : expenseMap;
            const key = item.category_id || 'uncategorized';
            const amount = resolveAmount(item);
            const entry = map.get(key);

            if (entry) {
                entry.amount += amount;
            } else {
                const cat = categories.find((c: any) => c.id === item.category_id);
                map.set(key, {
                    id: key,
                    name: cat?.name ?? item.category_name ?? 'Sin categoría',
                    icon: cat?.icon ?? item.category_icon ?? null,
                    color: cat?.color || CHART_COLORS[map.size % CHART_COLORS.length],
                    amount,
                });
            }
        });

        const incomeRows = Array.from(incomeMap.values()).sort((a, b) => b.amount - a.amount);
        const expenseRows = Array.from(expenseMap.values()).sort((a, b) => b.amount - a.amount);
        const incomeTotal = incomeRows.reduce((s, r) => s + r.amount, 0);
        const expenseTotal = expenseRows.reduce((s, r) => s + r.amount, 0);

        return { incomeRows, expenseRows, incomeTotal, expenseTotal };
    }, [scheduledTransactions, transactionTypes, categories, now]);

    const net = incomeTotal - expenseTotal;
    const monthLabel = formatMonthLabel(now);
    const isEmpty = incomeRows.length === 0 && expenseRows.length === 0;

    return (
        <Card>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <BookOpen size={18} color={colors.primary} />
                    <Text style={styles.title}>Ingresos y gastos planificados</Text>
                </View>
            </View>

            {isEmpty ? (
                <Text style={styles.emptyText}>No hay movimientos planificados este mes.</Text>
            ) : (
                <>
                    <Text style={styles.periodLabel}>{monthLabel.toUpperCase()}</Text>
                    <Text style={[styles.netAmount, { color: net >= 0 ? colors.success : colors.error }]}>
                        {net > 0 ? '+' : ''}{formatCurrency(net)}
                    </Text>

                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Ingresos</Text>
                        <Text style={[styles.sectionTotal, { color: colors.success }]}>{formatCurrency(incomeTotal)}</Text>
                    </View>
                    {incomeRows.length === 0 ? (
                        <Text style={styles.emptySection}>Sin ingresos planificados</Text>
                    ) : (
                        <View style={styles.rowList}>
                            {incomeRows.map((row) => (
                                <View key={row.id} style={styles.row}>
                                    <View style={[styles.iconCircle, { backgroundColor: `${row.color}20` }]}>
                                        <Text style={styles.iconEmoji}>{row.icon ?? '💰'}</Text>
                                    </View>
                                    <Text style={styles.rowName} numberOfLines={1}>{row.name}</Text>
                                    <Text style={styles.rowAmount}>{formatCurrency(row.amount)}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    <View style={[styles.sectionHeader, styles.sectionHeaderSpaced]}>
                        <Text style={styles.sectionTitle}>Gastos</Text>
                        <Text style={[styles.sectionTotal, { color: colors.error }]}>-{formatCurrency(expenseTotal)}</Text>
                    </View>
                    {expenseRows.length === 0 ? (
                        <Text style={styles.emptySection}>Sin gastos planificados</Text>
                    ) : (
                        <View style={styles.rowList}>
                            {expenseRows.map((row) => (
                                <View key={row.id} style={styles.row}>
                                    <View style={[styles.iconCircle, { backgroundColor: `${row.color}20` }]}>
                                        <Text style={styles.iconEmoji}>{row.icon ?? '📁'}</Text>
                                    </View>
                                    <Text style={styles.rowName} numberOfLines={1}>{row.name}</Text>
                                    <Text style={styles.rowAmount}>{formatCurrency(row.amount)}</Text>
                                </View>
                            ))}
                        </View>
                    )}
                </>
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xs },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    title: { ...typography.h4, color: colors.textPrimary },
    emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
    periodLabel: { ...typography.caption, color: colors.textMuted, letterSpacing: 0.8, marginBottom: 2 },
    netAmount: { fontSize: 26, fontWeight: '700', marginBottom: spacing.md },
    sectionHeader: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        backgroundColor: colors.bgInput, borderRadius: radius.md, paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm, marginBottom: spacing.sm,
    },
    sectionHeaderSpaced: { marginTop: spacing.md },
    sectionTitle: { ...typography.body, color: colors.textPrimary, fontWeight: '600' },
    sectionTotal: { ...typography.body, fontWeight: '700' },
    emptySection: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.sm },
    rowList: { gap: spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    iconCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    iconEmoji: { fontSize: 15 },
    rowName: { ...typography.bodySmall, color: colors.textPrimary, flex: 1 },
    rowAmount: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '600' },
});
