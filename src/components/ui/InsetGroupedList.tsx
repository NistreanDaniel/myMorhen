import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Divider } from './Divider';

type Props = {
  children: ReactNode;
};

export function InsetGroupedList({ children }: Props) {
  const { colors, spacing } = useTheme();
  const items = Children.toArray(children).filter(isValidElement) as ReactElement[];

  return (
    <View style={{ marginHorizontal: spacing.lg, marginBottom: spacing.md }}>
      <View
        style={[
          styles.group,
          {
            backgroundColor: colors.surface,
            borderRadius: spacing.radius.lg,
            overflow: 'hidden',
          },
        ]}
      >
        {items.map((child, index) => (
          <View key={child.key ?? index}>
            {index > 0 ? <Divider inset={spacing.lg} /> : null}
            {cloneElement(child)}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {},
});
