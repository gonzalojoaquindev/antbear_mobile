import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '../../src/constants/theme';

interface InputProps {
  label?: string; value: string; onChangeText: (v: string) => void; placeholder?: string;
  secureTextEntry?: boolean; keyboardType?: any; error?: string; multiline?: boolean;
  numberOfLines?: number; icon?: React.ReactNode; style?: ViewStyle; inputStyle?: any;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; editable?: boolean;
}

export function Input({ label, value, onChangeText, placeholder, secureTextEntry, keyboardType, error, multiline, numberOfLines, icon, style, inputStyle, autoCapitalize = 'none', editable = true }: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputWrap, error && styles.inputError, !editable && styles.inputDisabled]}>
        {icon && <View style={styles.icon}>{icon}</View>}
        <TextInput
          style={[styles.input, multiline && styles.multiline, inputStyle]}
          value={value} onChangeText={onChangeText} placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={secureTextEntry && !showPassword}
          keyboardType={keyboardType} multiline={multiline} numberOfLines={numberOfLines}
          autoCapitalize={autoCapitalize} editable={editable}
        />
        {secureTextEntry && (
          <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
            {showPassword ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  inputError: { borderColor: colors.error },
  inputDisabled: { opacity: 0.6 },
  icon: { marginRight: spacing.sm },
  input: { flex: 1, color: colors.textPrimary, fontSize: 15, paddingVertical: spacing.sm + 2, minHeight: 48 },
  multiline: { textAlignVertical: 'top', paddingTop: spacing.sm, minHeight: 80 },
  eyeBtn: { padding: spacing.xs },
  error: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
});
