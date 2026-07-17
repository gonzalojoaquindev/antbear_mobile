import React, { useState, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
    Plus,
    Calendar,
    Repeat,
    CreditCard,
    ChevronRight,
    ChevronLeft,
} from 'lucide-react-native';

/* import { useAccounts } from '../../src/hooks/useAccounts'; */
/* import { useCategories } from '../../src/hooks/useCategories'; */

import { useLocalPlannedTransactions } from '@/src/hooks/local/useLocalPlannedTransactions';
import { useLocalScheduledTransactions } from '@/src/hooks/local/useLocalScheduledTransactions';
import { useLocalTransactions } from '@/src/hooks/local/useLocalTransactions';
import { ScheduledTransactionsRepository } from '@/src/repositories/ScheduledTransactionsRepository';
import { useLocalCategories } from '@/src/hooks/local/useLocalCategories';
import { useLocalAccounts } from '@/src/hooks/local/useLocalAccounts';
import { useLocalBenefited } from '@/src/hooks/local/useLocalBenefited';
import { useLocalSubcategories } from '@/src/hooks/local/useLocalSubcategories';

import { Card } from '../../components/ui/Card';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';

import {
    NewPlanForm,
    PlanInitialValues,
} from '../../components/planning/NewPlanForm';

import { MarkPaidModal } from '../../components/planning/MarkPaidModal';
import { PlannedDetailSheet } from '../../components/planning/PlannedDetailSheet';
import { NewCreditForm } from '../../components/planning/NewCreditForm';

import {
    colors,
    spacing,
    typography,
    radius,
} from '../../src/constants/theme';

import {
    formatCurrency,
    formatDate,
    getRepeatLabel,
} from '../../src/utils/format';

const STATUS_COLORS: Record<string, string> = {
    pending: colors.warning,
    paid: colors.success,
    cancelled: colors.textMuted,
    overdue: colors.error,
};

const STATUS_LABELS: Record<string, string> = {
    pending: 'Pendiente',
    paid: 'Pagada',
    cancelled: 'Cancelada',
    overdue: 'Vencida',
};

const INTERVAL_LABELS: Record<string, string> = {
    dia: 'día(s)',
    semana: 'semana(s)',
    mes: 'mes(es)',
    año: 'año(s)',

    daily: 'día(s)',
    weekly: 'semana(s)',
    monthly: 'mes(es)',
    annual: 'año(s)',
};

function resolveAmount(item: any): number {
    return parseFloat(
        item.expense ??
        item.income ??
        item.amount ??
        0
    );
}

function resolveTypeColor(
    item: any,
    plannedTransactionTypes: any[]
): string {

    const incomeType = plannedTransactionTypes.find(t => t.code === 'IDD');
    const transferType = plannedTransactionTypes.find(t => t.code === 'TEC');

    if (item.type_transaction_id === incomeType?.id
    ) {
        return colors.success;
    }
    if (
        item.type_transaction_id === transferType?.id
    ) {
        return colors.primary;
    }
    return colors.error;
}

function resolveSign(
    item: any,
    plannedTransactionTypes: any[]
): string {

    const incomeType = plannedTransactionTypes.find(
        t => t.code === 'IDD'
    );

    const transferType = plannedTransactionTypes.find(
        t => t.code === 'TEC'
    );

    if (item.type_transaction_id === incomeType?.id
    ) { return '+'; }
    if (item.type_transaction_id === transferType?.id
    ) { return '↔'; }
    return '-';
}

