/**
 * Krishnamurti Paddhati (KP System) & Exact Cuspal Sub-Lord Engine
 *
 * 100% In-House Proprietary & Commercial-Safe (Zero GPL contamination).
 *
 * Implements:
 * - Authentic 120-Year Vimshottari Proportional Sub-Lord & Sub-Sub-Lord division
 *   (each Nakshatra = 13°20' = 800 arcmin, subdivided strictly by planet years / 120)
 * - Ascendant-anchored House Cusps using exact sidereal `kundali.lagnaLon`
 * - True 4-Fold House Significators (A, B, C, D levels) derived from planetary star-lords & ownership
 * - Authentic KP Ruling Planets (Lagna Sign/Star Lord, Moon Sign/Star Lord, Day Lord)
 * - 1–249 KP Horary Seed Evaluator for custom Prashna questions
 */

import { appInstant, appNow, appWall } from './cityTime';
import {
  calculateHighPrecisionSunTimes,
  calculatePlacidusSiderealCusps,
  getHighPrecisionAscendantTropicalLon,
  getMoonApparentTropical,
  getTrueLahiriAyanamsa,
} from './highPrecisionEphemeris';
import {
  NAKSHATRA_NAMES_HI,
  PLANET_NAMES_EN,
  PLANET_NAMES_HI,
  RASHI_LORD_KEY,
  RASHI_NAMES_EN,
  RASHI_NAMES_HI,
  type TimeSensitivityBand,
  clampScore,
  mod360,
  toJulianDayUTC,
  utcMsToCityDateParts,
} from './jyotishCore';
import { evaluateTimeSensitivityBand } from './planetNormalizer';
import type { CityLocation } from '../data/indianCities';
import { calculateVedicKundali, type KundaliData, type PlanetKey } from './vedicKundali';

export interface KPCuspalDetail {
  houseNumber: number;
  rashiIndex: number;
  rashiNameHi: string;
  cuspDegree: number;
  cuspFormatted: string;
  nakshatraHi: string;
  nakshatraLord: PlanetKey;
  nakshatraLordHi: string;
  subLord: PlanetKey;
  subLordHi: string;
  subSubLord: PlanetKey;
  subSubLordHi: string;
}

export interface KPSignificatorSummary {
  planetKey: PlanetKey;
  planetHi: string;
  /** यह ग्रह जिस उप में है, उसका स्वामी */
  subLord: PlanetKey;
  levelAHouses: number[]; // Houses whose occupants' star this planet occupies
  levelBHouses: number[]; // House occupied by this planet
  levelCHouses: number[]; // Houses whose owners' star this planet occupies
  levelDHouses: number[]; // Houses owned by this planet
  primaryHouses: number[];
}

export interface KPRulingPlanets {
  lagnaLord: { key: PlanetKey; nameHi: string };
  lagnaNakshatraLord: { key: PlanetKey; nameHi: string };
  moonSignLord: { key: PlanetKey; nameHi: string };
  moonNakshatraLord: { key: PlanetKey; nameHi: string };
  dayLord: { key: PlanetKey; nameHi: string };
}

export interface LiveKPRulingPlanetsResult {
  timestampIso: string;
  cityNameHi: string;
  cityNameEn: string;
  rulingPlanets: KPRulingPlanets;
  lagnaLon: number;
  moonLon: number;
  uniquePlanetKeys: PlanetKey[];
  natal11thAligned: boolean;
  alignmentPct: number;
  matchedNatalPlanets: PlanetKey[];
  verdictHi: string;
  verdictEn: string;
}

export interface KPAnalysisReport {
  cusps: KPCuspalDetail[];
  significators: Record<PlanetKey, KPSignificatorSummary>;
  rulingPlanets: KPRulingPlanets;
  liveRulingPlanets: LiveKPRulingPlanetsResult;
  timeSensitivity: TimeSensitivityBand;
  /** भाव 11 के उप-स्वामी से: इच्छा पूरी होगी, मिला-जुला, या रुकावट */
  answer: KPAnswer;
  favorableYesNoVerdict: boolean;
  confidenceScore: number; // 0..100
  summaryHi: string;
  summaryEn: string;
}

