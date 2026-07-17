import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import { router } from 'expo-router';
import { Mail, Lock, User, ChevronDown, Check, X } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { useCountriesRepository } from '@/src/hooks/local/useLocalCountries';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const { countries, loading: countriesLoading } = useCountriesRepository();
  const selectedCountry = countries.find(c => c.id === country);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Completa todos los campos');
      console.log('Error: Campos incompletos');
      return;
    }
    if (!country) { setError('Selecciona tu país'); return; }
    if (password !== confirmPassword) { setError('Las contraseñas no coinciden'); return; }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    setLoading(true); setError('');
    const { error: err } = await signUp(email.trim(), password, fullName.trim(), country);
    setLoading(false);
    if (err) setError(err.message);
    else { setSuccess(true); setTimeout(() => router.replace('/(tabs)'), 1000); }
  };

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

  function CountryPicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    return (
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={pickerStyles.overlay} />
        </TouchableWithoutFeedback>
        <View style={pickerStyles.sheet}>
          <View style={pickerStyles.handle} />
          <View style={pickerStyles.header}>
            <Text style={pickerStyles.title}>Selecciona un país</Text>
            <TouchableOpacity onPress={onClose} style={pickerStyles.closeBtn}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ maxHeight: 440 }} keyboardShouldPersistTaps="handled">
            {countriesLoading ? (
              <View style={pickerStyles.empty}><Text style={pickerStyles.emptyText}>Cargando países...</Text></View>
            ) : countries.length === 0 ? (
              <View style={pickerStyles.empty}><Text style={pickerStyles.emptyText}>No hay países disponibles.</Text></View>
            ) : (
              countries.map(countryItem => {
                const selected = country === countryItem.id;
                return (
                  <TouchableOpacity
                    key={countryItem.id}
                    style={[pickerStyles.row, selected && pickerStyles.rowSelected]}
                    onPress={() => {
                      setCountry(countryItem.id);
                      onClose();
                    }}
                  >
                    <Text style={[pickerStyles.rowLabel, selected && pickerStyles.rowLabelSelected]}>{countryItem.name || countryItem.code}</Text>
                    {selected && <Check size={14} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })
            )}
            <View style={{ height: 32 }} />
          </ScrollView>
        </View>
      </Modal>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.heroWrap}>
          <View style={styles.logoCircle}><Text style={styles.logoText}>$</Text></View>
          <Text style={styles.appName}>FinanceApp</Text>
        </View>
        <View style={styles.form}>
          <Text style={styles.title}>Crear cuenta</Text>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          {success ? <View style={styles.successBox}><Text style={styles.successText}>Cuenta creada. Redirigiendo...</Text></View> : null}
          <Input label="Nombre completo" value={fullName} onChangeText={setFullName} placeholder="Tu nombre" autoCapitalize="words" icon={<User size={18} color={colors.textMuted} />} />
          <Input label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="tu@correo.com" keyboardType="email-address" icon={<Mail size={18} color={colors.textMuted} />} />
          <Input label="Contraseña" value={password} onChangeText={setPassword} placeholder="Mín. 6 caracteres" secureTextEntry icon={<Lock size={18} color={colors.textMuted} />} />
          <Input label="Confirmar contraseña" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Repite tu contraseña" secureTextEntry icon={<Lock size={18} color={colors.textMuted} />} />
          <FieldTrigger
            label="País"
            value={selectedCountry?.name ?? ''}
            placeholder={countriesLoading ? 'Cargando países...' : 'Selecciona tu país'}
            onPress={() => setShowCountryPicker(true)}
          />
          <Button title="Crear cuenta" onPress={handleRegister} loading={loading} style={styles.btn} size="lg" />
          <TouchableOpacity onPress={() => router.back()} style={styles.link}>
            <Text style={styles.linkText}>¿Ya tienes cuenta? <Text style={styles.linkAccent}>Inicia sesión</Text></Text>
          </TouchableOpacity>
        </View>
        <CountryPicker visible={showCountryPicker} onClose={() => setShowCountryPicker(false)} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center' },
  heroWrap: { alignItems: 'center', marginBottom: spacing.xl },
  logoCircle: { width: 70, height: 70, borderRadius: 35, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  logoText: { fontSize: 30, fontWeight: '700', color: '#fff' },
  appName: { ...typography.h2, color: colors.textPrimary },
  form: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  title: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.lg },
  errorBox: { backgroundColor: `${colors.error}15`, borderWidth: 1, borderColor: `${colors.error}40`, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.md },
  errorText: { ...typography.body, color: colors.error },
  successBox: { backgroundColor: `${colors.success}15`, borderWidth: 1, borderColor: `${colors.success}40`, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.md },
  successText: { ...typography.body, color: colors.success },
  btn: { marginTop: spacing.sm },
  link: { alignItems: 'center', marginTop: spacing.md },
  linkText: { ...typography.body, color: colors.textMuted },
  linkAccent: { color: colors.primary, fontWeight: '600' },
});

const field = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
  trigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, height: 48 },
  value: { ...typography.body, color: colors.textPrimary, flex: 1 },
  placeholder: { color: colors.textMuted },
});

const pickerStyles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: colors.bgCard, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderWidth: 1, borderColor: colors.border, maxHeight: '85%' },
  handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginTop: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { ...typography.h4, color: colors.textPrimary },
  closeBtn: { padding: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowSelected: { backgroundColor: `${colors.primary}12` },
  rowLabel: { ...typography.body, color: colors.textPrimary, flex: 1 },
  rowLabelSelected: { color: colors.primary, fontWeight: '600' },
  empty: { minHeight: 120, alignItems: 'center', justifyContent: 'center' },
  emptyText: { ...typography.body, color: colors.textSecondary },
});
