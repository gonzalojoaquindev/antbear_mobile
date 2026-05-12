import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Mail, Lock, User } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { colors, spacing, typography, radius } from '../../constants/theme';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Completa todos los campos');
      console.log('Error: Campos incompletos');
      return;
    }
    if (password !== confirmPassword) { setError('Las contraseñas no coinciden'); return; }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    setLoading(true); setError('');
    const { error: err } = await signUp(email.trim(), password, fullName.trim());
    setLoading(false);
    if (err) setError(err.message);
    else { setSuccess(true); setTimeout(() => router.replace('/(tabs)'), 1000); }
  };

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
          <Button title="Crear cuenta" onPress={handleRegister} loading={loading} style={styles.btn} size="lg" />
          <TouchableOpacity onPress={() => router.back()} style={styles.link}>
            <Text style={styles.linkText}>¿Ya tienes cuenta? <Text style={styles.linkAccent}>Inicia sesión</Text></Text>
          </TouchableOpacity>
        </View>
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
