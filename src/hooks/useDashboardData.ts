import { useMemo } from 'react';

import { useAppStore } from '@/store/useAppStore';
import type { MonthlyAggregate, Utility } from '@/types';
import { detectAnomaly, estimateNextBill, groupByMonth } from '@/utils/calculations';
import { getMonthKey } from '@/utils/dates';

export type UtilityDashboardSlice = {
  utilityId: string;
  utility: Utility;
  monthly: MonthlyAggregate[];
  anomaly: ReturnType<typeof detectAnomaly>;
};

export function useDashboardData() {
  const utilities = useAppStore((s) => s.utilities);
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const isLoading = useAppStore((s) => s.isLoading);

  return useMemo(() => {
    const currentMonthKey = getMonthKey(new Date());
    const utilitySlices: UtilityDashboardSlice[] = utilities.map((u) => {
      const readings = readingsByUtility[u.id] ?? [];
      const monthly = groupByMonth(readings);
      return {
        utilityId: u.id,
        utility: u,
        monthly,
        anomaly: detectAnomaly(monthly),
      };
    });

    const allMonthly = groupByMonth(
      Object.values(readingsByUtility).flat(),
    );

    const currentMonthCost = allMonthly.find((m) => m.monthKey === currentMonthKey)?.cost ?? 0;

    const sortedMonths = [...allMonthly].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    const previousMonthCost = sortedMonths.find((m) => m.monthKey !== currentMonthKey)?.cost ?? 0;

    let trendPercent = 0;
    if (previousMonthCost > 0) {
      trendPercent = ((currentMonthCost - previousMonthCost) / previousMonthCost) * 100;
    }

    const trendDirection: 'up' | 'down' | 'flat' =
      Math.abs(trendPercent) < 5 ? 'flat' : trendPercent > 0 ? 'up' : 'down';

    const nextBillEstimate = estimateNextBill(allMonthly);
    const overallAnomaly = detectAnomaly(allMonthly);

    return {
      isLoading,
      utilitySlices,
      currentMonthCost,
      previousMonthCost,
      trendPercent,
      trendDirection,
      nextBillEstimate,
      overallAnomaly,
      allMonthly,
    };
  }, [utilities, readingsByUtility, isLoading]);
}
