import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Modal,
  TextInput, TouchableWithoutFeedback, ScrollView, Switch,
} from 'react-native';
import {
  TrendingDown, TrendingUp, ArrowLeftRight, Search, X, Check,
  ChevronDown, ChevronRight, Calendar, Repeat, ToggleLeft,
} from 'lucide-react-native';
/* import { useLocalSubcategories } from '../../src/hooks/local/useLocalSubcategories';
import { useLocalBenefited } from '../../src/hooks/local/useLocalBenefited'; */
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { BrandIcon, hasBrandIcon } from '../ui/BrandIcon';
import { colors, spacing, typography, radius } from '../../src/constants/theme';

// Elimina TX_MODES completo y pon esto:
const TX_META: Record<string, { color: string; icon: React.ComponentType<any> }> = {
  GCD: { color: colors.error, icon: TrendingDown },
  IDD: { color: colors.success, icon: TrendingUp },
  TEC: { color: colors.primary, icon: ArrowLeftRight },
};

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

const INTERVAL_OPTIONS = [
  { value: 'dia', label: 'Día(s)' },
  { value: 'semana', label: 'Semana(s)' },
  { value: 'mes', label: 'Mes(es)' },
  { value: 'año', label: 'Año(s)' },
];

const PLAN_TYPE_OPTIONS = [
  { value: '1', label: 'Periódica' },
  { value: '2', label: 'Recurrente' },
  { value: '3', label: 'Futura' },
  { value: '4', label: 'Crédito' },
];

function getAccountTypeCode(a: any) {
  const code = String(a.type_code ?? a.type_name ?? a.code ?? a.type ?? '').toLowerCase().trim();
  return code;
}

function isDebitAccount(a: any) {
  const code = getAccountTypeCode(a);
  if (!code) return true;
  return !code.includes('credito');
}

/* ─── Generic picker modal ─────────────────────────────────── */
function PickerModal({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={modal.overlay} />
      </TouchableWithoutFeedback>
      <View style={modal.sheet}>
        <View style={modal.handle} />
        <View style={modal.header}>
          <Text style={modal.title}>{title}</Text>
          <TouchableOpacity onPress={onClose} style={modal.closeBtn}>
            <X size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        {children}
      </View>
    </Modal>
  );
}

