import React, { useState, useEffect, useRef } from 'react';
import {
    Modal, View, Text, StyleSheet, TouchableOpacity, TouchableWithoutFeedback,
    ScrollView, TextInput, Switch, Animated, Dimensions, Platform,
    KeyboardAvoidingView, Alert, ActivityIndicator,
} from 'react-native';
import { X, CreditCard as Edit3, Save, Trash2, Calendar, Repeat, ChevronDown, CircleCheck as CheckCircle, Clock, CircleAlert as AlertCircle, Ban, TrendingDown, TrendingUp, ArrowLeftRight, CreditCard, ChevronRight, Pencil, RotateCcw } from 'lucide-react-native';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';
import { DateField } from '../ui/DateField';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { MarkPaidModal } from './MarkPaidModal';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { formatCurrency, formatDate, formatAmountInput, parseAmountInput } from '../../src/utils/format';
import { resolvePlanTypeId } from '../../src/domain/plannedTransactions/resolvePlanType';
import { validateAlreadyPaidInstallments } from '../../src/domain/plannedTransactions/validateAlreadyPaidInstallments';

const { height: SCREEN_H } = Dimensions.get('window');

/* ── helpers ──────────────────────────────────────────────────── */
const INTERVAL_OPTIONS = [
    { value: 'dia', label: 'Día(s)' },
    { value: 'semana', label: 'Semana(s)' },
    { value: 'mes', label: 'Mes(es)' },
    { value: 'año', label: 'Año(s)' },
];
const CURRENCIES = [
    { value: 'CLP', label: '🇨🇱 CLP' },
    { value: 'USD', label: '🇺🇸 USD' },
    { value: 'EUR', label: '🇪🇺 EUR' },
    { value: 'ARS', label: '🇦🇷 ARS' },
    { value: 'BRL', label: '🇧🇷 BRL' },
    { value: 'MXN', label: '🇲🇽 MXN' },
    { value: 'COP', label: '🇨🇴 COP' },
    { value: 'PEN', label: '🇵🇪 PEN' },
    { value: 'GBP', label: '🇬🇧 GBP' },
];

const STATUS_COLOR: Record<string, string> = {
    pending: colors.warning, paid: colors.success,
    cancelled: colors.textMuted, overdue: colors.error,
};
const STATUS_LABEL: Record<string, string> = {
    pending: 'Pendiente', paid: 'Pagada',
    cancelled: 'Cancelada', overdue: 'Vencida',
};
const STATUS_ICON: Record<string, React.ReactNode> = {
    pending: <Clock size={13} color={colors.warning} />,
    paid: <CheckCircle size={13} color={colors.success} />,
    cancelled: <Ban size={13} color={colors.textMuted} />,
    overdue: <AlertCircle size={13} color={colors.error} />,
};

function typeColor(item: any) {
    const code = item.type_transaction_code ?? item.type;
    if (code === 'IDD') return colors.success;
    if (code === 'TEC') return colors.primary;
    if (code === 'GCC') return colors.warning;
    return colors.error; // GCD u otros
}

function typeIcon(item: any) {
    const code = item.type_transaction_code ?? item.type;
    const c = typeColor(item);
    if (code === 'IDD') return <TrendingUp size={18} color={c} />;
    if (code === 'TEC') return <ArrowLeftRight size={18} color={c} />;
    if (code === 'GCC') return <CreditCard size={18} color={c} />;
    return <TrendingDown size={18} color={c} />;
}

function resolveAmount(item: any) {
    return parseFloat(item.expense ?? item.income ?? item.amount ?? 0);
}

const INTERVAL_LABELS: Record<string, string> = {
    dia: 'día(s)', semana: 'semana(s)', mes: 'mes(es)', año: 'año(s)',
    daily: 'día(s)', weekly: 'semana(s)', monthly: 'mes(es)', annual: 'año(s)',
};

/** Compara fecha programada vs. fecha real de pago (solo día, sin hora). */
function getPaymentTiming(sch: any): { onTime: boolean; days: number; label: string } | null {
    // scheduled_transactions no tiene columna "real_date" (ver
    // ScheduledTransactionsRepository.markAsPaid): la fecha real de pago
    // queda en "execution_date" de esa misma fila.
    const realDate = sch.execution_date ?? sch.real_date;
    if (!realDate || !sch.scheduled_date) return null;

    const scheduled = new Date(sch.scheduled_date);
    scheduled.setHours(0, 0, 0, 0);
    const real = new Date(realDate);
    real.setHours(0, 0, 0, 0);

    const diffDays = Math.round((real.getTime() - scheduled.getTime()) / 86400000);
    if (diffDays <= 0) return { onTime: true, days: 0, label: 'Pagada a tiempo' };
    return { onTime: false, days: diffDays, label: `${diffDays} día${diffDays === 1 ? '' : 's'} de retraso` };
}

/* ── Section divider ─────────────────────────────────────────── */
function SectionDiv({ label }: { label: string }) {
    return (
        <View style={s.secDiv}>
            <View style={s.secLine} />
            <Text style={s.secLabel}>{label}</Text>
            <View style={s.secLine} />
        </View>
    );
}

