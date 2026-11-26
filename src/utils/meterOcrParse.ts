/**
 * Pure parsing of OCR text into meter-value candidates. No native imports — unit-testable.
 *
 * Mechanical meters show 4–8 integer digits (often with leading zeros) plus 1–3 decimal drums,
 * which OCR may return as "01284 567", "01284,567", "01284.5" or just "01284567".
 */

export type MeterCandidate = {
  value: number;
  raw: string;
  score: number;
};

const MIN_DIGITS = 4;
const MAX_DIGITS = 9;

function toNumber(intPart: string, fracPart: string | undefined): number {
  return Number(fracPart ? `${intPart}.${fracPart}` : intPart);
}

/** Scores a candidate: plausible = at or slightly above the last reading. Higher is better. */
function scoreCandidate(value: number, digits: number, lastValue: number | null): number {
  let score = digits; // longer digit runs are more likely the main counter
  if (lastValue == null) {
    return score;
  }
  const delta = value - lastValue;
  if (delta < 0) {
    return score - 100; // meters don't run backwards
  }
  // Typical household monthly delta: a few to a few thousand units. Penalise absurd jumps.
  const relative = lastValue > 0 ? delta / lastValue : 0;
  if (delta <= 5000 && relative <= 0.5) {
    score += 50 - Math.min(40, Math.log10(delta + 1) * 10);
  } else {
    score -= 30;
  }
  return score;
}

export function parseMeterCandidates(text: string, lastValue: number | null = null): MeterCandidate[] {
  const seen = new Map<string, MeterCandidate>();
  // Common OCR confusions on meter drums.
  const cleaned = text
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/B/g, '8');

  const add = (raw: string, intPart: string, fracPart?: string) => {
    const digits = intPart.length + (fracPart?.length ?? 0);
    if (intPart.length < MIN_DIGITS - 1 || digits < MIN_DIGITS || digits > MAX_DIGITS + 3) {
      return;
    }
    const value = toNumber(intPart, fracPart);
    if (!Number.isFinite(value) || value <= 0) {
      return;
    }
    const key = value.toString();
    const score = scoreCandidate(value, digits, lastValue);
    const existing = seen.get(key);
    if (!existing || existing.score < score) {
      seen.set(key, { value, raw, score });
    }
  };

  // 1) explicit decimal separator: 01284,567 / 01284.5 / "01284 567"
  for (const m of cleaned.matchAll(/(\d{3,9})\s?[.,]\s?(\d{1,3})(?!\d)/g)) {
    add(m[0], m[1]!, m[2]);
  }
  for (const m of cleaned.matchAll(/(\d{4,8})\s(\d{1,3})(?!\d)/g)) {
    add(m[0], m[1]!, m[2]);
  }
  // 2) plain digit runs, plus splits where the last 1–3 digits are decimal drums
  for (const m of cleaned.matchAll(/\d{4,12}/g)) {
    const run = m[0];
    if (run.length <= MAX_DIGITS) {
      add(run, run);
    }
    if (lastValue != null) {
      for (let frac = 1; frac <= 3; frac += 1) {
        if (run.length - frac >= MIN_DIGITS - 1) {
          add(run, run.slice(0, -frac), run.slice(-frac));
        }
      }
    }
  }

  return [...seen.values()].sort((a, b) => b.score - a.score);
}
