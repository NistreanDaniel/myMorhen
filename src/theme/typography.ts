import type { TextStyle } from 'react-native';

/**
 * Inter is loaded in App.tsx via `useFonts`. Custom fonts ignore `fontWeight` on Android,
 * so each weight maps to its own family.
 */
export const fontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type FontWeightName = keyof typeof fontFamilies;

export type TypographyVariant =
  | 'display'
  | 'largeTitle'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subhead'
  | 'label'
  | 'footnote'
  | 'caption1'
  | 'caption2';

const f = (fontSize: number, weight: FontWeightName, lineHeight: number, letterSpacing = 0): TextStyle => ({
  fontSize,
  fontFamily: fontFamilies[weight],
  lineHeight,
  letterSpacing,
});

export const typography: Record<TypographyVariant, TextStyle> = {
  /** Big amounts and meter values. */
  display: f(40, 'bold', 46, -1.2),
  largeTitle: f(32, 'bold', 38, -0.8),
  title1: f(26, 'bold', 32, -0.6),
  title2: f(21, 'semibold', 27, -0.4),
  title3: f(18, 'semibold', 24, -0.2),
  headline: f(16, 'semibold', 22, -0.1),
  body: f(16, 'regular', 22),
  callout: f(15, 'regular', 21),
  subhead: f(14, 'regular', 20),
  /** Small uppercase-ish labels on cards. */
  label: f(13, 'medium', 18, 0.1),
  footnote: f(13, 'regular', 18),
  caption1: f(12, 'medium', 16, 0.1),
  caption2: f(11, 'medium', 14, 0.2),
};
