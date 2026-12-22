/**
 * उल्टा अंदाज़ा: जन्म तारीख और समय न हो, सिर्फ़ फ़ोटो (और चाहें तो जन्म का साल) हो,
 * तो शरीर के लक्षणों से कौन-सा ग्रह मज़बूत या कमज़ोर माना जाए।
 * नियम वही हैं जो bodyChartEngine.ts कुंडली से शरीर बताने में लगाता है, बस उल्टी दिशा में।
 * यह कुंडली नहीं है: भाव, लग्न, दशा या तारीख इससे नहीं निकलते।
 */
import type { BodyScans } from './bodyScans';
import type { PlainReading } from './plainReading';
import type { PlanetKey } from './vedicKundali';
import { FORCE, PLANET_HABIT } from './plainReading';
import { FACE_BY_PLANET, calculateChineseAstrology } from './bhavishyaVidyaEngine';

export type GuessLevel = 'strong' | 'medium' | 'weak';
export interface PlanetGuess {
  key: PlanetKey;
  nameHi: string;
  nameEn: string;
  level: GuessLevel;
  /** किन निशानों से; हर निशान के साथ शास्त्र का नाम */
  technicalHi: string;
  technicalEn: string;
  plain: PlainReading;
}
export interface ReverseChartReport {
  planets: PlanetGuess[];
  /** जिन ग्रहों के बारे में कोई निशान नहीं मिला */
  unknownHi: string[];
  unknownEn: string[];
  sourcesHi: string[];
  sourcesEn: string[];
  disclaimerHi: string;
  disclaimerEn: string;
  plain: PlainReading;
}

const NAME: Record<PlanetKey, readonly [string, string]> = {
  sun: ['सूर्य', 'Sun'], moon: ['चन्द्र', 'Moon'], mars: ['मंगल', 'Mars'], mercury: ['बुध', 'Mercury'], jupiter: ['बृहस्पति', 'Jupiter'],
  venus: ['शुक्र', 'Venus'], saturn: ['शनि', 'Saturn'], rahu: ['राहु', 'Rahu'], ketu: ['केतु', 'Ketu'],
};
/** चीनी परंपरा में पाँच तत्व और पाँच ग्रहों के नाम एक ही हैं */
const ELEMENT_PLANET: Record<string, PlanetKey> = { Metal: 'venus', Water: 'mercury', Wood: 'jupiter', Fire: 'mars', Earth: 'saturn' };
const LEVEL: Record<GuessLevel, readonly [string, string]> = {
  strong: ['मज़बूत (ऊँच जैसा)', 'strong (as if exalted)'], medium: ['बीच का', 'medium'], weak: ['कमज़ोर (नीच जैसा)', 'weak (as if debilitated)'],
};
const RISE = { high: ['उभरा हुआ', 'raised'], balanced: ['सामान्य', 'normal'], flat: ['सपाट', 'flat'] } as const;

interface Sign { planet: PlanetKey; value: number; weight: number; hi: string; en: string }

export function hasReverseInput(scans: BodyScans, birthYear?: number | null): boolean {
  return Boolean(scans.palm || scans.thumb || scans.face?.facial.faceDetected || birthYear);
}

