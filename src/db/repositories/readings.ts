import * as Crypto from 'expo-crypto';
import { formatISO } from 'date-fns';

import type { Reading, ReadingWithConsumption } from '@/types';

import { getDB } from '../connection';

const READING_COLUMNS =
  'id, utility_id, value, reading_date, price_at_reading, note, photo_path, created_at';

export async function listReadings(utilityId: string): Promise<Reading[]> {
  const db = await getDB();
  return db.getAllAsync<Reading>(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE utility_id = ?
     ORDER BY reading_date ASC, created_at ASC`,
    utilityId,
  );
}

export async function getReading(id: string): Promise<Reading | null> {
  const db = await getDB();
  return db.getFirstAsync<Reading>(
    `SELECT ${READING_COLUMNS} FROM readings WHERE id = ?`,
    id,
  );
}

export type CreateReadingInput = {
  utility_id: string;
  value: number;
  reading_date: string;
  price: number;
  note?: string | null;
  photo_path?: string | null;
};

export async function createReading(input: CreateReadingInput): Promise<Reading> {
  const db = await getDB();
  const id = Crypto.randomUUID();
  const created_at = formatISO(new Date());
  const price_at_reading = input.price;
  const note = input.note?.trim() ? input.note.trim() : null;
  const photo_path = input.photo_path ?? null;

  await db.runAsync(
    `INSERT INTO readings (id, utility_id, value, reading_date, price_at_reading, note, photo_path, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.utility_id,
    input.value,
    input.reading_date,
    price_at_reading,
    note,
    photo_path,
    created_at,
  );

  return {
    id,
    utility_id: input.utility_id,
    value: input.value,
    reading_date: input.reading_date,
    price_at_reading,
    note,
    photo_path,
    created_at,
  };
}

export type UpdateReadingInput = {
  value?: number;
  reading_date?: string;
  price_at_reading?: number;
  note?: string | null;
  photo_path?: string | null;
};

export async function updateReading(id: string, input: UpdateReadingInput): Promise<Reading | null> {
  const existing = await getReading(id);
  if (!existing) {
    return null;
  }

  const db = await getDB();
  const value = input.value ?? existing.value;
  const reading_date = input.reading_date ?? existing.reading_date;
  const price_at_reading = input.price_at_reading ?? existing.price_at_reading;
  const note = input.note !== undefined ? input.note : existing.note;
  const photo_path = input.photo_path !== undefined ? input.photo_path : existing.photo_path;

  await db.runAsync(
    'UPDATE readings SET value = ?, reading_date = ?, price_at_reading = ?, note = ?, photo_path = ? WHERE id = ?',
    value,
    reading_date,
    price_at_reading,
    note,
    photo_path,
    id,
  );

  return {
    ...existing,
    value,
    reading_date,
    price_at_reading,
    note,
    photo_path,
  };
}

export async function deleteReading(id: string): Promise<boolean> {
  const db = await getDB();
  const result = await db.runAsync('DELETE FROM readings WHERE id = ?', id);
  return result.changes > 0;
}

type ReadingRowWithLag = Reading & {
  prev_value: number | null;
};

export async function getReadingsWithConsumption(utilityId: string): Promise<ReadingWithConsumption[]> {
  const db = await getDB();
  const rows = await db.getAllAsync<ReadingRowWithLag>(
    `SELECT
       id,
       utility_id,
       value,
       reading_date,
       price_at_reading,
       note,
       photo_path,
       created_at,
       LAG(value) OVER (ORDER BY reading_date ASC, created_at ASC) AS prev_value
     FROM readings
     WHERE utility_id = ?
     ORDER BY reading_date ASC, created_at ASC`,
    utilityId,
  );

  return rows.map((row) => {
    const { prev_value, ...reading } = row;
    if (prev_value === null || prev_value === undefined) {
      return {
        ...reading,
        consumption: null,
        cost: null,
      };
    }
    const consumption = reading.value - prev_value;
    const cost = consumption * reading.price_at_reading;
    return {
      ...reading,
      consumption,
      cost,
    };
  });
}
