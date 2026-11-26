import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './Button';
import { Text } from './Text';

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = 'document-text-outline',
  title,
  message,
  actionLabel,
  onAction,
}: Props) {
  const { colors, spacing } = useTheme();

  return (
    <View style={[styles.wrap, { padding: spacing.xl }]}>
      <Ionicons name={icon} size={48} color={colors.secondaryLabel} />
      <Text variant="headline" style={{ marginTop: spacing.md, textAlign: 'center' }}>
        {title}
      </Text>
      {message ? (
        <Text variant="subhead" color="secondaryLabel" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.lg }}>
          <Button label={actionLabel} variant="plain" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
