import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

type Props = ViewProps & {
  children: ReactNode;
  scroll?: boolean;
  /** Stack screens with a visible native header — omit top safe area to avoid double insets. */
  underNativeHeader?: boolean;
  /** Tab root under a native large-title header and native tab bar. */
  inTab?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
};

export function Screen({
  children,
  scroll = false,
  underNativeHeader = false,
  inTab = false,
  edges: edgesProp,
  style,
  ...rest
}: Props) {
  const edges =
    edgesProp ??
    (inTab || underNativeHeader
      ? (['left', 'right'] as const)
      : (['top', 'left', 'right'] as const));
  const { colors, spacing } = useTheme();

  const content = scroll ? (
    <ScrollView
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fill}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.fill, { backgroundColor: colors.secondarySystemBackground }, style]}
      {...rest}
    >
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
