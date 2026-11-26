import { getDB } from './connection';
import { seedIfEmpty } from './index';
import { ensureRemindersTable } from './migrations';

export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await ensureRemindersTable(db);
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM reminders');
    await db.runAsync('DELETE FROM readings');
    await db.runAsync('DELETE FROM price_history');
    await db.runAsync('DELETE FROM utilities');
    await db.runAsync('DELETE FROM locations');
  });
  await seedIfEmpty();
}
