/**
 * सब शास्त्रों का एक ही पैमाना।
 *
 * बिना इसके कुछ शास्त्र हर किसी को 80 से ऊपर देते थे, इसलिए लगभग हर दिन "अच्छा" निकलता था।
 * यहाँ हर शास्त्र का अपना आम अंक (बीच का मान) 60 पर आता है, और उसका फैलाव एक जैसा होता है।
 * तालिका 400 अलग जन्म-विवरणों और तारीखों पर इसी इंजन से निकाली गई है: [सबसे नीचे के 10%, बीच, सबसे ऊपर के 10%]।
 */
export const SCORE_BASE: Record<string, [number, number, number]> = {
  'parashari-dasha': [54, 68, 82],
  'gochar-sav': [51, 60, 71],
  'panchang-muhurat': [59, 79, 91],
  'kp-system': [51, 71, 84],
  'lal-kitab': [68, 78, 87],
  'jaimini': [58, 66, 74],
  'nandi-nadi': [46, 62, 77],
  'numerology': [57, 75, 85],
  'micro-timing': [71, 73, 77],
  'hastarekha': [70, 78, 83],
  'angootha': [84, 88, 92],
  'samudrika-forehead': [81, 86, 87],
  'ayur-jyotish': [72, 77, 82],
  'global-vastu': [54, 69, 82],
  'kp-career': [26, 44, 64],
  'area-career': [59, 66, 72],
  'area-wealth': [60, 67, 74],
  'area-relationships': [59, 65, 72],
  'area-health': [56, 65, 74],
  'area-spiritual': [53, 60, 69],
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

/** जो हर दिन बदलते हैं; बाकी जन्म से जुड़े हैं या महीनों एक जैसे रहते हैं */
const DAILY = new Set(['gochar-sav', 'panchang-muhurat', 'micro-timing']);

/**
 * दिन का कुल अंक। 14 का सीधा औसत बीच में सिमट जाता है और जन्म वाला हिस्सा हर दिन एक ही बात कहता है।
 * इसलिए रोज़ बदलने वाला हिस्सा खुलकर गिना जाता है और जन्म वाला हिस्सा सिर्फ़ झुकाव देता है।
 */
export const STRETCH = { daily: 1.21, birth: 0.73 };
export function spreadOverall(list: { id: string; score: number; weightPct: number }[]): number {
  const part = (daily: boolean) => {
    const rows = list.filter((x) => DAILY.has(x.id) === daily);
    const w = rows.reduce((t, x) => t + x.weightPct, 0);
    return w > 0 ? rows.reduce((t, x) => t + (x.score - CENTER) * x.weightPct, 0) / w : 0;
  };
  return CENTER + part(true) * STRETCH.daily + part(false) * STRETCH.birth;
}
