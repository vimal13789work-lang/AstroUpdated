/**
 * जन्म समय कितना पक्का है, और उतने फ़र्क से इस कुंडली में क्या-क्या बदल सकता है।
 * जो चीज़ बदल सकती हो, वह पक्की बताकर नहीं दिखाई जाती और उसका वज़न घटता है।
 */
import { calculateVedicKundali, type KundaliData } from './vedicKundali';

export type TimeTrust = 'exact' | 'near' | 'rough';
export const TIME_TRUST: Record<TimeTrust, { hi: string; en: string; minutes: number }> = {
  exact: { hi: 'पक्का है, काग़ज़ में लिखा है', en: 'Sure, written on paper', minutes: 2 },
  near: { hi: '10-15 मिनट इधर-उधर हो सकता है', en: 'May be off by 10-15 minutes', minutes: 15 },
  rough: { hi: 'सिर्फ़ अंदाज़ा है', en: 'Only a guess', minutes: 60 },
};
export const isTimeTrust = (v: unknown): v is TimeTrust => v === 'exact' || v === 'near' || v === 'rough';

export interface TimeEffect {
  trust: TimeTrust | null;
  /** इतने फ़र्क में लग्न राशि बदल सकती है */
  lagnaMayChange: boolean;
  navamshaMayChange: boolean;
  /** शास्त्र के हिसाब से वज़न का गुणक */
  weights: Record<string, number>;
  noteHi: string | null;
  noteEn: string | null;
}

const NONE: TimeEffect = { trust: null, lagnaMayChange: false, navamshaMayChange: false, weights: {}, noteHi: null, noteEn: null };
const cache = new WeakMap<KundaliData, Partial<Record<TimeTrust, TimeEffect>>>();

const shifted = (k: KundaliData, minutes: number): KundaliData => {
  const [y, mo, d] = k.birthDateStr.split('-').map(Number);
  const [h, m] = k.birthTimeStr.split(':').map(Number);
  const at = new Date(Date.UTC(y, mo - 1, d, h, m + minutes));
  return calculateVedicKundali({ name: k.name ?? '', birthDateStr: at.toISOString().slice(0, 10), birthTimeStr: at.toISOString().slice(11, 16), city: k.city });
};
const navamsha = (lon: number) => Math.floor(lon / (30 / 9));

export function timeEffect(kundali: KundaliData, trust?: TimeTrust | null): TimeEffect {
  if (!trust) return NONE;
  const known = cache.get(kundali)?.[trust];
  if (known) return known;
  const { minutes } = TIME_TRUST[trust];
  const ends = [shifted(kundali, -minutes), shifted(kundali, minutes)];
  const lagnaMayChange = ends.some((e) => e.lagnaRashiIndex !== kundali.lagnaRashiIndex);
  const navamshaMayChange = ends.some((e) => navamsha(e.lagnaLon) !== navamsha(kundali.lagnaLon));
  const weights: Record<string, number> = {};
  // केपी के भाव 5 मिनट में ही बदलने लगते हैं
  if (trust === 'near') weights['kp-system'] = 0.4;
  if (trust === 'rough') weights['kp-system'] = 0.1;
  if (lagnaMayChange) for (const id of ['parashari-dasha', 'gochar-sav', 'lal-kitab', 'jaimini', 'global-vastu']) weights[id] = trust === 'rough' ? 0.5 : 0.7;
  const noteHi = lagnaMayChange
    ? 'जन्म समय के इतने फ़र्क में आपका लग्न बदल सकता है, इसलिए यह नतीजा मोटा अंदाज़ा है। समय पक्का करें तो नतीजा और भरोसे का होगा।'
    : trust === 'exact'
      ? null
      : 'आपका लग्न इतने फ़र्क में भी वही रहता है, पर बारीक हिस्से (नवांश, केपी) बदल सकते हैं, इसलिए उन्हें कम गिना है।';
  const noteEn = lagnaMayChange
    ? 'With this much doubt in the birth time your Lagna may change, so take this as a rough estimate.'
    : trust === 'exact'
      ? null
      : 'Your Lagna stays the same even so, but fine parts (Navamsha, KP) may change, so they count less.';
  const out: TimeEffect = { trust, lagnaMayChange, navamshaMayChange, weights, noteHi, noteEn };
  cache.set(kundali, { ...cache.get(kundali), [trust]: out });
  return out;
}
