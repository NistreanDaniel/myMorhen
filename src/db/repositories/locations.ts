import * as Crypto from 'expo-crypto';
import { formatISO } from 'date-fns';

import type { Location } from '@/types';

import { getDB } from '../connection';

export async function listLocations(): Promise<Location[]> {
  const db = await getDB();
  return db.getAllAsync<Location>(
    'SELECT id, name, city, latitude, longitude, created_at FROM locations ORDER BY created_at ASC',
  );
}

export async function getLocation(id: string): Promise<Location | null> {
  const db = await getDB();
  return db.getFirstAsync<Location>(
    'SELECT id, name, city, latitude, longitude, created_at FROM locations WHERE id = ?',
    id,
  );
}

export type CreateLocationInput = {
  name: string;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export async function createLocation(input: CreateLocationInput): Promise<Location> {
  const db = await getDB();
  const id = Crypto.randomUUID();
  const created_at = formatISO(new Date());
  const city = input.city ?? null;
  const latitude = input.latitude ?? null;
  const longitude = input.longitude ?? null;

  await db.runAsync(
    'INSERT INTO locations (id, name, city, latitude, longitude, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    input.name,
    city,
    latitude,
    longitude,
    created_at,
  );

  return {
    id,
    name: input.name,
    city,
    latitude,
    longitude,
    created_at,
  };
}

export type UpdateLocationInput = {
  name?: string;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export async function updateLocation(id: string, input: UpdateLocationInput): Promise<Location | null> {
  const existing = await getLocation(id);
  if (!existing) {
    return null;
  }

  const db = await getDB();
  const name = input.name ?? existing.name;
  const city = input.city !== undefined ? input.city : existing.city;
  const latitude = input.latitude !== undefined ? input.latitude : existing.latitude;
  const longitude = input.longitude !== undefined ? input.longitude : existing.longitude;

  await db.runAsync(
    'UPDATE locations SET name = ?, city = ?, latitude = ?, longitude = ? WHERE id = ?',
    name,
    city,
    latitude,
    longitude,
    id,
  );

  return { ...existing, name, city, latitude, longitude };
}

export async function deleteLocation(id: string): Promise<boolean> {
  const db = await getDB();
  const result = await db.runAsync('DELETE FROM locations WHERE id = ?', id);
  return result.changes > 0;
}
