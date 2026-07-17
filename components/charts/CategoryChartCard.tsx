import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { ChevronLeft, PieChart as PieChartIcon } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors, spacing, typography, radius } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface CategoryChartCardProps {
    transactions: any[];
}

const CHART_COLORS = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#EC4899', '#14B8A6', '#F97316', '#6366F1',
    '#84CC16', '#E11D48',
];

function resolveAmount(tx: any): number {
    if (tx.expense != null) return Number(tx.expense);
    if (tx.income != null) return Number(tx.income);
    return Number(tx.amount ?? 0);
}

const LEGACY_TYPE_ID: Record<string, number> = { IDD: 2, GCD: 1, TEC: 3, ADC: 2, GCC: 1, PCD: 1 };

function isExpense(tx: any): boolean {
    const code = tx.type_code ?? tx.type;
    if (code && LEGACY_TYPE_ID[code] != null) return LEGACY_TYPE_ID[code] === 1;
    if (typeof tx.type_id === 'number') return tx.type_id === 1;
    return false;
}

function resolveCategory(tx: any): { id: string; name: string; color: string | null; icon: string | null } | null {
    if (tx.category) return tx.category;
    if (!tx.category_id) return null;
    return { id: tx.category_id, name: tx.category_name, color: tx.category_color ?? null, icon: tx.category_icon ?? null };
}

function resolveSubcategory(tx: any): { id: string; name: string } | null {
    if (tx.subcategory) return tx.subcategory;
    if (!tx.subcategory_id) return null;
    return { id: tx.subcategory_id, name: tx.subcategory_name };
}

export function CategoryChartCard({ transactions }: CategoryChartCardProps) {
    const [selectedCategory, setSelectedCategory] = useState<{ id: string; name: string; color: string; icon: string | null } | null>(null);

    const expenses = useMemo(() => transactions.filter(isExpense), [transactions]);

    const categoryData = useMemo(() => {
        const map = new Map<string, { id: string; name: string; color: string; icon: string | null; amount: number }>();
        expenses.forEach((tx) => {
            const cat = resolveCategory(tx);
            if (!cat) return;
            const key = cat.id;
            const amount = resolveAmount(tx);
            const entry = map.get(key);
            if (entry) entry.amount += amount;
            else map.set(key, { id: cat.id, name: cat.name, color: cat.color || CHART_COLORS[map.size % CHART_COLORS.length], icon: cat.icon ?? null, amount });
        });
        return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
    }, [expenses]);

    const subcategoryData = useMemo(() => {
        if (!selectedCategory) return [];
        const map = new Map<string, { id: string; name: string; amount: number }>();
        expenses.forEach((tx) => {
            const cat = resolveCategory(tx);
            const sub = resolveSubcategory(tx);
            if (!cat || !sub || cat.id !== selectedCategory.id) return;
            const amount = resolveAmount(tx);
            const entry = map.get(sub.id);
            if (entry) entry.amount += amount;
            else map.set(sub.id, { id: sub.id, name: sub.name, amount });
        });
        return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
    }, [expenses, selectedCategory]);

    const total = useMemo(() => categoryData.reduce((s, c) => s + c.amount, 0), [categoryData]);
    const subTotal = useMemo(() => subcategoryData.reduce((s, c) => s + c.amount, 0), [subcategoryData]);

    const displayData = selectedCategory
        ? subcategoryData.map((s, i) => ({ id: s.id, name: s.name, color: CHART_COLORS[i % CHART_COLORS.length], amount: s.amount, icon: null as string | null }))
        : categoryData.map((c) => ({ id: c.id, name: c.name, color: c.color, amount: c.amount, icon: c.icon }));

    const displayTotal = selectedCategory ? subTotal : total;
    const maxAmount = displayData.length > 0 ? displayData[0].amount : 0;

    if (expenses.length === 0) {
        return (
            <Card>
                <View style={styles.header}>
                    <View style={styles.titleRow}>
                        <PieChartIcon size={18} color={colors.primary} />
                        <Text style={styles.title}>Gastos por categoría</Text>
                    </View>
                </View>
                <Text style={styles.emptyText}>No hay gastos registrados todavía.</Text>
            </Card>
        );
    }

    return (
        <Card>
            <View style={styles.header}>
                {selectedCategory ? (
                    <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedCategory(null)} activeOpacity={0.7}>
                        <ChevronLeft size={18} color={colors.primary} />
                        <Text style={styles.backText}>Categorías</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.titleRow}>
                        <PieChartIcon size={18} color={colors.primary} />
                        <Text style={styles.title}>Gastos por categoría</Text>
                    </View>
                )}
                <Text style={styles.totalText}>{formatCurrency(displayTotal)}</Text>
            </View>

            {selectedCategory && (
                <Text style={styles.drillTitle}>
                    {selectedCategory.icon ? `${selectedCategory.icon} ` : ''}{selectedCategory.name}
                </Text>
            )}

            <View style={styles.barList}>
                {displayData.map((item) => {
                    const widthPct = maxAmount > 0 ? Math.max((item.amount / maxAmount) * 100, 4) : 0;
                    const pctOfTotal = displayTotal > 0 ? (item.amount / displayTotal) * 100 : 0;
                    return (
                        <Pressable
                            key={item.id}
                            style={styles.barRow}
                            onPress={() => {
                                if (!selectedCategory) {
                                    setSelectedCategory({ id: item.id, name: item.name, color: item.color, icon: item.icon });
                                }
                            }}
                            disabled={selectedCategory !== null}
                        >
                            <View style={styles.barLabelRow}>
                                <Text style={styles.barName} numberOfLines={1}>
                                    {item.icon ? `${item.icon} ` : ''}{item.name}
                                </Text>
                                <Text style={styles.barAmount}>{formatCurrency(item.amount)}</Text>
                            </View>
                            <View style={styles.barTrack}>
                                <View style={[styles.barFill, { width: `${widthPct}%`, backgroundColor: item.color }]} />
                            </View>
                            <Text style={styles.barPct}>{pctOfTotal.toFixed(1)}%</Text>
                        </Pressable>
                    );
                })}
            </View>

            {!selectedCategory && categoryData.length > 0 && (
                <Text style={styles.hintText}>Toca una categoría para ver sus subcategorías</Text>
            )}
            {selectedCategory && subcategoryData.length === 0 && (
                <Text style={styles.hintText}>Esta categoría no tiene subcategorías con gastos.</Text>
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    title: { ...typography.h4, color: colors.textPrimary },
    totalText: { ...typography.h4, color: colors.primary, fontSize: 15 },
    backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    backText: { ...typography.body, color: colors.primary, fontWeight: '600' },
    drillTitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
    barList: { gap: spacing.sm + 2 },
    barRow: { gap: 4 },
    barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    barName: { ...typography.bodySmall, color: colors.textPrimary, flex: 1, marginRight: spacing.xs },
    barAmount: { ...typography.bodySmall, color: colors.textSecondary, fontWeight: '600' },
    barTrack: { height: 8, backgroundColor: colors.bgInput, borderRadius: radius.full, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: radius.full },
    barPct: { ...typography.caption, color: colors.textMuted, fontSize: 10 },
    emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
    hintText: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
});
