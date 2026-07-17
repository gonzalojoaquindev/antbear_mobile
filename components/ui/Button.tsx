import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View, ViewStyle, TextStyle } from 'react-native';
import { colors, radius, spacing } from '../../src/constants/theme';

interface ButtonProps {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg'; loading?: boolean; disabled?: boolean; icon?: React.ReactNode; style?: ViewStyle; textStyle?: TextStyle;
}

export function Button({ title, onPress, variant = 'primary', size = 'md', loading = false, disabled = false, icon, style, textStyle }: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity onPress={onPress} disabled={isDisabled} activeOpacity={0.75}
      style={[styles.base, styles[variant], (styles as any)[`size_${size}`], isDisabled && styles.disabled, style]}>
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? colors.primary : '#FFF'} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && <View style={styles.iconWrap}>{icon}</View>}
          <Text style={[styles.text, (styles as any)[`text_${variant}`], (styles as any)[`textSize_${size}`], textStyle]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: { marginRight: spacing.xs },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: colors.error },
  success: { backgroundColor: colors.success },
  size_sm: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, height: 36 },
  size_md: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, height: 48 },
  size_lg: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, height: 56 },
  disabled: { opacity: 0.5 },
  text: { fontWeight: '600', textAlign: 'center' },
  text_primary: { color: '#FFFFFF' },
  text_secondary: { color: colors.textPrimary },
  text_outline: { color: colors.primary },
  text_ghost: { color: colors.primary },
  text_danger: { color: '#FFFFFF' },
  text_success: { color: '#FFFFFF' },
  textSize_sm: { fontSize: 13 },
  textSize_md: { fontSize: 15 },
  textSize_lg: { fontSize: 16 },
});
