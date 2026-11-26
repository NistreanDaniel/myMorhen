import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge, IconTile, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import type { AppCurrency } from '@/types';
import type { BreakdownRow } from '@/utils/analysis';
import { formatCurrency } from '@/utils/formatters';

type Props = {
  rows: BreakdownRow[];
  currency: AppCurrency;
  onPressUtility: (utilityId: string) => void;
};

const BAR_GAP = 2;

/** Share of cost per utility: one 100% bar + a row per utility (amount, %, change vs last year). */
export function CostBreakdown({ rows, currency, onPressUtility }: Props) {
  const { colors, tintFor } = useTheme();
  const withCost = rows.filter((r) => r.cost > 0);

  return (
    <View>
      {withCost.length > 0 ? (
        <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
          {withCost.map((r, i) => (
            <View
              key={r.utility.id}
              style={{
                flex: r.share,
                backgroundColor: tintFor(r.utility).solid,
                marginLeft: i === 0 ? 0 : BAR_GAP,
              }}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.rows}>
        {rows.map((r) => {
          const delta = r.deltaPercent;
          const flat = delta != null && Math.abs(delta) < 3;
          return (
            <Pressable
              key={r.utility.id}
              onPress={() => onPressUtility(r.utility.id)}
              accessibilityRole="button"
              accessibilityLabel={`${r.utility.name}: ${formatCurrency(r.cost, currency)}, ${Math.round(r.share * 100)}%`}
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
            >
              <IconTile utility={r.utility} size={36} />
              <View style={styles.flex}>
                <Text variant="headline" numberOfLines={1}>
                  {r.utility.name}
                </Text>
                <Text variant="caption1" color="secondary" tabular>
                  {r.cost > 0 ? `${Math.round(r.share * 100)}% din total` : 'fără preț setat'}
                </Text>
              </View>
              <View style={styles.right}>
                <Text variant="headline" tabular>
                  {formatCurrency(r.cost, currency)}
                </Text>
                {delta != null ? (
                  <Badge
                    label={flat ? 'stabil' : `${delta > 0 ? '↑' : '↓'} ${Math.round(Math.abs(delta))}%`}
                    tone={flat ? 'neutral' : delta > 0 ? 'danger' : 'success'}
                  />
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' },
  rows: { marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  flex: { flex: 1 },
  right: { alignItems: 'flex-end', gap: 4 },
});
