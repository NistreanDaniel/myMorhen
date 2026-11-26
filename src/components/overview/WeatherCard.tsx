import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { useGasEstimation } from '@/hooks/useGasEstimation';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useWeatherStore } from '@/store/useWeatherStore';
import { useTheme } from '@/theme';
import { formatCurrency, formatDate, formatNumber } from '@/utils/formatters';

type Props = {
  onPress?: () => void;
};

/** Gas forecast for the period until the next reading, driven by the temperature outlook. */
export function WeatherCard({ onPress }: Props) {
  const { colors, spacing } = useTheme();
  const currency = useSettingsStore((s) => s.currency);
  const currentTemp = useWeatherStore((s) => s.currentTemp);
  const { estimation, gasPrice, hasCoordinates, isWeatherLoading } = useGasEstimation();

  const confidence =
    estimation?.confidence === 'high'
      ? { label: 'Încredere mare', tone: 'success' as const }
      : estimation?.confidence === 'medium'
        ? { label: 'Încredere medie', tone: 'warning' as const }
        : { label: 'Estimare orientativă', tone: 'neutral' as const };

  return (
    <Card onPress={onPress}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.warningSoft }]}>
          <Ionicons name="flame" size={18} color={colors.warning} />
        </View>
        <View style={styles.flex}>
          <Text variant="headline">Estimare gaz</Text>
          {estimation ? (
            <Text variant="caption1" color="secondary">
              {formatDate(estimation.periodStart, 'd MMM')} → {formatDate(estimation.periodEnd, 'd MMM')} ·{' '}
              {estimation.days} zile
            </Text>
          ) : null}
        </View>
        {currentTemp != null ? (
          <View style={styles.temp}>
            <Ionicons name="thermometer-outline" size={14} color={colors.textSecondary} />
            <Text variant="label" color="secondary" tabular>
              {Math.round(currentTemp)}°
            </Text>
          </View>
        ) : null}
      </View>

      {isWeatherLoading && !estimation ? (
        <Text variant="subhead" color="secondary" style={{ marginTop: spacing.md }}>
          Se încarcă prognoza meteo…
        </Text>
      ) : !hasCoordinates ? (
        <Text variant="subhead" color="secondary" style={{ marginTop: spacing.md }}>
          Setează orașul locației ca să estimăm consumul după vreme.
        </Text>
      ) : estimation ? (
        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          <View style={styles.valueRow}>
            <View>
              <View style={styles.baseline}>
                <Text variant="title1" tabular>
                  ~{formatNumber(estimation.estimatedM3, 0)}
                </Text>
                <Text variant="headline" color="secondary">
                  m³
                </Text>
              </View>
              <Text variant="caption1" color="tertiary" tabular>
                interval {formatNumber(estimation.lowM3, 0)}–{formatNumber(estimation.highM3, 0)} m³
              </Text>
            </View>
            {gasPrice > 0 ? (
              <View style={styles.right}>
                <Text variant="caption1" color="tertiary">
                  Cost estimat
                </Text>
                <Text variant="title3" tabular>
                  {formatCurrency(estimation.estimatedCost, currency)}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={[styles.footer, { borderTopColor: colors.border, paddingTop: spacing.md }]}>
            <Text variant="caption1" color="secondary" style={styles.flex}>
              Medie {formatNumber(estimation.avgTemp, 1)}°C · {estimation.daysBySource.forecast} zile prognoză
              {estimation.daysBySource.climate > 0 ? ` · ${estimation.daysBySource.climate} medie istorică` : ''}
            </Text>
            <Badge label={confidence.label} tone={confidence.tone} />
          </View>
        </View>
      ) : (
        <Text variant="subhead" color="secondary" style={{ marginTop: spacing.md }}>
          Adaugă citiri la gaz ca să calibrăm estimarea pe casa ta.
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  temp: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  valueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  right: { alignItems: 'flex-end' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
});
