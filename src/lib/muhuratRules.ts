/**
 * मुहूर्त में किसको ऊपर रखें, और चन्द्र-तारा का बल: सब किताब से।
 * ----------------------------------------------------------------------------
 *  - क्रम: नारद (बृहद्दैवज्ञरञ्जन, तिथि प्रकरण 8-9 और चन्द्र प्रकरण 10-11): तिथि, नक्षत्र, वार, करण,
 *    योग, तारा, चन्द्र और सबसे ऊपर लग्न। लग्न सबसे ऊपर कालप्रकाशिका में भी है।
 *  - चन्द्र: मुहूर्त चिन्तामणि 4.1-4। तारा: 4.12-13 और टीका।
 *  - शुक्ल पक्ष में चन्द्र पहले, कृष्ण पक्ष में तारा पहले (4.12 की टीका में नारद)।
 */
import { mod360 } from './jyotishCore';
import { momentMs } from './muhuratShuddhi';
import { getPlanetSiderealLongitudesAtTimestamp, type PlanetKey } from './vedicKundali';
import type { PanchangData } from './vedicPanchang';

export type BalaQuality = 'shubh' | 'madhyam' | 'sanyam';
const NAK = 360 / 27;

/** एक पल का आकाश: मुहूर्त जिस मिनट शुरू हो, उसी मिनट का */
export interface MuhuratSky {
  moonLon: number;
  /** 1..30 */
  tithi: number;
  shukla: boolean;
  nakshatra: number;
  /** 0 = विष्कम्भ .. 26 = वैधृति */
  yoga: number;
  rashi: Record<PlanetKey, number>;
}

export function skyFromLongitudes(lon: Record<PlanetKey, number>): MuhuratSky {
  const tithi = Math.floor(mod360(lon.moon - lon.sun) / 12) + 1;
  const rashi = {} as Record<PlanetKey, number>;
  for (const k of Object.keys(lon) as PlanetKey[]) rashi[k] = Math.floor(mod360(lon[k]) / 30) % 12;
  return {
    moonLon: mod360(lon.moon),
    tithi,
    shukla: tithi <= 15,
    nakshatra: Math.floor(mod360(lon.moon) / NAK) % 27,
    yoga: Math.floor(mod360(lon.moon + lon.sun) / NAK) % 27,
    rashi,
  };
}

/** `minute`: उस दिन की आधी रात से, शहर की घड़ी में */
export const skyAt = (p: PanchangData, minute: number): MuhuratSky =>
  skyFromLongitudes(getPlanetSiderealLongitudesAtTimestamp(momentMs(p, minute)));

/* ---- चन्द्रबल ---- */

const MOON_GOOD = new Set([1, 3, 6, 7, 10, 11]);
/** शुक्ल पक्ष में ये भी शुभ, बशर्ते सामने वाले भाव में बुध के सिवा कोई ग्रह न हो */
const SHUKLA_GOOD: Record<number, number> = { 2: 6, 5: 8, 9: 4 };

export interface MoonStrength {
  house: number;
  quality: BalaQuality;
  /** शुक्ल पक्ष की छूट से शुभ हुआ */
  byPaksha: boolean;
}

export function moonStrength(janmaRashi: number, sky: Pick<MuhuratSky, 'shukla' | 'rashi'>): MoonStrength {
  const from = (r: number) => ((r - janmaRashi + 12) % 12) + 1;
  const house = from(sky.rashi.moon);
  if (MOON_GOOD.has(house)) return { house, quality: 'shubh', byPaksha: false };
  const facing = SHUKLA_GOOD[house];
  if (facing === undefined) return { house, quality: 'sanyam', byPaksha: false };
  const blocked = (Object.keys(sky.rashi) as PlanetKey[]).some((k) => k !== 'moon' && k !== 'mercury' && from(sky.rashi[k]) === facing);
  const good = sky.shukla && !blocked;
  return { house, quality: good ? 'shubh' : 'madhyam', byPaksha: good };
}

/* ---- ताराबल ---- */

/** दूसरी आवृत्ति में इन ताराओं का सिर्फ़ एक चरण वर्जित है (कालप्रकाशिका में भी यही चरण) */
const BAD_QUARTER: Record<number, number> = { 3: 1, 5: 4, 7: 3 };

export interface TaraStrength {
  /** 1..9 */
  number: number;
  /** 1..3 */
  cycle: number;
  quality: BalaQuality;
  /** 3, 5 या 7 है, पर दूसरी या तीसरी आवृत्ति के नियम से वर्जित नहीं */
  relieved: boolean;
}

export function taraStrength(janmaNakshatra: number, moonLon: number): TaraStrength {
  const at = mod360(moonLon) / NAK;
  const count = ((Math.floor(at) - janmaNakshatra + 27) % 27) + 1;
  const number = ((count - 1) % 9) + 1;
  const cycle = Math.floor((count - 1) / 9) + 1;
  const badQuarter = BAD_QUARTER[number];
  if (badQuarter === undefined) return { number, cycle, quality: number === 1 ? 'madhyam' : 'shubh', relieved: false };
  const quarter = Math.floor((at % 1) * 4) + 1;
  const relieved = cycle === 3 || (cycle === 2 && quarter !== badQuarter);
  return { number, cycle, quality: relieved ? 'madhyam' : 'sanyam', relieved };
}

