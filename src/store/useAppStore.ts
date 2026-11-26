import { format } from 'date-fns';
import { create } from 'zustand';

import {
  createLocation,
  createPriceHistory,
  createReading,
  createUtility,
  deleteLocation,
  deleteReading,
  deleteUtility,
  getActivePrice,
  getReadingsWithConsumption,
  getReminder,
  listLocations,
  listUtilities,
  updateLocation,
  updateReading,
  updateUtility,
  updateUtilityPrice,
} from '@/db';
import type { CreateLocationInput, UpdateLocationInput } from '@/db/repositories/locations';
import type { CreateReadingInput, UpdateReadingInput } from '@/db/repositories/readings';
import type { CreateUtilityInput, UpdateUtilityInput } from '@/db/repositories/utilities';
import type { Location, Reading, ReadingWithConsumption, Utility } from '@/types';
import { deleteMeterPhoto } from '@/utils/meterPhotos';
import { cancelUtilityReminder } from '@/utils/notifications';

export type AddReadingInput = Omit<CreateReadingInput, 'price'> & { price?: number };

type AppState = {
  locations: Location[];
  utilities: Utility[];
  readingsByUtility: Record<string, ReadingWithConsumption[]>;
  /** Current unit price per utility (price_history today, falling back to the last reading's price). */
  pricesByUtility: Record<string, number>;
  activeLocationId: string | null;
  isLoading: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  setActiveLocation: (id: string) => Promise<void>;
  addLocation: (input: CreateLocationInput) => Promise<Location>;
  editLocation: (id: string, input: UpdateLocationInput) => Promise<Location | null>;
  removeLocation: (id: string) => Promise<boolean>;
  addUtility: (input: CreateUtilityInput) => Promise<Utility>;
  editUtility: (id: string, input: UpdateUtilityInput) => Promise<Utility | null>;
  removeUtility: (id: string) => Promise<boolean>;
  setUtilityPrice: (utilityId: string, price: number, effectiveFrom: string) => Promise<void>;
  /** `price` is optional — when omitted, the active price for `reading_date` is applied. */
  addReading: (input: AddReadingInput) => Promise<Reading>;
  editReading: (id: string, input: UpdateReadingInput) => Promise<Reading | null>;
  removeReading: (id: string, utilityId: string) => Promise<boolean>;
  refreshReadingsForUtility: (utilityId: string) => Promise<void>;
  refreshUtilitiesForLocation: (locationId: string) => Promise<void>;
};

