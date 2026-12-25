import { YUDDHA_GRAHAS, yuddhaFirstWins } from './grahaYuddha';
import { SARVARTHA_SIDDHI } from './muhuratYogas';
import { NATURAL_FRIENDS as NAISARGIKA_FRIENDS, NATURAL_ENEMIES as NAISARGIKA_ENEMIES } from './grahaMaitri';
import { attachShadbalaPlain, type PlainReading, withPlain } from './plainReading';
/**
 * Advanced Classical Parashari & Muhurat Analysis Engine
 * (उच्च-स्तरीय पाराशरी षड्बल, पंचधा मैत्री, गोचर वेध, कक्ष्या अष्टकवर्ग एवं विशेष मुहूर्त योग इंजन)
 *
 * 100% deterministic, mathematically derived from Brihat Parashara Hora Shastra (BPHS),
 * Phaladeepika, and Muhurta Chintamani. Zero mock or random values. Runs completely offline.
 */

import {
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
} from './vedicKundali';
import {
  AshtakavargaPlanetKey,
  AshtakavargaReport,
  calculateAshtakavarga,
  ContributorKey,
} from './ashtakavarga';
import { PanchangData } from './vedicPanchang';
import {
  calculateHighPrecisionSunTimes,
  getIAU2000BNutation,
  getMoonApparentTropical,
  getPlanetApparentTropicalCoords,
  getSunApparentTropical,
  getTrueLahiriAyanamsa,
} from './highPrecisionEphemeris';
import { signedAngleDiff, toJulianDayUTC } from './jyotishCore';

export type SevenGrahaKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn';

const SEVEN_GRAHAS: SevenGrahaKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const PLANET_NAMES_HI_MAP: Record<PlanetKey | 'lagna', string> = {
  sun: 'सूर्य',
  moon: 'चन्द्र',
  mars: 'मंगल',
  mercury: 'बुध',
  jupiter: 'बृहस्पति',
  venus: 'शुक्र',
  saturn: 'शनि',
  rahu: 'राहु',
  ketu: 'केतु',
  lagna: 'लग्न',
};

const PLANET_NAMES_EN_MAP: Record<PlanetKey | 'lagna', string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
  lagna: 'Lagna',
};

const PLANET_SYMBOLS: Record<PlanetKey | 'lagna', string> = {
  sun: '☉',
  moon: '☽',
  mars: '♂',
  mercury: '☿',
  jupiter: '♃',
  venus: '♀',
  saturn: '♄',
  rahu: '☊',
  ketu: '☋',
  lagna: 'Asc',
};

// Rashi lord map (0=Aries .. 11=Pisces)
export const RASHI_LORD_KEY: SevenGrahaKey[] = [
  'mars',
  'venus',
  'mercury',
  'moon',
  'sun',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'saturn',
  'jupiter',
];

