import React, { useState, useMemo } from 'react';
import * as Crypto from 'expo-crypto';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    Alert,
    ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
    Plus,
    Calendar,
    Repeat,
    CreditCard,
    Landmark,
    ChevronRight,
    ChevronLeft,
    RotateCcw,
    Pencil,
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
import { useAccountingPeriodSettings } from '@/src/hooks/local/useAccountingPeriodSettings';
import { getAccountingPeriod, isDateInPeriod } from '@/src/utils/accountingPeriod';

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
import { NewBankLoanForm } from '../../components/planning/NewBankLoanForm';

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

// Detecta planificaciones/programaciones de tipo "Gasto con crédito" (GCC).
// Las filas de "Planificadas" ya traen el código unido (type_transaction_code);
// las de "Programadas" solo traen el id, así que se resuelve contra transactionTypes.
function isCreditItem(item: any, transactionTypes: any[]): boolean {
    const code = item.type_transaction_code
        ?? transactionTypes.find((t: any) => t.id === item.type_transaction_id)?.code;
    return code === 'GCC';
}

type PlanCategory = 'periodica' | 'recurrente' | 'tarjeta' | 'bancario';

// Clasifica una planificación para el filtro de la pestaña "Planificadas".
// Tarjeta de crédito y crédito bancario se resuelven primero porque también
// tienen is_recurrent+ends definidos, pero conceptualmente son su propia
// categoría, no una "Recurrente" genérica. Las "Futura" (sin repetición) se
// agrupan con "Recurrente": ambas tienen una fecha de término definida, a
// diferencia de las "Periódica" que no terminan nunca.
function getPlanCategory(item: any, transactionTypes: any[]): PlanCategory {
    if (isCreditItem(item, transactionTypes)) return 'tarjeta';
    if (item.type_planned_code === 'CBA') return 'bancario';
    if (!item.is_recurrent) return 'recurrente';
    return item.ends == null ? 'periodica' : 'recurrente';
}

const MONTH_NAMES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const WEEKDAY_NAMES = [
    'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado',
];

// Descripción en lenguaje natural de cada cuánto se repite una planificación
// periódica (sin fin), ej. "El 25 de cada mes" o "Cada 1 de enero". Solo
// aplica a periódicas: is_recurrent=true y sin `ends` definido.
function getPeriodicFrequencyLabel(item: any): string | null {
    if (!item.is_recurrent || item.ends != null) return null;
    if (!item.first_payment) return null;

    const date = new Date(item.first_payment);
    if (isNaN(date.getTime())) return null;

    const day = date.getDate();
    const every = Number(item.every) || 1;
    const interval = String(item.interval ?? '').toLowerCase();

    switch (interval) {
        case 'mes':
        case 'meses':
            return every === 1
                ? `El ${day} de cada mes`
                : `El ${day}, cada ${every} meses`;

        case 'año':
        case 'años':
            const month = MONTH_NAMES[date.getMonth()];
            return every === 1
                ? `Cada ${day} de ${month}`
                : `Cada ${day} de ${month}, cada ${every} años`;

        case 'semana':
        case 'semanas':
            const weekday = WEEKDAY_NAMES[date.getDay()];
            return every === 1
                ? `Cada ${weekday}`
                : `Cada ${every} semanas (${weekday})`;

        case 'dia':
        case 'día':
        case 'días':
        case 'día(s)':
            return every === 1 ? 'Todos los días' : `Cada ${every} días`;

        default:
            return `Cada ${every} ${interval}`;
    }
}

// Para planificaciones periódicas (sin fin), las scheduled_transactions se
// generan hasta un tope arbitrario (ver generateScheduledTransactions), por
// lo que mostrarlas todas en el detalle es lento e inútil (ej. 70 años de
// cumpleaños futuros). Se recorta a lo pasado/actual + solo la próxima
// pendiente; el resto no aporta nada y hace más pesado el renderizado.
function getRelevantScheduledItems(items: any[], planned: any): any[] {
    const isPeriodic = !!planned?.is_recurrent && planned?.ends == null;
    if (!isPeriodic) return items;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sorted = [...items].sort(
        (a: any, b: any) =>
            new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime()
    );

    const past = sorted.filter((s: any) => new Date(s.scheduled_date) <= today);
    const future = sorted.filter((s: any) => new Date(s.scheduled_date) > today);

    return future.length > 0 ? [...past, future[0]] : past;
}

