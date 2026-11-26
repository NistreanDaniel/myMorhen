/**
 * Pure aggregation for the Analiză tab. All amounts on the overview are money (MDL) —
 * physical consumption is only compared within one utility (same unit).
 */
import { addMonths, format, parse, subMonths } from 'date-fns';

import type { MonthlyAggregate, Utility } from '@/types';

export type AnalysisPeriod = '6' | '12' | 'year' | 'all';

const MONTHS_RO = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Noi', 'Dec'];

export function monthLabel(monthKey: string): string {
  return MONTHS_RO[Number(monthKey.slice(5, 7)) - 1] ?? monthKey;
}

const MONTHS_RO_FULL = [
  'ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie',
  'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie',
];

/** "octombrie" */
export function monthNameFull(monthKey: string): string {
  return MONTHS_RO_FULL[Number(monthKey.slice(5, 7)) - 1] ?? monthKey;
}

export function monthLabelLong(monthKey: string): string {
  return `${monthLabel(monthKey)} ${monthKey.slice(0, 4)}`;
}

function monthRange(from: Date, count: number): string[] {
  return Array.from({ length: count }, (_, i) => format(addMonths(from, i), 'yyyy-MM'));
}

function keyToDate(key: string): Date {
  return parse(`${key}-01`, 'yyyy-MM-dd', new Date());
}

/**
 * Contiguous month keys for the period, plus the comparison months: the SAME months one year
 * earlier (gas is seasonal — comparing winter with the summer before it would be meaningless).
 */
export function periodMonthKeys(
  period: AnalysisPeriod,
  earliestDataMonth: string | null,
  now: Date = new Date(),
): { current: string[]; previous: string[] | null } {
  const thisMonth = keyToDate(format(now, 'yyyy-MM'));
  if (period === '6' || period === '12') {
    const n = Number(period);
    return {
      current: monthRange(subMonths(thisMonth, n - 1), n),
      previous: monthRange(subMonths(thisMonth, n - 1 + 12), n),
    };
  }
  if (period === 'year') {
    const n = thisMonth.getMonth() + 1;
    const jan = new Date(thisMonth.getFullYear(), 0, 1);
    return { current: monthRange(jan, n), previous: monthRange(subMonths(jan, 12), n) };
  }
  if (!earliestDataMonth) {
    return { current: monthRange(subMonths(thisMonth, 11), 12), previous: null };
  }
  const start = keyToDate(earliestDataMonth);
  const count = Math.max(1, (thisMonth.getFullYear() - start.getFullYear()) * 12 + thisMonth.getMonth() - start.getMonth() + 1);
  return { current: monthRange(start, count), previous: null };
}

export type AnalysisMonth = {
  monthKey: string;
  label: string;
  total: number;
  byUtility: { utilityId: string; cost: number }[];
};

export type BreakdownRow = {
  utility: Utility;
  cost: number;
  share: number;
  /** Change vs the same months last year (matched months only); null when not comparable. */
  deltaPercent: number | null;
};

export type AnalysisResult = {
  months: AnalysisMonth[];
  total: number;
  /** Average over months that have any cost (a new user's empty months don't drag it down). */
  avgPerMonth: number;
  deltaPercent: number | null;
  breakdown: BreakdownRow[];
  missingPrice: string[];
  hasData: boolean;
  peakMonth: AnalysisMonth | null;
};

/** Minimum months with data in both years before a year-over-year delta is shown. */
const MIN_MATCHED_MONTHS = 2;

function costByMonth(monthly: MonthlyAggregate[] | undefined): Map<string, MonthlyAggregate> {
  return new Map((monthly ?? []).map((m) => [m.monthKey, m]));
}

/** % change over month pairs (current[i], previous[i]) where both have cost. */
function matchedDelta(
  current: string[],
  previous: string[],
  costAt: (key: string) => number,
): number | null {
  let cur = 0;
  let prev = 0;
  let matched = 0;
  current.forEach((key, i) => {
    const prevKey = previous[i];
    const a = costAt(key);
    const b = prevKey ? costAt(prevKey) : 0;
    if (a > 0 && b > 0) {
      cur += a;
      prev += b;
      matched += 1;
    }
  });
  if (matched < MIN_MATCHED_MONTHS || prev <= 0) {
    return null;
  }
  return ((cur - prev) / prev) * 100;
}

export function buildAnalysis(input: {
  utilities: Utility[];
  monthlyByUtility: Record<string, MonthlyAggregate[]>;
  period: AnalysisPeriod;
  now?: Date;
}): AnalysisResult {
  const { utilities, monthlyByUtility, period } = input;
  const allKeys = Object.values(monthlyByUtility)
    .flat()
    .map((m) => m.monthKey)
    .sort();
  const { current, previous } = periodMonthKeys(period, allKeys[0] ?? null, input.now);
  const maps = new Map(utilities.map((u) => [u.id, costByMonth(monthlyByUtility[u.id])]));

  const months: AnalysisMonth[] = current.map((monthKey) => {
    const byUtility = utilities.map((u) => ({
      utilityId: u.id,
      cost: maps.get(u.id)?.get(monthKey)?.cost ?? 0,
    }));
    return { monthKey, label: monthLabel(monthKey), total: byUtility.reduce((s, x) => s + Math.max(0, x.cost), 0), byUtility };
  });

  const total = months.reduce((s, m) => s + m.total, 0);
  const activeCur = months.filter((m) => m.total > 0).length;
  const missingPrice: string[] = [];

  const breakdown: BreakdownRow[] = utilities.map((utility) => {
    const map = maps.get(utility.id)!;
    let cost = 0;
    let consumption = 0;
    for (const key of current) {
      const m = map.get(key);
      cost += Math.max(0, m?.cost ?? 0);
      consumption += Math.max(0, m?.consumption ?? 0);
    }
    if (consumption > 0 && cost <= 0) {
      missingPrice.push(utility.id);
    }
    return {
      utility,
      cost,
      share: total > 0 ? cost / total : 0,
      deltaPercent: previous ? matchedDelta(current, previous, (k) => map.get(k)?.cost ?? 0) : null,
    };
  });
  breakdown.sort((a, b) => b.cost - a.cost);

  const peakMonth = months.reduce<AnalysisMonth | null>((best, m) => (m.total > 0 && (!best || m.total > best.total) ? m : best), null);

  return {
    months,
    total,
    avgPerMonth: activeCur > 0 ? total / activeCur : 0,
    deltaPercent: previous
      ? matchedDelta(current, previous, (k) => utilities.reduce((s, u) => s + Math.max(0, maps.get(u.id)?.get(k)?.cost ?? 0), 0))
      : null,
    breakdown: breakdown.filter((b) => b.cost > 0 || missingPrice.includes(b.utility.id)),
    missingPrice,
    hasData: total > 0 || missingPrice.length > 0,
    peakMonth,
  };
}
