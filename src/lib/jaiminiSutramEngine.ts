/**
 * Maharishi Jaimini Sutram & Chara Dasha Engine
 *
 * 100% In-House Proprietary & Commercial-Safe (Zero GPL, zero external dependencies).
 * Implements:
 * - 7 Chara Karakas (Atmakaraka..Darakaraka) + D9 Navamsha Karakamsa & 12th-from-Karakamsa Ishta Devata
 * - Authentic Arudha Padas (AL, A2..A11, UL/A12) with 1st/7th -> 10th/4th exception & dual-lord strength rules
 * - Classical Jaimini Chara Dasha sign progression (Savya/Apasavya odd/even directions & authentic year lengths)
 */

import {
  getJaiminiSchool,
  PLANET_NAMES_HI,
  RASHI_LORD_KEY,
  RASHI_NAMES_EN,
  RASHI_NAMES_HI,
} from './jyotishCore';
import { calculateJaiminiProfile as calculateDeepJaiminiProfile } from './kundaliDeepSuiteEngine';
import { KundaliData, PlanetKey } from './vedicKundali';

export interface JaiminiKarakaItem {
  karakaEn: string;
  karakaHi: string;
  planetKey: PlanetKey;
  planetHi: string;
  degreeInSign: number;
  signNameHi: string;
  navamshaSignHi?: string;
  lifeThemeHi: string;
}

export interface ArudhaPadaItem {
  houseNumber: number;
  padaName: string;
  padaNameHi: string;
  rashiIndex?: number;
  rashiNameHi: string;
  rashiNameEn?: string;
  significanceHi: string;
}

export interface CharaDashaPeriod {
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  years: number;
  startAge: number;
  endAge: number;
  isCurrent: boolean;
  themeHi: string;
}

export interface JaiminiReport {
  charaKarakas: JaiminiKarakaItem[];
  arudhaPadas: ArudhaPadaItem[];
  ishtaDevataHi: string;
  karakamshaRashiHi: string;
  charaDasha?: CharaDashaPeriod[];
  activeCharaDasha?: CharaDashaPeriod | null;
  summaryHi: string;
  summaryEn: string;
}

// Traditional Jaimini dual-lordship comparison for Scorpio (Mars vs Ketu) & Aquarius (Saturn vs Rahu)
function pickStrongerSignLordRashi(kundali: KundaliData, rashiIdx: number): { lordKey: PlanetKey; lordRashiIndex: number } {
  const findRashi = (key: PlanetKey) =>
    kundali.planets.find((p) => p.key === key)?.rashiIndex ?? rashiIdx;

  const countOccupants = (sign: number) =>
    kundali.planets.filter((p) => p.rashiIndex === sign).length;

  const dignityRank = (key: PlanetKey): number => {
    const p = kundali.planets.find((pl) => pl.key === key);
    if (!p) return 0;
    const map = { exalted: 5, own: 4, friend: 3, neutral: 2, enemy: 1, debilitated: 0 };
    return map[p.dignity] + (p.isVargottama ? 1 : 0);
  };

  if (rashiIdx === 7) {
    // Scorpio: Mars vs Ketu
    const rMars = findRashi('mars');
    const rKetu = findRashi('ketu');
    // दो स्वामियों में से एक ही अपनी राशि में बैठा हो तो दूसरा लिया जाता है
    if (rMars === 7 && rKetu !== 7) return { lordKey: 'ketu', lordRashiIndex: rKetu };
    if (rKetu === 7 && rMars !== 7) return { lordKey: 'mars', lordRashiIndex: rMars };
    const scoreMars = countOccupants(rMars) * 10 + dignityRank('mars');
    const scoreKetu = countOccupants(rKetu) * 10 + dignityRank('ketu');
    return scoreKetu > scoreMars
      ? { lordKey: 'ketu', lordRashiIndex: rKetu }
      : { lordKey: 'mars', lordRashiIndex: rMars };
  }

  if (rashiIdx === 10) {
    // Aquarius: Saturn vs Rahu
    const rSat = findRashi('saturn');
    const rRahu = findRashi('rahu');
    if (rSat === 10 && rRahu !== 10) return { lordKey: 'rahu', lordRashiIndex: rRahu };
    if (rRahu === 10 && rSat !== 10) return { lordKey: 'saturn', lordRashiIndex: rSat };
    const scoreSat = countOccupants(rSat) * 10 + dignityRank('saturn');
    const scoreRahu = countOccupants(rRahu) * 10 + dignityRank('rahu');
    return scoreRahu > scoreSat
      ? { lordKey: 'rahu', lordRashiIndex: rRahu }
      : { lordKey: 'saturn', lordRashiIndex: rSat };
  }

  const baseLord = RASHI_LORD_KEY[rashiIdx];
  return { lordKey: baseLord, lordRashiIndex: findRashi(baseLord) };
}

