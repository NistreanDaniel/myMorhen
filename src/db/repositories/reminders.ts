import type { Reminder } from '@/types';

import { getDB } from '../connection';
import { ensureRemindersTable } from '../migrations';

type ReminderRow = {
  utility_id: string;
  enabled: number;
  day_of_month: number;
  hour: number;
  minute: number;
  notification_id: string | null;
};

function toReminder(row: ReminderRow): Reminder {
  return {
    utility_id: row.utility_id,
    enabled: row.enabled === 1,
    day_of_month: row.day_of_month,
    hour: row.hour,
    minute: row.minute ?? 0,
    notification_id: row.notification_id,
  };
}

async function withRemindersTable<T>(fn: () => Promise<T>): Promise<T> {
  const db = await getDB();
  await ensureRemindersTable(db);
  return fn();
}

export async function getReminder(utilityId: string): Promise<Reminder | null> {
  return withRemindersTable(async () => {
    const db = await getDB();
    const row = await db.getFirstAsync<ReminderRow>(
      'SELECT utility_id, enabled, day_of_month, hour, minute, notification_id FROM reminders WHERE utility_id = ?',
      utilityId,
    );
    return row ? toReminder(row) : null;
  });
}

/** All saved reminders, including the switched-off ones. */
export async function listReminders(): Promise<Reminder[]> {
  return withRemindersTable(async () => {
    const db = await getDB();
    const rows = await db.getAllAsync<ReminderRow>(
      'SELECT utility_id, enabled, day_of_month, hour, minute, notification_id FROM reminders ORDER BY day_of_month, hour, minute',
    );
    return rows.map(toReminder);
  });
}

export async function listEnabledReminders(): Promise<Reminder[]> {
  return withRemindersTable(async () => {
    const db = await getDB();
    const rows = await db.getAllAsync<ReminderRow>(
      'SELECT utility_id, enabled, day_of_month, hour, minute, notification_id FROM reminders WHERE enabled = 1 ORDER BY day_of_month, hour, minute',
    );
    return rows.map(toReminder);
  });
}

export type UpsertReminderInput = {
  utility_id: string;
  enabled: boolean;
  day_of_month: number;
  hour: number;
  minute: number;
  notification_id: string | null;
};

export async function upsertReminder(input: UpsertReminderInput): Promise<Reminder> {
  return withRemindersTable(async () => {
    const db = await getDB();
    const day = Math.min(28, Math.max(1, Math.round(input.day_of_month)));
    const hour = Math.min(23, Math.max(0, Math.round(input.hour)));
    const minute = Math.min(59, Math.max(0, Math.round(input.minute)));

    await db.runAsync(
      `INSERT INTO reminders (utility_id, enabled, day_of_month, hour, minute, notification_id)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(utility_id) DO UPDATE SET
         enabled = excluded.enabled,
         day_of_month = excluded.day_of_month,
         hour = excluded.hour,
         minute = excluded.minute,
         notification_id = excluded.notification_id`,
      input.utility_id,
      input.enabled ? 1 : 0,
      day,
      hour,
      minute,
      input.notification_id,
    );

    return {
      utility_id: input.utility_id,
      enabled: input.enabled,
      day_of_month: day,
      hour,
      minute,
      notification_id: input.notification_id,
    };
  });
}

export async function deleteReminderForUtility(utilityId: string): Promise<boolean> {
  return withRemindersTable(async () => {
    const db = await getDB();
    const result = await db.runAsync('DELETE FROM reminders WHERE utility_id = ?', utilityId);
    return result.changes > 0;
  });
}
