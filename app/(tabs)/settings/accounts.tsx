import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import {
  ArrowLeft,
  Plus,
  CreditCard as Edit2,
  Trash2,
  Wallet,
  CreditCard,
  Banknote,
  Building2,
} from 'lucide-react-native';

import { useLocalAccounts } from '../../../src/hooks/local/useLocalAccounts';

import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { EmptyState } from '../../../components/ui/EmptyState';
import { NewAccountForm } from '../../../components/accounts/NewAccountForm';
import { Badge } from '../../../components/ui/Badge';

import {
  colors,
  spacing,
  typography,
  radius,
} from '../../../src/constants/theme';

import { formatCurrency } from '../../../src/utils/format';

/* const isCreditAccount =
  account.type_code === "CRE" ||
  account.type_code === "CCO"; */

export default function AccountsSettingsScreen() {

  const {
    accounts,
    accountTypes,
    institutions,
    loading,
    fetchAccounts,
    fetchInstitutions,
    createAccount,
    updateAccount,
    deleteAccount,
    totals,
  } = useLocalAccounts();

  const [showForm, setShowForm] =
    useState(false);

  const [editAccount, setEditAccount] =
    useState<any>(null);

  const [refreshing, setRefreshing] =
    useState(false);

  const [accountToDelete, setAccountToDelete] =
    useState<any>(null);

  const [deleting, setDeleting] =
    useState(false);

  /* =====================================================
     REFRESH
  ===================================================== */

  const onRefresh = async () => {

    setRefreshing(true);

    await Promise.all([
      fetchAccounts(),
      fetchInstitutions(),
    ]);

    setRefreshing(false);

  };

  /* =====================================================
     DELETE
  ===================================================== */

  const confirmDelete = async () => {

    if (!accountToDelete) {
      return;
    }

    setDeleting(true);

    const result =
      await deleteAccount(
        accountToDelete.id
      );

    if (result?.error) {

      console.error(
        '❌ Error eliminando cuenta',
        result.error
      );

      setDeleting(false);

      return;

    }

    setAccountToDelete(null);

    setDeleting(false);

    await fetchAccounts();

  };

  const handleDelete = (
    account: any
  ) => {

    setAccountToDelete(account);

  };

  const cancelDelete = () => {

    setAccountToDelete(null);

  };

  /* =====================================================
     SAVE
  ===================================================== */

  const handleSubmit = async (
    payload: any
  ) => {

    if (editAccount) {

      return updateAccount(
        editAccount.id,
        payload
      );

    }

    return createAccount(payload);

  };

  const handleClose = () => {

    setShowForm(false);
    setEditAccount(null);

  };

  /* =====================================================
     RENDER
  ===================================================== */

  return (

    <SafeAreaView
      style={styles.root}
      edges={['top']}
    >

      {/* HEADER */}

      <View style={styles.header}>

        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
        >

          <ArrowLeft
            size={22}
            color={colors.textPrimary}
          />

        </TouchableOpacity>

        <Text style={styles.title}>
          Mis cuentas
        </Text>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {

            setEditAccount(null);
            setShowForm(true);

          }}
        >

          <Plus
            size={20}
            color="#fff"
          />

        </TouchableOpacity>

      </View>

      {/* CONTENT */}

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={
              refreshing || loading
            }
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >

        {/* TOTALS */}

        <View style={styles.summaryRow}>

          <Card
            style={styles.summaryCard}
            elevated
          >

            <Text style={styles.summaryLabel}>
              Dinero real
            </Text>

            <Text
              style={[
                styles.summaryValue,
                {
                  color: colors.success
                }
              ]}
            >
              {
                formatCurrency(
                  totals.totalDebit
                )
              }
            </Text>

          </Card>

          <Card
            style={styles.summaryCard}
            elevated
          >

            <Text style={styles.summaryLabel}>
              Crédito disp.
            </Text>

            <Text
              style={[
                styles.summaryValue,
                {
                  color: colors.warning
                }
              ]}
            >
              {
                formatCurrency(
                  totals.totalCredit
                )
              }
            </Text>

          </Card>

          <Card
            style={styles.summaryCard}
            elevated
          >

            <Text style={styles.summaryLabel}>
              Total disp.
            </Text>

            <Text
              style={[
                styles.summaryValue,
                {
                  color: colors.primary
                }
              ]}
            >
              {
                formatCurrency(
                  totals.totalAvailable
                )
              }
            </Text>

          </Card>

        </View>

        {/* LIST */}

        <View style={styles.listContainer}>

          {
            accounts.length === 0
              ? (

                <EmptyState
                  icon={
                    <Wallet
                      size={48}
                      color={
                        colors.textMuted
                      }
                    />
                  }
                  title="Sin cuentas"
                  subtitle="Crea tu primera cuenta"
                  action={
                    <Button
                      title="Nueva cuenta"
                      onPress={() => {

                        setEditAccount(null);
                        setShowForm(true);

                      }}
                      icon={
                        <Plus
                          size={16}
                          color="#fff"
                        />
                      }
                      size="sm"
                    />
                  }
                />

              )
              : (
                accounts.map(
                  (account: any) => (

                    <AccountCard
                      key={account.id}
                      account={account}
                      accountTypes={accountTypes}
                      onEdit={() => {

                        setEditAccount(
                          account
                        );

                        setShowForm(true);

                      }}
                      onDelete={() =>
                        handleDelete(account)
                      }
                    />

                  )
                )
              )
          }

        </View>

        <View
          style={{
            height: spacing.xl
          }}
        />

      </ScrollView>

      {/* FORM */}

      <BottomSheet
        visible={showForm}
        onClose={handleClose}
        title={
          editAccount
            ? 'Editar cuenta'
            : 'Nueva cuenta'
        }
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

      {/* DELETE MODAL */}

      <Modal
        visible={!!accountToDelete}
        transparent
        animationType="fade"
        onRequestClose={cancelDelete}
      >

        <View style={styles.modalOverlay}>

          <View style={styles.modalContent}>

            <Text style={styles.modalTitle}>
              Eliminar cuenta
            </Text>

            <Text style={styles.modalMessage}>
              ¿Eliminar "
              {accountToDelete?.name}
              "?
            </Text>

            <View style={styles.modalActions}>

              <TouchableOpacity
                onPress={cancelDelete}
                style={[
                  styles.modalButton,
                  styles.cancelButton
                ]}
              >

                <Text
                  style={
                    styles.cancelButtonText
                  }
                >
                  Cancelar
                </Text>

              </TouchableOpacity>

              <TouchableOpacity
                onPress={confirmDelete}
                style={[
                  styles.modalButton,
                  styles.deleteButton
                ]}
                disabled={deleting}
              >

                <Text
                  style={
                    styles.deleteButtonText
                  }
                >
                  {
                    deleting
                      ? 'Eliminando...'
                      : 'Eliminar'
                  }
                </Text>

              </TouchableOpacity>

            </View>

          </View>

        </View>

      </Modal>

    </SafeAreaView>

  );

}

