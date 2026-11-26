/**
 * "Clean fintech" palette.
 *
 * Semantic tokens (`bg`, `surface`, `textPrimary`, `brand`, …) are the source of truth for new UI.
 * The legacy iOS-style names (`systemBlue`, `label`, …) are kept as aliases mapped onto the new
 * palette so not-yet-migrated screens pick up the refreshed look; remove them once all screens
 * use semantic tokens.
 */
export type SemanticColors = {
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  brand: string;
  brandSoft: string;
  onBrand: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
};

export type LegacyColors = {
  systemBackground: string;
  secondarySystemBackground: string;
  tertiarySystemBackground: string;
  label: string;
  secondaryLabel: string;
  tertiaryLabel: string;
  separator: string;
  systemBlue: string;
  systemGreen: string;
  systemRed: string;
  systemOrange: string;
  systemYellow: string;
  systemGray: string;
  systemGray2: string;
  systemGray5: string;
  systemGray6: string;
};

export type ThemeColors = SemanticColors & LegacyColors;

const lightSemantic: SemanticColors = {
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EEF0F6',
  border: '#E4E7EF',
  textPrimary: '#0E1120',
  textSecondary: '#5B6275',
  textTertiary: '#9AA1B2',
  brand: '#4F46E5',
  brandSoft: '#EEF0FF',
  onBrand: '#FFFFFF',
  success: '#12A150',
  successSoft: '#E6F7EE',
  warning: '#D97706',
  warningSoft: '#FDF3E2',
  danger: '#E5484D',
  dangerSoft: '#FDECEC',
};

const darkSemantic: SemanticColors = {
  bg: '#0B0C11',
  surface: '#15171F',
  surfaceElevated: '#1C1F29',
  surfaceMuted: '#20232E',
  border: '#262A36',
  textPrimary: '#F3F4F8',
  textSecondary: '#A3A9B9',
  textTertiary: '#6B7183',
  brand: '#8B85FF',
  brandSoft: '#23224A',
  onBrand: '#0B0C11',
  success: '#3DD68C',
  successSoft: '#143323',
  warning: '#F5A524',
  warningSoft: '#3A2A10',
  danger: '#FF6369',
  dangerSoft: '#3B1719',
};

function withLegacy(s: SemanticColors): ThemeColors {
  return {
    ...s,
    systemBackground: s.surface,
    secondarySystemBackground: s.bg,
    tertiarySystemBackground: s.surfaceElevated,
    label: s.textPrimary,
    secondaryLabel: s.textSecondary,
    tertiaryLabel: s.textTertiary,
    separator: s.border,
    systemBlue: s.brand,
    systemGreen: s.success,
    systemRed: s.danger,
    systemOrange: s.warning,
    systemYellow: s.warning,
    systemGray: s.textTertiary,
    systemGray2: s.textTertiary,
    systemGray5: s.border,
    systemGray6: s.surfaceMuted,
  };
}

export const lightColors: ThemeColors = withLegacy(lightSemantic);
export const darkColors: ThemeColors = withLegacy(darkSemantic);

/** Per-utility tint set: `solid` for icons/bars, `soft` for tile backgrounds, `onSoft` for text on soft. */
export type UtilityTint = { solid: string; soft: string; onSoft: string };

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex: string, withHex: string, amount: number): string {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(withHex);
  const m = (a: number, b: number) => Math.round(a * (1 - amount) + b * amount);
  return `#${[m(r1, r2), m(g1, g2), m(b1, b2)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function utilityTint(solid: string, isDark: boolean): UtilityTint {
  return isDark
    ? { solid, soft: mix(solid, '#15171F', 0.82), onSoft: mix(solid, '#FFFFFF', 0.25) }
    : { solid, soft: mix(solid, '#FFFFFF', 0.88), onSoft: mix(solid, '#000000', 0.35) };
}
