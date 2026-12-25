/**
 * Canonical Vedic Jyotish Constants, Ephemeris Preferences & Unified Scoring Core
 *
 * Single source of truth shared across all astrological, ephemeris, observatory,
 * export, and multi-oracle synthesis engines to prevent constant/math duplication.
 */

export type PlanetKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn'
  | 'rahu'
  | 'ketu';

export type SevenGrahaKey =
  | 'sun'
  | 'moon'
  | 'mars'
  | 'mercury'
  | 'jupiter'
  | 'venus'
  | 'saturn';

export type AyanamsaSystem =
  | 'lahiri'
  | 'kp'
  | 'raman'
  | 'fagan_bradley'
  | 'true_citra'
  | 'pushya_paksha'
  | 'custom';
export type LunarNodeMode = 'mean' | 'true';

export type PanchangMonthSystem = 'purnimanta' | 'amanta';
export type EkadashiSchool = 'smarta' | 'vaishnava';

export interface PanchangRulesetConfig {
  monthSystem: PanchangMonthSystem;
  ekadashiSchool: EkadashiSchool;
  elevationMeters: number;
}

export interface EphemerisRangeStatus {
  year: number;
  inDe431Range: boolean;
  activeSource: 'de431' | 'moshier' | 'vsop87';
  warningHi: string | null;
  warningEn: string | null;
}

export const SEVEN_GRAHAS: readonly SevenGrahaKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
] as const;

export const NINE_GRAHAS: readonly PlanetKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
] as const;

export const PLANET_NAMES_HI: Record<PlanetKey, string> = {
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

export const PLANET_NAMES_EN: Record<PlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

export const PLANET_SHORT_HI: Record<PlanetKey, string> = {
  sun: 'सू',
  moon: 'चं',
  mars: 'मं',
  mercury: 'बु',
  jupiter: 'गु',
  venus: 'शु',
  saturn: 'श',
  rahu: 'रा',
  ketu: 'के',
};

export const PLANET_SYMBOLS: Record<PlanetKey, string> = {
  sun: '☉',
  moon: '☽',
  mars: '♂',
  mercury: '☿',
  jupiter: '♃',
  venus: '♀',
  saturn: '♄',
  rahu: '☊',
  ketu: '☋',
};

export const RASHI_NAMES_HI = [
  'मेष',
  'वृषभ',
  'मिथुन',
  'कर्क',
  'सिंह',
  'कन्या',
  'तुला',
  'वृश्चिक',
  'धनु',
  'मकर',
  'कुंभ',
  'मीन',
] as const;

export const RASHI_NAMES_EN = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export const RASHI_LORD_KEY: readonly SevenGrahaKey[] = [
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
] as const;

export const NAKSHATRA_NAMES_HI = [
  'अश्विनी',
  'भरणी',
  'कृत्तिका',
  'रोहिणी',
  'मृगशिरा',
  'आर्द्रा',
  'पुनर्वसु',
  'पुष्य',
  'आश्लेषा',
  'मघा',
  'पूर्वा फाल्गुनी',
  'उत्तरा फाल्गुनी',
  'हस्त',
  'चित्रा',
  'स्वाति',
  'विशाखा',
  'अनुराधा',
  'ज्येष्ठा',
  'मूल',
  'पूर्वाषाढ़ा',
  'उत्तराषाढ़ा',
  'श्रवण',
  'धनिष्ठा',
  'शतभिषा',
  'पूर्वाभाद्रपद',
  'उत्तराभाद्रपद',
  'रेवती',
] as const;

export const NAKSHATRA_NAMES_EN = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

export const NAKSHATRA_LORDS: readonly PlanetKey[] = Array.from(
  { length: 27 },
  (_, i) =>
    (['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'] as const)[
      i % 9
    ]
);

// ---------------------------------------------------------------------------
// Core Angular & Julian Day Helpers (Zero Browser-Timezone Leakage)
// ---------------------------------------------------------------------------

export function mod360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

export function signedAngleDiff(targetDeg: number, currentDeg: number): number {
  let d = mod360(targetDeg - currentDeg);
  if (d > 180) d -= 360;
  return d;
}

export function angularDistance(aDeg: number, bDeg: number): number {
  const diff = Math.abs(mod360(aDeg - bDeg));
  return diff > 180 ? 360 - diff : diff;
}

export function toJulianDayUTC(
  year: number,
  month: number,
  day: number,
  utcHours: number
): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    utcHours / 24 +
    B -
    1524.5
  );
}

