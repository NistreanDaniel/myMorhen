import { useMemo } from 'react';

import { useAppStore } from '@/store/useAppStore';
import { useWeatherStore } from '@/store/useWeatherStore';
import type { MonthlyAggregate } from '@/types';
import { buildAnalysis, type AnalysisPeriod } from '@/utils/analysis';
import { groupByMonth } from '@/utils/calculations';
import { generateInsights } from '@/utils/insights';
import { monthlyAvgTemp } from '@/utils/utilityAnalysis';

export function useAnalysisData(period: AnalysisPeriod) {
  const utilities = useAppStore((s) => s.utilities);
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const observedDays = useWeatherStore((s) => s.observedDays);

  const monthlyByUtility = useMemo(() => {
    const out: Record<string, MonthlyAggregate[]> = {};
    for (const u of utilities) {
      out[u.id] = groupByMonth(readingsByUtility[u.id] ?? []);
    }
    return out;
  }, [utilities, readingsByUtility]);

  const monthlyTemps = useMemo(() => monthlyAvgTemp(observedDays), [observedDays]);

  return useMemo(() => {
    const analysis = buildAnalysis({ utilities, monthlyByUtility, period });
    const insights = generateInsights({ utilities, monthlyByUtility, analysis, monthlyTemps });
    return { ...analysis, insights, utilities };
  }, [utilities, monthlyByUtility, period, monthlyTemps]);
}
