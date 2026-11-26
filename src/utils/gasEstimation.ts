/**
 * Gas forecast for the period "last reading → next reading".
 *
 * Model (per household, fitted on the real intervals between gas readings):
 *     consumption ≈ a · days + b · HDD
 * where `a` is the base load (cooking, hot water — m³/day) and `b` the heating load (m³ per
 * heating degree-day). The period's daily temperatures come from observed weather for past days,
 * the 16-day forecast, and climatology (same calendar days in previous years) beyond that.
 *
 * Everything here is pure — no React, no I/O — so it can be unit-tested with fixed dates.
 */
import { addDays, addMonths, differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';

import type { ConfidenceLevel, DailyWeather, GasEstimation } from '@/types';

/** Base temperature for heating degree-days (°C). */
export const HDD_BASE_TEMP = 18;
/** Fallback heating load when the household has no usable history (m³ per HDD). */
export const GENERIC_GAS_COEFFICIENT = 0.12;
/** Fallback base load when there is no history (m³/day — cooking + some hot water). */
export const GENERIC_BASE_PER_DAY = 0.3;
const CLIMATE_WINDOW_DAYS = 3;
const MIN_INTERVAL_COVERAGE = 0.8;
const DATE_FMT = 'yyyy-MM-dd';

export function calculateHDD(tempMean: number): number {
  return Math.max(0, HDD_BASE_TEMP - tempMean);
}

export type DaySource = 'observed' | 'forecast' | 'climate';
export type PeriodDay = { date: string; tempMean: number; source: DaySource };

function toKey(d: Date): string {
  return format(d, DATE_FMT);
}

function indexByDate(days: DailyWeather[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const d of days) {
    map.set(d.date, d.tempMean);
  }
  return map;
}

/** Mean temperature of the same calendar day (±window) across all years in `archive`. */
function climatologyFor(date: Date, archiveByMonthDay: Map<string, number[]>): number | null {
  const values: number[] = [];
  for (let off = -CLIMATE_WINDOW_DAYS; off <= CLIMATE_WINDOW_DAYS; off += 1) {
    const md = format(addDays(date, off), 'MM-dd');
    const list = archiveByMonthDay.get(md);
    if (list) {
      values.push(...list);
    }
  }
  if (values.length === 0) {
    return null;
  }
  return values.reduce((s, v) => s + v, 0) / values.length;
}

function groupByMonthDay(days: DailyWeather[]): Map<string, number[]> {
  const map = new Map<string, number[]>();
  for (const d of days) {
    const md = d.date.slice(5);
    const list = map.get(md);
    if (list) {
      list.push(d.tempMean);
    } else {
      map.set(md, [d.tempMean]);
    }
  }
  return map;
}

/**
 * One temperature per day in [start, end): observed for the past, forecast where available,
 * climatology otherwise. Days with no data at all are omitted.
 */
export function buildPeriodTemperatures(input: {
  start: Date;
  end: Date;
  observed: DailyWeather[];
  forecast: DailyWeather[];
  today?: Date;
}): PeriodDay[] {
  const today = startOfDay(input.today ?? new Date());
  const observed = indexByDate(input.observed);
  const forecast = indexByDate(input.forecast);
  const climate = groupByMonthDay(input.observed);
  const out: PeriodDay[] = [];

  for (let d = startOfDay(input.start); d < startOfDay(input.end); d = addDays(d, 1)) {
    const key = toKey(d);
    const past = d < today;
    const obs = observed.get(key);
    const fc = forecast.get(key);
    if (past && obs !== undefined) {
      out.push({ date: key, tempMean: obs, source: 'observed' });
    } else if (fc !== undefined) {
      out.push({ date: key, tempMean: fc, source: past ? 'observed' : 'forecast' });
    } else if (obs !== undefined) {
      out.push({ date: key, tempMean: obs, source: 'observed' });
    } else {
      const clim = climatologyFor(d, climate);
      if (clim !== null) {
        out.push({ date: key, tempMean: clim, source: 'climate' });
      }
    }
  }
  return out;
}

export type GasInterval = { days: number; hdd: number; consumption: number };

/** Builds calibration intervals from consecutive gas readings and observed weather. */
export function buildIntervals(
  readings: { value: number; reading_date: string }[],
  observed: DailyWeather[],
): GasInterval[] {
  const temps = indexByDate(observed);
  const sorted = [...readings].sort((a, b) => a.reading_date.localeCompare(b.reading_date));
  const intervals: GasInterval[] = [];

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1]!;
    const cur = sorted[i]!;
    const start = startOfDay(parseISO(prev.reading_date));
    const end = startOfDay(parseISO(cur.reading_date));
    const days = differenceInCalendarDays(end, start);
    const consumption = cur.value - prev.value;
    if (days <= 0 || consumption < 0) {
      continue;
    }
    let hdd = 0;
    let covered = 0;
    for (let d = start; d < end; d = addDays(d, 1)) {
      const t = temps.get(toKey(d));
      if (t !== undefined) {
        hdd += calculateHDD(t);
        covered += 1;
      }
    }
    if (covered / days < MIN_INTERVAL_COVERAGE) {
      continue;
    }
    intervals.push({ days, hdd: (hdd * days) / covered, consumption });
  }
  return intervals;
}