function norm360(deg: number): number {
  const x = deg % 360;
  return x < 0 ? x + 360 : x;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

// ============================================================================
// 1. PANCHADHA MAITRI (5-FOLD COMPOUND PLANETARY FRIENDSHIP — BPHS CH. 3)
// ============================================================================

export type PanchadhaRelation =
  | 'adhi-mitra'
  | 'mitra'
  | 'sama'
  | 'shatru'
  | 'adhi-shatru';



export function getNaisargikaScore(
  planet: SevenGrahaKey,
  other: SevenGrahaKey
): number {
  if (planet === other) return 1;
  if (NAISARGIKA_FRIENDS[planet].includes(other)) return 1;
  if (NAISARGIKA_ENEMIES[planet].includes(other)) return -1;
  return 0;
}

export function getTatkalikaScore(
  planetRashi: number,
  otherRashi: number
): number {
  const dist = ((otherRashi - planetRashi + 12) % 12) + 1;
  // Houses 2, 3, 4, 10, 11, 12 from planet are Tatkalika friends
  return [2, 3, 4, 10, 11, 12].includes(dist) ? 1 : -1;
}

export function getPanchadhaRelation(
  planet: SevenGrahaKey,
  other: SevenGrahaKey,
  rashiMap: Record<SevenGrahaKey, number>
): PanchadhaRelation {
  if (planet === other) return 'adhi-mitra';
  const total =
    getNaisargikaScore(planet, other) +
    getTatkalikaScore(rashiMap[planet], rashiMap[other]);
  if (total >= 2) return 'adhi-mitra';
  if (total === 1) return 'mitra';
  if (total === 0) return 'sama';
  if (total === -1) return 'shatru';
  return 'adhi-shatru';
}

export function getPanchadhaLabelHi(rel: PanchadhaRelation): string {
  switch (rel) {
    case 'adhi-mitra':
      return 'अधिमित्र';
    case 'mitra':
      return 'मित्र';
    case 'sama':
      return 'सम';
    case 'shatru':
      return 'शत्रु';
    case 'adhi-shatru':
      return 'अधिशत्रु';
  }
}

// ============================================================================
// 2. FULL 6-FOLD SHADBALA ENGINE (BPHS CH. 27)
// ============================================================================

export interface PlanetShadbalaDetail {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  key: SevenGrahaKey;
  nameHi: string;
  nameEn: string;
  symbol: string;
  sthanaBala: number; // Virupas
  digBala: number; // Virupas
  kalaBala: number; // Virupas
  cheshtaBala: number; // Virupas
  naisargikaBala: number; // Virupas
  drikBala: number; // Virupas (can be negative or positive)
  yuddhaBala: number; // ग्रह युद्ध: विजेता को +, हारे को - (युद्ध न हो तो 0)
  totalVirupas: number;
  totalRupas: number;
  requiredRupas: number;
  strengthRatio: number; // totalRupas / requiredRupas
  isShadbalaStrong: boolean;
  ishtaPhala: number; // 0..60
  kashtaPhala: number; // 0..60
  netIshtaBalance: number; // ishtaPhala - kashtaPhala
  rank: number; // 1 = strongest
  statusLabelHi: string;
  statusLabelEn: string;
}

export interface ShadbalaReport {
  planets: Record<SevenGrahaKey, PlanetShadbalaDetail>;
  rankedList: PlanetShadbalaDetail[];
  strongestPlanet: PlanetShadbalaDetail;
  weakestPlanet: PlanetShadbalaDetail;
  averageRatio: number;
}

// BPHS Deep Exaltation & Debilitation degrees (Sidereal)
const DEEP_DEBILITATION_DEG: Record<SevenGrahaKey, number> = {
  sun: 190, // 10° Libra
  moon: 213, // 3° Scorpio
  mars: 118, // 28° Cancer
  mercury: 345, // 15° Pisces
  jupiter: 275, // 5° Capricorn
  venus: 177, // 27° Virgo
  saturn: 20, // 20° Aries
};

const NAISARGIKA_BALA_VIRUPAS: Record<SevenGrahaKey, number> = {
  sun: 60.0,
  moon: 51.43,
  venus: 42.86,
  jupiter: 34.29,
  mercury: 25.71,
  mars: 17.14,
  saturn: 8.57,
};

/** मध्यम सायन भोगांश (J2000 से, अंश व अंश/शताब्दी); बुध-शुक्र का अपना सूर्यकेंद्रीय मध्यम */
const MEAN_LONGITUDE: Record<Exclude<SevenGrahaKey, 'moon'>, [number, number]> = {
  sun: [280.46646, 36000.76983],
  mercury: [252.250906, 149474.0722491],
  venus: [181.979801, 58519.2130302],
  mars: [355.433275, 19141.6964746],
  jupiter: [34.351484, 3036.3027889],
  saturn: [50.077471, 1223.5110141],
};

function meanTropicalLongitude(key: Exclude<SevenGrahaKey, 'moon'>, jd: number): number {
  const [at, rate] = MEAN_LONGITUDE[key];
  return norm360(at + rate * ((jd - 2451545.0) / 36525));
}

const REQUIRED_SHADBALA_RUPAS: Record<SevenGrahaKey, number> = {
  sun: 6.5,
  moon: 6.0,
  mars: 5.0,
  mercury: 7.0,
  jupiter: 6.5,
  venus: 5.5,
  saturn: 5.0,
};

// Saptavarga Sign Calculation Helpers (D1, D2, D3, D7, D9, D12, D30)
function getHoraRashi(rashiIdx: number, deg: number): number {
  const isOddSign = rashiIdx % 2 === 0; // Aries(0) is odd (1st sign)
  if (isOddSign) {
    return deg < 15 ? 4 : 3; // Leo (Sun) first half, Cancer (Moon) second half
  }
  return deg < 15 ? 3 : 4;
}

function getDrekkanaRashi(rashiIdx: number, deg: number): number {
  const part = Math.min(2, Math.floor(deg / 10));
  return (rashiIdx + part * 4) % 12;
}

function getSaptamshaRashi(rashiIdx: number, deg: number): number {
  const part = Math.min(6, Math.floor(deg / (30 / 7)));
  const isOddSign = rashiIdx % 2 === 0;
  const startRashi = isOddSign ? rashiIdx : (rashiIdx + 6) % 12;
  return (startRashi + part) % 12;
}

function getDwadasamshaRashi(rashiIdx: number, deg: number): number {
  const part = Math.min(11, Math.floor(deg / 2.5));
  return (rashiIdx + part) % 12;
}

function getTrimsamshaRashi(rashiIdx: number, deg: number): number {
  const isOddSign = rashiIdx % 2 === 0;
  if (isOddSign) {
    if (deg < 5) return 0; // Mars (Aries)
    if (deg < 10) return 10; // Saturn (Aquarius)
    if (deg < 18) return 8; // Jupiter (Sagittarius)
    if (deg < 25) return 2; // Mercury (Gemini)
    return 6; // Venus (Libra)
  } else {
    if (deg < 5) return 1; // Venus (Taurus)
    if (deg < 12) return 5; // Mercury (Virgo)
    if (deg < 20) return 11; // Jupiter (Pisces)
    if (deg < 25) return 9; // Saturn (Capricorn)
    return 7; // Mars (Scorpio)
  }
}

function getVargaVirupas(
  planet: SevenGrahaKey,
  vargaRashi: number,
  rashiMap: Record<SevenGrahaKey, number>,
  isD1Mooltrikona: boolean
): number {
  if (isD1Mooltrikona) return 45;
  const lord = RASHI_LORD_KEY[vargaRashi];
  if (lord === planet) return 30;
  const rel = getPanchadhaRelation(planet, lord, rashiMap);
  switch (rel) {
    case 'adhi-mitra':
      return 22.5;
    case 'mitra':
      return 15;
    case 'sama':
      return 7.5;
    case 'shatru':
      return 3.75;
    case 'adhi-shatru':
      return 1.875;
  }
}

// Continuous Parashari Aspect (Drishti Pinda) from aspecting planet to target (0..60 Virupas)
export function calculateParashariDrishti(
  aspectingPlanet: SevenGrahaKey,
  fromLon: number,
  toLon: number
): number {
  const angle = norm360(toLon - fromLon); // 0..360
  let base = 0;

  if (angle >= 30 && angle < 60) {
    base = (angle - 30) / 2; // 0 -> 15
  } else if (angle >= 60 && angle < 90) {
    base = 15 + (angle - 60); // 15 -> 45
  } else if (angle >= 90 && angle < 120) {
    base = 45 - (angle - 90) / 2; // 45 -> 30
  } else if (angle >= 120 && angle < 150) {
    base = 30 - (angle - 120); // 30 -> 0
  } else if (angle >= 150 && angle < 180) {
    base = (angle - 150) * 2; // 0 -> 60
  } else if (angle >= 180 && angle < 300) {
    base = (300 - angle) / 2; // 60 -> 0
  } else {
    base = 0;
  }

  // शनि, मंगल और गुरु की विशेष दृष्टि (बृ.पा.हो.शा. 26, श्लोक 9-12): ठीक 3/10, 4/8, 5/9 भाव पर पूरे 60
  if (aspectingPlanet === 'saturn') {
    if (angle >= 30 && angle < 60) base = (angle - 30) * 2;
    else if (angle >= 60 && angle < 90) base = 60 - (angle - 60) / 2;
    else if (angle >= 240 && angle < 270) base = 30 + (angle - 240);
    else if (angle >= 270 && angle < 300) base = (300 - angle) * 2;
  } else if (aspectingPlanet === 'mars') {
    if (angle >= 60 && angle < 90) base = 15 + (angle - 60) * 1.5;
    else if (angle >= 90 && angle < 120) base = 60 - (angle - 90);
    else if (angle >= 180 && angle < 210) base = 60;
    else if (angle >= 210 && angle < 240) base = 60 - (angle - 210);
  } else if (aspectingPlanet === 'jupiter') {
    if (angle >= 90 && angle < 120) base = 45 + (angle - 90) / 2;
    else if (angle >= 120 && angle < 150) base = 60 - (angle - 120) * 2;
    else if (angle >= 210 && angle < 240) base = 45 + (angle - 210) / 2;
    else if (angle >= 240 && angle < 270) base = Math.max(base, 60 - (angle - 240) * 2);
  }

  return Math.max(0, Math.min(60, base));
}

function calculateFullShadbalaCore(kundali: KundaliData): ShadbalaReport {
  const planetMap = {} as Record<SevenGrahaKey, KundaliPlanetPosition>;
  const rashiMap = {} as Record<SevenGrahaKey, number>;

  for (const key of SEVEN_GRAHAS) {
    const found = kundali.planets.find((p) => p.key === key);
    if (found) {
      planetMap[key] = found;
      rashiMap[key] = found.rashiIndex;
    }
  }

  const sunLon = planetMap.sun?.siderealLon ?? 0;
  const moonLon = planetMap.moon?.siderealLon ?? 0;
  const moonSunDiff = norm360(moonLon - sunLon);
  const pakshaAngle = moonSunDiff <= 180 ? moonSunDiff : 360 - moonSunDiff; // 0 (Amavasya) .. 180 (Purnima)
  const isWaxingMoon = moonSunDiff < 180;

  // Parse birth date/time + EXACT astronomical local Sunrise/Sunset for Vedic Vara, Hora, Tribhaga & Nathonnatha
  const [yStr, mStr, dStr] = (kundali.birthDateStr || '1995-08-15').split('-');
  const [hhStr, mmStr] = (kundali.birthTimeStr || '08:30').split(':');
  const bYear = Number(yStr) || 1995;
  const bMonth = Number(mStr) || 8;
  const bDay = Number(dStr) || 15;
  // 00 बजे और ठीक घंटे (:00) का जन्म भी सही गिना जाए
  const birthHour = Number(hhStr) || 0;
  const birthMin = Number(mmStr) || 0;
  const localMinutes = birthHour * 60 + birthMin;

  const sunTimes = calculateHighPrecisionSunTimes(
    bYear,
    bMonth,
    bDay,
    kundali.city.lat,
    kundali.city.lon,
    kundali.city.tzOffset
  );
  const sunriseMin = sunTimes.sunriseMin;
  const sunsetMin = sunTimes.sunsetMin;
  const solarNoonMin = sunTimes.solarNoonMin;
  const dayDurationMin = Math.max(240, sunsetMin - sunriseMin);
  const nightDurationMin = Math.max(240, 1440 - dayDurationMin);

  const birthJd = toJulianDayUTC(
    bYear,
    bMonth,
    bDay,
    birthHour + birthMin / 60 - kundali.city.tzOffset
  );
  const { trueObliquityDeg } = getIAU2000BNutation(birthJd);
  const epsRad = (trueObliquityDeg * Math.PI) / 180;

  // In Vedic Jyotish, the day (Vara) begins at local Sunrise (before sunrise -> previous civil weekday)
  const civilWeekday = new Date(Date.UTC(bYear, bMonth - 1, bDay)).getUTCDay(); // 0=Sun..6=Sat
  const vedicWeekday = localMinutes < sunriseMin ? (civilWeekday + 6) % 7 : civilWeekday;
  const WEEKDAY_LORDS: SevenGrahaKey[] = [
    'sun',
    'moon',
    'mars',
    'mercury',
    'jupiter',
    'venus',
    'saturn',
  ];
  const varaLord = WEEKDAY_LORDS[vedicWeekday] || 'sun';

  // Classical BPHS Abda (Solar Year Sankranti) & Masa (Solar Month Sankranti) Lords
  // Find exact JD when Sidereal Sun entered 0° Aries (year start) & current 30° Rashi (month start)
  const findPriorSankrantiJd = (targetSidLonDeg: number, approxDaysBack: number): number => {
    let jdProbe = birthJd - Math.max(0, approxDaysBack);
    for (let iter = 0; iter < 5; iter++) {
      const sTrop = getSunApparentTropical(jdProbe).lon;
      const ayan = getTrueLahiriAyanamsa(jdProbe);
      const sSid = norm360(sTrop - ayan);
      let diff = ((targetSidLonDeg - sSid + 540) % 360) - 180;
      if (Math.abs(diff) < 0.002) break;
      jdProbe += diff / 0.985647;
    }
    return jdProbe;
  };
  const sunSignDeg = Math.floor(sunLon / 30) * 30;
  const daysIntoSolarMonth = (sunLon - sunSignDeg) / 0.985647;
  const daysIntoSolarYear = sunLon / 0.985647;
  const abdaStartJd = findPriorSankrantiJd(0, daysIntoSolarYear);
  const masaStartJd = findPriorSankrantiJd(sunSignDeg, daysIntoSolarMonth);
  const jdWeekday = (jdVal: number): number => {
    // Convert JD to local civil weekday at city timezone
    const localMs = (jdVal - 2440587.5) * 86400000 + kundali.city.tzOffset * 3600000;
    return new Date(localMs).getUTCDay();
  };
  const abdaLord = WEEKDAY_LORDS[jdWeekday(abdaStartJd)] || 'sun';
  const masaLord = WEEKDAY_LORDS[jdWeekday(masaStartJd)] || 'moon';

  // Chaldean Hora sequence using exact uneven Vedic day/night Horas from astronomical Sunrise/Sunset
  const CHALDEAN_ORDER: SevenGrahaKey[] = [
    'sun',
    'venus',
    'mercury',
    'moon',
    'saturn',
    'jupiter',
    'mars',
  ];
  const isDayBirth = localMinutes >= sunriseMin && localMinutes < sunsetMin;
  let horaIndex = 0;
  if (isDayBirth) {
    horaIndex = Math.min(11, Math.floor(((localMinutes - sunriseMin) / dayDurationMin) * 12));
  } else {
    const minsAfterSunset =
      localMinutes >= sunsetMin
        ? localMinutes - sunsetMin
        : localMinutes + (1440 - sunsetMin);
    horaIndex = 12 + Math.min(11, Math.floor((minsAfterSunset / nightDurationMin) * 12));
  }
  const startChaldeanIdx = CHALDEAN_ORDER.indexOf(varaLord);
  const horaLord = CHALDEAN_ORDER[(startChaldeanIdx + horaIndex) % 7];

  // Natural benefic/malefic classification for Drik Bala & Paksha Bala (BPHS waxing bright Moon rule)
  const isNaturalBenefic = (k: SevenGrahaKey): boolean => {
    if (k === 'jupiter' || k === 'venus') return true;
    if (k === 'moon') {
      // Bright Moon (Shukla Ashtami to Krishna Saptami, or Paksha angle >= 84° / waxing >= 72°)
      return isWaxingMoon ? pakshaAngle >= 72 : pakshaAngle >= 108;
    }
    if (k === 'mercury') {
      // Mercury is benefic unless conjunct Mars/Saturn (or deeply eclipsed by Saturn/Mars)
      const mRashi = rashiMap.mercury;
      const withMalefic =
        rashiMap.mars === mRashi || rashiMap.saturn === mRashi;
      return !withMalefic;
    }
    return false;
  };

  // Precompute Ayana & Paksha so Sun/Moon Cheshta Bala can reference them accurately
  const detailsMap = {} as Record<SevenGrahaKey, PlanetShadbalaDetail>;
  const rawTotals: Partial<Record<SevenGrahaKey, number>> = {};

  for (const key of SEVEN_GRAHAS) {
    const p = planetMap[key];
    if (!p) continue;

    // --- 1. STHANA BALA ---
    // (a) Uchcha Bala (0..60)
    const debilLon = DEEP_DEBILITATION_DEG[key];
    let arcFromDebil = Math.abs(p.siderealLon - debilLon);
    if (arcFromDebil > 180) arcFromDebil = 360 - arcFromDebil;
    const uchchaBala = arcFromDebil / 3;

    // (b) Saptavargaja Bala (D1, D2, D3, D7, D9, D12, D30)
    const d1 = p.rashiIndex;
    const d2 = getHoraRashi(p.rashiIndex, p.degreeInRashi);
    const d3 = getDrekkanaRashi(p.rashiIndex, p.degreeInRashi);
    const d7 = getSaptamshaRashi(p.rashiIndex, p.degreeInRashi);
    const d9 = p.navamshaRashiIndex;
    const d12 = getDwadasamshaRashi(p.rashiIndex, p.degreeInRashi);
    const d30 = getTrimsamshaRashi(p.rashiIndex, p.degreeInRashi);

    const saptavargajaBala =
      getVargaVirupas(key, d1, rashiMap, Boolean(p.isMooltrikona)) +
      getVargaVirupas(key, d2, rashiMap, false) +
      getVargaVirupas(key, d3, rashiMap, false) +
      getVargaVirupas(key, d7, rashiMap, false) +
      getVargaVirupas(key, d9, rashiMap, false) +
      getVargaVirupas(key, d12, rashiMap, false) +
      getVargaVirupas(key, d30, rashiMap, false);

    // (c) Ojhayugmarashyamsha Bala (0, 15, or 30)
    const isFemalePlanet = key === 'moon' || key === 'venus';
    const rashiEven = p.rashiIndex % 2 === 1;
    const navEven = p.navamshaRashiIndex % 2 === 1;
    const ojhayugmaBala =
      (isFemalePlanet ? (rashiEven ? 15 : 0) : !rashiEven ? 15 : 0) +
      (isFemalePlanet ? (navEven ? 15 : 0) : !navEven ? 15 : 0);

    // (d) Kendradi Bala (60 / 30 / 15)
    const kendradiBala = [1, 4, 7, 10].includes(p.house)
      ? 60
      : [2, 5, 8, 11].includes(p.house)
        ? 30
        : 15;

    // (e) Drekkana Bala (0 or 15)
    const decan = Math.min(2, Math.floor(p.degreeInRashi / 10));
    let drekkanaBala = 0;
    if (['sun', 'mars', 'jupiter'].includes(key) && decan === 0) drekkanaBala = 15;
    else if (['mercury', 'saturn'].includes(key) && decan === 1) drekkanaBala = 15;
    else if (['moon', 'venus'].includes(key) && decan === 2) drekkanaBala = 15;

    const sthanaBala =
      uchchaBala + saptavargajaBala + ojhayugmaBala + kendradiBala + drekkanaBala;

    // --- 2. DIG BALA (0..60) ---
    // बलहीन बिंदु: सूर्य-मंगल का चतुर्थ, चन्द्र-शुक्र का दशम मध्य (असली मध्य-आकाश से, लग्न ± 90° से नहीं)
    const mc =
      typeof kundali.mcLon === 'number' && Number.isFinite(kundali.mcLon) ? kundali.mcLon : norm360(kundali.lagnaLon + 270);
    let powerlessCusp = kundali.lagnaLon; // saturn: 1st cusp
    if (key === 'jupiter' || key === 'mercury') powerlessCusp = norm360(kundali.lagnaLon + 180); // 7th cusp
    else if (key === 'sun' || key === 'mars') powerlessCusp = norm360(mc + 180); // 4th cusp
    else if (key === 'moon' || key === 'venus') powerlessCusp = mc; // 10th cusp
    let digArc = Math.abs(p.siderealLon - powerlessCusp);
    if (digArc > 180) digArc = 360 - digArc;
    const digBala = digArc / 3;

    // --- 3. KALA BALA ---
    // (a) Nathonnatha Bala (0..60) using true local solar noon / midnight
    const localSolarMidnight = (solarNoonMin + 720) % 1440;
    const rawDiffMidnight = Math.abs(localMinutes - localSolarMidnight);
    const distFromMidnightMin = Math.min(rawDiffMidnight, 1440 - rawDiffMidnight);
    const unnatha = (distFromMidnightMin / 720) * 60; // 60 at solar noon, 0 at solar midnight
    const nathonnathaBala =
      key === 'mercury'
        ? 60
        : ['sun', 'jupiter', 'venus'].includes(key)
          ? unnatha
          : 60 - unnatha;

    // (b) Paksha Bala (0..60; Moon doubled in BPHS -> 0..120)
    const rawPaksha = pakshaAngle / 3; // 0..60
    const beneficFlag = isNaturalBenefic(key);
    const pakshaBala =
      key === 'moon'
        ? rawPaksha * 2
        : beneficFlag
          ? rawPaksha
          : 60 - rawPaksha;

    // (c) Tribhaga Bala (60 for exact day/night third ruler; Jupiter always gets 60)
    const thirdIdx = isDayBirth
      ? Math.min(2, Math.floor(((localMinutes - sunriseMin) / dayDurationMin) * 3))
      : Math.min(
          2,
          Math.floor(
            (((localMinutes >= sunsetMin
              ? localMinutes - sunsetMin
              : localMinutes + (1440 - sunsetMin)) /
              nightDurationMin) *
              3)
          )
        );
    const dayTriLords: SevenGrahaKey[] = ['mercury', 'sun', 'saturn'];
    const nightTriLords: SevenGrahaKey[] = ['moon', 'venus', 'mars'];
    const activeTriLord = isDayBirth
      ? dayTriLords[thirdIdx]
      : nightTriLords[thirdIdx];
    const tribhagaBala = key === 'jupiter' || key === activeTriLord ? 60 : 0;

    // (d) Abda (15), Masa (30), Vara (45) & Hora (60) Bala
    const varaHoraBala =
      (key === abdaLord ? 15 : 0) +
      (key === masaLord ? 30 : 0) +
      (key === varaLord ? 45 : 0) +
      (key === horaLord ? 60 : 0);

    // (e) Ayana Bala (continuous true obliquity + true planetary ecliptic latitude beta)
    let tropLon = norm360(p.siderealLon + kundali.ayanamsa);
    let eclLatDeg = 0;
    if (key === 'sun') {
      const sCoords = getSunApparentTropical(birthJd);
      tropLon = sCoords.lon;
      eclLatDeg = sCoords.lat;
    } else if (key === 'moon') {
      const mCoords = getMoonApparentTropical(birthJd);
      tropLon = mCoords.lon;
      eclLatDeg = mCoords.lat;
    } else {
      const pCoords = getPlanetApparentTropicalCoords(key, birthJd);
      tropLon = pCoords.lon;
      eclLatDeg = pCoords.lat;
    }
    const lamRad = (tropLon * Math.PI) / 180;
    const betaRad = (eclLatDeg * Math.PI) / 180;
    const sinDecl =
      Math.sin(betaRad) * Math.cos(epsRad) +
      Math.cos(betaRad) * Math.sin(epsRad) * Math.sin(lamRad);
    const declDeg = (Math.asin(Math.max(-1, Math.min(1, sinDecl))) * 180) / Math.PI;
    // BPHS Ch. 27: Kranti normalized by max solar declination (~trueObliquityDeg / 24°)
    const declNorm = Math.max(-1, Math.min(1, declDeg / trueObliquityDeg));
    let ayanaRaw = 30;
    if (['sun', 'mars', 'jupiter', 'venus'].includes(key)) {
      ayanaRaw = 30 * (1 + declNorm); // Strong in Northern declination
    } else if (['moon', 'saturn'].includes(key)) {
      ayanaRaw = 30 * (1 - declNorm); // Strong in Southern declination
    } else {
      // Mercury benefits from magnitude of declination
      ayanaRaw = 30 * (1 + Math.abs(declNorm));
    }
    const ayanaBala = key === 'sun' ? ayanaRaw * 2 : ayanaRaw;

    const kalaBala =
      nathonnathaBala + pakshaBala + tribhagaBala + varaHoraBala + ayanaBala;

    // --- 4. CHESHTA BALA (BPHS: शीघ्रोच्च से मध्य व स्पष्ट ग्रह के औसत की दूरी / 3, 0..60) ---
    let cheshtaBala: number;
    if (key === 'sun') {
      cheshtaBala = Math.min(60, ayanaRaw);
    } else if (key === 'moon') {
      cheshtaBala = Math.min(60, rawPaksha);
    } else {
      const inner = key === 'mercury' || key === 'venus';
      const meanSun = meanTropicalLongitude('sun', birthJd);
      const meanOwn = meanTropicalLongitude(key, birthJd);
      const meanPlanet = inner ? meanSun : meanOwn;
      const seeghrochcha = inner ? meanOwn : meanSun;
      const middle = meanPlanet + signedAngleDiff(tropLon, meanPlanet) / 2;
      cheshtaBala = Math.abs(signedAngleDiff(seeghrochcha, middle)) / 3;
    }

    // --- 5. NAISARGIKA BALA ---
    const naisargikaBala = NAISARGIKA_BALA_VIRUPAS[key];

    // --- 6. DRIK BALA (1/4 of net benefic - malefic Parashari Drishti received) ---
    let netDrishti = 0;
    for (const otherKey of SEVEN_GRAHAS) {
      if (otherKey === key) continue;
      const otherP = planetMap[otherKey];
      if (!otherP) continue;
      const drishti = calculateParashariDrishti(
        otherKey,
        otherP.siderealLon,
        p.siderealLon
      );
      if (isNaturalBenefic(otherKey)) {
        netDrishti += drishti;
      } else {
        netDrishti -= drishti;
      }
    }
    const drikBala = netDrishti / 4;

    // BPHS Ishta & Kashta Phala = geometric mean of Uchcha & Cheshta rays
    const ishtaPhala = Math.sqrt(
      Math.max(0, uchchaBala) * Math.max(0, cheshtaBala)
    );
    const kashtaPhala = Math.sqrt(
      Math.max(0, 60 - uchchaBala) * Math.max(0, 60 - cheshtaBala)
    );

    detailsMap[key] = {
      key,
      nameHi: PLANET_NAMES_HI_MAP[key],
      nameEn: PLANET_NAMES_EN_MAP[key],
      symbol: PLANET_SYMBOLS[key],
      sthanaBala: round1(sthanaBala),
      digBala: round1(digBala),
      kalaBala: round1(kalaBala),
      cheshtaBala: round1(cheshtaBala),
      naisargikaBala: round1(naisargikaBala),
      drikBala: round1(drikBala),
      yuddhaBala: 0,
      totalVirupas: 0,
      totalRupas: 0,
      requiredRupas: REQUIRED_SHADBALA_RUPAS[key],
      strengthRatio: 0,
      isShadbalaStrong: false,
      ishtaPhala: round1(ishtaPhala),
      kashtaPhala: round1(kashtaPhala),
      netIshtaBalance: round1(ishtaPhala - kashtaPhala),
      rank: 1,
      statusLabelHi: '',
      statusLabelEn: '',
    };
    rawTotals[key] = sthanaBala + digBala + kalaBala + cheshtaBala + naisargikaBala + drikBala;
  }

  // ग्रह युद्ध: दोनों के षड्बल का अंतर विजेता में जुड़ता और हारे हुए से घटता है (बृ.पा.हो.शा. 27.20)
  for (let i = 0; i < YUDDHA_GRAHAS.length; i++) {
    for (let j = i + 1; j < YUDDHA_GRAHAS.length; j++) {
      const a = YUDDHA_GRAHAS[i];
      const b = YUDDHA_GRAHAS[j];
      if (!planetMap[a] || !planetMap[b]) continue;
      if (Math.abs(signedAngleDiff(planetMap[a].siderealLon, planetMap[b].siderealLon)) > 1) continue;
      const gap = Math.abs((rawTotals[a] ?? 0) - (rawTotals[b] ?? 0));
      const aWins = yuddhaFirstWins(a, b, birthJd);
      detailsMap[a].yuddhaBala += aWins ? gap : -gap;
      detailsMap[b].yuddhaBala += aWins ? -gap : gap;
    }
  }

  for (const key of SEVEN_GRAHAS) {
    const d = detailsMap[key];
    if (!d) continue;
    const totalVirupas = Math.max(0, (rawTotals[key] ?? 0) + d.yuddhaBala);
    const strengthRatio = totalVirupas / 60 / d.requiredRupas;
    const statusLabelHi =
      strengthRatio >= 1.3
        ? 'अति बली (प्रचंड षड्बल)'
        : strengthRatio >= 1.0
          ? 'सबल (पूर्ण षड्बल)'
          : strengthRatio >= 0.85
            ? 'मध्यम बल'
            : 'न्यून बल (उपाय अपेक्षित)';

    const statusLabelEn =
      strengthRatio >= 1.3
        ? 'Exceptionally Strong'
        : strengthRatio >= 1.0
          ? 'Above BPHS Threshold'
          : strengthRatio >= 0.85
            ? 'Moderate Strength'
            : 'Below Threshold';

    d.yuddhaBala = round1(d.yuddhaBala);
    d.totalVirupas = round1(totalVirupas);
    d.totalRupas = round2(totalVirupas / 60);
    d.strengthRatio = round2(strengthRatio);
    d.isShadbalaStrong = strengthRatio >= 1;
    d.statusLabelHi = statusLabelHi;
    d.statusLabelEn = statusLabelEn;
  }

  const rankedList = Object.values(detailsMap).sort(
    (a, b) => b.strengthRatio - a.strengthRatio || b.totalRupas - a.totalRupas
  );
  rankedList.forEach((item, idx) => {
    item.rank = idx + 1;
  });

  const averageRatio = round2(
    rankedList.reduce((acc, x) => acc + x.strengthRatio, 0) /
      Math.max(1, rankedList.length)
  );

  return {
    planets: detailsMap,
    rankedList,
    strongestPlanet: rankedList[0],
    weakestPlanet: rankedList[rankedList.length - 1],
    averageRatio,
  };
}

// ============================================================================
// 3. LAGNA-SPECIFIC FUNCTIONAL NATURE & BADHAKESH (BPHS CH. 34)
// ============================================================================

export type FunctionalRole =
  | 'yogakaraka'
  | 'trikona-benefic'
  | 'kendra-lord'
  | 'maraka'
  | 'dusthana-malefic'
  | 'neutral';

export interface FunctionalPlanetProfile {
  planetKey: PlanetKey;
  nameHi: string;
  nameEn: string;
  ownedHouses: number[];
  role: FunctionalRole;
  roleLabelHi: string;
  roleLabelEn: string;
  isYogakaraka: boolean;
  isBadhakesh: boolean;
  isMaraka: boolean;
  isFunctionalBenefic: boolean;
  hasKendradhipatiDosha: boolean;
}

export interface LagnaFunctionalAnalysis {
  lagnaRashiIndex: number;
  lagnaModality: 'movable' | 'fixed' | 'dual';
  badhakaHouse: number;
  badhakeshKey: SevenGrahaKey;
  badhakeshNameHi: string;
  badhakeshNameEn: string;
  yogakarakaKeys: SevenGrahaKey[];
  profiles: Record<PlanetKey, FunctionalPlanetProfile>;
}

export function analyzeLagnaFunctionalNature(
  kundali: KundaliData
): LagnaFunctionalAnalysis {
  const lagnaIdx = kundali.lagnaRashiIndex;

  // Determine Lagna Modality & Badhaka House (BPHS / Phaladeepika)
  // Movable (0,3,6,9) -> 11th; Fixed (1,4,7,10) -> 9th; Dual (2,5,8,11) -> 7th
  const mod = lagnaIdx % 3;
  const lagnaModality: 'movable' | 'fixed' | 'dual' =
    mod === 0 ? 'movable' : mod === 1 ? 'fixed' : 'dual';
  const badhakaHouse = mod === 0 ? 11 : mod === 1 ? 9 : 7;
  const badhakaRashi = (lagnaIdx + badhakaHouse - 1) % 12;
  const badhakeshKey = RASHI_LORD_KEY[badhakaRashi];

  // Collect owned houses (1..12) for each of the 7 Grahas
  const ownedMap: Record<SevenGrahaKey, number[]> = {
    sun: [],
    moon: [],
    mars: [],
    mercury: [],
    jupiter: [],
    venus: [],
    saturn: [],
  };

  for (let h = 1; h <= 12; h++) {
    const rashi = (lagnaIdx + h - 1) % 12;
    const lord = RASHI_LORD_KEY[rashi];
    ownedMap[lord].push(h);
  }

  const profiles = {} as Record<PlanetKey, FunctionalPlanetProfile>;
  const yogakarakaKeys: SevenGrahaKey[] = [];

  for (const key of SEVEN_GRAHAS) {
    const houses = ownedMap[key];
    const ownsKendra = houses.some((h) => [4, 7, 10].includes(h));
    const ownsTrikona = houses.some((h) => [5, 9].includes(h));
    const ownsLagna = houses.includes(1);
    const ownsDusthana = houses.some((h) => [6, 8, 12].includes(h));
    const ownsMaraka = houses.some((h) => [2, 7].includes(h));
    const ownsTrishadaya = houses.some((h) => [3, 6, 11].includes(h));

    const isYogakaraka = ownsKendra && ownsTrikona;
    if (isYogakaraka) yogakarakaKeys.push(key);

    const isBadhakesh = key === badhakeshKey;
    const isNaturalBeneficPlanet =
      key === 'jupiter' || key === 'venus' || key === 'mercury' || key === 'moon';
    const hasKendradhipatiDosha =
      isNaturalBeneficPlanet && ownsKendra && !ownsTrikona && !ownsLagna;

    let role: FunctionalRole = 'neutral';
    let roleLabelHi = 'सम / मिश्र फलदायी';
    let roleLabelEn = 'Neutral / Mixed';
    let isFunctionalBenefic = false;

    if (isYogakaraka) {
      role = 'yogakaraka';
      roleLabelHi = 'परम योगकारक (केंद्र + त्रिकोण स्वामी)';
      roleLabelEn = 'Supreme Yogakaraka (Kendra + Trikona)';
      isFunctionalBenefic = true;
    } else if (ownsLagna || ownsTrikona) {
      role = 'trikona-benefic';
      roleLabelHi = ownsLagna
        ? 'लग्नेश (सदैव शुभ)'
        : 'त्रिकोणेश (कार्यात्मक शुभ)';
      roleLabelEn = ownsLagna
        ? 'Lagnesh (Always Benefic)'
        : 'Trikona Lord (Functional Benefic)';
      isFunctionalBenefic = true;
    } else if (ownsDusthana && !ownsKendra) {
      role = 'dusthana-malefic';
      roleLabelHi = 'दुस्थान स्वामी (कार्यात्मक अशुभ)';
      roleLabelEn = 'Dusthana Lord (Functional Malefic)';
      isFunctionalBenefic = false;
    } else if (ownsKendra) {
      role = 'kendra-lord';
      roleLabelHi = hasKendradhipatiDosha
        ? 'केंद्राधिपति (शुभ किंतु केंद्रदोष युक्त)'
        : 'केंद्रेश (बली कारक)';
      roleLabelEn = hasKendradhipatiDosha
        ? 'Kendra Lord (Kendradhipati Nuance)'
        : 'Kendra Lord (Supportive)';
      isFunctionalBenefic = !hasKendradhipatiDosha;
    } else if (ownsMaraka) {
      role = 'maraka';
      roleLabelHi = 'मारक / धन-साझेदारी भाव स्वामी';
      roleLabelEn = 'Maraka / 2nd-7th Lord';
      isFunctionalBenefic = false;
    } else if (ownsTrishadaya) {
      role = 'dusthana-malefic';
      roleLabelHi = 'त्रिषडाय (३/६/११) स्वामी';
      roleLabelEn = 'Trishadaya (3/6/11) Lord';
      isFunctionalBenefic = false;
    }

    profiles[key] = {
      planetKey: key,
      nameHi: PLANET_NAMES_HI_MAP[key],
      nameEn: PLANET_NAMES_EN_MAP[key],
      ownedHouses: houses,
      role,
      roleLabelHi,
      roleLabelEn,
      isYogakaraka,
      isBadhakesh,
      isMaraka: ownsMaraka,
      isFunctionalBenefic,
      hasKendradhipatiDosha,
    };
  }

  // Rahu & Ketu take dispositor's functional nature
  for (const nodeKey of ['rahu', 'ketu'] as const) {
    const nodePos = kundali.planets.find((p) => p.key === nodeKey);
    const dispositor = nodePos ? RASHI_LORD_KEY[nodePos.rashiIndex] : 'saturn';
    const dispProfile = profiles[dispositor];
    profiles[nodeKey] = {
      planetKey: nodeKey,
      nameHi: PLANET_NAMES_HI_MAP[nodeKey],
      nameEn: PLANET_NAMES_EN_MAP[nodeKey],
      ownedHouses: [],
      role: dispProfile.isFunctionalBenefic ? 'trikona-benefic' : 'neutral',
      roleLabelHi: `छाया ग्रह (${dispProfile.nameHi} के अधीन फलदायी)`,
      roleLabelEn: `Shadow Node (Channeling ${dispProfile.nameEn})`,
      isYogakaraka: false,
      isBadhakesh: false,
      isMaraka: false,
      isFunctionalBenefic: dispProfile.isFunctionalBenefic,
      hasKendradhipatiDosha: false,
    };
  }

  return {
    lagnaRashiIndex: lagnaIdx,
    lagnaModality,
    badhakaHouse,
    badhakeshKey,
    badhakeshNameHi: PLANET_NAMES_HI_MAP[badhakeshKey],
    badhakeshNameEn: PLANET_NAMES_EN_MAP[badhakeshKey],
    yogakarakaKeys,
    profiles,
  };
}

// ============================================================================
// 4. GOCHAR VEDHA, VIPREET VEDHA, BAV/SAV & KAKSHYA ENGINE
// ============================================================================

// Classical Phaladeepika Ch. 26 Gochar Vedha pairs: favorableHouse -> vedhaHouse
const GOCHAR_VEDHA_TABLE: Record<SevenGrahaKey, Record<number, number>> = {
  sun: { 3: 9, 6: 12, 10: 4, 11: 5 },
  moon: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  mars: { 3: 12, 6: 9, 11: 5 },
  mercury: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  jupiter: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  venus: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 3, 12: 6 },
  saturn: { 3: 12, 6: 9, 11: 5 },
};

