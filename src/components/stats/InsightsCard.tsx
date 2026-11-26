import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import type { Insight } from '@/utils/insights';

type Props = {
  insights: Insight[];
  onPressInsight: (insight: Insight) => void;
};

export function InsightsCard({ insights, onPressInsight }: Props) {
  const { colors, spacing } = useTheme();
  if (insights.length === 0) {
    return null;
  }

  const toneColors = {
    neutral: { bg: colors.brandSoft, fg: colors.brand },
    good: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
  };

  return (
    <Card>
      <Text variant="headline" style={{ marginBottom: spacing.sm }}>
        Observații
      </Text>
      {insights.map((ins, i) => {
        const tone = toneColors[ins.tone];
        const body = (
          <View style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
            <View style={[styles.icon, { backgroundColor: tone.bg }]}>
              <Ionicons name={ins.icon} size={16} color={tone.fg} />
            </View>
            <Text variant="subhead" style={styles.flex}>
              {ins.text}
            </Text>
            {ins.utilityId ? <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} /> : null}
          </View>
        );
        return ins.utilityId ? (
          <Pressable key={ins.id} onPress={() => onPressInsight(ins)} accessibilityRole="button">
            {body}
          </Pressable>
        ) : (
          <View key={ins.id}>{body}</View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
