import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { ro } from 'date-fns/locale';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type MinuteInterval = 1 | 2 | 3 | 4 | 5 | 6 | 10 | 12 | 15 | 20 | 30;

type Props = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  mode?: 'date' | 'time';
  maximumDate?: Date;
  minuteInterval?: MinuteInterval;
  /** Renders without row padding — for use inside an existing row layout. */
  bare?: boolean;
};

/**
 * Form row with the platform-native date/time control.
 * iOS: the compact "pill" (UIDatePicker .compact) — tapping it opens the system popover.
 * Android: a tappable value that opens the system dialog.
 */
export function DateField({ label, value, onChange, mode = 'date', maximumDate, minuteInterval, bare }: Props) {
  const { colors, spacing, isDark } = useTheme();

  const control =
    Platform.OS === 'ios' ? (
      <DateTimePicker
        value={value}
        mode={mode}
        display="compact"
        locale="ro-RO"
        accentColor={colors.brand}
        themeVariant={isDark ? 'dark' : 'light'}
        maximumDate={maximumDate}
        minuteInterval={minuteInterval}
        onValueChange={(_, date) => {
          void Haptics.selectionAsync();
          onChange(date);
        }}
      />
    ) : (
      <Pressable
        hitSlop={8}
        accessibilityRole="button"
        onPress={() =>
          DateTimePickerAndroid.open({
            value,
            mode,
            is24Hour: true,
            maximumDate,
            minuteInterval,
            onValueChange: (_, date) => onChange(date),
          })
        }
        style={[styles.androidPill, { backgroundColor: colors.surfaceMuted }]}
      >
        <Text variant="body" tabular>
          {mode === 'date' ? format(value, 'd MMM yyyy', { locale: ro }) : format(value, 'HH:mm')}
        </Text>
      </Pressable>
    );

  return (
    <View style={[styles.row, !bare && { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}>
      <Text variant="body" style={styles.label}>
        {label}
      </Text>
      {control}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { flexShrink: 1 },
  androidPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
});
