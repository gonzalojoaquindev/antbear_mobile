import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Mail, Lock } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { colors, spacing, typography, radius } from '../../src/constants/theme';
import { initialSync } from '@/src/services/bootstrap/initialSync';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Completa todos los campos');
      return;
    }

    setLoading(true);
    setError('');

    try {

      const { data, error } = await signIn(
        email.trim(),
        password
      );

      if (error) {
        setLoading(false);
        setError(error.message);
        return;
      }
      await initialSync(data.token);

      console.log('✅ Initial sync completo');

      router.replace('/(tabs)');

    } catch (err) {

      console.error(err);
      setError('Ocurrió un error inesperado');

    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.heroWrap}>
          <View style={styles.logoCircle}><Text style={styles.logoText}>$</Text></View>
          <Text style={styles.appName}>Antbear</Text>
          <Text style={styles.tagline}>Controla tu dinero, planifica tu futuro</Text>
        </View>
        <View style={styles.form}>
          <Text style={styles.title}>Iniciar sesión</Text>
          {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          <Input label="Correo electrónico" value={email} onChangeText={setEmail} placeholder="tu@correo.com" keyboardType="email-address" icon={<Mail size={18} color={colors.textMuted} />} />
          <Input label="Contraseña" value={password} onChangeText={setPassword} placeholder="Tu contraseña" secureTextEntry icon={<Lock size={18} color={colors.textMuted} />} />
          <Button title="Ingresar" onPress={handleLogin} loading={loading} style={styles.btn} size="lg" />
          <TouchableOpacity onPress={() => router.push('/(auth)/register')} style={styles.link}>
            <Text style={styles.linkText}>¿No tienes cuenta? <Text style={styles.linkAccent}>Regístrate</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center' },
  heroWrap: { alignItems: 'center', marginBottom: spacing.xxl },
  logoCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  logoText: { fontSize: 36, fontWeight: '700', color: '#fff' },
  appName: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.xs },
  tagline: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
  form: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  title: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.lg },
  errorBox: { backgroundColor: `${colors.error}15`, borderWidth: 1, borderColor: `${colors.error}40`, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.md },
  errorText: { ...typography.body, color: colors.error },
  btn: { marginTop: spacing.sm },
  link: { alignItems: 'center', marginTop: spacing.md },
  linkText: { ...typography.body, color: colors.textMuted },
  linkAccent: { color: colors.primary, fontWeight: '600' },
});