export default function PlanningScreen() {

    const [activeTab, setActiveTab] = useState(0);
    const [showNewPlan, setShowNewPlan] = useState(false);
    const [showNewCredit, setShowNewCredit] = useState(false);
    const [showNewBankLoan, setShowNewBankLoan] = useState(false);
    const [planInitialValues, setPlanInitialValues] = useState<PlanInitialValues | undefined>();
    const [refreshing, setRefreshing] = useState(false);
    const [scheduledFilter, setScheduledFilter] = useState('pending');
    const [plannedFilter, setPlannedFilter] = useState('all');

    // Offset de meses respecto al mes actual (0 = mes actual, 1 = siguiente, -1 = anterior...)
    const [scheduledMonthOffset, setScheduledMonthOffset] = useState(0);
    const [markPaidItem, setMarkPaidItem] = useState<any>(null);
    const [detailItem, setDetailItem] = useState<any>(null);
    const [revertingScheduledId, setRevertingScheduledId] = useState<string | null>(null);
    const [editPaidCardItem, setEditPaidCardItem] = useState<any>(null);
    const [editPaidCardTransaction, setEditPaidCardTransaction] = useState<any>(null);
    const [loadingEditPaidCardId, setLoadingEditPaidCardId] = useState<string | null>(null);


    /* ------------------------------------ */
    /* OFFLINE FIRST */
    /* ------------------------------------ */

    const {
        plannedTransactions,
        plannedTransactionTypes,
        transactionTypes,
        createPlannedTransaction,
        reload: reloadPlannedTransactions,
        reloadProgress,
        updatePlannedTransaction,
        deletePlannedTransaction,

    } = useLocalPlannedTransactions();


    const {
        scheduledTransactions,
        reload: reloadScheduledTransactions,
    } = useLocalScheduledTransactions();

    const {
        createTransaction,
        getTransactionByScheduledId,
        revertPaidTransaction,
        updatePaidScheduledTransaction,
    } = useLocalTransactions();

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

    const handleEditPaidScheduled = async (id: string, payload: any) => {
        try {
            const result = await updatePaidScheduledTransaction(id, payload);
            if (result.error) {
                return result;
            }

            const execution_date = payload.execution_date || new Date().toISOString();
            await ScheduledTransactionsRepository.markAsPaid(id, execution_date);

            await reloadScheduledTransactions();
            return { data: true, error: null };
        } catch (err) {
            console.error('Error editando cuota pagada:', err);
            return { data: null, error: { message: 'Error editando cuota pagada' } };
        }
    };

    const handleRevertScheduled = async (id: string) => {
        try {
            const result = await revertPaidTransaction(id);
            if (result.error) {
                return result;
            }

            // unmarkPaidGroup revierte solo `id` si era un pago individual, o
            // el grupo completo de cuotas si `id` pertenecía a un "pago
            // total" (todas comparten settled_transaction_id = result.transactionId).
            await ScheduledTransactionsRepository.unmarkPaidGroup(id, result.transactionId);

            await reloadScheduledTransactions();
            return { data: true, error: null };
        } catch (err) {
            console.error('Error revirtiendo cuota:', err);
            return { data: null, error: { message: 'Error revirtiendo cuota' } };
        }
    };

    // "Pago total de cuotas restantes": una sola transacción real cubre
    // varias cuotas pendientes a la vez, en vez de una por una. Reutiliza
    // createTransaction tal cual (ya acepta un id pre-generado y cualquier
    // scheduled_id) para crear la única transacción, y marca todas las
    // cuotas cubiertas con el mismo settled_transaction_id.
    const handlePayoffRemaining = async (scheduledIds: string[], payload: any) => {
        try {
            if (!scheduledIds || scheduledIds.length === 0) {
                return { data: null, error: { message: 'No hay cuotas pendientes para pagar' } };
            }

            const primaryId = scheduledIds[0];
            const id = Crypto.randomUUID();
            const execution_date = payload.execution_date || new Date().toISOString();

            const result = await createTransaction({
                ...payload,
                id,
                scheduled_id: primaryId,
                execution_date,
            });

            if (result.error) {
                return { data: null, error: result.error };
            }

            await ScheduledTransactionsRepository.markManyAsPaidWithSettlement(scheduledIds, execution_date, id);

            await reloadScheduledTransactions();
            return { data: true, error: null };
        } catch (err) {
            console.error('Error registrando pago total:', err);
            return { data: null, error: { message: 'Error registrando pago total' } };
        }
    };

    const handleGetScheduledTransaction = async (id: string) => {
        return await getTransactionByScheduledId(id);
    };

    const handleUpdatePlanned = async (_id: string, payload: any) => {
        const plannedId = detailItem?.id ?? _id;
        const result = await updatePlannedTransaction(plannedId, payload);

        if (!result.error) {
            try {
                await reloadScheduledTransactions();
            } catch (err) {
                console.error('Error actualizando scheduled después de editar planned', err);
            }
        }

        return result;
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
    const { startDay } = useAccountingPeriodSettings();
    const { categories } = useLocalCategories();
    const { subcategories } = useLocalSubcategories();
    const { benefited } = useLocalBenefited();






    /* ------------------------------------ */

    const onRefresh = async () => {

        setRefreshing(true);

        try {

            await Promise.all([
                reloadPlannedTransactions(),
                reloadProgress(),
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

    const confirmRevertScheduled = (item: any) => {
        Alert.alert(
            'Revertir cuota pagada',
            'Se eliminará la transacción real asociada y el saldo de la cuenta volverá al estado anterior al pago. La cuota quedará pendiente nuevamente.',
            [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Revertir',
                    style: 'destructive',
                    onPress: async () => {
                        setRevertingScheduledId(item.id);
                        const { error } = await handleRevertScheduled(item.id);
                        setRevertingScheduledId(null);
                        if (error) {
                            Alert.alert('Error al revertir', error.message ?? String(error));
                        }
                    },
                },
            ]
        );
    };

    /* ------------------------------------ */

    const handleOpenEditPaidCard = async (item: any) => {
        setLoadingEditPaidCardId(item.id);
        try {
            const transaction = await handleGetScheduledTransaction(item.id);
            if (!transaction) {
                Alert.alert('No encontrada', 'No se encontró la transacción registrada para esta cuota.');
                return;
            }
            setEditPaidCardTransaction(transaction);
            setEditPaidCardItem(item);
        } catch (err: any) {
            Alert.alert('Error', err?.message ?? 'No se pudo cargar la transacción registrada');
        } finally {
            setLoadingEditPaidCardId(null);
        }
    };

    const handleConfirmEditPaidCard = async (id: string, payload: any) => {
        const { error } = await handleEditPaidScheduled(id, payload);
        if (error) {
            Alert.alert('Error al guardar', error.message ?? String(error));
            return;
        }
        setEditPaidCardItem(null);
        setEditPaidCardTransaction(null);
    };

    /* ------------------------------------ */
    /* NAVEGACIÓN POR MES (pestaña Programadas) */
    /* ------------------------------------ */

    // El mes contable puede no calzar con el mes calendario (ej. del 25 de
    // julio al 24 de agosto), según lo configurado en el perfil.
    const scheduledPeriod = useMemo(
        () => getAccountingPeriod(new Date(), startDay, scheduledMonthOffset),
        [startDay, scheduledMonthOffset]
    );

    // Se etiqueta con el mes en que termina el período (ej. ese rango de
    // 25/jul-24/ago se muestra como "Agosto"), que es como la gente suele
    // referirse a su ciclo de pago cuando no calza con el mes calendario.
    const monthLabel = useMemo(() => {
        const label = scheduledPeriod.end.toLocaleDateString('es-CL', {
            month: 'long',
            year: 'numeric',
        });
        return label.charAt(0).toUpperCase() + label.slice(1);
    }, [scheduledPeriod]);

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
                : isDateInPeriod(s.scheduled_date, scheduledPeriod)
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

    const filteredPlanned = plannedTransactions.filter(
        (item: any) =>
            plannedFilter === 'all' ||
            getPlanCategory(item, transactionTypes) === plannedFilter
    );

    // Antes del return, junto a los otros helpers
    // `repetition` es el número real y estable de la cuota (asignado en
    // generateScheduledTransactions), no la posición en la lista — importa
    // desde que existen cuotas "ya pagadas antes de Antbear" que corren el
    // arranque de la numeración (ej. empieza en 10/20, no en 1/20).
    function getInstallmentLabel(item: any): string | null {
        if (!item.planned_id) return null;

        // Periódica (sin fin): el total es un tope arbitrario (ver
        // generateScheduledTransactions), no una cantidad real de cuotas,
        // así que no tiene sentido mostrar "N/total".
        if (item.is_recurrent && item.ends == null) return null;

        const total = Number(item.ends) || 0;
        if (total <= 1) return null;

        return `${item.repetition}/${total}`;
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

                    <TouchableOpacity
                        style={styles.addBtn}
                        onPress={() => setShowNewBankLoan(true)}
                    >
                        <Landmark size={20} color="#fff" />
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

                        <View style={styles.scheduledFilters}>
                            {[
                                { value: 'all', label: 'Todas' },
                                { value: 'periodica', label: 'Periódicas' },
                                { value: 'recurrente', label: 'Recurrentes' },
                                { value: 'tarjeta', label: 'Tarjeta de crédito' },
                                { value: 'bancario', label: 'Créditos bancarios' },
                            ].map(opt => (

                                <TouchableOpacity
                                    key={opt.value}
                                    style={[
                                        styles.sFChip,
                                        plannedFilter === opt.value &&
                                        styles.sFChipActive
                                    ]}
                                    onPress={() =>
                                        setPlannedFilter(opt.value)
                                    }
                                >

                                    <Text
                                        style={[
                                            styles.sFChipText,
                                            plannedFilter === opt.value &&
                                            styles.sFChipTextActive
                                        ]}
                                    >
                                        {opt.label}
                                    </Text>

                                </TouchableOpacity>
                            ))}

                        </View>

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

                        ) : filteredPlanned.length === 0 ? (

                            <EmptyState
                                icon={
                                    <Calendar
                                        size={48}
                                        color={colors.textMuted}
                                    />
                                }
                                title="Sin resultados"
                                subtitle="No hay planificaciones de este tipo"
                            />

                        ) : (

                            filteredPlanned.map((item: any) => {
                                const amount = resolveAmount(item);
                                const typeColor = resolveTypeColor(item, plannedTransactionTypes);
                                const sign = resolveSign(item, plannedTransactionTypes);
                                const isCredit = isCreditItem(item, transactionTypes);
                                const isPeriodic = !!item.is_recurrent && item.ends == null;
                                const periodicLabel = isPeriodic ? getPeriodicFrequencyLabel(item) : null;
                                const repeatLabel = periodicLabel
                                    ? `🔁 ${periodicLabel}`
                                    : (item.is_recurrent && item.interval)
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

                                                {(item.subcategory_icon || item.category_icon) ? (
                                                    <Text style={styles.planCategoryIcon}>
                                                        {item.subcategory_icon || item.category_icon}
                                                    </Text>
                                                ) : null}

                                                <View style={{ flex: 1 }}>

                                                    <View style={styles.planTitleRow}>

                                                        <Text
                                                            style={styles.planDesc}
                                                            numberOfLines={1}
                                                        >
                                                            {item.title ||
                                                                item.notes ||
                                                                '—'}
                                                        </Text>

                                                        {isCredit && (
                                                            <CreditCard
                                                                size={14}
                                                                color={colors.warning}
                                                            />
                                                        )}

                                                    </View>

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

                                                        {!periodicLabel && (
                                                            <Repeat
                                                                size={12}
                                                                color={colors.textMuted}
                                                            />
                                                        )}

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
                                const isCredit = isCreditItem(item, transactionTypes);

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
                                                    <View style={styles.schTitleRow}>
                                                        {(item.subcategory_icon || item.category_icon) ? (
                                                            <Text style={styles.schCategoryIcon}>
                                                                {item.subcategory_icon || item.category_icon}
                                                            </Text>
                                                        ) : null}
                                                        <Text style={styles.schDesc} numberOfLines={1}>{item.title ?? '—'}</Text>
                                                        {isCredit && (
                                                            <CreditCard
                                                                size={13}
                                                                color={colors.warning}
                                                            />
                                                        )}
                                                    </View>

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
                                                    const label = getInstallmentLabel(item);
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

                                            {item.status === 'paid' && (
                                                <View style={styles.schActionsRow}>
                                                    <TouchableOpacity
                                                        style={styles.editSchBtn}
                                                        onPress={() => handleOpenEditPaidCard(item)}
                                                        disabled={loadingEditPaidCardId === item.id}
                                                    >
                                                        {loadingEditPaidCardId === item.id
                                                            ? <ActivityIndicator color={colors.textSecondary} size="small" />
                                                            : <><Pencil size={13} color={colors.textSecondary} /><Text style={styles.editSchBtnText}>Editar</Text></>
                                                        }
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={styles.revertSchBtn}
                                                        onPress={() => confirmRevertScheduled(item)}
                                                        disabled={revertingScheduledId === item.id}
                                                    >
                                                        {revertingScheduledId === item.id
                                                            ? <ActivityIndicator color={colors.error} size="small" />
                                                            : <><RotateCcw size={13} color={colors.error} /><Text style={styles.revertSchBtnText}>Revertir</Text></>
                                                        }
                                                    </TouchableOpacity>
                                                </View>
                                            )}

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

            <BottomSheet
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
                    onClose={() => setShowNewCredit(false)}
                ></NewCreditForm>

            </BottomSheet>

            {/* NEW BANK LOAN */}

            <BottomSheet
                visible={showNewBankLoan}
                onClose={() => setShowNewBankLoan(false)}
                title="Nuevo Crédito Bancario"
                snapPoint={0.95}
            >

                <NewBankLoanForm
                    accounts={accounts}
                    transactionTypes={transactionTypes}
                    plannedTransactionTypes={plannedTransactionTypes}
                    subcategories={subcategories}
                    benefited={benefited}
                    categories={categories}
                    accountsLoading={accountsLoading}
                    onSubmit={handleCreatePlannedTransaction}
                    onClose={() => setShowNewBankLoan(false)}
                ></NewBankLoanForm>

            </BottomSheet>

            <MarkPaidModal
                visible={!!markPaidItem}
                item={markPaidItem}
                accounts={accounts}
                accountsLoading={accountsLoading}
                onClose={() => setMarkPaidItem(null)}
                onConfirm={handleConfirmPaid}
            />

            <MarkPaidModal
                mode="edit"
                visible={!!editPaidCardItem}
                item={editPaidCardItem}
                initialTransaction={editPaidCardTransaction}
                accounts={accounts}
                accountsLoading={accountsLoading}
                onClose={() => { setEditPaidCardItem(null); setEditPaidCardTransaction(null); }}
                onConfirm={handleConfirmEditPaidCard}
            />

            {/* DETAIL */}

            <PlannedDetailSheet
                accounts={accounts}
                accountsLoading={accountsLoading}
                plannedTransactionTypes={plannedTransactionTypes}
                visible={!!detailItem}
                item={detailItem}
                scheduledItems={getRelevantScheduledItems(
                    scheduledTransactions.filter(
                        (s: any) =>
                            s.planned_id ===
                            detailItem?.id
                    ),
                    detailItem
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
                onEditPaidScheduled={async (id, payload) => {
                    return await handleEditPaidScheduled(id, payload);
                }}
                onRevertScheduled={async (id) => {
                    return await handleRevertScheduled(id);
                }}
                onGetScheduledTransaction={async (id) => {
                    return await handleGetScheduledTransaction(id);
                }}
                onPayoffRemaining={async (scheduledIds, payload) => {
                    return await handlePayoffRemaining(scheduledIds, payload);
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

    planCategoryIcon: {
        fontSize: 16,
        marginTop: 1
    },

    planTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs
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

    schTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        marginBottom: 2
    },

    schCategoryIcon: {
        fontSize: 15
    },

    schDesc: {
        ...typography.h4,
        color: colors.textPrimary,
        flexShrink: 1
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
    schActionsRow: {
        flexDirection: 'row',
        gap: spacing.xs,
        marginTop: spacing.sm,
    },
    editSchBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        height: 34,
        borderRadius: radius.sm,
        backgroundColor: colors.bgInput,
        borderWidth: 1,
        borderColor: colors.border,
    },
    editSchBtnText: {
        ...typography.caption,
        color: colors.textSecondary,
        fontWeight: '700',
        fontSize: 12,
    },
    revertSchBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        height: 34,
        borderRadius: radius.sm,
        backgroundColor: `${colors.error}0D`,
        borderWidth: 1,
        borderColor: `${colors.error}40`,
    },
    revertSchBtnText: {
        ...typography.caption,
        color: colors.error,
        fontWeight: '700',
        fontSize: 12,
    },
});