/**
 * Authentic Jaimini Arudha Pada calculation:
 * Distance from House Sign (H) to its Lord's Sign (L) is projected forward from L.
 * Classical Jaimini Exception (Sutra 1.1.30–31):
 * If the projected Pada falls in House H (1st from H) -> shift to 10th from H.
 * If it falls in 7th from H -> shift to 4th from H.
 */
function computeArudhaRashiIndex(kundali: KundaliData, houseNumber: number): number {
  const houseRashiIdx = (kundali.lagnaRashiIndex + houseNumber - 1) % 12;
  const { lordRashiIndex } = pickStrongerSignLordRashi(kundali, houseRashiIdx);

  // Count inclusively: steps = (lordRashi - houseRashi + 12) % 12
  const steps = (lordRashiIndex - houseRashiIdx + 12) % 12;
  let padaRashiIdx = (lordRashiIndex + steps) % 12;

  const relFromHouse = (padaRashiIdx - houseRashiIdx + 12) % 12;
  if (relFromHouse === 0) {
    // Same sign -> 10th from house (+9 steps)
    padaRashiIdx = (houseRashiIdx + 9) % 12;
  } else if (relFromHouse === 6) {
    // 7th from house -> 4th from house (+3 steps)
    padaRashiIdx = (houseRashiIdx + 3) % 12;
  }
  return padaRashiIdx;
}

// Traditional Jaimini Chara Dasha Savya/Apasavya progression
// Direct signs (1,2,3,7,8,9 in Aries=1..Pisces=12? Standard K.N. Rao rule:
// Direct (Pradakshina): Aries, Taurus, Gemini, Libra, Scorpio, Sagittarius (0,1,2, 6,7,8)
// Reverse (Apradakshina): Cancer, Leo, Virgo, Capricorn, Aquarius, Pisces (3,4,5, 9,10,11)
const DIRECT_PADA_SIGNS = new Set([0, 1, 2, 6, 7, 8]);

const CHARA_DASHA_THEMES: Record<number, string> = {
  0: 'नया आरंभ, नेतृत्व, साहस और स्वतंत्र पहल',
  1: 'स्थायी धन, परिवार-सुख, वाणी और संसाधन निर्माण',
  2: 'संवाद, लेखन, व्यापार, कौशल और छोटी यात्राएँ',
  3: 'गृह-सुख, माता, वाहन, भावनात्मक सुरक्षा व भूमि',
  4: 'रचनात्मकता, संतान, विद्या, अधिकार व सम्मान',
  5: 'सेवा, स्वास्थ्य अनुशासन, प्रतियोगिता पर विजय',
  6: 'विवाह, व्यावसायिक साझेदारी और जनसंपर्क',
  7: 'गहन शोध, परिवर्तन, आध्यात्मिक अनुभव व धैर्य',
  8: 'उच्च ज्ञान, भाग्य, धर्म, गुरु-आशीर्वाद व लंबी यात्रा',
  9: 'कर्मक्षेत्र, पदोन्नति, प्रतिष्ठा व उत्तरदायित्व',
  10: 'आय वृद्धि, मित्र-सहयोग और बड़े लक्ष्यों की सिद्धि',
  11: 'विदेश संपर्क, आंतरिक शांति, दान और मोक्ष चिंतन',
};

