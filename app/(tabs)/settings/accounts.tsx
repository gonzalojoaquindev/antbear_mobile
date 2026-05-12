import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Plus, CreditCard as Edit2, Trash2, Wallet, CreditCard, Banknote, Building2 } from 'lucide-react-native';
import { useAccounts } from '../../../hooks/useAccounts';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { EmptyState } from '../../../components/ui/EmptyState';
import { NewAccountForm } from '../../../components/accounts/NewAccountForm';
import { Badge } from '../../../components/ui/Badge';
import { colors, spacing, typography, radius } from '../../../constants/theme';
import { formatCurrency } from '../../../utils/format';

const CREDIT_TYPE_IDS = [2, 5];

export default function AccountsSettingsScreen() {
  const {
    accounts, accountTypes, institutions, loading,
    fetchAccounts, fetchInstitutions,
    createAccount, updateAccount, deleteAccount, totals,
  } = useAccounts();

  const [showForm, setShowForm] = useState(false);
  const [editAccount, setEditAccount] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchAccounts(), fetchInstitutions()]);
    setRefreshing(false);
  };

  const confirmDelete = async () => {
    if (!accountToDelete) return;

    setDeleting(true);
    console.log('🔵 Iniciando eliminación para ID:', accountToDelete.id);
    const { error } = await deleteAccount(accountToDelete.id);
    console.log('🔵 Resultado de eliminación:', error);

    if (error) {
      console.error('🔵 Error encontrado:', error.message);
      setDeleting(false);
      return;
    }

    console.log('🔵 Éxito, refrescando lista...');
    setAccountToDelete(null);
    setDeleting(false);
    await fetchAccounts();
  };

  const handleDelete = (account: any) => {
    console.log("🔵 Abriendo confirmación para:", account.name);
    setAccountToDelete(account);
  };

  const cancelDelete = () => {
    console.log('🔵 Canceló eliminación');
    setAccountToDelete(null);
  };

  const handleSubmit = async (payload: any) => {
    if (editAccount) return updateAccount(editAccount.id, payload);
    return createAccount(payload);
  };

  const handleClose = () => { setShowForm(false); setEditAccount(null); };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Mis cuentas</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => { setEditAccount(null); setShowForm(true); }}>
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Totals summary */}
        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard} elevated>
            <Text style={styles.summaryLabel}>Dinero real</Text>
            <Text style={[styles.summaryValue, { color: colors.success }]}>{formatCurrency(totals.totalDebit)}</Text>
          </Card>
          <Card style={styles.summaryCard} elevated>
            <Text style={styles.summaryLabel}>Crédito disp.</Text>
            <Text style={[styles.summaryValue, { color: colors.warning }]}>{formatCurrency(totals.totalCredit)}</Text>
          </Card>
          <Card style={styles.summaryCard} elevated>
            <Text style={styles.summaryLabel}>Total disp.</Text>
            <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatCurrency(totals.totalAvailable)}</Text>
          </Card>
        </View>

        <View style={styles.listContainer}>
          {accounts.length === 0 ? (
            <EmptyState
              icon={<Wallet size={48} color={colors.textMuted} />}
              title="Sin cuentas"
              subtitle="Crea tu primera cuenta para empezar a registrar movimientos"
              action={
                <Button
                  title="Nueva cuenta"
                  onPress={() => { setEditAccount(null); setShowForm(true); }}
                  icon={<Plus size={16} color="#fff" />}
                  size="sm"
                />
              }
            />
          ) : (
            accounts.map((account: any) => (
              <AccountCard
                key={account.id}
                account={account}
                onEdit={() => { setEditAccount(account); setShowForm(true); }}
                onDelete={() => handleDelete(account)}
              />
            ))
          )}
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <BottomSheet
        visible={showForm}
        onClose={handleClose}
        title={editAccount ? 'Editar cuenta' : 'Nueva cuenta'}
        snapPoint={0.95}
      >
        <NewAccountForm
          onSubmit={handleSubmit}
          onClose={handleClose}
          initial={editAccount}
          accountTypes={accountTypes}
          institutions={institutions}
        />
      </BottomSheet>

      <Modal
        visible={!!accountToDelete}
        transparent
        animationType="fade"
        onRequestClose={cancelDelete}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Eliminar cuenta</Text>
            <Text style={styles.modalMessage}>
              ¿Eliminar "{accountToDelete?.name}"? Esta acción no se puede deshacer.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={cancelDelete} style={[styles.modalButton, styles.cancelButton]}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmDelete} style={[styles.modalButton, styles.deleteButton]} disabled={deleting}>
                <Text style={styles.deleteButtonText}>{deleting ? 'Eliminando...' : 'Eliminar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function AccountCard({ account, onEdit, onDelete }: { account: any; onEdit: () => void; onDelete: () => void }) {
  const accentColor = account.color || colors.primary;
  const typeId = account.type_id;
  const isCreditAccount = CREDIT_TYPE_IDS.includes(typeId);
  const typeName = account.account_type?.name || account.type || '—';

  return (
    <Card style={[styles.accountCard, { borderLeftColor: accentColor, borderLeftWidth: 3 }]}>
      {/* Header row */}
      <View style={styles.cardHeader}>
        <View style={[styles.iconBg, { backgroundColor: `${accentColor}20` }]}>
          {isCreditAccount
            ? <CreditCard size={18} color={accentColor} />
            : typeId === 4
              ? <Banknote size={18} color={accentColor} />
              : <Wallet size={18} color={accentColor} />
          }
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.accountName}>{account.name}</Text>
          <View style={styles.badgeRow}>
            <Badge label={typeName} color={accentColor} />
            {account.institution && (
              <View style={styles.instRow}>
                <Building2 size={11} color={colors.textMuted} />
                <Text style={styles.instName}>{account.institution.name}</Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity onPress={onEdit} style={styles.actionBtn}>
            <Edit2 size={15} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onDelete} style={[styles.actionBtn, styles.deleteBtn]}>
            <Trash2 size={15} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Metrics */}
      <View style={styles.metricsGrid}>
        <MetricItem label="Balance" value={formatCurrency(account.balance)} color={colors.textPrimary} />
        <MetricItem label="Dinero disponible" value={formatCurrency(account.debit)} color={colors.success} />
        {isCreditAccount && (
          <>
            <MetricItem label="Límite de crédito" value={formatCurrency(account.credit_limit)} color={colors.textSecondary} />
            <MetricItem label="Crédito usado" value={formatCurrency(account.credit_used)} color={colors.error} />
            <MetricItem label="Crédito disponible" value={formatCurrency(account.available_credit)} color={colors.success} />
          </>
        )}
        <MetricItem label="Total disponible" value={formatCurrency(account.available_total)} color={colors.primary} />
      </View>

      {/* Credit usage bar */}
      {isCreditAccount && account.credit_limit > 0 && (
        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <View style={[
              styles.progressFill,
              {
                width: `${Math.min(100, ((parseFloat(account.credit_used) || 0) / parseFloat(account.credit_limit)) * 100)}%` as any,
                backgroundColor: (parseFloat(account.credit_used) || 0) > parseFloat(account.credit_limit) * 0.8 ? colors.error : colors.warning,
              }
            ]} />
          </View>
          <Text style={styles.progressLabel}>
            {(((parseFloat(account.credit_used) || 0) / parseFloat(account.credit_limit)) * 100).toFixed(0)}% usado
          </Text>
        </View>
      )}

      {/* Billing period info for credit accounts */}
      {isCreditAccount && (account.payment_date || account.start_billed_period) && (
        <View style={styles.billingRow}>
          {account.payment_date && (
            <Text style={styles.billingText}>Pago: {account.payment_date}</Text>
          )}
          {account.start_billed_period && account.end_billed_period && (
            <Text style={styles.billingText}>Período: {account.start_billed_period} → {account.end_billed_period}</Text>
          )}
        </View>
      )}
    </Card>
  );
}

