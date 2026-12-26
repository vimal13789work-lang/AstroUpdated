/**
 * Ayur-Jyotish (Ayurvedic Astro-Biology) Health & Vitality Engine
 *
 * 100% In-House Proprietary & Commercial-Safe (Zero GPL, zero external dependencies).
 * Implements:
 * - Vata, Pitta, Kapha shares: natures from BPHS, which factors to weigh from Vinayak Bhatt's Ayur Jyotish, parts 1-2
 * - Body part of the 6th and 8th signs (BPHS 4.4-5)
 * - Plain daily-routine advice in the app's own words; no herbs, no diagnosis
 */

import { NAKSHATRA_LORDS, PLANET_NAMES_HI, RASHI_LORD_KEY, RASHI_NAMES_HI } from './jyotishCore';
import { VEDIC_ASPECT_OFFSETS, type KundaliData, type PlanetKey } from './vedicKundali';

export interface AyurJyotishReport {
  vataScore: number; // 0..100
  pittaScore: number; // 0..100
  kaphaScore: number; // 0..100
  dominantDoshaHi: string;
  anatomicalVulnerabilitiesHi: string[];
  preventativeUpaayHi: string[];
  summaryHi: string;
  summaryEn: string;
}

type Dosha = 'vata' | 'pitta' | 'kapha';
const ALL: readonly Dosha[] = ['vata', 'pitta', 'kapha'];
/** ग्रहों की प्रकृति: बृ.पा.हो.शा. 3.24-31 */
export const PLANET_DOSHA: Record<PlanetKey, readonly Dosha[]> = {
  sun: ['pitta'], moon: ['vata', 'kapha'], mars: ['pitta'], mercury: ALL, jupiter: ['kapha'],
  venus: ['kapha', 'vata'], saturn: ['vata'], rahu: ['vata'], ketu: ['vata'],
};
/** राशियों की प्रकृति: बृ.पा.हो.शा., राशि स्वरूप 5: पित्त, वात, तीनों, कफ, यही क्रम तीन बार */
export const RASHI_DOSHA: readonly (readonly Dosha[])[] = [['pitta'], ['vata'], ALL, ['kapha']];

/** मेष से मीन: बृ.पा.हो.शा. 4.4-5 */
export const KALAPURUSHA_REGION_HI = ['सिर', 'मुख', 'भुजाएँ', 'हृदय', 'पेट', 'कमर', 'नाभि के नीचे का भाग', 'गुप्त अंग', 'जाँघें', 'घुटने', 'पिंडलियाँ', 'पैर'];

/**
 * विनायक भट्ट, आयुर्ज्योतिष भाग 1 और 2: शरीर लग्न, लग्नेश और लग्न पर दृष्टि से; मन चन्द्र से; साथ में सूर्य।
 * ज़्यादा असर उन ग्रहों का जो उच्च हों, या लग्न, लग्नेश, चन्द्र, सूर्य के नक्षत्र स्वामी हों।
 * प्रकृति पाराशर की रखी है। भट्ट बुध को केवल वात और केतु को पित्त कहते हैं, पाराशर बुध को त्रिदोष और केतु को वात।
 */
export function doshaWitnesses(kundali: KundaliData): { why: string; doshas: readonly Dosha[] }[] {
  const at = (key: PlanetKey) => kundali.planets.find((p) => p.key === key);
  const lordKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex];
  const [lord, moon, sun] = [at(lordKey), at('moon'), at('sun')];
  const lagnaNak = Math.min(26, Math.floor((kundali.lagnaRashiIndex * 30 + kundali.lagnaDegreeInRashi) / (360 / 27)));
  const planet = (key: PlanetKey, why: string) => ({ why, doshas: PLANET_DOSHA[key] });
  const sign = (rashi: number, why: string) => ({ why, doshas: RASHI_DOSHA[rashi % 4] });
  return [
    sign(kundali.lagnaRashiIndex, 'lagna'),
    planet(lordKey, 'lagna-lord'),
    ...kundali.planets.filter((p) => p.rashiIndex === kundali.lagnaRashiIndex).map((p) => planet(p.key, 'in-lagna')),
    ...kundali.planets
      .filter((p) => VEDIC_ASPECT_OFFSETS[p.key].includes(((kundali.lagnaRashiIndex - p.rashiIndex + 12) % 12) + 1))
      .map((p) => planet(p.key, 'aspects-lagna')),
    ...(moon ? [sign(moon.rashiIndex, 'moon')] : []),
    ...(sun ? [sign(sun.rashiIndex, 'sun')] : []),
    planet(NAKSHATRA_LORDS[lagnaNak], 'lagna-star'),
    ...[lord, moon, sun].flatMap((p) => (p ? [planet(NAKSHATRA_LORDS[p.nakshatraIndex], `${p.key}-star`)] : [])),
    ...kundali.planets.filter((p) => p.dignity === 'exalted').map((p) => planet(p.key, 'exalted')),
  ];
}

