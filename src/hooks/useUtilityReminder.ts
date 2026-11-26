import { useCallback, useEffect, useState } from 'react';

import { getReminder, upsertReminder } from '@/db';
import type { Reminder } from '@/types';
import { cancelUtilityReminder, scheduleUtilityReminder } from '@/utils/notifications';

export const DEFAULT_REMINDER_DAY = 1;
export const DEFAULT_REMINDER_HOUR = 9;
export const DEFAULT_REMINDER_MINUTE = 0;

export type ReminderSchedule = {
  enabled: boolean;
  day_of_month: number;
  hour: number;
  minute: number;
};

export type UtilityReminderState = {
  reminder: Reminder;
  loading: boolean;
  saving: boolean;
  /** Resolves to false when notification permission was denied. */
  setEnabled: (enabled: boolean) => Promise<boolean>;
  setSchedule: (day: number, hour: number, minute: number) => Promise<boolean>;
};

export function defaultReminder(utilityId: string): Reminder {
  return {
    utility_id: utilityId,
    enabled: false,
    day_of_month: DEFAULT_REMINDER_DAY,
    hour: DEFAULT_REMINDER_HOUR,
    minute: DEFAULT_REMINDER_MINUTE,
    notification_id: null,
  };
}

/**
 * Persists a reminder and (re)schedules / cancels its notification.
 * Shared by the UtilityDetail hook and the AddUtility flow.
 * Returns the saved row; `saved.enabled` is false if permission was denied.
 */
export async function saveUtilityReminder(
  utilityId: string,
  utilityName: string,
  next: ReminderSchedule,
  previousNotificationId: string | null = null,
): Promise<Reminder> {
  let notificationId: string | null = null;
  let enabled = next.enabled;

  if (enabled) {
    notificationId = await scheduleUtilityReminder(utilityId, utilityName, next.day_of_month, next.hour, next.minute);
    if (!notificationId) {
      enabled = false;
    }
  } else {
    await cancelUtilityReminder(utilityId, previousNotificationId);
  }

  return upsertReminder({
    utility_id: utilityId,
    enabled,
    day_of_month: next.day_of_month,
    hour: next.hour,
    minute: next.minute,
    notification_id: notificationId,
  });
}

export function useUtilityReminder(utilityId: string, utilityName: string | undefined): UtilityReminderState {
  const [reminder, setReminder] = useState<Reminder>(() => defaultReminder(utilityId));
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const loading = loadedFor !== utilityId;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const stored = await getReminder(utilityId);
        if (!cancelled) {
          setReminder(stored ?? defaultReminder(utilityId));
          setLoadedFor(utilityId);
        }
      } catch {
        if (!cancelled) {
          setReminder(defaultReminder(utilityId));
          setLoadedFor(utilityId);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [utilityId]);

  const persist = useCallback(
    async (next: ReminderSchedule): Promise<boolean> => {
      if (!utilityName) {
        return false;
      }
      setSaving(true);
      try {
        const saved = await saveUtilityReminder(utilityId, utilityName, next, reminder.notification_id);
        setReminder(saved);
        return saved.enabled === next.enabled;
      } finally {
        setSaving(false);
      }
    },
    [utilityId, utilityName, reminder.notification_id],
  );

  const setEnabled = useCallback(
    (enabled: boolean) =>
      persist({ enabled, day_of_month: reminder.day_of_month, hour: reminder.hour, minute: reminder.minute }),
    [persist, reminder.day_of_month, reminder.hour, reminder.minute],
  );

  const setSchedule = useCallback(
    (day: number, hour: number, minute: number) =>
      persist({ enabled: reminder.enabled, day_of_month: day, hour, minute }),
    [persist, reminder.enabled],
  );

  return { reminder, loading, saving, setEnabled, setSchedule };
}
