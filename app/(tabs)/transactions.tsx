import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Plus, ArrowDownLeft, ArrowUpRight, ArrowRightLeft, Inbox, ChevronRight } from 'lucide-react-native';
import { useLocalTransactions } from '@/src/hooks/local/useLocalTransactions';
import { useLocalImportedMovements } from '@/src/hooks/local/useLocalImportedMovements';
import { useLocalAccounts } from '../../src/hooks/local/useLocalAccounts';
import { useLocalCategories } from '../../src/hooks/local/useLocalCategories';
import { useLocalBenefited } from '@/src/hooks/local/useLocalBenefited';
import { useLocalSubcategories } from '@/src/hooks/local/useLocalSubcategories';
import { useLocalCurrencies } from '@/src/hooks/local/useLocalCurrencies';
import { Card } from '../../components/ui/Card';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { TransactionItem } from '../../components/transactions/TransactionItem';
import { NewTransactionForm } from '../../components/transactions/NewTransactionForm';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { formatCurrency, formatDate, getTransactionLabel, getTransactionColor } from '../../src/utils/format';



export default function TransactionsScreen() {

  const [showNewTx, setShowNewTx] = useState(false);
  const [selectedTx, setSelectedTx] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const { movements: pendingMovements } = useLocalImportedMovements();

  // Y el estado del filtro pasa a ser id:
  const [filterType, setFilterType] = useState('');
  const filters = filterType ? { type_id: filterType } : {};  // 👈 type_id, no type
  const { transactions, transactionTypes, loading, fetchTransactions, createTransaction, updateTransaction, deleteTransaction } = useLocalTransactions(filters);
  const { accounts, fetchAccounts } = useLocalAccounts();
  const { currencies } = useLocalCurrencies();
  const { benefited } = useLocalBenefited();
  const { categories } = useLocalCategories();
  const { subcategories } = useLocalSubcategories();



  const typeFilters = [
    { value: '', label: 'Todos' },
    ...transactionTypes.map(t => ({ value: t.id, label: t.name }))
  ];

  const onRefresh = async () => { setRefreshing(true); await fetchTransactions(); setRefreshing(false); };

  const handleDelete = (tx: any) => {
    Alert.alert('Eliminar movimiento', '¿Seguro? Esta acción revertirá el saldo de la cuenta.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => { const { error } = await deleteTransaction(tx.id); if (error) Alert.alert('Error', (error as any).message); else { await fetchAccounts(); setSelectedTx(null); } } },
    ]);
  };

  const handleUpdate = async (payload: any) => {
    if (!selectedTx) return { data: null, error: { message: 'No hay transacción seleccionada' } };
    const result = await updateTransaction(selectedTx.id, payload);
    if (!result.error) {
      await Promise.all([fetchTransactions(), fetchAccounts()]);
      setSelectedTx(null);
    }
    return result;
  };

  const getAmount = (t: any) => Number(t.amount ?? t.income ?? t.expense ?? 0);
  const getTypeCode = (t: any) => String(t.type ?? t.type_name ?? '').toUpperCase();
  const getTypeId = (t: any) => Number(t.type_id ?? 0);
  const isIncome = (t: any) => [2].includes(getTypeId(t)) || ['IDD', 'ADC', 'INGRESO'].includes(getTypeCode(t));
  const isExpense = (t: any) => [1, 4, 5, 6].includes(getTypeId(t)) || ['GCD', 'GCC', 'PCD', 'GASTO'].includes(getTypeCode(t));
  const totalIncome = transactions.filter(isIncome).reduce((s: number, t: any) => s + getAmount(t), 0);
  const totalExpense = transactions.filter(isExpense).reduce((s: number, t: any) => s + getAmount(t), 0);


  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Movimientos</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowNewTx(true)}><Plus size={20} color="#fff" /></TouchableOpacity>
      </View>

      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <ArrowDownLeft size={14} color={colors.success} />
          <Text style={[styles.summaryValue, { color: colors.success }]}>{formatCurrency(totalIncome)}</Text>
          <Text style={styles.summaryLabel}>Ingresos</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <ArrowUpRight size={14} color={colors.error} />
          <Text style={[styles.summaryValue, { color: colors.error }]}>{formatCurrency(totalExpense)}</Text>
          <Text style={styles.summaryLabel}>Gastos</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <ArrowRightLeft size={14} color={colors.primary} />
          <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatCurrency(totalIncome - totalExpense)}</Text>
          <Text style={styles.summaryLabel}>Neto</Text>
        </View>
      </View>

      {pendingMovements.length > 0 && (
        <TouchableOpacity
          style={styles.reviewBanner}
          onPress={() => router.push('/(tabs)/settings/imported-movements')}
          activeOpacity={0.85}
        >
          <Inbox size={16} color={colors.warning} />
          <Text style={styles.reviewBannerText}>
            {pendingMovements.length} movimiento{pendingMovements.length === 1 ? '' : 's'} de tu banco por revisar
          </Text>
          <ChevronRight size={16} color={colors.warning} />
        </TouchableOpacity>
      )}

      <FlatList
        horizontal
        data={typeFilters}
        keyExtractor={i => i.value}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersRow}
        style={{ flexGrow: 0 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, filterType === item.value && styles.filterChipActive]}
            onPress={() => setFilterType(item.value)}
          >
            <Text style={[styles.filterChipText, filterType === item.value && styles.filterChipTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={transactions} keyExtractor={(item: any) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<EmptyState title="Sin movimientos" subtitle={filterType ? 'No hay transacciones con este filtro' : 'Registra tu primer movimiento'} />}
        renderItem={({ item }) => <TransactionItem transaction={item} onPress={() => setSelectedTx(item)} />}
      />

      <BottomSheet visible={showNewTx} onClose={() => setShowNewTx(false)} title="Nueva transacción" snapPoint={0.92}>
        <NewTransactionForm subcategories={subcategories} benefited={benefited} accounts={accounts} categories={categories} currencies={currencies} transactionTypes={transactionTypes} onSubmit={createTransaction} onClose={() => { setShowNewTx(false); fetchAccounts(); }} />
      </BottomSheet>

      <BottomSheet visible={!!selectedTx} onClose={() => setSelectedTx(null)} title="Editar movimiento" snapPoint={0.92}>
        {selectedTx && (
          <View>
            <NewTransactionForm
              accounts={accounts}
              transactionTypes={transactionTypes}
              benefited={benefited}
              categories={categories}
              subcategories={subcategories}
              currencies={currencies}
              initialValues={selectedTx}
              submitTitle="Guardar cambios"
              onSubmit={handleUpdate}
              onClose={() => setSelectedTx(null)}
            />
            <Button title="Eliminar movimiento" variant="danger" onPress={() => handleDelete(selectedTx)} style={{ marginTop: spacing.sm }} />
          </View>
        )}
      </BottomSheet>
    </SafeAreaView>
  );
}