export interface KPHorarySeedResult {
  seedNumber: number; // 1..249
  /** प्रश्न लग्न: अंक वाले उप का आरंभ */
  horaryLon: number;
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  signLord: PlanetKey;
  signLordHi: string;
  starLord: PlanetKey;
  starLordHi: string;
  subLord: PlanetKey;
  subLordHi: string;
  nakshatraHi: string;
  cusps: number[];
  planetLon: Record<PlanetKey, number>;
  significators: Record<PlanetKey, KPSignificatorSummary>;
  judged: { house: number; subLord: PlanetKey; decider: PlanetKey; houses: number[]; answer: KPAnswer }[];
  answer: KPAnswer;
  rulingPlanets: PlanetKey[];
  /** रूलिंग ग्रहों में से वे जो इस काम के कार्येश हैं; काम इन्हीं के समय में बनता है */
  timingPlanets: PlanetKey[];
  reasonHi: string;
  reasonEn: string;
}

const PLANET_NAME_HI = PLANET_NAMES_HI;
const PLANET_NAME_EN = PLANET_NAMES_EN;

const PLANET_ORDER: PlanetKey[] = [
  'ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury',
];

// Authentic Vimshottari years (total = 120)
const VIMSHOTTARI_YEARS: Record<PlanetKey, number> = {
  ketu: 7,
  venus: 20,
  sun: 6,
  moon: 10,
  mars: 7,
  rahu: 18,
  jupiter: 16,
  saturn: 19,
  mercury: 17,
};

const NAK_SPAN_DEG = 40 / 3; // 13°20' exact

function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Exact KP Star Lord, Sub-Lord, and Sub-Sub-Lord using authentic 120-year
 * Vimshottari proportional arc-minute divisions inside each 13°20' Nakshatra.
 */
