import type { Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';

import { Text } from '@/components/ui';
import { typography, useTheme } from '@/theme';

type Props = {
  value: string;
  onChangeText: (next: string) => void;
  unit: string;
  placeholder?: string;
  autoFocus?: boolean;
  invalid?: boolean;
  ref?: Ref<TextInputInstance>;
};

/** Large, centered, tabular meter value — the single thing the user must confirm. */
export function MeterNumberInput({ value, onChangeText, unit, placeholder = '0', autoFocus, invalid, ref }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChangeText(t.replace(/[^0-9.,]/g, ''))}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        autoFocus={autoFocus}
        selectionColor={colors.brand}
        accessibilityLabel="Indexul contorului"
        style={[
          typography.display,
          styles.input,
          { color: invalid ? colors.danger : colors.textPrimary },
        ]}
      />
      <Text variant="title3" color="secondary" style={styles.unit}>
        {unit}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  input: {
    fontSize: 48,
    lineHeight: 56,
    minWidth: 80,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  unit: { marginBottom: 6 },
});