function TransactionDetail({ tx, onDelete }: any) {
  const txColor = getTransactionColor(tx.type);
  return (
    <View>
      <View style={styles.txDetailHeader}>
        <Text style={[styles.txDetailType, { color: txColor }]}>{getTransactionLabel(tx.type)}</Text>
        <Text style={styles.txDetailAmount}>{formatCurrency(tx.amount)}</Text>
      </View>
      <DetailRow label="Titulo" value={tx.title || '—'} />
      <DetailRow label="Cuenta" value={tx.account?.name} />
      {tx.destination_account && <DetailRow label="Destino" value={tx.destination_account.name} />}
      {tx.category && <DetailRow label="Categoría" value={tx.category.name} />}
      <DetailRow label="Fecha" value={formatDate(tx.date)} />
      {tx.notes && <DetailRow label="Notas" value={tx.notes} />}
      <Button title="Eliminar movimiento" variant="danger" onPress={onDelete} style={{ marginTop: spacing.md }} />
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h2, color: colors.textPrimary },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  summaryBar: { flexDirection: 'row', backgroundColor: colors.bgCard, marginHorizontal: spacing.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.sm },
  summaryItem: { flex: 1, alignItems: 'center', gap: 2 },
  summaryDivider: { width: 1, backgroundColor: colors.border },
  summaryValue: { ...typography.h4, fontSize: 14 },
  summaryLabel: { ...typography.caption, color: colors.textMuted },
  reviewBanner: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.sm + 2,
    borderRadius: radius.md, backgroundColor: `${colors.warning}15`,
    borderWidth: 1, borderColor: `${colors.warning}40`,
  },
  reviewBannerText: { ...typography.caption, color: colors.warning, fontWeight: '600', flex: 1 },
  filtersRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
    alignItems: 'center',  // 👈 esto evita que los chips se estiren verticalmente
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
    alignSelf: 'flex-start',  // 👈
  },
  filterChipActive: { backgroundColor: `${colors.primary}20`, borderColor: colors.primary },
  filterChipText: { ...typography.label, color: colors.textMuted },
  filterChipTextActive: { color: colors.primary },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  txDetailHeader: { marginBottom: spacing.md },
  txDetailType: { ...typography.label, marginBottom: spacing.xs },
  txDetailAmount: { fontSize: 32, fontWeight: '700', color: colors.textPrimary },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLabel: { ...typography.body, color: colors.textMuted },
  detailValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
});
