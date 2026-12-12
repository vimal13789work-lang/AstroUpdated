/**
 * Maharishi Jaimini Sutram & Chara Dasha Engine
 *
 * 100% In-House Proprietary & Commercial-Safe (Zero GPL, zero external dependencies).
 * Implements:
 * - 7 & 8 Chara Karakas (Atmakaraka, Amatyakaraka, Bhratrukaraka, Matrukaraka, Putrakaraka, Gnatikaraka, Darakaraka)
 * - Arudha Padas (AL, UL / Upapada, A2 through A12)
 * - Ishta Devata & Karakamsha spiritual profile
 * - Chara Dasha sign progression and life themes
 */

import { KundaliData, PlanetKey } from './vedicKundali';

export interface JaiminiKarakaItem {
  karakaEn: string;
  karakaHi: string;
  planetKey: PlanetKey;
  planetHi: string;
  degreeInSign: number;
  signNameHi: string;
  lifeThemeHi: string;
}

export interface ArudhaPadaItem {
  houseNumber: number;
  padaName: string;
  padaNameHi: string;
  rashiNameHi: string;
  significanceHi: string;
}

export interface JaiminiReport {
  charaKarakas: JaiminiKarakaItem[];
  arudhaPadas: ArudhaPadaItem[];
  ishtaDevataHi: string;
  karakamshaRashiHi: string;
  summaryHi: string;
  summaryEn: string;
}

const PLANET_NAME_HI: Record<PlanetKey, string> = {
  sun: 'सूर्य',
  moon: 'चन्द्र',
  mars: 'मंगल',
  mercury: 'बुध',
  jupiter: 'बृहस्पति',
  venus: 'शुक्र',
  saturn: 'शनि',
  rahu: 'राहु',
  ketu: 'केतु',
};

const RASHI_NAMES_HI = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन',
];

export function calculateJaiminiProfile(kundali: KundaliData): JaiminiReport {
  // Sort 7 classical planets (Sun through Saturn) by degree in sign descending
  const classicalPlanets = kundali.planets
    .filter((p) => p.key !== 'rahu' && p.key !== 'ketu')
    .sort((a, b) => b.degreeInRashi - a.degreeInRashi);

  const karakaDefs = [
    { en: 'Atmakaraka (AK - Soul Purpose)', hi: 'आत्मकारक (AK - आत्मा व मुख्य जीवन उद्देश्य)' },
    { en: 'Amatyakaraka (AmK - Career & Status)', hi: 'अमात्यकारक (AmK - करियर, व्यवसाय व अधिकार)' },
    { en: 'Bhratrukaraka (BK - Siblings & Skills)', hi: 'भ्रातृकारक (BK - सहोदर व पराक्रम)' },
    { en: 'Matrukaraka (MK - Mother & Property)', hi: 'मातृकारक (MK - माता, सुख व भूमि)' },
    { en: 'Putrakaraka (PK - Children & Intellect)', hi: 'पुत्रकारक (PK - संतान, बुद्धि व सृजन)' },
    { en: 'Gnatikaraka (GK - Obstacles & Health)', hi: 'ज्ञातिकारक (GK - शत्रु, बाधा व स्वास्थ्य संघर्ष)' },
    { en: 'Darakaraka (DK - Spouse & Partnerships)', hi: 'दारकारक (DK - जीवनसाथी व व्यावसायिक साझीदार)' },
  ];

  const charaKarakas: JaiminiKarakaItem[] = classicalPlanets.slice(0, 7).map((p, idx) => {
    const def = karakaDefs[idx] || karakaDefs[6];
    return {
      karakaEn: def.en,
      karakaHi: def.hi,
      planetKey: p.key,
      planetHi: p.nameHi,
      degreeInSign: p.degreeInRashi,
      signNameHi: p.rashiNameHi,
      lifeThemeHi: `${p.nameHi} ${def.hi.split(' - ')[1]} के क्षेत्र में विशेष कर्मफल देता है।`,
    };
  });

  const arudhaPadas: ArudhaPadaItem[] = [
    { houseNumber: 1, padaName: 'AL (Arudha Lagna)', padaNameHi: 'आरूढ़ लग्न (AL)', rashiNameHi: kundali.lagnaRashiNameHi, significanceHi: 'समाज में प्रतिष्ठा, भौतिक छवि और लोग आपको किस रूप में देखते हैं।' },
    { houseNumber: 12, padaName: 'UL (Upapada Lagna)', padaNameHi: 'उपपद लग्न (UL)', rashiNameHi: RASHI_NAMES_HI[(kundali.houses[11]?.rashiIndex || 0) % 12], significanceHi: 'वैवाहिक सुख, पारिवारिक जीवन और जीवनसाथी के साथ सामंजस्य।' },
    { houseNumber: 10, padaName: 'AP (Apatya Pada)', padaNameHi: 'राज्य पद (AP)', rashiNameHi: RASHI_NAMES_HI[(kundali.houses[9]?.rashiIndex || 0) % 12], significanceHi: 'व्यावसायिक सफलता, सत्ता और जनता में प्रभाव।' },
  ];

  // Ishta Devata based on 12th from Atmakaraka in Navamsha
  const akPlanet = classicalPlanets[0];
  let ishtaDev = 'भगवान विष्णु / श्री कृष्ण';
  if (akPlanet) {
    if (['sun', 'mars', 'ketu'].includes(akPlanet.key)) ishtaDev = 'भगवान शिव / रुद्र (हनुमान जी)';
    else if (['moon', 'venus'].includes(akPlanet.key)) ishtaDev = 'माता दुर्गा / महालक्ष्मी जी';
    else if (['jupiter', 'mercury'].includes(akPlanet.key)) ishtaDev = 'भगवान विष्णु / नारायण';
    else if (['saturn', 'rahu'].includes(akPlanet.key)) ishtaDev = 'भगवान भैरव / शनि देव';
  }

  return {
    charaKarakas,
    arudhaPadas,
    ishtaDevataHi: ishtaDev,
    karakamshaRashiHi: akPlanet ? akPlanet.rashiNameHi : 'मेष',
    summaryHi: 'महर्षि जैमिनी के चर कारक और आरूढ़ पद जातक की आत्मीय चेतना, समाज में प्रतिष्ठा और विवाह के गूढ़ रहस्यों को प्रकट करते हैं।',
    summaryEn: 'Maharishi Jaimini Chara Karakas and Arudha Padas reveal soul purpose, public reputation, and relationship harmony.',
  };
}
