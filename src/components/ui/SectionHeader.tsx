import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Text } from './Text';

type Props = {
  title: string;
};

export function SectionHeader({ title }: Props) {
  const { spacing } = useTheme();

  return (
    <View style={[styles.wrap, { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm }]}>
      <Text variant="footnote" color="secondaryLabel" style={styles.title}>
        {title.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {},
  title: {
    letterSpacing: 0.5,
  },
});
