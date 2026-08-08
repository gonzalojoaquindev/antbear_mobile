import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, PiggyBank } from 'lucide-react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet';
import { EmptyState } from '../../../components/ui/EmptyState';
import { BudgetProgressCard } from '../../../components/budgets/BudgetProgressCard';
import { BudgetsSummaryCard } from '../../../components/budgets/BudgetsSummaryCard';
import { NewBudgetForm } from '../../../components/budgets/NewBudgetForm';
import { colors, spacing, typography } from '../../../src/constants/theme';

import { useAccountingPeriodSettings } from '@/src/hooks/local/useAccountingPeriodSettings';
import { getAccountingPeriod } from '@/src/utils/accountingPeriod';
import { useLocalBudgets, BudgetWithProgress } from '@/src/hooks/local/useLocalBudgets';
import { useLocalCategories } from '@/src/hooks/local/useLocalCategories';

export default function BudgetsScreen() {
    const { startDay } = useAccountingPeriodSettings();
    const [monthOffset, setMonthOffset] = useState(0);

    const period = useMemo(() => getAccountingPeriod(new Date(), startDay, monthOffset), [startDay, monthOffset]);
    const periodYear = period.start.getFullYear();
    const periodMonth = period.start.getMonth() + 1;

    const { budgets, loading, reload, createBudget, updateBudget, deleteBudget, totals } =
        useLocalBudgets(period, periodYear, periodMonth);

    const { categories } = useLocalCategories();

    const [sheetVisible, setSheetVisible] = useState(false);
    const [editingBudget, setEditingBudget] = useState<BudgetWithProgress | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const openCreateSheet = () => { setEditingBudget(null); setSheetVisible(true); };
    const openEditSheet = (budget: BudgetWithProgress) => { setEditingBudget(budget); setSheetVisible(true); };
    const closeSheet = () => setSheetVisible(false);

    const handleRefresh = async () => {
        setRefreshing(true);
        await reload();
        setRefreshing(false);
    };

    const handleSubmit = async (payload: { category_id: string; amount: number; notes?: string }) => {
        setSubmitting(true);
        const result = editingBudget
            ? await updateBudget(editingBudget.id, payload)
            : await createBudget(payload);
        setSubmitting(false);

        if (!result.error) closeSheet();
    };

    const handleDelete = async () => {
        if (!editingBudget) return;
        await deleteBudget(editingBudget.id);
        closeSheet();
    };

    return (
        <SafeAreaView style={styles.root} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                    <ArrowLeft size={22} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>Presupuestos</Text>
                <TouchableOpacity onPress={openCreateSheet} style={styles.iconBtn}>
                    <Plus size={22} color={colors.primary} />
                </TouchableOpacity>
            </View>

            <View style={styles.periodNav}>
                <TouchableOpacity onPress={() => setMonthOffset((o) => o - 1)} style={styles.navBtn}>
                    <ChevronLeft size={20} color={colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.periodLabel}>{period.label}</Text>
                <TouchableOpacity onPress={() => setMonthOffset((o) => o + 1)} style={styles.navBtn}>
                    <ChevronRight size={20} color={colors.textPrimary} />
                </TouchableOpacity>
            </View>

            <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
            >
                <View style={styles.section}>
                    <BudgetsSummaryCard totals={totals} />
                </View>

                <View style={styles.section}>
                    {!loading && budgets.length === 0 ? (
                        <EmptyState
                            icon={<PiggyBank size={40} color={colors.textMuted} />}
                            title="Sin presupuestos"
                            subtitle="Crea un presupuesto por categoría para este período y compáralo con tu gasto real."
                        />
                    ) : (
                        <View style={styles.list}>
                            {budgets.map((b) => (
                                <BudgetProgressCard key={b.id} budget={b} onPress={() => openEditSheet(b)} />
                            ))}
                        </View>
                    )}
                </View>

                <View style={{ height: spacing.xl }} />
            </ScrollView>

            <BottomSheet
                visible={sheetVisible}
                onClose={closeSheet}
                title={editingBudget ? 'Editar presupuesto' : 'Nuevo presupuesto'}
            >
                <NewBudgetForm
                    categories={categories}
                    editingBudget={editingBudget}
                    usedCategoryIds={budgets.map((b) => b.category_id).filter(Boolean) as string[]}
                    onSubmit={handleSubmit}
                    onDelete={editingBudget ? handleDelete : undefined}
                    submitting={submitting}
                />
            </BottomSheet>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm,
    },
    iconBtn: { padding: spacing.xs },
    title: { ...typography.h3, color: colors.textPrimary },
    periodNav: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md,
        paddingBottom: spacing.sm,
    },
    navBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    periodLabel: { ...typography.h4, color: colors.textPrimary, textTransform: 'capitalize', minWidth: 160, textAlign: 'center' },
    scroll: { flex: 1 },
    section: { paddingHorizontal: spacing.lg, marginBottom: spacing.lg },
    list: { gap: spacing.md },
});
