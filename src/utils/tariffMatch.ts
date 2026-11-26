/** Pure tariff matching — no I/O, unit-testable. */
import type { Tariff, TariffTable } from '@/data/tariffs.schema';
import type { UtilityKind } from '@/types';

export type TariffSuggestion = {
  tariff: Tariff;
  /** The value to apply as the unit price (with VAT when a confirmed rate exists). */
  suggestedPrice: number;
  /** True when the price excludes VAT and no confirmed rate is known. */
  excludesVat: boolean;
  /** Matched by city (true) or nationwide fallback (false). */
  cityMatch: boolean;
};

export type TariffMatchResult = {
  current: TariffSuggestion[];
  /** Approved but not yet in force (effectiveFrom null or in the future). */
  upcoming: TariffSuggestion[];
};

/** "Chișinău" / "chisinau" / " CHIȘINĂU " → "chisinau". */
export function normalizeCity(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[șş]/gi, 's')
    .replace(/[țţ]/gi, 't')
    .trim()
    .toLowerCase();
}

function normalizeUnit(unit: string): string {
  return unit.trim().toLowerCase().replace('m3', 'm³');
}

function toSuggestion(tariff: Tariff, cityMatch: boolean): TariffSuggestion {
  const withVat = !tariff.vatIncluded && tariff.vatRate != null ? tariff.price * (1 + tariff.vatRate) : tariff.price;
  return {
    tariff,
    suggestedPrice: Math.round(withVat * 10000) / 10000,
    excludesVat: !tariff.vatIncluded && tariff.vatRate == null,
    cityMatch,
  };
}

export function matchTariffs(
  utility: { kind: UtilityKind; unit: string },
  city: string | null | undefined,
  table: TariffTable,
  today: string,
): TariffMatchResult {
  if (utility.kind === 'custom') {
    return { current: [], upcoming: [] };
  }
  const cityKey = city ? normalizeCity(city) : null;
  const unit = normalizeUnit(utility.unit);

  const candidates = table.tariffs.filter((t) => t.kind === utility.kind && normalizeUnit(t.unit) === unit);
  const byCity = cityKey
    ? candidates.filter((t) => t.regions.some((r) => r !== '*' && normalizeCity(r) === cityKey))
    : [];
  const pool = byCity.length > 0 ? byCity : candidates.filter((t) => t.regions.includes('*'));
  const cityMatch = byCity.length > 0;

  const inForce = pool.filter((t) => t.effectiveFrom != null && t.effectiveFrom <= today);
  const pending = pool.filter((t) => t.effectiveFrom == null || t.effectiveFrom > today);

  // Latest in-force tariff per provider (+ region label, e.g. two zones of one provider).
  const latest = new Map<string, Tariff>();
  for (const t of inForce) {
    const key = `${t.provider}|${t.regionLabel ?? ''}`;
    const prev = latest.get(key);
    if (!prev || (prev.effectiveFrom ?? '') < (t.effectiveFrom ?? '')) {
      latest.set(key, t);
    }
  }

  return {
    current: [...latest.values()].map((t) => toSuggestion(t, cityMatch)),
    upcoming: pending.map((t) => toSuggestion(t, cityMatch)),
  };
}
