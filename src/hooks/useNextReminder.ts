import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { listEnabledReminders } from '@/db';
import { useAppStore } from '@/store/useAppStore';
import type { Reminder, Utility } from '@/types';
import { nextReminderDate } from '@/utils/dates';

export type NextReminder = {
  reminder: Reminder;
  utility: Utility;
  fireAt: Date;
};


/** Upcoming per-utility reminders for the active location, soonest first. Refreshes on focus. */
export function useUpcomingReminders(): NextReminder[] {
  const utilities = useAppStore((s) => s.utilities);
  const [upcoming, setUpcoming] = useState<NextReminder[]>([]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void (async () => {
        try {
          const reminders = await listEnabledReminders();
          if (cancelled) {
            return;
          }
          const now = new Date();
          const candidates = reminders
            .map((reminder) => {
              const utility = utilities.find((u) => u.id === reminder.utility_id);
              return utility ? { reminder, utility, fireAt: nextReminderDate(reminder, now) } : null;
            })
            .filter((c): c is NextReminder => c !== null)
            .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
          setUpcoming(candidates);
        } catch {
          if (!cancelled) {
            setUpcoming([]);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [utilities]),
  );

  return upcoming;
}
