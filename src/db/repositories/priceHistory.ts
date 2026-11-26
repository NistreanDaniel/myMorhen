import * as Crypto from 'expo-crypto';
import { formatISO } from 'date-fns';

import type { PriceHistory } from '@/types';

import { getDB } from '../connection';

export async function listPriceHistory(utilityId: string): Promise<PriceHistory[]> {
  const db = await getDB();
  return db.getAllAsync<PriceHistory>(
    `SELECT id, utility_id, price, effective_from, created_at
     FROM price_history
     WHERE utility_id = ?
     ORDER BY effective_from DESC, created_at DESC`,
    utilityId,
  );
}

export async function getPriceHistory(id: string): Promise<PriceHistory | null> {
  const db = await getDB();
  return db.getFirstAsync<PriceHistory>(
    'SELECT id, utility_id, price, effective_from, created_at FROM price_history WHERE id = ?',
    id,
  );
}

export async function getActivePrice(utilityId: string, asOfDate: string): Promise<number> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ price: number }>(
    `SELECT price FROM price_history
     WHERE utility_id = ? AND effective_from <= ?
     ORDER BY effective_from DESC, created_at DESC
     LIMIT 1`,
    utilityId,
    asOfDate,
  );
  return row?.price ?? 0;
}

export type CreatePriceHistoryInput = {
  utility_id: string;
  price: number;
  effective_from: string;
};

export async function createPriceHistory(input: CreatePriceHistoryInput): Promise<PriceHistory> {
  const db = await getDB();
  const id = Crypto.randomUUID();
  const created_at = formatISO(new Date());

  await db.runAsync(
    'INSERT INTO price_history (id, utility_id, price, effective_from, created_at) VALUES (?, ?, ?, ?, ?)',
    id,
    input.utility_id,
    input.price,
    input.effective_from,
    created_at,
  );

  return {
    id,
    utility_id: input.utility_id,
    price: input.price,
    effective_from: input.effective_from,
    created_at,
  };
}

export type UpdatePriceHistoryInput = {
  price?: number;
  effective_from?: string;
};

export async function updatePriceHistory(
  id: string,
  input: UpdatePriceHistoryInput,
): Promise<PriceHistory | null> {
  const existing = await getPriceHistory(id);
  if (!existing) {
    return null;
  }

  const db = await getDB();
  const price = input.price ?? existing.price;
  const effective_from = input.effective_from ?? existing.effective_from;

  await db.runAsync(
    'UPDATE price_history SET price = ?, effective_from = ? WHERE id = ?',
    price,
    effective_from,
    id,
  );

  return { ...existing, price, effective_from };
}

export async function deletePriceHistory(id: string): Promise<boolean> {
  const db = await getDB();
  const result = await db.runAsync('DELETE FROM price_history WHERE id = ?', id);
  return result.changes > 0;
}

export async function upsertPriceForDate(
  utilityId: string,
  price: number,
  effectiveFrom: string,
): Promise<PriceHistory> {
  const db = await getDB();
  const existing = await db.getFirstAsync<PriceHistory>(
    'SELECT id, utility_id, price, effective_from, created_at FROM price_history WHERE utility_id = ? AND effective_from = ?',
    utilityId,
    effectiveFrom,
  );

  if (existing) {
    await db.runAsync('UPDATE price_history SET price = ? WHERE id = ?', price, existing.id);
    return { ...existing, price };
  }

  return createPriceHistory({
    utility_id: utilityId,
    price,
    effective_from: effectiveFrom,
  });
}
