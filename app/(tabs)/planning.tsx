import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Calendar, X, Repeat, CreditCard, ChevronRight } from 'lucide-react-native';
import { usePlanning } from '../../hooks/usePlanning';
import { useAccounts } from '../../hooks/useAccounts';
import { useCategories } from '../../hooks/useCategories';
import { Card } from '../../components/ui/Card';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { NewPlanForm, PlanInitialValues } from '../../components/planning/NewPlanForm';
import { MarkPaidModal } from '../../components/planning/MarkPaidModal';
import { PlannedDetailSheet } from '../../components/planning/PlannedDetailSheet';
import { NewCreditForm } from '../../components/planning/NewCreditForm';
import { colors, spacing, typography, radius } from '../../constants/theme';
import { formatCurrency, formatDate, getRepeatLabel } from '../../utils/format';

const STATUS_COLORS: Record<string, string> = {
  pending: colors.warning, paid: colors.success, cancelled: colors.textMuted, overdue: colors.error,
};
const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente', paid: 'Pagada', cancelled: 'Cancelada', overdue: 'Vencida',
};

const INTERVAL_LABELS: Record<string, string> = {
  dia: 'día(s)', semana: 'semana(s)', mes: 'mes(es)', año: 'año(s)',
  daily: 'día(s)', weekly: 'semana(s)', monthly: 'mes(es)', annual: 'año(s)',
};

function resolveAmount(item: any): number {
  return parseFloat(item.expense ?? item.income ?? item.amount ?? 0);
}

function resolveTypeColor(item: any): string {
  const id = item.type_transaction_id ?? (item.type === 'IDD' ? 2 : item.type === 'TEC' ? 3 : 1);
  if (id === 2) return colors.success;
  if (id === 3) return colors.primary;
  return colors.error;
}

function resolveSign(item: any): string {
  const id = item.type_transaction_id ?? (item.type === 'IDD' ? 2 : item.type === 'TEC' ? 3 : 1);
  if (id === 2) return '+';
  if (id === 3) return '↔';
  return '-';
}

