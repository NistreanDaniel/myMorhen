import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';

import { listEnabledReminders } from '@/db';
import { useAppStore } from '@/store/useAppStore';
import type { Reminder, Utility, UtilityKind } from '@/types';
import { getReadingStatus, isActionable, type ReadingStatus } from '@/utils/dates';

export type UtilityStatus = {
  utility: Utility;
  reminder: Reminder | null;
  status: ReadingStatus;
};

/** Fixed order for "Citește toate": gas → cold water → hot water → electricity → custom. */
const CAPTURE_ORDER: Record<UtilityKind, number> = {
  gas: 0,
  water_cold: 1,
  water_hot: 2,
  electricity: 3,
  custom: 4,
};

export function sortForCapture<T extends { utility: Pick<Utility, 'kind' | 'name'> }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      CAPTURE_ORDER[a.utility.kind] - CAPTURE_ORDER[b.utility.kind] ||
      a.utility.name.localeCompare(b.utility.name),
  );
}

/** Reading-cycle status for every utility of the active location. Reminders refresh on focus. */
export function useReadingStatuses() {
  const utilities = useAppStore((s) => s.utilities);
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void listEnabledReminders()
        .then((r) => {
          if (!cancelled) {
            setReminders(r);
          }
        })
        .catch(() => undefined);
      return () => {
        cancelled = true;
      };
    }, []),
  );

  return useMemo(() => {
    const now = new Date();
    const items: UtilityStatus[] = utilities.map((utility) => {
      const reminder = reminders.find((r) => r.utility_id === utility.id) ?? null;
      const readings = readingsByUtility[utility.id] ?? [];
      const last = readings[readings.length - 1];
      return { utility, reminder, status: getReadingStatus(reminder, last?.reading_date, now) };
    });
    const due = sortForCapture(items.filter((i) => isActionable(i.status)));
    return { items, due, byId: new Map(items.map((i) => [i.utility.id, i])) };
  }, [utilities, readingsByUtility, reminders]);
}
