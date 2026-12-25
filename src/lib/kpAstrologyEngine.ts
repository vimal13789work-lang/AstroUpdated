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
import { KundaliData, PlanetKey } from './vedicKundali';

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
  significatorLevel: 'A' | 'B' | 'C' | 'D';
}

export interface KPSignificatorSummary {
  planetKey: PlanetKey;
  planetHi: string;
  levelAHouses: number[]; // Houses whose occupants' star this planet occupies
  levelBHouses: number[]; // House occupied by this planet
  levelCHouses: number[]; // Houses whose owners' star this planet occupies
  levelDHouses: number[]; // Houses owned by this planet
  primaryHouses: number[];
  strengthScore: number; // 0..100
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
  favorableYesNoVerdict: boolean;
  confidenceScore: number; // 0..100
  summaryHi: string;
  summaryEn: string;
}

export interface KPHorarySeedResult {
  seedNumber: number; // 1..249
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
  subSubLord: PlanetKey;
  subSubLordHi: string;
  nakshatraHi: string;
  horaryScore: number; // 0..100
  favorable: boolean;
  rulingPlanetMatchCount: number;
  formulaStr: string;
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

export function calculateKPAstrology(kundali: KundaliData, refDate: Date = new Date()): KPAnalysisReport {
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

    let level: 'A' | 'B' | 'C' | 'D' = 'D';
    if ([1, 4, 7, 10].includes(houseNumber)) level = 'A';
    else if ([2, 5, 9, 11].includes(houseNumber)) level = 'B';
    else level = 'C';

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
      significatorLevel: level,
    };
  });

  // Map house ownership (cuspal sign lords) & house occupancy (true KP cuspal Bhava placements)
  const ownedHousesByPlanet: Record<PlanetKey, number[]> = {
    sun: [], moon: [], mars: [], mercury: [], jupiter: [], venus: [], saturn: [], rahu: [], ketu: [],
  };
  cusps.forEach((c) => {
    const lord = RASHI_LORD_KEY[c.rashiIndex];
    ownedHousesByPlanet[lord].push(c.houseNumber);
  });

  const planetHouseMap: Record<PlanetKey, number> = {
    sun: 1, moon: 1, mars: 1, mercury: 1, jupiter: 1, venus: 1, saturn: 1, rahu: 1, ketu: 7,
  };
  const planetStarLordMap: Record<PlanetKey, PlanetKey> = {
    sun: 'sun', moon: 'moon', mars: 'mars', mercury: 'mercury',
    jupiter: 'jupiter', venus: 'venus', saturn: 'saturn', rahu: 'rahu', ketu: 'ketu',
  };

  kundali.planets.forEach((p) => {
    planetHouseMap[p.key] = resolveKPCuspalHouse(p.siderealLon + shift, finalCuspsDeg);
    const pSub = getExactKPSubLords(p.siderealLon + shift);
    planetStarLordMap[p.key] = pSub.nakshatraLord;
  });

  // Authentic 4-Fold KP Significators (A, B, C, D)
  // A: House occupied by the planet's Star Lord
  // B: House occupied by the planet itself
  // C: Houses owned by the planet's Star Lord
  // D: Houses owned by the planet itself
  const significators = {} as Record<PlanetKey, KPSignificatorSummary>;

  PLANET_ORDER.forEach((pKey) => {
    const starLord = planetStarLordMap[pKey];
    const levelA = [planetHouseMap[starLord]];
    const levelB = [planetHouseMap[pKey]];
    const levelC = [...ownedHousesByPlanet[starLord]];
    const levelD = [...ownedHousesByPlanet[pKey]];

    // Rahu & Ketu additionally act as agents of their sign dispositor
    if (pKey === 'rahu' || pKey === 'ketu') {
      const node = kundali.planets.find((p) => p.key === pKey);
      const disp = node ? RASHI_LORD_KEY[Math.floor(norm360(node.siderealLon + shift) / 30) % 12] : 'saturn';
      if (!levelD.includes(planetHouseMap[disp])) levelD.push(planetHouseMap[disp]);
      ownedHousesByPlanet[disp].forEach((h) => {
        if (!levelD.includes(h)) levelD.push(h);
      });
    }

    const primary = Array.from(new Set([...levelA, ...levelB, ...levelC, ...levelD])).sort((a, b) => a - b);
    const beneficHits = primary.filter((h) => [1, 2, 5, 9, 10, 11].includes(h)).length;
    const dusthanaHits = primary.filter((h) => [6, 8, 12].includes(h)).length;
    const score = Math.max(40, Math.min(96, 60 + beneficHits * 7 - dusthanaHits * 5 + (levelA.length > 0 ? 4 : 0)));

    significators[pKey] = {
      planetKey: pKey,
      planetHi: PLANET_NAME_HI[pKey],
      levelAHouses: levelA,
      levelBHouses: levelB,
      levelCHouses: levelC,
      levelDHouses: levelD,
      primaryHouses: primary,
      strengthScore: score,
    };
  });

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
  const eleventhHitsGood = eleventhSig.primaryHouses.filter((h) => [1, 2, 5, 9, 10, 11].includes(h)).length;
  const eleventhHitsBlock = eleventhSig.primaryHouses.filter((h) => [6, 8, 12].includes(h)).length;
  const favorableYesNoVerdict = eleventhHitsGood >= eleventhHitsBlock;
  const timeSensitivity = evaluateTimeSensitivityBand(kundali, cusps);

  const liveRulingPlanets = calculateLiveKPRulingPlanets(
    refDate,
    kundali.city,
    kundali,
    { eleventhSub, significators }
  );

  const confidenceScore = Math.max(
    42,
    Math.min(
      95,
      68 +
        (eleventhHitsGood - eleventhHitsBlock) * 6 +
        (favorableYesNoVerdict ? 6 : -4) +
        (liveRulingPlanets.natal11thAligned ? 4 : 0) -
        (timeSensitivity.confidenceLevel === 'low' ? 10 : timeSensitivity.confidenceLevel === 'moderate' ? 4 : 0)
    )
  );

  return {
    cusps,
    significators,
    rulingPlanets,
    liveRulingPlanets,
    timeSensitivity,
    favorableYesNoVerdict,
    confidenceScore,
    summaryHi: `शुद्ध १२०-वर्षीय विंशोत्तरी अनुपात पर आधारित KP कस्पल सब-लॉर्ड विश्लेषण: एकादश भाव (इच्छापूर्ति) का उपनक्षत्र स्वामी ${PLANET_NAME_HI[eleventhSub]} है, जो भाव [${eleventhSig.primaryHouses.join(', ')}] का कार्येश बनकर ${favorableYesNoVerdict ? 'सकारात्मक सिद्धि' : 'धैर्य व परिश्रम के बाद फल'} दर्शाता है। तात्कालिक रूलिंग प्लैनेट्स से तालमेल ${liveRulingPlanets.alignmentPct}% है।`,
    summaryEn: `Exact 120-year Vimshottari proportional KP Sub-Lord analysis: 11th Cusp Sub-Lord is ${PLANET_NAME_EN[eleventhSub]}, signifying houses [${eleventhSig.primaryHouses.join(', ')}] for ${favorableYesNoVerdict ? 'favorable fulfillment' : 'conditional progress requiring perseverance'}. Live Ruling Planets alignment is ${liveRulingPlanets.alignmentPct}%.`,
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

  let matchedNatalPlanets: PlanetKey[] = [];
  let natal11thAligned = false;
  let alignmentPct = 64;

  if (natalCtx?.significators) {
    const positiveStrong = uniquePlanetKeys.filter((pk) => {
      const sig = natalCtx.significators?.[pk];
      return sig && sig.primaryHouses.some((h) => [1, 2, 5, 9, 10, 11].includes(h));
    });
    matchedNatalPlanets = positiveStrong;
    natal11thAligned = natalCtx.eleventhSub
      ? uniquePlanetKeys.includes(natalCtx.eleventhSub)
      : false;
    alignmentPct = clampScore(
      46 + positiveStrong.length * 10 + (natal11thAligned ? 14 : 0),
      35,
      96
    );
  } else if (natalKundali) {
    const natalBenefics = natalKundali.planets
      .filter((p) => p.dignity === 'exalted' || p.dignity === 'own' || [1, 5, 9, 10, 11].includes(p.house))
      .map((p) => p.key);
    matchedNatalPlanets = uniquePlanetKeys.filter((pk) => natalBenefics.includes(pk));
    alignmentPct = clampScore(48 + matchedNatalPlanets.length * 11, 35, 94);
  }

  const matchedHi = matchedNatalPlanets.map((k) => PLANET_NAME_HI[k]).join(', ');
  const matchedEn = matchedNatalPlanets.map((k) => PLANET_NAME_EN[k]).join(', ');

  const verdictHi =
    alignmentPct >= 75
      ? `तात्कालिक KP रूलिंग प्लैनेट्स (${uniquePlanetKeys.map((k) => PLANET_NAME_HI[k]).join(' · ')}) जन्म कुंडली की शुभ प्रतिज्ञा से प्रबल मेल (${alignmentPct}%) खा रहे हैं${natal11thAligned ? ' — एकादश उपनक्षत्र स्वामी भी सक्रिय है।' : '।'}`
      : `तात्कालिक रूलिंग प्लैनेट्स में से ${matchedHi || 'कुछ ग्रह'} जन्म प्रतिज्ञा का समर्थन (${alignmentPct}%) कर रहे हैं — सटीक कर्म व धैर्य से सिद्धि मिलेगी।`;

  const verdictEn =
    alignmentPct >= 75
      ? `Live KP Ruling Planets (${uniquePlanetKeys.map((k) => PLANET_NAME_EN[k]).join(' · ')}) strongly confirm your natal promise (${alignmentPct}% match${matchedEn ? ` via ${matchedEn}` : ''}).`
      : `Live KP Ruling Planets show ${alignmentPct}% alignment with natal significators${matchedEn ? ` (${matchedEn})` : ''} — proceed methodically.`;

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

export function evaluateKPHorarySeed(
  rawSeed: number,
  kundali: KundaliData,
  refDate: Date = new Date(),
  targetHouses: number[] = [1, 2, 5, 9, 10, 11]
): KPHorarySeedResult {
  const clampedSeed = Math.max(1, Math.min(249, Math.floor(rawSeed) || 1));
  const slot = KP_249_TABLE[clampedSeed - 1] ?? KP_249_TABLE[0];
  const kpSub = getExactKPSubLords(slot.midLon);
  const kpReport = calculateKPAstrology(kundali, refDate);

  // प्रश्न के समय के रूलिंग प्लैनेट, जन्म के नहीं (KP रीडर 1: "ruling planets at the moment of judgement")
  const rpKeys = calculateLiveKPRulingPlanets(refDate, kundali.city).uniquePlanetKeys;

  const horaryTrio: PlanetKey[] = [kpSub.signLord, kpSub.nakshatraLord, kpSub.subLord];
  const rulingPlanetMatchCount = horaryTrio.filter((p) => rpKeys.includes(p)).length;

  const subSig = kpReport.significators[kpSub.subLord];
  const positiveHits = subSig.primaryHouses.filter((h) => targetHouses.includes(h)).length;
  const obstacleHits = subSig.primaryHouses.filter((h) => [6, 8, 12].includes(h) && !targetHouses.includes(h)).length;

  const horaryScore = Math.max(
    32,
    Math.min(96, 56 + positiveHits * 9 + rulingPlanetMatchCount * 6 - obstacleHits * 8)
  );
  const favorable = horaryScore >= 64;

  const formulaStr = `Base 56 + TargetHits(${positiveHits}×9) + RulingPlanetSync(${rulingPlanetMatchCount}×6) - Obstacles(${obstacleHits}×8) = ${horaryScore}%`;

  return {
    seedNumber: clampedSeed,
    horaryLon: Number(slot.midLon.toFixed(2)),
    rashiIndex: kpSub.rashiIndex,
    rashiNameHi: RASHI_NAMES_HI[kpSub.rashiIndex],
    rashiNameEn: RASHI_NAMES_EN[kpSub.rashiIndex],
    signLord: kpSub.signLord,
    signLordHi: PLANET_NAME_HI[kpSub.signLord],
    starLord: kpSub.nakshatraLord,
    starLordHi: PLANET_NAME_HI[kpSub.nakshatraLord],
    subLord: kpSub.subLord,
    subLordHi: PLANET_NAME_HI[kpSub.subLord],
    subSubLord: kpSub.subSubLord,
    subSubLordHi: PLANET_NAME_HI[kpSub.subSubLord],
    nakshatraHi: kpSub.nakshatraHi,
    horaryScore,
    favorable,
    rulingPlanetMatchCount,
    formulaStr,
    reasonHi: `KP होरारी अंक ${clampedSeed} (${RASHI_NAMES_HI[kpSub.rashiIndex]} · ${kpSub.nakshatraHi}) का उपनक्षत्र स्वामी ${PLANET_NAME_HI[kpSub.subLord]} है, जो भाव [${subSig.primaryHouses.join(', ')}] से जुड़ता है और वर्तमान रूलिंग प्लैनेट्स से ${rulingPlanetMatchCount}/3 मिलान रखता है।`,
    reasonEn: `KP Horary Seed #${clampedSeed} (${RASHI_NAMES_EN[kpSub.rashiIndex]} · ${kpSub.nakshatraHi}) yields Sub-Lord ${PLANET_NAME_EN[kpSub.subLord]}, signifying houses [${subSig.primaryHouses.join(', ')}] with ${rulingPlanetMatchCount}/3 Ruling Planet confirmation.`,
  };
}