export function getExactKPSubLords(absoluteLon: number): {
  rashiIndex: number;
  signLord: PlanetKey;
  nakshatraIndex: number;
  nakshatraHi: string;
  nakshatraLord: PlanetKey;
  subLord: PlanetKey;
  subSubLord: PlanetKey;
} {
  const lon = norm360(absoluteLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const signLord = RASHI_LORD_KEY[rashiIndex];

  const nakIdx = Math.floor(lon / NAK_SPAN_DEG) % 27;
  const nakStart = nakIdx * NAK_SPAN_DEG;
  const offsetInNak = lon - nakStart; // 0 .. 13.3333°

  const starOrderIdx = nakIdx % 9;
  const nakshatraLord = PLANET_ORDER[starOrderIdx];

  // Authentic proportional Sub-Lord walk starting from nakshatraLord
  let accSub = 0;
  let subLord: PlanetKey = nakshatraLord;
  let subStart = 0;
  let subSpan = NAK_SPAN_DEG;

  for (let i = 0; i < 9; i++) {
    const pKey = PLANET_ORDER[(starOrderIdx + i) % 9];
    const span = (NAK_SPAN_DEG * VIMSHOTTARI_YEARS[pKey]) / 120;
    if (offsetInNak < accSub + span || i === 8) {
      subLord = pKey;
      subStart = accSub;
      subSpan = span;
      break;
    }
    accSub += span;
  }

  // Authentic proportional Sub-Sub-Lord walk starting from subLord
  const offsetInSub = Math.max(0, offsetInNak - subStart);
  const subOrderIdx = PLANET_ORDER.indexOf(subLord);
  let accSubSub = 0;
  let subSubLord: PlanetKey = subLord;

  for (let j = 0; j < 9; j++) {
    const pKey = PLANET_ORDER[(subOrderIdx + j) % 9];
    const span = (subSpan * VIMSHOTTARI_YEARS[pKey]) / 120;
    if (offsetInSub < accSubSub + span || j === 8) {
      subSubLord = pKey;
      break;
    }
    accSubSub += span;
  }

  return {
    rashiIndex,
    signLord,
    nakshatraIndex: nakIdx,
    nakshatraHi: NAKSHATRA_NAMES_HI[nakIdx],
    nakshatraLord,
    subLord,
    subSubLord,
  };
}

/** Format longitude within sign cleanly as DD° MM' */
function formatDegInSign(lon: number): string {
  const degInSign = norm360(lon) % 30;
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  return `${d}° ${String(m).padStart(2, '0')}'`;
}

/** Determine exact KP Bhava (1..12) by checking Placidus cuspal intervals */
function resolveKPCuspalHouse(lonDeg: number, cuspsDeg: number[]): number {
  const lon = norm360(lonDeg);
  for (let i = 0; i < 12; i++) {
    const start = norm360(cuspsDeg[i]);
    const end = norm360(cuspsDeg[(i + 1) % 12]);
    const span = (end - start + 360) % 360;
    const dist = (lon - start + 360) % 360;
    if (dist < span) return i + 1;
  }
  return 1;
}

/** ग्रहों की पूरी दृष्टि (राशि से): राहु-केतु किन ग्रहों का फल देंगे, यह जानने के लिए */
const FULL_ASPECTS: Partial<Record<PlanetKey, number[]>> = { mars: [4, 7, 8], jupiter: [5, 7, 9], saturn: [3, 7, 10] };

/**
 * चार दर्जे के कार्येश (KP रीडर 3, पृ. 161): A भाव में बैठे ग्रह के नक्षत्र में, B भाव में बैठा,
 * C भावेश के नक्षत्र में, D भावेश। राहु-केतु अपने राशि स्वामी, साथ बैठे और देखने वाले ग्रहों का फल भी देते हैं (KP रीडर 2, पृ. 460-462)।
 */
export function kpSignificators(cuspsDeg: number[], lon: Record<PlanetKey, number>): Record<PlanetKey, KPSignificatorSummary> {
  const signOf = (k: PlanetKey) => Math.floor(norm360(lon[k]) / 30);
  const owned = (k: PlanetKey) => cuspsDeg.flatMap((c, i) => (RASHI_LORD_KEY[Math.floor(norm360(c) / 30)] === k ? [i + 1] : []));
  const sits = (k: PlanetKey) => resolveKPCuspalHouse(lon[k], cuspsDeg);
  const agentsOf = (k: PlanetKey): PlanetKey[] => {
    if (k !== 'rahu' && k !== 'ketu') return [];
    const linked = PLANET_ORDER.filter((p) => {
      if (p === 'rahu' || p === 'ketu') return false;
      const count = ((signOf(k) - signOf(p) + 12) % 12) + 1;
      return count === 1 || (FULL_ASPECTS[p] ?? [7]).includes(count);
    });
    return [...new Set([RASHI_LORD_KEY[signOf(k)], ...linked])];
  };
  const uniq = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b);
  const occupied = (k: PlanetKey) => uniq([sits(k), ...agentsOf(k).map(sits)]);
  const lordships = (k: PlanetKey) => uniq([...owned(k), ...agentsOf(k).flatMap(owned)]);
  return Object.fromEntries(
    PLANET_ORDER.map((k) => {
      const { nakshatraLord: star, subLord } = getExactKPSubLords(lon[k]);
      const [a, b, c, d] = [occupied(star), occupied(k), lordships(star), lordships(k)];
      return [k, {
        planetKey: k, planetHi: PLANET_NAME_HI[k], subLord,
        levelAHouses: a, levelBHouses: b, levelCHouses: c, levelDHouses: d,
        primaryHouses: uniq([...a, ...b, ...c, ...d]),
      }];
    })
  ) as Record<PlanetKey, KPSignificatorSummary>;
}

export type KPAnswer = 'yes' | 'mixed' | 'no';
export type KPQuestion = 'general' | 'career' | 'wealth' | 'marriage' | 'property' | 'health' | 'travel';

/** हर सवाल के भाव: कौन सा कस्प देखें, कौन से भाव काम बनाते हैं और कौन से रोकते हैं (KP रीडर 3) */
export const KP_QUESTION_HOUSES: Record<KPQuestion, { cusp: number; yes: number[]; no: number[] }> = {
  general: { cusp: 11, yes: [11], no: [6, 8, 12] },
  career: { cusp: 10, yes: [2, 6, 10, 11], no: [1, 5, 9] },
  wealth: { cusp: 2, yes: [2, 6, 10, 11], no: [5, 8, 12] },
  marriage: { cusp: 7, yes: [2, 7, 11], no: [1, 6, 10, 12] },
  property: { cusp: 4, yes: [4, 11, 12], no: [3, 10] },
  health: { cusp: 1, yes: [1, 5, 11], no: [6, 8, 12] },
  travel: { cusp: 9, yes: [3, 9, 12], no: [2, 8] },
};

