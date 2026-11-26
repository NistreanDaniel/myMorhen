import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export type WidgetSize = 'small' | 'medium' | 'large';

type Props = {
  children: ReactNode;
  size?: WidgetSize;
  style?: ViewStyle;
  /** Utility color: a leading strip plus a short wash at the top. */
  accent?: string;
  onPress?: () => void;
};

const RADIUS = 22;

const sizeStyles: Record<WidgetSize, ViewStyle> = {
  small: { minHeight: 168 },
  medium: { minHeight: 132 },
  large: { minHeight: 220 },
};

export function WidgetCard({ children, size = 'small', style, accent, onPress }: Props) {
  const { colors, spacing, isDark } = useTheme();
  const backgroundColor = isDark ? colors.tertiarySystemBackground : colors.systemBackground;

  const body = (
    <View
      style={[
        sizeStyles[size],
        styles.card,
        { backgroundColor, borderRadius: RADIUS },
        style,
      ]}
    >
      {accent ? (
        <>
          <LinearGradient
            colors={[`${accent}24`, 'transparent']}
            style={styles.wash}
            pointerEvents="none"
          />
          <View style={[styles.strip, { backgroundColor: accent }]} pointerEvents="none" />
        </>
      ) : null}
      <View style={[styles.content, { padding: spacing.lg }]}>{children}</View>
    </View>
  );

  if (!onPress) {
    return body;
  }

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  wash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 64,
  },
  strip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  content: {
    flex: 1,
  },
});
