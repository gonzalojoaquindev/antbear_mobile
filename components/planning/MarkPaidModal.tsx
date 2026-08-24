import React, { useState, useEffect } from 'react';
import {
    Modal, View, Text, StyleSheet, TouchableOpacity,
    TouchableWithoutFeedback, ScrollView, TextInput, Platform,
    KeyboardAvoidingView, ActivityIndicator,
} from 'react-native';
import {
    X, CircleCheck as CheckCircle, DollarSign, FileText,
    Check, ChevronDown, Wallet,
} from 'lucide-react-native';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { formatCurrency, formatDate, formatAmountInput, parseAmountInput } from '../../src/utils/format';
import { DateField } from '../ui/DateField';


interface ScheduledItem {
    id: string;
    scheduled_date: string;
    amount: number | string;
    real_amount?: number | string | null;
    real_date?: string | null;
    status: string;
    notes?: string | null;
    // Direct fields from backend
    title?: string;
    category_name?: string;
    category_icon?: string;
    subcategory_name?: string;
    subcategory_icon?: string;
    origin_account_id?: string | number | null;
    origin_account_name?: string;
    benefited_name?: string;
    type_transaction_id?: number;
    // Legacy nested structure support
    planned?: { title?: string; type?: string; category?: { name?: string; color?: string; icon?: string } } | null;
    benefited_id: string;
    subcategory_id: string;
    category_id: string;
}

interface Props {
    visible: boolean;
    item: ScheduledItem | null;
    accounts?: any[];
    accountsLoading?: boolean;
    onClose: () => void;
    onConfirm: (id: string, payload: { real_amount: number; real_date: string; notes: string; real_account_id?: string | null }) => Promise<void>;
    mode?: 'create' | 'edit';
    // Transacción real ya registrada para esta cuota, usada en modo 'edit'
    // para precargar el formulario con los datos efectivamente pagados en
    // vez de los datos planificados.
    initialTransaction?: any | null;
    // En modo 'create', reemplaza el default de "hoy" para la fecha real —
    // usado al confirmar un movimiento importado desde el banco, donde la
    // fecha real ya se conoce (la del movimiento) y no es necesariamente hoy.
    prefillRealDate?: string;
}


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

// Un crédito no puede pagar a otro crédito: la cuenta de pago debe tener
// dinero real, así que se excluyen las cuentas de tipo crédito.
const CREDIT_ACCOUNT_TYPE_ID = 'a36c44fb-cc44-46fa-b020-c2ab19196d20';
function isDebitAccount(a: any) {
    return a.type_id !== CREDIT_ACCOUNT_TYPE_ID;
}

function PickerModal({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={s.pickerOverlay} />
            </TouchableWithoutFeedback>
            <View style={s.pickerSheet}>
                <View style={s.handle} />
                <View style={s.pickerHeader}>
                    <Text style={s.pickerTitle}>{title}</Text>
                    <TouchableOpacity onPress={onClose} style={s.closeBtn}>
                        <X size={20} color={colors.textMuted} />
                    </TouchableOpacity>
                </View>
                {children}
            </View>
        </Modal>
    );
}

function AccountPicker({ visible, title, onClose, accounts, selectedId, onSelect }: any) {
    return (
        <PickerModal visible={visible} title={title} onClose={onClose}>
            <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
                {accounts.map((a: any) => {
                    const sel = String(selectedId) === String(a.id);
                    return (
                        <TouchableOpacity key={a.id} style={[s.accountRow, sel && s.accountRowSel]} onPress={() => { onSelect(String(a.id)); onClose(); }}>
                            <View style={[s.accountDot, { backgroundColor: a.color ?? colors.primary }]} />
                            <View style={{ flex: 1 }}>
                                <Text style={[s.accountLabel, sel && s.accountLabelSel]}>{a.name}</Text>
                                {a.institution?.name && <Text style={s.accountSub}>{a.institution.name}</Text>}
                            </View>
                            {sel && <Check size={14} color={colors.primary} />}
                        </TouchableOpacity>
                    );
                })}
                <View style={{ height: 32 }} />
            </ScrollView>
        </PickerModal>
    );
}