function today(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Active price on `date`; legacy data stored the price only on readings, so fall back to the last one. */
async function resolvePrice(
  utilityId: string,
  date: string,
  readings: ReadingWithConsumption[] | undefined,
): Promise<number> {
  const active = await getActivePrice(utilityId, date);
  if (active > 0) {
    return active;
  }
  const last = readings?.[readings.length - 1];
  return last?.price_at_reading ?? 0;
}

async function loadPrices(
  utilities: Utility[],
  readingsByUtility: Record<string, ReadingWithConsumption[]>,
): Promise<Record<string, number>> {
  const prices: Record<string, number> = {};
  const date = today();
  await Promise.all(
    utilities.map(async (u) => {
      prices[u.id] = await resolvePrice(u.id, date, readingsByUtility[u.id]);
    }),
  );
  return prices;
}

async function loadReadingsForUtilities(utilities: Utility[]): Promise<Record<string, ReadingWithConsumption[]>> {
  const readingsByUtility: Record<string, ReadingWithConsumption[]> = {};
  await Promise.all(
    utilities.map(async (u) => {
      readingsByUtility[u.id] = await getReadingsWithConsumption(u.id);
    }),
  );
  return readingsByUtility;
}

export const useAppStore = create<AppState>((set, get) => ({
  locations: [],
  utilities: [],
  readingsByUtility: {},
  pricesByUtility: {},
  activeLocationId: null,
  isLoading: false,
  error: null,

  hydrate: async () => {
    set({ isLoading: true, error: null });
    try {
      const locations = await listLocations();
      const prevActive = get().activeLocationId;
      const activeLocationId =
        prevActive && locations.some((l) => l.id === prevActive)
          ? prevActive
          : (locations[0]?.id ?? null);

      let utilities: Utility[] = [];
      let readingsByUtility: Record<string, ReadingWithConsumption[]> = {};
      let pricesByUtility: Record<string, number> = {};

      if (activeLocationId) {
        utilities = await listUtilities(activeLocationId);
        readingsByUtility = await loadReadingsForUtilities(utilities);
        pricesByUtility = await loadPrices(utilities, readingsByUtility);
      }

      set({
        locations,
        activeLocationId,
        utilities,
        readingsByUtility,
        pricesByUtility,
        isLoading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load data';
      set({ isLoading: false, error: message });
    }
  },

  setActiveLocation: async (id: string) => {
    set({ isLoading: true, error: null, activeLocationId: id });
    try {
      const utilities = await listUtilities(id);
      const readingsByUtility = await loadReadingsForUtilities(utilities);
      const pricesByUtility = await loadPrices(utilities, readingsByUtility);
      set({ utilities, readingsByUtility, pricesByUtility, isLoading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to switch location';
      set({ isLoading: false, error: message });
    }
  },

  addLocation: async (input) => {
    const location = await createLocation(input);
    await get().hydrate();
    return location;
  },

  editLocation: async (id, input) => {
    const location = await updateLocation(id, input);
    await get().hydrate();
    return location;
  },

  removeLocation: async (id) => {
    const ok = await deleteLocation(id);
    await get().hydrate();
    return ok;
  },

  addUtility: async (input) => {
    const utility = await createUtility(input);
    // Mirror the seed: every utility starts with a price row (0) so the price header is editable.
    await createPriceHistory({
      utility_id: utility.id,
      price: 0,
      effective_from: format(new Date(), 'yyyy-MM-dd'),
    });
    await get().refreshUtilitiesForLocation(input.location_id);
    return utility;
  },

  editUtility: async (id, input) => {
    const utility = await updateUtility(id, input);
    const activeLocationId = get().activeLocationId;
    if (activeLocationId) {
      await get().refreshUtilitiesForLocation(activeLocationId);
    }
    return utility;
  },

  removeUtility: async (id) => {
    // Cancel the OS notification before the row (and its reminder) is cascade-deleted.
    try {
      const reminder = await getReminder(id);
      await cancelUtilityReminder(id, reminder?.notification_id);
    } catch {
      // Notification cleanup is best-effort; the DB delete must still proceed.
    }
    const ok = await deleteUtility(id);
    const activeLocationId = get().activeLocationId;
    if (activeLocationId) {
      await get().refreshUtilitiesForLocation(activeLocationId);
    }
    return ok;
  },

  setUtilityPrice: async (utilityId, price, effectiveFrom) => {
    await updateUtilityPrice(utilityId, price, effectiveFrom);
    const current = await resolvePrice(utilityId, today(), get().readingsByUtility[utilityId]);
    set((state) => ({ pricesByUtility: { ...state.pricesByUtility, [utilityId]: current } }));
  },

  addReading: async (input) => {
    const price =
      input.price ??
      (await resolvePrice(input.utility_id, input.reading_date, get().readingsByUtility[input.utility_id]));
    const reading = await createReading({ ...input, price });
    await get().refreshReadingsForUtility(input.utility_id);
    return reading;
  },

  editReading: async (id, input) => {
    const existing = get().readingsByUtility;
    const utilityId = Object.keys(existing).find((uid) =>
      existing[uid]?.some((r) => r.id === id),
    );
    const oldPhoto = utilityId ? existing[utilityId]?.find((r) => r.id === id)?.photo_path : undefined;
    const reading = await updateReading(id, input);
    // Replaced or removed photo: drop the old file so it doesn't linger on disk.
    if (reading && input.photo_path !== undefined && oldPhoto && oldPhoto !== input.photo_path) {
      deleteMeterPhoto(oldPhoto);
    }
    if (utilityId) {
      await get().refreshReadingsForUtility(utilityId);
    }
    return reading;
  },

  removeReading: async (id, utilityId) => {
    const photoPath = get().readingsByUtility[utilityId]?.find((r) => r.id === id)?.photo_path;
    const ok = await deleteReading(id);
    if (ok) {
      deleteMeterPhoto(photoPath);
    }
    await get().refreshReadingsForUtility(utilityId);
    return ok;
  },

  refreshReadingsForUtility: async (utilityId) => {
    const readings = await getReadingsWithConsumption(utilityId);
    set((state) => ({
      readingsByUtility: {
        ...state.readingsByUtility,
        [utilityId]: readings,
      },
    }));
  },

  refreshUtilitiesForLocation: async (locationId) => {
    const utilities = await listUtilities(locationId);
    const readingsByUtility = await loadReadingsForUtilities(utilities);
    const pricesByUtility = await loadPrices(utilities, readingsByUtility);
    set({ utilities, readingsByUtility, pricesByUtility });
  },
}));
