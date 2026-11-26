import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Polygon, Polyline } from 'react-native-svg';

import { useTheme } from '@/theme';

type Props = {
  values: number[];
  width?: number;
  height?: number;
  strokeColor?: string;
};

export function Sparkline({ values, width = 80, height = 32, strokeColor }: Props) {
  const { colors } = useTheme();
  const stroke = strokeColor ?? colors.systemBlue;

  const points = useMemo(() => {
    if (values.length < 2) {
      return '';
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    return values
      .map((v, i) => {
        const x = (i / Math.max(values.length - 1, 1)) * width;
        const y = height - ((v - min) / range) * (height - 4) - 2;
        return `${x},${y}`;
      })
      .join(' ');
  }, [values, width, height]);

  if (!points) {
    return <View style={{ width, height }} />;
  }

  const fill = `${points} ${width},${height} 0,${height}`;

  return (
    <Svg width={width} height={height}>
      <Polygon points={fill} fill={stroke} fillOpacity={0.15} />
      <Polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
