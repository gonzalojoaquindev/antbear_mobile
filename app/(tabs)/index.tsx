import React, { useState, useMemo } from 'react';
import { Alert, View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Button } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, TrendingUp, TrendingDown, Wallet, Plus, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { CategoryChartCard } from '../../components/charts/CategoryChartCard';
import { UpcomingPaymentsCard } from '../../components/planning/UpcomingPaymentsCard';
import { PlannedCashflowCard } from '../../components/planning/PlannedCashflowCard';
import { PlannedProgressCard } from '../../components/planning/PlannedProgressCard';
import { DebtsOverviewCard } from '../../components/planning/DebtsOverviewCard';
import { MonthlyExpensesCard } from '../../components/planning/MonthlyExpensesCard';
import { useAuth } from '../../src/context/AuthContext';
import { useLocalAccounts } from '@/src/hooks/local/useLocalAccounts';
import { useLocalTransactions } from '@/src/hooks/local/useLocalTransactions';
import { useLocalScheduledTransactions } from '@/src/hooks/local/useLocalScheduledTransactions';
import { useLocalPlannedTransactions } from '@/src/hooks/local/useLocalPlannedTransactions';
import { useLocalCategories } from '@/src/hooks/local/useLocalCategories';
import { useLocalBenefited } from '@/src/hooks/local/useLocalBenefited';
import { Card } from '../../components/ui/Card';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { TransactionItem } from '../../components/transactions/TransactionItem';
import { NewTransactionForm } from '../../components/transactions/NewTransactionForm';
import { EmptyState } from '../../components/ui/EmptyState';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { formatCurrency } from '../../src/utils/format';
import { useLocalSubcategories } from '@/src/hooks/local/useLocalSubcategories';
import { useAccountingPeriodSettings } from '@/src/hooks/local/useAccountingPeriodSettings';
import { getAccountingPeriod, isDateInPeriod } from '@/src/utils/accountingPeriod';

const CREDIT_ACCOUNT_TYPE_ID = 'a36c44fb-cc44-46fa-b020-c2ab19196d20';


