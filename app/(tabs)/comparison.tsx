import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrendingUp, TrendingDown, CircleCheck as CheckCircle, Clock, CircleAlert as AlertCircle } from 'lucide-react-native';
/* import { supabase } from '../../lib/supabase'; */
import { useAuth } from '../../src/context/AuthContext';

import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { formatCurrency, formatDate } from '../../src/utils/format';
import { useLocalComparison } from "@/src/hooks/local/useLocalComparison";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ComparisonScreen() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  /* const [comparisonData, setComparisonData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); */
  const {
    comparisonData,
    loading,
    refreshing,
    onRefresh
  } = useLocalComparison(user?.id);

  console.log("comparisonData:", comparisonData);

  /* const fetchComparison = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.from('scheduled_vs_real').select('*').eq('user_id', user.id).order('planned_date', { ascending: false }).limit(50);
    if (data) { setComparisonData(data); computeStats(data); }
    setLoading(false);
  }; */

  const computeStats = (data: any[]) => {
    const paid = data.filter(d => d.status === 'paid');
    const pending = data.filter(d => d.status === 'pending');
    const overdue = data.filter(d => d.status === 'overdue');
    const totalPlanned = data.reduce((s, d) => s + (parseFloat(d.planned_amount) || 0), 0);
    const totalReal = paid.reduce((s, d) => s + (parseFloat(d.real_amount) || 0), 0);
    const avgCompliance = paid.length > 0 ? paid.reduce((s, d) => s + (parseFloat(d.compliance_percentage) || 0), 0) / paid.length : 0;
    const daysDiffs = paid.filter(d => d.days_difference != null);
    const avgDaysDiff = daysDiffs.length > 0 ? daysDiffs.reduce((s, d) => s + Math.abs(d.days_difference), 0) / daysDiffs.length : 0;
    setStats({ total: data.length, paid: paid.length, pending: pending.length, overdue: overdue.length, totalPlanned, totalReal, avgCompliance, avgDaysDiff, completionRate: data.length > 0 ? (paid.length / data.length) * 100 : 0 });
  };

  useEffect(() => {
    computeStats(comparisonData);
  }, [comparisonData]);

  /*   useEffect(() => { fetchComparison(); }, [user]); */

  /* const onRefresh = async () => { setRefreshing(true); await fetchComparison(); setRefreshing(false); }; */

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        <View style={styles.header}><Text style={styles.title}>Planificado vs Real</Text></View>

        {stats && (
          <>
            <View style={styles.scoreCard}>
              <View style={styles.scoreCircle}>
                <Text style={styles.scoreValue}>{Math.round(stats.completionRate)}%</Text>
                <Text style={styles.scoreLabel}>Cumplimiento</Text>
              </View>
              <View style={styles.scoreStats}>
                <View style={styles.scoreStat}><CheckCircle size={14} color={colors.success} /><Text style={[styles.scoreStatValue, { color: colors.success }]}>{stats.paid}</Text><Text style={styles.scoreStatLabel}>Completadas</Text></View>
                <View style={styles.scoreStat}><Clock size={14} color={colors.warning} /><Text style={[styles.scoreStatValue, { color: colors.warning }]}>{stats.pending}</Text><Text style={styles.scoreStatLabel}>Pendientes</Text></View>
                <View style={styles.scoreStat}><AlertCircle size={14} color={colors.error} /><Text style={[styles.scoreStatValue, { color: colors.error }]}>{stats.overdue}</Text><Text style={styles.scoreStatLabel}>Vencidas</Text></View>
              </View>
            </View>

            <View style={styles.metricsRow}>
              <Card style={styles.metricCard} elevated><Text style={styles.metricCardLabel}>Total planificado</Text><Text style={[styles.metricCardValue, { color: colors.primary }]}>{formatCurrency(stats.totalPlanned)}</Text></Card>
              <Card style={styles.metricCard} elevated><Text style={styles.metricCardLabel}>Total ejecutado</Text><Text style={[styles.metricCardValue, { color: colors.success }]}>{formatCurrency(stats.totalReal)}</Text></Card>
            </View>
            <View style={styles.metricsRow}>
              <Card style={styles.metricCard} elevated>
                <Text style={styles.metricCardLabel}>Cumplimiento prom.</Text>
                <Text style={[styles.metricCardValue, { color: stats.avgCompliance >= 90 ? colors.success : stats.avgCompliance >= 70 ? colors.warning : colors.error }]}>{stats.avgCompliance.toFixed(1)}%</Text>
              </Card>
              <Card style={styles.metricCard} elevated>
                <Text style={styles.metricCardLabel}>Retraso prom.</Text>
                <Text style={[styles.metricCardValue, { color: stats.avgDaysDiff <= 3 ? colors.success : colors.warning }]}>{stats.avgDaysDiff.toFixed(1)} días</Text>
              </Card>
            </View>

            {comparisonData.filter(d => d.real_amount != null).length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Comparativa reciente</Text>
                <MiniChart data={comparisonData.filter(d => d.real_amount != null).slice(0, 6)} />
              </View>
            )}

            <View style={styles.section}>
              <Card>
                <View style={styles.diffRow}>
                  <View><Text style={styles.diffLabel}>Diferencia total</Text><Text style={styles.diffSubtitle}>Real vs Planificado</Text></View>
                  <View style={styles.diffValueWrap}>
                    {stats.totalReal >= stats.totalPlanned ? <TrendingUp size={18} color={colors.success} /> : <TrendingDown size={18} color={colors.error} />}
                    <Text style={[styles.diffValue, { color: stats.totalReal >= stats.totalPlanned ? colors.success : colors.error }]}>{formatCurrency(Math.abs(stats.totalReal - stats.totalPlanned))}</Text>
                  </View>
                </View>
              </Card>
            </View>
          </>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Historial detallado</Text>
          {comparisonData.length === 0 ? (
            <EmptyState title="Sin datos" subtitle="Crea transacciones planificadas y márcalas como pagadas para ver el análisis" />
          ) : (
            comparisonData.map(item => <ComparisonItem key={item.id} item={item} />)
          )}
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MiniChart({ data }: { data: any[] }) {
  const maxAmount = Math.max(...data.flatMap(d => [d.planned_amount, d.real_amount || 0]), 1);
  return (
    <Card style={{ paddingBottom: spacing.md }}>
      <View style={styles.chartContainer}>
        {data.map((item) => {
          const plannedH = ((item.planned_amount / maxAmount) * 80);
          const realH = (((item.real_amount || 0) / maxAmount) * 80);
          return (
            <View key={item.id} style={styles.chartBarGroup}>
              <View style={styles.chartBars}>
                <View style={[styles.chartBar, { height: plannedH, backgroundColor: colors.primary + '80' }]} />
                <View style={[styles.chartBar, { height: realH, backgroundColor: colors.success }]} />
              </View>
              <Text style={styles.chartLabel} numberOfLines={1}>{(item.description as string)?.substring(0, 5)}</Text>
            </View>
          );
        })}
      </View>
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.primary + '80' }]} /><Text style={styles.legendText}>Planificado</Text></View>
        <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: colors.success }]} /><Text style={styles.legendText}>Real</Text></View>
      </View>
    </Card>
  );
}

