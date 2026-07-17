import React from 'react';
import { Tabs } from 'expo-router';
import { LayoutDashboard, ArrowLeftRight, CalendarClock, ChartBar as BarChart2, Settings } from 'lucide-react-native';
import { colors } from '../../src/constants/theme';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// dentro de tu pantalla de debug/settings


export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarStyle: [styles.tabBar, { height: 62 + insets.bottom, paddingBottom: Math.max(insets.bottom, 8) }], tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.textMuted, tabBarLabelStyle: styles.label }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} /> }} />
      <Tabs.Screen name="transactions" options={{ title: 'Movimientos', tabBarIcon: ({ color, size }) => <ArrowLeftRight size={size} color={color} /> }} />
      <Tabs.Screen name="planning" options={{ title: 'Planificar', tabBarIcon: ({ color, size }) => <CalendarClock size={size} color={color} /> }} />
      <Tabs.Screen name="comparison" options={{ title: 'Análisis', tabBarIcon: ({ color, size }) => <BarChart2 size={size} color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Ajustes', tabBarIcon: ({ color, size }) => <Settings size={size} color={color} /> }} />

    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: { backgroundColor: colors.bgCard, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 6 },
  label: { fontSize: 10, fontWeight: '600' },
});
