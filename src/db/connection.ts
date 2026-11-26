import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'mymorhen.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDB(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON');
      return db;
    })();
  }
  return dbPromise;
}