export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { accounts, totals, fetchAccounts } = useLocalAccounts();
  // Sin límite: tanto el filtro por mes como el gráfico de categorías necesitan el histórico completo.
  const { transactions: allTransactions, transactionTypes, fetchTransactions: fetchAllTransactions, createTransaction } = useLocalTransactions({ limit: 10000 });
  const { subcategories } = useLocalSubcategories();
  const { categories } = useLocalCategories();
  const { benefited } = useLocalBenefited();
  const { scheduledTransactions, reload: reloadScheduledTransactions } = useLocalScheduledTransactions();
  const { plannedProgress, reloadProgress: reloadPlannedProgress } = useLocalPlannedTransactions();
  const { startDay } = useAccountingPeriodSettings();
  const [showNewTx, setShowNewTx] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [monthOffset, setMonthOffset] = useState(0);

  const period = useMemo(
    () => getAccountingPeriod(new Date(), startDay, monthOffset),
    [startDay, monthOffset]
  );

  const periodTransactions = useMemo(
    () => allTransactions.filter((t: any) => isDateInPeriod(t.execution_date, period)),
    [allTransactions, period]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchAccounts(), fetchAllTransactions(), reloadScheduledTransactions(), reloadPlannedProgress()]);
    setRefreshing(false);
  };

  const handleCreateTransaction = async (payload: any) => {
    const result = await createTransaction(payload);
    if (!result.error) await fetchAllTransactions();
    return result;
  };

  // Saldo total: dinero real en todas las cuentas, menos solo la línea de
  // crédito usada de las cuentas corrientes (CCO) -- es sobregiro directo
  // sobre tu propia plata. El uso de tarjetas de crédito (CRE) no se resta
  // acá: si el usuario va al día, esa deuda no representa dinero suyo comprometido.
  const heroAmount = useMemo(() => {
    const totalDebit = accounts.reduce((s: number, a: any) => s + (parseFloat(a.debit) || 0), 0);
    const totalCheckingCreditUsed = accounts
      .filter((a: any) => a.type_code === 'CCO')
      .reduce((s: number, a: any) => s + (parseFloat(a.credit_used) || 0), 0);
    return totalDebit - totalCheckingCreditUsed;
  }, [accounts]);

  const userName = (user?.user_metadata?.full_name as string)?.split(' ')[0] || 'Usuario';
  const getAmount = (t: any) => Number(t.amount ?? t.income ?? t.expense ?? 0);
  const getTypeCode = (t: any) => String(t.type ?? t.type_name ?? '').toUpperCase();
  const getTypeId = (t: any) => Number(t.type_id ?? 0);
  const isIncome = (t: any) => [2].includes(getTypeId(t)) || ['IDD', 'ADC', 'INGRESO'].includes(getTypeCode(t));
  const isExpense = (t: any) => [1, 4, 5, 6].includes(getTypeId(t)) || ['GCD', 'GCC', 'PCD', 'GASTO'].includes(getTypeCode(t));
  const totalIncome = periodTransactions.filter(isIncome).reduce((s: number, t: any) => s + getAmount(t), 0);
  const totalExpense = periodTransactions.filter(isExpense).reduce((s: number, t: any) => s + getAmount(t), 0);

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hola xd, {userName}</Text>
            <Text style={styles.subtitle}>Resumen financiero</Text>
          </View>
          <TouchableOpacity style={styles.bellBtn}><Bell size={20} color={colors.textSecondary} /></TouchableOpacity>
        </View>

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Saldo total</Text>
          <Text style={styles.heroAmount}>{formatCurrency(heroAmount)}</Text>
          <View style={styles.heroRow}>
            <View style={styles.heroMetric}>
              <View style={[styles.metricDot, { backgroundColor: colors.success }]} />
              <Text style={styles.metricLabel}>Dinero real</Text>
              <Text style={[styles.metricValue, { color: colors.success }]}>{formatCurrency(totals.totalDebit)}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <View style={[styles.metricDot, { backgroundColor: colors.warning }]} />
              <Text style={styles.metricLabel}>Crédito disp.</Text>
              <Text style={[styles.metricValue, { color: colors.warning }]}>{formatCurrency(totals.totalCredit)}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroMetric}>
              <View style={[styles.metricDot, { backgroundColor: '#fff' }]} />
              <Text style={styles.metricLabel}>Total disp.</Text>
              <Text style={[styles.metricValue, { color: '#fff' }]}>{formatCurrency(totals.totalAvailable)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.monthNav}>
            <TouchableOpacity style={styles.monthNavBtn} onPress={() => setMonthOffset(o => o - 1)}>
              <ChevronLeft size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setMonthOffset(0)} style={styles.monthNavLabelWrap}>
              <Text style={styles.monthNavLabel}>{period.label}</Text>
              {monthOffset !== 0 && <Text style={styles.monthNavToday}>Volver a hoy</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.monthNavBtn} onPress={() => setMonthOffset(o => o + 1)}>
              <ChevronRight size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsRow}>
          <Card style={styles.statCard} elevated>
            <View style={[styles.statIcon, { backgroundColor: `${colors.success}20` }]}><TrendingUp size={18} color={colors.success} /></View>
            <Text style={styles.statLabel}>Ingresos</Text>
            <Text style={[styles.statValue, { color: colors.success }]}>{formatCurrency(totalIncome)}</Text>
          </Card>
          <Card style={styles.statCard} elevated>
            <View style={[styles.statIcon, { backgroundColor: `${colors.error}20` }]}><TrendingDown size={18} color={colors.error} /></View>
            <Text style={styles.statLabel}>Gastos</Text>
            <Text style={[styles.statValue, { color: colors.error }]}>{formatCurrency(totalExpense)}</Text>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cuentas</Text>
          {accounts.length === 0 ? (
            <Text style={styles.emptyText}>Ve a Ajustes → Mis cuentas para crear una.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {accounts.map((account: any) => {
                const isCreditAccount = account.type_id === CREDIT_ACCOUNT_TYPE_ID;
                return (
                  <View key={account.id} style={[styles.accPill, { borderColor: account.color || colors.primary }]}>
                    <Wallet size={14} color={account.color || colors.primary} />
                    <View style={{ marginLeft: spacing.xs }}>
                      <Text style={styles.accPillName}>{account.name}</Text>
                      {isCreditAccount ? (
                        <>
                          <Text style={styles.accPillCreditLine}>
                            Usado: <Text style={[styles.accPillCreditValue, { color: colors.error }]}>{formatCurrency(account.credit_used)}</Text>
                          </Text>
                          <Text style={styles.accPillCreditLine}>
                            Disp: <Text style={[styles.accPillCreditValue, { color: colors.success }]}>{formatCurrency(account.available_credit)}</Text>
                          </Text>
                        </>
                      ) : (
                        <Text style={[styles.accPillBalance, { color: account.color || colors.primary }]}>{formatCurrency(account.debit)}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>


        <View style={styles.section}>
          <DebtsOverviewCard accounts={accounts} plannedProgress={plannedProgress} />
        </View>

        <View style={styles.section}>
          <CategoryChartCard transactions={periodTransactions} />
        </View>

        <View style={styles.section}>
          <UpcomingPaymentsCard scheduledTransactions={scheduledTransactions} />
        </View>

        <View style={styles.section}>
          <PlannedCashflowCard
            scheduledTransactions={scheduledTransactions}
            transactionTypes={transactionTypes}
            categories={categories}
          />
        </View>

        <View style={styles.section}>
          <PlannedProgressCard items={plannedProgress} />
        </View>

        <View style={styles.section}>
          <MonthlyExpensesCard
            scheduledTransactions={scheduledTransactions}
            transactionTypes={transactionTypes}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Movimientos</Text>
          <Card>
            {periodTransactions.length === 0 ? (
              <EmptyState title="Sin movimientos" subtitle="No hay movimientos en este período" />
            ) : (
              periodTransactions.slice(0, 8).map((tx: any) => <TransactionItem key={tx.id} transaction={tx} />)
            )}
          </Card>
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <TouchableOpacity style={[styles.fab, { bottom: insets.bottom + 80 }]} onPress={() => setShowNewTx(true)}>
        <Plus size={24} color="#fff" />
      </TouchableOpacity>

      <BottomSheet visible={showNewTx} onClose={() => setShowNewTx(false)} title="Nueva transacción" snapPoint={0.92}>
        <NewTransactionForm subcategories={subcategories} benefited={benefited} accounts={accounts} categories={categories} transactionTypes={transactionTypes} onSubmit={handleCreateTransaction} onClose={() => { setShowNewTx(false); fetchAccounts(); }} />
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  greeting: { ...typography.h3, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textMuted },
  bellBtn: { padding: spacing.xs },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.bgCard, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  monthNavBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  monthNavLabelWrap: { alignItems: 'center' },
  monthNavLabel: { ...typography.h4, color: colors.textPrimary, textTransform: 'capitalize' },
  monthNavToday: { ...typography.caption, color: colors.primary, marginTop: 2 },
  heroCard: { marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.lg, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6 },
  heroLabel: { ...typography.label, color: 'rgba(255,255,255,0.7)', marginBottom: spacing.xs },
  heroAmount: { fontSize: 38, fontWeight: '700', color: '#fff', marginBottom: spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  heroMetric: { flex: 1, alignItems: 'center' },
  metricDot: { width: 6, height: 6, borderRadius: 3, marginBottom: 4 },
  metricLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginBottom: 2 },
  metricValue: { fontSize: 13, fontWeight: '700' },
  heroDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.2)' },
  statsRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.md },
  statCard: { flex: 1 },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  statLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
  statValue: { ...typography.h4 },
  section: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textMuted },
  accPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderWidth: 1, borderRadius: radius.lg, padding: spacing.sm, marginRight: spacing.sm, minWidth: 130 },
  accPillName: { ...typography.caption, color: colors.textSecondary, marginBottom: 2 },
  accPillBalance: { ...typography.h4, fontSize: 15 },
  accPillCreditLine: { ...typography.caption, color: colors.textMuted, fontSize: 10 },
  accPillCreditValue: { fontWeight: '700' },
  fab: { position: 'absolute', right: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
});