function ComparisonItem({ item }: { item: any }) {
  const STATUS_COLORS: Record<string, string> = { pending: colors.warning, paid: colors.success, cancelled: colors.textMuted, overdue: colors.error };
  const STATUS_LABELS: Record<string, string> = { pending: 'Pendiente', paid: 'Ejecutada', cancelled: 'Cancelada', overdue: 'Vencida' };
  const statusColor = STATUS_COLORS[item.status] || colors.textMuted;
  const compliance = parseFloat(item.compliance_percentage) || 0;
  return (
    <Card style={styles.compItem}>
      <View style={styles.compHeader}>
        <Text style={styles.compDesc}>{item.description}</Text>
        <View style={[styles.compStatusDot, { backgroundColor: `${statusColor}20` }]}><Text style={[styles.compStatusText, { color: statusColor }]}>{STATUS_LABELS[item.status] || item.status}</Text></View>
      </View>
      <View style={styles.compAmounts}>
        <View>
          <Text style={styles.compAmtLabel}>Planificado</Text>
          <Text style={styles.compAmt}>{formatCurrency(item.planned_amount)}</Text>
          <Text style={styles.compDate}>{formatDate(item.planned_date)}</Text>
        </View>
        <Text style={styles.compArrowText}>→</Text>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.compAmtLabel}>Real</Text>
          <Text style={[styles.compAmt, { color: item.real_amount ? colors.success : colors.textMuted }]}>{item.real_amount ? formatCurrency(item.real_amount) : '—'}</Text>
          <Text style={styles.compDate}>{item.real_date_day ? formatDate(item.real_date_day) : '—'}</Text>
        </View>
      </View>
      {item.status === 'paid' && (
        <View style={styles.compMetrics}>
          <View style={styles.compMetric}><Text style={styles.compMetricLabel}>Cumplimiento</Text><Text style={[styles.compMetricValue, { color: compliance >= 95 ? colors.success : compliance >= 75 ? colors.warning : colors.error }]}>{compliance.toFixed(1)}%</Text></View>
          {item.days_difference != null && <View style={styles.compMetric}><Text style={styles.compMetricLabel}>Dif. días</Text><Text style={[styles.compMetricValue, { color: Math.abs(item.days_difference) <= 2 ? colors.success : colors.warning }]}>{item.days_difference > 0 ? '+' : ''}{item.days_difference}d</Text></View>}
          {item.amount_difference != null && <View style={styles.compMetric}><Text style={styles.compMetricLabel}>Dif. monto</Text><Text style={[styles.compMetricValue, { color: item.amount_difference >= 0 ? colors.success : colors.error }]}>{item.amount_difference >= 0 ? '+' : ''}{formatCurrency(item.amount_difference)}</Text></View>}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h2, color: colors.textPrimary },
  scoreCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, marginHorizontal: spacing.lg, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md, gap: spacing.lg },
  scoreCircle: { width: 90, height: 90, borderRadius: 45, borderWidth: 4, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  scoreValue: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
  scoreLabel: { ...typography.caption, color: colors.textMuted },
  scoreStats: { flex: 1, gap: spacing.sm },
  scoreStat: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  scoreStatValue: { ...typography.body, fontWeight: '700', marginLeft: 2 },
  scoreStatLabel: { ...typography.caption, color: colors.textMuted },
  metricsRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.sm },
  metricCard: { flex: 1 },
  metricCardLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 4 },
  metricCardValue: { ...typography.h4 },
  section: { paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: spacing.sm },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.sm },
  diffRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  diffLabel: { ...typography.h4, color: colors.textPrimary },
  diffSubtitle: { ...typography.caption, color: colors.textMuted },
  diffValueWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  diffValue: { ...typography.h3 },
  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 100, paddingHorizontal: spacing.sm, paddingTop: spacing.sm },
  chartBarGroup: { flex: 1, alignItems: 'center' },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, marginBottom: 4 },
  chartBar: { width: 10, borderRadius: 4 },
  chartLabel: { ...typography.caption, color: colors.textMuted, fontSize: 9 },
  chartLegend: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginTop: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...typography.caption, color: colors.textMuted },
  compItem: { marginBottom: spacing.sm },
  compHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  compDesc: { ...typography.h4, color: colors.textPrimary, flex: 1 },
  compStatusDot: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full },
  compStatusText: { ...typography.label, fontSize: 11 },
  compAmounts: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  compAmtLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
  compAmt: { ...typography.h4, color: colors.textPrimary },
  compDate: { ...typography.caption, color: colors.textMuted },
  compArrowText: { fontSize: 20, color: colors.textMuted },
  compMetrics: { flexDirection: 'row', gap: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  compMetric: {},
  compMetricLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
  compMetricValue: { ...typography.body, fontWeight: '700' },
});