// Helper: arma una fecha "primer día del mes" sin problemas de timezone
function startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, amount: number): Date {
    return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function isSameMonth(dateStr: string, ref: Date): boolean {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return (
        d.getFullYear() === ref.getFullYear() &&
        d.getMonth() === ref.getMonth()
    );
}

function formatMonthLabel(date: Date): string {
    const label = date.toLocaleDateString('es-CL', {
        month: 'long',
        year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function PlanningScreen() {

    const [activeTab, setActiveTab] = useState(0);
    const [showNewPlan, setShowNewPlan] = useState(false);
    const [showNewCredit, setShowNewCredit] = useState(false);
    const [planInitialValues, setPlanInitialValues] = useState<PlanInitialValues | undefined>();
    const [refreshing, setRefreshing] = useState(false);
    const [scheduledFilter, setScheduledFilter] = useState('pending');

    // Offset de meses respecto al mes actual (0 = mes actual, 1 = siguiente, -1 = anterior...)
    const [scheduledMonthOffset, setScheduledMonthOffset] = useState(0);
    const [markPaidItem, setMarkPaidItem] = useState<any>(null);
    const [detailItem, setDetailItem] = useState<any>(null);


    /* ------------------------------------ */
    /* OFFLINE FIRST */
    /* ------------------------------------ */

    const {
        plannedTransactions,
        plannedTransactionTypes,
        transactionTypes,
        createPlannedTransaction,
        reload: reloadPlannedTransactions,
        updatePlannedTransaction,
        deletePlannedTransaction,

    } = useLocalPlannedTransactions();


    const {
        scheduledTransactions,
        reload: reloadScheduledTransactions,
    } = useLocalScheduledTransactions();

    const { createTransaction } = useLocalTransactions();

    const handleCreatePlannedTransaction = async (payload: any) => {
        const result = await createPlannedTransaction(payload);

        if (!result.error) {
            try {
                await reloadScheduledTransactions();
            } catch (err) {
                console.error('Error actualizando scheduled después de crear planned', err);
            }
        }
        return result;
    };

    const handleUpdateScheduled = async (id: string, payload: any) => {
        try {
            console.log('😊 registrando transaccion desde planning: ', payload)

            if (payload.status === 'paid') {
                const { status, ...transactionPayload } = payload;
                const execution_date = transactionPayload.execution_date || new Date().toISOString();

                const result = await createTransaction({
                    ...transactionPayload,
                    execution_date,
                });

                if (result.error) {
                    return { data: null, error: result.error };
                }

                await ScheduledTransactionsRepository.markAsPaid(id, execution_date);
            } else {
                await ScheduledTransactionsRepository.updateStatus(id, payload.status);
            }

            await reloadScheduledTransactions();
            return { data: true, error: null };
        } catch (err) {
            console.error('Error actualizando scheduled local:', err);
            return { data: null, error: { message: 'Error actualizando cuota programada' } };
        }
    };

    const handleCancelScheduled = async (id: string) => {
        return handleUpdateScheduled(id, { status: 'cancelled' });
    };

    const handleUpdatePlanned = async (_id: string, payload: any) => {
        const plannedId = detailItem?.id ?? _id;
        return await updatePlannedTransaction(plannedId, payload);
    };

    const handleDeletePlanned = async (_id: string) => {
        const plannedId = detailItem?.id ?? _id;
        const result = await deletePlannedTransaction(plannedId);

        if (!result.error) {
            try {
                await reloadScheduledTransactions();
            } catch (err) {
                console.error('Error actualizando scheduled después de borrar planned', err);
            }
        }

        return result;
    };

    function getSystemTypeByCode(
        list: any[],
        code: string
    ) {
        return list.find(t => t.code === code);
    }

    /* ------------------------------------ */


    const { accounts, loading: accountsLoading } = useLocalAccounts();
    const { categories } = useLocalCategories();
    const { subcategories } = useLocalSubcategories();
    const { benefited } = useLocalBenefited();






    /* ------------------------------------ */

    const onRefresh = async () => {

        setRefreshing(true);

        try {

            await Promise.all([
                reloadPlannedTransactions(),
                reloadScheduledTransactions(),
            ]);

        } catch (err) {

            console.error(
                'Error refreshing planning screen',
                err
            );

        } finally {

            setRefreshing(false);
        }
    };

    /* ------------------------------------ */

    const handleMarkPaid = (item: any) => {
        setMarkPaidItem(item);
    };

    /* ------------------------------------ */

    const handleConfirmPaid = async (
        id: string,
        payload: {
            /* real_amount: number;
            real_date: string;
            notes: string;
            real_account_id?: string | null; */
            benefited_id: string,
            subcategory_id: string,
            category_id: string,
            origin_account_id: string,
            destination_account_id: string,
            type_id: string,
            scheduled_id: string,
            notes: string,
            title: string,
            scheduled: number,
            execution_date: string,
            amount: string,
        }
    ) => {

        await handleUpdateScheduled(id, {
            status: 'paid',
            ...payload
        });
    };

    /* ------------------------------------ */
    /* NAVEGACIÓN POR MES (pestaña Programadas) */
    /* ------------------------------------ */

    const referenceMonth = useMemo(
        () => addMonths(startOfMonth(new Date()), scheduledMonthOffset),
        [scheduledMonthOffset]
    );

    const monthLabel = useMemo(
        () => formatMonthLabel(referenceMonth),
        [referenceMonth]
    );

    const goToPreviousMonth = () => {
        setScheduledMonthOffset(prev => prev - 1);
    };

    const goToNextMonth = () => {
        setScheduledMonthOffset(prev => prev + 1);
    };

    const goToCurrentMonth = () => {
        setScheduledMonthOffset(0);
    };

    const filteredScheduled = scheduledTransactions
        .filter((s: any) =>
            // Las vencidas se muestran completas sin importar el mes seleccionado,
            // ya que por definición quedaron atrás y conviene verlas todas juntas
            scheduledFilter === 'overdue'
                ? true
                : isSameMonth(s.scheduled_date, referenceMonth)
        )
        .filter(
            (s: any) =>
                scheduledFilter === 'all' ||
                (
                    s.status === scheduledFilter ||
                    (!s.status && scheduledFilter === 'pending')
                )
        )
        .sort(
            (a: any, b: any) =>
                new Date(a.scheduled_date).getTime() -
                new Date(b.scheduled_date).getTime()
        );

    // Antes del return, junto a los otros helpers
    function getInstallmentLabel(
        item: any,
        allScheduled: any[]
    ): string | null {
        if (!item.planned_id) return null;

        const siblings = allScheduled
            .filter((s: any) => s.planned_id === item.planned_id)
            .sort((a: any, b: any) =>
                new Date(a.scheduled_date).getTime() -
                new Date(b.scheduled_date).getTime()
            );

        const total = siblings.length;
        if (total <= 1) return null;

        const index = siblings.findIndex(
            (s: any) => s.id === item.id
        );

        return `${index + 1}/${total}`;
    }

    /* ------------------------------------ */

    return (

        <SafeAreaView
            style={styles.root}
            edges={['top']}
        >

            {/* HEADER */}

            <View style={styles.header}>

                <Text style={styles.title}>
                    Planificación
                </Text>

                <View style={styles.headerButtons}>

                    <TouchableOpacity
                        style={styles.addBtn}
                        onPress={() => setShowNewPlan(true)}
                    >
                        <Plus size={20} color="#fff" />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.addBtn}
                        onPress={() => setShowNewCredit(true)}
                    >
                        <CreditCard size={20} color="#fff" />
                    </TouchableOpacity>

                </View>

            </View>

            {/* TABS */}

            <View style={styles.tabRow}>

                {['Planificadas', 'Programadas'].map(
                    (tab, i) => (

                        <TouchableOpacity
                            key={tab}
                            style={[
                                styles.tab,
                                activeTab === i &&
                                styles.tabActive
                            ]}
                            onPress={() => setActiveTab(i)}
                        >

                            <Text
                                style={[
                                    styles.tabText,
                                    activeTab === i &&
                                    styles.tabTextActive
                                ]}
                            >
                                {tab}
                            </Text>

                        </TouchableOpacity>
                    )
                )}

            </View>

            {/* CONTENT */}

            <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                    />
                }
            >

                {/* ================================= */}
                {/* PLANNED */}
                {/* ================================= */}

                {activeTab === 0 ? (

                    <View style={styles.listContainer}>

                        {plannedTransactions.length === 0 ? (

                            <EmptyState
                                icon={
                                    <Calendar
                                        size={48}
                                        color={colors.textMuted}
                                    />
                                }
                                title="Sin planes"
                                subtitle="Planifica ingresos y gastos futuros"
                            />

                        ) : (

                            plannedTransactions.map((item: any) => {
                                const amount = resolveAmount(item);
                                const typeColor = resolveTypeColor(item, plannedTransactionTypes);
                                const sign = resolveSign(item, plannedTransactionTypes);
                                const repeatLabel =
                                    item.repeat && item.interval
                                        ? `Cada ${item.every ?? 1} ${INTERVAL_LABELS[item.interval] ?? item.interval}`
                                        : null;

                                return (

                                    <TouchableOpacity
                                        key={item.id}
                                        onPress={() => setDetailItem(item)}
                                        activeOpacity={0.85}
                                    >

                                        <Card style={styles.planCard}>

                                            <View style={styles.planHeader}>

                                                <View
                                                    style={[
                                                        styles.planTypeDot,
                                                        {
                                                            backgroundColor:
                                                                typeColor
                                                        }
                                                    ]}
                                                />

                                                <View style={{ flex: 1 }}>

                                                    <Text
                                                        style={styles.planDesc}
                                                        numberOfLines={1}
                                                    >
                                                        {item.title ||
                                                            item.notes ||
                                                            '—'}
                                                    </Text>

                                                </View>

                                                <View style={{ opacity: 0.4 }}>
                                                    <ChevronRight
                                                        size={16}
                                                        color={colors.textMuted}
                                                    />
                                                </View>

                                            </View>

                                            <Text
                                                style={[
                                                    styles.planAmount,
                                                    { color: typeColor }
                                                ]}
                                            >

                                                {sign !== '↔'
                                                    ? sign
                                                    : ''}

                                                {formatCurrency(amount)}

                                                {item.currency &&
                                                    item.currency !== 'CLP' && (
                                                        <Text style={styles.planCurrency}>
                                                            {' '}
                                                            {item.currency}
                                                        </Text>
                                                    )}

                                            </Text>

                                            {item.total_amount ? (

                                                <Text style={styles.planTotal}>
                                                    Total planificado:{' '}
                                                    {formatCurrency(item.total_amount)}
                                                </Text>

                                            ) : null}

                                            <View style={styles.planFooter}>

                                                {item.first_payment && (

                                                    <View style={styles.planMeta}>

                                                        <Calendar
                                                            size={12}
                                                            color={colors.textMuted}
                                                        />

                                                        <Text style={styles.planMetaText}>
                                                            {formatDate(item.first_payment)}
                                                        </Text>

                                                    </View>
                                                )}

                                                {item.deadline && (

                                                    <View style={styles.planMeta}>

                                                        <Calendar
                                                            size={12}
                                                            color={colors.error}
                                                        />

                                                        <Text
                                                            style={[
                                                                styles.planMetaText,
                                                                { color: colors.error }
                                                            ]}
                                                        >
                                                            Hasta {formatDate(item.deadline)}
                                                        </Text>

                                                    </View>
                                                )}

                                                {repeatLabel && (

                                                    <View style={styles.planMeta}>

                                                        <Repeat
                                                            size={12}
                                                            color={colors.textMuted}
                                                        />

                                                        <Text style={styles.planMetaText}>
                                                            {repeatLabel}
                                                        </Text>

                                                    </View>
                                                )}

                                                {item.pac ? (
                                                    <Badge
                                                        label="PAC"
                                                        color={colors.info}
                                                    />
                                                ) : null}

                                                {item.sync_status === 'pending' && (
                                                    <Badge
                                                        label="Sin sincronizar"
                                                        color={colors.warning}
                                                    />
                                                )}

                                            </View>

                                        </Card>

                                    </TouchableOpacity>
                                );
                            })
                        )}

                    </View>

                ) : (

                    /* ================================= */
                    /* SCHEDULED */
                    /* ================================= */

                    <View style={styles.listContainer}>

                        {/* NAVEGADOR DE MES */}

                        <View
                            style={[
                                styles.monthNav,
                                scheduledFilter === 'overdue' && styles.monthNavDisabled
                            ]}
                            pointerEvents={scheduledFilter === 'overdue' ? 'none' : 'auto'}
                        >

                            <TouchableOpacity
                                style={styles.monthNavBtn}
                                onPress={goToPreviousMonth}
                            >
                                <ChevronLeft size={20} color={colors.textPrimary} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={goToCurrentMonth}
                                style={styles.monthNavLabelWrap}
                            >
                                <Text style={styles.monthNavLabel}>
                                    {scheduledFilter === 'overdue' ? 'Todas las vencidas' : monthLabel}
                                </Text>
                                {scheduledFilter !== 'overdue' && scheduledMonthOffset !== 0 && (
                                    <Text style={styles.monthNavToday}>
                                        Volver a hoy
                                    </Text>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.monthNavBtn}
                                onPress={goToNextMonth}
                            >
                                <ChevronRight size={20} color={colors.textPrimary} />
                            </TouchableOpacity>

                        </View>

                        <View style={styles.scheduledFilters}>
                            {[
                                {
                                    value: 'pending',
                                    label: 'Pendientes'
                                },
                                {
                                    value: 'paid',
                                    label: 'Pagadas'
                                },
                                {
                                    value: 'overdue',
                                    label: 'Vencidas'
                                },
                                {
                                    value: 'all',
                                    label: 'Todas'
                                },
                            ].map(opt => (

                                <TouchableOpacity
                                    key={opt.value}
                                    style={[
                                        styles.sFChip,
                                        scheduledFilter === opt.value &&
                                        styles.sFChipActive
                                    ]}
                                    onPress={() =>
                                        setScheduledFilter(opt.value)
                                    }
                                >

                                    <Text
                                        style={[
                                            styles.sFChipText,
                                            scheduledFilter === opt.value &&
                                            styles.sFChipTextActive
                                        ]}
                                    >
                                        {opt.label}
                                    </Text>

                                </TouchableOpacity>
                            ))}

                        </View>

                        {filteredScheduled.length === 0 ? (

                            <EmptyState
                                title="Sin programaciones"
                                subtitle={
                                    scheduledFilter === 'overdue'
                                        ? 'No tienes transacciones vencidas 🎉'
                                        : `No hay items con este estado en ${monthLabel.toLowerCase()}`
                                }
                            />

                        ) : (

                            filteredScheduled.map((item: any) => {
                                const isActionable =
                                    !item.status ||
                                    item.status === 'pending' ||
                                    item.status === 'overdue';

                                return (

                                    <TouchableOpacity
                                        key={item.id}
                                        activeOpacity={isActionable ? 0.75 : 1}
                                        disabled={!isActionable}
                                        onPress={() => handleMarkPaid(item)}
                                    >

                                        <Card style={styles.schCard}>

                                            <View style={styles.schHeader}>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.schDesc} numberOfLines={1}>{item.title ?? '—'}</Text>

                                                    <Text style={styles.schAmount}>
                                                        {formatCurrency(parseFloat(item.amount ?? 0))}
                                                    </Text>
                                                    <Text style={styles.schDate}>
                                                        {formatDate(item.scheduled_date)}
                                                    </Text>

                                                </View>

                                                <Badge
                                                    label={
                                                        STATUS_LABELS[item.status] ||
                                                        item.status
                                                    }
                                                    color={
                                                        STATUS_COLORS[item.status] ||
                                                        colors.textMuted
                                                    }
                                                />
                                                {/* CUOTA X/Y */}
                                                {(() => {
                                                    const label = getInstallmentLabel(
                                                        item,
                                                        scheduledTransactions   // lista completa, no filtrada
                                                    );
                                                    return label ? (
                                                        <Text style={styles.schInstallment}>
                                                            {label}
                                                        </Text>
                                                    ) : null;
                                                })()}

                                                {isActionable && (
                                                    <View style={{ opacity: 0.4 }}>
                                                        <ChevronRight
                                                            size={16}
                                                            color={colors.textMuted}
                                                        />
                                                    </View>
                                                )}

                                            </View>

                                        </Card>
                                    </TouchableOpacity>
                                );
                            })
                        )}

                    </View>
                )}

                <View style={{ height: spacing.xl }} />

            </ScrollView>

            {/* NEW PLAN */}

            <BottomSheet
                visible={showNewPlan}
                onClose={() => {
                    setShowNewPlan(false);
                    setPlanInitialValues(undefined);
                }}
                title="Nueva planificación"
                snapPoint={0.95}
            >

                <NewPlanForm
                    accounts={accounts}
                    transactionTypes={transactionTypes}
                    plannedTransactionTypes={plannedTransactionTypes}
                    subcategories={subcategories}
                    benefited={benefited}
                    categories={categories}
                    initialValues={planInitialValues}
                    accountsLoading={accountsLoading}
                    onSubmit={handleCreatePlannedTransaction}
                    onClose={() => {
                        setShowNewPlan(false);
                        setPlanInitialValues(undefined);
                    }}

                ></NewPlanForm>

            </BottomSheet>

            {/* NEW CREDIT */}

            {/*   <BottomSheet
        visible={showNewCredit}
        onClose={() => setShowNewCredit(false)}
        title="Nueva Transacción de Crédito"
        snapPoint={0.95}
      >

        <NewCreditForm
          accounts={accounts}
          transactionTypes={transactionTypes}
          plannedTransactionTypes={plannedTransactionTypes}
          subcategories={subcategories}
          benefited={benefited}
          categories={categories}
          accountsLoading={accountsLoading}
          onSubmit={handleCreatePlannedTransaction}
        ></NewCreditForm>
 
      </BottomSheet> */}

            <MarkPaidModal
                visible={!!markPaidItem}
                item={markPaidItem}
                accounts={accounts}
                accountsLoading={accountsLoading}
                onClose={() => setMarkPaidItem(null)}
                onConfirm={handleConfirmPaid}
            />

            {/* DETAIL */}

            <PlannedDetailSheet
                accounts={accounts}
                accountsLoading={accountsLoading}
                visible={!!detailItem}
                item={detailItem}
                scheduledItems={scheduledTransactions.filter(
                    (s: any) =>
                        s.planned_id ===
                        detailItem?.id
                )}
                onClose={() => setDetailItem(null)}
                onUpdate={handleUpdatePlanned}
                onDelete={async (id) => {
                    return await handleDeletePlanned(id);
                }}
                onUpdateScheduled={async (id, payload) => {
                    return await handleUpdateScheduled(id, payload);
                }}
                onCancelScheduled={async (id) => {
                    return await handleCancelScheduled(id);
                }}
            />

        </SafeAreaView>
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
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.sm
    },

    title: {
        ...typography.h2,
        color: colors.textPrimary
    },

    headerButtons: {
        flexDirection: 'row',
        gap: spacing.sm
    },

    addBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center'
    },

    tabRow: {
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.bgCard,
        borderBottomWidth: 1,
        borderBottomColor: colors.border
    },

    tab: {
        flex: 1,
        paddingVertical: spacing.sm,
        alignItems: 'center',
        borderBottomWidth: 2,
        borderBottomColor: 'transparent'
    },

    tabActive: {
        borderBottomColor: colors.primary
    },

    tabText: {
        ...typography.body,
        color: colors.textMuted,
        fontWeight: '500'
    },

    tabTextActive: {
        color: colors.primary,
        fontWeight: '600'
    },

    listContainer: {
        padding: spacing.lg
    },

    planCard: {
        marginBottom: spacing.sm
    },

    planHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: spacing.xs,
        gap: spacing.sm
    },

    planTypeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginTop: 5
    },

    planDesc: {
        ...typography.h4,
        color: colors.textPrimary
    },

    planAmount: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: spacing.xs
    },

    planCurrency: {
        fontSize: 14,
        fontWeight: '400'
    },

    planTotal: {
        ...typography.caption,
        color: colors.textMuted,
        marginBottom: spacing.xs
    },

    planFooter: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.xs,
        alignItems: 'center'
    },

    planMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4
    },

    planMetaText: {
        ...typography.caption,
        color: colors.textMuted
    },

    monthNav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.md,
        backgroundColor: colors.bgCard,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.sm
    },

    monthNavDisabled: {
        opacity: 0.4
    },

    monthNavBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center'
    },

    monthNavLabelWrap: {
        alignItems: 'center'
    },

    monthNavLabel: {
        ...typography.h4,
        color: colors.textPrimary,
        textTransform: 'capitalize'
    },

    monthNavToday: {
        ...typography.caption,
        color: colors.primary,
        marginTop: 2
    },

    scheduledFilters: {
        flexDirection: 'row',
        gap: spacing.xs,
        marginBottom: spacing.md,
        flexWrap: 'wrap'
    },

    sFChip: {
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.bgCard
    },

    sFChipActive: {
        backgroundColor: `${colors.primary}20`,
        borderColor: colors.primary
    },

    sFChipText: {
        ...typography.caption,
        color: colors.textMuted
    },

    sFChipTextActive: {
        color: colors.primary,
        fontWeight: '600'
    },

    schCard: {
        marginBottom: spacing.sm
    },

    schHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: spacing.sm
    },

    schDesc: {
        ...typography.h4,
        color: colors.textPrimary,
        marginBottom: 2
    },

    schDate: {
        ...typography.caption,
        color: colors.textMuted
    },

    schAmounts: { flexDirection: 'row', gap: spacing.lg, marginBottom: spacing.sm },
    schLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
    schAmount: { ...typography.h4, color: colors.textPrimary },
    schActions: { flexDirection: 'row', gap: spacing.xs },
    schBadgeCol: {
        alignItems: 'flex-end',
        gap: 4,
    },
    schInstallment: {
        ...typography.bodySmall,
        color: colors.textMuted,
        fontWeight: '600',
    },
});
