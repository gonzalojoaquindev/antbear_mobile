import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';
import { SharedBudgetWithProgress } from '@/src/hooks/local/useLocalSharedBudgets';

interface SharedBudgetProgressCardProps {
    budget: SharedBudgetWithProgress;
    onPress?: () => void;
}

// Colores por miembro: el propio siempre primary, el resto rota por esta
// paleta — pensado para el caso típico de 2 personas, pero no se rompe con
// más.
const MEMBER_COLORS = [colors.warning, colors.info, colors.credit, colors.success];

function colorForMember(isMe: boolean, otherIndex: number): string {
    if (isMe) return colors.primary;
    return MEMBER_COLORS[otherIndex % MEMBER_COLORS.length];
}

export function SharedBudgetProgressCard({ budget, onPress }: SharedBudgetProgressCardProps) {
    let otherIndex = 0;
    const segments = budget.members.map((m) => {
        const color = colorForMember(m.isMe, m.isMe ? 0 : otherIndex++);
        return { ...m, color };
    });

    const target = budget.target_amount;
    const exceeded = budget.exceededBy > 0;

    return (
        <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85} disabled={!onPress}>
            <View style={styles.header}>
                <Text style={styles.title} numberOfLines={1}>{budget.name}</Text>
                {!budget.progressAvailable && <WifiOff size={14} color={colors.textMuted} />}
            </View>

            {budget.progressAvailable ? (
                <>
                    <Text style={styles.amounts}>
                        {formatCurrency(budget.totalSpent)} <Text style={styles.of}>de {formatCurrency(target)}</Text>
                    </Text>

                    <View style={styles.barTrack}>
                        {segments.map((m) => {
                            const width = target > 0 ? Math.min(100, (m.spent / target) * 100) : 0;
                            if (width <= 0) return null;
                            return <View key={m.user_id} style={[styles.barSeg, { width: `${width}%`, backgroundColor: m.color }]} />;
                        })}
                    </View>

                    <View style={styles.legendRow}>
                        {segments.map((m) => (
                            <View key={m.user_id} style={styles.legendItem}>
                                <View style={[styles.legendDot, { backgroundColor: m.color }]} />
                                <Text style={styles.legendText} numberOfLines={1}>
                                    {m.isMe ? 'Tú' : (m.user_name ?? 'Miembro')}
                                    {m.status === 'invited' ? ' (invitado)' : ''} · {formatCurrency(m.spent)}
                                    {m.expected_amount != null ? ` / ${formatCurrency(m.expected_amount)}` : ''}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {exceeded && (
                        <Text style={styles.exceededText}>▲ Superado por {formatCurrency(budget.exceededBy)}</Text>
                    )}
                </>
            ) : (
                <Text style={styles.offlineText}>Conéctate para ver el aporte de los demás</Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1,
        borderColor: colors.border, padding: spacing.md, gap: spacing.sm,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
    title: { ...typography.body, color: colors.textPrimary, fontWeight: '600', flex: 1 },
    amounts: { ...typography.h4, color: colors.textPrimary },
    of: { ...typography.body, color: colors.textMuted, fontWeight: '400' },
    barTrack: {
        height: 10, borderRadius: radius.full, backgroundColor: colors.bgInput,
        overflow: 'hidden', flexDirection: 'row', borderWidth: 1, borderColor: colors.border,
    },
    barSeg: { height: '100%' },
    legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { ...typography.caption, color: colors.textSecondary },
    exceededText: { ...typography.caption, color: colors.error, fontWeight: '600' },
    offlineText: { ...typography.caption, color: colors.textMuted, fontStyle: 'italic' },
});
