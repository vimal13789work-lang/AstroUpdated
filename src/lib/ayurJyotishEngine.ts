/**
 * Ayur-Jyotish (Ayurvedic Astro-Biology) Health & Vitality Engine
 *
 * 100% In-House Proprietary & Commercial-Safe (Zero GPL, zero external dependencies).
 * Implements:
 * - Authentic Tridosha Balance (Vata, Pitta, Kapha) from Lagna, Lagnesh, Moon, Sun,
 *   and 1st/6th/8th house occupants & afflictions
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

const PLANET_DOSHA: Record<PlanetKey, { vata: number; pitta: number; kapha: number }> = {
  sun: { vata: 0.2, pitta: 0.8, kapha: 0 },
  moon: { vata: 0.35, pitta: 0, kapha: 0.65 },
  mars: { vata: 0.15, pitta: 0.85, kapha: 0 },
  mercury: { vata: 0.45, pitta: 0.3, kapha: 0.25 },
  jupiter: { vata: 0.1, pitta: 0.2, kapha: 0.7 },
  venus: { vata: 0.25, pitta: 0.1, kapha: 0.65 },
  saturn: { vata: 0.85, pitta: 0, kapha: 0.15 },
  rahu: { vata: 0.8, pitta: 0.15, kapha: 0.05 },
  ketu: { vata: 0.3, pitta: 0.7, kapha: 0 },
};

// Classical Ayurveda Rashi Tatva -> Tridosha mapping:
// Agni (0,4,8)=Pitta, Prithvi (1,5,9)=Kapha/Vata, Vayu (2,6,10)=Vata, Jala (3,7,11)=Kapha
const RASHI_DOSHA: { vata: number; pitta: number; kapha: number }[] = [
  { vata: 0.25, pitta: 0.75, kapha: 0 }, // 0 Mesha
  { vata: 0.2, pitta: 0.2, kapha: 0.6 }, // 1 Vrishabha
  { vata: 0.75, pitta: 0.15, kapha: 0.1 }, // 2 Mithuna
  { vata: 0.1, pitta: 0.2, kapha: 0.7 }, // 3 Karka
  { vata: 0.15, pitta: 0.85, kapha: 0 }, // 4 Simha
  { vata: 0.55, pitta: 0.25, kapha: 0.2 }, // 5 Kanya
  { vata: 0.7, pitta: 0.15, kapha: 0.15 }, // 6 Tula
  { vata: 0.15, pitta: 0.65, kapha: 0.2 }, // 7 Vrishchika
  { vata: 0.25, pitta: 0.65, kapha: 0.1 }, // 8 Dhanu
  { vata: 0.65, pitta: 0.1, kapha: 0.25 }, // 9 Makara
  { vata: 0.75, pitta: 0.15, kapha: 0.1 }, // 10 Kumbha
  { vata: 0.1, pitta: 0.2, kapha: 0.7 }, // 11 Meena
];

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
  let vata = 10;
  let pitta = 10;
  let kapha = 10;

  const addRashiWeight = (rashiIdx: number, weight: number) => {
    const profile = RASHI_DOSHA[(rashiIdx + 12) % 12];
    vata += profile.vata * weight;
    pitta += profile.pitta * weight;
    kapha += profile.kapha * weight;
  };

  const addPlanetWeight = (key: PlanetKey, weight: number) => {
    const profile = PLANET_DOSHA[key];
    vata += profile.vata * weight;
    pitta += profile.pitta * weight;
    kapha += profile.kapha * weight;
  };

  // 1. Lagna Sign & Lagnesh (Primary bodily constitution - Prakriti)
  addRashiWeight(kundali.lagnaRashiIndex, 28);
  const lagneshKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex];
  addPlanetWeight(lagneshKey, 18);

  // 2. Moon Sign & Sun Sign (Mind/Fluids & Agni/Metabolism)
  const moon = kundali.planets.find((p) => p.key === 'moon');
  const sun = kundali.planets.find((p) => p.key === 'sun');
  if (moon) {
    addRashiWeight(moon.rashiIndex, 18);
    addPlanetWeight('moon', moon.isRetrograde ? 6 : 8);
  }
  if (sun) {
    addRashiWeight(sun.rashiIndex, 14);
    addPlanetWeight('sun', sun.dignity === 'exalted' ? 12 : 8);
  }

  // 3. Planets in 1st, 6th, 8th houses & debilitated/combust/retrograde planets (Vikriti stressors)
  const rogaPlanets = kundali.planets.filter((p) => [1, 6, 8, 12].includes(p.house));
  for (const p of rogaPlanets) {
    const houseWeight = p.house === 1 ? 14 : p.house === 6 ? 15 : p.house === 8 ? 12 : 7;
    const stressMult =
      p.dignity === 'debilitated' || p.dignity === 'enemy' || p.isCombust ? 1.35 : 1.0;
    addPlanetWeight(p.key, houseWeight * stressMult);
  }

  const total = Math.max(1, vata + pitta + kapha);
  const vataPct = Math.round((vata / total) * 100);
  const pittaPct = Math.round((pitta / total) * 100);
  const kaphaPct = Math.max(5, 100 - vataPct - pittaPct);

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
    summaryHi: `${kundali.lagnaRashiNameHi} लग्न (स्वामी ${PLANET_NAMES_HI[lagneshKey]}) और चन्द्र-सूर्य विन्यास के अनुसार आपकी प्रकृति ${dominant} है (वात ${vataPct}% · पित्त ${pittaPct}% · कफ ${kaphaPct}%)।`,
    summaryEn: `Based on your ${kundali.lagnaRashiNameHi} Lagna, Lagnesh, Moon/Sun signs and 6th/8th houses, your natal constitution leans Vata ${vataPct}% · Pitta ${pittaPct}% · Kapha ${kaphaPct}%.`,
  };
}
