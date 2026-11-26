import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_ID_PREFIX = 'mymorhen-reminder-';

export const REMINDER_CHANNEL_ID = 'meter-reminders';
/** Category registered by an earlier version ("📸 Fă poza" / "Introdu manual") — removed at setup. */
const LEGACY_CATEGORY_ID = 'meter_reading';

export type ReminderNotificationData = {
  screen: 'UtilityDetail';
  utilityId: string;
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let setupDone = false;

/** Android channel (required on Android 8+, and for the permission prompt on 13+). Idempotent; call at boot. */
export async function ensureNotificationSetup(): Promise<void> {
  if (setupDone) {
    return;
  }
  setupDone = true;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: 'Remindere citire contor',
        // `AndroidImportance` is re-exported via `export *` from a types module; the lint
        // resolver misses it, but it exists at runtime (expo-notifications 58).
        // eslint-disable-next-line import/namespace
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 200, 120, 200],
      });
    }
    // A single tap opens the reading screen; the old action buttons are gone.
    await Notifications.deleteNotificationCategoryAsync(LEGACY_CATEGORY_ID).catch(() => false);
  } catch {
    setupDone = false;
  }
}

export function reminderNotificationId(utilityId: string): string {
  return `${REMINDER_ID_PREFIX}${utilityId}`;
}

export async function requestReminderPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') {
    return true;
  }
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedules the monthly "Înregistrează datele" reminder for one utility.
 * Returns the notification identifier (persisted in `reminders.notification_id`), or null if denied.
 */
export async function scheduleUtilityReminder(
  utilityId: string,
  utilityName: string,
  day: number,
  hour: number,
  minute = 0,
): Promise<string | null> {
  await ensureNotificationSetup();
  const granted = await requestReminderPermissions();
  if (!granted) {
    return null;
  }

  const identifier = reminderNotificationId(utilityId);
  await Notifications.cancelScheduledNotificationAsync(identifier);

  const safeDay = Math.min(28, Math.max(1, Math.round(day)));
  const safeHour = Math.min(23, Math.max(0, Math.round(hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.round(minute)));
  const data: ReminderNotificationData = { screen: 'UtilityDetail', utilityId };

  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: 'Înregistrează datele 📋',
      body: `E timpul să notezi indexul la ${utilityName.trim().toLowerCase()}. Poți face o poză sau scrie indexul.`,
      data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
      day: safeDay,
      hour: safeHour,
      minute: safeMinute,
      channelId: REMINDER_CHANNEL_ID,
    },
  });

  return identifier;
}

export async function cancelUtilityReminder(utilityId: string, notificationId?: string | null): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId ?? reminderNotificationId(utilityId));
}

/**
 * Re-schedules every enabled reminder so the OS state matches the DB (after reinstall/restore,
 * OS clearing, or a content change in an update). Only runs when permission is already granted.
 */
export async function resyncReminders(
  reminders: { utility_id: string; day_of_month: number; hour: number; minute: number }[],
  nameFor: (utilityId: string) => string | undefined,
): Promise<void> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    return;
  }
  for (const r of reminders) {
    const name = nameFor(r.utility_id);
    if (name) {
      await scheduleUtilityReminder(r.utility_id, name, r.day_of_month, r.hour, r.minute);
    }
  }
}

export function parseReminderNotificationData(data: unknown): ReminderNotificationData | null {
  if (!data || typeof data !== 'object') {
    return null;
  }
  const record = data as Record<string, unknown>;
  if (record.screen === 'UtilityDetail' && typeof record.utilityId === 'string') {
    return { screen: 'UtilityDetail', utilityId: record.utilityId };
  }
  return null;
}
