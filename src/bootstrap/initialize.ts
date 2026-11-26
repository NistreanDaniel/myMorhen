import { getUtility, initDatabase, listEnabledReminders } from '@/db';
import { useAppStore } from '@/store/useAppStore';
import { ensureNotificationSetup, resyncReminders } from '@/utils/notifications';

export async function initialize(): Promise<void> {
  await initDatabase();
  await useAppStore.getState().hydrate();
  // Notifications are best-effort: never block app start on them.
  void (async () => {
    try {
      await ensureNotificationSetup();
      const reminders = await listEnabledReminders();
      // Reminders can belong to any location, not only the active one.
      const utilities = await Promise.all(reminders.map((r) => getUtility(r.utility_id)));
      await resyncReminders(reminders, (id) => utilities.find((u) => u?.id === id)?.name);
    } catch {
      // ignore
    }
  })();
}
