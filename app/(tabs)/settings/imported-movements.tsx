import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Inbox, Check, X, HelpCircle } from 'lucide-react-native';

import { useLocalImportedMovements } from '../../../src/hooks/local/useLocalImportedMovements';
import { useLocalBankConnections } from '../../../src/hooks/local/useLocalBankConnections';
import { useLocalTransactions } from '../../../src/hooks/local/useLocalTransactions';
import { useLocalAccounts } from '../../../src/hooks/local/useLocalAccounts';
import { useLocalCategories } from '../../../src/hooks/local/useLocalCategories';
import { useLocalSubcategories } from '../../../src/hooks/local/useLocalSubcategories';
import { useLocalBenefited } from '../../../src/hooks/local/useLocalBenefited';
import { useLocalCurrencies } from '../../../src/hooks/local/useLocalCurrencies';
import { ScheduledTransactionsRepository } from '../../../src/repositories/ScheduledTransactionsRepository';

import { Card } from '../../../components/ui/Card';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MarkPaidModal } from '../../../components/planning/MarkPaidModal';
import { NewTransactionForm } from '../../../components/transactions/NewTransactionForm';

import { colors, spacing, typography, radius } from '../../../src/constants/theme';
import { formatCurrency, formatDate } from '../../../src/utils/format';

export default function ImportedMovementsScreen() {
  const { movements, loading, refreshFromServer, confirmMovement, confirmMatchedMovement, dismissMovement } = useLocalImportedMovements();
  const { connections } = useLocalBankConnections();
  const { transactionTypes } = useLocalTransactions();
  const { accounts } = useLocalAccounts();
  const { categories } = useLocalCategories();
  const { subcategories } = useLocalSubcategories();
  const { benefited } = useLocalBenefited();
  const { currencies } = useLocalCurrencies();

  const [refreshing, setRefreshing] = useState(false);
  const [scheduledById, setScheduledById] = useState<Record<string, any>>({});

  // Movimiento activo en revisión: 'matched' reusa MarkPaidModal (misma
  // dinámica que "marcar cuota pagada"), 'unmatched' reusa NewTransactionForm
  // completo (mismo formulario que crear una transacción a mano).
  const [activeMovement, setActiveMovement] = useState<any>(null);
  const [formMode, setFormMode] = useState<'matched' | 'unmatched' | null>(null);

  useEffect(() => {
    const matchedIds = movements
      .filter((m: any) => m.match_status === 'matched_schedule' && m.matched_scheduled_id)
      .map((m: any) => m.matched_scheduled_id as string);
    const missing = Array.from(new Set(matchedIds)).filter(id => !scheduledById[id]);
    if (missing.length === 0) return;

    (async () => {
      const entries = await Promise.all(
        missing.map(async (id) => [id, await ScheduledTransactionsRepository.getById(id)] as const)
      );
      setScheduledById(prev => ({ ...prev, ...Object.fromEntries(entries) }));
    })();
  }, [movements]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshFromServer();
    setRefreshing(false);
  }, [refreshFromServer]);

  const closeForms = () => {
    setActiveMovement(null);
    setFormMode(null);
  };

  const openMatchedReview = (movement: any) => {
    setActiveMovement(movement);
    setFormMode('matched');
  };

  const openUnmatchedForm = (movement: any) => {
    setActiveMovement(movement);
    setFormMode('unmatched');
  };

  const handleDismiss = (movement: any) => {
    Alert.alert('Descartar movimiento', '¿Descartar este movimiento? No se registrará como transacción.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: async () => {
          const result = await dismissMovement(movement);
          if (result.error) Alert.alert('Error', result.error.message);
        },
      },
    ]);
  };

  const connectionFor = (movement: any) => connections.find((c: any) => c.id === movement.bank_connection_id);

  const activeScheduled = activeMovement?.matched_scheduled_id ? scheduledById[activeMovement.matched_scheduled_id] : null;
  const activeConnection = activeMovement ? connectionFor(activeMovement) : null;

  const matchedItem = activeScheduled
    ? { ...activeScheduled, amount: activeMovement.amount, origin_account_id: activeConnection?.personal_account_id || activeScheduled.origin_account_id }
    : null;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Movimientos por revisar</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing || loading} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.listContainer}>
          {movements.length === 0 ? (
            <EmptyState
              icon={<Inbox size={48} color={colors.textMuted} />}
              title="Sin movimientos pendientes"
              subtitle="Los movimientos que traigan tus bancos conectados aparecerán acá"
            />
          ) : (
            movements.map((movement: any) => {
              const scheduled = movement.matched_scheduled_id ? scheduledById[movement.matched_scheduled_id] : null;
              return (
                <MovementCard
                  key={movement.id}
                  movement={movement}
                  scheduledTitle={scheduled?.title}
                  onConfirmMatch={() => openMatchedReview(movement)}
                  onCategorize={() => openUnmatchedForm(movement)}
                  onDismiss={() => handleDismiss(movement)}
                />
              );
            })
          )}
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      {/* Caso matched_schedule: misma dinámica que "marcar cuota pagada" */}
      <MarkPaidModal
        visible={formMode === 'matched' && !!matchedItem}
        item={matchedItem}
        accounts={accounts}
        mode="create"
        prefillRealDate={activeMovement?.transaction_date}
        onClose={closeForms}
        onConfirm={async (scheduledId, payload) => {
          const result = await confirmMatchedMovement(activeMovement, scheduledId, payload);
          if (result.error) {
            Alert.alert('Error', result.error.message);
            return;
          }
          closeForms();
        }}
      />

      {/* Caso unmatched (o "no es esta cuota"): formulario completo, igual
          que crear una transacción a mano, prellenado con los datos del
          movimiento bancario. */}
      <BottomSheet visible={formMode === 'unmatched'} onClose={closeForms} title="Categorizar movimiento" snapPoint={0.92}>
        {activeMovement && (
          <NewTransactionForm
            accounts={accounts}
            transactionTypes={transactionTypes}
            benefited={benefited}
            categories={categories}
            subcategories={subcategories}
            currencies={currencies}
            initialValues={{
              type: 'GCD',
              amount: activeMovement.amount,
              title: activeMovement.description,
              execution_date: activeMovement.transaction_date,
              origin_account_id: activeConnection?.personal_account_id || '',
            }}
            submitTitle="Confirmar movimiento"
            onSubmit={(payload) => confirmMovement(activeMovement, payload)}
            onClose={closeForms}
          />
        )}
      </BottomSheet>
    </SafeAreaView>
  );
}

