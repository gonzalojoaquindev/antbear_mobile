import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PiggyBank } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors, spacing, typography } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface BudgetsSummaryCardProps {
    totals: { budgeted: number; spent: number; available: number };
}

export function BudgetsSummaryCard({ totals }: BudgetsSummaryCardProps) {
    const availableColor = totals.available < 0 ? colors.error : colors.success;

    return (
        <Card>
            <View style={styles.header}>
                <PiggyBank size={18} color={colors.primary} />
                <Text style={styles.title}>Resumen del período</Text>
            </View>

            <View style={styles.row}>
                <View style={styles.stat}>
                    <Text style={styles.statLabel}>Presupuestado</Text>
                    <Text style={styles.statValue}>{formatCurrency(totals.budgeted)}</Text>
                </View>
                <View style={styles.stat}>
                    <Text style={styles.statLabel}>Gastado</Text>
                    <Text style={styles.statValue}>{formatCurrency(totals.spent)}</Text>
                </View>
                <View style={styles.stat}>
                    <Text style={styles.statLabel}>{totals.available < 0 ? 'Excedido' : 'Disponible'}</Text>
                    <Text style={[styles.statValue, { color: availableColor }]}>
                        {formatCurrency(Math.abs(totals.available))}
                    </Text>
                </View>
            </View>
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
    title: { ...typography.h4, color: colors.textPrimary },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    stat: { flex: 1, alignItems: 'center' },
    statLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 4 },
    statValue: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
});
