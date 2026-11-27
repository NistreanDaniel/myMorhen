import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { ro } from 'date-fns/locale';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { useCallback, useState } from 'react';
import { Alert, AppState, Linking, Pressable, StyleSheet, Switch, View } from 'react-native';

import { IconTile, InsetGroupedList, ListRow, Screen, SectionHeader, Text } from '@/components/ui';
import { formatReminderTime } from '@/components/utility';
import { listReminders } from '@/db';
import { saveUtilityReminder } from '@/hooks/useUtilityReminder';
import { useRootNavigation } from '@/navigation/hooks';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';
import type { Reminder, Utility } from '@/types';
import { nextReminderDate } from '@/utils/dates';

function describe(reminder: Reminder): string {
  if (!reminder.enabled) {
    return 'Oprit';
  }
  const next = format(nextReminderDate(reminder), 'd MMM', { locale: ro });
  return `Lunar, ziua ${reminder.day_of_month} la ${formatReminderTime(reminder.hour, reminder.minute)} · următoarea: ${next}`;
}

/** Every monthly reminder in one place: switch on/off here, tap to change day and time. */
export function NotificationsScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const utilities = useAppStore((s) => s.utilities);
  const [reminders, setReminders] = useState<Record<string, Reminder> | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [rows, permission] = await Promise.all([listReminders(), Notifications.getPermissionsAsync()]);
    setReminders(Object.fromEntries(rows.map((r) => [r.utility_id, r])));
    setBlocked(permission.status === 'denied');
  }, []);

  // Reload after returning from utility settings, or from the phone's Settings app.
  useFocusEffect(
    useCallback(() => {
      void load();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          void load();
        }
      });
      return () => subscription.remove();
    }, [load]),
  );

  const toggle = async (utility: Utility, reminder: Reminder, enabled: boolean) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSavingId(utility.id);
    try {
      const saved = await saveUtilityReminder(utility.id, utility.name, { ...reminder, enabled }, reminder.notification_id);
      if (enabled && !saved.enabled) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        Alert.alert('Notificări dezactivate', 'Permite notificările din Setările telefonului pentru a primi reminder-ul lunar.');
      }
    } catch {
      Alert.alert('Eroare', 'Reminder-ul nu a putut fi salvat.');
    } finally {
      await load();
      setSavingId(null);
    }
  };

  const openSettings = (utilityId: string) => navigation.navigate('UtilitySettings', { utilityId });

  const withReminder = reminders ? utilities.filter((u) => reminders[u.id]) : [];
  const withoutReminder = reminders ? utilities.filter((u) => !reminders[u.id]) : [];

  return (
    <Screen scroll underNativeHeader>
      <View style={{ height: spacing.lg }} />

      {blocked ? (
        <InsetGroupedList>
          <ListRow label="Notificările sunt oprite" value="Deschide setările" onPress={() => void Linking.openSettings()} />
        </InsetGroupedList>
      ) : null}

      {withReminder.length > 0 ? (
        <>
          <SectionHeader title="Remindere" />
          <InsetGroupedList>
            {withReminder.map((u) => {
              const reminder = reminders![u.id]!;
              return (
                <View key={u.id} style={[styles.row, { paddingHorizontal: spacing.lg }]}>
                  <Pressable style={styles.main} onPress={() => openSettings(u.id)} accessibilityRole="button">
                    <IconTile utility={u} size={36} />
                    <View style={styles.flex}>
                      <Text variant="body">{u.name}</Text>
                      <Text variant="footnote" color="secondary">
                        {describe(reminder)}
                      </Text>
                    </View>
                  </Pressable>
                  <Switch
                    value={reminder.enabled}
                    disabled={savingId !== null}
                    onValueChange={(v) => void toggle(u, reminder, v)}
                    trackColor={{ true: colors.success }}
                    accessibilityLabel={`Reminder ${u.name}`}
                  />
                </View>
              );
            })}
          </InsetGroupedList>
        </>
      ) : null}

      {withoutReminder.length > 0 ? (
        <>
          <SectionHeader title="Fără reminder" />
          <InsetGroupedList>
            {withoutReminder.map((u) => (
              <ListRow key={u.id} label={u.name} value="Setează" onPress={() => openSettings(u.id)} />
            ))}
          </InsetGroupedList>
        </>
      ) : null}

      {reminders && utilities.length === 0 ? (
        <Text variant="subhead" color="secondary" style={{ marginHorizontal: spacing.lg }}>
          Adaugă o utilitate ca să poți seta un reminder.
        </Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
});
