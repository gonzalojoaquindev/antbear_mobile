import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ArrowLeft, Plus, Landmark, Trash2, Check } from 'lucide-react-native';
import { FintocWidgetView } from '@fintoc/fintoc-react-native';

import { useLocalBankConnections } from '../../../src/hooks/local/useLocalBankConnections';
import { useLocalAccounts } from '../../../src/hooks/local/useLocalAccounts';
import { FINTOC_PUBLIC_KEY } from '../../../src/config/apiConfig';

import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';

import { colors, spacing, typography, radius } from '../../../src/constants/theme';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active: { label: 'Activa', color: colors.success },
  revoked: { label: 'Desconectada', color: colors.textMuted },
  error: { label: 'Error', color: colors.error },
};

export default function BankConnectionsScreen() {
  const { connections, loading, refreshFromServer, createLinkIntent, waitForExchangeToken, registerConnection, revokeConnection } = useLocalBankConnections();
  const { accounts } = useLocalAccounts();

  const [refreshing, setRefreshing] = useState(false);
  const [connectionToRevoke, setConnectionToRevoke] = useState<any>(null);
  const [revoking, setRevoking] = useState(false);

  // Flujo de conexión en dos pasos: primero elegir a qué cuenta Antbear se
  // vincula (obligatorio, sin esto no sabemos qué saldo ajustar al
  // confirmar movimientos), después el widget de Fintoc.
  const [showAccountStep, setShowAccountStep] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [showWidget, setShowWidget] = useState(false);
  const [widgetOptions, setWidgetOptions] = useState<{ id: string; widget_token: string } | null>(null);
  const [connecting, setConnecting] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshFromServer();
    setRefreshing(false);
  }, [refreshFromServer]);

  const handlePickAccount = async (accountId: string) => {
    setSelectedAccountId(accountId);
    setShowAccountStep(false);
    setConnecting(true);

    const intent = await createLinkIntent();
    if (intent.error || !intent.data?.widget_token) {
      setConnecting(false);
      Alert.alert('Error', intent.error?.message || 'No se pudo iniciar la conexión bancaria');
      return;
    }

    setWidgetOptions({ id: intent.data.id, widget_token: intent.data.widget_token });
    setConnecting(false);
    setShowWidget(true);
  };

  const closeWidget = () => {
    setShowWidget(false);
    setWidgetOptions(null);
    setSelectedAccountId(null);
  };

  const handleWidgetSuccess = async () => {
    if (!widgetOptions || !selectedAccountId) return;
    setConnecting(true);
    setShowWidget(false);

    const tokenResult = await waitForExchangeToken(widgetOptions.id);
    if (tokenResult.error || !tokenResult.data) {
      setConnecting(false);
      setWidgetOptions(null);
      setSelectedAccountId(null);
      Alert.alert('Error', tokenResult.error?.message || 'No se pudo completar la conexión bancaria');
      return;
    }

    const result = await registerConnection({
      exchange_token: tokenResult.data,
      personal_account_id: selectedAccountId,
    });

    setConnecting(false);
    setWidgetOptions(null);
    setSelectedAccountId(null);

    if (result.error) {
      Alert.alert('Error', result.error.message || 'No se pudo conectar la cuenta bancaria');
    }
  };

  const handleWidgetExit = () => {
    closeWidget();
  };

  const confirmRevoke = async () => {
    if (!connectionToRevoke) return;
    setRevoking(true);
    const result = await revokeConnection(connectionToRevoke.id);
    setRevoking(false);
    if (result.error) {
      Alert.alert('Error', result.error.message);
      return;
    }
    setConnectionToRevoke(null);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Bancos</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowAccountStep(true)}
          disabled={connecting}
        >
          {connecting ? <ActivityIndicator size="small" color="#fff" /> : <Plus size={20} color="#fff" />}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing || loading} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.listContainer}>
          {connections.length === 0 ? (
            <EmptyState
              icon={<Landmark size={48} color={colors.textMuted} />}
              title="Sin bancos conectados"
              subtitle="Conecta tu banco para registrar tus transacciones automáticamente"
              action={
                <Button
                  title="Conectar banco"
                  onPress={() => setShowAccountStep(true)}
                  icon={<Plus size={16} color="#fff" />}
                  size="sm"
                />
              }
            />
          ) : (
            connections.map((conn: any) => (
              <BankConnectionCard
                key={conn.id}
                connection={conn}
                onRevoke={() => setConnectionToRevoke(conn)}
              />
            ))
          )}
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      {/* PASO 1: elegir cuenta */}
      <BottomSheet visible={showAccountStep} onClose={() => setShowAccountStep(false)} title="¿A qué cuenta se conecta?">
        <Text style={styles.helperText}>
          Elige la cuenta de Antbear donde se reflejarán los movimientos de este banco.
        </Text>
        {accounts.length === 0 ? (
          <Text style={styles.helperText}>Primero crea una cuenta en "Mis cuentas".</Text>
        ) : (
          accounts.map((account: any) => (
            <TouchableOpacity
              key={account.id}
              style={styles.accountRow}
              onPress={() => handlePickAccount(String(account.id))}
              activeOpacity={0.8}
            >
              <View style={[styles.accountDot, { backgroundColor: account.color || colors.primary }]} />
              <Text style={styles.accountRowLabel}>{account.name}</Text>
            </TouchableOpacity>
          ))
        )}
      </BottomSheet>

      {/* PASO 2: widget de Fintoc, en un modal a pantalla completa (no
          BottomSheet: el WebView necesita su propio control de scroll) */}
      <Modal visible={showWidget} animationType="slide" onRequestClose={handleWidgetExit}>
        <WidgetScreen
          options={widgetOptions}
          onSuccess={handleWidgetSuccess}
          onExit={handleWidgetExit}
        />
      </Modal>

      {/* Confirmación de desconexión */}
      <Modal visible={!!connectionToRevoke} transparent animationType="fade" onRequestClose={() => setConnectionToRevoke(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Desconectar banco</Text>
            <Text style={styles.modalMessage}>
              Dejarás de recibir movimientos automáticos de "{connectionToRevoke?.account_name || connectionToRevoke?.institution_name}". Los movimientos ya importados no se eliminan.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setConnectionToRevoke(null)} style={[styles.modalButton, styles.cancelButton]}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmRevoke} style={[styles.modalButton, styles.deleteButton]} disabled={revoking}>
                <Text style={styles.deleteButtonText}>{revoking ? 'Desconectando...' : 'Desconectar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function WidgetScreen({ options, onSuccess, onExit }: { options: { id: string; widget_token: string } | null; onSuccess: () => void; onExit: () => void }) {
  const insets = useSafeAreaInsets();

  if (!options) return null;

  return (
    <View style={[widgetStyles.root, { paddingTop: insets.top }]}>
      <FintocWidgetView
        options={{
          public_key: FINTOC_PUBLIC_KEY,
          widget_token: options.widget_token,
          holder_type: 'individual',
          product: 'movements',
          country: 'cl',
        }}
        onSuccess={onSuccess}
        onExit={onExit}
      />
    </View>
  );
}

