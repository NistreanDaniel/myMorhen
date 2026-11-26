/** System categories — each may exist at most once per location. */
export type UtilityType = 'water_cold' | 'water_hot' | 'gas' | 'electricity';
/** `custom` utilities are user-defined (free name + unit) and unlimited per location. */
export type UtilityKind = UtilityType | 'custom';

export type ThemePreference = 'system' | 'light' | 'dark';

/** Extensible list — add 'RON' | 'EUR' here when needed. */
export const SUPPORTED_CURRENCIES = ['MDL'] as const;
export type AppCurrency = (typeof SUPPORTED_CURRENCIES)[number];
export const DEFAULT_CURRENCY: AppCurrency = 'MDL';
export const CURRENCY_LOCALE = 'ro-MD';

export function isSupportedCurrency(value: unknown): value is AppCurrency {
  return typeof value === 'string' && (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

export type Reminder = {
  utility_id: string;
  enabled: boolean;
  day_of_month: number;
  hour: number;
  minute: number;
  notification_id: string | null;
};

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type GasEstimationSource = 'calibrated' | 'generic';

export type Location = {
  id: string;
  name: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};

export type Utility = {
  id: string;
  location_id: string;
  name: string;
  unit: string;
  kind: UtilityKind;
  created_at: string;
};

export type Reading = {
  id: string;
  utility_id: string;
  value: number;
  reading_date: string;
  price_at_reading: number;
  note: string | null;
  /** File name inside the app's `meter-photos` directory (see utils/meterPhotos). */
  photo_path: string | null;
  created_at: string;
};

export type ReadingWithConsumption = Reading & {
  consumption: number | null;
  cost: number | null;
};

export type PriceHistory = {
  id: string;
  utility_id: string;
  price: number;
  effective_from: string;
  created_at: string;
};

export type MonthlyAggregate = {
  monthKey: string;
  consumption: number;
  cost: number;
  readingCount: number;
};

/** Forecast for the period between the last gas reading and the next one. */
export type GasEstimation = {
  periodStart: string;
  periodEnd: string;
  days: number;
  estimatedM3: number;
  lowM3: number;
  highM3: number;
  estimatedCost: number;
  avgTemp: number;
  hdd: number;
  daysBySource: { observed: number; forecast: number; climate: number };
  /** Fitted base load, m³/day. */
  basePerDay: number;
  /** Fitted heating load, m³ per heating degree-day. */
  perHdd: number;
  intervalsUsed: number;
  confidence: ConfidenceLevel;
  isHeatingSeason: boolean;
  source: GasEstimationSource;
};

export type GeoResult = {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1: string | null;
};

export type DailyWeather = {
  date: string;
  tempMean: number;
  tempMax?: number;
  tempMin?: number;
  weatherCode?: number;
};

export type BackupPayload = {
  version: 2;
  exportedAt: string;
  locations: Location[];
  utilities: Utility[];
  readings: Reading[];
  price_history: PriceHistory[];
};

/** System categories, in display order. Seeded on first launch. */
export const UTILITY_TYPES: readonly UtilityType[] = [
  'water_cold',
  'water_hot',
  'gas',
  'electricity',
] as const;

/** All kinds selectable when adding a utility (system categories + custom). */
export const UTILITY_KINDS: readonly UtilityKind[] = [...UTILITY_TYPES, 'custom'] as const;

/** Default display names — used as seed/prefill; the stored `utility.name` is the source of truth. */
export const UTILITY_LABELS: Record<UtilityKind, string> = {
  water_cold: 'Apă rece',
  water_hot: 'Apă caldă',
  gas: 'Gaz',
  electricity: 'Curent electric',
  custom: 'Alta',
};

/** Default units per kind — prefill only; the stored `utility.unit` is the source of truth. */
export const UTILITY_UNITS: Record<UtilityKind, string> = {
  water_cold: 'm³',
  water_hot: 'm³',
  gas: 'm³',
  electricity: 'kWh',
  custom: '',
};

export const UNIT_PRESETS = ['m³', 'kWh', 'Gcal'] as const;

export const UTILITY_ICONS = {
  water_cold: 'water-outline',
  water_hot: 'water',
  gas: 'flame-outline',
  electricity: 'flash-outline',
  custom: 'cube-outline',
} as const satisfies Record<UtilityKind, string>;

/**
 * Utility identity colours — also the categorical chart palette, so an icon and its chart
 * series always match. Validated (dataviz validate_palette.js) in stacking order
 * gas → water_cold → water_hot → electricity → custom against #FFFFFF (light) and #15171F (dark).
 * Light orange/magenta/yellow sit below 3:1 on white → charts must show values as text too.
 */
export const UTILITY_COLORS: Record<UtilityKind, string> = {
  gas: '#f47230',
  water_cold: '#257de0',
  water_hot: '#ee7fac',
  electricity: '#f2a600',
  custom: '#6a4ce2',
};

export const UTILITY_COLORS_DARK: Record<UtilityKind, string> = {
  gas: '#e76624',
  water_cold: '#338ced',
  water_hot: '#e24d8b',
  electricity: '#d28e05',
  custom: '#9887ef',
};

export function isSystemUtilityKind(kind: UtilityKind): kind is UtilityType {
  return kind !== 'custom';
}

export function utilityIcon(u: Pick<Utility, 'kind'>): (typeof UTILITY_ICONS)[UtilityKind] {
  return UTILITY_ICONS[u.kind];
}

export function utilityColor(u: Pick<Utility, 'kind'>): string {
  return UTILITY_COLORS[u.kind];
}
