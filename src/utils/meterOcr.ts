import { requireOptionalNativeModule } from 'expo';

import { parseMeterCandidates, type MeterCandidate } from './meterOcrParse';

export type { MeterCandidate } from './meterOcrParse';

export type OcrResult = {
  value: number | null;
  candidates: MeterCandidate[];
  rawText: string;
};

type TextExtractorModule = {
  isSupported: boolean;
  extractTextFromImage: (path: string) => Promise<string[]>;
};

/**
 * `expo-text-extractor` (Apple Vision on iOS, ML Kit on Android) — an Expo Module, so it runs on
 * the New Architecture. Loaded optionally: its own entry calls `requireNativeModule`, which throws
 * when the native code isn't in the binary (e.g. Expo Go). The capture flow then degrades to manual entry.
 */
const extractor = requireOptionalNativeModule<TextExtractorModule>('ExpoTextExtractor');

export function isOcrAvailable(): boolean {
  return extractor?.isSupported === true;
}

export async function recognizeMeterValue(uri: string, lastValue: number | null): Promise<OcrResult> {
  if (!extractor || !isOcrAvailable()) {
    return { value: null, candidates: [], rawText: '' };
  }
  try {
    const lines = await extractor.extractTextFromImage(uri.replace('file://', ''));
    const rawText = lines.join('\n');
    const candidates = parseMeterCandidates(rawText, lastValue).slice(0, 4);
    const best = candidates[0];
    // Only prefill when the top candidate isn't implausible (e.g. lower than the last reading).
    const value = best && best.score > 0 ? best.value : null;
    return { value, candidates, rawText };
  } catch {
    return { value: null, candidates: [], rawText: '' };
  }
}
