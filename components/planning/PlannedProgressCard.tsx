import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Target } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface PlannedProgressCardProps {
    items: any[];
}

const FALLBACK_COLOR = colors.primary;

function resolveTotalAmount(item: any): number {
    const total = Number(item.total_amount ?? 0);
    if (total > 0) return total;
    const installments = Number(item.total_installments ?? 0) || 1;
    return Number(item.amount ?? 0) * installments;
}

export function PlannedProgressCard({ items }: PlannedProgressCardProps) {
    if (items.length === 0) {
        return (
            <Card>
                <View style={styles.header}>
                    <View style={styles.titleRow}>
                        <Target size={18} color={colors.primary} />
                        <Text style={styles.title}>Planificaciones en curso</Text>
                    </View>
                </View>
                <Text style={styles.emptyText}>No tienes planificaciones con cuotas en curso.</Text>
            </Card>
        );
    }

    return (
        <Card>
            <View style={styles.header}>
                <View style={styles.titleRow}>
                    <Target size={18} color={colors.primary} />
                    <Text style={styles.title}>Planificaciones en curso</Text>
                </View>
            </View>

            <View style={styles.list}>
                {items.map((item, index) => {
                    const color = item.category_color || FALLBACK_COLOR;
                    // `ends` es el total real de cuotas (incluye las pagadas antes de
                    // Antbear, que nunca generan scheduled_transactions); se prioriza
                    // sobre total_installments (COUNT de filas reales), que las
                    // subestima. Igual con paidInstallments: se suman las pagadas
                    // dentro de la app más las que ya venían pagadas antes.
                    const totalInstallments = Number(item.ends ?? 0) || Number(item.total_installments ?? 0);
                    const paidInstallments = Number(item.already_paid_installments ?? 0) + Number(item.paid_installments ?? 0);
                    const currentInstallment = Math.min(paidInstallments + 1, totalInstallments || 1);

                    const totalAmount = resolveTotalAmount(item);
                    const paidAmount = paidInstallments * Number(item.amount ?? 0);
                    const pct = totalAmount > 0 ? Math.min((paidAmount / totalAmount) * 100, 100) : 0;

                    const categoryLabel = item.category_name || 'Sin categoría';

                    return (
                        <View key={item.id} style={[styles.item, index > 0 && styles.itemDivider]}>
                            <View style={styles.row}>
                                <View style={[styles.iconCircle, { backgroundColor: `${color}20` }]}>
                                    <Text style={styles.iconEmoji}>{item.category_icon ?? '🎯'}</Text>
                                </View>

                                <View style={styles.info}>
                                    <View style={styles.titleLine}>
                                        <Text style={styles.itemTitle} numberOfLines={1}>
                                            {item.title || 'Sin título'}
                                        </Text>
                                        <Text style={styles.itemAmount}>{formatCurrency(Number(item.amount ?? 0))}</Text>
                                    </View>
                                    <Text style={styles.itemSubtitle} numberOfLines={1}>
                                        {categoryLabel} · Cuota {currentInstallment}/{totalInstallments || 1}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.progressTrack}>
                                <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: color }]} />
                            </View>

                            <View style={styles.statsRow}>
                                <Text style={styles.statText}>
                                    Pagado: <Text style={[styles.statValue, { color: colors.success }]}>{formatCurrency(paidAmount)}</Text>
                                </Text>
                                <Text style={styles.statText}>
                                    Total: <Text style={styles.statValue}>{formatCurrency(totalAmount)}</Text>
                                </Text>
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
    emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
    list: { gap: spacing.md },
    item: { gap: spacing.xs },
    itemDivider: { paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    iconCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    iconEmoji: { fontSize: 16 },
    info: { flex: 1 },
    titleLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    itemTitle: { ...typography.body, color: colors.textPrimary, fontWeight: '600', flex: 1, marginRight: spacing.xs },
    itemAmount: { ...typography.body, color: colors.textPrimary, fontWeight: '600', fontSize: 13 },
    itemSubtitle: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
    progressTrack: { height: 8, backgroundColor: colors.bgInput, borderRadius: radius.full, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: radius.full },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    statText: { ...typography.caption, color: colors.textMuted },
    statValue: { fontWeight: '700', color: colors.textPrimary },
});
