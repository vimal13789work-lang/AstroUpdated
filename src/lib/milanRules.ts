/**
 * गुण मिलान के साझा नियम: पूरी कुंडली वाला और नक्षत्र वाला, दोनों इंजन यहीं से लेते हैं।
 *
 * गण के अंक: मुहूर्त मार्तण्ड, विवाह प्रकरण 11 (वर देव + वधू मनुष्य 6, उल्टा 5, वर राक्षस + वधू देव 1, बाकी 0)।
 *   दैवज्ञमनोहर (पीयूषधारा 6.30 में) इसी जोड़े को 2 देता है; वर देव + वधू राक्षस को दोनों 0।
 * परिहार: मुहूर्त चिन्तामणि 6.32 (भकूट), 6.33 (गण, ग्रह मैत्री), 6.37 (नाड़ी, गण)।
 * पीयूषधारा 6.31: एक ओर मित्र और दूसरी ओर सम हो तो वह "मित्र" जोड़ी नहीं, इसलिए दोनों ओर मित्रता चाहिए।
 */

/** पंक्ति: वर, स्तंभ: वधू (0 देव, 1 मनुष्य, 2 राक्षस) */
export const GANA_POINTS: number[][] = [
  [6, 6, 0],
  [5, 6, 0],
  [1, 0, 6],
];

export interface MilanMoon {
  nakshatraIndex: number;
  rashiIndex: number;
  pada: number;
}

export interface MilanCancelInput {
  p1: MilanMoon;
  p2: MilanMoon;
  /** राशि स्वामियों की मैत्री के अंक (0-5) */
  lordScore: number;
  /** चन्द्र के नवांश स्वामियों की मैत्री के अंक (0-5) */
  amshaLordScore: number;
  taraScore: number;
  vashyaScore: number;
  sameNadi: boolean;
}

export type SamePlaceRule = 'same-rashi' | 'same-nakshatra' | 'same-pada-differs' | null;

export interface MilanCancellations {
  samePlace: SamePlaceRule;
  nadi: boolean;
  /** नाड़ी दोष नहीं है, या कट गया है: भकूट के परिहार की पहली शर्त */
  nadiClear: boolean;
  gana: 'rashi-lords' | 'amsha-lords' | 'same-place' | null;
  bhakoot: 'lords' | 'tara-vashya' | null;
}

/** चन्द्र का नवांश: 108 पाद मेष से क्रम में */
export const navamshaOfMoon = (m: MilanMoon): number => (m.nakshatraIndex * 4 + (m.pada - 1)) % 12;

export function milanCancellations(i: MilanCancelInput): MilanCancellations {
  const sameRashi = i.p1.rashiIndex === i.p2.rashiIndex;
  const sameNak = i.p1.nakshatraIndex === i.p2.nakshatraIndex;
  const samePlace: SamePlaceRule =
    sameRashi && !sameNak ? 'same-rashi'
    : sameNak && !sameRashi ? 'same-nakshatra'
    : sameNak && sameRashi && i.p1.pada !== i.p2.pada ? 'same-pada-differs'
    : null;
  const nadi = i.sameNadi && samePlace !== null;
  const nadiClear = !i.sameNadi || nadi;
  // 5 अंक = दोनों का एक ही स्वामी, या दोनों ओर मित्रता
  const lords = i.lordScore === 5;
  return {
    samePlace,
    nadi,
    nadiClear,
    gana: lords ? 'rashi-lords' : i.amshaLordScore === 5 ? 'amsha-lords' : samePlace ? 'same-place' : null,
    bhakoot: !nadiClear ? null : lords ? 'lords' : i.taraScore === 3 && i.vashyaScore >= 1 ? 'tara-vashya' : null,
  };
}

/**
 * योनि के अंक: मुहूर्त मार्तण्ड पृ. 49; मुहूर्त चिन्तामणि (केदारदत्त जोशी) पृ. 335 में यही तालिका है।
 * पंक्ति कन्या की, खाना वर का: अश्व, गज, मेष, सर्प, श्वान, मार्जार, मूषक, गौ, महिष, व्याघ्र, मृग, वानर, नकुल, सिंह।
 * अश्व-महिष पर दोनों में 1 छपा है, पर श्लोक इसे महावैर (0) कहता है, इसलिए 0।
 */
const YONI_POINTS: readonly (readonly number[])[] = [
  [4, 2, 3, 2, 2, 3, 3, 3, 0, 1, 3, 2, 2, 1],
  [2, 4, 3, 2, 2, 3, 3, 3, 3, 2, 2, 2, 2, 0],
  [3, 3, 4, 2, 2, 3, 1, 3, 3, 1, 3, 0, 3, 1],
  [2, 2, 2, 4, 2, 2, 1, 1, 2, 2, 2, 2, 0, 2],
  [2, 2, 2, 2, 4, 1, 1, 2, 2, 1, 0, 2, 2, 1],
  [2, 2, 3, 2, 1, 4, 0, 2, 2, 1, 2, 2, 2, 2],
  [2, 2, 2, 1, 1, 0, 4, 2, 2, 2, 2, 2, 2, 1],
  [3, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 3, 1],
  [0, 3, 3, 2, 2, 2, 2, 3, 4, 1, 2, 2, 2, 3],
  [1, 2, 1, 2, 1, 1, 2, 0, 1, 4, 2, 1, 2, 2],
  [3, 2, 3, 2, 0, 2, 2, 3, 2, 1, 4, 2, 2, 2],
  [2, 3, 0, 2, 2, 2, 2, 2, 2, 1, 2, 4, 2, 3],
  [2, 2, 3, 0, 2, 2, 2, 3, 2, 2, 2, 2, 4, 2],
  [1, 0, 1, 2, 1, 2, 1, 1, 3, 2, 2, 2, 2, 4],
];

export function yoniPoints(varYoni: number, kanyaYoni: number): number {
  return YONI_POINTS[kanyaYoni][varYoni];
}
