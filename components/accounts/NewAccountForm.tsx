import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Input } from '../ui/Input';
import { AmountInput } from '../ui/AmountInput';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { colors, spacing, radius, typography } from '../../src/constants/theme';
import { formatCurrency } from '../../src/utils/format';

const ACCOUNT_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F97316', '#EC4899'];

// Credit type IDs: 2 = Crédito, 5 = Línea de crédito
/* const CREDIT_TYPE_IDS = [2, 5]; */
const CREDIT_TYPE_IDS = ['a36c44fb - cc44 - 46fa - b020 - c2ab19196d20', 5];

interface NewAccountFormProps {
  onSubmit: (payload: any) => Promise<{ data: any; error: any }>;
  onClose: () => void;
  initial?: any;
  accountTypes: any[];
  institutions: any[];
}

export function NewAccountForm({ onSubmit, onClose, initial, accountTypes, institutions }: NewAccountFormProps) {
  const [typeId, setTypeId] = useState(initial?.type_id ? String(initial.type_id) : '');
  const [institutionId, setInstitutionId] = useState(initial?.institution_id ? String(initial.institution_id) : '');
  const [name, setName] = useState(initial?.name || '');
  const [color, setColor] = useState(initial?.color || ACCOUNT_COLORS[0]);
  const [debit, setDebit] = useState(initial?.debit != null ? String(initial.debit) : '');

  // Credit-only fields
  const [creditLimit, setCreditLimit] = useState(initial?.credit_limit != null ? String(initial.credit_limit) : '');
  const [creditUsed, setCreditUsed] = useState(initial?.credit_used != null ? String(initial.credit_used) : '');
  const [paymentDate, setPaymentDate] = useState(initial?.payment_date || '');
  const [startBilledPeriod, setStartBilledPeriod] = useState(initial?.start_billed_period || '');
  const [endBilledPeriod, setEndBilledPeriod] = useState(initial?.end_billed_period || '');

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});

  /* const isCredit = CREDIT_TYPE_IDS.includes(Number(typeId)); */
  const selectedType = accountTypes.find(t => t.id === typeId);
  const isCredit =
    selectedType?.code === "CRE" ||
    selectedType?.code === "CCO";

  const typeOptions = accountTypes.map(t => ({ value: String(t.id), label: t.name }));
  const instOptions = [
    { value: '', label: 'Sin institución' },
    ...institutions.map(i => ({ value: String(i.id), label: i.name })),
  ];

  const validate = () => {
    const e: any = {};
    if (!name.trim()) e.name = 'El nombre es requerido';
    if (!typeId) e.typeId = 'Selecciona un tipo';
    if (debit !== '' && isNaN(parseFloat(debit))) e.debit = 'Monto inválido';
    if (isCredit) {
      if (creditLimit !== '' && isNaN(parseFloat(creditLimit))) e.creditLimit = 'Límite inválido';
      if (creditUsed !== '' && isNaN(parseFloat(creditUsed))) e.creditUsed = 'Crédito usado inválido';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);

    const debitVal = parseFloat(debit) || 0;
    const creditLimitVal = isCredit ? (parseFloat(creditLimit) || 0) : 0;
    const creditUsedVal = isCredit ? (parseFloat(creditUsed) || 0) : 0;

    const payload: any = {
      name: name.trim(),
      type_id: typeId,
      institution_id: institutionId || null,
      color,
      debit: debitVal,
      balance: debitVal - creditUsedVal, // Required by backend
    };

    // Solo enviar campos de crédito si es una cuenta de crédito
    if (isCredit) {
      payload.credit_limit = creditLimitVal;
      payload.credit_used = creditUsedVal;
      payload.available_credit = creditLimitVal - creditUsedVal;
      payload.available_total = debitVal + (creditLimitVal - creditUsedVal);

      if (paymentDate.trim()) payload.payment_date = paymentDate.trim();
      if (startBilledPeriod.trim()) payload.start_billed_period = startBilledPeriod.trim();
      if (endBilledPeriod.trim()) payload.end_billed_period = endBilledPeriod.trim();
    } else {
      // Para cuentas no de crédito, enviar valores por defecto
      payload.credit_limit = 0;
      payload.credit_used = 0;
      payload.available_credit = 0;
      payload.available_total = debitVal;
    }

    console.log('Enviando payload de cuenta:', JSON.stringify(payload, null, 2));

    const { error } = await onSubmit(payload);
    setLoading(false);
    if (error) {
      console.error('Error creando cuenta:', error);
      Alert.alert('Error', error.message || String(error));
    } else {
      onClose();
    }
  };

  return (
    <View>
      <Select
        label="Tipo de cuenta"
        value={typeId}
        options={typeOptions}
        onChange={setTypeId}
        placeholder="Seleccionar tipo"
      />
      {errors.typeId && <Text style={styles.error}>{errors.typeId}</Text>}

      <Select
        label="Institución (opcional)"
        value={institutionId}
        options={instOptions}
        onChange={setInstitutionId}
        placeholder="Sin institución"
      />

      <Input
        label="Nombre de la cuenta"
        value={name}
        onChangeText={setName}
        placeholder="Ej: Cuenta Rut, Efectivo, Mastercard"
        autoCapitalize="words"
        error={errors.name}
      />

      <Text style={styles.colorLabel}>Color de identificación</Text>
      <View style={styles.colorRow}>
        {ACCOUNT_COLORS.map(c => (
          <TouchableOpacity
            key={c}
            style={[styles.colorDot, { backgroundColor: c }, color === c && styles.colorSelected]}
            onPress={() => setColor(c)}
          />
        ))}
      </View>

      <AmountInput
        label="Dinero disponible en cuenta"
        value={debit}
        onChangeText={setDebit}
        placeholder="0"
        error={errors.debit}
      />

      {isCredit && (
        <>
          <View style={styles.divider} />
          <Text style={styles.sectionTitle}>Información de crédito</Text>

          <AmountInput
            label="Límite de crédito"
            value={creditLimit}
            onChangeText={setCreditLimit}
            placeholder="0"
            error={errors.creditLimit}
          />

          <AmountInput
            label="Crédito usado"
            value={creditUsed}
            onChangeText={setCreditUsed}
            placeholder="0"
            error={errors.creditUsed}
          />

          {(creditLimit !== '' && creditUsed !== '') && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Crédito restante disponible</Text>
              <Text style={styles.infoValue}>
                {formatCurrency((parseFloat(creditLimit || '0') || 0) - (parseFloat(creditUsed || '0') || 0))}
              </Text>
            </View>
          )}

          <Input
            label="Día de pago"
            value={paymentDate}
            onChangeText={setPaymentDate}
            placeholder="1 - 30"
          />

          <Input
            label="Inicio periodo de facturación"
            value={startBilledPeriod}
            onChangeText={setStartBilledPeriod}
            placeholder="1 - 30"
          />

          <Input
            label="Fin periodo de facturación"
            value={endBilledPeriod}
            onChangeText={setEndBilledPeriod}
            placeholder="1 - 30"
          />
        </>
      )}

      <Button
        title={initial ? 'Actualizar cuenta' : 'Crear cuenta'}
        onPress={handleSubmit}
        loading={loading}
        style={{ marginTop: spacing.sm }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  colorLabel: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  colorDot: { width: 34, height: 34, borderRadius: 17 },
  colorSelected: { borderWidth: 3, borderColor: '#fff', transform: [{ scale: 1.1 }] },
  error: { ...typography.caption, color: colors.error, marginTop: -spacing.sm, marginBottom: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.md },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: `${colors.success}12`, borderRadius: radius.md,
    borderWidth: 1, borderColor: `${colors.success}25`,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  infoLabel: { ...typography.body, color: colors.textSecondary },
  infoValue: { ...typography.h4, color: colors.success },
});
