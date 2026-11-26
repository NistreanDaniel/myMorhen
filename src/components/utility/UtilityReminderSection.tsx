import * as Haptics from 'expo-haptics';
import { Alert, Switch, View } from 'react-native';

import { InsetGroupedList, ListRow, Text } from '@/components/ui';
import type { UtilityReminderState } from '@/hooks/useUtilityReminder';
import { useTheme } from '@/theme';

import { formatReminderTime, ReminderScheduleFields } from './ReminderScheduleFields';

type Props = {
  state: UtilityReminderState;
};

export function UtilityReminderSection({ state }: Props) {
  const { colors, spacing } = useTheme();
  const { reminder, loading, saving, setEnabled, setSchedule } = state;

  const onToggle = async (enabled: boolean) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const ok = await setEnabled(enabled);
    if (enabled && !ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('Notificări dezactivate', 'Permite notificările din Setările telefonului pentru a primi reminder-ul lunar.');
    }
  };

  const timeLabel = formatReminderTime(reminder.hour, reminder.minute);

  return (
    <View>
      <InsetGroupedList>
        <ListRow
          label="Reminder lunar"
          showChevron={false}
          accessory={
            <Switch
              value={reminder.enabled}
              disabled={loading || saving}
              onValueChange={(v) => void onToggle(v)}
              trackColor={{ true: colors.success }}
            />
          }
        />
        {reminder.enabled ? (
          <ReminderScheduleFields
            day={reminder.day_of_month}
            hour={reminder.hour}
            minute={reminder.minute}
            onChange={(day, hour, minute) => void setSchedule(day, hour, minute)}
          />
        ) : null}
      </InsetGroupedList>

      <Text variant="footnote" color="secondary" style={{ marginHorizontal: spacing.lg, marginTop: spacing.xs }}>
        {reminder.enabled
          ? `Primești „Înregistrează datele” pe data de ${reminder.day_of_month} a lunii, la ${timeLabel}.`
          : 'Activează pentru a primi lunar o notificare să notezi indexul.'}
      </Text>
    </View>
  );
}
