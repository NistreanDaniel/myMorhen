import { format, subDays } from 'date-fns';
import { z } from 'zod';

import type { DailyWeather, GeoResult } from '@/types';

import { getCached, setCache } from './cache';

const geocodingResultSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string(),
        admin1: z.string().optional(),
      }),
    )
    .optional(),
});

const dailyWeatherSchema = z.object({
  time: z.array(z.string()),
  temperature_2m_mean: z.array(z.number().nullable()).optional(),
  temperature_2m_max: z.array(z.number().nullable()).optional(),
  temperature_2m_min: z.array(z.number().nullable()).optional(),
  weather_code: z.array(z.number().nullable()).optional(),
});

const forecastSchema = z.object({
  daily: dailyWeatherSchema,
  current: z
    .object({
      temperature_2m: z.number().optional(),
    })
    .optional(),
});

const historicalSchema = z.object({
  daily: dailyWeatherSchema,
});

export type ForecastResult = {
  currentTemp?: number;
  days: DailyWeather[];
};

function normalizeDaily(daily: z.infer<typeof dailyWeatherSchema>): DailyWeather[] {
  const days: DailyWeather[] = [];
  for (let i = 0; i < daily.time.length; i += 1) {
    const date = daily.time[i];
    if (!date) {
      continue;
    }
    const tempMean = daily.temperature_2m_mean?.[i];
    if (tempMean === null || tempMean === undefined) {
      continue;
    }
    days.push({
      date,
      tempMean,
      tempMax: daily.temperature_2m_max?.[i] ?? undefined,
      tempMin: daily.temperature_2m_min?.[i] ?? undefined,
      weatherCode: daily.weather_code?.[i] ?? undefined,
    });
  }
  return days;
}

export async function fetchCoordinates(city: string, forceRefresh = false): Promise<GeoResult[]> {
  const normalized = city.trim().toLowerCase();
  const cacheKey = `geo:${normalized}`;

  if (!forceRefresh) {
    const cached = await getCached<GeoResult[]>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.searchParams.set('name', city.trim());
  url.searchParams.set('count', '5');
  url.searchParams.set('language', 'ro');

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Geocoding failed: ${response.status}`);
  }

  const json: unknown = await response.json();
  const parsed = geocodingResultSchema.parse(json);
  const results: GeoResult[] = (parsed.results ?? []).map((r) => ({
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    country: r.country,
    admin1: r.admin1 ?? null,
  }));

  await setCache(cacheKey, results);
  return results;
}

export async function fetchForecast(
  lat: number,
  lng: number,
  forceRefresh = false,
): Promise<ForecastResult> {
  const cacheKey = `weather:forecast:${lat.toFixed(4)}:${lng.toFixed(4)}`;

  if (!forceRefresh) {
    const cached = await getCached<ForecastResult>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lng));
  url.searchParams.set(
    'daily',
    'temperature_2m_mean,temperature_2m_max,temperature_2m_min,weather_code',
  );
  url.searchParams.set('forecast_days', '16');
  // The archive API lags ~5 days; past_days fills the gap up to today.
  url.searchParams.set('past_days', '14');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('current', 'temperature_2m');

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Forecast failed: ${response.status}`);
  }

  const json: unknown = await response.json();
  const parsed = forecastSchema.parse(json);
  const result: ForecastResult = {
    currentTemp: parsed.current?.temperature_2m,
    days: normalizeDaily(parsed.daily),
  };

  await setCache(cacheKey, result);
  return result;
}

export async function fetchHistorical(
  lat: number,
  lng: number,
  start: string,
  end: string,
  forceRefresh = false,
): Promise<DailyWeather[]> {
  const cacheKey = `weather:historical:${lat.toFixed(4)}:${lng.toFixed(4)}:${start}:${end}`;

  if (!forceRefresh) {
    const cached = await getCached<DailyWeather[]>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const url = new URL('https://archive-api.open-meteo.com/v1/archive');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lng));
  url.searchParams.set('start_date', start);
  url.searchParams.set('end_date', end);
  url.searchParams.set('daily', 'temperature_2m_mean');
  url.searchParams.set('timezone', 'auto');

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Historical weather failed: ${response.status}`);
  }

  const json: unknown = await response.json();
  const parsed = historicalSchema.parse(json);
  const days = normalizeDaily(parsed.daily);

  await setCache(cacheKey, days);
  return days;
}

export function defaultHistoricalRange(): { start: string; end: string } {
  // 3 years: enough for per-day climatology and for calibrating on past reading intervals.
  const end = subDays(new Date(), 1);
  const start = subDays(end, 3 * 365);
  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
  };
}
