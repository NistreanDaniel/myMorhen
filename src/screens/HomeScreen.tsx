import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { ro } from 'date-fns/locale';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { UpdateCard } from '@/components/home/UpdateCard';
import { UtilityTile } from '@/components/home/UtilityTile';
import { StaggeredEnter, WeatherCard } from '@/components/overview';
import { Button, Card, StatValue, Text } from '@/components/ui';
import { useActiveLocation } from '@/hooks/useActiveLocation';
import { useDashboardData } from '@/hooks/useDashboardData';
import { useReadingStatuses } from '@/hooks/useReadingStatuses';
import { useRootNavigation } from '@/navigation/hooks';
import { useAppStore } from '@/store/useAppStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTheme } from '@/theme';
import { getMonthKey } from '@/utils/dates';
import { formatCurrency, formatNumber } from '@/utils/formatters';

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function HomeScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const hydrate = useAppStore((s) => s.hydrate);
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const currency = useSettingsStore((s) => s.currency);
  const { activeLocation } = useActiveLocation();
  const dashboard = useDashboardData();
  const { items, due } = useReadingStatuses();
  const [refreshing, setRefreshing] = useState(false);

  const monthKey = getMonthKey(new Date());
  const monthLabel = capitalize(format(new Date(), 'LLLL', { locale: ro }));
  const gasUtility = items.find((i) => i.utility.kind === 'gas')?.utility;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await hydrate();
    setRefreshing(false);
  }, [hydrate]);

  const startCapture = useCallback(() => {
    const [first, ...rest] = due;
    if (!first) {
      return;
    }
    navigation.navigate('ReadingCapture', {
      utilityId: first.utility.id,
      queue: due.length > 1 ? rest.map((d) => d.utility.id) : undefined,
      total: due.length > 1 ? due.length : undefined,
    });
  }, [due, navigation]);

  const tiles = useMemo(
    () =>
      items.map(({ utility, status }) => {
        const slice = dashboard.utilitySlices.find((s) => s.utilityId === utility.id);
        const monthly = slice?.monthly ?? [];
        const monthCost = monthly.find((m) => m.monthKey === monthKey)?.cost ?? 0;
        const readings = readingsByUtility[utility.id] ?? [];
        const last = readings[readings.length - 1];
        return {
          utility,
          status,
          costLabel: formatCurrency(monthCost, currency),
          lastValueLabel: last ? `${formatNumber(last.value, 1)} ${utility.unit}` : null,
          sparklineValues: monthly.slice(-6).map((m) => m.consumption),
        };
      }),
    [items, dashboard.utilitySlices, monthKey, readingsByUtility, currency],
  );

  const prevLabel = dashboard.previousMonthCost > 0 ? 'față de luna trecută' : undefined;

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl * 2, gap: spacing.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => navigation.navigate('LocationPicker')}
            hitSlop={8}
            style={styles.location}
            accessibilityRole="button"
            accessibilityLabel="Schimbă locația"
          >
            <Ionicons name="home-outline" size={16} color={colors.textSecondary} />
            <Text variant="label" color="secondary">
              {activeLocation?.name ?? 'Acasă'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Notifications')}
            hitSlop={8}
            style={[styles.bell, { backgroundColor: colors.surface }]}
            accessibilityRole="button"
            accessibilityLabel="Notificări"
          >
            <Ionicons name="notifications-outline" size={20} color={colors.textPrimary} />
          </Pressable>
        </View>

        <UpdateCard />

        <StaggeredEnter index={0}>
          <View style={{ paddingHorizontal: spacing.xs, marginBottom: spacing.sm }}>
            <StatValue
              caption={`${monthLabel} · total`}
              value={formatCurrency(dashboard.currentMonthCost, currency)}
              deltaPercent={dashboard.previousMonthCost > 0 ? dashboard.trendPercent : null}
              deltaLabel={prevLabel}
            />
          </View>
        </StaggeredEnter>

        {due.length > 0 ? (
          <StaggeredEnter index={1}>
            <Card style={[styles.cta, { backgroundColor: colors.brandSoft, borderColor: colors.brandSoft }]}>
              <View style={styles.flex}>
                <Text variant="headline">
                  {due.length === 1 ? `E timpul pentru ${due[0]!.utility.name.toLowerCase()}` : `${due.length} contoare de citit`}
                </Text>
                <Text variant="footnote" color="secondary" style={{ marginTop: 2 }}>
                  {due.length === 1 ? 'O poză și ai terminat.' : due.map((d) => d.utility.name).join(' → ')}
                </Text>
              </View>
              <Button
                label={due.length === 1 ? 'Citește' : 'Începe'}
                icon="camera"
                onPress={startCapture}
              />
            </Card>
          </StaggeredEnter>
        ) : null}

        {tiles.map((t, i) => (
          <StaggeredEnter key={t.utility.id} index={i + 2}>
            <UtilityTile
              {...t}
              onPress={() => navigation.navigate('UtilityDetail', { utilityId: t.utility.id })}
            />
          </StaggeredEnter>
        ))}

        {gasUtility ? (
          <StaggeredEnter index={tiles.length + 2}>
            <WeatherCard onPress={() => navigation.navigate('UtilityDetail', { utilityId: gasUtility.id })} />
          </StaggeredEnter>
        ) : null}

        {items.length === 0 ? (
          <Card>
            <Text variant="headline">Nicio utilitate</Text>
            <Text variant="subhead" color="secondary" style={{ marginTop: 4, marginBottom: spacing.md }}>
              Adaugă apa, gazul sau curentul ca să începi.
            </Text>
            <Button label="Adaugă utilitate" icon="add" onPress={() => navigation.navigate('AddUtility')} />
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  location: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bell: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