export type GasModel = {
  basePerDay: number;
  perHdd: number;
  /** Standard deviation of residuals (m³ per interval), null with too few points. */
  residualStd: number | null;
  intervalsUsed: number;
  source: 'calibrated' | 'generic';
};

/** Non-negative least squares for consumption = a·days + b·hdd (2 parameters, no intercept). */
export function fitGasModel(intervals: GasInterval[]): GasModel {
  const n = intervals.length;
  if (n === 0) {
    return {
      basePerDay: GENERIC_BASE_PER_DAY,
      perHdd: GENERIC_GAS_COEFFICIENT,
      residualStd: null,
      intervalsUsed: 0,
      source: 'generic',
    };
  }

  let a: number;
  let b: number;

  const sDD = intervals.reduce((s, x) => s + x.days * x.days, 0);
  const sHH = intervals.reduce((s, x) => s + x.hdd * x.hdd, 0);
  const sDH = intervals.reduce((s, x) => s + x.days * x.hdd, 0);
  const sCD = intervals.reduce((s, x) => s + x.consumption * x.days, 0);
  const sCH = intervals.reduce((s, x) => s + x.consumption * x.hdd, 0);
  const det = sDD * sHH - sDH * sDH;

  if (n >= 3 && Math.abs(det) > 1e-6) {
    a = (sCD * sHH - sCH * sDH) / det;
    b = (sCH * sDD - sCD * sDH) / det;
    if (a < 0) {
      a = 0;
      b = sHH > 0 ? sCH / sHH : 0;
    }
    if (b < 0) {
      b = 0;
      a = sDD > 0 ? sCD / sDD : 0;
    }
  } else {
    // Few points: base load from the mildest interval, heating load from the rest.
    const mildest = [...intervals].sort((x, y) => x.hdd / x.days - y.hdd / y.days)[0]!;
    const mildIsSummer = mildest.hdd / mildest.days < 2;
    a = mildIsSummer ? mildest.consumption / mildest.days : GENERIC_BASE_PER_DAY;
    const heating = intervals.filter((x) => x.hdd > 0);
    const totalHdd = heating.reduce((s, x) => s + x.hdd, 0);
    const excess = heating.reduce((s, x) => s + Math.max(0, x.consumption - a * x.days), 0);
    b = totalHdd > 0 ? excess / totalHdd : GENERIC_GAS_COEFFICIENT;
  }

  let residualStd: number | null = null;
  if (n >= 3) {
    const sse = intervals.reduce((s, x) => s + (x.consumption - (a * x.days + b * x.hdd)) ** 2, 0);
    residualStd = Math.sqrt(sse / Math.max(1, n - 2));
  }

  return { basePerDay: a, perHdd: b, residualStd, intervalsUsed: n, source: 'calibrated' };
}

