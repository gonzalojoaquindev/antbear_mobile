import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, User, Mail, Phone, Calendar, Save, Camera } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { supabase } from '../../../lib/supabase';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { colors, spacing, typography, radius } from '../../../src/constants/theme';

export default function ProfileScreen() {
  const { user } = useAuth();
  const meta = user?.user_metadata || {};
  const initials = ((meta.full_name as string) || 'U').split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();

  const [fullName, setFullName] = useState((meta.full_name as string) || '');
  const [phone, setPhone] = useState((meta.phone as string) || '');
  const [birthday, setBirthday] = useState((meta.birthday as string) || '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const handleSaveProfile = async () => {
    if (!fullName.trim()) { Alert.alert('Error', 'El nombre es requerido'); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ data: { full_name: fullName.trim(), phone: phone.trim(), birthday: birthday.trim() } });
    setLoading(false);
    if (error) Alert.alert('Error', error.message);
    else { setSuccess(true); setTimeout(() => setSuccess(false), 2000); }
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword.length < 6) { Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres'); return; }
    if (newPassword !== confirmPassword) { Alert.alert('Error', 'Las contraseñas no coinciden'); return; }
    setPwdLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwdLoading(false);
    if (error) Alert.alert('Error', error.message);
    else { Alert.alert('Listo', 'Contraseña actualizada'); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Información personal</Text>
        </View>
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {/* Avatar */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <TouchableOpacity style={styles.avatarEditBtn}>
                <Camera size={14} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.avatarEmail}>{user?.email}</Text>
          </View>

          {/* Datos personales */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Datos personales</Text>
            {success && (
              <View style={styles.successBox}>
                <Text style={styles.successText}>Guardado correctamente</Text>
              </View>
            )}
            <Input label="Nombre completo" value={fullName} onChangeText={setFullName} placeholder="Tu nombre" autoCapitalize="words" icon={<User size={18} color={colors.textMuted} />} />
            <Input label="Correo electrónico" value={user?.email || ''} onChangeText={() => { }} editable={false} icon={<Mail size={18} color={colors.textMuted} />} />
            <Input label="Teléfono" value={phone} onChangeText={setPhone} placeholder="+56 9 1234 5678" keyboardType="phone-pad" icon={<Phone size={18} color={colors.textMuted} />} />
            <Input label="Fecha de nacimiento" value={birthday} onChangeText={setBirthday} placeholder="YYYY-MM-DD" icon={<Calendar size={18} color={colors.textMuted} />} />
            <Button title="Guardar cambios" onPress={handleSaveProfile} loading={loading} icon={<Save size={16} color="#fff" />} />
          </View>

          {/* Cambiar contraseña */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cambiar contraseña</Text>
            <Input label="Nueva contraseña" value={newPassword} onChangeText={setNewPassword} placeholder="Mín. 6 caracteres" secureTextEntry />
            <Input label="Confirmar contraseña" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Repite la nueva contraseña" secureTextEntry />
            <Button title="Actualizar contraseña" onPress={handleChangePassword} loading={pwdLoading} variant="secondary" />
          </View>
          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  backBtn: { padding: spacing.xs },
  title: { ...typography.h3, color: colors.textPrimary },
  avatarSection: { alignItems: 'center', paddingVertical: spacing.xl },
  avatarWrap: { position: 'relative', marginBottom: spacing.sm },
  avatarCircle: { width: 90, height: 90, borderRadius: 45, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  avatarEditBtn: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.bgElevated, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  avatarEmail: { ...typography.body, color: colors.textMuted },
  section: { paddingHorizontal: spacing.lg, marginBottom: spacing.lg },
  sectionTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.md },
  successBox: { backgroundColor: `${colors.success}15`, borderWidth: 1, borderColor: `${colors.success}40`, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.md },
  successText: { ...typography.body, color: colors.success },
});
