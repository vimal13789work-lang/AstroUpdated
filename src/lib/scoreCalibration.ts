/**
 * साथ की जानकारी वाले शास्त्रों (पंचांग, अंक, नाड़ी, हाथ, वास्तु…) का एक पैमाना।
 * नतीजा इनसे नहीं बनता; वह parashariVerdict.ts के नियमों से बनता है।
 *
 * बिना इसके कुछ शास्त्र हर किसी को 80 से ऊपर देते थे, इसलिए लगभग हर दिन "अच्छा" निकलता था।
 * यहाँ हर शास्त्र का अपना आम अंक (बीच का मान) 60 पर आता है, और उसका फैलाव एक जैसा होता है।
 * तालिका 400 अलग जन्म-विवरणों और तारीखों पर इसी इंजन से निकाली गई है: [सबसे नीचे के 10%, बीच, सबसे ऊपर के 10%]।
 */
export const SCORE_BASE: Record<string, [number, number, number]> = {
  'panchang-muhurat': [59, 79, 91],
  'nandi-nadi': [46, 62, 77],
  'numerology': [57, 75, 85],
  'micro-timing': [71, 73, 77],
  'hastarekha': [70, 78, 83],
  'angootha': [84, 88, 92],
  'samudrika-forehead': [81, 86, 87],
  'ayur-jyotish': [72, 77, 82],
  'global-vastu': [54, 69, 82],
};

export const CENTER = 60;
const HALF = 17;

export function calibrateScore(id: string, raw: number): number {
  const b = SCORE_BASE[id];
  if (!b) return Math.round(raw);
  const [low, mid, high] = b;
  const d = raw - mid;
  // बहुत कम बदलने वाले शास्त्र को ज़बरदस्ती न फैलाएँ
  const v = CENTER + (d / Math.max(5, d > 0 ? high - mid : mid - low)) * HALF;
  return Math.round(Math.max(24, Math.min(95, v)));
}
