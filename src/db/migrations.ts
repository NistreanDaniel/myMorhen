import type { SQLiteDatabase } from 'expo-sqlite';

import {
  DATABASE_VERSION,
  REMINDERS_TABLE_SQL,
  SCHEMA_SQL,
  UTILITIES_INDEXES_SQL,
  UTILITIES_TABLE_SQL,
} from './schema';

/** Safe to call on every boot — creates the table if a soft-reload skipped the v2→v3 step. */
export async function ensureRemindersTable(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(REMINDERS_TABLE_SQL);
}

/**
 * v3 → v4: rebuild `utilities` with name/unit/kind (drops the old `type` CHECK + UNIQUE).
 * Foreign keys are disabled for the rebuild: with FKs on, DROP TABLE would cascade-delete
 * readings/price_history/reminders that reference the old utilities rows.
 */
async function migrateUtilitiesToV4(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = OFF');
  try {
    await db.withTransactionAsync(async () => {
      await db.execAsync(UTILITIES_TABLE_SQL.replace('CREATE TABLE IF NOT EXISTS utilities', 'CREATE TABLE utilities_v4'));
      await db.execAsync(`
        INSERT INTO utilities_v4 (id, location_id, name, unit, kind, created_at)
        SELECT
          id,
          location_id,
          CASE type
            WHEN 'water_cold' THEN 'Apă rece'
            WHEN 'water_hot' THEN 'Apă caldă'
            WHEN 'gas' THEN 'Gaz'
            WHEN 'electricity' THEN 'Curent electric'
            ELSE type
          END,
          CASE type WHEN 'electricity' THEN 'kWh' ELSE 'm³' END,
          type,
          created_at
        FROM utilities;
      `);
      await db.execAsync('DROP INDEX IF EXISTS idx_utilities_location_id');
      await db.execAsync('DROP TABLE utilities');
      await db.execAsync('ALTER TABLE utilities_v4 RENAME TO utilities');
      await db.execAsync(UTILITIES_INDEXES_SQL);
    });
  } finally {
    await db.execAsync('PRAGMA foreign_keys = ON');
  }
}

/** Tables created by `ensureRemindersTable` on a newer schema may already have the column. */
async function addColumnIfMissing(db: SQLiteDatabase, table: string, column: string, definition: string) {
  const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!cols.some((c) => c.name === column)) {
    await db.execAsync(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let currentVersion = result?.user_version ?? 0;

  if (currentVersion === 0) {
    await db.execAsync(SCHEMA_SQL);
    currentVersion = DATABASE_VERSION;
  }

  if (currentVersion === 1) {
    await db.execAsync('ALTER TABLE readings ADD COLUMN note TEXT;');
    currentVersion = 2;
  }

  if (currentVersion === 2) {
    await db.execAsync(REMINDERS_TABLE_SQL);
    currentVersion = 3;
  }

  if (currentVersion === 3) {
    await migrateUtilitiesToV4(db);
    currentVersion = 4;
  }

  if (currentVersion === 4) {
    await db.execAsync('ALTER TABLE readings ADD COLUMN photo_path TEXT;');
    currentVersion = 5;
  }

  if (currentVersion === 5) {
    await addColumnIfMissing(db, 'reminders', 'minute', 'INTEGER NOT NULL DEFAULT 0');
    currentVersion = 6;
  }

  // Heal DBs that report a newer version but somehow lack the table
  // (soft reload after a partial deploy, or interrupted migrate).
  await ensureRemindersTable(db);

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
