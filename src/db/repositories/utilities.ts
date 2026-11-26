import * as Crypto from 'expo-crypto';
import { formatISO } from 'date-fns';

import type { PriceHistory, Utility, UtilityKind } from '@/types';

import { getDB } from '../connection';

import { upsertPriceForDate } from './priceHistory';

const UTILITY_COLUMNS = 'id, location_id, name, unit, kind, created_at';

/** System kinds first (stable order), then custom ones by creation time. */
const KIND_ORDER_SQL = `
  CASE kind
    WHEN 'water_cold' THEN 0
    WHEN 'water_hot' THEN 1
    WHEN 'gas' THEN 2
    WHEN 'electricity' THEN 3
    ELSE 4
  END`;

export async function listUtilities(locationId: string): Promise<Utility[]> {
  const db = await getDB();
  return db.getAllAsync<Utility>(
    `SELECT ${UTILITY_COLUMNS} FROM utilities
     WHERE location_id = ?
     ORDER BY ${KIND_ORDER_SQL} ASC, created_at ASC`,
    locationId,
  );
}

export async function getUtility(id: string): Promise<Utility | null> {
  const db = await getDB();
  return db.getFirstAsync<Utility>(`SELECT ${UTILITY_COLUMNS} FROM utilities WHERE id = ?`, id);
}

export async function hasUtilityOfKind(locationId: string, kind: UtilityKind): Promise<boolean> {
  if (kind === 'custom') {
    return false;
  }
  const db = await getDB();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM utilities WHERE location_id = ? AND kind = ?',
    locationId,
    kind,
  );
  return (row?.count ?? 0) > 0;
}

export type CreateUtilityInput = {
  location_id: string;
  name: string;
  unit: string;
  kind: UtilityKind;
};

export async function createUtility(input: CreateUtilityInput): Promise<Utility> {
  const db = await getDB();
  const id = Crypto.randomUUID();
  const created_at = formatISO(new Date());
  const name = input.name.trim();
  const unit = input.unit.trim();

  await db.runAsync(
    'INSERT INTO utilities (id, location_id, name, unit, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    input.location_id,
    name,
    unit,
    input.kind,
    created_at,
  );

  return { id, location_id: input.location_id, name, unit, kind: input.kind, created_at };
}

export type UpdateUtilityInput = {
  name?: string;
  unit?: string;
};

export async function updateUtility(id: string, input: UpdateUtilityInput): Promise<Utility | null> {
  const existing = await getUtility(id);
  if (!existing) {
    return null;
  }
  const db = await getDB();
  const name = input.name?.trim() || existing.name;
  const unit = input.unit?.trim() || existing.unit;
  await db.runAsync('UPDATE utilities SET name = ?, unit = ? WHERE id = ?', name, unit, id);
  return { ...existing, name, unit };
}

export async function deleteUtility(id: string): Promise<boolean> {
  const db = await getDB();
  const result = await db.runAsync('DELETE FROM utilities WHERE id = ?', id);
  return result.changes > 0;
}

export async function updateUtilityPrice(
  utilityId: string,
  price: number,
  effectiveFrom: string,
): Promise<PriceHistory> {
  const db = await getDB();
  let result: PriceHistory | undefined;

  await db.withTransactionAsync(async () => {
    result = await upsertPriceForDate(utilityId, price, effectiveFrom);
  });

  if (!result) {
    throw new Error('updateUtilityPrice failed');
  }

  return result;
}
