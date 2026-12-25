import type { PlainTone } from './plainReading';

/** शब्द (अच्छा/मिला-जुला/ध्यान) और उसके पीछे 0..1 का बारीक अंक */
export interface Grade {
  tone: PlainTone;
  value: number;
}

export const clamp01 = (v: number, lo = 0.05, hi = 1) => Math.min(hi, Math.max(lo, v));

/** `mid` और `good` सीमाओं के बीच सीधी ढलान; सीमा पार करते ही छलाँग नहीं */
export const softValue = (v: number, good: number, mid: number) =>
  clamp01(0.35 + (0.425 * (v - mid)) / (good - mid));

/** बारीक अंक से शब्द (वही बीच की सीमाएँ) */
export const toneFromValue = (value: number): PlainTone => (value >= 0.7 ? 'good' : value >= 0.42 ? 'mixed' : 'care');
export const gradeOf = (value: number): Grade => ({ tone: toneFromValue(clamp01(value)), value: clamp01(value) });

const TONE_VALUE: Record<PlainTone, number> = { good: 1, mixed: 0.55, care: 0.15 };
export const evidenceValue = (e: { tone: PlainTone; value?: number }): number => e.value ?? TONE_VALUE[e.tone];
