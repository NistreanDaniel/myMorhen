import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { DateField, Divider, Text } from '@/components/ui';
import { useTheme } from '@/theme';

type Props = {
  day: number;
  hour: number;
  minute: number;
  onChange: (day: number, hour: number, minute: number) => void;
};

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

export function formatReminderTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Day-of-month + time rows using native controls: an expanding iOS wheel (UIPickerView) for the
 * day, like rows in iOS Settings, and the compact time pill for the hour.
 */
export function ReminderScheduleFields({ day, hour, minute, onChange }: Props) {
  const { colors, spacing } = useTheme();
  const [dayOpen, setDayOpen] = useState(false);

  const time = new Date();
  time.setHours(hour, minute, 0, 0);

  const dayPicker = (
    <Picker
      selectedValue={day}
      onValueChange={(v) => {
        void Haptics.selectionAsync();
        onChange(Number(v), hour, minute);
      }}
      itemStyle={{ color: colors.textPrimary }}
      mode={Platform.OS === 'android' ? 'dropdown' : undefined}
      style={Platform.OS === 'android' ? styles.androidPicker : undefined}
      accessibilityLabel="Ziua din lună"
    >
      {DAYS.map((d) => (
        <Picker.Item key={d} label={`${d}`} value={d} color={Platform.OS === 'ios' ? colors.textPrimary : undefined} />
      ))}
    </Picker>
  );

  return (
    <View>
      {Platform.OS === 'ios' ? (
        <>
          <Pressable
            onPress={() => setDayOpen((o) => !o)}
            accessibilityRole="button"
            accessibilityState={{ expanded: dayOpen }}
            style={[styles.row, { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}
          >
            <Text variant="body">Ziua din lună</Text>
            <View style={styles.value}>
              <Text variant="body" color={dayOpen ? 'brand' : 'secondary'}>
                data de {day}
              </Text>
              <Ionicons name={dayOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textTertiary} />
            </View>
          </Pressable>
          {dayOpen ? dayPicker : null}
        </>
      ) : (
        <View style={[styles.row, { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}>
          <Text variant="body">Ziua din lună</Text>
          {dayPicker}
        </View>
      )}
      <Divider inset={spacing.lg} />
      <DateField
        label="Ora"
        mode="time"
        value={time}
        minuteInterval={5}
        onChange={(d) => onChange(day, d.getHours(), d.getMinutes())}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  androidPicker: { width: 120 },
});