export function jdToDate(jd: number): Date {
  return new Date((jd - 2440587.5) * 86400000);
}

export function dateToJd(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

export function utcMsToCityDateParts(
  utcMs: number,
  tzOffsetHours: number
): {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
  seconds: number;
  dateStr: string;
  timeStr: string;
  timeWithSecStr: string;
  weekday: number;
} {
  const shifted = new Date(utcMs + tzOffsetHours * 3600000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const seconds = shifted.getUTCSeconds();
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    dateStr: `${year}-${pad(month)}-${pad(day)}`,
    timeStr: `${pad(hours)}:${pad(minutes)}`,
    timeWithSecStr: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    weekday: shifted.getUTCDay(),
  };
}

// ---------------------------------------------------------------------------
// Configurable Ayanamsa & Node Preferences (SSR/Node Safe)
// ---------------------------------------------------------------------------

const AYANAMSA_PREF_KEY = 'astropi_ayanamsa_system_v1';
const AYANAMSA_OFFSET_PREF_KEY = 'astropi_ayanamsa_custom_offset_v1';
const NODE_PREF_KEY = 'astropi_lunar_node_mode_v1';
const TOPOCENTRIC_MOON_PREF_KEY = 'astropi_topocentric_moon_v1';
const PANCHANG_RULESET_PREF_KEY = 'astropi_panchang_ruleset_v1';

const VALID_AYANAMSAS: readonly AyanamsaSystem[] = [
  'lahiri',
  'kp',
  'raman',
  'fagan_bradley',
  'true_citra',
  'pushya_paksha',
  'custom',
];

let memAyanamsa: AyanamsaSystem = 'lahiri';
let memCustomAyanamsaOffsetDeg = 0;
let memNodeMode: LunarNodeMode = 'mean';
let memTopocentricMoon = false;
let memPanchangRuleset: PanchangRulesetConfig = {
  monthSystem: 'purnimanta',
  ekadashiSchool: 'smarta',
  elevationMeters: 0,
};

export function getSelectedAyanamsaSystem(): AyanamsaSystem {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AYANAMSA_PREF_KEY) as AyanamsaSystem | null;
      if (raw && VALID_AYANAMSAS.includes(raw)) {
        memAyanamsa = raw;
      }
    }
  } catch {
    // ignore storage errors
  }
  return memAyanamsa;
}

export function setSelectedAyanamsaSystem(system: AyanamsaSystem): void {
  memAyanamsa = VALID_AYANAMSAS.includes(system) ? system : 'lahiri';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AYANAMSA_PREF_KEY, memAyanamsa);
    }
  } catch {
    // ignore
  }
}

export function getCustomAyanamsaOffsetDeg(): number {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AYANAMSA_OFFSET_PREF_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          memCustomAyanamsaOffsetDeg = Math.max(-10, Math.min(10, parsed));
        }
      }
    }
  } catch {
    // ignore
  }
  return memCustomAyanamsaOffsetDeg;
}

export function setCustomAyanamsaOffsetDeg(offsetDeg: number): void {
  const clamped = Number.isFinite(offsetDeg)
    ? Math.max(-10, Math.min(10, Number(offsetDeg.toFixed(5))))
    : 0;
  memCustomAyanamsaOffsetDeg = clamped;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AYANAMSA_OFFSET_PREF_KEY, String(clamped));
    }
  } catch {
    // ignore
  }
}

export function getSelectedNodeMode(): LunarNodeMode {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(NODE_PREF_KEY);
      if (raw === 'mean' || raw === 'true') {
        memNodeMode = raw;
      }
    }
  } catch {
    // ignore
  }
  return memNodeMode;
}