/** End of the forecast period: next reminder, else median reading interval, else +1 month. */
export function resolvePeriodEnd(
  start: Date,
  nextReminder: Date | null,
  readingDates: string[],
  today: Date = new Date(),
): Date {
  let end: Date;
  if (nextReminder) {
    end = startOfDay(nextReminder);
  } else {
    const sorted = [...readingDates].sort();
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i += 1) {
      const g = differenceInCalendarDays(parseISO(sorted[i]!), parseISO(sorted[i - 1]!));
      if (g >= 7 && g <= 92) {
        gaps.push(g);
      }
    }
    gaps.sort((x, y) => x - y);
    const median = gaps.length ? gaps[Math.floor(gaps.length / 2)]! : null;
    end = median ? addDays(start, median) : addMonths(start, 1);
  }
  const tomorrow = addDays(startOfDay(today), 1);
  return end < tomorrow ? tomorrow : end;
}

function confidenceFor(model: GasModel, climateShare: number): ConfidenceLevel {
  if (model.source === 'generic' || model.intervalsUsed < 2) {
    return 'low';
  }
  if (model.intervalsUsed >= 6 && climateShare < 0.5) {
    return 'high';
  }
  return model.intervalsUsed >= 3 ? 'medium' : 'low';
}

export type EstimateGasForPeriodInput = {
  readings: { value: number; reading_date: string }[];
  observed: DailyWeather[];
  forecast: DailyWeather[];
  nextReminder: Date | null;
  gasPrice: number;
  today?: Date;
};

export function estimateGasForPeriod(input: EstimateGasForPeriodInput): GasEstimation | null {
  const today = startOfDay(input.today ?? new Date());
  const sorted = [...input.readings].sort((a, b) => a.reading_date.localeCompare(b.reading_date));
  const last = sorted[sorted.length - 1];
  const start = last ? startOfDay(parseISO(last.reading_date)) : today;
  const end = resolvePeriodEnd(start, input.nextReminder, sorted.map((r) => r.reading_date), today);

  const days = buildPeriodTemperatures({
    start,
    end,
    observed: input.observed,
    forecast: input.forecast,
    today,
  });
  const totalDays = differenceInCalendarDays(end, start);
  if (totalDays <= 0 || days.length === 0) {
    return null;
  }

  // Scale for days with no temperature at all (rare: no archive yet).
  const coverage = days.length / totalDays;
  const hdd = days.reduce((s, d) => s + calculateHDD(d.tempMean), 0) / coverage;
  const avgTemp = days.reduce((s, d) => s + d.tempMean, 0) / days.length;
  const daysBySource = { observed: 0, forecast: 0, climate: 0 };
  for (const d of days) {
    daysBySource[d.source] += 1;
  }

  const model = fitGasModel(buildIntervals(sorted, input.observed));
  const estimatedM3 = Math.max(0, model.basePerDay * totalDays + model.perHdd * hdd);

  const climateShare = daysBySource.climate / days.length;
  // Uncertainty: model residuals (scaled to period length) plus extra spread for climatology days.
  const relFloor = model.source === 'generic' ? 0.3 : 0.1 + 0.15 * climateShare;
  const spread = Math.max(estimatedM3 * relFloor, model.residualStd ?? 0);

  return {
    periodStart: toKey(start),
    periodEnd: toKey(end),
    days: totalDays,
    estimatedM3,
    lowM3: Math.max(0, estimatedM3 - spread),
    highM3: estimatedM3 + spread,
    estimatedCost: estimatedM3 * input.gasPrice,
    avgTemp,
    hdd,
    daysBySource,
    basePerDay: model.basePerDay,
    perHdd: model.perHdd,
    intervalsUsed: model.intervalsUsed,
    confidence: confidenceFor(model, climateShare),
    source: model.source,
    isHeatingSeason: hdd / totalDays >= 3,
  };
}
