/**
 * नतीजा पाराशरी क्रम से: पहले जन्म का वादा, फिर दशा, फिर गोचर।
 * ----------------------------------------------------------------------------
 * यहाँ प्रतिशत नहीं, नियम गिने जाते हैं: हर नियम +1, 0 या -1 देता है और उसका कारण साथ लिखा जाता है।
 * दशा का मत दो गिना जाता है, क्योंकि पाराशरी में फल दशा देती है और गोचर उसे समय देता है।
 * केपी, जैमिनी और लाल किताब यह नतीजा नहीं बदलते; उनकी राय अलग दिखती है।
 */
import type { AshtakavargaReport } from './ashtakavarga';
import { analyzeLagnaFunctionalNature, evaluateGocharVedhaAndAshtakavarga } from './advancedParashariEngine';
import { areaDasha, areaHouse, areaLord, areaTransit } from './areaEvidence';
import type { AreaSpec } from './combinedVerdict';
import type { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_LORD_KEY, SEVEN_GRAHAS } from './jyotishCore';
import { buildNormalizedPlanetMap } from './planetNormalizer';
import { evidenceValue, toneFromValue } from './softGrade';
import type { Vote } from './threeSigns';
import type { KundaliData, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';

export type VerdictTier = 'ati-uttam' | 'uttam' | 'madhyam' | 'savdhan';

export interface SignReading {
  vote: Vote;
  reasonHi: string;
  reasonEn: string;
}

const sign = (n: number, need: number): Vote => (n >= need ? 1 : n <= -need ? -1 : 0);
/** कई दिनों के मतों का एक मत: साफ़ बहुमत चाहिए */
export const averageVote = (votes: Vote[]): Vote => {
  const m = votes.reduce<number>((a, b) => a + b, 0) / Math.max(1, votes.length);
  return m > 0.34 ? 1 : m < -0.34 ? -1 : 0;
};

/** किसी ग्रह की हालत: जगह, राशि, अस्त/युद्ध और षड्बल */
function condition(k: KundaliData, key: PlanetKey): { points: number; hi: string[]; en: string[] } {
  const p = k.planets.find((x) => x.key === key)!;
  const n = buildNormalizedPlanetMap(k)[key];
  let points = 0;
  const hi: string[] = [];
  const en: string[] = [];
  const add = (v: number, h: string, e: string) => {
    points += v;
    hi.push(h);
    en.push(e);
  };
  if ([1, 4, 5, 7, 9, 10, 11].includes(p.house)) add(1, `भाव ${p.house} में`, `in house ${p.house}`);
  else if ([6, 8, 12].includes(p.house)) add(-1, `भाव ${p.house} में`, `in house ${p.house}`);
  if (p.dignity === 'exalted' || p.dignity === 'own') add(1, p.dignity === 'exalted' ? 'उच्च' : 'स्वराशि', p.dignity);
  else if (p.dignity === 'debilitated' && !p.hasNeechaBhanga) add(-1, 'नीच', 'debilitated');
  if (n.isCombust) add(-1, 'अस्त', 'combust');
  if (n.inGrahaYuddha && !n.grahaYuddhaWinner) add(-1, 'ग्रह युद्ध में हारा', 'lost planetary war');
  if (key !== 'rahu' && key !== 'ketu') {
    // ग्रंथ की सीमा "कम से कम इतना" है: पूरी हो तो सामान्य, कम हो तो कमज़ोरी
    if (n.meetsShadbalaThreshold) add(0, 'षड्बल पूरा', 'full Shadbala');
    else add(-1, 'षड्बल कम', 'low Shadbala');
  }
  return { points, hi, en };
}

/** जन्म का वादा: लग्नेश और चन्द्र कितने सक्षम हैं */
export function janmaSign(k: KundaliData): SignReading {
  const lord = RASHI_LORD_KEY[k.lagnaRashiIndex] as PlanetKey;
  const a = condition(k, lord);
  const b = condition(k, 'moon');
  const total = lord === 'moon' ? a.points * 2 : a.points + b.points;
  return {
    vote: sign(total, 2),
    reasonHi: `लग्नेश ${PLANET_NAMES_HI[lord]} (${a.hi.join(', ')}); चन्द्र (${b.hi.join(', ')})`,
    reasonEn: `Lagna lord ${PLANET_NAMES_EN[lord]} (${a.en.join(', ')}); Moon (${b.en.join(', ')})`,
  };
}

/** दशा: महादशा और अन्तर्दशा के स्वामी किन भावों के मालिक हैं और किस हालत में हैं */
export function dashaSign(k: KundaliData, dasha: VimshottariResult): SignReading {
  const nature = analyzeLagnaFunctionalNature(k).profiles;
  const read = (key: PlanetKey) => {
    const f = nature[key];
    const c = condition(k, key);
    const own = f.isYogakaraka ? 2 : f.isFunctionalBenefic ? 1 : f.role === 'dusthana-malefic' ? -1 : 0;
    return { points: own + c.points, hi: [f.roleLabelHi, ...c.hi].join(', '), en: [f.roleLabelEn, ...c.en].join(', ') };
  };
  const md = dasha.activeMahadasha.planet.key as PlanetKey;
  const ad = dasha.activeAntardasha.planet.key as PlanetKey;
  const a = read(md);
  const b = read(ad);
  const house = (key: PlanetKey) => k.planets.find((p) => p.key === key)!.house;
  const apart = ((house(ad) - house(md) + 12) % 12) + 1;
  // दोनों स्वामी आपस में 6-8 हों तो फल में खिंचाव
  const clash = md !== ad && (apart === 6 || apart === 8);
  return {
    vote: sign(a.points + b.points - (clash ? 1 : 0), 2),
    reasonHi: `महादशा ${PLANET_NAMES_HI[md]}: ${a.hi}; अन्तर्दशा ${PLANET_NAMES_HI[ad]}: ${b.hi}${clash ? '; दोनों आपस में 6-8' : ''}`,
    reasonEn: `Mahadasha ${PLANET_NAMES_EN[md]}: ${a.en}; Antardasha ${PLANET_NAMES_EN[ad]}: ${b.en}${clash ? '; 6-8 from each other' : ''}`,
  };
}

/** गोचर: जन्म चन्द्र से शुभ भाव (वेध देखकर) और उस राशि में ग्रह के अपने अष्टकवर्ग बिंदु; गुरु, शनि और चन्द्र मुख्य */
export function gocharSign(k: KundaliData, sky: KundaliData, av: AshtakavargaReport): SignReading {
  const g = evaluateGocharVedhaAndAshtakavarga(k, sky, av);
  let points = 0;
  const good: PlanetKey[] = [];
  const weak: PlanetKey[] = [];
  for (const key of SEVEN_GRAHAS) {
    const r = g[key];
    if (!r) continue;
    const w = key === 'jupiter' || key === 'saturn' || key === 'moon' ? 2 : 1;
    if (r.isEffectiveGocharFavorable && r.bavBindus >= 4) {
      points += w;
      good.push(key);
    } else if (!r.isEffectiveGocharFavorable && r.vedhaStatus !== 'vipreet-relief' && r.bavBindus <= 3) {
      points -= w;
      weak.push(key);
    }
  }
  const names = (list: PlanetKey[], en: boolean) => list.map((x) => (en ? PLANET_NAMES_EN : PLANET_NAMES_HI)[x]).join(', ');
  return {
    vote: sign(points, 2),
    reasonHi: `सहयोगी गोचर: ${names(good, false) || 'कोई नहीं'}; कमज़ोर गोचर: ${names(weak, false) || 'कोई नहीं'}`,
    reasonEn: `Supporting transits: ${names(good, true) || 'none'}; weak transits: ${names(weak, true) || 'none'}`,
  };
}

/** दशा × 2 + गोचर + जन्म का वादा */
export function tierOf(janma: Vote, dasha: Vote, gochar: Vote): VerdictTier {
  const n = dasha * 2 + gochar + janma;
  return n >= 4 ? 'ati-uttam' : n >= 2 ? 'uttam' : n <= -2 ? 'savdhan' : 'madhyam';
}

/** ग्राफ़ और रंग के लिए अंदर का अंक; नतीजा शब्द से है, यह अंक स्क्रीन पर नहीं लिखा जाता */
export const TIER_ANCHOR: Record<VerdictTier, number> = { 'ati-uttam': 82, uttam: 73, madhyam: 61, savdhan: 47 };
export const VOTE_ANCHOR: Record<Vote, number> = { 1: 74, 0: 61, [-1]: 46 } as Record<Vote, number>;
export const VOTE_WORD: Record<Vote, readonly [string, string]> = {
  1: ['पक्ष में', 'favourable'], 0: ['बीच का', 'mixed'], [-1]: ['सावधानी', 'caution'],
} as Record<Vote, readonly [string, string]>;
export const tierVote = (t: VerdictTier): Vote => (t === 'ati-uttam' || t === 'uttam' ? 1 : t === 'savdhan' ? -1 : 0);

type Power = ReturnType<typeof calculateKundaliGrahaPowerReport>;
const voteOf = (value: number): Vote => ({ good: 1, mixed: 0, care: -1 } as const)[toneFromValue(value)];

/** परिवार: कुटुंब (2), घर (4) और जीवनसाथी (7) */
export const FAMILY_AREA: AreaSpec = {
  id: 'home', titleHi: 'परिवार', titleEn: 'Family',
  houses: [2, 4, 7], planets: ['moon', 'venus'], varga: null, kp: [[2, 4, 7, 11], [6, 8, 12]],
  yogas: [], doshas: [], todo: { good: ['', ''], mixed: ['', ''], care: ['', ''] },
};

/** ज़िंदगी के एक हिस्से का नतीजा, उसी क्रम से: भाव का वादा, दशा का जुड़ाव, गोचर */
export function areaVerdict(
  spec: AreaSpec, k: KundaliData, power: Power, av: AshtakavargaReport,
  days: { dasha: VimshottariResult; sky: KundaliData }[]
): { tier: VerdictTier; janma: Vote; dasha: Vote; gochar: Vote; reasonHi: string; reasonEn: string } {
  const lord = areaLord(spec, k, power);
  const house = areaHouse(spec, k);
  const sav = spec.houses.reduce((a, h) => a + (av.houses[h - 1]?.savBindus ?? 28), 0) / spec.houses.length;
  const savValue = sav >= 30 ? 0.85 : sav >= 26 ? 0.55 : 0.25;
  const janma = voteOf((evidenceValue(lord) + evidenceValue(house) + savValue) / 3);
  const natalMoon = k.planets.find((p) => p.key === 'moon')!.rashiIndex;
  const reads = days.map(({ dasha, sky }) => {
    const d = areaDasha(spec, k, power, dasha, 'mixed');
    const t = areaTransit(spec, k, sky, av);
    const moonHouse = ((sky.planets.find((p) => p.key === 'moon')!.rashiIndex - natalMoon + 12) % 12) + 1;
    // रोज़ का फ़र्क चन्द्रबल से: जन्म चन्द्र से 1, 3, 6, 7, 10, 11 शुभ
    const moon = [1, 3, 6, 7, 10, 11].includes(moonHouse) ? 0.95 : [4, 8, 12].includes(moonHouse) ? 0.1 : 0.45;
    return { d, t, gochar: voteOf(evidenceValue(t) * 0.65 + moon * 0.35) };
  });
  const dasha = averageVote(reads.map((r) => voteOf(evidenceValue(r.d))));
  const gochar = averageVote(reads.map((r) => r.gochar));
  const mid = reads[Math.floor(reads.length / 2)];
  return {
    tier: tierOf(janma, dasha, gochar), janma, dasha, gochar,
    reasonHi: `${lord.technicalHi}; ${mid.d.technicalHi}; ${mid.t.technicalHi}`,
    reasonEn: `${lord.technicalEn}; ${mid.d.technicalEn}; ${mid.t.technicalEn}`,
  };
}

/* ------------------------------------------------ दूसरी पद्धतियों की राय */

export interface MethodOpinion {
  id: 'parashari' | 'kp-system' | 'jaimini' | 'lal-kitab';
  nameHi: string;
  nameEn: string;
  /** null = जन्म समय कच्चा होने से राय नहीं गिनी */
  vote: Vote | null;
}

export interface Agreement {
  opinions: MethodOpinion[];
  agree: number;
  total: number;
  shortHi: string;
  shortEn: string;
  lineHi: string;
  lineEn: string;
}

export function agreementOf(tier: VerdictTier, others: MethodOpinion[]): Agreement {
  const main = tierVote(tier);
  const opinions: MethodOpinion[] = [{ id: 'parashari', nameHi: 'पाराशरी', nameEn: 'Parashari', vote: main }, ...others];
  const counted = opinions.filter((o) => o.vote !== null);
  const same = counted.filter((o) => o.vote === main);
  const apart = counted.filter((o) => o.vote !== main);
  const left = opinions.filter((o) => o.vote === null);
  const say = (list: MethodOpinion[], en: boolean) =>
    list.map((o) => `${en ? o.nameEn : o.nameHi} (${VOTE_WORD[o.vote as Vote][en ? 1 : 0]})`).join(', ');
  // पाराशरी अकेली हो तो "4 में से 1 एक राय" कहना अटपटा है
  const alone = same.length === 1;
  const sayHi = !alone ? `${counted.length} में से ${same.length} पद्धतियाँ एक राय` : counted.length > 1 ? `बाकी ${counted.length - 1} पद्धतियों की राय अलग` : 'सिर्फ़ पाराशरी गिनी गई';
  const sayEn = !alone ? `${same.length} of ${counted.length} methods agree` : counted.length > 1 ? `The other ${counted.length - 1} methods differ` : 'Only Parashari is counted';
  return {
    shortHi: sayHi, shortEn: sayEn, opinions, agree: same.length, total: counted.length,
    lineHi: `${sayHi}${apart.length ? `। अलग राय: ${say(apart, false)}` : ''}${left.length ? `। जन्म समय कच्चा है, इसलिए ${left.map((o) => o.nameHi).join(', ')} नहीं गिनी` : ''}।`,
    lineEn: `${sayEn}${apart.length ? `. Different view: ${say(apart, true)}` : ''}${left.length ? `. Birth time is unsure, so ${left.map((o) => o.nameEn).join(', ')} is not counted` : ''}.`,
  };
}

/** स्क्रीन पर अंक की जगह शब्द */
export const scoreWord = (score: number, en: boolean): string =>
  score >= 78 ? (en ? 'Very good' : 'बहुत अच्छा') : score >= 67 ? (en ? 'Good' : 'अच्छा') : score >= 55 ? (en ? 'Mixed' : 'मिला-जुला') : en ? 'Careful' : 'सावधानी';
