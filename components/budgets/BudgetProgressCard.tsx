import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';
import { BudgetStatus, BudgetWithProgress } from '@/src/hooks/local/useLocalBudgets';

interface BudgetProgressCardProps {
    budget: BudgetWithProgress;
    onPress?: () => void;
}

const STATUS_COLOR: Record<BudgetStatus, string> = {
    ok: colors.success,
    warning: colors.warning,
    exceeded: colors.error,
};

const STATUS_EMOJI: Record<BudgetStatus, string> = {
    ok: '🟢',
    warning: '🟡',
    exceeded: '🔴',
};

function statusLabel(budget: BudgetWithProgress): string {
    if (budget.status === 'exceeded') {
        return `Excedido en ${formatCurrency(Math.abs(budget.remaining))}`;
    }
    return `${formatCurrency(budget.remaining)} disponibles`;
}

export function BudgetProgressCard({ budget, onPress }: BudgetProgressCardProps) {
    const color = STATUS_COLOR[budget.status];
    const pct = Math.min(budget.percentUsed, 100);

    return (
        <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85} disabled={!onPress}>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <View style={[styles.iconCircle, { backgroundColor: `${budget.category_color || colors.primary}20` }]}>
                        <Text style={styles.iconEmoji}>{budget.subcategory_icon ?? budget.category_icon ?? '🎯'}</Text>
                    </View>
                    <Text style={styles.title} numberOfLines={1}>
                        {budget.subcategory_name
                            ? `${budget.category_name ?? ''} › ${budget.subcategory_name}`.trim()
                            : budget.category_name || 'Sin categoría'}
                    </Text>
                </View>
                <Text style={styles.percent}>{budget.percentUsed}%</Text>
            </View>

            <View style={styles.amountsRow}>
                <Text style={styles.amounts}>
                    {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
                </Text>
            </View>

            <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color }]} />
            </View>

            <View style={styles.statusRow}>
                <Text style={styles.statusText}>
                    {STATUS_EMOJI[budget.status]} {statusLabel(budget)}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1,
        borderColor: colors.border, padding: spacing.md, gap: spacing.sm,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, marginRight: spacing.sm },
    iconCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    iconEmoji: { fontSize: 15 },
    title: { ...typography.body, color: colors.textPrimary, fontWeight: '600', flex: 1 },
    percent: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
    amountsRow: {},
    amounts: { ...typography.h4, color: colors.textPrimary },
    progressTrack: { height: 8, backgroundColor: colors.bgInput, borderRadius: radius.full, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: radius.full },
    statusRow: {},
    statusText: { ...typography.caption, color: colors.textSecondary },
});
