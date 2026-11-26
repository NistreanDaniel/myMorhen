import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { WeatherCard } from '@/components/overview';
import { Card, SegmentedControl, Text } from '@/components/ui';
import { useGasEstimation } from '@/hooks/useGasEstimation';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useWeatherStore } from '@/store/useWeatherStore';
import { useTheme } from '@/theme';
import type { ReadingWithConsumption, Utility } from '@/types';
import { monthLabelLong } from '@/utils/analysis';
import { groupByMonth } from '@/utils/calculations';
import { formatCurrency, formatNumber } from '@/utils/formatters';
import { buildUtilityTrend, dailyAverage, type TrendMetric } from '@/utils/utilityAnalysis';

import { GasTemperatureChart } from './GasTemperatureChart';
import { UtilityTrendChart } from './UtilityTrendChart';

const METRICS = [
  { id: 'consumption', label: 'Consum' },
  { id: 'cost', label: 'Cost' },
] as const;

type Props = {
  utility: Utility;
  readings: ReadingWithConsumption[];
};

/** Drill-down for one utility: trend vs last year, key figures and — for gas — the temperature link. */
export function UtilityAnalysisSection({ utility, readings }: Props) {
  const { spacing, tintFor } = useTheme();
  const currency = useSettingsStore((s) => s.currency);
  const observedDays = useWeatherStore((s) => s.observedDays);
  const { estimation } = useGasEstimation();
  const [metric, setMetric] = useState<TrendMetric>('consumption');
  const color = tintFor(utility).solid;
  const isGas = utility.kind === 'gas';

  const monthly = useMemo(() => groupByMonth(readings), [readings]);
  const trend = useMemo(() => buildUtilityTrend(monthly, metric), [monthly, metric]);
  const consumptionTrend = useMemo(() => buildUtilityTrend(monthly, 'consumption'), [monthly]);
  const perDay = useMemo(() => dailyAverage(readings), [readings]);

  const fmt = (v: number) =>
    metric === 'cost' ? formatCurrency(v, currency) : `${formatNumber(v, v < 10 ? 2 : 0)} ${utility.unit}`;

  if (monthly.length === 0) {
    return (
      <Card style={{ marginHorizontal: spacing.lg }}>
        <Text variant="subhead" color="secondary">
          Graficul apare după a doua citire.
        </Text>
      </Card>
    );
  }

  return (
    <View style={{ gap: spacing.md, marginHorizontal: spacing.lg }}>
      <Card>
        <View style={{ marginBottom: spacing.md }}>
          <SegmentedControl options={METRICS} value={metric} onChange={setMetric} />
        </View>
        <UtilityTrendChart trend={trend} color={color} formatValue={fmt} />

        <View style={[styles.figures, { marginTop: spacing.lg }]}>
          <Figure label="Medie / lună" value={fmt(trend.avgPerMonth)} />
          <Figure
            label="Medie / zi"
            value={perDay != null ? `${formatNumber(perDay, perDay < 10 ? 2 : 1)} ${utility.unit}` : '—'}
          />
          <Figure label="Cea mai mare" value={trend.peak ? monthLabelLong(trend.peak.monthKey) : '—'} />
        </View>
      </Card>

      {isGas ? (
        <Card>
          <Text variant="headline" style={{ marginBottom: spacing.md }}>
            Gaz și temperatură
          </Text>
          <GasTemperatureChart trend={consumptionTrend} observedDays={observedDays} color={color} />
          {estimation && estimation.source === 'calibrated' ? (
            <Text variant="footnote" color="secondary" style={{ marginTop: spacing.md }}>
              Casa ta folosește ~{formatNumber(estimation.perHdd, 2)} m³ pentru fiecare grad sub 18°C, pe zi, plus ~
              {formatNumber(estimation.basePerDay, 2)} m³/zi pentru gătit și apă caldă.
            </Text>
          ) : null}
        </Card>
      ) : null}

      {isGas ? <WeatherCard /> : null}
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <Text variant="caption1" color="tertiary">
        {label}
      </Text>
      <Text variant="headline" tabular numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  figures: { flexDirection: 'row', gap: 12 },
  figure: { flex: 1, gap: 2 },
});
