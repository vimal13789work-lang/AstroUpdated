/**
 * Ayur-Jyotish (Ayurvedic Astro-Biology) Health & Vitality Engine
 *
 * 100% In-House Proprietary & Commercial-Safe (Zero GPL, zero external dependencies).
 * Implements:
 * - Vata, Pitta, Kapha from the Lagna sign, its lord, the Moon sign and planets in the Lagna (BPHS natures)
 * - Kalapurusha Anatomical Vulnerability Audit based on natal 6th/8th/afflicted signs
 * - Dosha-specific Preventative Diet, Dinacharya & Upaay
 */

import { PLANET_NAMES_HI, RASHI_LORD_KEY, RASHI_NAMES_HI } from './jyotishCore';
import type { KundaliData, PlanetKey } from './vedicKundali';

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

const KALAPURUSHA_REGION_HI = [
  'सिर, मस्तिष्क व नेत्र (मेष)',
  'कंठ, गर्दन व थायरॉइड (वृषभ)',
  'कंधे, भुजाएँ व श्वसन तंत्र (मिथुन)',
  'हृदय, वक्ष व भावनात्मक संतुलन (कर्क)',
  'उदर का ऊपरी भाग व पाचन अग्नि (सिंह)',
  'आंतें, यकृत व पाचन तंत्र (कन्या)',
  'कमर का निचला भाग व गुर्दे (तुला)',
  'प्रजनन तंत्र व आंतरिक ऊर्जा केंद्र (वृश्चिक)',
  'जांघें, कूल्हे व यकृत मार्ग (धनु)',
  'घुटने, हड्डियाँ व जोड़ (मकर)',
  'पिंडलियाँ, टखने व रक्त संचार (कुंभ)',
  'पैर, तलवे व गहरी निद्रा (मीन)',
];

export function calculateAyurJyotish(kundali: KundaliData): AyurJyotishReport {
  const lagneshKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex];
  const moon = kundali.planets.find((p) => p.key === 'moon');
  // प्रकृति ग्रंथ से है। कितने गवाह लें और सबको बराबर गिनें, यह ऐप का चुनाव है
  const witnesses: (readonly Dosha[])[] = [
    RASHI_DOSHA[kundali.lagnaRashiIndex % 4],
    PLANET_DOSHA[lagneshKey],
    ...(moon ? [RASHI_DOSHA[moon.rashiIndex % 4]] : []),
    ...kundali.planets.filter((p) => p.house === 1).map((p) => PLANET_DOSHA[p.key]),
  ];
  const share = (d: Dosha) => witnesses.reduce((sum, w) => sum + (w.includes(d) ? 1 / w.length : 0), 0) / witnesses.length;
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
  const sixthOccupants = kundali.planets.filter((p) => p.house === 6);
  const challengedPlanets = kundali.planets.filter(
    (p) => p.dignity === 'debilitated' || p.isCombust || [6, 8].includes(p.house)
  );

  const vulnerabilities: string[] = [
    `षष्ठ भाव (${RASHI_NAMES_HI[sixthRashiIdx]}) के अनुसार: ${KALAPURUSHA_REGION_HI[sixthRashiIdx]}${sixthOccupants.length > 0 ? ` — ${sixthOccupants.map((p) => p.nameHi).join(', ')} स्थित होने से इस अंग व पाचन दिनचर्या पर विशेष सजगता रखें।` : ' की नियमित देखभाल व संतुलित आहार लाभकारी रहेगा।'}`,
    `अष्टम भाव (${RASHI_NAMES_HI[eighthRashiIdx]}) एवं ${PLANET_NAMES_HI[lagneshKey]} लग्नेश के अनुसार: ${KALAPURUSHA_REGION_HI[eighthRashiIdx]} तथा दीर्घकालीन प्राण-ऊर्जा पर तनाव या अनियमित नींद का शीघ्र प्रभाव पड़ सकता है।`,
  ];

  if (challengedPlanets.length > 0) {
    const focusP = challengedPlanets[0];
    vulnerabilities.push(
      `कुंडली में ${focusP.nameHi} (भाव ${focusP.house}) संवेदनशील है — संबंधित रस-रक्तादि धातु व मौसमी बदलाव में अतिरिक्त विश्राम अपनाएँ।`
    );
  } else {
    vulnerabilities.push(
      'सप्त धातु एवं ओज स्थिति संतुलित है; केवल ऋतु-संधि के दिनों में हल्का और सुपाच्य आहार रखें।'
    );
  }

  let upaay: string[];
  if (top.key === 'vata') {
    upaay = [
      'वात संतुलन: गुनगुना जल, शुद्ध देसी घी व तिल के तेल का सौम्य अभ्यंग (मालिश) तथा निश्चित समय पर भोजन एवं निद्रा।',
      'अति ठंडे, रूखे व बासी भोजन से बचें; रात्रि में अश्वगंधा या गुनगुना हल्दी-दूध (चिकित्सकीय परामर्श से) शांतिदायक है।',
      'धीमा अनुलोम-विलोम व भ्रामरी प्राणायाम तंत्रिका तंत्र और अनियमित विचारों को स्थिर करता है।',
    ];
  } else if (top.key === 'pitta') {
    upaay = [
      'पित्त संतुलन: प्रातः आंवला, सौंफ, मिश्री या धनिया-जल का सेवन; अत्यधिक तीखे, तले व अम्लीय पदार्थों में संयम।',
      'सूर्योदय के समय ताम्रपात्र का जल व शीतली/चंद्रभेदी प्राणायाम से जठराग्नि व मानसिक उग्रता शांत रहती है।',
      'देर रात तक स्क्रीन व जागरण से बचें; पैरों के तलवों पर हल्का ठंडा तेल शांत निद्रा देता है।',
    ];
  } else {
    upaay = [
      'कफ संतुलन: सूर्योदय से पूर्व जागरण, हल्का सूर्य नमस्कार या तेज चाल वॉक व गुनगुने पानी में अदरक-तुलसी का सेवन।',
      'रात्रि में दही, अति मीठे व भारी गरिष्ठ भोजन से बचें; शाम ७:३० से पूर्व हल्का सात्त्विक रात्रिभोज करें।',
      'कपालभाति व भस्त्रिका प्राणायाम श्वसन मार्ग और चयापचय (Metabolism) को जाग्रत रखते हैं।',
    ];
  }

  return {
    vataScore: vataPct,
    pittaScore: pittaPct,
    kaphaScore: kaphaPct,
    dominantDoshaHi: dominant,
    anatomicalVulnerabilitiesHi: vulnerabilities,
    preventativeUpaayHi: upaay,
    summaryHi: `${kundali.lagnaRashiNameHi} लग्न, उसका स्वामी ${PLANET_NAMES_HI[lagneshKey]}, चन्द्र राशि और लग्न में बैठे ग्रह: ${witnesses.length} गवाह। इनमें वात का हिस्सा ${vataPct}%, पित्त ${pittaPct}%, कफ ${kaphaPct}%। यह ज्योतिष का रुझान है, शरीर की जाँच नहीं।`,
    summaryEn: `Lagna sign, its lord, the Moon sign and planets in the Lagna give ${witnesses.length} witnesses. Their shares are Vata ${vataPct}%, Pitta ${pittaPct}%, Kapha ${kaphaPct}%. This is an astrological leaning, not a medical test.`,
  };
}
