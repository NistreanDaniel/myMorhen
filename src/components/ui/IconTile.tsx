import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { utilityIcon, type Utility } from '@/types';

type Props = {
  utility: Pick<Utility, 'kind'>;
  size?: number;
};

/** Utility icon on its soft tint — the visual anchor of every utility card/row. */
export function IconTile({ utility, size = 40 }: Props) {
  const { tintFor } = useTheme();
  const tint = tintFor(utility);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: tint.soft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={utilityIcon(utility)} size={size * 0.5} color={tint.solid} />
    </View>
  );
}
