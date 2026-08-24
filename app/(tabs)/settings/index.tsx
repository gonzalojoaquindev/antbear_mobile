import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  User, Coins, Tag, Users, Building2,
  ChevronRight, LogOut, Wallet, PiggyBank, Landmark, Inbox,
} from 'lucide-react-native';
import { useAuth } from '../../../src/context/AuthContext';
import { useLocalImportedMovements } from '../../../src/hooks/local/useLocalImportedMovements';
import { colors, spacing, typography, radius } from '../../../src/constants/theme';

const MENU_ITEMS = [
  {
    section: 'Cuenta',
    items: [
      { icon: User, label: 'Información personal', route: '/(tabs)/settings/profile', color: colors.primary },
      { icon: Wallet, label: 'Mis cuentas', route: '/(tabs)/settings/accounts', color: colors.info },
      { icon: Landmark, label: 'Bancos', route: '/(tabs)/settings/bank-connections', color: colors.info },
    ],
  },
  {
    section: 'Finanzas',
    items: [
      { icon: Coins, label: 'Monedas', route: '/(tabs)/settings/currencies', color: colors.warning },
      { icon: Tag, label: 'Categorías y subcategorías', route: '/(tabs)/settings/categories', color: colors.success },
      { icon: PiggyBank, label: 'Presupuestos', route: '/(tabs)/settings/budgets', color: colors.success },
      { icon: Inbox, label: 'Movimientos por revisar', route: '/(tabs)/settings/imported-movements', color: colors.warning },
    ],
  },
  {
    section: 'Personas y entidades',
    items: [
      { icon: Users, label: 'Beneficiados', route: '/(tabs)/settings/benefited', color: '#EC4899' },
      { icon: Building2, label: 'Instituciones', route: '/(tabs)/settings/institutions', color: '#06B6D4' },
    ],
  },
];

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const { movements: pendingMovements } = useLocalImportedMovements();
  const fullName = (user?.user_metadata?.full_name as string) || 'Usuario';
  const email = user?.email || '';
  const initials = fullName.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase();

  const handleSignOut = () => {
    Alert.alert('Cerrar sesión', '¿Deseas cerrar sesión?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Ajustes</Text>
        </View>

        {/* Profile card */}
        <TouchableOpacity style={styles.profileCard} onPress={() => router.push('/(tabs)/settings/profile')} activeOpacity={0.85}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{fullName}</Text>
            <Text style={styles.profileEmail}>{email}</Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Menu sections */}
        {MENU_ITEMS.map(section => (
          <View key={section.section} style={styles.section}>
            <Text style={styles.sectionLabel}>{section.section}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, idx) => {
                const Icon = item.icon;
                const isLast = idx === section.items.length - 1;
                const isImportedMovements = item.route === '/(tabs)/settings/imported-movements';
                const pendingCount = isImportedMovements ? pendingMovements.length : 0;
                return (
                  <TouchableOpacity
                    key={item.label}
                    style={[styles.menuItem, !isLast && styles.menuItemBorder]}
                    onPress={() => router.push(item.route as any)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.menuIconBg, { backgroundColor: `${item.color}18` }]}>
                      <Icon size={18} color={item.color} />
                    </View>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    {pendingCount > 0 && (
                      <View style={styles.menuBadge}>
                        <Text style={styles.menuBadgeText}>{pendingCount}</Text>
                      </View>
                    )}
                    <ChevronRight size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ))}

        {/* Sign out */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.85}>
            <LogOut size={18} color={colors.error} />
            <Text style={styles.signOutText}>Cerrar sesión</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>FinanceApp v1.0.0</Text>
        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { ...typography.h2, color: colors.textPrimary },
  profileCard: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: spacing.lg,
    backgroundColor: colors.bgCard, borderRadius: radius.xl, borderWidth: 1,
    borderColor: colors.border, padding: spacing.md, marginBottom: spacing.lg,
  },
  avatarCircle: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  avatarText: { fontSize: 20, fontWeight: '700', color: '#fff' },
  profileInfo: { flex: 1 },
  profileName: { ...typography.h4, color: colors.textPrimary, marginBottom: 2 },
  profileEmail: { ...typography.caption, color: colors.textMuted },
  section: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sectionLabel: { ...typography.label, color: colors.textMuted, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionCard: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuIconBg: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  menuLabel: { ...typography.body, color: colors.textPrimary, flex: 1 },
  menuBadge: {
    minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.warning,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5, marginRight: spacing.xs,
  },
  menuBadgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    backgroundColor: `${colors.error}12`, borderRadius: radius.lg, borderWidth: 1,
    borderColor: `${colors.error}30`, padding: spacing.md,
  },
  signOutText: { ...typography.body, color: colors.error, fontWeight: '600' },
  version: { ...typography.caption, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm },
});