// Fixed BPHS Kakshya Order (each sign 30° divided into 8 spans of 3°45' = 3.75°)
export const KAKSHYA_LORDS: ContributorKey[] = [
  'saturn', // 0°00' - 3°45'
  'jupiter', // 3°45' - 7°30'
  'mars', // 7°30' - 11°15'
  'sun', // 11°15' - 15°00'
  'venus', // 15°00' - 18°45'
  'mercury', // 18°45' - 22°30'
  'moon', // 22°30' - 26°15'
  'lagna', // 26°15' - 30°00'
];

// BPHS Bhinnashtakavarga contributor offsets (1-indexed from contributor's natal sign)
const KAKSHYA_BAV_OFFSETS: Record<
  AshtakavargaPlanetKey,
  Record<ContributorKey, number[]>
> = {
  sun: {
    sun: [1, 2, 4, 7, 8, 9, 10, 11],
    moon: [3, 6, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [3, 5, 6, 9, 10, 11, 12],
    jupiter: [5, 6, 9, 11],
    venus: [6, 7, 12],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [3, 4, 6, 10, 11, 12],
  },
  moon: {
    sun: [3, 6, 7, 8, 10, 11],
    moon: [1, 3, 6, 7, 10, 11],
    mars: [2, 3, 5, 6, 9, 10, 11],
    mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    jupiter: [1, 4, 7, 8, 10, 11, 12],
    venus: [3, 4, 5, 7, 9, 10, 11],
    saturn: [3, 5, 6, 11],
    lagna: [3, 6, 10, 11],
  },
  mars: {
    sun: [3, 5, 6, 10, 11],
    moon: [3, 6, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [3, 5, 6, 11],
    jupiter: [6, 10, 11, 12],
    venus: [6, 8, 11, 12],
    saturn: [1, 4, 7, 8, 9, 10, 11],
    lagna: [1, 3, 6, 10, 11],
  },
  mercury: {
    sun: [5, 6, 9, 11, 12],
    moon: [2, 4, 6, 8, 10, 11],
    mars: [1, 2, 4, 7, 8, 9, 10, 11],
    mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    jupiter: [6, 8, 11, 12],
    venus: [1, 2, 3, 4, 5, 8, 9, 11],
    saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  jupiter: {
    sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    moon: [2, 5, 7, 9, 11],
    mars: [1, 2, 4, 7, 8, 10, 11],
    mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    venus: [2, 5, 6, 9, 10, 11],
    saturn: [3, 5, 6, 12],
    lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  venus: {
    sun: [8, 11, 12],
    moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    mars: [3, 5, 6, 9, 11, 12],
    mercury: [3, 5, 6, 9, 11],
    jupiter: [5, 8, 9, 10, 11],
    venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    saturn: [3, 4, 5, 8, 9, 10, 11],
    lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  saturn: {
    sun: [1, 2, 4, 7, 8, 10, 11],
    moon: [3, 6, 11],
    mars: [3, 5, 6, 10, 11, 12],
    mercury: [6, 8, 9, 10, 11, 12],
    jupiter: [5, 6, 11, 12],
    venus: [6, 11, 12],
    saturn: [3, 5, 6, 11],
    lagna: [1, 3, 4, 6, 10, 11],
  },
};

function isVedhaExemptPair(p1: SevenGrahaKey, p2: PlanetKey): boolean {
  // Classical Phaladeepika Father-Son non-Vedha exceptions:
  // Sun <-> Saturn, Moon <-> Mercury do NOT cause Vedha to one another
  if ((p1 === 'sun' && p2 === 'saturn') || (p1 === 'saturn' && p2 === 'sun')) {
    return true;
  }
  if ((p1 === 'moon' && p2 === 'mercury') || (p1 === 'mercury' && p2 === 'moon')) {
    return true;
  }
  return false;
}

export interface GocharAdvancedPlanetResult {
  planetKey: SevenGrahaKey;
  nameHi: string;
  nameEn: string;
  transitRashiIndex: number;
  transitRashiHi: string;
  transitDegreeInRashi: number;
  houseFromMoon: number;
  houseFromLagna: number;
  isRawGocharFavorable: boolean;
  vedhaStatus: 'none' | 'obstructed' | 'vipreet-relief';
  vedhaHouse: number | null;
  vedhaByPlanetsHi: string[];
  vedhaByPlanetsEn: string[];
  isEffectiveGocharFavorable: boolean;
  bavBindus: number; // 0..8
  savBindus: number; // typically 18..40
  kakshyaNumber: number; // 1..8
  kakshyaLordKey: ContributorKey;
  kakshyaLordHi: string;
  kakshyaLordEn: string;
  hasKakshyaBindu: boolean;
  isTransitRetrograde: boolean;
  isTransitCombust: boolean;
  netTransitQuality: 'excellent' | 'favorable' | 'mixed' | 'obstructed' | 'challenging';
  summaryHi: string;
  summaryEn: string;
}

export function evaluateGocharVedhaAndAshtakavarga(
  nativeChart: KundaliData,
  transitChart: KundaliData,
  existingAshtakavarga?: AshtakavargaReport
): Record<SevenGrahaKey, GocharAdvancedPlanetResult> {
  const ashtakavarga = existingAshtakavarga ?? calculateAshtakavarga(nativeChart);
  const nativeMoon = nativeChart.planets.find((p) => p.key === 'moon');
  const nativeMoonRashi = nativeMoon?.rashiIndex ?? 0;

  // Map native contributor rashis for exact Kakshya Bindu verification
  const nativeContribRashi: Record<ContributorKey, number> = {
    sun: 0,
    moon: 0,
    mars: 0,
    mercury: 0,
    jupiter: 0,
    venus: 0,
    saturn: 0,
    lagna: nativeChart.lagnaRashiIndex,
  };
  for (const np of nativeChart.planets) {
    if (np.key !== 'rahu' && np.key !== 'ketu') {
      nativeContribRashi[np.key as AshtakavargaPlanetKey] = np.rashiIndex;
    }
  }

  // Map every transiting planet (including Rahu/Ketu) to its house from native Moon (1..12)
  const transitPlanetsByMoonHouse: Record<number, KundaliPlanetPosition[]> = {};
  for (let h = 1; h <= 12; h++) transitPlanetsByMoonHouse[h] = [];
  for (const tp of transitChart.planets) {
    const hFromMoon = ((tp.rashiIndex - nativeMoonRashi + 12) % 12) + 1;
    transitPlanetsByMoonHouse[hFromMoon].push(tp);
  }

  const results = {} as Record<SevenGrahaKey, GocharAdvancedPlanetResult>;

  for (const key of SEVEN_GRAHAS) {
    const tp = transitChart.planets.find((p) => p.key === key);
    if (!tp) continue;

    const houseFromMoon = ((tp.rashiIndex - nativeMoonRashi + 12) % 12) + 1;
    const houseFromLagna =
      ((tp.rashiIndex - nativeChart.lagnaRashiIndex + 12) % 12) + 1;

    const vedhaMap = GOCHAR_VEDHA_TABLE[key];
    const isRawGocharFavorable = Object.prototype.hasOwnProperty.call(
      vedhaMap,
      houseFromMoon
    );

    let vedhaStatus: 'none' | 'obstructed' | 'vipreet-relief' = 'none';
    let vedhaHouse: number | null = null;
    const vedhaByPlanetsHi: string[] = [];
    const vedhaByPlanetsEn: string[] = [];

    if (isRawGocharFavorable) {
      // Check standard Vedha obstruction
      const vHouse = vedhaMap[houseFromMoon];
      vedhaHouse = vHouse;
      const blockers = (transitPlanetsByMoonHouse[vHouse] || []).filter(
        (other) => other.key !== key && !isVedhaExemptPair(key, other.key)
      );
      if (blockers.length > 0) {
        vedhaStatus = 'obstructed';
        blockers.forEach((b) => {
          vedhaByPlanetsHi.push(PLANET_NAMES_HI_MAP[b.key]);
          vedhaByPlanetsEn.push(PLANET_NAMES_EN_MAP[b.key]);
        });
      }
    } else {
      // Check Vipreet Vedha (Reverse Obstruction): if current unfavorable house is a Vedha sthana
      // for a favorable house that is occupied by another planet, unfavorable results are checked!
      const pairedFavEntry = Object.entries(vedhaMap).find(
        ([, vH]) => vH === houseFromMoon
      );
      if (pairedFavEntry) {
        const favHouse = Number(pairedFavEntry[0]);
        vedhaHouse = favHouse;
        const relievers = (transitPlanetsByMoonHouse[favHouse] || []).filter(
          (other) => other.key !== key && !isVedhaExemptPair(key, other.key)
        );
        if (relievers.length > 0) {
          vedhaStatus = 'vipreet-relief';
          relievers.forEach((r) => {
            vedhaByPlanetsHi.push(PLANET_NAMES_HI_MAP[r.key]);
            vedhaByPlanetsEn.push(PLANET_NAMES_EN_MAP[r.key]);
          });
        }
      }
    }

    const isEffectiveGocharFavorable =
      isRawGocharFavorable && vedhaStatus !== 'obstructed';

    // Ashtakavarga BAV & SAV in the exact transit Rashi (indexed by Lagna house 0..11)
    const lagnaHouseIdx0 = houseFromLagna - 1;
    const bavRow = ashtakavarga.planetRows.find((r) => r.key === key);
    const bavBindus = bavRow?.bindusByHouse[lagnaHouseIdx0] ?? 4;
    const savBindus = ashtakavarga.houses[lagnaHouseIdx0]?.savBindus ?? 28;

    // Kakshya (3°45' sub-division) & exact Bindu contribution check
    const kakshyaIdx = Math.min(7, Math.floor(tp.degreeInRashi / 3.75));
    const kakshyaLordKey = KAKSHYA_LORDS[kakshyaIdx];
    const contribBaseRashi = nativeContribRashi[kakshyaLordKey];
    const offsetFromContrib =
      ((tp.rashiIndex - contribBaseRashi + 12) % 12) + 1;
    const hasKakshyaBindu =
      KAKSHYA_BAV_OFFSETS[key][kakshyaLordKey].includes(offsetFromContrib);

    let netTransitQuality: GocharAdvancedPlanetResult['netTransitQuality'] =
      'mixed';
    if (isEffectiveGocharFavorable && bavBindus >= 5 && hasKakshyaBindu) {
      netTransitQuality = 'excellent';
    } else if (
      (isEffectiveGocharFavorable && bavBindus >= 4) ||
      (bavBindus >= 5 && hasKakshyaBindu && vedhaStatus !== 'obstructed')
    ) {
      netTransitQuality = 'favorable';
    } else if (vedhaStatus === 'obstructed') {
      netTransitQuality = 'obstructed';
    } else if (!isRawGocharFavorable && bavBindus <= 3 && vedhaStatus !== 'vipreet-relief') {
      netTransitQuality = 'challenging';
    } else {
      netTransitQuality = 'mixed';
    }

    const summaryHi =
      vedhaStatus === 'obstructed'
        ? `वेध बाधित (${vedhaByPlanetsHi.join(', ')} द्वारा ${vedhaHouse}वें भाव से वेध) · BAV ${bavBindus}/8 · ${PLANET_NAMES_HI_MAP[kakshyaLordKey]} कक्ष्या (${hasKakshyaBindu ? 'बिंदु सहित' : 'बिंदु रहित'})`
        : vedhaStatus === 'vipreet-relief'
          ? `विपरीत वेध रक्षा (${vedhaByPlanetsHi.join(', ')} द्वारा अशुभता नियंत्रित) · BAV ${bavBindus}/8 · ${PLANET_NAMES_HI_MAP[kakshyaLordKey]} कक्ष्या (${hasKakshyaBindu ? 'बिंदु सहित' : 'बिंदु रहित'})`
          : `वेध-मुक्त · BAV ${bavBindus}/8 (SAV ${savBindus}) · ${PLANET_NAMES_HI_MAP[kakshyaLordKey]} कक्ष्या (${hasKakshyaBindu ? 'शुभ बिंदु सक्रिय' : 'शून्य बिंदु'})`;

    const summaryEn =
      vedhaStatus === 'obstructed'
        ? `Vedha blocked by ${vedhaByPlanetsEn.join(', ')} (H${vedhaHouse}) · BAV ${bavBindus}/8 · ${PLANET_NAMES_EN_MAP[kakshyaLordKey]} Kakshya (${hasKakshyaBindu ? 'Bindu active' : 'No Bindu'})`
        : vedhaStatus === 'vipreet-relief'
          ? `Vipreet Vedha relief via ${vedhaByPlanetsEn.join(', ')} · BAV ${bavBindus}/8 · ${PLANET_NAMES_EN_MAP[kakshyaLordKey]} Kakshya (${hasKakshyaBindu ? 'Bindu active' : 'No Bindu'})`
          : `Vedha-free · BAV ${bavBindus}/8 (SAV ${savBindus}) · ${PLANET_NAMES_EN_MAP[kakshyaLordKey]} Kakshya (${hasKakshyaBindu ? 'Bindu active' : 'No Bindu'})`;

    results[key] = {
      planetKey: key,
      nameHi: PLANET_NAMES_HI_MAP[key],
      nameEn: PLANET_NAMES_EN_MAP[key],
      transitRashiIndex: tp.rashiIndex,
      transitRashiHi: RASHI_NAMES_HI[tp.rashiIndex] || '',
      transitDegreeInRashi: round1(tp.degreeInRashi),
      houseFromMoon,
      houseFromLagna,
      isRawGocharFavorable,
      vedhaStatus,
      vedhaHouse,
      vedhaByPlanetsHi,
      vedhaByPlanetsEn,
      isEffectiveGocharFavorable,
      bavBindus,
      savBindus,
      kakshyaNumber: kakshyaIdx + 1,
      kakshyaLordKey,
      kakshyaLordHi: PLANET_NAMES_HI_MAP[kakshyaLordKey],
      kakshyaLordEn: PLANET_NAMES_EN_MAP[kakshyaLordKey],
      hasKakshyaBindu,
      isTransitRetrograde: tp.isRetrograde,
      isTransitCombust: tp.isCombust,
      netTransitQuality,
      summaryHi,
      summaryEn,
    };
  }

  return results;
}

// ============================================================================
// 5. SPECIAL MUHURAT YOGAS & DOSHAS (MUHURTA CHINTAMANI)
// ============================================================================

export interface SpecialMuhuratItem {
  id: string;
  nameHi: string;
  nameEn: string;
  kind: 'auspicious-yoga' | 'caution-dosha';
  scoreDelta: number;
  descHi: string;
  descEn: string;
}

export interface SpecialMuhuratYogaReport {
  items: SpecialMuhuratItem[];
  auspiciousYogas: SpecialMuhuratItem[];
  cautionDoshas: SpecialMuhuratItem[];
  netScoreDelta: number;
  isSarvarthaSiddhi: boolean;
  isAmritSiddhi: boolean;
  isPushyaSpecial: boolean;
  isBhadraActive: boolean;
  isPanchakActive: boolean;
  isMoonGandanta: boolean;
}

// Classical Amrit Siddhi Yoga pairs: weekday (0..6) -> 0-indexed Nakshatra
const AMRIT_SIDDHI_PAIR: Record<number, number> = {
  0: 12, // Sun + Hasta
  1: 4, // Mon + Mrigashira
  2: 0, // Tue + Ashwini
  3: 16, // Wed + Anuradha
  4: 7, // Thu + Pushya
  5: 26, // Fri + Revati
  6: 3, // Sat + Rohini
};

export function evaluateSpecialMuhuratYogas(
  panchang: PanchangData,
  transitChart?: KundaliData,
  activityId?: string
): SpecialMuhuratYogaReport {
  const items: SpecialMuhuratItem[] = [];
  const weekday = panchang.weekdayIndex; // 0=Sun..6=Sat
  const moonLon = norm360(panchang.moonLongitude);
  const nakIdx = Math.floor(moonLon / (360 / 27)) % 27;

  // 1. Sarvartha Siddhi Yoga
  const isSarvarthaSiddhi = (SARVARTHA_SIDDHI[weekday] || []).includes(
    nakIdx
  );
  if (isSarvarthaSiddhi) {
    items.push({
      id: 'sarvartha-siddhi',
      nameHi: 'सर्वार्थ सिद्धि योग',
      nameEn: 'Sarvartha Siddhi Yoga',
      kind: 'auspicious-yoga',
      scoreDelta: 10,
      descHi:
        'वार व नक्षत्र के शास्त्रीय संगम से सर्वार्थ सिद्धि योग निर्मित है — यह अनेक छोटे पंचांग दोषों को शांत कर कार्य-सिद्धि प्रदान करता है।',
      descEn:
        'Classical weekday-Nakshatra confluence neutralizing minor flaws and supporting venture completion.',
    });
  }

  // 2. Amrit Siddhi Yoga
  const isAmritSiddhi = AMRIT_SIDDHI_PAIR[weekday] === nakIdx;
  if (isAmritSiddhi) {
    items.push({
      id: 'amrit-siddhi',
      nameHi: 'अमृत सिद्धि योग',
      nameEn: 'Amrit Siddhi Yoga',
      kind: 'auspicious-yoga',
      scoreDelta: 12,
      descHi:
        'अत्यंत दुर्लभ अमृत सिद्धि योग प्रभावी है — दीर्घकालिक संपत्ति, निवेश, व्यापार और मंगल कार्यों के लिए सर्वोत्तम माना गया है।',
      descEn:
        'Rare Amrit Siddhi Yoga active — prized in Muhurta Shastra for durable investments and auspicious launches.',
    });
  }

  // 3. Guru Pushya / Ravi Pushya Yoga (Nakshatra index 7 = Pushya)
  const isPushyaSpecial = nakIdx === 7 && (weekday === 4 || weekday === 0);
  if (isPushyaSpecial) {
    const isGuruPushya = weekday === 4;
    items.push({
      id: isGuruPushya ? 'guru-pushya' : 'ravi-pushya',
      nameHi: isGuruPushya ? 'गुरु पुष्य महायोग' : 'रवि पुष्य महायोग',
      nameEn: isGuruPushya ? 'Guru Pushya Mahayoga' : 'Ravi Pushya Mahayoga',
      kind: 'auspicious-yoga',
      scoreDelta: 12,
      descHi: isGuruPushya
        ? 'गुरुवार + पुष्य नक्षत्र का स्वर्णिम महायोग — स्वर्ण, भूमि, वाहन, शिक्षा व व्यापारिक आरंभ हेतु परम श्रेष्ठ।'
        : 'रविवार + पुष्य नक्षत्र का दिव्य महायोग — नेतृत्व, संपत्ति, वाहन व प्रशासनिक कार्यों में अद्भुत सिद्धि।',
      descEn: isGuruPushya
        ? 'Golden Thursday + Pushya confluence — supreme for gold, real estate, vehicles, and commerce.'
        : 'Radiant Sunday + Pushya confluence — premier for authority, property, and decisive launches.',
    });
  }

  // 4. Bhadra (Vishti Karana) check
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');
  const isBhadraActive = Boolean(
    karanaLimb &&
      (karanaLimb.nameHi.includes('विष्टि') ||
        karanaLimb.nameHi.includes('भद्रा'))
  );
  if (isBhadraActive) {
    items.push({
      id: 'bhadra-vishti',
      nameHi: 'भद्रा (विष्टि करण) सावधानी',
      nameEn: 'Bhadra (Vishti Karana) Caution',
      kind: 'caution-dosha',
      scoreDelta: -10,
      descHi:
        'पंचांग में विष्टि करण (भद्रा) सक्रिय है — गृह प्रवेश, नए अनुबंध हस्ताक्षर व बड़े मांगलिक प्रारंभ से पहले भद्रा समाप्ति की प्रतीक्षा करें।',
      descEn:
        'Vishti Karana (Bhadra) is active — Muhurta Shastra advises waiting until Bhadra clears for major starts.',
    });
  }

  // 5. Panchak check (Sidereal Moon from 293.333° Dhanishta 3rd pada through 360° Revati -> 300°..360° Aquarius/Pisces)
  const isPanchakActive = moonLon >= 293.3333 && moonLon <= 360;
  if (isPanchakActive) {
    const isPropertyOrHome =
      activityId === 'purchase_land' || activityId === 'purchase_flat';
    items.push({
      id: 'panchak-dosha',
      nameHi: 'पंचक काल (धनिष्ठा से रेवती)',
      nameEn: 'Panchak Period (Dhanishta–Revati)',
      kind: 'caution-dosha',
      scoreDelta: isPropertyOrHome ? -8 : -4,
      descHi: isPropertyOrHome
        ? 'चंद्रमा पंचक नक्षत्र क्षेत्र (कुम्भ/मीन) में है — छत डलवाना, गृह निर्माण आरंभ व दक्षिण दिशा यात्रा में अतिरिक्त सावधानी अपेक्षित है।'
        : 'पंचक सक्रिय है — लकड़ी/ईंधन संग्रह व दक्षिण यात्रा में संयम रखें; सामान्य व्यापार/निवेश शुभ चौघड़िया में संभव हैं।',
      descEn: isPropertyOrHome
        ? 'Moon transits Panchak (Aquarius–Pisces) — avoid roof-casting or hurried Griha Pravesh without Vastu parihar.'
        : 'Panchak active — routine commerce is workable in Shubh Choghadiya, while south travel warrants caution.',
    });
  }

  // 6. Gandanta Moon check (water–fire junctions: 356.67°–3.33°, 116.67°–123.33°, 236.67°–243.33°)
  const transitMoon = transitChart?.planets.find((p) => p.key === 'moon');
  const isMoonGandanta = Boolean(
    transitMoon?.isGandanta ||
      ((moonLon % 120) >= 116.6667 || (moonLon % 120) <= 3.3333)
  );
  if (isMoonGandanta) {
    items.push({
      id: 'moon-gandanta',
      nameHi: 'चन्द्र गंडांत संधि (जल-अग्नि सीमा)',
      nameEn: 'Lunar Gandanta Junction',
      kind: 'caution-dosha',
      scoreDelta: -9,
      descHi:
        'गोचर चंद्रमा जल व अग्नि राशि के संवेदनशील गंडांत बिंदु (३°२०′) पर है — भावनात्मक या उच्च-जोखिम वाले वित्तीय निर्णयों को कुछ घंटे टालना उत्तम है।',
      descEn:
        'Transit Moon crosses a sensitive water–fire Gandanta knot (3°20′) — pause high-stakes emotional or capital commitments.',
    });
  }

  const auspiciousYogas = items.filter((i) => i.kind === 'auspicious-yoga');
  const cautionDoshas = items.filter((i) => i.kind === 'caution-dosha');
  const netScoreDelta = items.reduce((sum, i) => sum + i.scoreDelta, 0);

  return {
    items,
    auspiciousYogas,
    cautionDoshas,
    netScoreDelta,
    isSarvarthaSiddhi,
    isAmritSiddhi,
    isPushyaSpecial,
    isBhadraActive,
    isPanchakActive,
    isMoonGandanta,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateFullShadbala(
  ...args: Parameters<typeof calculateFullShadbalaCore>
): ReturnType<typeof calculateFullShadbalaCore> {
  return withPlain(attachShadbalaPlain, calculateFullShadbalaCore(...args));
}
