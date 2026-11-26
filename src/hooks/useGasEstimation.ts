import { useEffect, useMemo } from 'react';

import { useActiveLocation } from '@/hooks/useActiveLocation';
import { useReadingStatuses } from '@/hooks/useReadingStatuses';
import { useAppStore } from '@/store/useAppStore';
import { useWeatherStore } from '@/store/useWeatherStore';
import type { GasEstimation } from '@/types';
import { addDays, parseISO } from 'date-fns';

import { nextReminderDate, READING_WINDOW_DAYS } from '@/utils/dates';
import { estimateGasForPeriod } from '@/utils/gasEstimation';

/**
 * A reading taken up to READING_WINDOW_DAYS before the reminder counts for that cycle,
 * so the next reading is the first reminder after that window.
 */
function nextReminderAfterLastReading(
  reminder: { enabled: boolean; day_of_month: number; hour: number; minute?: number },
  lastDate: string | null,
): Date {
  const now = new Date();
  const from = lastDate ? addDays(parseISO(lastDate), READING_WINDOW_DAYS) : now;
  return nextReminderDate(reminder, from > now ? from : now);
}

/** Gas forecast from the last gas reading to the next one (next reminder, or the usual interval). */
export function useGasEstimation() {
  const { activeLocation, utilities } = useActiveLocation();
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const pricesByUtility = useAppStore((s) => s.pricesByUtility);
  const forecastDays = useWeatherStore((s) => s.forecastDays);
  const observedDays = useWeatherStore((s) => s.observedDays);
  const loadWeather = useWeatherStore((s) => s.loadWeather);
  const isWeatherLoading = useWeatherStore((s) => s.isLoading);
  const weatherError = useWeatherStore((s) => s.error);
  const { byId } = useReadingStatuses();

  const gasUtility = useMemo(() => utilities.find((u) => u.kind === 'gas') ?? null, [utilities]);
  const lat = activeLocation?.latitude ?? null;
  const lng = activeLocation?.longitude ?? null;

  useEffect(() => {
    if (lat != null && lng != null) {
      void loadWeather(lat, lng);
    }
  }, [lat, lng, loadWeather]);

  const gasPrice = gasUtility ? (pricesByUtility[gasUtility.id] ?? 0) : 0;
  const reminder = gasUtility ? byId.get(gasUtility.id)?.reminder : null;
  const readings = gasUtility ? readingsByUtility[gasUtility.id] : undefined;

  const lastDate = readings?.[readings.length - 1]?.reading_date ?? null;

  const estimation = useMemo((): GasEstimation | null => {
    if (!gasUtility || lat == null || lng == null || (observedDays.length === 0 && forecastDays.length === 0)) {
      return null;
    }
    return estimateGasForPeriod({
      readings: readings ?? [],
      observed: observedDays,
      forecast: forecastDays,
      nextReminder: reminder?.enabled ? nextReminderAfterLastReading(reminder, lastDate) : null,
      gasPrice,
    });
  }, [gasUtility, lat, lng, readings, observedDays, forecastDays, reminder, gasPrice, lastDate]);

  return {
    gasUtility,
    estimation,
    gasPrice,
    isWeatherLoading,
    weatherError,
    hasCoordinates: lat != null && lng != null,
  };
}
