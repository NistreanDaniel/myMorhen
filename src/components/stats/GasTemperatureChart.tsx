import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';

import { Text } from '@/components/ui';
import { fontFamilies, useTheme } from '@/theme';
import type { DailyWeather } from '@/types';
import { compactNumber, niceMax } from '@/utils/chartFormat';
import { formatNumber } from '@/utils/formatters';
import { monthlyAvgTemp, type UtilityTrend } from '@/utils/utilityAnalysis';

type Props = {
  trend: UtilityTrend;
  observedDays: DailyWeather[];
  color: string;
};

const Y_LABEL_WIDTH = 34;

/**
 * Gas m³ and outdoor temperature as two aligned small charts over the same months
 * (never one chart with two y-axes): colder months visibly line up with taller bars.
 */
export function GasTemperatureChart({ trend, observedDays, color }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const temps = useMemo(() => monthlyAvgTemp(observedDays), [observedDays]);

  const points = trend.months.map((m) => ({ ...m, temp: temps.get(m.monthKey) ?? null }));
  const hasTemps = points.filter((p) => p.temp != null).length >= 3;

  if (!hasTemps) {
    return (
      <Text variant="subhead" color="secondary">
        Setează orașul locației ca să vezi legătura dintre consum și temperatură.
      </Text>
    );
  }

  const n = points.length;
  const plotWidth = Math.max(0, width - Y_LABEL_WIDTH);
  const slot = n ? plotWidth / n : 0;
  const barWidth = Math.min(22, Math.max(8, slot * 0.58));
  const spacing = Math.max(4, slot - barWidth);
  const axisText = { color: colors.textTertiary, fontSize: 10, fontFamily: fontFamilies.medium };

  const tempValues = points.map((p) => p.temp ?? 0);
  const tMin = Math.floor(Math.min(...tempValues) / 5) * 5;
  const tMax = Math.ceil(Math.max(...tempValues) / 5) * 5;

  return (
    <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      <Text variant="caption1" color="secondary" style={styles.caption}>
        Consum (m³)
      </Text>
      <View style={styles.chartBox}>
        {width > 0 ? (
          <BarChart
            data={points.map((p) => ({ value: p.value, frontColor: color }))}
            width={plotWidth}
            height={110}
            barWidth={barWidth}
            spacing={spacing}
            initialSpacing={spacing / 2}
            endSpacing={0}
            maxValue={niceMax(Math.max(0, ...points.map((p) => p.value)), 2)}
            noOfSections={2}
            barBorderTopLeftRadius={4}
            barBorderTopRightRadius={4}
            yAxisLabelWidth={Y_LABEL_WIDTH}
            formatYLabel={(l) => compactNumber(Number(l))}
            yAxisTextStyle={axisText}
            hideAxesAndRules={false}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor={colors.border}
            rulesType="dashed"
            dashWidth={3}
            rulesColor={colors.border}
            xAxisLabelsHeight={0}
            disableScroll
          />
        ) : null}
      </View>

      <Text variant="caption1" color="secondary" style={[styles.caption, { marginTop: 12 }]}>
        Temperatură medie (°C)
      </Text>
      <View style={styles.chartBox}>
        {width > 0 ? (
          <LineChart
            data={points.map((p) => ({ value: (p.temp ?? 0) - tMin, label: p.label }))}
            width={plotWidth}
            height={80}
            initialSpacing={spacing / 2 + barWidth / 2}
            spacing={barWidth + spacing}
            endSpacing={0}
            maxValue={Math.max(5, tMax - tMin)}
            noOfSections={2}
            yAxisLabelWidth={Y_LABEL_WIDTH}
            yAxisLabelTexts={[`${tMin}°`, `${Math.round((tMin + tMax) / 2)}°`, `${tMax}°`]}
            yAxisTextStyle={axisText}
            xAxisLabelTextStyle={axisText}
            color={colors.brand}
            thickness={2}
            curved
            dataPointsColor={colors.brand}
            dataPointsRadius={3}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor={colors.border}
            rulesType="dashed"
            dashWidth={3}
            rulesColor={colors.border}
            disableScroll
          />
        ) : null}
      </View>
      <Text variant="caption1" color="tertiary" style={{ marginTop: 6 }}>
        Medie anuală {formatNumber(tempValues.reduce((s, v) => s + v, 0) / tempValues.length, 1)}°C
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chartBox: { marginLeft: -8 },
  caption: { marginBottom: 4 },
});