/**
 * कस्प के उप-स्वामी से उत्तर, दो कदम में (KP रीडर 3, पृ. 143 और 370):
 * 1. उप-स्वामी काम वाले किसी भाव से जुड़ा हो, वरना काम का वादा ही नहीं;
 * 2. वह ग्रह खुद जिस उप में है, उसका स्वामी सफलता या रुकावट तय करता है: उसके सबसे मज़बूत दर्जे में जिस तरफ़ के भाव ज़्यादा, वही उत्तर; बराबर हों तो मिला-जुला।
 * दूसरे कदम का यह गिनने का तरीका हमारा है; किताब तरीका शब्दों में बताती है और अंक 145 का उदाहरण इसी से मिलता है।
 */
export function kpAnswer(subLord: PlanetKey, sigs: Record<PlanetKey, KPSignificatorSummary>, yes: number[], no: number[]): KPAnswer {
  if (!sigs[subLord].primaryHouses.some((h) => yes.includes(h))) return 'no';
  const d = sigs[sigs[subLord].subLord];
  const levels = [d.levelAHouses, d.levelBHouses, d.levelCHouses, d.levelDHouses];
  for (const l of levels) {
    const y = l.filter((h) => yes.includes(h)).length;
    const n = l.filter((h) => no.includes(h)).length;
    if (y || n) return y > n ? 'yes' : y < n ? 'no' : 'mixed';
  }
  return 'mixed';
}

/** बाकी इंजन अंक माँगते हैं; यह सिर्फ़ हाँ, मिला-जुला, नहीं का क्रम है, किताब का प्रतिशत नहीं */
export const KP_ANSWER_SCORE: Record<KPAnswer, number> = { yes: 75, mixed: 55, no: 38 };

/** ऐप लाहिरी (या चुने हुए) अयनांश पर चलती है; केपी अपने अयनांश पर। इतने अंश जोड़ने से केपी वाली जगह मिलती है। */
export function kpShift(kundali: KundaliData): number {
  const [y, m, d] = (kundali.birthDateStr ?? '').split('-').map(Number);
  if (!Number.isFinite(kundali.ayanamsa) || !y || !m || !d) return 0;
  return kundali.ayanamsa - getTrueLahiriAyanamsa(toJulianDayUTC(y, m, d, 12), 'kp');
}

const DAY_LORDS: readonly { key: PlanetKey; nameHi: string }[] = [
  { key: 'sun', nameHi: 'सूर्य (रविवार)' },
  { key: 'moon', nameHi: 'चन्द्र (सोमवार)' },
  { key: 'mars', nameHi: 'मंगल (मंगलवार)' },
  { key: 'mercury', nameHi: 'बुध (बुधवार)' },
  { key: 'jupiter', nameHi: 'बृहस्पति (गुरुवार)' },
  { key: 'venus', nameHi: 'शुक्र (शुक्रवार)' },
  { key: 'saturn', nameHi: 'शनि (शनिवार)' },
];

/** वार उस जगह के सूर्योदय से बदलता है, आधी रात से नहीं (कृष्णमूर्ति पद्धति, भाग 1 "Day"; KP रीडर 3, पृ. 510)। 0 = रविवार */
export function hinduWeekday(utcMs: number, city: Pick<CityLocation, 'lat' | 'lon' | 'tzOffset'>): number {
  const p = utcMsToCityDateParts(utcMs, city.tzOffset);
  const { sunriseMin } = calculateHighPrecisionSunTimes(p.year, p.month, p.day, city.lat, city.lon, city.tzOffset);
  return p.hours * 60 + p.minutes + p.seconds / 60 < sunriseMin ? (p.weekday + 6) % 7 : p.weekday;
}

