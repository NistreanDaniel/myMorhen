import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

import { Text } from '@/components/ui';
import { fontFamilies, useTheme } from '@/theme';
import { monthLabelLong } from '@/utils/analysis';
import { compactNumber, niceMax, withAlpha } from '@/utils/chartFormat';
import type { UtilityTrend } from '@/utils/utilityAnalysis';

type Props = {
  trend: UtilityTrend;
  color: string;
  /** Formats a value with its unit/currency for the detail row. */
  formatValue: (v: number) => string;
};

const Y_LABEL_WIDTH = 34;
const SECTIONS = 3;

/** Longest run of consecutive months that have last-year data — the line is drawn only there. */
function lastYearRun(trend: UtilityTrend): { start: number; end: number } | null {
  let bestStart = -1;
  let bestEnd = -1;
  let start = -1;
  trend.months.forEach((m, i) => {
    if (m.lastYear == null) {
      start = -1;
      return;
    }
    if (start < 0) {
      start = i;
    }
    if (i - start > bestEnd - bestStart) {
      bestStart = start;
      bestEnd = i;
    }
  });
  return bestEnd > bestStart ? { start: bestStart, end: bestEnd } : null;
}

/** This year's months as bars, the same months last year as a dashed line — one unit, one axis. */
export function UtilityTrendChart({ trend, color, formatValue }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const latest = [...trend.months].reverse().find((m) => m.value > 0)?.monthKey ?? null;
  const [selected, setSelected] = useState<string | null>(null);
  const sel = trend.months.find((m) => m.monthKey === (selected ?? latest)) ?? null;

  const n = trend.months.length;
  const plotWidth = Math.max(0, width - Y_LABEL_WIDTH);
  const slot = n ? plotWidth / n : 0;
  const barWidth = Math.min(22, Math.max(8, slot * 0.58));
  const spacing = Math.max(4, slot - barWidth);
  const run = lastYearRun(trend);
  const maxValue = niceMax(
    Math.max(0, ...trend.months.map((m) => Math.max(m.value, m.lastYear ?? 0))),
    SECTIONS,
  );

  const data = trend.months.map((m) => ({
    value: m.value,
    label: m.label,
    frontColor: sel && m.monthKey !== sel.monthKey ? withAlpha(color, 0.4) : color,
    onPress: () => {
      void Haptics.selectionAsync();
      setSelected(m.monthKey);
    },
  }));
  const lineData = trend.months.map((m) => ({ value: m.lastYear ?? 0 }));

  const thisYear = trend.months[n - 1]?.monthKey.slice(0, 4);
  const delta =
    sel && sel.lastYear != null && sel.lastYear > 0 && sel.value > 0
      ? ((sel.value - sel.lastYear) / sel.lastYear) * 100
      : null;

  return (
    <View>
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={styles.chartBox}>
        {width > 0 ? (
          <BarChart
            data={data}
            width={plotWidth}
            height={160}
            barWidth={barWidth}
            spacing={spacing}
            initialSpacing={spacing / 2}
            endSpacing={0}
            maxValue={maxValue}
            noOfSections={SECTIONS}
            barBorderTopLeftRadius={4}
            barBorderTopRightRadius={4}
            yAxisLabelWidth={Y_LABEL_WIDTH}
            formatYLabel={(l) => compactNumber(Number(l))}
            yAxisTextStyle={{ color: colors.textTertiary, fontSize: 10, fontFamily: fontFamilies.medium }}
            xAxisLabelTextStyle={{ color: colors.textTertiary, fontSize: 10, fontFamily: fontFamilies.medium }}
            yAxisThickness={0}
            xAxisThickness={1}
            xAxisColor={colors.border}
            rulesType="dashed"
            dashWidth={3}
            rulesColor={colors.border}
            disableScroll
            isAnimated
            animationDuration={400}
            showLine={run != null}
            lineData={lineData}
            lineConfig={{
              color: colors.textSecondary,
              thickness: 2,
              strokeDashArray: [4, 4],
              curved: true,
              dataPointsRadius: 3,
              dataPointsColor: colors.textSecondary,
              initialSpacing: spacing / 2 + barWidth / 2,
              spacing: barWidth + spacing,
              startIndex: run?.start,
              endIndex: run?.end,
              isAnimated: true,
            }}
          />
        ) : null}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: color }]} />
          <Text variant="caption1" color="secondary">
            {thisYear}
          </Text>
        </View>
        {run ? (
          <View style={styles.legendItem}>
            <View style={[styles.dash, { borderColor: colors.textSecondary }]} />
            <Text variant="caption1" color="secondary">
              {Number(thisYear) - 1}
            </Text>
          </View>
        ) : null}
      </View>

      {sel ? (
        <View style={[styles.detail, { backgroundColor: colors.surfaceMuted }]} accessibilityLiveRegion="polite">
          <Text variant="label" color="secondary">
            {monthLabelLong(sel.monthKey)}
          </Text>
          <Text variant="headline" tabular>
            {formatValue(sel.value)}
          </Text>
          {sel.lastYear != null ? (
            <Text variant="caption1" color="secondary" tabular>
              anul trecut {formatValue(sel.lastYear)}
              {delta != null ? ` · ${delta > 0 ? '+' : '−'}${Math.round(Math.abs(delta))}%` : ''}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chartBox: { marginLeft: -8 },
  legend: { flexDirection: 'row', gap: 16, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  dash: { width: 14, height: 0, borderTopWidth: 2, borderStyle: 'dashed' },
  detail: { marginTop: 12, borderRadius: 14, padding: 12, gap: 2 },
});