export function calculateJaiminiCharaDasha(
  kundali: KundaliData,
  currentAgeYears?: number
): CharaDashaPeriod[] {
  const lagnaSign = kundali.lagnaRashiIndex;
  const school = getJaiminiSchool();
  // Standard K.N. Rao Chara Dasha progression direction depends on 9th house sign!
  const ninthSign = (lagnaSign + 8) % 12;
  const stepDir = DIRECT_PADA_SIGNS.has(ninthSign) ? 1 : -1;

  const refDate = new Date();
  const [byStr, bmStr, bdStr] = (kundali.birthDateStr || '1995-01-01').split('-');
  const birthTimeApprox = new Date(Number(byStr) || 1995, (Number(bmStr) || 1) - 1, Number(bdStr) || 1);
  const ageNow =
    typeof currentAgeYears === 'number'
      ? currentAgeYears
      : Math.max(0, (refDate.getTime() - birthTimeApprox.getTime()) / (365.2425 * 86400000));

  const periods: CharaDashaPeriod[] = [];
  let cursorAge = 0;

  for (let i = 0; i < 12; i++) {
    const signIdx = (((lagnaSign + i * stepDir) % 12) + 12) % 12;
    const { lordKey, lordRashiIndex } = pickStrongerSignLordRashi(kundali, signIdx);
    const lordPlanet = kundali.planets.find((p) => p.key === lordKey);

    let rawYears: number;
    if (lordRashiIndex === signIdx) {
      rawYears = 12;
    } else {
      const countForward = DIRECT_PADA_SIGNS.has(signIdx);
      const distance = countForward
        ? (lordRashiIndex - signIdx + 12) % 12
        : (signIdx - lordRashiIndex + 12) % 12;
      rawYears = distance; // 1..11 because distance != 0
    }

    // दो परंपराएँ मिलाई नहीं जातीं: +1/-1 तभी जब सेटिंग में वह पद्धति चुनी हो
    let years = rawYears;
    if (school === 'uchcha-neecha') {
      if (lordPlanet?.dignity === 'exalted') years = Math.min(12, years + 1);
      else if (lordPlanet?.dignity === 'debilitated') years = Math.max(1, years - 1);
    }

    const startAge = cursorAge;
    const endAge = cursorAge + years;
    cursorAge = endAge;

    const houseNum = ((signIdx - lagnaSign + 12) % 12);
    periods.push({
      rashiIndex: signIdx,
      rashiNameHi: RASHI_NAMES_HI[signIdx],
      rashiNameEn: RASHI_NAMES_EN[signIdx],
      years,
      startAge,
      endAge,
      isCurrent: ageNow >= startAge && ageNow < endAge,
      themeHi: CHARA_DASHA_THEMES[houseNum] ?? CHARA_DASHA_THEMES[0],
    });
  }

  return periods;
}

const PADA_DESCRIPTIONS: { house: number; code: string; nameHi: string; sigHi: string }[] = [
  { house: 1, code: 'AL (Arudha Lagna)', nameHi: 'आरूढ़ लग्न (AL)', sigHi: 'समाज में आपकी प्रतिष्ठा, भौतिक छवि और लोग आपको किस रूप में देखते हैं।' },
  { house: 12, code: 'UL (Upapada Lagna)', nameHi: 'उपपद लग्न (UL)', sigHi: 'वैवाहिक सुख, पारिवारिक जीवन और जीवनसाथी के साथ सामंजस्य।' },
  { house: 10, code: 'A10 (Rajya Pada)', nameHi: 'राज्य पद (A10)', sigHi: 'व्यावसायिक सफलता, सत्ता, पद-प्रतिष्ठा और कार्यक्षेत्र में प्रभाव।' },
  { house: 2, code: 'A2 (Dhana Pada)', nameHi: 'धन पद (A2)', sigHi: 'प्रत्यक्ष संपत्ति, कुटुंब सहयोग और आर्थिक संसाधन प्रवाह।' },
  { house: 4, code: 'A4 (Matri Pada)', nameHi: 'मातृ व वाहन पद (A4)', sigHi: 'गृह-सुख, अचल संपत्ति, वाहन व माता का सानिध्य।' },
  { house: 5, code: 'A5 (Mantra Pada)', nameHi: 'मंत्र व संतान पद (A5)', sigHi: 'बौद्धिक सृजन, संतान प्रगति, मंत्र सिद्धि व विद्या।' },
  { house: 7, code: 'A7 (Dara Pada)', nameHi: 'दार व व्यापार पद (A7)', sigHi: 'साझेदारी, ग्राहक-संबंध और वैवाहिक व्यवहार का बाह्य रूप।' },
  { house: 9, code: 'A9 (Bhagya Pada)', nameHi: 'भाग्य पद (A9)', sigHi: 'सौभाग्य, धर्म-कर्म, उच्च मार्गदर्शन और लंबी यात्राएँ।' },
  { house: 11, code: 'A11 (Labha Pada)', nameHi: 'लाभ पद (A11)', sigHi: 'आय के स्रोत, सामाजिक नेटवर्क और इच्छापूर्ति।' },
  { house: 3, code: 'A3 (Vikrama Pada)', nameHi: 'विक्रम पद (A3)', sigHi: 'साहस, सहोदर संबंध, लेखन व स्वयं के प्रयास।' },
  { house: 6, code: 'A6 (Roga/Shatru Pada)', nameHi: 'शत्रु-सेवा पद (A6)', sigHi: 'रोग-निवारण, ऋण प्रबंधन व प्रतिस्पर्धा में विजय।' },
  { house: 8, code: 'A8 (Mrityu/Shodha Pada)', nameHi: 'शोध व परिवर्तन पद (A8)', sigHi: 'गूढ़ अनुसंधान, पैतृक विरासत व अचानक परिवर्तन।' },
];

