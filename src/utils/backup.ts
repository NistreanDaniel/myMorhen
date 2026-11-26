import { formatISO } from 'date-fns';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { z } from 'zod';

import { getDB } from '@/db/connection';
import type { BackupPayload, Location, PriceHistory, Reading, Utility } from '@/types';
import { UTILITY_LABELS, UTILITY_UNITS } from '@/types';

const locationSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  created_at: z.string(),
});

const systemKindSchema = z.enum(['water_cold', 'water_hot', 'gas', 'electricity']);

/** Backup v1 (DB ≤ v3): utilities only had a `type`. */
const utilityV1Schema = z.object({
  id: z.string(),
  location_id: z.string(),
  type: systemKindSchema,
  created_at: z.string(),
});

/** Backup v2 (DB v4+): user-defined name/unit + kind. */
const utilityV2Schema = z.object({
  id: z.string(),
  location_id: z.string(),
  name: z.string(),
  unit: z.string(),
  kind: z.enum(['water_cold', 'water_hot', 'gas', 'electricity', 'custom']),
  created_at: z.string(),
});

const readingSchema = z.object({
  id: z.string(),
  utility_id: z.string(),
  value: z.number(),
  reading_date: z.string(),
  price_at_reading: z.number(),
  note: z.string().nullable().optional(),
  created_at: z.string(),
});

const priceHistorySchema = z.object({
  id: z.string(),
  utility_id: z.string(),
  price: z.number(),
  effective_from: z.string(),
  created_at: z.string(),
});

const backupV1Schema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  locations: z.array(locationSchema),
  utilities: z.array(utilityV1Schema),
  readings: z.array(readingSchema),
  price_history: z.array(priceHistorySchema),
});

const backupV2Schema = z.object({
  version: z.literal(2),
  exportedAt: z.string(),
  locations: z.array(locationSchema),
  utilities: z.array(utilityV2Schema),
  readings: z.array(readingSchema),
  price_history: z.array(priceHistorySchema),
});

const backupPayloadSchema = z.discriminatedUnion('version', [backupV1Schema, backupV2Schema]);

function normalizeUtilities(parsed: z.infer<typeof backupPayloadSchema>): Utility[] {
  if (parsed.version === 2) {
    return parsed.utilities;
  }
  return parsed.utilities.map((u) => ({
    id: u.id,
    location_id: u.location_id,
    name: UTILITY_LABELS[u.type],
    unit: UTILITY_UNITS[u.type],
    kind: u.type,
    created_at: u.created_at,
  }));
}

export async function exportBackup(): Promise<string> {
  const db = await getDB();

  const locations = await db.getAllAsync<Location>(
    'SELECT id, name, city, latitude, longitude, created_at FROM locations',
  );
  const utilities = await db.getAllAsync<Utility>(
    'SELECT id, location_id, name, unit, kind, created_at FROM utilities',
  );
  const readings = await db.getAllAsync<Reading>(
    'SELECT id, utility_id, value, reading_date, price_at_reading, note, created_at FROM readings',
  );
  const price_history = await db.getAllAsync<PriceHistory>(
    'SELECT id, utility_id, price, effective_from, created_at FROM price_history',
  );

  const payload: BackupPayload = {
    version: 2,
    exportedAt: formatISO(new Date()),
    locations,
    utilities,
    readings,
    price_history,
  };

  const file = new File(Paths.document, 'mymorhen-backup.json');
  file.create({ overwrite: true });
  file.write(JSON.stringify(payload, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export MyMorhen',
    });
  }

  return file.uri;
}

export async function importBackup(json: string): Promise<void> {
  const parsed = backupPayloadSchema.parse(JSON.parse(json) as unknown);
  const utilities = normalizeUtilities(parsed);
  const db = await getDB();

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM reminders');
    await db.runAsync('DELETE FROM readings');
    await db.runAsync('DELETE FROM price_history');
    await db.runAsync('DELETE FROM utilities');
    await db.runAsync('DELETE FROM locations');

    for (const loc of parsed.locations) {
      await db.runAsync(
        'INSERT INTO locations (id, name, city, latitude, longitude, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        loc.id,
        loc.name,
        loc.city,
        loc.latitude,
        loc.longitude,
        loc.created_at,
      );
    }

    for (const util of utilities) {
      await db.runAsync(
        'INSERT INTO utilities (id, location_id, name, unit, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        util.id,
        util.location_id,
        util.name,
        util.unit,
        util.kind,
        util.created_at,
      );
    }

    for (const reading of parsed.readings) {
      await db.runAsync(
        `INSERT INTO readings (id, utility_id, value, reading_date, price_at_reading, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        reading.id,
        reading.utility_id,
        reading.value,
        reading.reading_date,
        reading.price_at_reading,
        reading.note ?? null,
        reading.created_at,
      );
    }

    for (const ph of parsed.price_history) {
      await db.runAsync(
        'INSERT INTO price_history (id, utility_id, price, effective_from, created_at) VALUES (?, ?, ?, ?, ?)',
        ph.id,
        ph.utility_id,
        ph.price,
        ph.effective_from,
        ph.created_at,
      );
    }
  });
}

export { backupPayloadSchema };