export default function PlanningScreen() {
  const [activeTab, setActiveTab] = useState(0);
  const [showNewPlan, setShowNewPlan] = useState(false);
  const [showNewCredit, setShowNewCredit] = useState(false);
  const [planInitialValues, setPlanInitialValues] = useState<PlanInitialValues | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [scheduledFilter, setScheduledFilter] = useState('pending');
  const [markPaidItem, setMarkPaidItem] = useState<any>(null);
  const [detailItem, setDetailItem] = useState<any>(null);

  const { planned, scheduled, fetchPlanned, fetchScheduled, createPlanned, updatePlanned, updateScheduled, deletePlanned } = usePlanning();
  const { accounts, loading: accountsLoading } = useAccounts();
  const { categories } = useCategories();

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchPlanned(), fetchScheduled()]);
    setRefreshing(false);
  };

  const handleMarkPaid = (item: any) => setMarkPaidItem(item);

  const handleConfirmPaid = async (id: string, payload: { real_amount: number; real_date: string; notes: string; real_account_id?: string | null }) => {
    await updateScheduled(id, { status: 'paid', ...payload });
  };

  const filteredScheduled = scheduled.filter((s: any) =>
    scheduledFilter === 'all' || (s.status === scheduledFilter || (!s.status && scheduledFilter === 'pending'))
  );

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Planificación</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowNewPlan(true)}>
            <Plus size={20} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowNewCredit(true)}>
            <CreditCard size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabRow}>
        {['Planificadas', 'Programadas'].map((tab, i) => (
          <TouchableOpacity key={tab} style={[styles.tab, activeTab === i && styles.tabActive]} onPress={() => setActiveTab(i)}>
            <Text style={[styles.tabText, activeTab === i && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {activeTab === 0 ? (
          <View style={styles.listContainer}>
            {planned.length === 0 ? (
              <EmptyState icon={<Calendar size={48} color={colors.textMuted} />} title="Sin planes" subtitle="Planifica ingresos y gastos futuros" />
            ) : (
              planned.map((item: any) => {
                const amount = resolveAmount(item);
                const typeColor = resolveTypeColor(item);
                const sign = resolveSign(item);
                const catLabel = item.subcategory
                  ? `${item.subcategory.icon ?? ''} ${item.category?.name ?? ''} › ${item.subcategory.name}`.trim()
                  : item.category?.name ?? null;
                const repeatLabel = item.repeat && item.interval
                  ? `Cada ${item.every ?? 1} ${INTERVAL_LABELS[item.interval] ?? item.interval}`
                  : item.repeat_type && item.repeat_type !== 'none'
                    ? getRepeatLabel(item.repeat_type)
                    : null;
                const planTypeName = item.type_planned?.name ?? null;

                return (
                  <TouchableOpacity key={item.id} onPress={() => setDetailItem(item)} activeOpacity={0.85}>
                    <Card key={item.id} style={styles.planCard}>
                      <View style={styles.planHeader}>
                        <View style={[styles.planTypeDot, { backgroundColor: typeColor }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.planDesc} numberOfLines={1}>
                            {item.description || item.comments || '—'}
                          </Text>
                          {planTypeName && <Text style={styles.planType}>{planTypeName}</Text>}
                        </View>
                        <View style={{ opacity: 0.4 }}>
                          <ChevronRight size={16} color={colors.textMuted} />
                        </View>
                      </View>

                      <Text style={[styles.planAmount, { color: typeColor }]}>
                        {sign !== '↔' ? sign : ''}{formatCurrency(amount)}
                        {item.currency && item.currency !== 'CLP' && (
                          <Text style={styles.planCurrency}> {item.currency}</Text>
                        )}
                      </Text>

                      {item.total_amount ? (
                        <Text style={styles.planTotal}>Total planificado: {formatCurrency(item.total_amount)}</Text>
                      ) : null}

                      <View style={styles.planFooter}>
                        {(item.firts_payment ?? item.start_date) && (
                          <View style={styles.planMeta}>
                            <Calendar size={12} color={colors.textMuted} />
                            <Text style={styles.planMetaText}>{formatDate(item.firts_payment ?? item.start_date)}</Text>
                          </View>
                        )}
                        {item.deadline && (
                          <View style={styles.planMeta}>
                            <Calendar size={12} color={colors.error} />
                            <Text style={[styles.planMetaText, { color: colors.error }]}>Hasta {formatDate(item.deadline)}</Text>
                          </View>
                        )}
                        {repeatLabel && (
                          <View style={styles.planMeta}>
                            <Repeat size={12} color={colors.textMuted} />
                            <Text style={styles.planMetaText}>{repeatLabel}</Text>
                          </View>
                        )}
                        {item.pac && <Badge label="PAC" color={colors.info} />}
                        {catLabel && (
                          <Badge label={catLabel} color={item.category?.color ?? colors.primary} />
                        )}
                        {item.benefited && (
                          <Badge label={`👤 ${item.benefited.name}`} color={colors.textSecondary} />
                        )}
                        {item.origin_account && (
                          <Badge label={item.origin_account.name} color={item.origin_account.color ?? colors.primary} />
                        )}
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        ) : (
          <View style={styles.listContainer}>
            <View style={styles.scheduledFilters}>
              {[
                { value: 'pending', label: 'Pendientes' },
                { value: 'paid', label: 'Pagadas' },
                { value: 'overdue', label: 'Vencidas' },
                { value: 'all', label: 'Todas' },
              ].map(opt => (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.sFChip, scheduledFilter === opt.value && styles.sFChipActive]}
                  onPress={() => setScheduledFilter(opt.value)}
                >
                  <Text style={[styles.sFChipText, scheduledFilter === opt.value && styles.sFChipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {filteredScheduled.length === 0 ? (
              <EmptyState title="Sin programaciones" subtitle="No hay items con este estado" />
            ) : (
              filteredScheduled.map((item: any) => (
                <Card key={item.id} style={styles.schCard}>
                  <View style={styles.schHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.schDesc} numberOfLines={1}>
                        {item.description ?? '—'}
                      </Text>
                      <Text style={styles.schDate}>{formatDate(item.planned_date)}</Text>
                    </View>
                    <Badge label={STATUS_LABELS[item.status] || item.status} color={STATUS_COLORS[item.status] || colors.textMuted} />
                  </View>
                  <View style={styles.schAmounts}>
                    <View>
                      <Text style={styles.schLabel}>Planificado</Text>
                      <Text style={styles.schAmount}>{formatCurrency(item.planned_amount)}</Text>
                    </View>
                    {item.real_amount != null && (
                      <View>
                        <Text style={styles.schLabel}>Real</Text>
                        <Text style={[styles.schAmount, { color: colors.success }]}>{formatCurrency(item.real_amount)}</Text>
                      </View>
                    )}
                  </View>
                  {item.status === 'pending' && (
                    <View style={styles.schActions}>
                      <Button title="Marcar pagada" size="sm" variant="success" onPress={() => handleMarkPaid(item)} style={{ flex: 1, marginRight: spacing.xs }} />
                      <Button title="Cancelar" size="sm" variant="outline" onPress={() => updateScheduled(item.id, { status: 'cancelled' })} style={{ flex: 1 }} />
                    </View>
                  )}
                </Card>
              ))
            )}
          </View>
        )}
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <BottomSheet visible={showNewPlan} onClose={() => { setShowNewPlan(false); setPlanInitialValues(undefined); }} title="Nueva planificación" snapPoint={0.95}>
        <NewPlanForm accounts={accounts} categories={categories} initialValues={planInitialValues} accountsLoading={accountsLoading} onSubmit={createPlanned} onClose={() => { setShowNewPlan(false); setPlanInitialValues(undefined); }} />
      </BottomSheet>

      <BottomSheet visible={showNewCredit} onClose={() => setShowNewCredit(false)} title="Nueva Transacción de Crédito" snapPoint={0.95}>
        <NewCreditForm accounts={accounts} categories={categories} accountsLoading={accountsLoading} onSubmit={createPlanned} onClose={() => setShowNewCredit(false)} />
      </BottomSheet>



      <MarkPaidModal
        visible={!!markPaidItem}
        item={markPaidItem}
        accounts={accounts}
        accountsLoading={accountsLoading}
        onClose={() => setMarkPaidItem(null)}
        onConfirm={handleConfirmPaid}
      />

      <PlannedDetailSheet
        visible={!!detailItem}
        item={detailItem}
        scheduledItems={scheduled.filter((s: any) => s.planned_transaction_id === detailItem?.id)}
        onClose={() => setDetailItem(null)}
        onUpdate={updatePlanned}
        onDelete={async (id) => { const r = await deletePlanned(id); return r; }}
        onUpdateScheduled={async (id, payload) => { const r = await updateScheduled(id, payload); return r; }}
        onCancelScheduled={async (id) => { const r = await updateScheduled(id, { status: 'cancelled' }); return r; }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h2, color: colors.textPrimary },
  headerButtons: { flexDirection: 'row', gap: spacing.sm },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  tabRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, backgroundColor: colors.bgCard, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { ...typography.body, color: colors.textMuted, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: '600' },
  listContainer: { padding: spacing.lg },
  planCard: { marginBottom: spacing.sm },
  planHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.xs, gap: spacing.sm },
  planTypeDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  planDesc: { ...typography.h4, color: colors.textPrimary },
  planType: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
  planAmount: { fontSize: 22, fontWeight: '700', marginBottom: spacing.xs },
  planCurrency: { fontSize: 14, fontWeight: '400' },
  planTotal: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  planFooter: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' },
  planMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  planMetaText: { ...typography.caption, color: colors.textMuted },
  scheduledFilters: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.md, flexWrap: 'wrap' },
  sFChip: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bgCard },
  sFChipActive: { backgroundColor: `${colors.primary}20`, borderColor: colors.primary },
  sFChipText: { ...typography.caption, color: colors.textMuted },
  sFChipTextActive: { color: colors.primary, fontWeight: '600' },
  schCard: { marginBottom: spacing.sm },
  schHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  schDesc: { ...typography.h4, color: colors.textPrimary, marginBottom: 2 },
  schDate: { ...typography.caption, color: colors.textMuted },
  schAmounts: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.sm },
  schLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
  schAmount: { ...typography.h4, color: colors.textPrimary },
  schActions: { flexDirection: 'row', gap: spacing.xs },
});
