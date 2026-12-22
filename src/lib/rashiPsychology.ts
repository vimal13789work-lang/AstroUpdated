/** राशि मनोविज्ञान: रडार और खूबियाँ ग्रह-बल इंजन से, स्वभाव चन्द्र राशि के तत्व से। */
import type { KundaliData, PlanetKey } from './vedicKundali';
import type { PlainReading } from './plainReading';
import { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import { computeNatalBehaviourProfile } from './vedicBehaviour';

export interface RashiTrait {
  id: string;
  nameHi: string;
  nameEn: string;
  tipHi: string;
  tipEn: string;
  /** 0..100 */
  score: number;
}

export interface RashiPsychologyReport {
  moonRashiHi: string;
  traits: RashiTrait[];
  strengths: RashiTrait[];
  growth: RashiTrait[];
  descriptionHi: string;
  descriptionEn: string;
  plain: PlainReading;
}

const TRAITS: (Omit<RashiTrait, 'score'> & { planets: PlanetKey[] })[] = [
  { id: 'depth', nameHi: 'भावनात्मक गहराई', nameEn: 'Emotional depth', planets: ['moon'], tipHi: 'मन की बात किसी अपने से रोज़ कहें।', tipEn: 'Share your feelings with someone close daily.' },
  { id: 'intuition', nameHi: 'अन्तर्ज्ञान', nameEn: 'Intuition', planets: ['jupiter', 'ketu'], tipHi: 'दिन में कुछ मिनट शांत बैठें।', tipEn: 'Sit quietly for a few minutes daily.' },
  { id: 'resilience', nameHi: 'सहनशक्ति', nameEn: 'Resilience', planets: ['saturn', 'mars'], tipHi: 'एक छोटी आदत 21 दिन बिना नागा निभाएँ।', tipEn: 'Keep one small habit for 21 days.' },
  { id: 'creativity', nameHi: 'रचनात्मकता', nameEn: 'Creativity', planets: ['venus', 'mercury'], tipHi: 'हफ़्ते में एक बार कुछ नया बनाएँ या लिखें।', tipEn: 'Make or write something new once a week.' },
  { id: 'leadership', nameHi: 'नेतृत्व', nameEn: 'Leadership', planets: ['sun', 'mars'], tipHi: 'छोटे काम की ज़िम्मेदारी खुद आगे बढ़कर लें।', tipEn: 'Volunteer to lead one small task.' },
  { id: 'empathy', nameHi: 'सहानुभूति', nameEn: 'Empathy', planets: ['moon', 'venus'], tipHi: 'जवाब देने से पहले सामने वाले की पूरी बात सुनें।', tipEn: 'Hear people out before you reply.' },
];

export function buildRashiPsychology(kundali: KundaliData): RashiPsychologyReport {
  const power = calculateKundaliGrahaPowerReport(kundali);
  const nature = computeNatalBehaviourProfile(kundali);
  const of = (key: PlanetKey) => power.planetProfiles.find((p) => p.planet.key === key)?.effectivePower ?? 50;
  const traits = TRAITS.map(({ planets, ...t }) => ({
    ...t,
    score: Math.round(planets.reduce((a, k) => a + of(k), 0) / planets.length),
  }));
  const ranked = [...traits].sort((a, b) => b.score - a.score);
  const strengths = ranked.slice(0, 2);
  const growth = ranked.slice(-2).reverse();
  const moonRashiHi = kundali.avakahada.janmaRashiHi;
  const base = nature.plain;
  return {
    moonRashiHi,
    traits,
    strengths,
    growth,
    descriptionHi: `चन्द्र राशि ${moonRashiHi} (${nature.tattvaHi}): ${nature.cognitiveStyleHi}। भावनात्मक शक्ति: ${nature.emotionalStrengthHi}। तनाव संकेत: ${nature.stressTriggerHi}।`,
    descriptionEn: `Moon sign ${moonRashiHi}: ${nature.cognitiveStyleEn}. Emotional strength: ${nature.emotionalStrengthEn}. Stress trigger: ${nature.stressTriggerEn}.`,
    plain: {
      tone: 'good',
      meaningHi: base?.meaningHi ?? `आपकी सबसे बड़ी खूबी ‘${strengths[0].nameHi}’ है।`,
      meaningEn: base?.meaningEn ?? `Your biggest quality is ${strengths[0].nameEn.toLowerCase()}.`,
      effectHi: `आपकी सबसे बड़ी खूबी ‘${strengths[0].nameHi}’ है और सबसे ज़्यादा सुधार ‘${growth[0].nameHi}’ में हो सकता है।`,
      effectEn: `Your biggest quality is ${strengths[0].nameEn.toLowerCase()}; ${growth[0].nameEn.toLowerCase()} has the most room to grow.`,
      actionHi: growth[0].tipHi,
      actionEn: growth[0].tipEn,
    },
  };
}