export function calculateKPAstrology(kundali: KundaliData, refDate: Date = appNow()): KPAnalysisReport {
  const shift = kpShift(kundali);
  const baseLagnaLon =
    typeof kundali.lagnaLon === 'number' && !Number.isNaN(kundali.lagnaLon)
      ? norm360(kundali.lagnaLon + shift)
      : norm360(shift + kundali.lagnaRashiIndex * 30 + (kundali.lagnaDegreeInRashi || 15));

  // Compute authentic Placidus house cusps when birth date/time/city are present
  let placidusCuspsDeg: number[] | null = null;
  if (kundali.birthDateStr && kundali.birthTimeStr && kundali.city) {
    const [yStr, mStr, dStr] = kundali.birthDateStr.split('-');
    const [hhStr, mmStr, ssStr] = kundali.birthTimeStr.split(':');
    const y = Number(yStr);
    const m = Number(mStr);
    const d = Number(dStr);
    const hh = Number(hhStr) || 0;
    const mm = Number(mmStr) || 0;
    const ss = Number(ssStr) || 0;
    if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
      const utcHours = hh + mm / 60 + ss / 3600 - kundali.city.tzOffset;
      const jd = toJulianDayUTC(y, m, d, utcHours);
      placidusCuspsDeg = calculatePlacidusSiderealCusps(
        jd,
        kundali.city.lat,
        kundali.city.lon,
        kundali.ayanamsa - shift
      ).cusps;
    }
  }

  const finalCuspsDeg =
    placidusCuspsDeg ??
    Array.from({ length: 12 }, (_, idx) => norm360(baseLagnaLon + idx * 30));

  // Build 12 exact Placidus Cuspal Sub-Lords
  const cusps: KPCuspalDetail[] = finalCuspsDeg.map((cuspDeg, idx) => {
    const subInfo = getExactKPSubLords(cuspDeg);
    const houseNumber = idx + 1;

    return {
      houseNumber,
      rashiIndex: subInfo.rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[subInfo.rashiIndex],
      cuspDegree: cuspDeg,
      cuspFormatted: formatDegInSign(cuspDeg),
      nakshatraHi: subInfo.nakshatraHi,
      nakshatraLord: subInfo.nakshatraLord,
      nakshatraLordHi: PLANET_NAME_HI[subInfo.nakshatraLord],
      subLord: subInfo.subLord,
      subLordHi: PLANET_NAME_HI[subInfo.subLord],
      subSubLord: subInfo.subSubLord,
      subSubLordHi: PLANET_NAME_HI[subInfo.subSubLord],
    };
  });

  const significators = kpSignificators(
    finalCuspsDeg,
    Object.fromEntries(kundali.planets.map((p) => [p.key, norm360(p.siderealLon + shift)])) as Record<PlanetKey, number>
  );

  // Exact KP Ruling Planets
  const lagnaSub = getExactKPSubLords(baseLagnaLon);
  const moonPlanet = kundali.planets.find((p) => p.key === 'moon');
  const moonLon = moonPlanet ? norm360(moonPlanet.siderealLon + shift) : baseLagnaLon;
  const moonSub = getExactKPSubLords(moonLon);

  const [by, bm, bd] = (kundali.birthDateStr ?? '').split('-').map(Number);
  const [bh, bmin] = (kundali.birthTimeStr ?? '').split(':').map(Number);
  const birthMs = Date.UTC(by, bm - 1, bd, bh || 0, bmin || 0) - (kundali.city?.tzOffset ?? 5.5) * 3600000;
  const dayLord = DAY_LORDS[Number.isFinite(birthMs) && kundali.city ? hinduWeekday(birthMs, kundali.city) : refDate.getDay()];

  const rulingPlanets: KPRulingPlanets = {
    lagnaLord: { key: lagnaSub.signLord, nameHi: PLANET_NAME_HI[lagnaSub.signLord] },
    lagnaNakshatraLord: { key: lagnaSub.nakshatraLord, nameHi: PLANET_NAME_HI[lagnaSub.nakshatraLord] },
    moonSignLord: { key: moonSub.signLord, nameHi: PLANET_NAME_HI[moonSub.signLord] },
    moonNakshatraLord: { key: moonSub.nakshatraLord, nameHi: PLANET_NAME_HI[moonSub.nakshatraLord] },
    dayLord,
  };

  // Evaluate 11th Cusp Sub-Lord (House of Fulfillment of Desires) for baseline Yes/No verdict
  const eleventhSub = cusps[10].subLord;
  const eleventhSig = significators[eleventhSub];
  const answer = kpAnswer(eleventhSub, significators, KP_QUESTION_HOUSES.general.yes, KP_QUESTION_HOUSES.general.no);
  const favorableYesNoVerdict = answer === 'yes';
  const timeSensitivity = evaluateTimeSensitivityBand(kundali, cusps);

  const liveRulingPlanets = calculateLiveKPRulingPlanets(
    new Date(appInstant(refDate, kundali.city)),
    kundali.city,
    kundali,
    { eleventhSub, significators }
  );

  const confidenceScore = KP_ANSWER_SCORE[answer];

  return {
    cusps,
    significators,
    rulingPlanets,
    liveRulingPlanets,
    timeSensitivity,
    favorableYesNoVerdict,
    confidenceScore,
    answer,
    summaryHi: `भाव 11 (इच्छा पूरी होना) का उप-स्वामी ${PLANET_NAME_HI[eleventhSub]} है, जो भाव ${eleventhSig.primaryHouses.join(', ')} से जुड़ा है। ${answer === 'yes' ? 'यह इच्छा पूरी होने का संकेत है।' : answer === 'mixed' ? 'संकेत मिला-जुला है: काम बनता है पर रुकावट के साथ।' : 'रुकावट वाले भाव ज़्यादा मज़बूत हैं, इसलिए धीरज रखें।'}`,
    summaryEn: `The 11th cusp (fulfilment) has ${PLANET_NAME_EN[eleventhSub]} as sub-lord, linked to houses ${eleventhSig.primaryHouses.join(', ')}. ${answer === 'yes' ? 'This points to wishes being fulfilled.' : answer === 'mixed' ? 'The signal is mixed: things work out, with obstacles.' : 'The obstructing houses are stronger, so be patient.'}`,
  };
}

