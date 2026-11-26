import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from '../ui/Text';

export type TrendDirection = 'up' | 'down' | 'flat';

type Props = {
  direction: TrendDirection;
  percent?: number | null;
};

export function TrendBadge({ direction, percent }: Props) {
  const { colors } = useTheme();

  const tint =
    direction === 'up'
      ? colors.systemRed
      : direction === 'down'
        ? colors.systemGreen
        : colors.systemGray;

  const label =
    percent != null && direction !== 'flat'
      ? `${Math.abs(Math.round(percent))}%`
      : direction === 'flat'
        ? '—'
        : '';

  if (!label) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: `${tint}22` }]}>
      <Text variant="caption2" style={{ color: tint }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
