import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  inset?: number;
};

export function Divider({ inset = 16 }: Props) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.line,
        {
          backgroundColor: colors.separator,
          marginLeft: inset,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
  },
});