/**
 * Compute live sky KP Ruling Planets at exact query instant & location and
 * cross-check them against natal 11th Cusp Sub-Lord and active house promises.
 */
export function calculateLiveKPRulingPlanets(
  queryDate: Date = new Date(),
  city?: CityLocation,
  natalKundali?: KundaliData,
  natalCtx?: {
    eleventhSub?: PlanetKey;
    significators?: Record<PlanetKey, KPSignificatorSummary>;
  }
): LiveKPRulingPlanetsResult {
  const safeCity: CityLocation = city ??
    natalKundali?.city ?? {
      id: 'delhi',
      nameHi: 'नई दिल्ली',
      nameEn: 'New Delhi',
      stateHi: 'दिल्ली',
      lat: 28.6139,
      lon: 77.209,
      tzOffset: 5.5,
    };
  const parts = utcMsToCityDateParts(queryDate.getTime(), safeCity.tzOffset);
  const utcHours =
    parts.hours + parts.minutes / 60 + parts.seconds / 3600 - safeCity.tzOffset;
  const jd = toJulianDayUTC(parts.year, parts.month, parts.day, utcHours);
  const kpAyan = getTrueLahiriAyanamsa(jd, 'kp');
  const lagnaTrop = getHighPrecisionAscendantTropicalLon(jd, safeCity.lat, safeCity.lon);
  const moonTrop = getMoonApparentTropical(jd, {
    lat: safeCity.lat,
    lon: safeCity.lon,
  }).lon;

  const liveLagnaLon = mod360(lagnaTrop - kpAyan);
  const liveMoonLon = mod360(moonTrop - kpAyan);
  const lagnaSub = getExactKPSubLords(liveLagnaLon);
  const moonSub = getExactKPSubLords(liveMoonLon);


  const rulingPlanets: KPRulingPlanets = {
    lagnaLord: { key: lagnaSub.signLord, nameHi: PLANET_NAME_HI[lagnaSub.signLord] },
    lagnaNakshatraLord: { key: lagnaSub.nakshatraLord, nameHi: PLANET_NAME_HI[lagnaSub.nakshatraLord] },
    moonSignLord: { key: moonSub.signLord, nameHi: PLANET_NAME_HI[moonSub.signLord] },
    moonNakshatraLord: { key: moonSub.nakshatraLord, nameHi: PLANET_NAME_HI[moonSub.nakshatraLord] },
    dayLord: DAY_LORDS[hinduWeekday(queryDate.getTime(), safeCity)],
  };

  const uniquePlanetKeys = Array.from(
    new Set<PlanetKey>([
      rulingPlanets.lagnaNakshatraLord.key,
      rulingPlanets.lagnaLord.key,
      rulingPlanets.moonNakshatraLord.key,
      rulingPlanets.moonSignLord.key,
      rulingPlanets.dayLord.key,
    ])
  );

  // इस समय के रूलिंग ग्रहों में से कितने जन्म कुंडली में भाव 11 (इच्छा पूर्ति) के कार्येश हैं
  const significators = natalCtx?.significators ?? (natalKundali ? calculateKPAstrology(natalKundali, appWall(queryDate.getTime(), natalKundali.city)).significators : undefined);
  const matchedNatalPlanets = significators ? uniquePlanetKeys.filter((k) => significators[k].primaryHouses.includes(11)) : [];
  const natal11thAligned = natalCtx?.eleventhSub ? uniquePlanetKeys.includes(natalCtx.eleventhSub) : false;
  const alignmentPct = Math.round((matchedNatalPlanets.length / uniquePlanetKeys.length) * 100);
  const list = (names: Record<PlanetKey, string>) => matchedNatalPlanets.map((k) => names[k]).join(', ');
  const verdictHi = matchedNatalPlanets.length
    ? `इस समय के ${uniquePlanetKeys.length} रूलिंग ग्रहों में से ${matchedNatalPlanets.length} आपकी कुंडली में भाव 11 से जुड़े हैं: ${list(PLANET_NAME_HI)}।`
    : 'इस समय का कोई रूलिंग ग्रह आपकी कुंडली में भाव 11 से नहीं जुड़ता।';
  const verdictEn = matchedNatalPlanets.length
    ? `${matchedNatalPlanets.length} of the ${uniquePlanetKeys.length} ruling planets now are linked to house 11 in your chart: ${list(PLANET_NAME_EN)}.`
    : 'None of the ruling planets now is linked to house 11 in your chart.';

  return {
    timestampIso: queryDate.toISOString(),
    cityNameHi: safeCity.nameHi,
    cityNameEn: safeCity.nameEn ?? safeCity.nameHi,
    rulingPlanets,
    lagnaLon: Number(liveLagnaLon.toFixed(2)),
    moonLon: Number(liveMoonLon.toFixed(2)),
    uniquePlanetKeys,
    natal11thAligned,
    alignmentPct,
    matchedNatalPlanets,
    verdictHi,
    verdictEn,
  };
}

