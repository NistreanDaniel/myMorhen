import { useState } from 'react';
import { View } from 'react-native';

import { Sparkline } from './Sparkline';

type Props = {
  values: number[];
  strokeColor?: string;
  height?: number;
};

/** Sparkline that fills the width of its parent. */
export function MeasuredSparkline({ values, strokeColor, height = 32 }: Props) {
  const [width, setWidth] = useState(0);

  return (
    <View
      onLayout={(event) => {
        const next = Math.round(event.nativeEvent.layout.width);
        if (next !== width) {
          setWidth(next);
        }
      }}
    >
      {width > 0 ? (
        <Sparkline values={values} width={width} height={height} strokeColor={strokeColor} />
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}
