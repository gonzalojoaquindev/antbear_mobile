import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Plus, Check, Trash2, Star } from 'lucide-react-native';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { Input } from '../../../components/ui/Input';
import { EmptyState } from '../../../components/ui/EmptyState';
import { colors, spacing, typography, radius } from '../../../src/constants/theme';

const DEFAULT_CURRENCIES = [
  { code: 'USD', name: 'Dólar estadounidense', symbol: '$', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'CLP', name: 'Peso chileno', symbol: '$', flag: '🇨🇱' },
  { code: 'COP', name: 'Peso colombiano', symbol: '$', flag: '🇨🇴' },
  { code: 'MXN', name: 'Peso mexicano', symbol: '$', flag: '🇲🇽' },
  { code: 'ARS', name: 'Peso argentino', symbol: '$', flag: '🇦🇷' },
  { code: 'PEN', name: 'Sol peruano', symbol: 'S/', flag: '🇵🇪' },
  { code: 'BRL', name: 'Real brasileño', symbol: 'R$', flag: '🇧🇷' },
  { code: 'GBP', name: 'Libra esterlina', symbol: '£', flag: '🇬🇧' },
  { code: 'JPY', name: 'Yen japonés', symbol: '¥', flag: '🇯🇵' },
];

export default function CurrenciesScreen() {
  const [enabled, setEnabled] = useState<string[]>(['USD', 'CLP']);
  const [primary, setPrimary] = useState('USD');
  const [showAdd, setShowAdd] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [custom, setCustom] = useState<any[]>([]);

  const allCurrencies = [...DEFAULT_CURRENCIES, ...custom];

  const toggleCurrency = (code: string) => {
    if (code === primary) { Alert.alert('No permitido', 'No puedes desactivar la moneda principal.'); return; }
    setEnabled(prev => prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]);
  };

  const handleSetPrimary = (code: string) => {
    if (!enabled.includes(code)) setEnabled(prev => [...prev, code]);
    setPrimary(code);
  };

  const handleAddCustom = () => {
    if (!newCode.trim() || !newName.trim() || !newSymbol.trim()) { Alert.alert('Error', 'Completa todos los campos'); return; }
    const code = newCode.toUpperCase().trim();
    if (allCurrencies.find(c => c.code === code)) { Alert.alert('Error', 'Esta moneda ya existe'); return; }
    setCustom(prev => [...prev, { code, name: newName.trim(), symbol: newSymbol.trim(), flag: '🏳' }]);
    setEnabled(prev => [...prev, code]);
    setNewCode(''); setNewName(''); setNewSymbol('');
    setShowAdd(false);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Monedas</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAdd(true)}>
          <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>Moneda principal: <Text style={styles.infoHighlight}>{primary}</Text></Text>
          <Text style={styles.infoSub}>Activa las monedas que usas. Toca la estrella para establecer la principal.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Monedas disponibles</Text>
          <Card padding={false}>
            {allCurrencies.map((currency, idx) => {
              const isEnabled = enabled.includes(currency.code);
              const isPrimary = primary === currency.code;
              const isLast = idx === allCurrencies.length - 1;
              return (
                <View key={currency.code} style={[styles.currencyRow, !isLast && styles.currencyRowBorder]}>
                  <TouchableOpacity style={styles.starBtn} onPress={() => handleSetPrimary(currency.code)}>
                    <Star size={16} color={isPrimary ? colors.warning : colors.textMuted} fill={isPrimary ? colors.warning : 'none'} />
                  </TouchableOpacity>
                  <View style={styles.flagBox}>
                    <Text style={styles.flag}>{currency.flag}</Text>
                  </View>
                  <View style={styles.currencyInfo}>
                    <View style={styles.currencyNameRow}>
                      <Text style={styles.currencyCode}>{currency.code}</Text>
                      <Text style={styles.currencySymbol}>{currency.symbol}</Text>
                    </View>
                    <Text style={styles.currencyName}>{currency.name}</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.toggleBtn, isEnabled && styles.toggleBtnActive]}
                    onPress={() => toggleCurrency(currency.code)}
                  >
                    {isEnabled && <Check size={14} color="#fff" />}
                  </TouchableOpacity>
                </View>
              );
            })}
          </Card>
        </View>
        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <BottomSheet visible={showAdd} onClose={() => setShowAdd(false)} title="Agregar moneda personalizada" snapPoint={0.55}>
        <Input label="Código (ej: VES)" value={newCode} onChangeText={setNewCode} placeholder="USD" autoCapitalize="characters" />
        <Input label="Nombre" value={newName} onChangeText={setNewName} placeholder="Bolívar venezolano" autoCapitalize="words" />
        <Input label="Símbolo" value={newSymbol} onChangeText={setNewSymbol} placeholder="Bs." />
        <Button title="Agregar moneda" onPress={handleAddCustom} />
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  backBtn: { padding: spacing.xs },
  title: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  infoBox: { marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: `${colors.primary}12`, borderRadius: radius.lg, borderWidth: 1, borderColor: `${colors.primary}25`, padding: spacing.md },
  infoText: { ...typography.body, color: colors.textPrimary, marginBottom: 4 },
  infoHighlight: { color: colors.primary, fontWeight: '700' },
  infoSub: { ...typography.caption, color: colors.textMuted },
  section: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionLabel: { ...typography.label, color: colors.textMuted, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.8 },
  currencyRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  currencyRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  starBtn: { padding: spacing.xs, marginRight: spacing.xs },
  flagBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.bgInput, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  flag: { fontSize: 20 },
  currencyInfo: { flex: 1 },
  currencyNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 2 },
  currencyCode: { ...typography.body, color: colors.textPrimary, fontWeight: '700' },
  currencySymbol: { ...typography.caption, color: colors.textMuted },
  currencyName: { ...typography.caption, color: colors.textMuted },
  toggleBtn: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  toggleBtnActive: { backgroundColor: colors.success, borderColor: colors.success },
});
