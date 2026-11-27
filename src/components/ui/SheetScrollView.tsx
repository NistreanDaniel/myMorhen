import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

type Props = {
  /** Usually a <SheetHeader>; stays pinned at the top while the content scrolls. */
  header: ReactNode;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
};

/**
 * Root of every native form sheet.
 *
 * iOS form sheets with fixed detents don't size `flex: 1` children to the sheet, so a header placed
 * above a flex ScrollView can end up with scroll content laid over it (taps on "Gata" hit the
 * content). Also, "drag to expand" only follows a ScrollView reached through first children.
 * So the ScrollView is the root and the header is its sticky first child: nothing can cover it.
 * Keyboard: `automaticallyAdjustKeyboardInsets` replaces KeyboardAvoidingView.
 */
export function SheetScrollView({ header, children, contentStyle }: Props) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={[styles.fill, { backgroundColor: colors.bg }]}
      contentContainerStyle={[styles.grow, { paddingBottom: insets.bottom + spacing.xxl }]}
      stickyHeaderIndices={[0]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { backgroundColor: colors.bg }]}>{header}</View>
      <View style={[styles.grow, contentStyle]}>{children}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  header: { zIndex: 1 },
});
