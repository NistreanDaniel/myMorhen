import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Button, Card, IconTile, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Utility } from '@/types';

type Props = {
  utility: Utility;
  consumptionLabel: string | null;
  costLabel: string | null;
  /** Optional gas forecast line shown after a gas reading. */
  forecastLabel?: string | null;
  next: Utility | null;
  progress?: { index: number; total: number } | null;
  onNext: () => void;
  onDone: () => void;
};

export function CaptureSuccess({
  utility,
  consumptionLabel,
  costLabel,
  forecastLabel,
  next,
  progress,
  onNext,
  onDone,
}: Props) {
  const { colors, spacing } = useTheme();
  const scale = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
  }, [scale]);

  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <View style={[styles.wrap, { padding: spacing.xl }]}>
      <View style={styles.center}>
        <Animated.View style={[styles.check, { backgroundColor: colors.successSoft }, checkStyle]}>
          <Ionicons name="checkmark" size={44} color={colors.success} />
        </Animated.View>
        <Text variant="title1" style={{ marginTop: spacing.lg }}>
          Salvat
        </Text>
        <Text variant="body" color="secondary" style={{ marginTop: 4 }}>
          {utility.name}
          {progress ? ` · ${progress.index}/${progress.total}` : ''}
        </Text>

        {consumptionLabel || costLabel ? (
          <View style={[styles.stats, { marginTop: spacing.xl }]}>
            {consumptionLabel ? (
              <View style={styles.stat}>
                <Text variant="label" color="secondary">
                  Consum
                </Text>
                <Text variant="title2" tabular>
                  {consumptionLabel}
                </Text>
              </View>
            ) : null}
            {costLabel ? (
              <View style={styles.stat}>
                <Text variant="label" color="secondary">
                  Cost
                </Text>
                <Text variant="title2" tabular>
                  {costLabel}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {forecastLabel ? (
          <Card style={{ marginTop: spacing.xl, alignSelf: 'stretch' }}>
            <View style={styles.forecastRow}>
              <Ionicons name="thermometer-outline" size={20} color={colors.brand} />
              <Text variant="subhead" style={styles.flex}>
                {forecastLabel}
              </Text>
            </View>
          </Card>
        ) : null}
      </View>

      <View style={{ gap: spacing.sm }}>
        {next ? (
          <Card onPress={onNext} style={styles.nextCard}>
            <IconTile utility={next} size={36} />
            <View style={styles.flex}>
              <Text variant="caption1" color="secondary">
                Următorul
              </Text>
              <Text variant="headline">{next.name}</Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color={colors.brand} />
          </Card>
        ) : null}
        <Button label="Gata" variant={next ? 'ghost' : 'primary'} size="lg" onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'space-between' },
  center: { alignItems: 'center', marginTop: 40 },
  check: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 32 },
  stat: { alignItems: 'center', gap: 2 },
  forecastRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nextCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  flex: { flex: 1 },
});
