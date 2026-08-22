import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, User, Mail, Phone, Save, Camera, CalendarRange } from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { API_URL } from '../../../src/config/apiConfig';
import { Input } from '../../../components/ui/Input';
import { DateField } from '../../../components/ui/DateField';
import { Button } from '../../../components/ui/Button';
import { colors, spacing, typography, radius } from '../../../src/constants/theme';
import { useAccountingPeriodSettings } from '../../../src/hooks/local/useAccountingPeriodSettings';
import { getAccountingPeriod } from '../../../src/utils/accountingPeriod';

export default function ProfileScreen() {
  const { user, session, updateUser } = useAuth();
  const initials = ((user?.name as string) || 'U').split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();

  const [fullName, setFullName] = useState((user?.name as string) || '');
  const [phone, setPhone] = useState((user?.phone as string) || '');
  const [birthday, setBirthday] = useState((user?.birthday as string) || '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const { startDay, setStartDay } = useAccountingPeriodSettings();
  const periodPreview = getAccountingPeriod(new Date(), startDay, 0);
  const periodEndDay = periodPreview.end.getDate();

  const handleSaveProfile = async () => {
    if (!fullName.trim()) { Alert.alert('Error', 'El nombre es requerido'); return; }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session}`,
        },
        body: JSON.stringify({ name: fullName.trim(), phone: phone.trim(), birthday: birthday.trim() || null }),
      });
      const data = await response.json();
      if (!response.ok) {
        Alert.alert('Error', data.message || 'No se pudo guardar el perfil');
        return;
      }
      await updateUser(data.user);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) { Alert.alert('Error', 'Ingresa tu contraseña actual'); return; }
    if (!newPassword || newPassword.length < 6) { Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres'); return; }
    if (newPassword !== confirmPassword) { Alert.alert('Error', 'Las contraseñas no coinciden'); return; }
    setPwdLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        Alert.alert('Error', data.message || 'No se pudo cambiar la contraseña');
        return;
      }
      Alert.alert('Listo', 'Contraseña actualizada');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Error de conexión');
    } finally {
      setPwdLoading(false);
    }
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
            <DateField label="Fecha de nacimiento" value={birthday} onChange={setBirthday} maxDate={new Date().toISOString().split('T')[0]} />
            <Button title="Guardar cambios" onPress={handleSaveProfile} loading={loading} icon={<Save size={16} color="#fff" />} />
          </View>

          {/* Mes contable */}
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <CalendarRange size={18} color={colors.textPrimary} />
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Mes contable</Text>
            </View>
            <Text style={styles.helperText}>
              Elige el día en que empieza tu mes contable, útil si recibes tu sueldo antes de fin de mes
              (por ejemplo el día 25).
            </Text>

            <View style={styles.dayGrid}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map(day => {
                const active = day === startDay;
                return (
                  <TouchableOpacity
                    key={day}
                    style={[styles.dayChip, active && styles.dayChipActive]}
                    onPress={() => setStartDay(day)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.periodPreview}>
              <Text style={styles.periodPreviewLabel}>Tu mes contable actual</Text>
              <Text style={styles.periodPreviewValue}>
                {startDay === 1
                  ? periodPreview.label
                  : `Del ${startDay} al ${periodEndDay} de cada mes`}
              </Text>
            </View>
          </View>

          {/* Cambiar contraseña */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cambiar contraseña</Text>
            <Input label="Contraseña actual" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Tu contraseña actual" secureTextEntry />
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
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.sm },
  helperText: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.md, lineHeight: 16 },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  dayChip: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgInput, borderWidth: 1, borderColor: colors.border },
  dayChipActive: { backgroundColor: `${colors.primary}20`, borderColor: colors.primary },
  dayChipText: { ...typography.body, fontSize: 13, color: colors.textSecondary },
  dayChipTextActive: { color: colors.primary, fontWeight: '700' },
  periodPreview: { backgroundColor: `${colors.primary}12`, borderWidth: 1, borderColor: `${colors.primary}30`, borderRadius: radius.md, padding: spacing.sm, },
  periodPreviewLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 2 },
  periodPreviewValue: { ...typography.body, color: colors.textPrimary, fontWeight: '600', textTransform: 'capitalize' },
});
