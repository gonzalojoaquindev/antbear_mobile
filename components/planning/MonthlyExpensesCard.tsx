import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { Card } from '../ui/Card';
import { colors, spacing, typography } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';
import { useAccountingPeriodSettings } from '@/src/hooks/local/useAccountingPeriodSettings';
import { getAccountingPeriod, isDateInPeriod, AccountingPeriod } from '@/src/utils/accountingPeriod';

interface MonthlyExpensesCardProps {
    scheduledTransactions: any[];
    transactionTypes: any[];
}

// Códigos de transaction_types que representan gasto (ver PlannedCashflowCard).
const EXPENSE_CODES = ['GCD', 'GCC', 'PCD'];

const MONTHS_AHEAD = 12;
const LABEL_WIDTH = 132;
const MONTH_WIDTH = 96;
const ROW_HEIGHT = 38;
const HEADER_HEIGHT = 46;

const MONTH_SHORT = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

function resolveTypeCode(item: any, transactionTypes: any[]): string | null {
    return transactionTypes.find((t: any) => t.id === item.type_transaction_id)?.code ?? null;
}

interface ItemRow {
    id: string;
    title: string;
    amounts: number[];
    firstMonthIndex: number;
}

// Card que muestra, en una grilla mes a mes (usando el "mes contable" del
// usuario), el total de gastos planificados: una fila agregada para los
// periódicos (sin fecha de término) y una fila por cada gasto recurrente o
// futuro (con fecha de término, ej. una compra en cuotas), solo en los meses
// en que efectivamente tienen cuota. La grilla se desplaza horizontalmente
// porque los 12 meses no caben en pantalla a la vez.
export function MonthlyExpensesCard({ scheduledTransactions, transactionTypes }: MonthlyExpensesCardProps) {

    const { startDay } = useAccountingPeriodSettings();

    const months: AccountingPeriod[] = useMemo(
        () => Array.from({ length: MONTHS_AHEAD }, (_, i) => getAccountingPeriod(new Date(), startDay, i)),
        [startDay]
    );

    const { periodicTotals, itemRows, grandTotals } = useMemo(() => {
        const periodicTotals = new Array(months.length).fill(0);
        const grandTotals = new Array(months.length).fill(0);
        const itemMap = new Map<string, ItemRow>();

        scheduledTransactions.forEach((item: any) => {
            if (item.status === 'cancelled') return;

            const code = resolveTypeCode(item, transactionTypes);
            if (!code || !EXPENSE_CODES.includes(code)) return;

            const amount = Number(item.amount ?? 0);
            if (!amount) return;

            const monthIndex = months.findIndex((period) => isDateInPeriod(item.scheduled_date, period));
            if (monthIndex === -1) return;

            const isPeriodic = !!item.is_recurrent && item.ends == null;

            if (isPeriodic) {
                periodicTotals[monthIndex] += amount;
            } else {
                const key = item.planned_id || item.id;
                let row = itemMap.get(key);
                if (!row) {
                    row = {
                        id: key,
                        title: item.title || item.category_name || 'Gasto',
                        amounts: new Array(months.length).fill(0),
                        firstMonthIndex: monthIndex,
                    };
                    itemMap.set(key, row);
                }
                row.amounts[monthIndex] += amount;
                if (monthIndex < row.firstMonthIndex) row.firstMonthIndex = monthIndex;
            }

            grandTotals[monthIndex] += amount;
        });

        const itemRows = Array.from(itemMap.values())
            .sort((a, b) => a.firstMonthIndex - b.firstMonthIndex || a.title.localeCompare(b.title));

        return { periodicTotals, itemRows, grandTotals };
    }, [scheduledTransactions, transactionTypes, months]);

    const isEmpty = periodicTotals.every(v => v === 0) && itemRows.length === 0;

    return (
        <Card>
            <View style={styles.header}>
                <CalendarDays size={18} color={colors.primary} />
                <Text style={styles.title}>Gastos planificados por mes</Text>
            </View>

            {isEmpty ? (
                <Text style={styles.emptyText}>
                    No hay gastos planificados en los próximos {MONTHS_AHEAD} meses.
                </Text>
            ) : (
                <View style={styles.tableWrap}>

                    {/* Columna fija de etiquetas */}
                    <View style={{ width: LABEL_WIDTH }}>
                        <View style={[styles.cell, styles.cornerCell]} />

                        <View style={[styles.cell, styles.labelCell, styles.periodicCell]}>
                            <Text style={styles.labelText} numberOfLines={2}>Gastos periódicos</Text>
                        </View>

                        {itemRows.map(row => (
                            <View key={row.id} style={[styles.cell, styles.labelCell]}>
                                <Text style={styles.labelText} numberOfLines={1}>{row.title}</Text>
                            </View>
                        ))}

                        <View style={[styles.cell, styles.labelCell, styles.totalRow]}>
                            <Text style={[styles.labelText, styles.totalText]}>Total</Text>
                        </View>
                    </View>

                    {/* Meses, desplazables horizontalmente */}
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View>
                            <View style={styles.row}>
                                {months.map((m, i) => (
                                    <View key={i} style={[styles.cell, styles.monthHeaderCell]}>
                                        <Text style={styles.monthShort}>{MONTH_SHORT[m.start.getMonth()]}</Text>
                                        <Text style={styles.monthYear}>{m.start.getFullYear()}</Text>
                                    </View>
                                ))}
                            </View>

                            <View style={styles.row}>
                                {periodicTotals.map((amount, i) => (
                                    <View key={i} style={[styles.cell, styles.valueCell, styles.periodicCell]}>
                                        <Text style={styles.valueText}>{amount > 0 ? formatCurrency(amount) : '—'}</Text>
                                    </View>
                                ))}
                            </View>

                            {itemRows.map(row => (
                                <View key={row.id} style={styles.row}>
                                    {row.amounts.map((amount, i) => (
                                        <View key={i} style={[styles.cell, styles.valueCell]}>
                                            <Text style={styles.valueText}>{amount > 0 ? formatCurrency(amount) : '—'}</Text>
                                        </View>
                                    ))}
                                </View>
                            ))}

                            <View style={styles.row}>
                                {grandTotals.map((amount, i) => (
                                    <View key={i} style={[styles.cell, styles.valueCell, styles.totalRow]}>
                                        <Text style={[styles.valueText, styles.totalText]}>{formatCurrency(amount)}</Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    </ScrollView>
                </View>
            )}
        </Card>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
    title: { ...typography.h4, color: colors.textPrimary },
    emptyText: { ...typography.body, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },

    tableWrap: { flexDirection: 'row' },
    row: { flexDirection: 'row' },

    cell: {
        justifyContent: 'center',
        paddingHorizontal: spacing.sm,
        height: ROW_HEIGHT,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },

    cornerCell: { height: HEADER_HEIGHT },

    labelCell: { backgroundColor: colors.bgCard },
    labelText: { ...typography.bodySmall, color: colors.textSecondary },

    monthHeaderCell: {
        width: MONTH_WIDTH,
        height: HEADER_HEIGHT,
        alignItems: 'center',
    },
    monthShort: { ...typography.label, color: colors.textPrimary },
    monthYear: { ...typography.caption, color: colors.textMuted, fontSize: 10 },

    valueCell: { width: MONTH_WIDTH, alignItems: 'flex-end' },
    valueText: { ...typography.bodySmall, color: colors.textSecondary },

    periodicCell: { backgroundColor: `${colors.primary}10` },

    totalRow: { backgroundColor: colors.bgElevated, borderBottomWidth: 0 },
    totalText: { color: colors.textPrimary, fontWeight: '700' },
});
