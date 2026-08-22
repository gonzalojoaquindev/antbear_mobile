import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ViewStyle } from 'react-native';
import { ChevronDown, ChevronUp, Check } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '../../src/constants/theme';

interface Option { value: string; label: string; }
interface SelectProps { label?: string; value: string; options: Option[]; onChange: (v: string) => void; placeholder?: string; style?: ViewStyle; }

export function Select({ label, value, options, onChange, placeholder = 'Seleccionar', style }: SelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.value === value);

  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity style={[styles.trigger, open && styles.triggerOpen]} onPress={() => setOpen(v => !v)} activeOpacity={0.8}>
        <Text style={[styles.triggerText, !selected && styles.placeholder]}>
          {selected ? selected.label : placeholder}
        </Text>
        {open ? <ChevronUp size={16} color={colors.textMuted} /> : <ChevronDown size={16} color={colors.textMuted} />}
      </TouchableOpacity>
      {open && (
        <View style={styles.dropdown}>
          <ScrollView style={styles.dropdownScroll} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {options.map(item => (
              <TouchableOpacity
                key={String(item.value)}
                style={[styles.option, item.value === value && styles.optionSelected]}
                onPress={() => { onChange(item.value); setOpen(false); }}
              >
                <Text style={[styles.optionText, item.value === value && styles.optionTextActive]}>
                  {item.label}
                </Text>
                {item.value === value && <Check size={14} color={colors.primary} />}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: spacing.md, zIndex: 10 },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.xs },
  trigger: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: spacing.md, height: 48,
  },
  triggerOpen: { borderColor: colors.primary, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  triggerText: { ...typography.body, color: colors.textPrimary, flex: 1 },
  placeholder: { color: colors.textMuted },
  dropdown: {
    backgroundColor: colors.bgElevated, borderWidth: 1, borderTopWidth: 0,
    borderColor: colors.primary, borderBottomLeftRadius: radius.md, borderBottomRightRadius: radius.md,
    overflow: 'hidden', maxHeight: 220,
  },
  dropdownScroll: { maxHeight: 220 },
  option: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  optionSelected: { backgroundColor: `${colors.primary}15` },
  optionText: { ...typography.body, color: colors.textPrimary, flex: 1 },
  optionTextActive: { color: colors.primary, fontWeight: '600' },
});