function BankConnectionCard({ connection, onRevoke }: { connection: any; onRevoke: () => void }) {
  const status = STATUS_LABELS[connection.status] || STATUS_LABELS.active;

  return (
    <Card style={styles.connCard}>
      <View style={styles.connHeader}>
        <View style={styles.connIconBg}>
          <Landmark size={18} color={colors.primary} />
        </View>
        <View style={styles.connMeta}>
          <Text style={styles.connInstitution}>{connection.institution_name || connection.institution_code || 'Banco'}</Text>
          <Text style={styles.connAccount}>
            {connection.account_name || 'Cuenta'}
            {connection.account_number ? ` · ${connection.account_number}` : ''}
          </Text>
        </View>
        <Badge label={status.label} color={status.color} />
      </View>
      {connection.status === 'active' && (
        <TouchableOpacity style={styles.revokeBtn} onPress={onRevoke}>
          <Trash2 size={14} color={colors.error} />
          <Text style={styles.revokeBtnText}>Desconectar</Text>
        </TouchableOpacity>
      )}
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
  addBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  listContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  connCard: { marginBottom: spacing.md },
  connHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  connIconBg: {
    width: 42, height: 42, borderRadius: 12, backgroundColor: `${colors.primary}20`,
    alignItems: 'center', justifyContent: 'center',
  },
  connMeta: { flex: 1 },
  connInstitution: { ...typography.h4, color: colors.textPrimary, marginBottom: 2 },
  connAccount: { ...typography.caption, color: colors.textMuted },
  revokeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start',
    marginTop: spacing.md, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm,
    borderRadius: radius.sm, backgroundColor: `${colors.error}15`,
  },
  revokeBtnText: { ...typography.caption, color: colors.error, fontWeight: '600' },
  helperText: { ...typography.body, color: colors.textMuted, marginBottom: spacing.md },
  accountRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  accountDot: { width: 10, height: 10, borderRadius: 5 },
  accountRowLabel: { ...typography.body, color: colors.textPrimary, flex: 1 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center',
    alignItems: 'center', padding: spacing.lg,
  },
  modalContent: {
    width: '100%', maxWidth: 360, backgroundColor: colors.bgCard,
    borderRadius: radius.lg, padding: spacing.lg,
  },
  modalTitle: { ...typography.h4, marginBottom: spacing.sm, color: colors.textPrimary },
  modalMessage: { ...typography.body, color: colors.textMuted, marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  modalButton: {
    minWidth: 100, paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
  },
  cancelButton: { backgroundColor: colors.bgInput },
  cancelButtonText: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
  deleteButton: { backgroundColor: colors.error },
  deleteButtonText: { ...typography.body, fontWeight: '600', color: '#fff' },
});

const widgetStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