export function calculateJaiminiProfile(kundali: KundaliData): JaiminiReport {
  // Use canonical D9-aware Karakamsa & Chara Karaka profile from kundaliDeepSuiteEngine
  const deep = calculateDeepJaiminiProfile(kundali);

  const karakaDefs = [
    { en: 'Atmakaraka (AK - Soul Purpose)', hi: 'आत्मकारक (AK - आत्मा व मुख्य जीवन उद्देश्य)' },
    { en: 'Amatyakaraka (AmK - Career & Status)', hi: 'अमात्यकारक (AmK - करियर, व्यवसाय व अधिकार)' },
    { en: 'Bhratrukaraka (BK - Siblings & Skills)', hi: 'भ्रातृकारक (BK - सहोदर व पराक्रम)' },
    { en: 'Matrukaraka (MK - Mother & Property)', hi: 'मातृकारक (MK - माता, सुख व भूमि)' },
    { en: 'Putrakaraka (PK - Children & Intellect)', hi: 'पुत्रकारक (PK - संतान, बुद्धि व सृजन)' },
    { en: 'Gnatikaraka (GK - Obstacles & Health)', hi: 'ज्ञातिकारक (GK - शत्रु, बाधा व स्वास्थ्य संघर्ष)' },
    { en: 'Darakaraka (DK - Spouse & Partnerships)', hi: 'दारकारक (DK - जीवनसाथी व व्यावसायिक साझीदार)' },
  ];

  const charaKarakas: JaiminiKarakaItem[] = deep.karakas.map((k, idx) => {
    const def = karakaDefs[idx] || karakaDefs[6];
    return {
      karakaEn: def.en,
      karakaHi: def.hi,
      planetKey: k.planetKey,
      planetHi: PLANET_NAMES_HI[k.planetKey] ?? k.planetNameHi,
      degreeInSign: k.degreeInSign,
      signNameHi: RASHI_NAMES_HI[k.rashiIndex],
      navamshaSignHi: RASHI_NAMES_HI[k.navamshaRashiIndex],
      lifeThemeHi: `${k.planetNameHi} (${RASHI_NAMES_HI[k.rashiIndex]} · D9 ${RASHI_NAMES_HI[k.navamshaRashiIndex]}) ${def.hi.split(' - ')[1]} के क्षेत्र में विशेष कर्मफल देता है।`,
    };
  });

  // Compute all 12 authentic Arudha Padas (keeping AL, UL, A10 leading for concise card lists)
  const arudhaPadas: ArudhaPadaItem[] = PADA_DESCRIPTIONS.map((spec) => {
    const rashiIdx = computeArudhaRashiIndex(kundali, spec.house);
    return {
      houseNumber: spec.house,
      padaName: spec.code,
      padaNameHi: spec.nameHi,
      rashiIndex: rashiIdx,
      rashiNameHi: RASHI_NAMES_HI[rashiIdx],
      rashiNameEn: RASHI_NAMES_EN[rashiIdx],
      significanceHi: spec.sigHi,
    };
  });

  const charaDasha = calculateJaiminiCharaDasha(kundali);
  const activeCharaDasha = charaDasha.find((p) => p.isCurrent) ?? charaDasha[0] ?? null;
  const karakamshaRashiHi = RASHI_NAMES_HI[deep.karakamsaRashiIndex] ?? 'मेष';

  return {
    charaKarakas,
    arudhaPadas,
    ishtaDevataHi: deep.ishtaDevataHi,
    karakamshaRashiHi,
    charaDasha,
    activeCharaDasha,
    summaryHi: `महर्षि जैमिनी विश्लेषण: आत्मकारक ${charaKarakas[0]?.planetHi} नवांश में ${karakamshaRashiHi} (काराकांश) में हैं, इष्टदेव ${deep.ishtaDevataHi}, आरूढ़ लग्न (AL) ${arudhaPadas[0]?.rashiNameHi} तथा उपपद लग्न (UL) ${arudhaPadas[1]?.rashiNameHi} में स्थित है।`,
    summaryEn: `Maharishi Jaimini synthesis: Atmakaraka ${deep.atmakaraka.planetKey.toUpperCase()} forms D9 Karakamsa in ${RASHI_NAMES_EN[deep.karakamsaRashiIndex]} (Ishta Devata: ${deep.ishtaDevataEn}); Arudha Lagna (AL) falls in ${arudhaPadas[0]?.rashiNameEn} and Upapada (UL) in ${arudhaPadas[1]?.rashiNameEn}.`,
  };
}