/* =====================================================
   ACCOUNT CARD
===================================================== */

function AccountCard({
  account,
  onEdit,
  onDelete,
  accountTypes
}: {
  account: any;
  onEdit: () => void;
  onDelete: () => void;
  accountTypes: any[];
}) {

  const accentColor =
    account.color ||
    colors.primary;

  const typeId =
    account.type_id;

  /* const isCreditAccount =
    CREDIT_TYPE_IDS.includes(
      Number(typeId)
    ); */

  const selectedType = accountTypes.find(t => t.id === typeId);
  const isCreditCard = selectedType?.code === "CRE";
  const isCheckingAccount = selectedType?.code === "CCO";

  const creditLimit = Number(account.credit_limit || 0);
  const creditUsed = Number(account.credit_used || 0);

  const usedPercent =
    creditLimit > 0
      ? Math.min((creditUsed / creditLimit) * 100, 100)
      : 0;

  return (

    <Card
      style={[styles.accountCard,
      {
        borderLeftColor:
          accentColor,
        borderLeftWidth: 3
      }
      ]}
    >

      <View style={styles.cardHeader}>

        <View
          style={[
            styles.iconBg,
            {
              backgroundColor:
                `${accentColor}20`
            }
          ]}
        >

          {
            isCreditCard
              ? (
                <CreditCard
                  size={18}
                  color={accentColor}
                />
              )
              : (
                <Wallet
                  size={18}
                  color={accentColor}
                />
              )
          }

        </View>

        <View style={styles.cardMeta}>

          <Text style={styles.accountName}>
            {account.name}
          </Text>

          <View style={styles.badgeRow}>

            <Badge
              label={
                account.type_name ||
                'Cuenta'
              }
              color={accentColor}
            />

            {
              account.institution_name && (

                <View
                  style={styles.instRow}
                >

                  <Building2
                    size={11}
                    color={
                      colors.textMuted
                    }
                  />

                  <Text
                    style={
                      styles.instName
                    }
                  >
                    {
                      account.institution_name
                    }
                  </Text>

                </View>

              )
            }

          </View>

        </View>

        <View style={styles.cardActions}>

          <TouchableOpacity
            onPress={onEdit}
            style={styles.actionBtn}
          >

            <Edit2
              size={15}
              color={
                colors.textMuted
              }
            />

          </TouchableOpacity>

          <TouchableOpacity
            onPress={onDelete}
            style={[
              styles.actionBtn,
              styles.deleteBtn
            ]}
          >

            <Trash2
              size={15}
              color={colors.error}
            />

          </TouchableOpacity>

        </View>

      </View>

      {
        isCreditCard ? (

          <View style={styles.metricsGrid}>

            <MetricItem
              label="Límite"
              value={formatCurrency(account.credit_limit || 0)}
              color={colors.textPrimary}
            />

            <MetricItem
              label="Usado"
              value={formatCurrency(account.credit_used || 0)}
              color={colors.warning}
            />

            <MetricItem
              label="Disponible"
              value={formatCurrency(account.available_credit || 0)}
              color={colors.success}
            />

          </View>

        ) : isCheckingAccount ? (

          <>

            <View style={styles.metricsGrid}>

              <MetricItem
                label="Débito"
                value={formatCurrency(account.debit || 0)}
                color={colors.success}
              />

              <MetricItem
                label="Línea de crédito"
                value={formatCurrency(account.credit_limit || 0)}
                color={colors.primary}
              />

            </View>

            <View style={styles.progressContainer}>

              <View style={styles.progressHeader}>

                <Text style={styles.progressTitle}>
                  Uso de línea de crédito
                </Text>

                <Text style={styles.progressPercent}>
                  {usedPercent.toFixed(0)}%
                </Text>

              </View>

              <View style={styles.progressBar}>

                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${usedPercent}%`
                    }
                  ]}
                />

              </View>

              <View style={styles.progressFooter}>

                <Text style={styles.progressLabel}>
                  Usado
                </Text>

                <Text style={styles.progressValue}>
                  {formatCurrency(account.credit_used || 0)}
                </Text>

              </View>

            </View>

          </>

        ) : (

          <View style={styles.metricsGrid}>

            <MetricItem
              label="Balance"
              value={formatCurrency(account.balance || 0)}
              color={colors.textPrimary}
            />

            <MetricItem
              label="Disponible"
              value={formatCurrency(account.available_total || 0)}
              color={colors.success}
            />

          </View>

        )
      }

    </Card>

  );

}

/* =====================================================
   METRIC
===================================================== */

function MetricItem({
  label,
  value,
  color
}: {
  label: string;
  value: string;
  color: string;
}) {

  return (

    <View style={styles.metricItem}>

      <Text style={styles.metricLabel}>
        {label}
      </Text>

      <Text
        style={[
          styles.metricValue,
          { color }
        ]}
      >
        {value}
      </Text>

    </View>

  );

}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg
  },

  scroll: {
    flex: 1
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm
  },

  backBtn: {
    padding: spacing.xs
  },

  title: {
    ...typography.h3,
    color: colors.textPrimary,
    flex: 1
  },

  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },

  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md
  },

  summaryCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm
  },

  summaryLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: 4,
    textAlign: 'center'
  },

  summaryValue: {
    ...typography.h4,
    fontSize: 13,
    fontWeight: '700'
  },

  listContainer: {
    paddingHorizontal: spacing.lg
  },

  accountCard: {
    marginBottom: spacing.md
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md
  },

  iconBg: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm
  },

  cardMeta: {
    flex: 1
  },

  accountName: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: 4
  },

  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs
  },

  instRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },

  instName: {
    ...typography.caption,
    color: colors.textMuted
  },

  cardActions: {
    flexDirection: 'row',
    gap: spacing.xs
  },

  actionBtn: {
    padding: spacing.xs + 2,
    borderRadius: radius.sm,
    backgroundColor: colors.bgInput
  },

  deleteBtn: {
    backgroundColor: `${colors.error}15`
  },

  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },

  metricItem: {
    minWidth: '45%',
    flex: 1
  },

  metricLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: 2
  },

  metricValue: {
    ...typography.body,
    fontWeight: '600'
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg
  },

  modalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.lg
  },

  modalTitle: {
    ...typography.h4,
    marginBottom: spacing.sm,
    color: colors.textPrimary
  },

  modalMessage: {
    ...typography.body,
    color: colors.textMuted,
    marginBottom: spacing.md
  },

  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm
  },

  modalButton: {
    minWidth: 100,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center'
  },

  cancelButton: {
    backgroundColor: colors.bgInput
  },

  cancelButtonText: {
    ...typography.button,
    color: colors.textPrimary
  },

  deleteButton: {
    backgroundColor: colors.error
  },

  deleteButtonText: {
    ...typography.button,
    color: '#fff'
  },


  progressContainer: {
    marginTop: spacing.md,
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  progressTitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },

  progressPercent: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.primary,
  },

  progressBar: {
    height: 10,
    backgroundColor: colors.bgInput,
    borderRadius: 999,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 999,
  },

  progressFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },

  progressLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },

  progressValue: {
    ...typography.body,
    fontWeight: "600",
    color: colors.warning,
  }
});
