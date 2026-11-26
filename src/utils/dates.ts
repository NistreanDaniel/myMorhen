import {
  addMonths,
  differenceInCalendarDays,
  format,
  isAfter,
  isBefore,
  parseISO,
  startOfDay,
  subDays,
  subMonths,
} from 'date-fns';

export function getMonthKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'yyyy-MM');
}

export function getMonthsBack(count: number, from: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(format(subMonths(from, i), 'yyyy-MM'));
  }
  return keys;
}

/** A meter counts as "read for this cycle" if read up to this many days before the reminder day. */
export const READING_WINDOW_DAYS = 3;
/** Without a reminder, a meter is "due" this many days after its last reading. */
export const DEFAULT_CYCLE_DAYS = 30;

type ReminderLike = { enabled: boolean; day_of_month: number; hour: number; minute?: number };

function occurrenceInMonth(month: Date, reminder: ReminderLike): Date {
  const d = new Date(month.getFullYear(), month.getMonth(), reminder.day_of_month, reminder.hour, reminder.minute ?? 0, 0, 0);
  return d;
}

/** Next time the monthly reminder fires strictly after `from`. */
export function nextReminderDate(reminder: ReminderLike, from: Date = new Date()): Date {
  const thisMonth = occurrenceInMonth(from, reminder);
  return isAfter(thisMonth, from) ? thisMonth : addMonths(thisMonth, 1);
}

/** Most recent reminder occurrence at or before `from`. */
export function previousReminderDate(reminder: ReminderLike, from: Date = new Date()): Date {
  const thisMonth = occurrenceInMonth(from, reminder);
  return isAfter(thisMonth, from) ? subMonths(thisMonth, 1) : thisMonth;
}

export type ReadingStatus =
  | { kind: 'never' }
  | { kind: 'due'; overdueDays: number }
  | { kind: 'soon'; inDays: number }
  | { kind: 'done'; lastDate: Date };

/**
 * Where a utility is in its reading cycle, from its reminder (if enabled) and last reading date.
 * Pure — safe to unit-test with a fixed `now`.
 */
export function getReadingStatus(
  reminder: ReminderLike | null | undefined,
  lastReadingDate: string | null | undefined,
  now: Date = new Date(),
): ReadingStatus {
  if (!lastReadingDate) {
    return { kind: 'never' };
  }
  const last = startOfDay(parseISO(lastReadingDate));
  const today = startOfDay(now);

  if (!reminder?.enabled) {
    const since = differenceInCalendarDays(today, last);
    return since >= DEFAULT_CYCLE_DAYS ? { kind: 'due', overdueDays: since - DEFAULT_CYCLE_DAYS } : { kind: 'done', lastDate: last };
  }

  const next = startOfDay(nextReminderDate(reminder, now));
  const prev = startOfDay(previousReminderDate(reminder, now));
  const nextWindow = subDays(next, READING_WINDOW_DAYS);
  const prevWindow = subDays(prev, READING_WINDOW_DAYS);

  if (!isBefore(today, nextWindow) && isBefore(last, nextWindow)) {
    return { kind: 'soon', inDays: differenceInCalendarDays(next, today) };
  }
  if (isBefore(last, prevWindow)) {
    return { kind: 'due', overdueDays: differenceInCalendarDays(today, prev) };
  }
  return { kind: 'done', lastDate: last };
}

export function isActionable(status: ReadingStatus): boolean {
  return status.kind === 'due' || status.kind === 'never' || (status.kind === 'soon' && status.inDays === 0);
}
