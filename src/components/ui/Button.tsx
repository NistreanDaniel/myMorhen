import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | /** legacy */ 'filled' | 'plain';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  style,
}: Props) {
  const { colors, spacing } = useTheme();
  const v = variant === 'filled' ? 'primary' : variant === 'plain' ? 'ghost' : variant;

  const palette = {
    primary: { bg: colors.brand, fg: colors.onBrand },
    secondary: { bg: colors.brandSoft, fg: colors.brand },
    ghost: { bg: 'transparent', fg: colors.brand },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
  }[v];

  const height = size === 'lg' ? 56 : spacing.touchTarget;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: palette.bg,
          minHeight: height,
          paddingHorizontal: v === 'ghost' ? spacing.md : spacing.xl,
          borderRadius: spacing.radius.md,
          opacity: pressed && v === 'ghost' ? 0.6 : 1,
          transform: [{ scale: pressed && v !== 'ghost' ? 0.97 : 1 }],
        },
        disabled && styles.disabled,
        style,
      ]}
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.content}>
          {icon ? <Ionicons name={icon} size={size === 'lg' ? 20 : 18} color={palette.fg} /> : null}
          <Text variant="headline" style={{ color: palette.fg }}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  disabled: {
    opacity: 0.45,
  },
});
