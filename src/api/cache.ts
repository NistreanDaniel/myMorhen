import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

type CacheEntry<T> = {
  storedAt: number;
  data: T;
};

/** AsyncStorage JSON cache with a TTL. Corrupt entries are treated as a miss. */
export async function getCached<T>(key: string, ttlMs = DEFAULT_CACHE_TTL_MS): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) {
    return null;
  }
  try {
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (Date.now() - entry.storedAt > ttlMs) {
      await AsyncStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    await AsyncStorage.removeItem(key);
    return null;
  }
}

export async function setCache<T>(key: string, data: T): Promise<void> {
  const entry: CacheEntry<T> = { storedAt: Date.now(), data };
  await AsyncStorage.setItem(key, JSON.stringify(entry));
}