/**
 * Authentic KP 1–249 Horary Seed Calculator.
 * Builds the classical 249-slot zodiac table (each Nakshatra's 9 subs split whenever a sub crosses a 30° sign boundary).
 */
interface HorarySlot {
  seed: number;
  startLon: number;
  midLon: number;
}

const KP_249_TABLE: HorarySlot[] = (() => {
  const slots: HorarySlot[] = [];
  let seed = 1;
  for (let nak = 0; nak < 27; nak++) {
    const nakStart = nak * NAK_SPAN_DEG;
    const starOrderIdx = nak % 9;
    let acc = 0;
    for (let i = 0; i < 9; i++) {
      const pKey = PLANET_ORDER[(starOrderIdx + i) % 9];
      const span = (NAK_SPAN_DEG * VIMSHOTTARI_YEARS[pKey]) / 120;
      const segStart = nakStart + acc;
      const segEnd = segStart + span;
      const rashiStart = Math.floor(segStart / 30);
      const rashiEnd = Math.floor((segEnd - 1e-9) / 30);

      if (rashiStart !== rashiEnd) {
        const boundary = rashiEnd * 30;
        slots.push({ seed: seed++, startLon: segStart, midLon: (segStart + boundary) / 2 });
        slots.push({ seed: seed++, startLon: boundary, midLon: (boundary + segEnd) / 2 });
      } else {
        slots.push({ seed: seed++, startLon: segStart, midLon: (segStart + segEnd) / 2 });
      }
      acc += span;
    }
  }
  return slots;
})();

/**
 * प्रश्न की कुंडली के कस्प: लग्न अंक से (उस उप का आरंभ), बाकी कस्प उसी जगह के अक्षांश से (KP रीडर 3, अंक 145 का उदाहरण)।
 * उसी दिन का वह क्षण ढूँढते हैं जब लग्न ठीक वहाँ आता है; उस क्षण के प्लेसिडस कस्प ही चाहिए।
 */
function horaryCusps(ascLon: number, jd: number, lat: number, lon: number, ayanamsa: number): number[] {
  const gap = (t: number) => norm360(getHighPrecisionAscendantTropicalLon(t, lat, lon) - ayanamsa - ascLon + 180) - 180;
  const STEP = 1 / 144;
  let lo = jd - 0.5;
  for (let t = lo; t < jd + 0.5; t += STEP)
    if (gap(t) <= 0 && gap(t + STEP) > 0 && gap(t + STEP) - gap(t) < 90) { lo = t; break; }
  let hi = lo + STEP;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (gap(mid) <= 0) lo = mid; else hi = mid;
  }
  const cusps = calculatePlacidusSiderealCusps(hi, lat, lon, ayanamsa).cusps;
  return [ascLon, ...cusps.slice(1)];
}