function MovementCard({
  movement,
  scheduledTitle,
  onConfirmMatch,
  onCategorize,
  onDismiss,
}: {
  movement: any;
  scheduledTitle?: string;
  onConfirmMatch: () => void;
  onCategorize: () => void;
  onDismiss: () => void;
}) {
  const isMatched = movement.match_status === 'matched_schedule';

  return (
    <Card style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.description} numberOfLines={1}>{movement.description || 'Movimiento bancario'}</Text>
        <Text style={styles.amount}>{formatCurrency(movement.amount)}</Text>
      </View>
      <Text style={styles.date}>{formatDate(movement.transaction_date)}</Text>

      {isMatched && scheduledTitle && (
        <View style={styles.matchHint}>
          <HelpCircle size={14} color={colors.primary} />
          <Text style={styles.matchHintText}>¿Es el pago de "{scheduledTitle}"?</Text>
        </View>
      )}

      <View style={styles.actionsRow}>
        {isMatched ? (
          <>
            <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={onConfirmMatch}>
              <Check size={14} color={colors.success} />
              <Text style={[styles.actionBtnText, { color: colors.success }]}>Sí, es esta cuota</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={onCategorize}>
              <Text style={styles.actionBtnText}>No es esta cuota</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity style={[styles.actionBtn, styles.confirmBtn]} onPress={onCategorize}>
            <Check size={14} color={colors.success} />
            <Text style={[styles.actionBtnText, { color: colors.success }]}>Categorizar</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.actionBtn, styles.dismissBtn]} onPress={onDismiss}>
          <X size={14} color={colors.error} />
          <Text style={[styles.actionBtnText, { color: colors.error }]}>Descartar</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg,
    paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm,
  },
  backBtn: { padding: spacing.xs },
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  listContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  card: { marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  description: { ...typography.body, color: colors.textPrimary, flex: 1, fontWeight: '600' },
  amount: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
  date: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  matchHint: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm,
    padding: spacing.sm, borderRadius: radius.sm, backgroundColor: `${colors.primary}12`,
  },
  matchHintText: { ...typography.caption, color: colors.primary, flex: 1 },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingVertical: spacing.xs + 2, paddingHorizontal: spacing.sm,
    borderRadius: radius.sm, backgroundColor: colors.bgInput,
  },
  confirmBtn: { backgroundColor: `${colors.success}15` },
  dismissBtn: { backgroundColor: `${colors.error}15` },
  actionBtnText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
});
