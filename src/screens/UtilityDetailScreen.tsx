import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useLayoutEffect, useMemo } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';

import { Card, IconTile, InsetGroupedList, Screen, SectionHeader, StatValue, Text } from '@/components/ui';
import { UtilityAnalysisSection } from '@/components/stats/UtilityAnalysisSection';
import { ReadingRow } from '@/components/utility';
import { useRootNavigation } from '@/navigation/hooks';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/store/useAppStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { ReadingWithConsumption } from '@/types';
import { useTheme } from '@/theme';
import { detectAnomaly, groupByMonth } from '@/utils/calculations';
import { getMonthKey } from '@/utils/dates';
import { formatCurrency, formatNumber } from '@/utils/formatters';

type Route = RouteProp<RootStackParamList, 'UtilityDetail'>;

const RECENT_READINGS = 10;

export function UtilityDetailScreen() {
  const { colors, spacing } = useTheme();
  const route = useRoute<Route>();
  const navigation = useRootNavigation();
  const { utilityId } = route.params;

  const utilities = useAppStore((s) => s.utilities);
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const removeReading = useAppStore((s) => s.removeReading);
  const currency = useSettingsStore((s) => s.currency);

  const utility = utilities.find((u) => u.id === utilityId);
  const readings = useMemo(() => readingsByUtility[utilityId] ?? [], [readingsByUtility, utilityId]);

  // "+" (new reading) and settings: native UIBarButtonItems with SF Symbols on iOS — iOS 26
  // groups them in the glass capsule. Android gets plain icon buttons.
  useLayoutEffect(() => {
    if (!utility) {
      navigation.setOptions({ title: 'Utilitate' });
      return;
    }
    const openCapture = () => navigation.navigate('ReadingCapture', { utilityId: utility.id });
    const openSettings = () => navigation.navigate('UtilitySettings', { utilityId: utility.id });
    if (Platform.OS === 'ios') {
      navigation.setOptions({
        title: utility.name,
        unstable_headerRightItems: () => [
          { type: 'button', label: 'Setări', icon: { type: 'sfSymbol', name: 'gearshape' }, onPress: openSettings },
          { type: 'button', label: 'Citire nouă', icon: { type: 'sfSymbol', name: 'plus' }, onPress: openCapture },
        ],
      });
      return;
    }
    navigation.setOptions({
      title: utility.name,
      headerRight: () => (
        <View style={styles.headerButtons}>
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel="Citire nouă" onPress={openCapture}>
            <Ionicons name="add" size={26} color={colors.brand} />
          </Pressable>
          <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel="Setări utilitate" onPress={openSettings}>
            <Ionicons name="settings-outline" size={22} color={colors.brand} />
          </Pressable>
        </View>
      ),
    });
  }, [navigation, utility, colors.brand]);

  const monthly = useMemo(() => groupByMonth(readings), [readings]);
  const monthKey = getMonthKey(new Date());
  const thisMonth = monthly.find((m) => m.monthKey === monthKey);
  const anomaly = useMemo(() => detectAnomaly(monthly), [monthly]);
  const recentReadings = useMemo(() => [...readings].reverse().slice(0, RECENT_READINGS), [readings]);

  const confirmDeleteReading = useCallback(
    (reading: ReadingWithConsumption) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Alert.alert('Ștergi această citire?', 'Consumul citirilor următoare se recalculează.', [
        { text: 'Anulează', style: 'cancel' },
        {
          text: 'Șterge',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await removeReading(reading.id, utilityId);
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert('Eroare', 'Citirea nu a putut fi ștearsă.');
              }
            })();
          },
        },
      ]);
    },
    [removeReading, utilityId],
  );

  if (!utility) {
    return (
      <Screen underNativeHeader>
        <Text variant="body" color="secondaryLabel" style={{ padding: spacing.lg }}>
          Utilitatea nu a fost găsită.
        </Text>
      </Screen>
    );
  }

  const unit = utility.unit;

  return (
    <Screen underNativeHeader>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingTop: spacing.lg, paddingBottom: spacing.xxl * 2 }}
        showsVerticalScrollIndicator={false}
      >
          <Card style={{ marginHorizontal: spacing.lg }}>
            <View style={styles.heroTop}>
              <IconTile utility={utility} size={44} />
              <View style={styles.flex}>
                <StatValue
                  size="title1"
                  caption="Luna aceasta"
                  value={formatCurrency(thisMonth?.cost ?? 0, currency)}
                  deltaPercent={anomaly.percentChange}
                  deltaLabel={anomaly.percentChange != null ? 'vs. media' : undefined}
                />
              </View>
            </View>
            <Text variant="subhead" color="secondary" tabular style={{ marginTop: spacing.sm }}>
              {thisMonth ? `${formatNumber(thisMonth.consumption, 2)} ${unit} consumați` : 'Nicio citire luna aceasta'}
            </Text>
          </Card>

          <SectionHeader title="Analiză" />
          <UtilityAnalysisSection utility={utility} readings={readings} />

          <SectionHeader title="Citiri recente" />
          {recentReadings.length > 0 ? (
            <InsetGroupedList>
              {recentReadings.map((r) => (
                <Animated.View
                  key={r.id}
                  entering={FadeInDown.springify().damping(18)}
                  exiting={FadeOut.duration(180)}
                  layout={LinearTransition.springify()}
                >
                  <ReadingRow
                    reading={r}
                    unit={unit}
                    onPress={() => navigation.navigate('EditReading', { readingId: r.id })}
                    onDelete={() => confirmDeleteReading(r)}
                  />
                </Animated.View>
              ))}
            </InsetGroupedList>
          ) : (
            <Text variant="subhead" color="secondaryLabel" style={{ marginHorizontal: spacing.lg }}>
              Nicio citire încă.
            </Text>
          )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 18 },
});
