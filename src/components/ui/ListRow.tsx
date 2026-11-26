import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  label: string;
  value?: string;
  accessory?: ReactNode;
  showChevron?: boolean;
  destructive?: boolean;
  onPress?: () => void;
};

export function ListRow({
  label,
  value,
  accessory,
  showChevron,
  destructive = false,
  onPress,
}: Props) {
  const showChevronResolved = showChevron ?? Boolean(onPress);
  const { colors, spacing } = useTheme();

  const content = (
    <View style={[styles.row, { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg }]}>
      <Text
        variant="body"
        color={destructive ? 'systemRed' : 'label'}
        style={styles.label}
      >
        {label}
      </Text>
      <View style={styles.trailing}>
        {value ? (
          <Text variant="body" color="secondaryLabel" style={styles.value}>
            {value}
          </Text>
        ) : null}
        {accessory}
        {showChevronResolved ? (
          <Ionicons name="chevron-forward" size={18} color={colors.systemGray2} />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    flex: 1,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '55%',
  },
  value: {
    textAlign: 'right',
  },
});