export function buildReverseChart(scans: BodyScans, birthYear?: number | null): ReverseChartReport {
  const signs: Sign[] = [];
  const from: [string, string][] = [];
  const add = (planet: PlanetKey, value: number, weight: number, hi: string, en: string) => signs.push({ planet, value, weight, hi, en });

  const palm = scans.palm;
  if (palm) {
    from.push(['हस्तरेखा', 'palmistry']);
    palm.mounts?.forEach((m) => add(m.key, m.prominence === 'high' ? 1 : m.prominence === 'flat' ? 0 : 0.5, 1, `हस्तरेखा: ${NAME[m.key][0]} का उभार ${RISE[m.prominence][0]}`, `palm: ${NAME[m.key][1]} mount ${RISE[m.prominence][1]}`));
    const l = palm.lineMappings;
    add('jupiter', l.heartLine === 'curved-up' ? 1 : l.heartLine === 'branched' ? 0.6 : 0.35, 0.75, `हस्तरेखा: हृदय रेखा ${l.heartLine === 'curved-up' ? 'ऊपर मुड़ी' : l.heartLine === 'branched' ? 'शाखाओं वाली' : 'सीधी'}`, `palm: heart line ${l.heartLine}`);
    add('mercury', l.headLine === 'straight' ? 1 : l.headLine === 'short-sharp' ? 0.6 : 0.45, 0.75, `हस्तरेखा: मस्तिष्क रेखा ${l.headLine === 'straight' ? 'सीधी' : l.headLine === 'short-sharp' ? 'छोटी और साफ़' : 'झुकी हुई'}`, `palm: head line ${l.headLine}`);
    add('saturn', l.fateLine === 'clear-saturn' ? 1 : l.fateLine === 'subtle' ? 0.35 : 0.2, 0.75, `हस्तरेखा: भाग्य रेखा ${l.fateLine === 'clear-saturn' ? 'साफ़' : l.fateLine === 'subtle' ? 'हल्की' : 'टूटी या जगह बदलती'}`, `palm: fate line ${l.fateLine}`);
    if (l.lifeLine === 'forked') add('rahu', 0.8, 0.75, 'हस्तरेखा: जीवन रेखा आख़िर में दो शाखा वाली', 'palm: life line forked');
    const sun = palm.majorLines?.find((x) => x.key === 'sun');
    if (sun) add('sun', Math.min(1, Math.max(0, (sun.strength - 40) / 45)), 0.75, `हस्तरेखा: सूर्य रेखा ${Math.round(sun.strength)}%`, `palm: Sun line ${Math.round(sun.strength)}%`);
  }

  const thumb = scans.thumb;
  if (thumb) {
    from.push(['अंगूठा शास्त्र', 'thumb reading']);
    const gap = thumb.willpowerPct - thumb.logicPct;
    const will = gap > 5 ? 0.9 : gap < -5 ? 0.25 : 0.55;
    add('mars', will, 1, `अंगूठा: इच्छाशक्ति वाला हिस्सा ${Math.round(thumb.willpowerPct)}%`, `thumb: willpower part ${Math.round(thumb.willpowerPct)}%`);
    add('mercury', 1.1 - will, 0.5, `अंगूठा: सोच वाला हिस्सा ${Math.round(thumb.logicPct)}%`, `thumb: reasoning part ${Math.round(thumb.logicPct)}%`);
    add('venus', thumb.yavaStatus === 'clear' ? 1 : thumb.yavaStatus === 'partial' ? 0.55 : 0.25, 0.75, `अंगूठा: जौ का निशान ${thumb.yavaStatus === 'clear' ? 'साफ़' : thumb.yavaStatus === 'partial' ? 'अधूरा' : 'नहीं'}`, `thumb: barley mark ${thumb.yavaStatus}`);
  }

  if (scans.face?.facial.faceDetected) {
    from.push(['सामुद्रिक शास्त्र', 'face reading']);
    const f = scans.face.recommendedSelection;
    const fit = (Object.keys(FACE_BY_PLANET) as PlanetKey[])
      .map((k) => ({ k, n: (['foreheadLines', 'faceShape', 'nose'] as const).filter((x) => FACE_BY_PLANET[k][x] === f[x]).length }))
      .sort((a, b) => b.n - a.n);
    // चेहरा जिन ग्रहों से सबसे ज़्यादा मिले, उनका असर साफ़ माना जाता है
    fit.filter((x) => x.n === fit[0].n && x.n >= 2).slice(0, 2).forEach((x) =>
      add(x.k, x.n === 3 ? 1 : 0.75, 0.75, `सामुद्रिक: माथे, चेहरे और नाक की 3 में से ${x.n} बातें ${NAME[x.k][0]} जैसी`, `face: ${x.n} of 3 features resemble ${NAME[x.k][1]}`));
  }

  if (birthYear) {
    // सिर्फ़ साल पता है, इसलिए जनवरी-फ़रवरी में जन्मे लोगों का साल एक पीछे हो सकता है
    const z = calculateChineseAstrology(`${birthYear}-07-01`);
    const k = ELEMENT_PLANET[z.yearElement.en];
    from.push(['चीनी ज्योतिष', 'Chinese zodiac']);
    add(k, 0.8, 0.5, `चीनी ज्योतिष: ${birthYear} का तत्व ${z.yearElement.hi.split(' (')[0]}, जानवर ${z.animal.nameHi}`, `Chinese zodiac: ${birthYear} is ${z.yearElement.en}, ${z.animal.nameEn}`);
  }

  const planets = (Object.keys(NAME) as PlanetKey[]).flatMap((key): (PlanetGuess & { v: number })[] => {
    const mine = signs.filter((s) => s.planet === key);
    if (!mine.length) return [];
    const v = mine.reduce((a, s) => a + s.value * s.weight, 0) / mine.reduce((a, s) => a + s.weight, 0);
    const level: GuessLevel = v >= 0.68 ? 'strong' : v >= 0.42 ? 'medium' : 'weak';
    const f = FORCE[key];
    return [{
      v, key, nameHi: NAME[key][0], nameEn: NAME[key][1], level,
      technicalHi: mine.map((s) => s.hi).join('; '), technicalEn: mine.map((s) => s.en).join('; '),
      plain: {
        tone: level === 'strong' ? 'good' : 'mixed',
        meaningHi: `${NAME[key][0]} ${LEVEL[level][0]} हो सकता है।`,
        meaningEn: `${NAME[key][1]} may be ${LEVEL[level][1]}.`,
        effectHi: level === 'strong' ? `‘${f[0]}’ आपकी ताकत हो सकती है।` : level === 'medium' ? `‘${f[0]}’ का हाल सामान्य हो सकता है।` : `‘${f[0]}’ में ज़्यादा मेहनत लग सकती है।`,
        effectEn: level === 'strong' ? `${f[1]} may be your strength.` : level === 'medium' ? `${f[1]} may be average.` : `${f[1]} may need more effort.`,
        actionHi: PLANET_HABIT[key][0],
        actionEn: PLANET_HABIT[key][1],
      },
    }];
  }).sort((a, b) => b.v - a.v);

  const missing = (Object.keys(NAME) as PlanetKey[]).filter((k) => !planets.some((p) => p.key === k));
  const top = planets[0];
  const low = [...planets].reverse().find((p) => p.level === 'weak');
  const src = from.map((x) => x[0]).join(', ');
  const srcEn = from.map((x) => x[1]).join(', ');
  return {
    planets: planets.map(({ v: _v, ...p }) => p),
    unknownHi: missing.map((k) => NAME[k][0]), unknownEn: missing.map((k) => NAME[k][1]),
    sourcesHi: from.map((x) => x[0]), sourcesEn: from.map((x) => x[1]),
    disclaimerHi: `यह केवल एक अंदाज़ा है, क्योंकि जन्म की असली तारीख और समय हमारे पास नहीं है। यह ${src} से निकाला गया है, और ज़रूरी नहीं कि सही हो।`,
    disclaimerEn: `This is only a guess, because we do not have the real birth date and time. It is drawn from ${srcEn}, and it may not be right.`,
    plain: {
      tone: 'mixed',
      meaningHi: top ? `निशानों से लगता है कि आपका ${top.nameHi} सबसे मज़बूत हो सकता है।` : 'अभी अंदाज़ा लगाने लायक निशान नहीं मिले।',
      meaningEn: top ? `The signs suggest your ${top.nameEn} may be strongest.` : 'There are not enough signs for a guess yet.',
      effectHi: low ? `${low.nameHi} कमज़ोर हो सकता है, यानी ‘${FORCE[low.key][0]}’ में ध्यान चाहिए।` : 'कोई ग्रह साफ़ तौर पर कमज़ोर नहीं दिखा।',
      effectEn: low ? `${low.nameEn} may be weak, so ${FORCE[low.key][1]} may need care.` : 'No planet looks clearly weak.',
      actionHi: 'पक्के नतीजे के लिए जन्म तारीख, समय और जगह पता करके कुंडली में डालें।',
      actionEn: 'For a proper result, find your birth date, time and place and add them.',
    },
  };
}

// ---- सिर्फ़ जन्म का साल पता हो तो वह इसी डिवाइस पर, उसी व्यक्ति के नाम से
const YEAR_KEY = 'astropi_birth_year_only_v1';
const readYears = (): Record<string, number> => {
  try {
    const v = JSON.parse(localStorage.getItem(YEAR_KEY) || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};
export const loadBirthYear = (profileId: string): number | null => readYears()[profileId] ?? null;
export function saveBirthYear(profileId: string, year: number | null): void {
  const all = readYears();
  if (year) all[profileId] = year;
  else delete all[profileId];
  try {
    localStorage.setItem(YEAR_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}
