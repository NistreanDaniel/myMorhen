import type { MonthlyAggregate, ReadingWithConsumption } from '@/types';

import { getMonthKey } from './dates';

export function groupByMonth(readings: ReadingWithConsumption[]): MonthlyAggregate[] {
  const map = new Map<string, MonthlyAggregate>();

  for (const reading of readings) {
    if (reading.consumption === null || reading.cost === null) {
      continue;
    }
    const monthKey = getMonthKey(reading.reading_date);
    const existing = map.get(monthKey);
    if (existing) {
      existing.consumption += reading.consumption;
      existing.cost += reading.cost;
      existing.readingCount += 1;
    } else {
      map.set(monthKey, {
        monthKey,
        consumption: reading.consumption,
        cost: reading.cost,
        readingCount: 1,
      });
    }
  }

  return [...map.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

export function estimateNextBill(monthlyAggregates: MonthlyAggregate[]): number {
  if (monthlyAggregates.length === 0) {
    return 0;
  }

  const sorted = [...monthlyAggregates].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  const recent = sorted.slice(0, 3);
  if (recent.length === 0) {
    return 0;
  }

  const total = recent.reduce((sum, m) => sum + m.cost, 0);
  return total / recent.length;
}

export type AnomalyResult = {
  isAnomaly: boolean;
  percentChange: number | null;
  direction: 'up' | 'down' | 'flat';
};

export function detectAnomaly(monthlyAggregates: MonthlyAggregate[]): AnomalyResult {
  const sorted = [...monthlyAggregates].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  if (sorted.length < 2) {
    return { isAnomaly: false, percentChange: null, direction: 'flat' };
  }

  const latest = sorted[0];
  const previous = sorted.slice(1, 4);
  if (!latest || previous.length === 0) {
    return { isAnomaly: false, percentChange: null, direction: 'flat' };
  }

  const avgPrevious = previous.reduce((sum, m) => sum + m.cost, 0) / previous.length;
  if (avgPrevious === 0) {
    return { isAnomaly: false, percentChange: null, direction: 'flat' };
  }

  const percentChange = ((latest.cost - avgPrevious) / avgPrevious) * 100;
  const absChange = Math.abs(percentChange);

  let direction: AnomalyResult['direction'] = 'flat';
  if (absChange >= 5) {
    direction = percentChange > 0 ? 'up' : 'down';
  }

  return {
    isAnomaly: percentChange > 50,
    percentChange,
    direction,
  };
}
