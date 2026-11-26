import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { MeasuredSparkline } from '@/components/overview/MeasuredSparkline';
import { Badge, Card, IconTile, Text, type BadgeTone } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Utility } from '@/types';
import type { ReadingStatus } from '@/utils/dates';
import { formatDate } from '@/utils/formatters';
import { format } from 'date-fns';

type Props = {
  utility: Utility;
  status: ReadingStatus;
  costLabel: string;
  lastValueLabel: string | null;
  sparklineValues: number[];
  /** Opens the utility page (history, analysis, "+" for a new reading). */
  onPress: () => void;
};

export function statusBadge(status: ReadingStatus): { label: string; tone: BadgeTone; icon?: 'checkmark' | 'alert-circle' | 'time-outline' } {
  switch (status.kind) {
    case 'never':
      return { label: 'Prima citire', tone: 'brand' };
    case 'due':
      return {
        label: status.overdueDays > 0 ? `Întârziat ${status.overdueDays} z` : 'De citit azi',
        tone: status.overdueDays > 0 ? 'danger' : 'warning',
        icon: 'alert-circle',
      };
    case 'soon':
      return {
        label: status.inDays === 0 ? 'De citit azi' : status.inDays === 1 ? 'Mâine' : `Peste ${status.inDays} zile`,
        tone: status.inDays === 0 ? 'warning' : 'neutral',
        icon: 'time-outline',
      };
    case 'done':
      return { label: `Citit ${formatDate(format(status.lastDate, 'yyyy-MM-dd'), 'd MMM')}`, tone: 'success', icon: 'checkmark' };
  }
}

/** The whole card is one tap target → utility page. No inner buttons. */
export function UtilityTile({ utility, status, costLabel, lastValueLabel, sparklineValues, onPress }: Props) {
  const { colors, spacing, tintFor } = useTheme();
  const tint = tintFor(utility);
  const badge = statusBadge(status);

  return (
    <Card onPress={onPress} accessibilityRole="button" accessibilityLabel={`${utility.name}, ${badge.label}, ${costLabel} luna aceasta`}>
      <View style={styles.header}>
        <IconTile utility={utility} size={44} />
        <View style={styles.flex}>
          <Text variant="headline" numberOfLines={1}>
            {utility.name}
          </Text>
          <View style={{ marginTop: 4 }}>
            <Badge label={badge.label} tone={badge.tone} icon={badge.icon} />
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
      </View>

      <View style={[styles.footer, { marginTop: spacing.lg }]}>
        <View>
          <Text variant="caption1" color="tertiary">
            Luna aceasta
          </Text>
          <Text variant="title2" tabular>
            {costLabel}
          </Text>
          {lastValueLabel ? (
            <Text variant="caption1" color="secondary" tabular>
              Index {lastValueLabel}
            </Text>
          ) : null}
        </View>
        <View style={styles.sparkline}>
          {sparklineValues.length > 1 ? (
            <MeasuredSparkline values={sparklineValues} strokeColor={tint.solid} height={36} />
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  footer: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  sparkline: { flex: 1, paddingBottom: 6 },
});