function MetricItem({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.metricItem}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  backBtn: { padding: spacing.xs },
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  summaryRow: { flexDirection: 'row', paddingHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.md },
  summaryCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm },
  summaryLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 4, textAlign: 'center' },
  summaryValue: { ...typography.h4, fontSize: 13, fontWeight: '700' },
  listContainer: { paddingHorizontal: spacing.lg },
  accountCard: { marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  iconBg: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  cardMeta: { flex: 1 },
  accountName: { ...typography.h4, color: colors.textPrimary, marginBottom: 4 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  instRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  instName: { ...typography.caption, color: colors.textMuted },
  cardActions: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: { padding: spacing.xs + 2, borderRadius: radius.sm, backgroundColor: colors.bgInput },
  deleteBtn: { backgroundColor: `${colors.error}15` },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xs },
  metricItem: { minWidth: '45%', flex: 1 },
  metricLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
  metricValue: { ...typography.body, fontWeight: '600' },
  progressWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  progressTrack: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.bgInput, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  progressLabel: { ...typography.caption, color: colors.textMuted, minWidth: 60, textAlign: 'right' },
  billingRow: { marginTop: spacing.sm, gap: 2, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  billingText: { ...typography.caption, color: colors.textMuted },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  modalContent: { width: '100%', maxWidth: 360, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.lg, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 15 },
  modalTitle: { ...typography.h4, marginBottom: spacing.sm, color: colors.textPrimary },
  modalMessage: { ...typography.body, color: colors.textMuted, marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  modalButton: { minWidth: 100, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  cancelButton: { backgroundColor: colors.bgInput },
  cancelButtonText: { ...typography.button, color: colors.textPrimary },
  deleteButton: { backgroundColor: colors.error },
  deleteButtonText: { ...typography.button, color: '#fff' },
});
