import React from 'react';
import { ViewStyle } from 'react-native';
import { Input } from './Input';
import { formatAmountInput, parseAmountInput } from '../../src/utils/format';

interface AmountInputProps {
  label?: string;
  value: string; // raw digits, e.g. "12000"
  onChangeText: (v: string) => void;
  placeholder?: string;
  error?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
  inputStyle?: any;
  editable?: boolean;
}

// Money input that shows thousand separators ("12.000") while the user
// types, but reports back a plain numeric string via onChangeText so
// existing parseFloat-based validation/submit logic keeps working.
export function AmountInput({ value, onChangeText, ...rest }: AmountInputProps) {
  return (
    <Input
      {...rest}
      value={formatAmountInput(value)}
      onChangeText={(text) => onChangeText(parseAmountInput(text))}
      keyboardType="number-pad"
    />
  );
}
