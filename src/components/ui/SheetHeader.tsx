import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  title: string;
  onCancel?: () => void;
  cancelLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
};

/**
 * Header for native form sheets (the system sheet draws its own grabber and glass background;
 * the native-stack header isn't used inside sheets).
 */
export function SheetHeader({ title, onCancel, cancelLabel = 'Anulează', actionLabel, onAction, actionDisabled }: Props) {
  const { spacing } = useTheme();

  return (
    <View style={[styles.bar, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg }]}>
      <View style={styles.side}>
        {onCancel ? (
          <Pressable hitSlop={10} onPress={onCancel} accessibilityRole="button">
            <Text variant="body" color="brand">
              {cancelLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <Text variant="headline" numberOfLines={1} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.side, styles.end]}>
        {actionLabel && onAction ? (
          <Pressable hitSlop={10} onPress={onAction} disabled={actionDisabled} accessibilityRole="button">
            <Text variant="headline" color={actionDisabled ? 'tertiary' : 'brand'}>
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  side: { width: 90 },
  end: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center' },
});
