import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '../../src/constants/theme';

interface BadgeProps { label: string; color?: string; bg?: string; style?: ViewStyle; }

export function Badge({ label, color, bg, style }: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: bg || `${color}22` }, style]}>
      <Text style={[styles.text, { color: color || colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full, alignSelf: 'flex-start' },
  text: { ...typography.label, fontSize: 11 },
});
