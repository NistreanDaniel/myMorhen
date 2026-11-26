import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import type { TypographyVariant } from '@/theme';
import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  caption?: string;
  value: string;
  suffix?: string;
  /** Positive = up. For costs, up is bad, so tone is inverted by default. */
  deltaPercent?: number | null;
  deltaLabel?: string;
  upIsGood?: boolean;
  size?: Extract<TypographyVariant, 'display' | 'largeTitle' | 'title1' | 'title2'>;
};

export function StatValue({
  caption,
  value,
  suffix,
  deltaPercent,
  deltaLabel,
  upIsGood = false,
  size = 'display',
}: Props) {
  const { colors } = useTheme();
  const hasDelta = deltaPercent != null && Number.isFinite(deltaPercent);
  const up = (deltaPercent ?? 0) > 0;
  const flat = Math.abs(deltaPercent ?? 0) < 0.5;
  const good = flat ? null : up === upIsGood;
  const deltaColor = good == null ? colors.textSecondary : good ? colors.success : colors.danger;

  return (
    <View>
      {caption ? (
        <Text variant="label" color="secondary">
          {caption}
        </Text>
      ) : null}
      <View style={styles.row}>
        <Text variant={size} tabular>
          {value}
        </Text>
        {suffix ? (
          <Text variant="title3" color="secondary" style={styles.suffix}>
            {suffix}
          </Text>
        ) : null}
      </View>
      {hasDelta ? (
        <View style={styles.delta}>
          <Ionicons
            name={flat ? 'remove' : up ? 'arrow-up' : 'arrow-down'}
            size={14}
            color={deltaColor}
          />
          <Text variant="label" style={{ color: deltaColor }} tabular>
            {Math.abs(deltaPercent ?? 0).toFixed(0)}%
          </Text>
          {deltaLabel ? (
            <Text variant="label" color="tertiary">
              {deltaLabel}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  suffix: { marginBottom: 2 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
});