export function setSelectedNodeMode(mode: LunarNodeMode): void {
  memNodeMode = mode;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(NODE_PREF_KEY, mode);
    }
  } catch {
    // ignore
  }
}

/** जैमिनी चर दशा के वर्ष: राव पद्धति में सीधी गिनती; दूसरी परंपरा में उच्च स्वामी पर +1, नीच पर -1 */
export type JaiminiSchool = 'kn-rao' | 'uchcha-neecha';
const JAIMINI_SCHOOL_KEY = 'astropi_jaimini_school_v1';
// श्लोक वाली रीति पहले; के. एन. राव की सेटिंग में है
let memJaiminiSchool: JaiminiSchool = 'uchcha-neecha';

export function getJaiminiSchool(): JaiminiSchool {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(JAIMINI_SCHOOL_KEY);
      if (raw === 'kn-rao' || raw === 'uchcha-neecha') memJaiminiSchool = raw;
    }
  } catch {
    // ignore
  }
  return memJaiminiSchool;
}

export function setJaiminiSchool(school: JaiminiSchool): void {
  memJaiminiSchool = school;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(JAIMINI_SCHOOL_KEY, school);
  } catch {
    // ignore
  }
}

export function getTopocentricMoonEnabled(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(TOPOCENTRIC_MOON_PREF_KEY);
      if (raw === 'true' || raw === 'false') {
        memTopocentricMoon = raw === 'true';
      }
    }
  } catch {
    // ignore
  }
  return memTopocentricMoon;
}

export function setTopocentricMoonEnabled(enabled: boolean): void {
  memTopocentricMoon = Boolean(enabled);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOPOCENTRIC_MOON_PREF_KEY, String(memTopocentricMoon));
    }
  } catch {
    // ignore
  }
}

export function getPanchangRuleset(): PanchangRulesetConfig {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PANCHANG_RULESET_PREF_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PanchangRulesetConfig>;
        memPanchangRuleset = {
          monthSystem: parsed.monthSystem === 'amanta' ? 'amanta' : 'purnimanta',
          ekadashiSchool: parsed.ekadashiSchool === 'vaishnava' ? 'vaishnava' : 'smarta',
          elevationMeters:
            typeof parsed.elevationMeters === 'number' && Number.isFinite(parsed.elevationMeters)
              ? Math.max(0, Math.min(6000, Math.round(parsed.elevationMeters)))
              : 0,
        };
      }
    }
  } catch {
    // ignore
  }
  return { ...memPanchangRuleset };
}

export function setPanchangRuleset(partial: Partial<PanchangRulesetConfig>): PanchangRulesetConfig {
  const cur = getPanchangRuleset();
  const next: PanchangRulesetConfig = {
    monthSystem:
      partial.monthSystem === 'amanta' || partial.monthSystem === 'purnimanta'
        ? partial.monthSystem
        : cur.monthSystem,
    ekadashiSchool:
      partial.ekadashiSchool === 'vaishnava' || partial.ekadashiSchool === 'smarta'
        ? partial.ekadashiSchool
        : cur.ekadashiSchool,
    elevationMeters:
      typeof partial.elevationMeters === 'number' && Number.isFinite(partial.elevationMeters)
        ? Math.max(0, Math.min(6000, Math.round(partial.elevationMeters)))
        : cur.elevationMeters,
  };
  memPanchangRuleset = next;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PANCHANG_RULESET_PREF_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return { ...next };
}

