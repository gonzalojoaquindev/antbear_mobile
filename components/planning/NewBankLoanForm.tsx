import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, Alert, Modal,
    TextInput, TouchableWithoutFeedback, ScrollView,
} from 'react-native';
import { Landmark, Search, X, Check, ChevronDown, ChevronRight } from 'lucide-react-native';

import { Input } from '../ui/Input';
import { AmountInput } from '../ui/AmountInput';
import { DateField } from '../ui/DateField';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { BrandIcon, hasBrandIcon } from '../ui/BrandIcon';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { formatCurrency } from '../../src/utils/format';
import { validateAlreadyPaidInstallments } from '../../src/domain/plannedTransactions/validateAlreadyPaidInstallments';

// Cuentas de tipo "Tarjeta de crédito" — un crédito bancario (consumo/hipotecario/etc.)
// nunca se paga con tarjeta, así que se excluyen de los selectores de cuenta.
const CREDIT_ACCOUNT_TYPE_ID = "a36c44fb-cc44-46fa-b020-c2ab19196d20";

function isCreditAccount(a: any) {
    return a.type_id === CREDIT_ACCOUNT_TYPE_ID;
}

const LOAN_TYPE_OPTIONS = [
    { value: 'consumo', label: 'Crédito de consumo' },
    { value: 'hipotecario', label: 'Crédito hipotecario' },
    { value: 'automotriz', label: 'Crédito automotriz' },
    { value: 'otro', label: 'Otro crédito bancario' },
];

const CURRENCIES = [
    { value: 'CLP', label: '🇨🇱 Peso chileno (CLP)' },
    { value: 'USD', label: '🇺🇸 Dólar (USD)' },
    { value: 'EUR', label: '🇪🇺 Euro (EUR)' },
    { value: 'ARS', label: '🇦🇷 Peso argentino (ARS)' },
    { value: 'BRL', label: '🇧🇷 Real brasileño (BRL)' },
    { value: 'MXN', label: '🇲🇽 Peso mexicano (MXN)' },
    { value: 'COP', label: '🇨🇴 Peso colombiano (COP)' },
    { value: 'PEN', label: '🇵🇪 Sol peruano (PEN)' },
    { value: 'GBP', label: '🇬🇧 Libra esterlina (GBP)' },
];

/* ───────────────────────────────────────────── */
/* PICKER MODAL */
/* ───────────────────────────────────────────── */

function PickerModal({
    visible,
    title,
    onClose,
    children
}: {
    visible: boolean;
    title: string;
    onClose: () => void;
    children: React.ReactNode;
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={modal.overlay} />
            </TouchableWithoutFeedback>

            <View style={modal.sheet}>
                <View style={modal.handle} />

                <View style={modal.header}>
                    <Text style={modal.title}>{title}</Text>

                    <TouchableOpacity
                        onPress={onClose}
                        style={modal.closeBtn}
                    >
                        <X size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                </View>

                {children}
            </View>
        </Modal>
    );
}

/* ───────────────────────────────────────────── */
/* CATEGORY PICKER */
/* ───────────────────────────────────────────── */

