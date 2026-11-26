import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

type Props = ViewProps & {
  children: ReactNode;
  /** Makes the whole card tappable with a subtle press-scale. */
  onPress?: () => void;
  onLongPress?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, style, onPress, onLongPress, padded = true, ...rest }: Props) {
  const { colors, spacing, isDark, shadows } = useTheme();

  const base: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.xl,
    padding: padded ? spacing.card : 0,
    borderWidth: isDark ? StyleSheet.hairlineWidth * 2 : 0,
    borderColor: colors.border,
    ...shadows.card,
  };

  if (onPress || onLongPress) {
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [base, { transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[base, style]} {...rest}>
      {children}
    </View>
  );
}
