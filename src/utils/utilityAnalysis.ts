/** Pure per-utility analysis (one unit at a time): year-over-year trend, averages, peak. */
import { differenceInCalendarDays, format, parseISO, subMonths } from 'date-fns';

import type { DailyWeather, MonthlyAggregate } from '@/types';

import { monthLabel } from './analysis';

export type TrendMetric = 'consumption' | 'cost';

export type TrendMonth = {
  monthKey: string;
  label: string;
  value: number;
  /** Same month one year earlier; null when there was no data. */
  lastYear: number | null;
};

export type UtilityTrend = {
  months: TrendMonth[];
  avgPerMonth: number;
  peak: TrendMonth | null;
  hasLastYear: boolean;
};

export function buildUtilityTrend(
  monthly: MonthlyAggregate[],
  metric: TrendMetric,
  now: Date = new Date(),
  count = 12,
): UtilityTrend {
  const byKey = new Map(monthly.map((m) => [m.monthKey, m]));
  const months: TrendMonth[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = subMonths(now, i);
    const key = format(d, 'yyyy-MM');
    const prevKey = format(subMonths(d, 12), 'yyyy-MM');
    const cur = byKey.get(key);
    const prev = byKey.get(prevKey);
    months.push({
      monthKey: key,
      label: monthLabel(key),
      value: cur ? Math.max(0, cur[metric]) : 0,
      lastYear: prev ? Math.max(0, prev[metric]) : null,
    });
  }
  const active = months.filter((m) => m.value > 0);
  const peak = active.reduce<TrendMonth | null>((b, m) => (!b || m.value > b.value ? m : b), null);
  return {
    months,
    avgPerMonth: active.length ? active.reduce((s, m) => s + m.value, 0) / active.length : 0,
    peak,
    hasLastYear: months.some((m) => m.lastYear != null),
  };
}

/** Average consumption per day between the first and last reading — robust to irregular reading dates. */
export function dailyAverage(readings: { value: number; reading_date: string }[]): number | null {
  if (readings.length < 2) {
    return null;
  }
  const sorted = [...readings].sort((a, b) => a.reading_date.localeCompare(b.reading_date));
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  const days = differenceInCalendarDays(parseISO(last.reading_date), parseISO(first.reading_date));
  const delta = last.value - first.value;
  if (days < 1 || delta < 0) {
    return null;
  }
  return delta / days;
}

/** Mean daily temperature per month key. */
export function monthlyAvgTemp(days: DailyWeather[]): Map<string, number> {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    const e = acc.get(key) ?? { sum: 0, n: 0 };
    e.sum += d.tempMean;
    e.n += 1;
    acc.set(key, e);
  }
  return new Map([...acc].map(([k, v]) => [k, v.sum / v.n]));
}
