import { useMemo } from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { fontFamilies, useTheme, type FontWeightName, type TypographyVariant } from '@/theme';

export type TextColor =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'brand'
  | 'onBrand'
  | 'success'
  | 'warning'
  | 'danger'
  // legacy aliases
  | 'label'
  | 'secondaryLabel'
  | 'tertiaryLabel'
  | 'systemBlue'
  | 'systemRed'
  | 'systemGreen';

type Props = RNTextProps & {
  variant?: TypographyVariant;
  color?: TextColor;
  weight?: FontWeightName;
  /** Fixed-width digits — use for amounts and meter values. */
  tabular?: boolean;
};

export function Text({ variant = 'body', color = 'primary', weight, tabular, style, ...rest }: Props) {
  const { colors, typography } = useTheme();

  const textStyle = useMemo((): TextStyle => {
    const colorMap: Record<TextColor, string> = {
      primary: colors.textPrimary,
      secondary: colors.textSecondary,
      tertiary: colors.textTertiary,
      brand: colors.brand,
      onBrand: colors.onBrand,
      success: colors.success,
      warning: colors.warning,
      danger: colors.danger,
      label: colors.textPrimary,
      secondaryLabel: colors.textSecondary,
      tertiaryLabel: colors.textTertiary,
      systemBlue: colors.brand,
      systemRed: colors.danger,
      systemGreen: colors.success,
    };
    return {
      ...typography[variant],
      ...(weight ? { fontFamily: fontFamilies[weight] } : null),
      ...(tabular ? { fontVariant: ['tabular-nums'] } : null),
      color: colorMap[color],
    };
  }, [colors, typography, variant, color, weight, tabular]);

  return <RNText style={[textStyle, style]} {...rest} />;
}