/** प्रश्न अंक 1-249: लग्न अंक से, ग्रह पूछने के समय के; उत्तर विषय के कस्प और भाव 11 के उप-स्वामी से */
export function evaluateKPHorarySeed(
  rawSeed: number,
  city: CityLocation,
  refDate: Date = new Date(),
  question: KPQuestion = 'general'
): KPHorarySeedResult {
  const seedNumber = Math.max(1, Math.min(249, Math.floor(rawSeed) || 1));
  const slot = KP_249_TABLE[seedNumber - 1];
  const asc = getExactKPSubLords(slot.midLon);
  const now = utcMsToCityDateParts(refDate.getTime(), city.tzOffset);
  const jd = toJulianDayUTC(now.year, now.month, now.day, now.hours + now.minutes / 60 + now.seconds / 3600 - city.tzOffset);
  const moment = calculateVedicKundali({ name: 'prashna', birthDateStr: now.dateStr, birthTimeStr: now.timeWithSecStr, city });
  const shift = kpShift(moment);
  const lon = Object.fromEntries(moment.planets.map((p) => [p.key, norm360(p.siderealLon + shift)])) as Record<PlanetKey, number>;
  const cusps = horaryCusps(slot.startLon, jd, city.lat, city.lon, getTrueLahiriAyanamsa(jd, 'kp'));
  const significators = kpSignificators(cusps, lon);
  const { cusp, yes, no } = KP_QUESTION_HOUSES[question];

  const judged = [...new Set([cusp, 11])].map((house) => {
    // पहला कस्प उप की सीमा पर है, इसलिए उसका उप-स्वामी अंक से ही लेते हैं
    const subLord = house === 1 ? asc.subLord : getExactKPSubLords(cusps[house - 1]).subLord;
    return { house, subLord, decider: significators[subLord].subLord, houses: significators[subLord].primaryHouses, answer: kpAnswer(subLord, significators, yes, no) };
  });
  const answer: KPAnswer = judged.every((j) => j.answer === 'yes') ? 'yes' : judged.every((j) => j.answer === 'no') ? 'no' : 'mixed';
  const rulers = calculateLiveKPRulingPlanets(refDate, city).uniquePlanetKeys;
  const timing = rulers.filter((k) => significators[k].primaryHouses.some((h) => yes.includes(h)));

  const WORD = { yes: ['काम वाले भावों के पक्ष में', 'for it'], mixed: ['मिला-जुला', 'mixed'], no: ['रुकावट के पक्ष में', 'against it'] } as const;
  return {
    seedNumber,
    horaryLon: Number(slot.startLon.toFixed(4)),
    rashiIndex: asc.rashiIndex,
    rashiNameHi: RASHI_NAMES_HI[asc.rashiIndex],
    rashiNameEn: RASHI_NAMES_EN[asc.rashiIndex],
    signLord: asc.signLord,
    signLordHi: PLANET_NAME_HI[asc.signLord],
    starLord: asc.nakshatraLord,
    starLordHi: PLANET_NAME_HI[asc.nakshatraLord],
    subLord: asc.subLord,
    subLordHi: PLANET_NAME_HI[asc.subLord],
    nakshatraHi: asc.nakshatraHi,
    cusps,
    planetLon: lon,
    significators,
    judged,
    answer,
    rulingPlanets: rulers,
    timingPlanets: timing,
    reasonHi: `${judged.map((j) => `भाव ${j.house} का उप-स्वामी ${PLANET_NAME_HI[j.subLord]}, भाव ${j.houses.join(', ')} से जुड़ा; वह ${PLANET_NAME_HI[j.decider]} के उप में है: ${WORD[j.answer][0]}`).join('। ')}। इस सवाल में भाव ${yes.join(', ')} काम बनाते हैं और ${no.join(', ')} रोकते हैं।`,
    reasonEn: `${judged.map((j) => `House ${j.house} sub-lord ${PLANET_NAME_EN[j.subLord]}, linked to houses ${j.houses.join(', ')}, sits in the sub of ${PLANET_NAME_EN[j.decider]}: ${WORD[j.answer][1]}`).join('. ')}. For this question houses ${yes.join(', ')} help and ${no.join(', ')} obstruct.`,
  };
}
