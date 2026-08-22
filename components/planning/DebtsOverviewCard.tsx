import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { CreditCard, Landmark, Check } from 'lucide-react-native';

import { Card } from '../ui/Card';
import { colors, spacing, radius, typography } from '../../src/constants/theme';
import { formatCurrency } from '../../src/utils/format';

// Cuentas que representan deuda (tarjeta de crédito / línea de crédito en cta. cte.)
const DEBT_ACCOUNT_CODES = ['CRE', 'CCO'];

// Créditos bancarios (consumo, hipotecario, automotriz...) creados desde NewBankLoanForm
const BANK_LOAN_CODE = 'CBA';

interface Props {
    accounts: any[];
    plannedProgress: any[];
}

export function DebtsOverviewCard({ accounts, plannedProgress }: Props) {

    const debtAccounts = accounts.filter((a: any) =>
        DEBT_ACCOUNT_CODES.includes(a.type_code)
    );

    const totalAccountDebt = debtAccounts.reduce(
        (sum: number, a: any) => sum + (Number(a.credit_used) || 0),
        0
    );

    const bankLoans = plannedProgress
        .filter((p: any) => p.type_planned_code === BANK_LOAN_CODE)
        .map((p: any) => {
            // `ends` es el total real de cuotas (incluye las pagadas antes de
            // Antbear, que nunca generan scheduled_transactions); total_installments
            // (COUNT de filas reales) las subestima en ese caso.
            const total = Number(p.ends) || Number(p.total_installments) || 0;
            const paid = Number(p.already_paid_installments ?? 0) + (Number(p.paid_installments) || 0);
            const remaining = Math.max(total - paid, 0) * (Number(p.amount) || 0);
            return { ...p, remaining };
        })
        .filter((l: any) => l.remaining > 0);

    // Filtro de créditos visibles: por defecto todos se muestran; solo se
    // trackean los excluidos, así los créditos nuevos aparecen visibles sin
    // lógica adicional de sincronización.
    const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());

    const toggleLoan = (id: string) => {
        setExcludedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const visibleLoans = bankLoans.filter((l: any) => !excludedIds.has(l.id));

    const totalLoansDebt = visibleLoans.reduce(
        (sum: number, l: any) => sum + l.remaining,
        0
    );

    if (debtAccounts.length === 0 && bankLoans.length === 0) {
        return null;
    }

    const grandTotal = totalAccountDebt + totalLoansDebt;

    return (
        <Card style={styles.card}>

            <View style={styles.header}>
                <Text style={styles.headerTitle}>Resumen de deudas</Text>
                <Text style={styles.headerTotal}>{formatCurrency(grandTotal)}</Text>
            </View>

            {debtAccounts.length > 0 && (
                <View style={styles.section}>

                    <View style={styles.sectionTitleRow}>
                        <CreditCard size={14} color={colors.warning} />
                        <Text style={styles.sectionTitle}>
                            Tarjetas de crédito y cuentas corrientes
                        </Text>
                    </View>

                    {debtAccounts.map((a: any) => (
                        <View key={a.id} style={styles.row}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowLabel} numberOfLines={1}>
                                    {a.name}
                                </Text>
                                {a.institution_name && (
                                    <Text style={styles.rowSub} numberOfLines={1}>
                                        {a.institution_name}
                                    </Text>
                                )}
                            </View>
                            <Text style={styles.rowValue}>
                                {formatCurrency(a.credit_used || 0)}
                            </Text>
                        </View>
                    ))}

                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Total adeudado</Text>
                        <Text style={[styles.totalValue, { color: colors.warning }]}>
                            {formatCurrency(totalAccountDebt)}
                        </Text>
                    </View>

                </View>
            )}

            {bankLoans.length > 0 && (
                <View style={styles.section}>

                    <View style={styles.sectionTitleRow}>
                        <Landmark size={14} color={colors.error} />
                        <Text style={styles.sectionTitle}>Créditos</Text>
                    </View>

                    {bankLoans.length > 1 && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.filterRow}
                            contentContainerStyle={{ gap: spacing.xs }}
                        >
                            {bankLoans.map((l: any) => {
                                const selected = !excludedIds.has(l.id);
                                return (
                                    <TouchableOpacity
                                        key={l.id}
                                        style={[styles.chip, selected && styles.chipSelected]}
                                        onPress={() => toggleLoan(l.id)}
                                        activeOpacity={0.8}
                                    >
                                        {selected && (
                                            <Check size={11} color={colors.primary} />
                                        )}
                                        <Text
                                            style={[styles.chipText, selected && styles.chipTextSelected]}
                                            numberOfLines={1}
                                        >
                                            {l.title || 'Crédito'}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    )}

                    {visibleLoans.length === 0 ? (
                        <Text style={styles.emptyFilterText}>
                            No hay créditos seleccionados en el filtro.
                        </Text>
                    ) : (
                        visibleLoans.map((l: any) => (
                            <View key={l.id} style={styles.row}>
                                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                                    {l.category_icon && (
                                        <Text style={styles.rowIcon}>{l.category_icon}</Text>
                                    )}
                                    <Text style={styles.rowLabel} numberOfLines={1}>
                                        {l.title || 'Crédito'}
                                    </Text>
                                </View>
                                <Text style={styles.rowValue}>
                                    {formatCurrency(l.remaining)}
                                </Text>
                            </View>
                        ))
                    )}

                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Total en créditos</Text>
                        <Text style={[styles.totalValue, { color: colors.error }]}>
                            {formatCurrency(totalLoansDebt)}
                        </Text>
                    </View>

                </View>
            )}

        </Card>
    );
}

const styles = StyleSheet.create({
    card: {
        marginBottom: spacing.lg,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: spacing.md,
    },

    headerTitle: {
        ...typography.h4,
        color: colors.textPrimary,
    },

    headerTotal: {
        ...typography.h4,
        color: colors.textPrimary,
    },

    section: {
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    sectionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginBottom: spacing.sm,
    },

    sectionTitle: {
        ...typography.label,
        color: colors.textSecondary,
    },

    filterRow: {
        marginBottom: spacing.sm,
    },

    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: spacing.sm,
        paddingVertical: 6,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.bgInput,
    },

    chipSelected: {
        borderColor: `${colors.primary}60`,
        backgroundColor: `${colors.primary}15`,
    },

    chipText: {
        ...typography.caption,
        color: colors.textMuted,
        maxWidth: 120,
    },

    chipTextSelected: {
        color: colors.primary,
        fontWeight: '600',
    },

    emptyFilterText: {
        ...typography.caption,
        color: colors.textMuted,
        paddingVertical: spacing.sm,
    },

    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: spacing.xs + 2,
    },

    rowIcon: {
        fontSize: 14,
    },

    rowLabel: {
        ...typography.body,
        color: colors.textPrimary,
        fontSize: 13,
        flexShrink: 1,
    },

    rowSub: {
        ...typography.caption,
        color: colors.textMuted,
        marginTop: 1,
    },

    rowValue: {
        ...typography.body,
        color: colors.textSecondary,
        fontSize: 13,
        fontWeight: '600',
        marginLeft: spacing.sm,
    },

    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.xs,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },

    totalLabel: {
        ...typography.body,
        color: colors.textSecondary,
        fontWeight: '600',
    },

    totalValue: {
        ...typography.h4,
    },
});
