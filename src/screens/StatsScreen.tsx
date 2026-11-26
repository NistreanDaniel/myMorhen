import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CostBreakdown } from '@/components/stats/CostBreakdown';
import { InsightsCard } from '@/components/stats/InsightsCard';
import { MonthlyCostChart } from '@/components/stats/MonthlyCostChart';
import { StaggeredEnter } from '@/components/overview';
import { Button, Card, SegmentedControl, StatValue, Text } from '@/components/ui';
import { useActiveLocation } from '@/hooks/useActiveLocation';
import { useAnalysisData } from '@/hooks/useAnalysisData';
import { useRootNavigation } from '@/navigation/hooks';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useWeatherStore } from '@/store/useWeatherStore';
import { useTheme } from '@/theme';
import type { AnalysisPeriod } from '@/utils/analysis';
import { formatCurrency } from '@/utils/formatters';

const PERIODS = [
  { id: '6', label: '6 luni' },
  { id: '12', label: '12 luni' },
  { id: 'year', label: 'Anul' },
  { id: 'all', label: 'Tot' },
] as const satisfies readonly { id: AnalysisPeriod; label: string }[];

const PERIOD_CAPTION: Record<AnalysisPeriod, string> = {
  '6': 'Ultimele 6 luni',
  '12': 'Ultimele 12 luni',
  year: 'Anul acesta',
  all: 'De la prima citire',
};

/** Analiză: Cât plătesc? → Unde se duc banii? → Ce s-a schimbat? Tap a utility to drill down. */
export function StatsScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const currency = useSettingsStore((s) => s.currency);
  const { activeLocation } = useActiveLocation();
  const loadWeather = useWeatherStore((s) => s.loadWeather);
  const [period, setPeriod] = useState<AnalysisPeriod>('12');
  const data = useAnalysisData(period);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const lat = activeLocation?.latitude ?? null;
  const lng = activeLocation?.longitude ?? null;
  useEffect(() => {
    if (lat != null && lng != null) {
      void loadWeather(lat, lng);
    }
  }, [lat, lng, loadWeather]);

  // Default the month detail to the latest month with data; keep a valid selection on period change.
  const latestWithData = [...data.months].reverse().find((m) => m.total > 0)?.monthKey ?? null;
  const effectiveSelected =
    selectedKey && data.months.some((m) => m.monthKey === selectedKey) ? selectedKey : latestWithData;

  const openUtility = (utilityId: string) => navigation.navigate('UtilityDetail', { utilityId });

  if (!data.hasData) {
    const first = data.utilities[0];
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]} edges={['left', 'right']}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg }} contentInsetAdjustmentBehavior="automatic">
          <Card>
            <Text variant="title3">Analiza apare după a doua citire</Text>
            <Text variant="subhead" color="secondary" style={{ marginTop: spacing.xs, marginBottom: spacing.lg }}>
              Consumul se calculează ca diferență între două citiri. Adaugă încă o citire și revino aici.
            </Text>
            {first ? (
              <Button
                label="Adaugă citire"
                icon="camera"
                onPress={() => navigation.navigate('ReadingCapture', { utilityId: first.id })}
              />
            ) : null}
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl * 2, gap: spacing.md }}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        <SegmentedControl
          options={PERIODS}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setSelectedKey(null);
          }}
        />

        <StaggeredEnter index={0}>
          <View style={{ paddingHorizontal: spacing.xs, paddingVertical: spacing.sm }}>
            <StatValue
              caption={PERIOD_CAPTION[period]}
              value={formatCurrency(data.total, currency)}
              deltaPercent={data.deltaPercent}
              deltaLabel={data.deltaPercent != null ? 'vs. aceleași luni anul trecut' : undefined}
            />
            <Text variant="subhead" color="secondary" tabular style={{ marginTop: 2 }}>
              medie {formatCurrency(data.avgPerMonth, currency)} / lună
            </Text>
          </View>
        </StaggeredEnter>

        <StaggeredEnter index={1}>
          <Card>
            <Text variant="headline" style={{ marginBottom: spacing.md }}>
              Cost lunar
            </Text>
            <MonthlyCostChart
              months={data.months}
              utilities={data.utilities}
              currency={currency}
              selectedKey={effectiveSelected}
              onSelect={setSelectedKey}
            />
          </Card>
        </StaggeredEnter>

        <StaggeredEnter index={2}>
          <Card>
            <Text variant="headline" style={{ marginBottom: spacing.md }}>
              Unde se duc banii
            </Text>
            <CostBreakdown rows={data.breakdown} currency={currency} onPressUtility={openUtility} />
          </Card>
        </StaggeredEnter>

        <StaggeredEnter index={3}>
          <InsightsCard
            insights={data.insights}
            onPressInsight={(ins) => {
              if (!ins.utilityId) {
                return;
              }
              // Missing price → straight to the price (and its tariff suggestion).
              if (ins.id.startsWith('price:')) {
                navigation.navigate('UtilitySettings', { utilityId: ins.utilityId });
              } else {
                openUtility(ins.utilityId);
              }
            }}
          />
        </StaggeredEnter>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
