import { useColorScheme } from 'react-native';

import { useSettingsStore } from '@/store/useSettingsStore';
import { UTILITY_COLORS, UTILITY_COLORS_DARK, type Utility } from '@/types';

import { darkColors, lightColors, utilityTint, type ThemeColors, type UtilityTint } from './colors';
import { cardShadow } from './shadows';
import { spacing } from './spacing';
import { fontFamilies, typography } from './typography';

export { darkColors, lightColors, cardShadow, spacing, typography, fontFamilies, utilityTint };
export type { ThemeColors, UtilityTint } from './colors';
export type { FontWeightName, TypographyVariant } from './typography';

export function useTheme() {
  const scheme = useColorScheme();
  const themePreference = useSettingsStore((s) => s.theme);

  const isDark =
    themePreference === 'dark' || (themePreference === 'system' && scheme === 'dark');

  const colors: ThemeColors = isDark ? darkColors : lightColors;

  return {
    colors,
    spacing,
    typography,
    shadows: { card: cardShadow(isDark) },
    isDark,
    tintFor: (u: Pick<Utility, 'kind'>): UtilityTint =>
      utilityTint((isDark ? UTILITY_COLORS_DARK : UTILITY_COLORS)[u.kind], isDark),
  };
}