export function calculateAyurJyotish(kundali: KundaliData): AyurJyotishReport {
  const lagneshKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex];
  const witnesses = doshaWitnesses(kundali); // सबको बराबर गिनना ऐप का चुनाव है
  const share = (d: Dosha) => witnesses.reduce((sum, w) => sum + (w.doshas.includes(d) ? 1 / w.doshas.length : 0), 0) / witnesses.length;
  const vataPct = Math.round(share('vata') * 100);
  const pittaPct = Math.round(share('pitta') * 100);
  const kaphaPct = 100 - vataPct - pittaPct;

  const doshaList: { key: 'vata' | 'pitta' | 'kapha'; score: number; labelHi: string; labelEn: string }[] = [
    { key: 'vata', score: vataPct, labelHi: 'वात (Vata)', labelEn: 'Vata' },
    { key: 'pitta', score: pittaPct, labelHi: 'पित्त (Pitta)', labelEn: 'Pitta' },
    { key: 'kapha', score: kaphaPct, labelHi: 'कफ (Kapha)', labelEn: 'Kapha' },
  ];
  const sortedDoshas = doshaList.sort((a, b) => b.score - a.score);

  const top = sortedDoshas[0];
  const second = sortedDoshas[1];
  const dominant =
    top.score - second.score <= 6
      ? `${top.labelHi.split(' ')[0]}–${second.labelHi.split(' ')[0]} द्वंद्वज प्रकृति (${top.key.toUpperCase()}-${second.key.toUpperCase()})`
      : `${top.labelHi.split(' ')[0]} प्रधान (${top.labelEn} Dominant)`;

  const sixthRashiIdx = (kundali.lagnaRashiIndex + 5) % 12;
  const eighthRashiIdx = (kundali.lagnaRashiIndex + 7) % 12;
  const lagnesh = kundali.planets.find((p) => p.key === lagneshKey);
  const vulnerabilities: string[] = [
    `छठे घर की राशि ${RASHI_NAMES_HI[sixthRashiIdx]} का अंग: ${KALAPURUSHA_REGION_HI[sixthRashiIdx]}। इसका रोज़ ख़याल रखें।`,
    `आठवें घर की राशि ${RASHI_NAMES_HI[eighthRashiIdx]} का अंग: ${KALAPURUSHA_REGION_HI[eighthRashiIdx]}। इसका रोज़ ख़याल रखें।`,
    lagnesh && [6, 8, 12].includes(lagnesh.house)
      ? `लग्न का स्वामी ${lagnesh.nameHi} घर ${lagnesh.house} में है। परंपरा ऐसे में नींद, खाना और आराम नियम से रखने को कहती है।`
      : 'लग्न का स्वामी 6, 8 या 12 में नहीं है; परंपरा इसे अच्छा सहारा मानती है।',
  ];

  let upaay: string[];
  if (top.key === 'vata') {
    upaay = ['वात के लिए: गरम, ताज़ा खाना और सोने-खाने का एक तय समय।', 'बहुत ठंडा और रूखा खाना कम करें।', 'दिन में कुछ मिनट धीमी, आराम वाली साँस लें।'];
  } else if (top.key === 'pitta') {
    upaay = ['पित्त के लिए: बहुत तीखा और तला खाना कम करें, पानी समय से पिएँ।', 'तेज़ धूप में ज़्यादा देर न रहें।', 'देर रात तक न जागें; गुस्से में जवाब देने से पहले रुकें।'];
  } else {
    upaay = ['कफ के लिए: रोज़ टहलें और हल्का खाना खाएँ।', 'रात का खाना हल्का और जल्दी रखें।', 'दिन में ज़्यादा न सोएँ।'];
  }
  upaay.push('तकलीफ़ हो तो डॉक्टर से मिलें; यह इलाज नहीं है।');

  return {
    vataScore: vataPct,
    pittaScore: pittaPct,
    kaphaScore: kaphaPct,
    dominantDoshaHi: dominant,
    anatomicalVulnerabilitiesHi: vulnerabilities,
    preventativeUpaayHi: upaay,
    summaryHi: `लग्न, उसका स्वामी, चन्द्र, सूर्य, इनके नक्षत्र स्वामी, लग्न में बैठे या उसे देखते ग्रह और उच्च ग्रह: कुल ${witnesses.length} बातें गिनीं। इनमें वात का हिस्सा ${vataPct}%, पित्त ${pittaPct}%, कफ ${kaphaPct}%। यह ज्योतिष का रुझान है, शरीर की जाँच नहीं।`,
    summaryEn: `Lagna, its lord, the Moon, the Sun, their star lords, planets in or aspecting the Lagna, and exalted planets: ${witnesses.length} factors counted. Their shares are Vata ${vataPct}%, Pitta ${pittaPct}%, Kapha ${kaphaPct}%. This is an astrological leaning, not a medical test.`,
  };
}