/* ─── Category picker ───────────────────────────────────────── */
function CategoryPicker({ visible, onClose, categories, subcategories, selectedCategoryId, selectedSubcategoryId, onSelect }: any) {
  const [expandedCat, setExpandedCat] = useState<string | null>(selectedCategoryId || null);
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? categories.filter((c: any) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      subcategories.filter((s: any) => s.category_id === c.id).some((s: any) => s.name.toLowerCase().includes(query.toLowerCase()))
    )
    : categories;

  const subsFor = (catId: string) =>
    subcategories.filter((s: any) => s.category_id === catId &&
      (!query.trim() || s.name.toLowerCase().includes(query.toLowerCase())));

  return (
    <PickerModal visible={visible} title="Categoría" onClose={onClose}>
      <View style={catS.searchWrap}>
        <Search size={16} color={colors.textMuted} />
        <TextInput style={catS.searchInput} placeholder="Buscar..." placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery} autoCapitalize="none" />
        {query ? <TouchableOpacity onPress={() => setQuery('')}><X size={14} color={colors.textMuted} /></TouchableOpacity> : null}
      </View>
      <ScrollView style={{ maxHeight: 440 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={[catS.row, !selectedCategoryId && catS.rowSel]} onPress={() => { onSelect('', ''); onClose(); }}>
          <Text style={catS.emoji}>—</Text>
          <Text style={[catS.label, !selectedCategoryId && catS.labelSel]}>Sin categoría</Text>
          {!selectedCategoryId && <Check size={14} color={colors.primary} />}
        </TouchableOpacity>
        {filtered.map((cat: any) => {
          const subs = subsFor(cat.id);
          const isExpanded = expandedCat === cat.id || !!query.trim();
          const isSel = selectedCategoryId === cat.id && !selectedSubcategoryId;
          return (
            <View key={cat.id}>
              <TouchableOpacity key={cat.id} style={[catS.row, isSel && catS.rowSel]} onPress={() => {
                if (subs.length === 0) { onSelect(cat.id, ''); onClose(); }
                else setExpandedCat(isExpanded ? null : cat.id);
              }}>
                <Text style={catS.emoji}>{cat.icon ?? '📁'}</Text>
                <Text style={[catS.label, isSel && catS.labelSel]}>{cat.name}</Text>
                {isSel && <Check size={14} color={colors.primary} />}
                {subs.length > 0 && !isSel && (isExpanded ? <ChevronDown size={14} color={colors.textMuted} /> : <ChevronRight size={14} color={colors.textMuted} />)}
              </TouchableOpacity>
              {isExpanded && subs.map((sub: any) => {
                const isSubSel = selectedSubcategoryId === String(sub.id);
                const brand = hasBrandIcon(sub.id);
                return (
                  <TouchableOpacity key={sub.id} style={[catS.subRow, isSubSel && catS.rowSel]} onPress={() => { onSelect(cat.id, String(sub.id)); onClose(); }}>
                    {brand ? <BrandIcon subcategoryId={sub.id} size={22} /> : <Text style={catS.emoji}>{sub.icon ?? '  '}</Text>}
                    <Text style={[catS.subLabel, isSubSel && catS.labelSel]}>{sub.name}</Text>
                    {isSubSel && <Check size={14} color={colors.primary} />}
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

/* ─── Account picker ────────────────────────────────────────── */
function AccountPicker({ visible, title, onClose, accounts, selectedId, excludeId, onSelect }: any) {
  const opts = accounts.filter((a: any) => a.id !== excludeId);
  return (
    <PickerModal visible={visible} title={title} onClose={onClose}>
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={[catS.row, !selectedId && catS.rowSel]} onPress={() => { onSelect(''); onClose(); }}>
          <Text style={catS.emoji}>—</Text>
          <Text style={[catS.label, !selectedId && catS.labelSel]}>Sin cuenta</Text>
          {!selectedId && <Check size={14} color={colors.primary} />}
        </TouchableOpacity>
        {opts.map((a: any) => {
          const sel = selectedId === a.id;
          return (
            <TouchableOpacity key={a.id} style={[catS.row, sel && catS.rowSel]} onPress={() => { onSelect(a.id); onClose(); }}>
              <View style={[accS.dot, { backgroundColor: a.color ?? colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={[catS.label, sel && catS.labelSel]}>{a.name}</Text>
                {a.institution?.name && <Text style={accS.sub}>{a.institution.name}</Text>}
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

/* ─── Benefited picker ──────────────────────────────────────── */
function BenefitedPicker({ visible, onClose, benefited, selectedId, onSelect }: any) {
  return (
    <PickerModal visible={visible} title="Beneficiado" onClose={onClose}>
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={[catS.row, !selectedId && catS.rowSel]} onPress={() => { onSelect(''); onClose(); }}>
          <Text style={catS.emoji}>—</Text>
          <Text style={[catS.label, !selectedId && catS.labelSel]}>Sin beneficiado</Text>
          {!selectedId && <Check size={14} color={colors.primary} />}
        </TouchableOpacity>
        {benefited.map((b: any) => {
          const sel = selectedId === String(b.id);
          return (
            <TouchableOpacity key={b.id} style={[catS.row, sel && catS.rowSel]} onPress={() => { onSelect(String(b.id)); onClose(); }}>
              <Text style={catS.emoji}>👤</Text>
              <View style={{ flex: 1 }}>
                <Text style={[catS.label, sel && catS.labelSel]}>{b.name}</Text>
                {b.type && <Text style={accS.sub}>{b.type}</Text>}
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

/* ─── Planned Type picker ──────────────────────────────────────── */
function PlannedTypePicker({ visible, onClose, plannedTransactionTypes, selectedId, onSelect }: any) {
  return (
    <PickerModal visible={visible} title="Tipo de plan" onClose={onClose}>
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={[catS.row, !selectedId && catS.rowSel]} onPress={() => { onSelect(''); onClose(); }}>
          <Text style={catS.emoji}>—</Text>
          <Text style={[catS.label, !selectedId && catS.labelSel]}>Sin tipo</Text>
          {!selectedId && <Check size={14} color={colors.primary} />}
        </TouchableOpacity>
        {plannedTransactionTypes.map((type: any) => {
          const sel = selectedId === String(type.id);
          return (
            <TouchableOpacity key={type.id} style={[catS.row, sel && catS.rowSel]} onPress={() => { onSelect(String(type.id)); onClose(); }}>
              <Text style={catS.emoji}>👤</Text>
              <View style={{ flex: 1 }}>
                <Text style={[catS.label, sel && catS.labelSel]}>{type.name}</Text>
                {type.type && <Text style={accS.sub}>{type.type}</Text>}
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


/* ─── Field trigger ─────────────────────────────────────────── */
function FieldTrigger({ label, value, placeholder, onPress }: { label: string; value: string; placeholder: string; onPress: () => void }) {
  return (
    <View style={field.wrap}>
      <Text style={field.label}>{label}</Text>
      <TouchableOpacity style={field.trigger} onPress={onPress} activeOpacity={0.8}>
        <Text style={[field.value, !value && field.placeholder]} numberOfLines={1}>{value || placeholder}</Text>
        <ChevronDown size={16} color={colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

/* ─── Section separator ─────────────────────────────────────── */
function Section({ title }: { title: string }) {
  return (
    <View style={sec.wrap}>
      <View style={sec.line} />
      <Text style={sec.text}>{title}</Text>
      <View style={sec.line} />
    </View>
  );
}

/* ─── Toggle row ────────────────────────────────────────────── */
function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={tog.row}>
      <Text style={tog.label}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: `${colors.primary}80` }} thumbColor={value ? colors.primary : colors.textMuted} />
    </View>
  );
}

/* ─── Main form ─────────────────────────────────────────────── */
export interface PlanInitialValues {
  title?: string;
  benefitedId?: string;
  categoryId?: string;
  subcategoryId?: string;
  firstPayment?: string;

  is_recurrent?: boolean;
  every?: string;
  interval?: string;
  planTypeId?: string;
}

interface Props {
  accounts: any[];
  transactionTypes: any[];
  plannedTransactionTypes: any[];
  subcategories: any[];
  benefited: any[];
  categories: any[];
  initialValues?: PlanInitialValues;
  accountsLoading?: boolean;
  onSubmit: (payload: any) => Promise<{ data: any; error: any }>;
  onClose: () => void;
}

export function NewPlanForm({ transactionTypes, plannedTransactionTypes, accounts, categories, subcategories, benefited, initialValues, accountsLoading, onSubmit, onClose }: Props) {
  // Transaction base


  const defaultMode = transactionTypes.find(t => t.code === 'GCD')?.id ?? transactionTypes[0]?.id ?? '';
  const [modeId, setModeId] = useState(defaultMode);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [currency, setCurrency] = useState('CLP');
  const firstDebitId = accounts.filter(isDebitAccount)[0]?.id ?? '';
  const [originId, setOriginId] = useState(firstDebitId);
  const [destId, setDestId] = useState('');
  const [categoryId, setCategoryId] = useState(initialValues?.categoryId ?? '');
  const [subcategoryId, setSubcategoryId] = useState(initialValues?.subcategoryId ?? '');
  const [benefitedId, setBenefitedId] = useState(initialValues?.benefitedId ?? '');
  const [notes, setnotes] = useState('');
  const [planTypeId, setPlanTypeId] = useState(initialValues?.planTypeId ?? 'eec18870-40c0-4e84-9eb5-190ab2f4232f');

  // Planning-specific
  const [firstPayment, setFirstPayment] = useState(initialValues?.firstPayment ?? new Date().toISOString().split('T')[0]);
  const [deadline, setDeadline] = useState('');
  const [is_recurrent, setIs_recurrent] = useState(initialValues?.is_recurrent ?? false);
  const [every, setEvery] = useState(initialValues?.every ?? '1');
  const [interval, setInterval] = useState(initialValues?.interval ?? 'mes');
  const [ends, setEnds] = useState('');
  const [pac, setPac] = useState(false);

  /*   // Remote data
    const { subcategories } = useLocalSubcategories();
    const { benefited, loading: benefitedLoading } = useLocalBenefited(); */

  // Pickers
  const [showCat, setShowCat] = useState(false);
  const [showOrigin, setShowOrigin] = useState(false);
  const [showDest, setShowDest] = useState(false);
  const [showBen, setShowBen] = useState(false);
  const [showTypePlan, setShowTypePlan] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    // Only default to "yo" if no benefited was pre-set via initialValues
    if (!initialValues?.benefitedId && benefited.length > 0) {
      const self = benefited.find((b: any) => b.type === 'self');
      if (self) setBenefitedId(String(self.id));
    }
  }, [benefited, initialValues?.benefitedId]);

  const debitAccounts = accounts.filter(isDebitAccount);

  useEffect(() => {
    if (debitAccounts.length > 0 && !originId) setOriginId(debitAccounts[0].id);
  }, [debitAccounts.length]);

  useEffect(() => { if (modeId !== 3) setDestId(''); }, [modeId]);

  // Derived labels
  const selectedCat = categories.find((c: any) => c.id === categoryId);
  const selectedSub = subcategories.find((s: any) => String(s.id) === subcategoryId);
  const catLabel = selectedSub
    ? `${selectedCat?.icon ?? ''} ${selectedCat?.name} › ${selectedSub.icon ?? ''} ${selectedSub.name}`.trim()
    : selectedCat ? `${selectedCat.icon ?? ''} ${selectedCat.name}`.trim() : '';
  const originAcc = debitAccounts.find((a: any) => a.id === originId);
  const destAcc = debitAccounts.find((a: any) => a.id === destId);
  const originLabel = originAcc ? `${originAcc.name}${originAcc.institution?.name ? ` · ${originAcc.institution.name}` : ''}` : '';
  const destLabel = destAcc ? `${destAcc.name}${destAcc.institution?.name ? ` · ${destAcc.institution.name}` : ''}` : '';
  const selectedBen = benefited.find((b: any) => String(b.id) === benefitedId);
  const selectTypePlan = plannedTransactionTypes.find((t: any) => String(t.id) === planTypeId);
  /*   const selectedMode = TX_MODES.find(m => m.id === modeId); */

  // Computed total_amount
  const amountVal = parseFloat(amount) || 0;
  const endsVal = parseInt(ends) || 0;
  const totalAmount = is_recurrent && endsVal > 0 ? amountVal * endsVal : null;
  // Efecto destino:
  useEffect(() => {
    if (selectedType?.code !== 'TEC') setDestId('');
  }, [modeId]);

  const validate = () => {
    const e: any = {};
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) e.amount = 'Ingresa un monto válido';
    if (!originId) e.originId = 'Selecciona una cuenta';
    // Validación:
    if (selectedType?.code === 'TEC' && !destId) e.destId = 'Selecciona la cuenta destino';
    if (selectedType?.code === 'TEC' && destId === originId) e.destId = 'Las cuentas deben ser distintas';
    if (!firstPayment) e.firstPayment = 'Ingresa la fecha de inicio';
    if (is_recurrent && (!every || parseInt(every) < 1)) e.every = 'Ingresa un número mayor a 0';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);

    const payload: any = {
      // transaction fields
      type_transaction_id: modeId,
      type: selectedType?.code ?? 'GCD',
      type_planned_transaction_id: planTypeId,
      title: title.trim() || null,
      notes: notes.trim() || null,
      currency,
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      benefited_id: benefitedId || null,
      origin_account_id: originId || null,
      destination_account_id: modeId === 3 ? (destId || null) : null,
      account_id: originId || null,

      // amounts
      /*  expense: modeId !== 2 ? amountVal : null,
       income: modeId === 2 ? amountVal : null, */
      amount: amountVal,

      // planning dates
      first_payment: firstPayment,
      deadline: deadline || null,

      // recurrence
      is_recurrent,
      every: parseInt(every) || 1,
      interval: is_recurrent ? interval : null,
      /*  is_recurrent_type: is_recurrent ? interval : 'none', */
      every: parseInt(every) || 1,
      ends: endsVal || null,
      total_amount: totalAmount,

      // other
      pac,
      is_active: true,
    };
    console.log('enviando transacción programada con payload:', payload);

    const { error } = await onSubmit(payload);
    setLoading(false);
    if (error) {
      console.error('createPlanned error:', error);
      Alert.alert('Error al guardar', (error as any).message || JSON.stringify(error));
    } else {
      onClose();
    }
  };

  const selectedType = transactionTypes.find(t => t.id === modeId);
  const mode = TX_META[selectedType?.code ?? 'GCD'] ?? TX_META.GCD;

  return (
    <View>
      {/* Mode */}
      <View style={styles.modeRow}>
        {transactionTypes.map(t => {
          const meta = TX_META[t.code];
          if (!meta) return null;
          const Icon = meta.icon;
          const active = modeId === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[styles.modeBtn, active && { backgroundColor: `${meta.color}18`, borderColor: meta.color }]}
              onPress={() => setModeId(t.id)}
              activeOpacity={0.75}
            >
              <Icon size={18} color={active ? meta.color : colors.textMuted} strokeWidth={2} />
              <Text style={[styles.modeBtnText, active && { color: meta.color }]}>{t.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Plan type */}
      {/*  <Select label="Tipo de planificación" value={planTypeId} options={PLAN_TYPE_OPTIONS} onChange={setPlanTypeId} /> */}

      {/* Tipo de plan */}
      <FieldTrigger label="Tipo de plan perso" value={selectTypePlan ? `${selectTypePlan.name}` : ''} placeholder="Sin tipo" onPress={() => setShowTypePlan(true)} />

      {/* Amount */}
      <Input
        label="Monto"
        value={amount}
        onChangeText={setAmount}
        placeholder="0"
        keyboardType="decimal-pad"
        error={errors.amount}
        inputStyle={{ fontSize: 24, fontWeight: '700' as const, color: mode.color }}
        icon={<Text style={[styles.amountCurrency, { color: mode.color }]}>$</Text>}
      />

      {/* Currency */}
      <Select label="Moneda" value={currency} options={CURRENCIES} onChange={setCurrency} />

      {/* title */}
      <Input label="Descripción" value={title} onChangeText={setTitle} placeholder="Ej: Netflix mensual" autoCapitalize="sentences" />

      {/* Accounts */}
      {!accountsLoading && debitAccounts.length === 0 ? (
        <View style={styles.warnBox}><Text style={styles.warnText}>No tienes cuentas disponibles. Crea una primero.</Text></View>
      ) : (
        <>
          <FieldTrigger label={selectedType?.code === 'IDD' ? 'Cuenta destino' : 'Cuenta origen'} value={originLabel} placeholder="Seleccionar cuenta" onPress={() => setShowOrigin(true)} />
          {errors.originId && <Text style={styles.error}>{errors.originId}</Text>}
        </>
      )}
      {selectedType?.code === 'TEC' && (
        <>

          <FieldTrigger label="Cuenta destino" value={destLabel} placeholder="Seleccionar cuenta destino" onPress={() => setShowDest(true)} />
          {errors.destId && <Text style={styles.error}>{errors.destId}</Text>}
        </>
      )}

      {/* Category */}
      {selectedType?.code !== 'TEC' && (
        <FieldTrigger label="Categoría" value={catLabel} placeholder="Sin categoría" onPress={() => setShowCat(true)} />
      )}

      {/* Benefited */}
      <FieldTrigger label="Beneficiado (opcional)" value={selectedBen ? `👤 ${selectedBen.name}` : ''} placeholder="Sin beneficiado" onPress={() => setShowBen(true)} />



      <Section title="Fechas y recurrencia" />

      {/* First payment */}
      <Input label="Primera fecha de pago" value={firstPayment} onChangeText={setFirstPayment} placeholder="YYYY-MM-DD" keyboardType="numeric" error={errors.firstPayment} />

      {/* Deadline */}
      <Input label="Fecha límite (opcional)" value={deadline} onChangeText={setDeadline} placeholder="YYYY-MM-DD" keyboardType="numeric" />

      {/* is_recurrent toggle */}
      <ToggleRow label="Repetir" value={is_recurrent} onChange={setIs_recurrent} />

      {is_recurrent && (
        <>
          {/* Every + Interval */}
          <View style={styles.everyRow}>
            <View style={{ flex: 1 }}>
              <Input label="Cada" value={every} onChangeText={setEvery} keyboardType="number-pad" placeholder="1" error={errors.every} />
            </View>
            <View style={{ flex: 2, marginLeft: spacing.sm }}>
              <Select label="Intervalo" value={interval} options={INTERVAL_OPTIONS} onChange={setInterval} />
            </View>
          </View>

          {/* Ends */}
          <Input
            label="Termina después de (repeticiones, opcional)"
            value={ends}
            onChangeText={setEnds}
            keyboardType="number-pad"
            placeholder="Ej: 12"
          />

          {totalAmount ? (
            <View style={styles.totalBox}>
              <Text style={styles.totalLabel}>Monto total estimado</Text>
              <Text style={styles.totalValue}>{endsVal} × ${amountVal.toLocaleString()} = <Text style={{ color: mode.color }}>${totalAmount.toLocaleString()}</Text></Text>
            </View>
          ) : null}
        </>
      )}

      <Section title="Opciones adicionales" />

      {/* PAC */}
      <ToggleRow label="Pago automático de cuentas (PAC)" value={pac} onChange={setPac} />

      {/* notes */}
      <Input label="Comentarios (opcional)" value={notes} onChangeText={setnotes} placeholder="Notas adicionales..." multiline numberOfLines={2} autoCapitalize="sentences" />

      {Object.keys(errors).length > 0 && (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>Revisa los campos marcados en rojo antes de continuar.</Text>
        </View>
      )}
      <Button title="Crear planificación" onPress={handleSubmit} loading={loading || accountsLoading} disabled={!accountsLoading && debitAccounts.length === 0} style={{ marginTop: spacing.sm }} />

      {/* Pickers */}
      <CategoryPicker visible={showCat} onClose={() => setShowCat(false)} categories={categories} subcategories={subcategories} selectedCategoryId={categoryId} selectedSubcategoryId={subcategoryId} onSelect={(cId: string, sId: string) => { setCategoryId(cId); setSubcategoryId(sId); }} />
      <AccountPicker visible={showOrigin} title={modeId === 2 ? 'Cuenta destino' : 'Cuenta origen'} onClose={() => setShowOrigin(false)} accounts={debitAccounts} selectedId={originId} onSelect={setOriginId} />
      <AccountPicker visible={showDest} title="Cuenta destino" onClose={() => setShowDest(false)} accounts={debitAccounts} selectedId={destId} excludeId={originId} onSelect={setDestId} />
      <BenefitedPicker visible={showBen} onClose={() => setShowBen(false)} benefited={benefited} selectedId={benefitedId} onSelect={setBenefitedId} />
      <PlannedTypePicker visible={showTypePlan} onClose={() => setShowTypePlan(false)} plannedTransactionTypes={plannedTransactionTypes} selectedId={planTypeId} onSelect={setPlanTypeId} />
    </View>
  );
}

/* ── Styles ─────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  modeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  modeBtn: {
    flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    gap: spacing.xs, paddingVertical: spacing.md, borderRadius: radius.md,
    borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.bgInput,
  },
  modeBtnText: { ...typography.label, color: colors.textMuted, fontSize: 11 },
  amountCurrency: { fontSize: 22, fontWeight: '700' as const, marginRight: spacing.xs },
  warnBox: { backgroundColor: `${colors.warning}15`, borderWidth: 1, borderColor: `${colors.warning}40`, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  warnText: { ...typography.body, color: colors.warning },
  error: { ...typography.caption, color: colors.error, marginTop: -spacing.sm, marginBottom: spacing.sm },
  everyRow: { flexDirection: 'row', alignItems: 'flex-start' },
  totalBox: { backgroundColor: `${colors.primary}12`, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: `${colors.primary}30` },
  totalLabel: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.xs },
  totalValue: { ...typography.body, color: colors.textPrimary },
});

const field = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
  trigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, height: 48 },
  value: { ...typography.body, color: colors.textPrimary, flex: 1 },
  placeholder: { color: colors.textMuted },
});

const sec = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  text: { ...typography.caption, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
});

const tog = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md, paddingVertical: spacing.xs },
  label: { ...typography.body, color: colors.textPrimary },
});

const modal = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.bgCard, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border, maxHeight: '85%' },
  handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.h4, color: colors.textPrimary },
  closeBtn: { padding: spacing.xs },
});

const catS = StyleSheet.create({
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, margin: spacing.md, paddingHorizontal: spacing.md, height: 40, backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl + spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: `${colors.bgInput}88` },
  rowSel: { backgroundColor: `${colors.primary}12` },
  emoji: { fontSize: 18, width: 26, textAlign: 'center' },
  label: { ...typography.body, color: colors.textPrimary, flex: 1 },
  subLabel: { ...typography.body, color: colors.textSecondary, flex: 1, fontSize: 14 },
  labelSel: { color: colors.primary, fontWeight: '600' },
});

const accS = StyleSheet.create({
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.xs },
  sub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
});
