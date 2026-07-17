import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, spacing } from '../../src/constants/theme';

interface CardProps { children: React.ReactNode; style?: ViewStyle; elevated?: boolean; padding?: boolean; }

export function Card({ children, style, elevated = false, padding = true }: CardProps) {
  return (
    <View style={[styles.card, elevated && styles.elevated, padding && styles.padding, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  elevated: { backgroundColor: colors.bgElevated, borderColor: colors.borderLight },
  padding: { padding: spacing.md },
});
