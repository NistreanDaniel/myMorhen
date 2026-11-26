import { format } from 'date-fns';

import { UTILITY_LABELS, UTILITY_TYPES, UTILITY_UNITS } from '@/types';

import { getDB } from './connection';
import { runMigrations } from './migrations';
import { createLocation } from './repositories/locations';
import { createPriceHistory } from './repositories/priceHistory';
import { createUtility } from './repositories/utilities';

export { getDB } from './connection';
export { ensureRemindersTable, runMigrations } from './migrations';
export * from './repositories/locations';
export * from './repositories/utilities';
export * from './repositories/readings';
export * from './repositories/priceHistory';
export * from './repositories/reminders';

export async function seedIfEmpty(): Promise<void> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM locations',
  );
  const count = row?.count ?? 0;
  if (count > 0) {
    return;
  }

  const effectiveFrom = format(new Date(), 'yyyy-MM-dd');

  await db.withTransactionAsync(async () => {
    const location = await createLocation({ name: 'Acasă' });

    for (const kind of UTILITY_TYPES) {
      const utility = await createUtility({
        location_id: location.id,
        name: UTILITY_LABELS[kind],
        unit: UTILITY_UNITS[kind],
        kind,
      });
      await createPriceHistory({
        utility_id: utility.id,
        price: 0,
        effective_from: effectiveFrom,
      });
    }
  });
}

export async function initDatabase(): Promise<void> {
  const db = await getDB();
  await runMigrations(db);
  await seedIfEmpty();
}