function AccountField({ value, placeholder, onPress, error }: { value: string; placeholder: string; onPress: () => void; error?: string }) {
    return (
        <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>Cuenta de pago</Text>
            <TouchableOpacity style={[s.accountTrigger, !!error && s.accountTriggerError]} onPress={onPress} activeOpacity={0.8}>
                <Wallet size={16} color={colors.textMuted} />
                <Text style={[s.accountTriggerText, !value && s.accountTriggerPlaceholder]} numberOfLines={1}>{value || placeholder}</Text>
                <ChevronDown size={16} color={colors.textMuted} />
            </TouchableOpacity>
            {!!error && <Text style={s.fieldError}>{error}</Text>}
        </View>
    );
}

export function MarkPaidModal({ visible, item, accounts, accountsLoading, onClose, onConfirm, mode = 'create', initialTransaction, prefillRealDate }: Props) {
    const isEdit = mode === 'edit';
    const plannedAmount = parseFloat(String(item?.amount ?? 0)) || 0;
    const [realAmount, setRealAmount] = useState('');
    const [realDate, setRealDate] = useState('');
    const [realAccountId, setRealAccountId] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [amountError, setAmountError] = useState('');
    const [accountError, setAccountError] = useState('');
    const [showAccountPicker, setShowAccountPicker] = useState(false);








    /*  const debitAccounts = accounts.filter(isDebitAccount); */
    /*   console.log('Debit accounts for MarkPaidModal:', accounts?.filter(isDebitAccount)); */
    const debitAccounts = accounts?.filter(isDebitAccount) || [];

    useEffect(() => {
        if (visible && item) {
            if (isEdit && initialTransaction) {
                const txAccountId = initialTransaction.origin_account_id ? String(initialTransaction.origin_account_id) : '';
                setRealAmount(String(parseFloat(initialTransaction.amount) || 0));
                setRealDate(new Date(initialTransaction.execution_date).toISOString().split('T')[0]);
                setRealAccountId(txAccountId || (debitAccounts[0]?.id ? String(debitAccounts[0].id) : ''));
                setNotes(initialTransaction.notes ?? '');
                setAmountError('');
                setAccountError('');
                return;
            }

            const plannedAccountId = item.origin_account_id ? String(item.origin_account_id) : '';
            const plannedAccountByName = item.origin_account_name
                ? debitAccounts.find((a: any) => a.name === item.origin_account_name)?.id
                : '';
            setRealAmount(String(plannedAmount));
            setRealDate(prefillRealDate ? prefillRealDate.split('T')[0] : new Date().toISOString().split('T')[0]);
            setRealAccountId(plannedAccountId || (plannedAccountByName ? String(plannedAccountByName) : '') || (debitAccounts[0]?.id ? String(debitAccounts[0].id) : ''));
            setNotes(item.notes ?? '');
            setAmountError('');
            setAccountError('');
        }
    }, [visible, item?.id, accounts?.length, isEdit, initialTransaction, prefillRealDate]);

    if (!item) return null;

    const benefited_id = item.benefited_id ?? '—';
    const subcategory_id = item.subcategory_id ?? '-'
    const category_id = item.category_id ?? '-'

    const parsedAmount = parseFloat(realAmount.replace(',', '.')) || 0;
    const diff = parsedAmount - plannedAmount;
    const diffColor = diff > 0 ? colors.error : diff < 0 ? colors.success : colors.textMuted;
    const diffText = diff === 0 ? 'Igual al planificado' : diff > 0
        ? `+${formatCurrency(Math.abs(diff))} más de lo planificado`
        : `${formatCurrency(Math.abs(diff))} menos de lo planificado`;

    const handleConfirm = async () => {
        const val = parseFloat(realAmount.replace(',', '.'));
        if (!realAmount || isNaN(val) || val <= 0) {
            setAmountError('Ingresa un monto válido');
            return;
        }
        if (!realDate) {
            setAmountError('Ingresa la fecha de pago');
            return;
        }
        if (debitAccounts.length > 0 && !realAccountId) {
            setAccountError('Selecciona la cuenta de pago');
            return;
        }
        setLoading(true);
        try {

            const payload: any = {
                benefited_id: benefited_id,
                currency_id: 'd78be6db-39d2-4ca5-9ce6-3b793313f083',
                subcategory_id: subcategory_id,
                category_id,
                origin_account_id: realAccountId || null,
                destination_account_id: null,
                type_id: item.type_transaction_id,
                scheduled_id: item.id,
                notes: notes.trim(),
                title: item.title,
                scheduled: 1,
                execution_date: new Date(realDate + 'T12:00:00').toISOString(),
                amount: val,
            }
            /*  await onConfirm(item.id, {
                 real_amount: val,
                 real_date: new Date(realDate + 'T12:00:00').toISOString(),
                 notes: notes.trim(),
                 real_account_id: realAccountId || null,
             }); */

            await onConfirm(item.id, payload)
            onClose();
            console.log('payload enviado desde programada a transacciones: ', payload)
        } finally {
            setLoading(false);
        }
    };

    const desc = item.title ?? item.planned?.title ?? '—';
    const catIcon = item.subcategory_icon ?? item.category_icon ?? item.planned?.category?.icon ?? '';
    const catName = item.subcategory_name ?? item.category_name ?? item.planned?.category?.name ?? '';
    const benefited = item.benefited_name ?? '';
    const originAccount = item.origin_account_name ?? '—';

    const statusColor = STATUS_COLORS[item.status] ?? colors.textMuted;
    const statusLabel = STATUS_LABELS[item.status] ?? item.status;
    const realAccount = debitAccounts.find((a: any) => String(a.id) === String(realAccountId));
    const realAccountLabel = realAccount ? `${realAccount.name}${realAccount.institution?.name ? ` · ${realAccount.institution.name}` : ''}` : '';

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={s.overlay} />
            </TouchableWithoutFeedback>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={s.kvWrap}
                pointerEvents="box-none"
            >
                <View style={s.sheet}>
                    {/* Handle */}
                    <View style={s.handle} />

                    {/* Header */}
                    <View style={s.header}>
                        <View style={s.headerIconWrap}>
                            <CheckCircle size={20} color={colors.success} strokeWidth={2.5} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.headerTitle}>{isEdit ? 'Editar pago' : 'Registrar pago'}</Text>
                            <Text style={s.headerSub}>{isEdit ? 'Actualiza los datos del pago registrado' : 'Confirma los datos antes de guardar'}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={s.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <X size={20} color={colors.textMuted} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={s.scroll}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ paddingBottom: spacing.xl }}
                    >
                        {/* Transaction summary card */}
                        <View style={s.summaryCard}>
                            <View style={s.summaryTop}>
                                <Text style={s.summaryDesc} numberOfLines={2}>{desc}</Text>
                                <View style={[s.statusPill, { backgroundColor: `${statusColor}20`, borderColor: `${statusColor}50` }]}>
                                    <Text style={[s.statusText, { color: statusColor }]}>{statusLabel}</Text>
                                </View>
                            </View>
                            {catName ? (
                                <Text style={s.summaryMeta}>{catIcon} {catName}</Text>
                            ) : null}
                            <View style={s.summaryAmountRow}>
                                <View>
                                    <Text style={s.summaryAmountLabel}>Monto planificado</Text>
                                    <Text style={s.summaryAmount}>{formatCurrency(plannedAmount)}</Text>
                                </View>
                                <View style={s.summaryDivider} />
                                <View>
                                    <Text style={s.summaryAmountLabel}>Fecha planificada</Text>
                                    <Text style={s.summaryAmount}>{formatDate(item.scheduled_date)}</Text>
                                </View>
                            </View>
                        </View>

                        {/* Transaction details section */}
                        <View style={s.detailsSection}>
                            <Text style={s.detailsSectionTitle}>Detalles</Text>
                            {originAccount !== '—' && (
                                <View style={s.infoRow}>
                                    <View style={s.infoIcon}>
                                        <DollarSign size={16} color={colors.primary} strokeWidth={2} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={s.infoLabel}>Cuenta origen</Text>
                                        <Text style={s.infoValue}>{originAccount}</Text>
                                    </View>
                                </View>
                            )}
                            {catName && (
                                <View style={s.infoRow}>
                                    <View style={s.infoIcon}>
                                        <Text style={{ fontSize: 18 }}>{catIcon}</Text>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={s.infoLabel}>Categoría</Text>
                                        <Text style={s.infoValue}>{catName}</Text>
                                    </View>
                                </View>
                            )}
                            {benefited !== '—' && (
                                <View style={[s.infoRow, { borderBottomWidth: 0 }]}>
                                    <View style={s.infoIcon}>
                                        <Text style={{ fontSize: 16 }}>👤</Text>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={s.infoLabel}>Beneficiario</Text>
                                        <Text style={s.infoValue}>{benefited}</Text>
                                    </View>
                                </View>
                            )}
                        </View>

                        {/* Divider */}
                        <View style={s.sectionDivider}>
                            <View style={s.sectionLine} />
                            <Text style={s.sectionLabel}>DATOS REALES</Text>
                            <View style={s.sectionLine} />
                        </View>

                        {/* Real amount input */}
                        <View style={s.fieldWrap}>
                            <Text style={s.fieldLabel}>Monto pagado</Text>
                            <View style={[s.amountInput, !!amountError && s.amountInputError]}>
                                <DollarSign size={18} color={colors.success} strokeWidth={2.5} />
                                <TextInput
                                    style={s.amountText}
                                    value={formatAmountInput(realAmount)}
                                    onChangeText={v => { setRealAmount(parseAmountInput(v)); setAmountError(''); }}
                                    keyboardType="number-pad"
                                    placeholder={formatAmountInput(String(plannedAmount))}
                                    placeholderTextColor={colors.textMuted}
                                    selectTextOnFocus
                                />
                            </View>
                            {!!amountError && <Text style={s.fieldError}>{amountError}</Text>}
                            {parsedAmount > 0 && (
                                <Text style={[s.diffText, { color: diffColor }]}>{diffText}</Text>
                            )}
                        </View>

                        {/* Real date input */}
                        <DateField
                            label="Fecha de pago"
                            value={realDate}
                            onChange={setRealDate}
                        />

                        {!accountsLoading && debitAccounts.length > 0 ? (
                            <AccountField
                                value={realAccountLabel}
                                placeholder="Seleccionar cuenta"
                                onPress={() => setShowAccountPicker(true)}
                                error={accountError}
                            />
                        ) : null}

                        {!accountsLoading && debitAccounts.length === 0 ? (
                            <View style={s.warnBox}>
                                <Text style={s.warnText}>No tienes cuentas disponibles para registrar el pago.</Text>
                            </View>
                        ) : null}

                        {/* Notes */}
                        <View style={s.fieldWrap}>
                            <Text style={s.fieldLabel}>Notas (opcional)</Text>
                            <View style={s.notesInput}>
                                <FileText size={16} color={colors.textMuted} style={{ marginTop: 2 }} />
                                <TextInput
                                    style={s.notesText}
                                    value={notes}
                                    onChangeText={setNotes}
                                    placeholder="Comprobante, referencia, observación..."
                                    placeholderTextColor={colors.textMuted}
                                    multiline
                                    numberOfLines={3}
                                    autoCapitalize="sentences"
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>
                    </ScrollView>

                    {/* Footer actions */}
                    <View style={s.footer}>
                        <TouchableOpacity style={s.cancelBtn} onPress={onClose} disabled={loading}>
                            <Text style={s.cancelText}>Cancelar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[s.confirmBtn, loading && { opacity: 0.7 }]}
                            onPress={handleConfirm}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <>
                                    <CheckCircle size={16} color="#fff" strokeWidth={2.5} />
                                    <Text style={s.confirmText}>{isEdit ? 'Guardar cambios' : 'Registrar pago'}</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>

            <AccountPicker
                visible={showAccountPicker}
                title="Cuenta de pago"
                onClose={() => setShowAccountPicker(false)}
                accounts={debitAccounts}
                selectedId={realAccountId}
                onSelect={(id: string) => { setRealAccountId(id); setAccountError(''); }}
            />
        </Modal>
    );
}

