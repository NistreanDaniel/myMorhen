import Constants from 'expo-constants';

import bundled from '@/data/tariffs.json';
import { tariffTableSchema, type TariffTable } from '@/data/tariffs.schema';

import { getCached, setCache } from './cache';

const CACHE_KEY = 'tariffs:table:v1';

/** Copy shipped with the app — used on first launch, offline, or when no URL is configured. */
const bundledTable: TariffTable = tariffTableSchema.parse(bundled);

function remoteUrl(): string | null {
  const url = (Constants.expoConfig?.extra as { tariffsUrl?: unknown } | undefined)?.tariffsUrl;
  return typeof url === 'string' && url.startsWith('https://') ? url : null;
}

function newest(a: TariffTable, b: TariffTable | null): TariffTable {
  return b && b.updatedAt > a.updatedAt ? b : a;
}

/**
 * Tariff table: remote JSON (expo.extra.tariffsUrl, cached 24h) when newer than the bundled copy.
 * Never throws — a network error or an invalid remote file falls back to the bundled table.
 */
export async function fetchTariffs(): Promise<TariffTable> {
  const cached = await getCached<unknown>(CACHE_KEY).catch(() => null);
  const cachedParsed = cached ? tariffTableSchema.safeParse(cached) : null;
  if (cachedParsed?.success) {
    return newest(bundledTable, cachedParsed.data);
  }

  const url = remoteUrl();
  if (!url) {
    return bundledTable;
  }
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return bundledTable;
    }
    const parsed = tariffTableSchema.safeParse(await response.json());
    if (!parsed.success) {
      return bundledTable;
    }
    await setCache(CACHE_KEY, parsed.data);
    return newest(bundledTable, parsed.data);
  } catch {
    return bundledTable;
  }
}

export function getBundledTariffs(): TariffTable {
  return bundledTable;
}
