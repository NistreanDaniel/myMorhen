import type { ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

type Props = {
  index: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function StaggeredEnter({ index, children, style }: Props) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 30).duration(350)} style={style}>
      {children}
    </Animated.View>
  );
}
