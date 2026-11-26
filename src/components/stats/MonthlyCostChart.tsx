import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';

import { Text } from '@/components/ui';
import { sortForCapture } from '@/hooks/useReadingStatuses';
import { fontFamilies, useTheme } from '@/theme';
import type { AppCurrency, Utility } from '@/types';
import type { AnalysisMonth } from '@/utils/analysis';
import { monthLabelLong } from '@/utils/analysis';
import { compactNumber, niceMax, withAlpha } from '@/utils/chartFormat';
import { formatCurrency } from '@/utils/formatters';

type Props = {
  months: AnalysisMonth[];
  utilities: Utility[];
  currency: AppCurrency;
  selectedKey: string | null;
  onSelect: (monthKey: string) => void;
};

const Y_LABEL_WIDTH = 34;
const SECTIONS = 3;
const SEGMENT_GAP = 2;
const MAX_BAR = 26;
const MIN_BAR = 10;

/**
 * Monthly cost, one stacked bar per month, one segment per utility (fixed stacking order,
 * colours follow the utility). Tap a bar to see its exact split below — values are always
 * also shown as text, which the light-mode palette needs (some hues are < 3:1 on white).
 */
export function MonthlyCostChart({ months, utilities, currency, selectedKey, onSelect }: Props) {
  const { colors, tintFor } = useTheme();
  const [width, setWidth] = useState(0);

  const ordered = useMemo(() => sortForCapture(utilities.map((utility) => ({ utility }))).map((x) => x.utility), [utilities]);
  const present = useMemo(
    () => ordered.filter((u) => months.some((m) => (m.byUtility.find((b) => b.utilityId === u.id)?.cost ?? 0) > 0)),
    [ordered, months],
  );

  const n = months.length;
  const plotWidth = Math.max(0, width - Y_LABEL_WIDTH);
  const slot = n > 0 ? plotWidth / n : 0;
  const scrolls = slot < MIN_BAR + 6;
  const barWidth = scrolls ? MIN_BAR + 4 : Math.min(MAX_BAR, Math.max(MIN_BAR, slot * 0.6));
  const spacing = scrolls ? 10 : Math.max(4, slot - barWidth);
  const maxValue = niceMax(Math.max(0, ...months.map((m) => m.total)), SECTIONS);
  const anySelected = selectedKey != null;

  const stackData = months.map((m) => {
    const dim = anySelected && m.monthKey !== selectedKey;
    const stacks = present
      .map((u) => ({ u, cost: m.byUtility.find((b) => b.utilityId === u.id)?.cost ?? 0 }))
      .filter((x) => x.cost > 0)
      .map((x, i) => ({
        value: x.cost,
        color: dim ? withAlpha(tintFor(x.u).solid, 0.35) : tintFor(x.u).solid,
        marginBottom: i === 0 ? 0 : SEGMENT_GAP,
      }));
    return {
      stacks: stacks.length ? stacks : [{ value: 0, color: 'transparent' }],
      label: m.label,
      onPress: () => {
        void Haptics.selectionAsync();
        onSelect(m.monthKey);
      },
    };
  });

  const selected = months.find((m) => m.monthKey === selectedKey) ?? null;

  return (
    <View>
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={styles.chartBox}>
        {width > 0 && n > 0 ? (
          <BarChart
            stackData={stackData}
            width={plotWidth}
            height={170}
            barWidth={barWidth}
            spacing={spacing}
            initialSpacing={scrolls ? 8 : spacing / 2}
            endSpacing={scrolls ? 8 : 0}
            maxValue={maxValue}
            noOfSections={SECTIONS}
            stackBorderTopLeftRadius={4}
            stackBorderTopRightRadius={4}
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
            rulesThickness={1}
            disableScroll={!scrolls}
            scrollToEnd={scrolls}
            isAnimated
            animationDuration={400}
          />
        ) : null}
      </View>

      {present.length >= 2 ? (
        <View style={styles.legend} accessibilityRole="summary">
          {present.map((u) => (
            <View key={u.id} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: tintFor(u).solid }]} />
              <Text variant="caption1" color="secondary">
                {u.name}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {selected ? (
        <View style={[styles.detail, { backgroundColor: colors.surfaceMuted }]} accessibilityLiveRegion="polite">
          <View style={styles.detailHead}>
            <Text variant="label" color="secondary">
              {monthLabelLong(selected.monthKey)}
            </Text>
            <Text variant="headline" tabular>
              {formatCurrency(selected.total, currency)}
            </Text>
          </View>
          <View style={styles.detailRow}>
            {present.map((u) => {
              const cost = selected.byUtility.find((b) => b.utilityId === u.id)?.cost ?? 0;
              if (cost <= 0) {
                return null;
              }
              return (
                <View key={u.id} style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: tintFor(u).solid }]} />
                  <Text variant="caption1" color="secondary">
                    {u.name}
                  </Text>
                  <Text variant="caption1" tabular>
                    {formatCurrency(cost, currency)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chartBox: { marginLeft: -8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  detail: { marginTop: 12, borderRadius: 14, padding: 12, gap: 8 },
  detailHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  detailRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 6 },
});