const s = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.65)',
    },
    kvWrap: {
        flex: 1,
        justifyContent: 'flex-end',
        pointerEvents: 'box-none',
    } as any,
    sheet: {
        backgroundColor: colors.bgCard,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: colors.border,
        maxHeight: '90%',
    },
    handle: {
        width: 40, height: 4, backgroundColor: colors.border,
        borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm, marginBottom: spacing.xs,
    },
    header: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
        borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    headerIconWrap: {
        width: 38, height: 38, borderRadius: radius.md,
        backgroundColor: `${colors.success}18`, alignItems: 'center', justifyContent: 'center',
    },
    headerTitle: { ...typography.h4, color: colors.textPrimary },
    headerSub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
    closeBtn: { padding: spacing.xs },
    scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },

    // Summary card
    summaryCard: {
        backgroundColor: colors.bgElevated,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    summaryTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm, marginBottom: spacing.xs },
    summaryDesc: { ...typography.h4, color: colors.textPrimary, flex: 1 },
    statusPill: {
        paddingHorizontal: spacing.sm, paddingVertical: 3,
        borderRadius: radius.full, borderWidth: 1,
    },
    statusText: { ...typography.caption, fontWeight: '700', fontSize: 11 },
    summaryMeta: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md },
    summaryAmountRow: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border,
    },
    summaryAmountLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
    summaryAmount: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
    summaryDivider: { width: 1, height: 32, backgroundColor: colors.border },

    // Section divider
    sectionDivider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.md },
    sectionLine: { flex: 1, height: 1, backgroundColor: colors.border },
    sectionLabel: { ...typography.caption, color: colors.textMuted, letterSpacing: 0.8, fontSize: 11 },

    // Fields
    fieldWrap: { marginBottom: spacing.md },
    fieldLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
    fieldError: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
    diffText: { ...typography.caption, marginTop: spacing.xs },
    amountInput: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1.5, borderColor: `${colors.success}60`,
        paddingHorizontal: spacing.md, height: 56,
    },
    amountInputError: { borderColor: colors.error },
    amountText: {
        flex: 1, fontSize: 24, fontWeight: '700',
        color: colors.success, paddingVertical: 0,
    },
    dateInput: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: spacing.md, height: 48,
    },
    dateText: { flex: 1, ...typography.body, color: colors.textPrimary },
    notesInput: {
        flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
        minHeight: 80,
    },
    notesText: { flex: 1, ...typography.body, color: colors.textPrimary, lineHeight: 22 },
    accountTrigger: {
        flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
        backgroundColor: colors.bgInput, borderRadius: radius.md,
        borderWidth: 1, borderColor: colors.border,
        paddingHorizontal: spacing.md, height: 48,
    },
    accountTriggerError: { borderColor: colors.error },
    accountTriggerText: { ...typography.body, color: colors.textPrimary, flex: 1 },
    accountTriggerPlaceholder: { color: colors.textMuted },
    warnBox: {
        backgroundColor: `${colors.warning}15`,
        borderWidth: 1,
        borderColor: `${colors.warning}40`,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    warnText: { ...typography.body, color: colors.warning },

    // Footer
    footer: {
        flexDirection: 'row', gap: spacing.sm,
        paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
        borderTopWidth: 1, borderTopColor: colors.border,
    },
    cancelBtn: {
        flex: 1, height: 50, borderRadius: radius.md,
        backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border,
        alignItems: 'center', justifyContent: 'center',
    },
    cancelText: { ...typography.body, color: colors.textSecondary, fontWeight: '600' },
    confirmBtn: {
        flex: 2, height: 50, borderRadius: radius.md,
        backgroundColor: colors.success,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    },
    confirmText: { ...typography.body, color: '#fff', fontWeight: '700' },

    // Details section
    detailsSection: {
        backgroundColor: colors.bgElevated,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        marginBottom: spacing.md,
    },
    detailsSectionTitle: {
        ...typography.label,
        color: colors.textSecondary,
        marginBottom: spacing.md,
        fontSize: 12,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    infoIcon: {
        width: 32,
        height: 32,
        borderRadius: radius.md,
        backgroundColor: `${colors.primary}15`,
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoLabel: {
        ...typography.caption,
        color: colors.textMuted,
        marginBottom: 2,
    },
    infoValue: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '500',
    },
    pickerOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
    pickerSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: colors.bgCard,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: colors.border,
        maxHeight: '85%',
    },
    pickerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    pickerTitle: { ...typography.h4, color: colors.textPrimary },
    accountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + 2,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    accountRowSel: { backgroundColor: `${colors.primary}12` },
    accountDot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.xs },
    accountLabel: { ...typography.body, color: colors.textPrimary, flex: 1 },
    accountLabelSel: { color: colors.primary, fontWeight: '600' },
    accountSub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
});
