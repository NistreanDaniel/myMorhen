import { StyleSheet, TextInput, View } from 'react-native';

import { DateField, InsetGroupedList, Text } from '@/components/ui';
import { useTheme } from '@/theme';

type Props = {
  unit: string;
  value: string;
  onChangeValue: (value: string) => void;
  price: string;
  onChangePrice: (price: string) => void;
  date: Date;
  onChangeDate: (date: Date) => void;
  note: string;
  onChangeNote: (note: string) => void;
  error?: string;
  priceError?: string;
};

export function ReadingFormFields({
  unit,
  value,
  onChangeValue,
  price,
  onChangePrice,
  date,
  onChangeDate,
  note,
  onChangeNote,
  error,
  priceError,
}: Props) {
  const { colors, spacing } = useTheme();

  return (
    <View>
      <InsetGroupedList>
        <View style={[styles.row, { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}>
          <Text variant="body">Index</Text>
          <TextInput
            value={value}
            onChangeText={onChangeValue}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.tertiaryLabel}
            style={[styles.input, { color: colors.label }]}
          />
          <Text variant="body" color="secondaryLabel">
            {unit}
          </Text>
        </View>
        <View style={[styles.row, { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}>
          <Text variant="body">Preț</Text>
          <TextInput
            value={price}
            onChangeText={onChangePrice}
            keyboardType="decimal-pad"
            placeholder="0,00"
            placeholderTextColor={colors.tertiaryLabel}
            style={[styles.input, { color: colors.label }]}
          />
          <Text variant="body" color="secondaryLabel">
            MDL
          </Text>
        </View>
        <DateField label="Data" value={date} maximumDate={new Date()} onChange={onChangeDate} />
        <View style={[styles.row, { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}>
          <Text variant="body">Notă</Text>
          <TextInput
            value={note}
            onChangeText={onChangeNote}
            placeholder="Opțional"
            placeholderTextColor={colors.tertiaryLabel}
            style={[styles.input, { color: colors.label }]}
          />
        </View>
      </InsetGroupedList>
      {error ? (
        <Text variant="footnote" color="systemRed" style={{ marginHorizontal: spacing.lg, marginTop: -spacing.xs }}>
          {error}
        </Text>
      ) : null}
      {priceError ? (
        <Text variant="footnote" color="systemRed" style={{ marginHorizontal: spacing.lg, marginTop: error ? 2 : -spacing.xs }}>
          {priceError}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: 'transparent',
  },
  input: {
    flex: 1,
    fontSize: 17,
    textAlign: 'right',
    paddingVertical: 10,
  },
});