/** एक ही पल पर चन्द्र और तारा दोनों; पूरे ऐप में रोज़ का चन्द्रबल-ताराबल यहीं से आता है */
export interface NatalMoon {
  /** 0..11 */
  rashiIndex: number;
  /** 0..26 */
  nakshatraIndex: number;
}
export const natalMoonOf = (lon: number): NatalMoon => ({ rashiIndex: Math.floor(mod360(lon) / 30) % 12, nakshatraIndex: Math.floor(mod360(lon) / NAK) % 27 });
export const dayBala = (natal: NatalMoon, sky: MuhuratSky): { moon: MoonStrength; tara: TaraStrength } => ({
  moon: moonStrength(natal.rashiIndex, sky),
  tara: taraStrength(natal.nakshatraIndex, sky.moonLon),
});
/** दिन का आकाश: उस दिन के सूर्योदय का */
export const daySky = (p: PanchangData): MuhuratSky => skyAt(p, p.sunriseMinutes);
/** किसी बनी हुई कुंडली (गोचर) का आकाश */
export const skyOfPlanets = (planets: readonly { key: string; siderealLon: number }[]): MuhuratSky =>
  skyFromLongitudes(Object.fromEntries(planets.map((p) => [p.key, p.siderealLon])) as Record<PlanetKey, number>);

const CYCLE_HI = ['', 'पहली', 'दूसरी', 'तीसरी'];
const CYCLE_EN = ['', 'first', 'second', 'third'];
/** छूट मिली हो तो नाम के साथ वजह: "(तीसरी आवृत्ति, दोष नहीं)" */
export const taraNote = (t: TaraStrength): { hi: string; en: string } =>
  t.relieved ? { hi: ` (${CYCLE_HI[t.cycle]} आवृत्ति, दोष नहीं)`, en: ` (${CYCLE_EN[t.cycle]} round, no fault)` } : { hi: '', en: '' };

/* ---- तिथि, योग और काम के दिन ---- */

/** शुक्ल में बाद की तिथियाँ बलवान, कृष्ण में पहले की (मुहूर्त चिन्तामणि 1.4, श्रीपति)। 2 उत्तम, 1 मध्यम, 0 हीन */
export function tithiStrength(tithi: number): 0 | 1 | 2 {
  const third = Math.floor(((tithi - 1) % 15) / 5);
  return (tithi <= 15 ? third : 2 - third) as 0 | 1 | 2;
}

/** विष्कम्भ, अतिगण्ड, शूल, गण्ड, व्याघात, वज्र, व्यतीपात, परिघ, वैधृति */
const AVOID_YOGA = new Set([0, 5, 8, 9, 12, 14, 16, 18, 26]);
export const yogaOk = (yoga: number): boolean => !AVOID_YOGA.has(yoga);

export interface WorkDays {
  /** पक्ष की तिथि 1..15 (कृष्ण 15 = अमावस्या) */
  tithi: (paksha: number, shukla: boolean) => boolean;
  nakshatra: ReadonlySet<number>;
  /** null = श्लोक में वार नहीं गिनाए */
  vara: ReadonlySet<number> | null;
  notJanmaNakshatra?: boolean;
}

const RIKTA = [4, 9, 14];

/** किस काम के लिए कौन सी तिथि, नक्षत्र और वार */
export const WORK_DAYS: Record<'yatra' | 'vidya' | 'medical' | 'puja', WorkDays> = {
  // मुहूर्त चिन्तामणि 11.9
  yatra: {
    tithi: (t, shukla) => ![...RIKTA, 6, 8, 12, 15].includes(t) && !(shukla && t === 1),
    nakshatra: new Set([0, 4, 6, 7, 12, 16, 21, 22, 26]),
    vara: null,
  },
  // 5.38
  vidya: {
    tithi: (t) => [2, 3, 5, 6, 10, 11, 12].includes(t),
    nakshatra: new Set([0, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26]),
    vara: new Set([0, 3, 4, 5]),
  },
  // 2.15: दवा शुरू करना
  medical: {
    tithi: (t, shukla) => !RIKTA.includes(t) && !(!shukla && t === 15),
    nakshatra: new Set([0, 4, 6, 7, 12, 13, 14, 16, 18, 21, 22, 23, 26]),
    vara: new Set([0, 1, 3, 4, 5]),
    notJanmaNakshatra: true,
  },
  // 2.34 और टीका: शान्ति और पौष्टिक कर्म
  puja: {
    tithi: (t) => ![...RIKTA, 15].includes(t),
    nakshatra: new Set([0, 3, 6, 7, 9, 11, 12, 14, 16, 20, 21, 22, 23, 25, 26]),
    vara: new Set([1, 3, 4, 5]),
  },
};

/** पहली सूची बड़ी हो तो ऊपर; हर जगह का फ़र्क अगली जगह से भारी */
export function compareInOrder(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i];
  return 0;
}

const LEVEL: Record<BalaQuality, number> = { shubh: 2, madhyam: 1, sanyam: 0 };

/** चन्द्र और तारा, जो पक्ष में प्रधान है वह पहले */
export const balaOrder = (shukla: boolean, moon: BalaQuality, tara: BalaQuality): [number, number] =>
  shukla ? [LEVEL[moon], LEVEL[tara]] : [LEVEL[tara], LEVEL[moon]];
