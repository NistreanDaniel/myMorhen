import { format } from 'date-fns';
import { create } from 'zustand';

import { defaultHistoricalRange, fetchCoordinates, fetchForecast, fetchHistorical } from '@/api/weather';
import type { DailyWeather, GeoResult } from '@/types';

type WeatherState = {
  /** Today and later. */
  forecastDays: DailyWeather[];
  /** Archive + the last ~14 days from the forecast API (the archive lags a few days). */
  observedDays: DailyWeather[];
  historicalDays: DailyWeather[];
  currentTemp: number | null;
  geoResults: GeoResult[];
  isLoading: boolean;
  error: string | null;
  lastLat: number | null;
  lastLng: number | null;
  searchCity: (query: string, forceRefresh?: boolean) => Promise<GeoResult[]>;
  loadWeather: (lat: number, lng: number, forceRefresh?: boolean) => Promise<void>;
  clearError: () => void;
};

export const useWeatherStore = create<WeatherState>((set) => ({
  forecastDays: [],
  observedDays: [],
  historicalDays: [],
  currentTemp: null,
  geoResults: [],
  isLoading: false,
  error: null,
  lastLat: null,
  lastLng: null,

  searchCity: async (query, forceRefresh = false) => {
    if (!query.trim()) {
      set({ geoResults: [] });
      return [];
    }
    set({ isLoading: true, error: null });
    try {
      const geoResults = await fetchCoordinates(query, forceRefresh);
      set({ geoResults, isLoading: false });
      return geoResults;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'City search failed';
      set({ isLoading: false, error: message });
      return [];
    }
  },

  loadWeather: async (lat, lng, forceRefresh = false) => {
    set({ isLoading: true, error: null });
    try {
      const { start, end } = defaultHistoricalRange();
      const [forecast, historical] = await Promise.all([
        fetchForecast(lat, lng, forceRefresh),
        fetchHistorical(lat, lng, start, end, forceRefresh),
      ]);

      const today = format(new Date(), 'yyyy-MM-dd');
      const recent = forecast.days.filter((d) => d.date < today);
      const archiveDates = new Set(historical.map((d) => d.date));
      const observedDays = [...historical, ...recent.filter((d) => !archiveDates.has(d.date))];

      set({
        forecastDays: forecast.days.filter((d) => d.date >= today),
        observedDays,
        currentTemp: forecast.currentTemp ?? null,
        historicalDays: historical,
        lastLat: lat,
        lastLng: lng,
        isLoading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Weather load failed';
      set({ isLoading: false, error: message });
    }
  },

  clearError: () => set({ error: null }),
}));