/* ── Props ───────────────────────────────────────────────────── */
interface Props {
    visible: boolean;
    item: any | null;
    scheduledItems: any[];
    onClose: () => void;
    onUpdate: (id: string, payload: any) => Promise<{ data: any; error: any }>;
    onDelete: (id: string) => Promise<{ error: any }>;
    onUpdateScheduled: (id: string, payload: { real_amount: number; real_date: string; notes: string; status: string }) => Promise<any>;
    onCancelScheduled: (id: string) => Promise<any>;
    onEditPaidScheduled?: (id: string, payload: any) => Promise<any>;
    onRevertScheduled?: (id: string) => Promise<any>;
    onGetScheduledTransaction?: (id: string) => Promise<any>;
    onPayoffRemaining?: (scheduledIds: string[], payload: any) => Promise<any>;
    accounts?: any[];
    accountsLoading?: boolean;
    plannedTransactionTypes?: any[];

}

export function PlannedDetailSheet({
    visible, item, scheduledItems, onClose,
    onUpdate, onDelete, onUpdateScheduled, onCancelScheduled, accounts,
    accountsLoading, plannedTransactionTypes = [],
    onEditPaidScheduled, onRevertScheduled, onGetScheduledTransaction, onPayoffRemaining,
}: Props) {
    const slideAnim = useRef(new Animated.Value(SCREEN_H)).current;

    /* ── edit state ─────────────────────────────────────────────── */
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('CLP');
    const [firstPayment, setFirstPayment] = useState('');
    const [deadline, setDeadline] = useState('');
    const [is_recurrent, setIs_recurrent] = useState(false);
    const [every, setEvery] = useState('1');
    const [interval, setInterval] = useState('mes');
    const [ends, setEnds] = useState('');
    const [alreadyPaidInstallments, setAlreadyPaidInstallments] = useState('0');


    /* ── mark paid modal ─────────────────────────────────────────── */
    const [markPaidItem, setMarkPaidItem] = useState<any>(null);

    /* ── edit paid cuota modal ───────────────────────────────────── */
    const [editPaidItem, setEditPaidItem] = useState<any>(null);
    const [editPaidTransaction, setEditPaidTransaction] = useState<any>(null);
    const [loadingEditPaid, setLoadingEditPaid] = useState(false);
    const [revertingId, setRevertingId] = useState<string | null>(null);

    /* ── pago total de cuotas restantes ──────────────────────────── */
    const [showPayoffModal, setShowPayoffModal] = useState(false);

    /* ── animation ───────────────────────────────────────────────── */
    useEffect(() => {
        if (visible) {
            Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 180 }).start();
        } else {
            Animated.timing(slideAnim, { toValue: SCREEN_H, duration: 250, useNativeDriver: true }).start();
        }
    }, [visible]);

    /* ── populate fields from item ───────────────────────────────── */
    useEffect(() => {
        if (item) {
            setTitle(item.title ?? '');
            setAmount(String(resolveAmount(item)));
            setCurrency(item.currency ?? 'CLP');
            setFirstPayment(item.first_payment ?? '');
            setDeadline(item.deadline ?? item.end_date ?? '');
            setIs_recurrent(item.is_recurrent ?? false);
            setEvery(String(item.every ?? 1));
            setInterval(item.interval ?? item.repeat_type ?? 'mes');
            setEnds(item.ends ? String(item.ends) : '');
            setAlreadyPaidInstallments(String(item.already_paid_installments ?? 0));
            setNotes(item.notes ?? '');
            setEditing(false);
        }
    }, [item?.id]);

    if (!item) return null;

    const amountVal = parseFloat(amount) || 0;
    const tColor = typeColor(item);
    const tIcon = typeIcon(item);
    const catLabel = item.subcategory
        ? `${item.subcategory.icon ?? ''} ${item.category?.name ?? ''} › ${item.subcategory.name}`.trim()
        : item.category ? `${item.category.icon ?? ''} ${item.category.name}`.trim() : null;

    const repLabel = item.is_recurrent && (item.interval ?? item.repeat_type)
        ? `Cada ${item.every ?? 1} ${INTERVAL_LABELS[item.interval ?? item.repeat_type] ?? item.interval ?? item.repeat_type}`
        : null;

    const pendingCount = scheduledItems.filter(s => s.status === 'pending').length;
    const paidCount = scheduledItems.filter(s => s.status === 'paid').length;
    const totalScheduled = scheduledItems.length;

    // Cuotas pagadas antes de registrar la planificación en Antbear (no
    // existen como scheduled_transactions, así que no las cuentan
    // pendingCount/paidCount arriba, pero sí forman parte del progreso real
    // de la deuda).
    const alreadyPaidVal = Number(item.already_paid_installments ?? 0);
    // Ninguna cuota real (paid/cancelled) impide seguir corrigiendo este
    // valor sin riesgo de desincronizar pagos ya registrados.
    const hasRealActivity = scheduledItems.some((s: any) => s.status === 'paid' || s.status === 'cancelled');

    // Cuotas ordenadas por fecha programada, solo para el orden de la lista
    // — el número mostrado usa `repetition` (el número real y estable de
    // cada cuota), no la posición en este arreglo, porque con cuotas ya
    // pagadas antes de Antbear la primera fila real puede ser, por ejemplo,
    // la 10/20, no la 1/20.
    const sortedScheduledItems = [...scheduledItems].sort(
        (a: any, b: any) =>
            new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime()
    );
    // La recurrencia periódica (sin fin) no tiene un total real de cuotas
    // (ver generateScheduledTransactions), así que no se numeran.
    const showInstallmentIndex = !(item.is_recurrent && item.ends == null) && Number(item.ends ?? 0) > 1;

    // Pago total de cuotas restantes: solo tiene sentido con más de una
    // pendiente (para 1 sola ya está "Marcar pagada" en esa misma fila).
    const pendingScheduledItems = sortedScheduledItems.filter((s: any) => s.status === 'pending');
    const remainingTotal = pendingScheduledItems.reduce((sum: number, s: any) => sum + (parseFloat(s.amount) || 0), 0);
    const payoffItem = pendingScheduledItems.length > 1
        ? {
            id: 'payoff',
            scheduled_date: new Date().toISOString(),
            status: 'pending',
            amount: remainingTotal,
            origin_account_id: item.origin_account_id ?? null,
            origin_account_name: item.origin_account_name,
            title: item.title,
            notes: '',
            benefited_id: item.benefited_id,
            subcategory_id: item.subcategory_id,
            category_id: item.category_id,
            type_transaction_id: item.type_transaction_id,
        }
        : null;

    // Progreso de la planificación recurrente con fin definido (ends),
    // incluyendo las cuotas ya pagadas antes de Antbear.
    const recurrenceTotal = item.ends ?? totalScheduled;
    const totalPaidForProgress = paidCount + alreadyPaidVal;
    const progressRatio = recurrenceTotal > 0 ? Math.min(totalPaidForProgress / recurrenceTotal, 1) : 0;
    const showProgress = item.is_recurrent && !!item.ends;

    /* ── handlers ────────────────────────────────────────────────── */
    const handleSave = async () => {
        const endsVal = ends ? parseInt(ends) : null;
        const alreadyPaidInstallmentsVal = parseInt(alreadyPaidInstallments) || 0;

        if (is_recurrent && endsVal && !hasRealActivity) {
            const validationError = validateAlreadyPaidInstallments(alreadyPaidInstallmentsVal, endsVal);
            if (validationError) {
                Alert.alert('Cuotas ya pagadas', validationError);
                return;
            }
        }

        setSaving(true);
        const payload: any = {
            // Campos que este formulario no edita: se preservan tal cual venían
            // en `item`, porque el UPDATE sobrescribe la fila completa y de lo
            // contrario quedarían en null en cada edición.
            category_id: item.category_id ?? null,
            subcategory_id: item.subcategory_id ?? null,
            benefited_id: item.benefited_id ?? null,
            origin_account_id: item.origin_account_id ?? null,
            destination_account_id: item.destination_account_id ?? null,
            type_transaction_id: item.type_transaction_id ?? null,
            pac: item.pac ?? 0,

            title: title.trim() || '—',
            notes: notes.trim() || null,
            currency,
            first_payment: firstPayment || null,
            deadline: deadline || null,
            end_date: deadline || null,
            is_recurrent,
            every: parseInt(every) || 1,
            interval: interval || null,
            repeat_interval: parseInt(every) || 1,
            ends: endsVal,
            // Bloqueado una vez que existe alguna cuota real pagada/cancelada
            // dentro de Antbear, para no desincronizar pagos ya registrados.
            already_paid_installments: hasRealActivity ? (item.already_paid_installments ?? 0) : alreadyPaidInstallmentsVal,
            total_amount: is_recurrent && endsVal ? amountVal * endsVal : null,
            // Se recalcula junto con is_recurrent/ends para que no quede
            // desincronizado del tipo real de la planificación (ver NewPlanForm).
            type_planned_transaction_id: resolvePlanTypeId(is_recurrent, endsVal, plannedTransactionTypes),
        };
        // update amount fields
        const isIncome = item.type_transaction_id === 2 || item.type === 'IDD';
        payload.amount = amountVal;
        payload.expense = isIncome ? null : amountVal;
        payload.income = isIncome ? amountVal : null;

        const id = item.id ?? item.id;
        const { error } = await onUpdate(id, payload);
        setSaving(false);
        if (error) Alert.alert('Error al guardar', error.message ?? String(error));
        else setEditing(false);
    };

    const handleDelete = () => {
        Alert.alert(
            'Eliminar planificación',
            `¿Eliminar "${item.title ?? 'esta planificación'}" y todas sus ${totalScheduled} cuotas programadas?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar todo',
                    style: 'destructive',
                    onPress: async () => {
                        setDeleting(true);
                        const id = item.id ?? item.id;
                        await onDelete(id);
                        setDeleting(false);
                        onClose();
                    },
                },
            ]
        );
    };

    const handleConfirmPaid = async (id: string, payload: { real_amount: number; real_date: string; notes: string }) => {
        await onUpdateScheduled(id, { ...payload, status: 'paid' });
    };

    const handleCancelScheduled = (id: string) => {
        Alert.alert('Cancelar cuota', '¿Cancelar esta cuota programada?', [
            { text: 'No', style: 'cancel' },
            { text: 'Cancelar cuota', style: 'destructive', onPress: () => onCancelScheduled(id) },
        ]);
    };

    const handleOpenEditPaid = async (sch: any) => {
        if (!onGetScheduledTransaction || !onEditPaidScheduled) return;
        setLoadingEditPaid(true);
        try {
            const transaction = await onGetScheduledTransaction(sch.id);
            if (!transaction) {
                Alert.alert('No encontrada', 'No se encontró la transacción registrada para esta cuota.');
                return;
            }
            setEditPaidTransaction(transaction);
            setEditPaidItem(sch);
        } catch (err: any) {
            Alert.alert('Error', err?.message ?? 'No se pudo cargar la transacción registrada');
        } finally {
            setLoadingEditPaid(false);
        }
    };

    const handleConfirmEditPaid = async (id: string, payload: any) => {
        if (!onEditPaidScheduled) return;
        const { error } = await onEditPaidScheduled(id, payload);
        if (error) {
            Alert.alert('Error al guardar', error.message ?? String(error));
            return;
        }
        setEditPaidItem(null);
        setEditPaidTransaction(null);
    };

    const handleRevertScheduled = (sch: any) => {
        Alert.alert(
            'Revertir cuota pagada',
            'Se eliminará la transacción real asociada y el saldo de la cuenta volverá al estado anterior al pago. La cuota quedará pendiente nuevamente.',
            [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Revertir',
                    style: 'destructive',
                    onPress: async () => {
                        if (!onRevertScheduled) return;
                        setRevertingId(sch.id);
                        const { error } = await onRevertScheduled(sch.id);
                        setRevertingId(null);
                        if (error) {
                            Alert.alert('Error al revertir', error.message ?? String(error));
                        }
                    },
                },
            ]
        );
    };
    const handleConfirmPayoff = async (_ignoredId: string, payload: any) => {
        if (!onPayoffRemaining) return;
        const { error } = await onPayoffRemaining(pendingScheduledItems.map((s: any) => s.id), payload);
        if (error) {
            Alert.alert('Error al registrar el pago', error.message ?? String(error));
        }
    };

    console.log('PlannedDetailSheet item:', JSON.stringify(item, null, 2));

    return (
        <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={s.overlay} />
            </TouchableWithoutFeedback>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={s.kvWrap}
                pointerEvents="box-none"
            >
                <Animated.View style={[s.sheet, { transform: [{ translateY: slideAnim }] }]}>
                    {/* ── Drag handle ─────────────────────────────────────── */}
                    <View style={s.handle} />

                    {/* ── Header ──────────────────────────────────────────── */}
                    <View style={s.header}>
                        <View style={[s.headerIconWrap, { backgroundColor: `${tColor}18` }]}>
                            {tIcon}
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.headerTitle} numberOfLines={1}>
                                {item.title ?? '—'}
                            </Text>
                            {!!item.type_planned_name && (
                                <Text style={s.headerSub}>{item.type_planned_name}</Text>
                            )}
                        </View>
                        <View style={s.headerActions}>
                            {!editing && (
                                <TouchableOpacity style={s.headerBtn} onPress={() => setEditing(true)}>
                                    <Edit3 size={16} color={colors.textSecondary} />
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={s.headerBtn} onPress={onClose}>
                                <X size={18} color={colors.textMuted} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView
                        style={s.scroll}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ paddingBottom: spacing.xxl }}
                    >
                        {/* ── Summary row ───────────────────────────────────── */}
                        {!editing && (
                            <View style={s.summaryRow}>
                                <View style={s.summaryItem}>
                                    <Text style={s.summaryLabel}>Monto</Text>
                                    <Text style={[s.summaryValue, { color: tColor }]}>
                                        {formatCurrency(resolveAmount(item))}
                                    </Text>
                                    {item.currency && item.currency !== 'CLP' && (
                                        <Text style={s.summaryCurrency}>{item.currency}</Text>
                                    )}
                                </View>
                                {(item.first_payment) && (
                                    <View style={s.summaryItem}>
                                        <Text style={s.summaryLabel}>Primer pago</Text>
                                        <Text style={s.summaryValue}>{formatDate(item.first_payment ?? item.start_date)}</Text>
                                    </View>
                                )}
                                <View style={s.summaryItem}>
                                    <Text style={s.summaryLabel}>Programadas</Text>
                                    <Text style={s.summaryValue}>{paidCount}/{totalScheduled}</Text>
                                    <Text style={s.summaryMeta}>{pendingCount} pend.</Text>
                                </View>
                            </View>
                        )}

                        {/* ── Progreso de la recurrencia ───────────────────── */}
                        {!editing && showProgress && (
                            <View style={s.progressWrap}>
                                <View style={s.progressHeader}>
                                    <Text style={s.progressLabel}>Progreso</Text>
                                    <Text style={s.progressValue}>
                                        {totalPaidForProgress}/{recurrenceTotal} · {Math.round(progressRatio * 100)}%
                                    </Text>
                                </View>
                                <View style={s.progressTrack}>
                                    <View style={[s.progressFill, { width: `${progressRatio * 100}%`, backgroundColor: tColor }]} />
                                </View>
                                {alreadyPaidVal > 0 && (
                                    <Text style={s.progressNote}>
                                        Incluye {alreadyPaidVal} cuota{alreadyPaidVal === 1 ? '' : 's'} pagada{alreadyPaidVal === 1 ? '' : 's'} antes de registrar esta planificación
                                    </Text>
                                )}
                            </View>
                        )}

                        {/* ── Tags row ──────────────────────────────────────── */}
                        {!editing && (
                            <View style={s.tagsRow}>
                                {catLabel && <Badge label={catLabel} color={item.category?.color ?? colors.primary} />}
                                {item.benefited_name && <Badge label={`👤 ${item.benefited_name}`} color={colors.textSecondary} />}
                                {repLabel && (
                                    <View style={s.metaItem}>
                                        <Repeat size={11} color={colors.textMuted} />
                                        <Text style={s.metaText}>{repLabel}</Text>
                                    </View>
                                )}
                                {!!item.ends && (
                                    <View style={s.metaItem}>
                                        <Calendar size={11} color={colors.textMuted} />
                                        <Text style={s.metaText}>{item.ends} veces</Text>
                                    </View>
                                )}
                                {item.pac && <Badge label="PAC" color={colors.primary} />}
                            </View>
                        )}

                        {/* ── Edit form ─────────────────────────────────────── */}
                        {editing && (
                            <View style={s.editForm}>
                                <SectionDiv label="EDITAR PLANIFICACIÓN" />

                                <View style={s.fieldWrap}>
                                    <Text style={s.fieldLabel}>Monto</Text>
                                    <View style={[s.amountInput, { borderColor: `${tColor}60` }]}>
                                        <Text style={[s.amountPrefix, { color: tColor }]}>$</Text>
                                        <TextInput
                                            style={[s.amountText, { color: tColor }]}
                                            value={formatAmountInput(amount)}
                                            onChangeText={(v) => setAmount(parseAmountInput(v))}
                                            keyboardType="number-pad"
                                            selectTextOnFocus
                                            placeholderTextColor={colors.textMuted}
                                        />
                                    </View>
                                </View>

                                <Select label="Moneda" value={currency} options={CURRENCIES} onChange={setCurrency} />

                                <View style={s.fieldWrap}>
                                    <Text style={s.fieldLabel}>Descripción</Text>
                                    <TextInput
                                        style={s.textInput}
                                        value={title}
                                        onChangeText={setTitle}
                                        placeholder="Descripción..."
                                        placeholderTextColor={colors.textMuted}
                                        autoCapitalize="sentences"
                                    />
                                </View>

                                <DateField
                                    label="Fecha primer pago"
                                    value={firstPayment}
                                    onChange={setFirstPayment}
                                />

                                <DateField
                                    label="Fecha límite (opcional)"
                                    value={deadline}
                                    onChange={setDeadline}
                                    minDate={firstPayment}
                                />

                                <View style={s.toggleRow}>
                                    <Text style={s.fieldLabel}>Repetir</Text>
                                    <Switch
                                        value={is_recurrent}
                                        onValueChange={setIs_recurrent}
                                        trackColor={{ false: colors.border, true: `${colors.primary}80` }}
                                        thumbColor={is_recurrent ? colors.primary : colors.textMuted}
                                    />
                                </View>

                                {is_recurrent && (
                                    <>
                                        <View style={s.everyRow}>
                                            <View style={{ flex: 1 }}>
                                                <Input label="Cada" value={every} onChangeText={setEvery} keyboardType="number-pad" placeholder="1" />
                                            </View>
                                            <View style={{ flex: 2, marginLeft: spacing.sm }}>
                                                <Select label="Intervalo" value={interval} options={INTERVAL_OPTIONS} onChange={setInterval} />
                                            </View>
                                        </View>
                                        <View style={s.fieldWrap}>
                                            <Text style={s.fieldLabel}>Termina después de (repeticiones)</Text>
                                            <TextInput
                                                style={s.textInput}
                                                value={ends}
                                                onChangeText={setEnds}
                                                keyboardType="number-pad"
                                                placeholder="Ej: 12"
                                                placeholderTextColor={colors.textMuted}
                                            />
                                        </View>

                                        {!!ends && (
                                            <View style={s.fieldWrap}>
                                                <Text style={s.fieldLabel}>Cuotas ya pagadas antes de registrar esto en Antbear</Text>
                                                <TextInput
                                                    style={[s.textInput, hasRealActivity && s.textInputDisabled]}
                                                    value={alreadyPaidInstallments}
                                                    onChangeText={setAlreadyPaidInstallments}
                                                    keyboardType="number-pad"
                                                    placeholder="0"
                                                    placeholderTextColor={colors.textMuted}
                                                    editable={!hasRealActivity}
                                                />
                                                <Text style={s.fieldHint}>
                                                    {hasRealActivity
                                                        ? 'No editable: ya hay cuotas pagadas o canceladas registradas en Antbear para esta planificación.'
                                                        : 'No generan cuotas programadas ni afectan tus cuentas — la próxima cuota que Antbear gestione empezará después de estas.'}
                                                </Text>
                                            </View>
                                        )}
                                    </>
                                )}

                                <View style={s.fieldWrap}>
                                    <Text style={s.fieldLabel}>Comentarios (opcional)</Text>
                                    <TextInput
                                        style={[s.textInput, { minHeight: 64, textAlignVertical: 'top', paddingTop: spacing.sm }]}
                                        value={title}
                                        onChangeText={setTitle}
                                        placeholder="Notas..."
                                        placeholderTextColor={colors.textMuted}
                                        multiline
                                        autoCapitalize="sentences"
                                    />
                                </View>

                                <View style={s.editActions}>
                                    <TouchableOpacity style={s.cancelEditBtn} onPress={() => setEditing(false)} disabled={saving}>
                                        <Text style={s.cancelEditText}>Cancelar</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[s.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSave} disabled={saving}>
                                        {saving
                                            ? <ActivityIndicator color="#fff" size="small" />
                                            : <><Save size={15} color="#fff" /><Text style={s.saveText}>Guardar</Text></>
                                        }
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}
                        {/* ── Delete planned ────────────────────────────────── */}
                        <SectionDiv label="ZONA DE PELIGRO" />
                        <TouchableOpacity
                            style={[s.deleteBtn, deleting && { opacity: 0.6 }]}
                            onPress={handleDelete}
                            disabled={deleting}
                        >
                            {deleting
                                ? <ActivityIndicator color={colors.error} size="small" />
                                : <><Trash2 size={16} color={colors.error} /><Text style={s.deleteBtnText}>Eliminar planificación y todas sus cuotas</Text></>
                            }
                        </TouchableOpacity>

                        {/* ── Scheduled transactions list ───────────────────── */}
                        <SectionDiv label={`CUOTAS PROGRAMADAS (${totalScheduled})`} />

                        {payoffItem && (
                            <TouchableOpacity style={s.payoffBtn} onPress={() => setShowPayoffModal(true)}>
                                <CheckCircle size={15} color="#fff" />
                                <Text style={s.payoffBtnText}>
                                    Pagar total restante ({pendingScheduledItems.length} cuotas) · {formatCurrency(remainingTotal)}
                                </Text>
                            </TouchableOpacity>
                        )}

                        {sortedScheduledItems.length === 0 ? (
                            <View style={s.emptyScheduled}>
                                <Calendar size={28} color={colors.textMuted} />
                                <Text style={s.emptyText}>No hay cuotas programadas</Text>
                            </View>
                        ) : (
                            (() => {
                                // Cuotas cubiertas por un "pago total" comparten
                                // settled_transaction_id — se colapsan en una
                                // sola BulkPaidCard en vez de N filas repetidas.
                                const renderedPayoffGroups = new Set<string>();

                                return sortedScheduledItems.map((sch: any) => {
                                    if (sch.settled_transaction_id) {
                                        if (renderedPayoffGroups.has(sch.settled_transaction_id)) return null;
                                        renderedPayoffGroups.add(sch.settled_transaction_id);
                                        const group = sortedScheduledItems.filter(
                                            (s: any) => s.settled_transaction_id === sch.settled_transaction_id
                                        );
                                        return (
                                            <BulkPaidCard
                                                key={sch.settled_transaction_id}
                                                group={group}
                                                reverting={revertingId === sch.id}
                                                onRevert={() => handleRevertScheduled(sch)}
                                            />
                                        );
                                    }

                                const sc = STATUS_COLOR[sch.status] ?? colors.textMuted;
                                const sl = STATUS_LABEL[sch.status] ?? sch.status;
                                const si = STATUS_ICON[sch.status] ?? null;
                                const isPending = sch.status === 'pending';
                                const installmentLabel = showInstallmentIndex
                                    ? `${sch.repetition}/${item.ends}`
                                    : null;
                                const timing = sch.status === 'paid' ? getPaymentTiming(sch) : null;

                                return (
                                    <View key={sch.id} style={s.schCard}>
                                        {/* Left accent bar */}
                                        <View style={[s.schAccent, { backgroundColor: sc }]} />

                                        <View style={s.schBody}>
                                            <View style={s.schTop}>
                                                <View style={{ flex: 1 }}>
                                                    <View style={s.metaItem}>
                                                        <Calendar size={12} color={colors.textMuted} />
                                                        <Text style={s.schDate}>
                                                            {installmentLabel ? `Cuota ${installmentLabel} · ` : ''}
                                                            {formatDate(sch.scheduled_date)}
                                                        </Text>
                                                    </View>
                                                    <Text style={[s.schAmount, { color: isPending ? colors.warning : sc }]}>
                                                        {formatCurrency(parseFloat(sch.amount ?? 0))}
                                                    </Text>
                                                </View>

                                                <View style={s.schRight}>
                                                    <View style={[s.statusPill, { backgroundColor: `${sc}18`, borderColor: `${sc}40` }]}>
                                                        {si}
                                                        <Text style={[s.statusText, { color: sc }]}>{sl}</Text>
                                                    </View>

                                                    {sch.real_amount != null && (
                                                        <Text style={[s.schRealAmount, { color: colors.success }]}>
                                                            Real: {formatCurrency(parseFloat(sch.real_amount))}
                                                        </Text>
                                                    )}
                                                </View>
                                            </View>

                                            {timing && (
                                                <View style={s.timingRow}>
                                                    {timing.onTime
                                                        ? <CheckCircle size={11} color={colors.success} />
                                                        : <AlertCircle size={11} color={colors.warning} />
                                                    }
                                                    <Text style={[s.timingText, { color: timing.onTime ? colors.success : colors.warning }]}>
                                                        {timing.label} · {formatDate(sch.execution_date ?? sch.real_date)}
                                                    </Text>
                                                </View>
                                            )}

                                            {sch.notes ? (
                                                <Text style={s.schNotes} numberOfLines={1}>{sch.notes}</Text>
                                            ) : null}

                                            {isPending && (
                                                <View style={s.schActions}>
                                                    <TouchableOpacity style={s.payBtn} onPress={() => setMarkPaidItem(sch)}>
                                                        <CheckCircle size={13} color="#fff" />
                                                        <Text style={s.payBtnText}>Marcar pagada</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity style={s.cancelSchBtn} onPress={() => handleCancelScheduled(sch.id)}>
                                                        <Ban size={13} color={colors.textMuted} />
                                                    </TouchableOpacity>
                                                </View>
                                            )}

                                            {sch.status === 'paid' && (
                                                <View style={s.schActions}>
                                                    <TouchableOpacity
                                                        style={s.editPaidBtn}
                                                        onPress={() => handleOpenEditPaid(sch)}
                                                        disabled={loadingEditPaid}
                                                    >
                                                        {loadingEditPaid
                                                            ? <ActivityIndicator color={colors.textSecondary} size="small" />
                                                            : <><Pencil size={13} color={colors.textSecondary} /><Text style={s.editPaidBtnText}>Editar</Text></>
                                                        }
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        style={s.revertBtn}
                                                        onPress={() => handleRevertScheduled(sch)}
                                                        disabled={revertingId === sch.id}
                                                    >
                                                        {revertingId === sch.id
                                                            ? <ActivityIndicator color={colors.error} size="small" />
                                                            : <><RotateCcw size={13} color={colors.error} /><Text style={s.revertBtnText}>Revertir</Text></>
                                                        }
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                        </View>
                                    </View>
                                );
                                });
                            })()
                        )}


                    </ScrollView>
                </Animated.View>
            </KeyboardAvoidingView>

            <MarkPaidModal
                accounts={accounts}
                accountsLoading={accountsLoading}

                visible={!!markPaidItem}
                item={markPaidItem}
                onClose={() => setMarkPaidItem(null)}
                onConfirm={handleConfirmPaid}
            />

            <MarkPaidModal
                accounts={accounts}
                accountsLoading={accountsLoading}

                mode="edit"
                visible={!!editPaidItem}
                item={editPaidItem}
                initialTransaction={editPaidTransaction}
                onClose={() => { setEditPaidItem(null); setEditPaidTransaction(null); }}
                onConfirm={handleConfirmEditPaid}
            />

            <MarkPaidModal
                accounts={accounts}
                accountsLoading={accountsLoading}

                visible={showPayoffModal && !!payoffItem}
                item={payoffItem}
                onClose={() => setShowPayoffModal(false)}
                onConfirm={handleConfirmPayoff}
            />
        </Modal>
    );
}

/* ── Tarjeta de "pago total de cuotas restantes" ─────────────────── */
function BulkPaidCard({ group, reverting, onRevert }: { group: any[]; reverting: boolean; onRevert: () => void }) {
    const total = group.reduce((sum, s) => sum + (parseFloat(s.amount) || 0), 0);
    const paymentDate = group[0]?.execution_date;
    const first = group[0];
    const last = group[group.length - 1];
    const rangeLabel = first?.repetition && last?.repetition && first.repetition !== last.repetition
        ? `Cuotas ${first.repetition}-${last.repetition}`
        : `${group.length} cuota${group.length === 1 ? '' : 's'}`;

    return (
        <View style={s.schCard}>
            <View style={[s.schAccent, { backgroundColor: colors.success }]} />
            <View style={s.schBody}>
                <View style={s.schTop}>
                    <View style={{ flex: 1 }}>
                        <View style={s.metaItem}>
                            <CheckCircle size={12} color={colors.success} />
                            <Text style={s.schDate}>Pago total · {rangeLabel}</Text>
                        </View>
                        <Text style={[s.schAmount, { color: colors.success }]}>{formatCurrency(total)}</Text>
                    </View>
                    <View style={s.schRight}>
                        <View style={[s.statusPill, { backgroundColor: `${colors.success}18`, borderColor: `${colors.success}40` }]}>
                            <CheckCircle size={13} color={colors.success} />
                            <Text style={[s.statusText, { color: colors.success }]}>Pagada</Text>
                        </View>
                    </View>
                </View>

                {!!paymentDate && (
                    <View style={s.timingRow}>
                        <Calendar size={11} color={colors.textMuted} />
                        <Text style={[s.timingText, { color: colors.textMuted }]}>Pagado el {formatDate(paymentDate)}</Text>
                    </View>
                )}

                <View style={s.schActions}>
                    <TouchableOpacity style={s.revertBtn} onPress={onRevert} disabled={reverting}>
                        {reverting
                            ? <ActivityIndicator color={colors.error} size="small" />
                            : <><RotateCcw size={13} color={colors.error} /><Text style={s.revertBtnText}>Revertir pago total</Text></>
                        }
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

/* ── Styles ─────────────────────────────────────────────────────── */
const s = StyleSheet.create({
    overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
    kvWrap: { flex: 1, justifyContent: 'flex-end', pointerEvents: 'box-none' } as any,
    sheet: {
        backgroundColor: colors.bgCard,
        borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
        borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border,
        maxHeight: SCREEN_H * 0.93,
    },
    handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },

    // Header
    header: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    headerIconWrap: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { ...typography.h4, color: colors.textPrimary },
    headerSub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
    headerActions: { flexDirection: 'row', gap: spacing.xs },
    headerBtn: { padding: spacing.xs, borderRadius: radius.sm, backgroundColor: colors.bgElevated, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },

    scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },

    // Summary
    summaryRow: {
        flexDirection: 'row', gap: spacing.xs,
        backgroundColor: colors.bgElevated, borderRadius: radius.lg,
        borderWidth: 1, borderColor: colors.border,
        padding: spacing.md, marginBottom: spacing.sm,
    },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
    summaryValue: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
    summaryCurrency: { ...typography.caption, color: colors.textMuted },
    summaryMeta: { ...typography.caption, color: colors.textMuted, fontSize: 10 },

    // Progress
    progressWrap: { marginBottom: spacing.sm },
    progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
    progressLabel: { ...typography.caption, color: colors.textMuted },
    progressValue: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
    progressTrack: { height: 6, borderRadius: radius.full, backgroundColor: colors.bgElevated, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: radius.full },
    progressNote: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, fontSize: 11 },

    // Tags
    tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm, alignItems: 'center' },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    metaText: { ...typography.caption, color: colors.textMuted, fontSize: 11 },

    // Section divider
    secDiv: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.md },
    secLine: { flex: 1, height: 1, backgroundColor: colors.border },
    secLabel: { ...typography.caption, color: colors.textMuted, letterSpacing: 0.8, fontSize: 10 },

    // Edit form
    editForm: { marginBottom: spacing.sm },
    fieldWrap: { marginBottom: spacing.md },
    fieldLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
    amountInput: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1.5, paddingHorizontal: spacing.md, height: 52,
    },
    amountPrefix: { fontSize: 20, fontWeight: '700' },
    amountText: { flex: 1, fontSize: 22, fontWeight: '700', paddingVertical: 0 },
    textInput: {
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: spacing.md, height: 48,
        ...typography.body, color: colors.textPrimary,
    },
    textInputDisabled: { opacity: 0.5 },
    fieldHint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, fontSize: 11 },
    dateInput: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: spacing.md, height: 48,
    },
    dateText: { flex: 1, ...typography.body, color: colors.textPrimary },
    toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md, paddingVertical: spacing.xs },
    everyRow: { flexDirection: 'row', alignItems: 'flex-start' },
    editActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
    cancelEditBtn: {
        flex: 1, height: 46, borderRadius: radius.md,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border,
        alignItems: 'center', justifyContent: 'center',
    },
    cancelEditText: { ...typography.body, color: colors.textSecondary, fontWeight: '600' },
    saveBtn: {
        flex: 2, height: 46, borderRadius: radius.md,
        backgroundColor: colors.primary,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    },
    saveText: { ...typography.body, color: '#fff', fontWeight: '700' },

    // Pago total de cuotas restantes
    payoffBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
        height: 44, borderRadius: radius.md, backgroundColor: colors.success,
        marginBottom: spacing.md,
    },
    payoffBtnText: { ...typography.body, color: '#fff', fontWeight: '700', fontSize: 13 },

    // Scheduled cards
    schCard: {
        flexDirection: 'row', marginBottom: spacing.sm,
        backgroundColor: colors.bgElevated, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
    },
    schAccent: { width: 3 },
    schBody: { flex: 1, padding: spacing.md },
    schTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    schDate: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
    schAmount: { ...typography.body, fontWeight: '700', fontSize: 16 },
    schRight: { alignItems: 'flex-end', gap: 4 },
    statusPill: {
        flexDirection: 'row', alignItems: 'center', gap: 3,
        paddingHorizontal: spacing.sm, paddingVertical: 3,
        borderRadius: radius.full, borderWidth: 1,
    },
    statusText: { ...typography.caption, fontWeight: '700', fontSize: 10 },
    schRealAmount: { ...typography.caption, fontWeight: '600' },
    timingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
    timingText: { ...typography.caption, fontWeight: '600', fontSize: 11 },
    schNotes: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
    schActions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
    payBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: spacing.xs, height: 34, borderRadius: radius.sm,
        backgroundColor: colors.success,
    },
    payBtnText: { ...typography.caption, color: '#fff', fontWeight: '700', fontSize: 12 },
    cancelSchBtn: {
        width: 34, height: 34, borderRadius: radius.sm,
        backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border,
        alignItems: 'center', justifyContent: 'center',
    },
    editPaidBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: spacing.xs, height: 34, borderRadius: radius.sm,
        backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border,
    },
    editPaidBtnText: { ...typography.caption, color: colors.textSecondary, fontWeight: '700', fontSize: 12 },
    revertBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: spacing.xs, height: 34, borderRadius: radius.sm,
        backgroundColor: `${colors.error}0D`, borderWidth: 1, borderColor: `${colors.error}40`,
    },
    revertBtnText: { ...typography.caption, color: colors.error, fontWeight: '700', fontSize: 12 },

    // Empty scheduled
    emptyScheduled: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
    emptyText: { ...typography.body, color: colors.textMuted },

    // Delete button
    deleteBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
        paddingVertical: spacing.md, borderRadius: radius.md,
        borderWidth: 1, borderColor: `${colors.error}40`,
        backgroundColor: `${colors.error}0D`, marginBottom: spacing.lg,
    },
    deleteBtnText: { ...typography.body, color: colors.error, fontWeight: '600' },
});