function CategoryPicker({
    visible,
    onClose,
    categories,
    subcategories,
    selectedCategoryId,
    selectedSubcategoryId,
    onSelect
}: any) {

    const [expandedCat, setExpandedCat] = useState<string | null>(
        selectedCategoryId || null
    );

    const [query, setQuery] = useState('');

    const filtered = query.trim()
        ? categories.filter((c: any) =>
            c.name.toLowerCase().includes(query.toLowerCase()) ||
            subcategories
                .filter((s: any) => String(s.category_id) === String(c.id))
                .some((s: any) => s.name.toLowerCase().includes(query.toLowerCase()))
        )
        : categories;

    const subsFor = (catId: string) =>
        subcategories.filter((s: any) =>
            String(s.category_id) === String(catId) &&
            (
                !query.trim() ||
                s.name.toLowerCase().includes(query.toLowerCase())
            )
        );

    return (
        <PickerModal
            visible={visible}
            title="Categoría"
            onClose={onClose}
        >
            <View style={cat.searchWrap}>
                <Search size={16} color={colors.textMuted} />

                <TextInput
                    style={cat.searchInput}
                    placeholder="Buscar categoría..."
                    placeholderTextColor={colors.textMuted}
                    value={query}
                    onChangeText={setQuery}
                    autoCapitalize="none"
                />

                {query ? (
                    <TouchableOpacity onPress={() => setQuery('')}>
                        <X size={14} color={colors.textMuted} />
                    </TouchableOpacity>
                ) : null}
            </View>

            <ScrollView
                style={{ maxHeight: 440 }}
                keyboardShouldPersistTaps="handled"
            >
                <TouchableOpacity
                    style={[cat.row, !selectedCategoryId && cat.rowSel]}
                    onPress={() => {
                        onSelect('', '');
                        onClose();
                    }}
                >
                    <Text style={cat.emoji}>—</Text>

                    <Text
                        style={[
                            cat.label,
                            !selectedCategoryId && cat.labelSel
                        ]}
                    >
                        Sin categoría
                    </Text>

                    {!selectedCategoryId && (
                        <Check size={14} color={colors.primary} />
                    )}
                </TouchableOpacity>

                {filtered.map((c: any) => {

                    const subs = subsFor(c.id);

                    const expanded =
                        expandedCat === c.id || !!query.trim();

                    const catSel =
                        selectedCategoryId === c.id &&
                        !selectedSubcategoryId;

                    return (
                        <View key={c.id}>

                            <TouchableOpacity
                                style={[
                                    cat.row,
                                    catSel && cat.rowSel
                                ]}
                                onPress={() => {

                                    if (subs.length === 0) {
                                        onSelect(c.id, '');
                                        onClose();
                                    } else {
                                        setExpandedCat(
                                            expanded ? null : c.id
                                        );
                                    }
                                }}
                            >
                                <Text style={cat.emoji}>
                                    {c.icon ?? '📁'}
                                </Text>

                                <Text
                                    style={[
                                        cat.label,
                                        catSel && cat.labelSel
                                    ]}
                                >
                                    {c.name}
                                </Text>

                                {catSel && (
                                    <Check
                                        size={14}
                                        color={colors.primary}
                                    />
                                )}

                                {subs.length > 0 && !catSel && (
                                    expanded
                                        ? <ChevronDown size={14} color={colors.textMuted} />
                                        : <ChevronRight size={14} color={colors.textMuted} />
                                )}
                            </TouchableOpacity>

                            {expanded && subs.map((sub: any) => {

                                const subSel =
                                    selectedSubcategoryId === String(sub.id);

                                const brand =
                                    hasBrandIcon(sub.id);

                                return (
                                    <TouchableOpacity
                                        key={sub.id}
                                        style={[
                                            cat.subRow,
                                            subSel && cat.rowSel
                                        ]}
                                        onPress={() => {
                                            onSelect(
                                                String(c.id),
                                                String(sub.id)
                                            );
                                            onClose();
                                        }}
                                    >

                                        {brand ? (
                                            <BrandIcon
                                                subcategoryId={sub.id}
                                                size={22}
                                            />
                                        ) : (
                                            <Text style={cat.emoji}>
                                                {sub.icon ?? '•'}
                                            </Text>
                                        )}

                                        <Text
                                            style={[
                                                cat.subLabel,
                                                subSel && cat.labelSel
                                            ]}
                                        >
                                            {sub.name}
                                        </Text>

                                        {subSel && (
                                            <Check
                                                size={14}
                                                color={colors.primary}
                                            />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    );
                })}

                <View style={{ height: 32 }} />
            </ScrollView>
        </PickerModal>
    );
}

/* ───────────────────────────────────────────── */
/* ACCOUNT PICKER */
/* ───────────────────────────────────────────── */

function AccountPicker({
    visible,
    title,
    onClose,
    accounts,
    selectedId,
    onSelect
}: any) {

    return (
        <PickerModal
            visible={visible}
            title={title}
            onClose={onClose}
        >
            <ScrollView
                style={{ maxHeight: 420 }}
                keyboardShouldPersistTaps="handled"
            >

                {accounts.length === 0 && (
                    <View style={{ padding: spacing.lg }}>
                        <Text
                            style={{
                                ...typography.body,
                                color: colors.textMuted,
                                textAlign: 'center'
                            }}
                        >
                            No tienes cuentas bancarias registradas.
                        </Text>
                    </View>
                )}

                {accounts.map((a: any) => {

                    const selected = selectedId === a.id;

                    return (
                        <TouchableOpacity
                            key={a.id}
                            style={[
                                cat.row,
                                selected && cat.rowSel
                            ]}
                            onPress={() => {
                                onSelect(a.id);
                                onClose();
                            }}
                        >

                            <View
                                style={[
                                    acc.dot,
                                    {
                                        backgroundColor:
                                            a.color ?? colors.warning
                                    }
                                ]}
                            />

                            <View style={{ flex: 1 }}>
                                <Text
                                    style={[
                                        cat.label,
                                        selected && cat.labelSel
                                    ]}
                                >
                                    {a.name}
                                </Text>

                                {a.institution?.name && (
                                    <Text style={acc.sub}>
                                        {a.institution.name}
                                    </Text>
                                )}
                            </View>

                            {selected && (
                                <Check
                                    size={14}
                                    color={colors.primary}
                                />
                            )}
                        </TouchableOpacity>
                    );
                })}

                <View style={{ height: 32 }} />
            </ScrollView>
        </PickerModal>
    );
}

/* ───────────────────────────────────────────── */
/* BENEFITED PICKER */
/* ───────────────────────────────────────────── */

function BenefitedPicker({
    visible,
    onClose,
    benefited,
    selectedId,
    onSelect
}: any) {

    return (
        <PickerModal
            visible={visible}
            title="Beneficiado"
            onClose={onClose}
        >
            <ScrollView
                style={{ maxHeight: 420 }}
                keyboardShouldPersistTaps="handled"
            >

                <TouchableOpacity
                    style={[
                        cat.row,
                        !selectedId && cat.rowSel
                    ]}
                    onPress={() => {
                        onSelect('');
                        onClose();
                    }}
                >
                    <Text style={cat.emoji}>—</Text>

                    <Text
                        style={[
                            cat.label,
                            !selectedId && cat.labelSel
                        ]}
                    >
                        Sin beneficiado
                    </Text>

                    {!selectedId && (
                        <Check size={14} color={colors.primary} />
                    )}
                </TouchableOpacity>

                {benefited.map((b: any) => {

                    const sel =
                        selectedId === String(b.id);

                    return (
                        <TouchableOpacity
                            key={b.id}
                            style={[
                                cat.row,
                                sel && cat.rowSel
                            ]}
                            onPress={() => {
                                onSelect(String(b.id));
                                onClose();
                            }}
                        >
                            <Text style={cat.emoji}>👤</Text>

                            <View style={{ flex: 1 }}>
                                <Text
                                    style={[
                                        cat.label,
                                        sel && cat.labelSel
                                    ]}
                                >
                                    {b.name}
                                </Text>

                                {b.type && (
                                    <Text style={acc.sub}>
                                        {b.type}
                                    </Text>
                                )}
                            </View>

                            {sel && (
                                <Check
                                    size={14}
                                    color={colors.primary}
                                />
                            )}
                        </TouchableOpacity>
                    );
                })}

                <View style={{ height: 32 }} />
            </ScrollView>
        </PickerModal>
    );
}

/* ───────────────────────────────────────────── */
/* FIELD TRIGGER */
/* ───────────────────────────────────────────── */

function FieldTrigger({
    label,
    value,
    placeholder,
    onPress,
    error
}: any) {

    return (
        <View style={field.wrap}>
            <Text style={field.label}>{label}</Text>

            <TouchableOpacity
                style={[
                    field.trigger,
                    !!error && field.triggerError
                ]}
                onPress={onPress}
                activeOpacity={0.8}
            >
                <Text
                    style={[
                        field.value,
                        !value && field.placeholder
                    ]}
                    numberOfLines={1}
                >
                    {value || placeholder}
                </Text>

                <ChevronDown
                    size={16}
                    color={colors.textMuted}
                />
            </TouchableOpacity>

            {error && (
                <Text style={styles.error}>
                    {error}
                </Text>
            )}
        </View>
    );
}

/* ───────────────────────────────────────────── */
/* MAIN FORM */
/* ───────────────────────────────────────────── */

interface Props {
    accounts: any[];
    transactionTypes: any[];
    plannedTransactionTypes: any[];
    subcategories: any[];
    benefited: any[];
    categories: any[];
    accountsLoading?: boolean;
    onSubmit: (payload: any) => Promise<{ data: any; error: any }>
    onClose: () => void;
}

export function NewBankLoanForm({
    accounts,
    transactionTypes,
    plannedTransactionTypes,
    subcategories,
    benefited,
    categories,
    accountsLoading,
    onSubmit,
    onClose
}: Props) {

    /* Un crédito bancario se paga desde una cuenta normal, nunca con tarjeta */
    const payableAccounts = accounts.filter((a: any) => !isCreditAccount(a));

    const firstAccountId =
        payableAccounts[0]?.id ?? '';

    /* Tipo de transacción: siempre "Gasto" (GCD), igual que cualquier gasto recurrente */
    const gcdTypeId =
        transactionTypes.find((t: any) => t.code === 'GCD')?.id
        ?? transactionTypes[0]?.id
        ?? '';

    /* Tipo de plan: crédito bancario (CBA) */
    const bankLoanPlanTypeId =
        plannedTransactionTypes.find((t: any) => t.code === 'CBA')?.id
        ?? plannedTransactionTypes[0]?.id
        ?? '';

    /* STATES */
    const [loanType, setLoanType] = useState('consumo');
    const [loanAmount, setLoanAmount] = useState('');
    const [installments, setInstallments] = useState('');
    const [alreadyPaidInstallments, setAlreadyPaidInstallments] = useState('');
    const [title, setTitle] = useState(
        LOAN_TYPE_OPTIONS.find(o => o.value === 'consumo')?.label ?? ''
    );
    const [titleEdited, setTitleEdited] = useState(false);
    const [accountId, setAccountId] = useState(firstAccountId);

    const [categoryId, setCategoryId] = useState('');
    const [subcategoryId, setSubcategoryId] = useState('');
    const [benefitedId, setBenefitedId] = useState('');

    const [currency, setCurrency] = useState('CLP');

    const [firstPayment, setFirstPayment] = useState(
        new Date().toISOString().split('T')[0]
    );

    const [notes, setNotes] = useState('');

    const [loading, setLoading] = useState(false);

    const [errors, setErrors] = useState<any>({});

    /* MODALS */
    const [showCat, setShowCat] = useState(false);
    const [showAcc, setShowAcc] = useState(false);
    const [showBen, setShowBen] = useState(false);

    /* AUTO TITLE — sigue el tipo de crédito mientras el usuario no lo edite a mano */
    useEffect(() => {
        if (!titleEdited) {
            const label = LOAN_TYPE_OPTIONS.find(o => o.value === loanType)?.label ?? '';
            setTitle(label);
        }
    }, [loanType, titleEdited]);

    /* AUTO BENEFITED */
    useEffect(() => {

        if (benefited.length > 0 && !benefitedId) {
            const self = benefited.find(
                (b: any) => b.type === 'self'
            );
            if (self) {
                setBenefitedId(String(self.id));
            }
        }

    }, [benefited]);

    /* AUTO ACCOUNT */
    useEffect(() => {

        if (payableAccounts.length > 0 && !accountId) {
            setAccountId(payableAccounts[0].id);
        }

    }, [payableAccounts.length]);

    /* SELECTED DATA */
    const selectedCat =
        categories.find(
            (c: any) =>
                String(c.id) === String(categoryId)
        );

    const selectedSub =
        subcategories.find(
            (s: any) =>
                String(s.id) === String(subcategoryId)
        );

    const catLabel = selectedSub
        ? `${selectedCat?.icon ?? ''} ${selectedCat?.name} › ${selectedSub.icon ?? ''} ${selectedSub.name}`.trim()
        : selectedCat
            ? `${selectedCat.icon ?? ''} ${selectedCat.name}`.trim()
            : '';

    const selectedAcc =
        payableAccounts.find(
            (a: any) =>
                String(a.id) === String(accountId)
        );

    const accLabel = selectedAcc
        ? `${selectedAcc.name}${selectedAcc.institution?.name
            ? ` · ${selectedAcc.institution.name}`
            : ''
        }`
        : '';

    const selectedBen =
        benefited.find(
            (b: any) =>
                String(b.id) === String(benefitedId)
        );

    /* CALCULATIONS — a diferencia de una compra con tarjeta, aquí se conoce el
       capital total del crédito y el plazo; la cuota mensual se obtiene dividiendo
       (sin intereses, igual que el resto de la app, que no modela tasas). */
    const loanAmountVal =
        parseFloat(loanAmount) || 0;

    const installmentsVal =
        parseInt(installments) || 0;

    const alreadyPaidInstallmentsVal =
        parseInt(alreadyPaidInstallments) || 0;

    const installmentAmt =
        installmentsVal > 0 && loanAmountVal > 0
            ? Math.round(loanAmountVal / installmentsVal)
            : null;

    /* VALIDATION */
    const validate = () => {

        const e: any = {};

        if (!loanAmount || loanAmountVal <= 0) {
            e.loanAmount = 'Ingresa el monto total del crédito';
        }

        if (!accountId) {
            e.accountId =
                'Selecciona la cuenta donde se pagará';
        }

        if (
            !installments ||
            installmentsVal < 1
        ) {
            e.installments =
                'Ingresa la cantidad de cuotas';
        }

        if (alreadyPaidInstallments) {
            const alreadyPaidError = validateAlreadyPaidInstallments(alreadyPaidInstallmentsVal, installmentsVal);
            if (alreadyPaidError) {
                e.alreadyPaidInstallments = alreadyPaidError;
            }
        }

        if (!firstPayment) {
            e.firstPayment =
                'Ingresa la fecha del primer pago';
        }

        setErrors(e);

        return Object.keys(e).length === 0;
    };

    /* SUBMIT */
    const handleSubmit = async () => {
        if (!validate()) return;
        setLoading(true);

        const payload = {
            // transaction fields — el crédito bancario es un gasto (GCD) recurrente
            type_transaction_id: gcdTypeId,
            type: 'GCD',
            type_planned_transaction_id: bankLoanPlanTypeId,
            title: title.trim() || null,
            notes: notes.trim() || null,
            currency,
            category_id: categoryId || null,
            subcategory_id: subcategoryId || null,
            benefited_id: benefitedId || null,
            origin_account_id: accountId || null,
            destination_account_id: null,
            account_id: accountId || null,

            // amounts — monto de cada cuota, total del crédito para referencia
            amount: installmentAmt,

            // planning dates
            first_payment: firstPayment,
            deadline: null,

            // recurrence — el crédito se paga en cuotas mensuales fijas
            is_recurrent: true,
            every: 1,
            interval: 'mes',
            ends: installmentsVal,
            already_paid_installments: alreadyPaidInstallmentsVal,
            total_amount: loanAmountVal,

            // other
            pac: false,
            is_active: true,
        };

        console.log('Submitting bank loan transaction:', payload);

        const { error } = await onSubmit(payload);
        setLoading(false);

        if (error) {
            console.error(
                'createBankLoan error:',
                error
            );
            Alert.alert(
                'Error al guardar',
                error?.message ||
                JSON.stringify(error)
            );
        } else {
            onClose();
        }
    };

    return (
        <View>

            {/* HEADER */}
            <View style={styles.headerCard}>
                <View style={styles.headerIcon}>
                    <Landmark
                        size={22}
                        color={colors.warning}
                        strokeWidth={2}
                    />
                </View>

                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>
                        Nuevo crédito bancario
                    </Text>

                    <Text style={styles.headerSub}>
                        Consumo, hipotecario u otro crédito pagado desde tu cuenta
                    </Text>
                </View>
            </View>

            {/* LOAN TYPE */}
            <Select
                label="Tipo de crédito"
                value={loanType}
                options={LOAN_TYPE_OPTIONS}
                onChange={setLoanType}
            />

            {/* TOTAL AMOUNT */}
            <AmountInput
                label="Monto total del crédito"
                value={loanAmount}
                onChangeText={setLoanAmount}
                placeholder="0"
                error={errors.loanAmount}
                inputStyle={{
                    fontSize: 28,
                    fontWeight: '700',
                    color: colors.warning
                }}
                icon={
                    <Text style={styles.amountCurrency}>
                        $
                    </Text>
                }
            />

            {/* INSTALLMENTS */}
            <Input
                label="Cantidad de cuotas"
                value={installments}
                onChangeText={setInstallments}
                placeholder="Ej: 24"
                keyboardType="number-pad"
                error={errors.installments}
            />

            {/* ALREADY PAID INSTALLMENTS */}
            <Input
                label="Cuotas ya pagadas antes de registrar esto en Antbear (opcional)"
                value={alreadyPaidInstallments}
                onChangeText={setAlreadyPaidInstallments}
                placeholder="0"
                keyboardType="number-pad"
                error={errors.alreadyPaidInstallments}
            />

            {/* PREVIEW */}
            {installmentAmt && installmentAmt > 0 ? (
                <View style={styles.previewBox}>

                    <View style={styles.previewRow}>
                        <Text style={styles.previewLabel}>
                            Cuota mensual aproximada
                        </Text>

                        <Text
                            style={[
                                styles.previewValue,
                                { color: colors.warning }
                            ]}
                        >
                            {formatCurrency(installmentAmt)}
                        </Text>
                    </View>

                    <View style={styles.previewRow}>
                        <Text style={styles.previewLabel}>
                            Total en {installmentsVal} cuotas
                        </Text>

                        <Text style={styles.previewValue}>
                            {formatCurrency(loanAmountVal)}
                        </Text>
                    </View>

                </View>
            ) : null}

            {/* CURRENCY */}
            <Select
                label="Moneda"
                value={currency}
                options={CURRENCIES}
                onChange={setCurrency}
            />

            {/* DESCRIPTION */}
            <Input
                label="Título"
                value={title}
                onChangeText={(v) => {
                    setTitle(v);
                    setTitleEdited(true);
                }}
                placeholder="Ej: Crédito de consumo Banco Estado"
                autoCapitalize="sentences"
            />

            {/* ACCOUNT */}
            {!accountsLoading &&
                payableAccounts.length === 0 ? (

                <View style={styles.warnBox}>
                    <Text style={styles.warnText}>
                        No tienes cuentas bancarias registradas.
                    </Text>
                </View>

            ) : (

                <FieldTrigger
                    label="Cuenta de pago"
                    value={accLabel}
                    placeholder="Seleccionar cuenta"
                    onPress={() => setShowAcc(true)}
                    error={errors.accountId}
                />
            )}

            {/* DATE */}
            <DateField
                label="Fecha primer pago"
                value={firstPayment}
                onChange={setFirstPayment}
                error={errors.firstPayment}
            />

            {/* CATEGORY */}
            <FieldTrigger
                label="Categoría"
                value={catLabel}
                placeholder="Sin categoría"
                onPress={() => setShowCat(true)}
            />

            {/* BENEFITED */}
            <FieldTrigger
                label="Beneficiado"
                value={
                    selectedBen
                        ? `👤 ${selectedBen.name}`
                        : ''
                }
                placeholder="Sin beneficiado"
                onPress={() => setShowBen(true)}
            />

            {/* NOTES */}
            <Input
                label="Notas"
                value={notes}
                onChangeText={setNotes}
                placeholder="Notas adicionales..."
                multiline
                numberOfLines={2}
            />

            {/* ERRORS */}
            {Object.keys(errors).length > 0 && (
                <View style={styles.warnBox}>
                    <Text style={styles.warnText}>
                        Revisa los campos marcados antes de continuar.
                    </Text>
                </View>
            )}

            {/* BUTTON */}
            <Button
                title="Registrar crédito"
                onPress={handleSubmit}
                loading={loading || accountsLoading}
                disabled={
                    !accountsLoading &&
                    payableAccounts.length === 0
                }
                style={{ marginTop: spacing.sm }}
            />

            {/* PICKERS */}
            <CategoryPicker
                visible={showCat}
                onClose={() => setShowCat(false)}
                categories={categories}
                subcategories={subcategories}
                selectedCategoryId={categoryId}
                selectedSubcategoryId={subcategoryId}
                onSelect={(cId: string, sId: string) => {
                    setCategoryId(cId);
                    setSubcategoryId(sId);
                }}
            />

            <AccountPicker
                visible={showAcc}
                title="Cuenta de pago"
                onClose={() => setShowAcc(false)}
                accounts={payableAccounts}
                selectedId={accountId}
                onSelect={setAccountId}
            />

            <BenefitedPicker
                visible={showBen}
                onClose={() => setShowBen(false)}
                benefited={benefited}
                selectedId={benefitedId}
                onSelect={setBenefitedId}
            />
        </View>
    );
}

/* ───────────────────────────────────────────── */
/* STYLES */
/* ───────────────────────────────────────────── */

const styles = StyleSheet.create({
    headerCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        backgroundColor: `${colors.warning}12`,
        borderWidth: 1,
        borderColor: `${colors.warning}30`,
        borderRadius: radius.lg,
        padding: spacing.md,
        marginBottom: spacing.lg,
    },

    headerIcon: {
        width: 44,
        height: 44,
        borderRadius: radius.md,
        backgroundColor: `${colors.warning}20`,
        alignItems: 'center',
        justifyContent: 'center',
    },

    headerTitle: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '600',
    },

    headerSub: {
        ...typography.caption,
        color: colors.textMuted,
        marginTop: 2,
    },

    amountCurrency: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.warning,
        marginRight: spacing.xs,
    },

    previewBox: {
        backgroundColor:
            colors.bgElevated ?? colors.bgCard,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        marginBottom: spacing.md,
        gap: spacing.sm,
    },

    previewRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    previewLabel: {
        ...typography.body,
        color: colors.textSecondary,
        fontSize: 13,
    },

    previewValue: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '600',
        fontSize: 13,
    },

    warnBox: {
        backgroundColor: `${colors.warning}15`,
        borderWidth: 1,
        borderColor: `${colors.warning}40`,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.md,
    },

    warnText: {
        ...typography.body,
        color: colors.warning,
    },

    error: {
        ...typography.caption,
        color: colors.error,
        marginTop: -spacing.xs,
        marginBottom: spacing.sm,
    },
});

const field = StyleSheet.create({
    wrap: {
        marginBottom: spacing.md
    },

    label: {
        ...typography.label,
        color: colors.textSecondary,
        marginBottom: spacing.xs,
    },

    trigger: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.bgInput,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.md,
        height: 48,
    },

    triggerError: {
        borderColor: colors.error
    },

    value: {
        ...typography.body,
        color: colors.textPrimary,
        flex: 1,
    },

    placeholder: {
        color: colors.textMuted,
    },
});

const cat = StyleSheet.create({
    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        margin: spacing.md,
        paddingHorizontal: spacing.md,
        height: 40,
        backgroundColor: colors.bgInput,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
    },

    searchInput: {
        flex: 1,
        color: colors.textPrimary,
        fontSize: 14,
    },

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm + 2,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },

    subRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.xl + spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: `${colors.bgInput}88`,
    },

    rowSel: {
        backgroundColor: `${colors.primary}12`
    },

    emoji: {
        fontSize: 18,
        width: 26,
        textAlign: 'center',
    },

    label: {
        ...typography.body,
        color: colors.textPrimary,
        flex: 1,
    },

    subLabel: {
        ...typography.body,
        color: colors.textSecondary,
        flex: 1,
        fontSize: 14,
    },

    labelSel: {
        color: colors.primary,
        fontWeight: '600',
    },
});

const acc = StyleSheet.create({
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        marginRight: spacing.xs,
    },

    sub: {
        ...typography.caption,
        color: colors.textMuted,
        marginTop: 1,
    },
});

const modal = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },

    sheet: {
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

    handle: {
        width: 40,
        height: 4,
        backgroundColor: colors.border,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: spacing.sm,
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },

    title: {
        ...typography.h4,
        color: colors.textPrimary,
    },

    closeBtn: {
        padding: spacing.xs,
    },
});
