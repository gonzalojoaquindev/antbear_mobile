import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Modal,
  FlatList, TextInput, TouchableWithoutFeedback, ScrollView,
} from 'react-native';
import { TrendingDown, TrendingUp, ArrowLeftRight, Search, X, Check, ChevronRight, ChevronDown } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Input } from '../ui/Input';
import { DateField } from '../ui/DateField';
import { AmountInput } from '../ui/AmountInput';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { BrandIcon, hasBrandIcon } from '../ui/BrandIcon';

// Elimina TX_MODES y getTransactionType, pon esto:
const TX_META: Record<string, { color: string; icon: React.ComponentType<any> }> = {
  GCD: { color: colors.error, icon: TrendingDown },
  IDD: { color: colors.success, icon: TrendingUp },
  TEC: { color: colors.primary, icon: ArrowLeftRight },
};



const FALLBACK_CURRENCIES = [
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

function getCurrencyLabel(c: any) {
  return [c.flag, c.name, c.code ? `(${c.code})` : ''].filter(Boolean).join(' ');
}

function getAccountTypeCode(a: any) {
  const code = String(a.type_code ?? a.type_name ?? a.code ?? a.type ?? '').toLowerCase().trim();
  return code;
}

function isDebitAccount(a: any) {
  const code = getAccountTypeCode(a);
  if (!code) return true;
  return !code.includes('credito');
}

/* ─────────────────────────────────────────────────────────────
   Generic picker modal
───────────────────────────────────────────────────────────── */
interface PickerModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}
function PickerModal({ visible, title, onClose, children }: PickerModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={modal.overlay} />
      </TouchableWithoutFeedback>
      <View style={[modal.sheet, { paddingBottom: insets.bottom }]}>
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

/* ─────────────────────────────────────────────────────────────
   Category / subcategory picker
───────────────────────────────────────────────────────────── */
interface CategoryPickerProps {
  visible: boolean;
  onClose: () => void;
  categories: any[];
  subcategories: any[];
  selectedCategoryId: string;
  selectedSubcategoryId: string;
  onSelect: (categoryId: string, subcategoryId: string) => void;
}
function CategoryPicker({ visible, onClose, categories, subcategories, selectedCategoryId, selectedSubcategoryId, onSelect }: CategoryPickerProps) {
  const [expandedCat, setExpandedCat] = useState<string | null>(selectedCategoryId || null);
  const [query, setQuery] = useState('');

  const filtered = query.trim()
    ? categories.filter(c =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      subcategories.filter(s => String(s.category_id) === String(c.id)).some(s => s.name.toLowerCase().includes(query.toLowerCase()))
    )
    : categories;

  const subsFor = (catId: string) =>
    subcategories.filter(s => String(s.category_id) === String(catId) &&
      (!query.trim() || s.name.toLowerCase().includes(query.toLowerCase())));

  return (
    <PickerModal visible={visible} title="Categoría" onClose={onClose}>
      {/* Search */}
      <View style={catPicker.searchWrap}>
        <Search size={16} color={colors.textMuted} />
        <TextInput
          style={catPicker.searchInput}
          placeholder="Buscar categoría..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
        />
        {query ? <TouchableOpacity onPress={() => setQuery('')}><X size={14} color={colors.textMuted} /></TouchableOpacity> : null}
      </View>

      {/* None option */}
      <ScrollView style={{ maxHeight: 440 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity
          style={[catPicker.row, !selectedCategoryId && catPicker.rowSelected]}
          onPress={() => { onSelect('', ''); onClose(); }}
        >
          <Text style={catPicker.rowEmoji}>—</Text>
          <Text style={[catPicker.rowLabel, !selectedCategoryId && catPicker.rowLabelSelected]}>Sin categoría</Text>
          {!selectedCategoryId && <Check size={14} color={colors.primary} />}
        </TouchableOpacity>

        {filtered.map(cat => {
          const subs = subsFor(cat.id);
          const isExpanded = expandedCat === cat.id || !!query.trim();
          const isCatSelected = String(selectedCategoryId) === String(cat.id) && !selectedSubcategoryId;

          return (
            <View key={cat.id}>
              {/* Category row */}
              <TouchableOpacity
                style={[catPicker.row, isCatSelected && catPicker.rowSelected]}
                onPress={() => {
                  if (subs.length === 0) {
                    onSelect(String(cat.id), '');
                    onClose();
                  } else {
                    setExpandedCat(isExpanded ? null : cat.id);
                  }
                }}
              >
                <Text style={catPicker.rowEmoji}>{cat.icon ?? '📁'}</Text>
                <Text style={[catPicker.rowLabel, isCatSelected && catPicker.rowLabelSelected]}>{cat.name}</Text>
                {isCatSelected && <Check size={14} color={colors.primary} />}
                {subs.length > 0 && !isCatSelected && (
                  isExpanded
                    ? <ChevronDown size={14} color={colors.textMuted} />
                    : <ChevronRight size={14} color={colors.textMuted} />
                )}
              </TouchableOpacity>

              {/* Subcategory rows */}
              {isExpanded && subs.map(sub => {
                const isSubSelected = String(selectedSubcategoryId) === String(sub.id);
                const brand = hasBrandIcon(sub.id);
                return (
                  <TouchableOpacity
                    key={sub.id}
                    style={[catPicker.subRow, isSubSelected && catPicker.rowSelected]}
                    onPress={() => { onSelect(String(cat.id), String(sub.id)); onClose(); }}
                  >
                    {brand
                      ? <BrandIcon subcategoryId={sub.id} size={22} />
                      : <Text style={catPicker.rowEmoji}>{sub.icon ?? '  '}</Text>
                    }
                    <Text style={[catPicker.subLabel, isSubSelected && catPicker.rowLabelSelected]}>{sub.name}</Text>
                    {isSubSelected && <Check size={14} color={colors.primary} />}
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

/* ─────────────────────────────────────────────────────────────
   Account picker modal
───────────────────────────────────────────────────────────── */
interface AccountPickerProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  accounts: any[];
  selectedId: string;
  excludeId?: string;
  onSelect: (id: string) => void;
}
function AccountPicker({ visible, title, onClose, accounts, selectedId, excludeId, onSelect }: AccountPickerProps) {
  const opts = accounts.filter(a => String(a.id) !== String(excludeId));
  return (
    <PickerModal visible={visible} title={title} onClose={onClose}>
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        {opts.map(a => {
          const selected = String(selectedId) === String(a.id);
          return (
            <TouchableOpacity
              key={a.id}
              style={[catPicker.row, selected && catPicker.rowSelected]}
              onPress={() => { onSelect(String(a.id)); onClose(); }}
            >
              <View style={[accPicker.dot, { backgroundColor: a.color ?? colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={[catPicker.rowLabel, selected && catPicker.rowLabelSelected]}>{a.name}</Text>
                {a.institution?.name && (
                  <Text style={accPicker.sub}>{a.institution.name}</Text>
                )}
              </View>
              {selected && <Check size={14} color={colors.primary} />}
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>
    </PickerModal>
  );
}

/* ─────────────────────────────────────────────────────────────
   Benefited picker modal
───────────────────────────────────────────────────────────── */
interface BenefitedPickerProps {
  visible: boolean;
  onClose: () => void;
  benefited: any[];
  selectedId: string;
  onSelect: (id: string) => void;
}
function BenefitedPicker({ visible, onClose, benefited, selectedId, onSelect }: BenefitedPickerProps) {
  return (
    <PickerModal visible={visible} title="Beneficiado" onClose={onClose}>
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        <TouchableOpacity
          style={[catPicker.row, !selectedId && catPicker.rowSelected]}
          onPress={() => { onSelect(''); onClose(); }}
        >
          <Text style={catPicker.rowEmoji}>—</Text>
          <Text style={[catPicker.rowLabel, !selectedId && catPicker.rowLabelSelected]}>Sin beneficiado</Text>
          {!selectedId && <Check size={14} color={colors.primary} />}
        </TouchableOpacity>
        {benefited.map(b => {
          const selected = selectedId === String(b.id);
          return (
            <TouchableOpacity
              key={b.id}
              style={[catPicker.row, selected && catPicker.rowSelected]}
              onPress={() => { onSelect(String(b.id)); onClose(); }}
            >
              <Text style={catPicker.rowEmoji}>👤</Text>
              <View style={{ flex: 1 }}>
                <Text style={[catPicker.rowLabel, selected && catPicker.rowLabelSelected]}>{b.name}</Text>
                {b.type && <Text style={accPicker.sub}>{b.type}</Text>}
              </View>
              {selected && <Check size={14} color={colors.primary} />}
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>
    </PickerModal>
  );
}

/* ─────────────────────────────────────────────────────────────
   Reusable field trigger button
───────────────────────────────────────────────────────────── */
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

/* ─────────────────────────────────────────────────────────────
   Main form
───────────────────────────────────────────────────────────── */
interface Props {
  accounts: any[];
  transactionTypes: any[];
  benefited: any[];
  subcategories: any[];
  categories: any[];
  currencies?: any[];
  initialValues?: any;
  submitTitle?: string;
  onSubmit: (payload: any) => Promise<{ data: any; error: any }>;
  onClose: () => void;
}

function getDateInputValue(value: any) {
  if (!value) return new Date().toISOString().split('T')[0];
  return String(value).split('T')[0];
}

function getTransactionTypeId(tx: any) {
  if (tx?.type_id) return Number(tx.type_id);
  if (tx?.type === 'IDD') return 2;
  if (tx?.type === 'TEC') return 3;
  return 1;
}

function getTransactionAmount(tx: any) {
  return tx?.amount ?? tx?.income ?? tx?.expense ?? '';
}

function getOriginInputId(tx: any) {
  const typeId = getTransactionTypeId(tx);
  if (typeId === 2) return tx?.destination_account_id ?? tx?.destination_account?.id ?? tx?.account?.id ?? '';
  return tx?.origin_account_id ?? tx?.origin_account?.id ?? tx?.account?.id ?? '';
}

function getInitialModeid(transactionTypes: any[], initialValues: any) {
  if (initialValues?.type_transaction_id) {
    const match = transactionTypes.find(t => t.id === initialValues.type_transaction_id);
    if (match) return match.id;
  }
  // fallback por code
  const code = initialValues?.type ?? 'GCD';
  return transactionTypes.find(t => t.code === code)?.id
    ?? transactionTypes.find(t => t.code === 'GCD')?.id
    ?? transactionTypes[0]?.id
    ?? '';
}


export function NewTransactionForm({ accounts, benefited, categories, subcategories, transactionTypes, currencies, initialValues, submitTitle, onSubmit, onClose }: Props) {

  const currencyOptions = currencies && currencies.length > 0
    ? currencies.map(c => ({ value: c.id, label: getCurrencyLabel(c) }))
    : FALLBACK_CURRENCIES;
  const defaultCurrency = currencies?.find(c => c.is_default)?.id ?? currencyOptions[0]?.value ?? 'CLP';


  /* const [modeId, setModeId] = useState(() => getInitialModeid(transactionTypes, initialValues)); */
  const [amount, setAmount] = useState(initialValues ? String(getTransactionAmount(initialValues)) : '');
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [originId, setOriginId] = useState(String(getOriginInputId(initialValues) || ''));
  const initialModeid = getInitialModeid(transactionTypes, initialValues);
  const initialType = transactionTypes.find(t => t.id === initialModeid);

  const [modeId, setModeId] = useState(initialModeid);
  const [destId, setDestId] = useState(
    initialType?.code === 'TEC'
      ? String(initialValues?.destination_account_id ?? initialValues?.destination_account?.id ?? '')
      : ''
  );
  const [categoryId, setCategoryId] = useState(initialValues?.category?.id ? String(initialValues.category.id) : initialValues?.category_id ? String(initialValues.category_id) : '');
  const [subcategoryId, setSubcategoryId] = useState(initialValues?.subcategory?.id ? String(initialValues.subcategory.id) : initialValues?.subcategory_id ? String(initialValues.subcategory_id) : '');
  const [benefitedId, setBenefitedId] = useState(initialValues?.benefited?.id ? String(initialValues.benefited.id) : initialValues?.benefited_id ? String(initialValues.benefited_id) : '');
  const [currency, setCurrency] = useState(initialValues?.currency_id ?? initialValues?.currency ?? defaultCurrency);
  const [execution_date, setExecutionDate] = useState(getDateInputValue(initialValues?.execution_date));
  const [notes, setNotes] = useState(initialValues?.notes ?? initialValues?.notes ?? '');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});

  useEffect(() => {
    if (!initialValues?.benefited_id && !initialValues?.benefited?.id && benefited.length > 0) {
      const self = benefited.find((b: any) => b.type === 'self');
      if (self) setBenefitedId(String(self.id));
    }
  }, [benefited]);

  // Picker visibility
  const [showCatPicker, setShowCatPicker] = useState(false);
  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const [showDestPicker, setShowDestPicker] = useState(false);
  const [showBenPicker, setShowBenPicker] = useState(false);

  // Remote data
  /*   const { subcategories } = useSubcategories(); */
  /*  const [benefited, setBenefited] = useState<any[]>([]); */

  /*   useEffect(() => {
      supabase.from('benefited').select('*').order('name').then(({ data }) => {
        const list = data || [];
        setBenefited(list);
        const self = list.find((b: any) => b.type === 'yo');
        if (!initialValues && self) setBenefitedId(String(self.id));
      });
    }, [initialValues?.id]); */

  const debitAccounts = accounts.filter(isDebitAccount);

  useEffect(() => {
    if (debitAccounts.length > 0 && !originId) setOriginId(String(debitAccounts[0].id));
  }, [accounts]);

  useEffect(() => {
    if (selectedType?.code !== 'TEC') setDestId('');
  }, [modeId]);

  // Labels for triggers
  const selectedCat = categories.find(c => String(c.id) === String(categoryId));
  const selectedSub = subcategories.find(s => String(s.id) === subcategoryId);
  const catLabel = selectedSub
    ? `${selectedCat?.icon ?? ''} ${selectedCat?.name} › ${selectedSub.icon ?? ''} ${selectedSub.name}`.trim()
    : selectedCat
      ? `${selectedCat.icon ?? ''} ${selectedCat.name}`.trim()
      : '';

  const originAccount = debitAccounts.find(a => String(a.id) === String(originId));
  const destAccount = debitAccounts.find(a => String(a.id) === String(destId));
  const originLabel = originAccount
    ? `${originAccount.name}${originAccount.institution?.name ? ` · ${originAccount.institution.name}` : ''}`
    : '';
  const destLabel = destAccount
    ? `${destAccount.name}${destAccount.institution?.name ? ` · ${destAccount.institution.name}` : ''}`
    : '';

  const selectedBen = benefited.find(b => String(b.id) === benefitedId);

  const validate = () => {
    const e: any = {};
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) e.amount = 'Ingresa un monto válido';
    if (!originId) e.originId = 'Selecciona una cuenta';
    if (selectedType?.code === 'TEC' && !destId) e.destId = 'Selecciona la cuenta destino';
    if (selectedType?.code === 'TEC' && destId === originId) e.destId = 'Las cuentas deben ser distintas';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);

    const amountVal = parseFloat(amount);
    const payload: any = {
      type_id: modeId,                        // ahora es el id ✅
      type: selectedType?.code ?? 'GCD',
      amount: amountVal,
      title: title.trim() || null,
      category_id: categoryId || null,
      subcategory_id: subcategoryId || null,
      benefited_id: benefitedId,
      currency_id: 'd78be6db-39d2-4ca5-9ce6-3b793313f083', //currency || null,  // 👈 TODO: fix this hardcoded value
      execution_date: execution_date ? new Date(execution_date).toISOString() : new Date().toISOString(),
      comments: notes.trim() || null,
      notes: notes.trim() || null,
      account_id: originId,
      scheduled_id: initialValues?.scheduled_id ?? null,
      scheduled: initialValues?.scheduled ?? false,
    };

    if (selectedType?.code === 'GCD') {
      payload.origin_account_id = originId;
      payload.destination_account_id = null;
      payload.expense = amountVal;
      payload.income = null;
    } else if (selectedType?.code === 'IDD') {
      payload.origin_account_id = null;
      payload.destination_account_id = originId;
      payload.income = amountVal;
      payload.expense = null;
    } else {
      payload.origin_account_id = originId;
      payload.destination_account_id = destId;
      payload.expense = amountVal;
      payload.income = null;
    }

    const { error } = await onSubmit(payload);
    console.log('submit result', { payload, error });
    setLoading(false);
    if (error) Alert.alert('Error', error.message || String(error));
    else onClose();
  };

  const selectedType = transactionTypes.find(t => t.id === modeId);
  const mode = TX_META[selectedType?.code ?? 'GCD'] ?? TX_META.GCD;
  const originPickerTitle = selectedType?.code === 'IDD' ? 'Cuenta destino' : 'Cuenta origen';


  return (
    <View>
      {/* ── Mode selector ─────────────────────────────────── */}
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

      {/* ── Amount ────────────────────────────────────────── */}
      <AmountInput
        label="Monto"
        value={amount}
        onChangeText={setAmount}
        placeholder="0"
        error={errors.amount}
        inputStyle={{ fontSize: 24, fontWeight: '700' as const, color: mode.color }}
        icon={<Text style={[styles.amountCurrency, { color: mode.color }]}>$</Text>}
      />

      {/* ── Currency ──────────────────────────────────────── */}
      <Select
        label="Moneda"
        value={currency}
        options={currencyOptions}
        onChange={setCurrency}
        placeholder="Seleccionar moneda"
      />

      {/* ── title ───────────────────────────────────── */}
      <Input
        label="Título"
        value={title}
        onChangeText={setTitle}
        placeholder="¿En qué gastaste? / ¿De dónde viene?"
        autoCapitalize="sentences"
      />

      {/* ── Origin account ────────────────────────────────── */}
      {debitAccounts.length === 0 ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>No tienes cuentas de débito/ahorro/efectivo. Crea una primero.</Text>
        </View>
      ) : (
        <>
          <FieldTrigger
            label={originPickerTitle}
            value={originLabel}
            placeholder="Seleccionar cuenta"
            onPress={() => setShowOriginPicker(true)}
          />
          {errors.originId && <Text style={styles.error}>{errors.originId}</Text>}
        </>
      )}

      {/* ── Destination account (transfer only) ───────────── */}
      {selectedType?.code === 'TEC' && (
        <>
          <FieldTrigger
            label="Cuenta destino"
            value={destLabel}
            placeholder="Seleccionar cuenta destino"
            onPress={() => setShowDestPicker(true)}
          />
          {errors.destId && <Text style={styles.error}>{errors.destId}</Text>}
        </>
      )}

      {/* ── Category ──────────────────────────────────────── */}
      {selectedType?.code !== 'TEC' && (
        <FieldTrigger
          label="Categoría"
          value={catLabel}
          placeholder="Sin categoría"
          onPress={() => setShowCatPicker(true)}
        />
      )}

      {/* ── Benefited ─────────────────────────────────────── */}
      <FieldTrigger
        label="Beneficiado (opcional)"
        value={selectedBen ? `👤 ${selectedBen.name}` : ''}
        placeholder="Sin beneficiado"
        onPress={() => setShowBenPicker(true)}
      />

      {/* ── Date ──────────────────────────────────────────── */}
      <DateField
        label="Fecha"
        value={execution_date}
        onChange={setExecutionDate}
      />

      {/* ── Notes ─────────────────────────────────────────── */}
      <Input
        label="Notas (opcional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Notas adicionales..."
        multiline
        numberOfLines={2}
        autoCapitalize="sentences"
      />

      <Button
        title={submitTitle ?? "Registrar transacción"}
        onPress={handleSubmit}
        loading={loading}
        disabled={debitAccounts.length === 0}
        style={{ marginTop: spacing.sm }}
      />

      {/* ── Pickers ───────────────────────────────────────── */}
      <CategoryPicker
        visible={showCatPicker}
        onClose={() => setShowCatPicker(false)}
        categories={categories}
        subcategories={subcategories}
        selectedCategoryId={categoryId}
        selectedSubcategoryId={subcategoryId}
        onSelect={(cId, sId) => { setCategoryId(cId); setSubcategoryId(sId); }}
      />
      <AccountPicker
        visible={showOriginPicker}
        title={originPickerTitle}
        onClose={() => setShowOriginPicker(false)}
        accounts={debitAccounts}
        selectedId={originId}
        onSelect={setOriginId}
      />
      <AccountPicker
        visible={showDestPicker}
        title="Cuenta destino"
        onClose={() => setShowDestPicker(false)}
        accounts={debitAccounts}
        selectedId={destId}
        excludeId={originId}
        onSelect={setDestId}
      />
      <BenefitedPicker
        visible={showBenPicker}
        onClose={() => setShowBenPicker(false)}
        benefited={benefited}
        selectedId={benefitedId}
        onSelect={setBenefitedId}
      />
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
  warnBox: {
    backgroundColor: `${colors.warning}15`, borderWidth: 1, borderColor: `${colors.warning}40`,
    borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md,
  },
  warnText: { ...typography.body, color: colors.warning },
  error: { ...typography.caption, color: colors.error, marginTop: -spacing.sm, marginBottom: spacing.sm },
});

const field = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
  trigger: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: spacing.md, height: 48,
  },
  value: { ...typography.body, color: colors.textPrimary, flex: 1 },
  placeholder: { color: colors.textMuted },
});

const modal = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.bgCard, borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl, borderWidth: 1, borderBottomWidth: 0,
    borderColor: colors.border, maxHeight: '85%',
  },
  handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { ...typography.h4, color: colors.textPrimary },
  closeBtn: { padding: spacing.xs },
});

const catPicker = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    margin: spacing.md, paddingHorizontal: spacing.md, height: 40,
    backgroundColor: colors.bgInput, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.border,
  },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 14 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  subRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.xl + spacing.md, paddingVertical: spacing.sm,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    backgroundColor: `${colors.bgInput}88`,
  },
  rowSelected: { backgroundColor: `${colors.primary}12` },
  rowEmoji: { fontSize: 18, width: 26, textAlign: 'center' },
  rowLabel: { ...typography.body, color: colors.textPrimary, flex: 1 },
  subLabel: { ...typography.body, color: colors.textSecondary, flex: 1, fontSize: 14 },
  rowLabelSelected: { color: colors.primary, fontWeight: '600' },
});

const accPicker = StyleSheet.create({
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.xs },
  sub: { ...typography.caption, color: colors.textMuted, marginTop: 1 },
});