export function getEphemerisRangeStatus(
  year: number,
  highPrecisionActive: boolean
): EphemerisRangeStatus {
  const safeYear = Number.isFinite(year) ? Math.trunc(year) : new Date().getFullYear();
  const inDe431Range = safeYear >= 1800 && safeYear <= 2399;
  if (!highPrecisionActive) {
    return {
      year: safeYear,
      inDe431Range,
      activeSource: 'vsop87',
      warningHi: inDe431Range
        ? null
        : `वर्ष ${safeYear} में Built-in NASA VSOP87 इंजन ऐतिहासिक/भविष्य रेंज में सक्रिय है।`,
      warningEn: inDe431Range
        ? null
        : `Year ${safeYear} is computed using Built-in NASA VSOP87 ephemeris.`,
    };
  }
  if (inDe431Range) {
    return {
      year: safeYear,
      inDe431Range: true,
      activeSource: 'de431',
      warningHi: null,
      warningEn: null,
    };
  }
  return {
    year: safeYear,
    inDe431Range: false,
    activeSource: 'moshier',
    warningHi: `वर्ष ${safeYear} JPL DE431 सीमा (1800–2399) से बाहर है — स्वतः Moshier/VSOP87 (~1″) गणना सक्रिय।`,
    warningEn: `Year ${safeYear} is outside JPL DE431 (1800–2399) — automatically using Moshier/VSOP87 (~1″) fallback.`,
  };
}

// ---------------------------------------------------------------------------
// Unified Multi-Oracle Consensus Scoring Engine
// ---------------------------------------------------------------------------

export interface ScoreContribution {
  id: string;
  label: string;
  score: number; // 0..100
  weight: number; // >= 0
}

export interface ShastraConsensusResult {
  score: number; // 0..100 calibrated consensus
  agreementPct: number; // 0..100 inter-system agreement
  spreadStdDev: number;
  verdict: 'uttam' | 'shubh' | 'samanya' | 'sanyam';
}

export function clampScore(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function computeUnifiedShastraConsensus(
  contributions: ScoreContribution[]
): ShastraConsensusResult {
  const valid = contributions.filter(
    (c) => Number.isFinite(c.score) && Number.isFinite(c.weight) && c.weight > 0
  );
  if (valid.length === 0) {
    return { score: 50, agreementPct: 50, spreadStdDev: 0, verdict: 'samanya' };
  }

  let wSum = 0;
  let weightedTotal = 0;
  for (const item of valid) {
    const s = Math.max(0, Math.min(100, item.score));
    weightedTotal += s * item.weight;
    wSum += item.weight;
  }
  const mean = wSum > 0 ? weightedTotal / wSum : 50;

  let varSum = 0;
  for (const item of valid) {
    const s = Math.max(0, Math.min(100, item.score));
    varSum += item.weight * (s - mean) * (s - mean);
  }
  const stdDev = Math.sqrt(varSum / Math.max(1e-6, wSum));
  // Lower cross-system variance => higher agreement confidence
  const agreementPct = clampScore(100 - stdDev * 2.1, 20, 99);
  const finalScore = clampScore(mean, 0, 100);

  const verdict: ShastraConsensusResult['verdict'] =
    finalScore >= 78
      ? 'uttam'
      : finalScore >= 62
        ? 'shubh'
        : finalScore >= 46
          ? 'samanya'
          : 'sanyam';

  return {
    score: finalScore,
    agreementPct,
    spreadStdDev: Number(stdDev.toFixed(1)),
    verdict,
  };
}

// ---------------------------------------------------------------------------
// Shared Planetary Strength & Time-Sensitivity Canonical Contracts
// ---------------------------------------------------------------------------

export interface PlanetNormalizedContext {
  key: PlanetKey;
  d1House: number;
  chalitHouse: number;
  shiftedByChalit: boolean;
  effectiveHouse: number;
  shadbalaRatio: number;
  meetsShadbalaThreshold: boolean;
  isCombust: boolean;
  combustionPct: number; // 0..100
  inGrahaYuddha: boolean;
  grahaYuddhaWinner: boolean;
  grahaYuddhaOpponent: PlanetKey | null;
  bavBindusInSign: number | null; // 0..8
  savBindusInSign: number;
  kakshaHasBindu: boolean | null;
  effectiveStrengthScore: number; // 0..100
}

export interface TimeSensitivityBoundaryFlag {
  id: string;
  labelHi: string;
  labelEn: string;
  distanceDeg: number;
  approxTimeWindowMin: number;
}

export interface TimeSensitivityBand {
  confidenceLevel: 'high' | 'moderate' | 'low';
  confidenceScore: number; // 0..100
  isSensitive: boolean;
  flags: TimeSensitivityBoundaryFlag[];
  summaryHi: string;
  summaryEn: string;
}

