/** Compact axis labels: 1 240 → "1,2k", 980 → "980". */
export function compactNumber(value: number): string {
  const v = Math.abs(value);
  if (v >= 1000) {
    const k = value / 1000;
    return `${(Math.round(k * 10) / 10).toString().replace('.', ',')}k`;
  }
  return Math.round(value).toString();
}

/** A "nice" axis maximum (1, 2, 2.5, 5 × 10^n) above `value`, so gridlines land on round numbers. */
export function niceMax(value: number, sections = 3): number {
  if (value <= 0) {
    return sections;
  }
  const raw = value / sections;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  return step * sections;
}

/** Appends an alpha channel to a #rrggbb colour. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 7)}${a}`;
}
