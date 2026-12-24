/**
 * Deep Lal Kitab & Universal Layman Life-Narration Engine
 *
 * Implements classical Lal Kitab principles paired with plain-spoken layman narration
 * (General Life Story · Good · Watch-Out / Bad · Everyday Layman Remedy · Lal Kitab Upaay):
 * - Authentic Lal Kitab Varshaphal Annual House Rotation Chart (ages 1..120)
 * - Teva (Chart Type) Detector: Andha, Ardh-Andha, Dharmi, Din/Raat, Nabaligh
 * - Soya Hua Grah (Sleeping Planets) & Soya Hua Ghar (Sleeping Houses) + Awakening Remedies
 * - 35-Year Lal Kitab Planetary Chakra (Saturn -> Rahu -> Ketu -> Jupiter -> Sun -> Moon -> Venus -> Mars -> Mercury)
 * - 9 Karmic Rins (Extended: Pitra, Matri, Swayam, Stri, Sambandhi, Dev, Kudrati, Buzurg, Jal/Pashu)
 * - Lal Kitab House-to-House Special Drishti (1->7, 2->6, 3->9/11, 4->10, 5->9, 8->2, 9->3/5, 10->4)
 * - Masnui Grah (Artificial Conjunction Planets) Analyzer
 * - Personalized "Do NOT Donate / Do NOT Accept Free" Caution Table + 43-Day Golden Rules
 * - Household Objects & Room Vastu-Grah Audit (Ghar ka Samiksha Map)
 * - Life Problem -> Instant Chart-Matched Lal Kitab + Vedic Remedy Finder (8 everyday concerns)
 * - Universal Layman Narration Builders for Planets, Houses, Dashas, Transits & Today's Panchang
 */

import type { AshtakavargaReport } from './ashtakavarga';
import {
  buildLalKitabAndEasternReport,
  type LalKitabAndEasternReport,
  type LalKitabPlanetEvaluation,
  type LalKitabVerdict,
} from './lalKitabAnalysis';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';
import type { PanchangData } from './vedicPanchang';
import type { VimshottariResult } from './vimshottariDasha';

export interface LaymanVerdictBundle {
  titleEn: string;
  titleHi: string;
  subtitleEn?: string;
  subtitleHi?: string;
  tone: 'good' | 'mixed' | 'caution';
  goodPct: number; // 0..100 for visual balance bar
  lifeStoryEn: string;
  lifeStoryHi: string;
  goodEn: string;
  goodHi: string;
  badEn: string;
  badHi: string;
  laymanRemedyEn: string;
  laymanRemedyHi: string;
  lalKitabAnalysisEn: string;
  lalKitabAnalysisHi: string;
  lalKitabRemedyEn: string;
  lalKitabRemedyHi: string;
  precautionEn?: string;
  precautionHi?: string;
  calculationReasonHi?: string;
  calculationReasonEn?: string;
  calculationFormula?: string;
  dayToDayLifeImpactHi?: string;
  dayToDayLifeImpactEn?: string;
  deficiencyRisksHi?: string;
  deficiencyRisksEn?: string;
  improvementPlanHi?: string;
  improvementPlanEn?: string;
}

export interface LalKitabVarshaphalShift {
  planet: KundaliPlanetPosition;
  natalHouse: number;
  annualHouse: number;
  annualVerdict: LalKitabVerdict;
  annualThemeEn: string;
  annualThemeHi: string;
  goodEn: string;
  goodHi: string;
  badEn: string;
  badHi: string;
  remedyEn: string;
  remedyHi: string;
}

export interface LalKitabTevaStatus {
  id: string;
  nameEn: string;
  nameHi: string;
  active: boolean;
  severity: 'supportive' | 'watch' | 'priority';
  meaningEn: string;
  meaningHi: string;
  goodEn: string;
  goodHi: string;
  badEn: string;
  badHi: string;
  remedyEn: string;
  remedyHi: string;
}

export interface SleepingPlanetItem {
  planet: KundaliPlanetPosition;
  isSleeping: boolean;
  activatorPlanetEn: string;
  activatorPlanetHi: string;
  reasonEn: string;
  reasonHi: string;
  awakeningUpaayEn: string;
  awakeningUpaayHi: string;
}

export interface LalKitab35YearCycleItem {
  planetKey: PlanetKey;
  planetEn: string;
  planetHi: string;
  durationYears: number;
  startYearInCycle: number; // 1..35
  endYearInCycle: number;
  isCurrent: boolean;
  lifeThemeEn: string;
  lifeThemeHi: string;
  goodEn: string;
  goodHi: string;
  badEn: string;
  badHi: string;
  remedyEn: string;
  remedyHi: string;
}

export interface ExtendedLalKitabRin {
  id: string;
  nameEn: string;
  nameHi: string;
  present: boolean;
  triggerEn: string;
  triggerHi: string;
  lifeImpactEn: string;
  lifeImpactHi: string;
  goodIfClearEn: string;
  goodIfClearHi: string;
  badIfPresentEn: string;
  badIfPresentHi: string;
  remedyEn: string;
  remedyHi: string;
}

export interface LalKitabHouseDrishtiLink {
  fromHouse: number;
  toHouse: number;
  fromPlanetsEn: string;
  fromPlanetsHi: string;
  toPlanetsEn: string;
  toPlanetsHi: string;
  relation: 'supportive' | 'friction' | 'mixed';
  laymanEffectEn: string;
  laymanEffectHi: string;
  remedyEn: string;
  remedyHi: string;
}

export interface MasnuiConjunctionItem {
  id: string;
  house: number;
  planetsEn: string;
  planetsHi: string;
  createsEn: string;
  createsHi: string;
  verdict: 'good' | 'mixed' | 'caution';
  lifeStoryEn: string;
  lifeStoryHi: string;
  goodEn: string;
  goodHi: string;
  badEn: string;
  badHi: string;
  remedyEn: string;
  remedyHi: string;
}

export interface LalKitabDonationCaution {
  planetKey: PlanetKey;
  planetEn: string;
  planetHi: string;
  house: number;
  status: 'do-not-donate' | 'safe-to-donate' | 'do-not-accept-free';
  ruleTitleEn: string;
  ruleTitleHi: string;
  itemsEn: string;
  itemsHi: string;
  whyEn: string;
  whyHi: string;
}

export interface LalKitabHomeAuditItem {
  id: string;
  roomEn: string;
  roomHi: string;
  planetKey: PlanetKey;
  planetEn: string;
  planetHi: string;
  priority: 'high' | 'medium' | 'good';
  keepEn: string;
  keepHi: string;
  avoidEn: string;
  avoidHi: string;
  whyEn: string;
  whyHi: string;
}

export interface LalKitabProblemMatch {
  id:
    | 'career-delay'
    | 'money-leak'
    | 'home-tension'
    | 'overthinking'
    | 'marriage-delay'
    | 'obstacles'
    | 'energy-fatigue'
    | 'property-stuck';
  labelEn: string;
  labelHi: string;
  involvedPlanetsEn: string;
  involvedPlanetsHi: string;
  laymanDiagnosisEn: string;
  laymanDiagnosisHi: string;
  goodStrengthEn: string;
  goodStrengthHi: string;
  badTriggerEn: string;
  badTriggerHi: string;
  vedicRemedyEn: string;
  vedicRemedyHi: string;
  lalKitabRemedyEn: string;
  lalKitabRemedyHi: string;
  avoidHabitEn: string;
  avoidHabitHi: string;
}

export interface LalKitabDeepSuiteReport {
  baseReport: LalKitabAndEasternReport;
  runningAge: number;
  nekCount: number;
  mixedCount: number;
  badCount: number;
  nekScorePct: number;
  varshaphalShifts: LalKitabVarshaphalShift[];
  tevaTypes: LalKitabTevaStatus[];
  sleepingPlanets: SleepingPlanetItem[];
  cycle35Years: LalKitab35YearCycleItem[];
  activeCycle35: LalKitab35YearCycleItem;
  extendedRins: ExtendedLalKitabRin[];
  activeExtendedRinCount: number;
  specialDrishtis: LalKitabHouseDrishtiLink[];
  masnuiConjunctions: MasnuiConjunctionItem[];
  donationCautions: LalKitabDonationCaution[];
  homeAuditItems: LalKitabHomeAuditItem[];
  overallLaymanVerdict: LaymanVerdictBundle;
}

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

// लाल किताब (1952) की छपी हुई 120 साल की वर्षफल तालिका।
// पंक्ति = चल रहा साल - 1, स्तंभ = जन्म भाव - 1, मान = उस साल का भाव। हर पंक्ति और हर 12 साल के खंड का हर स्तंभ 1..12 एक-एक बार।
const LAL_KITAB_VARSHAPHAL_TABLE: number[][] = [
  // वर्ष 1 से
  [1, 9, 10, 3, 5, 2, 11, 7, 6, 12, 4, 8],
  [4, 1, 12, 9, 3, 7, 5, 6, 2, 8, 10, 11],
  [9, 4, 1, 2, 8, 3, 10, 5, 7, 11, 12, 6],
  [3, 8, 4, 1, 10, 9, 6, 11, 5, 7, 2, 12],
  [11, 3, 8, 4, 1, 5, 9, 2, 12, 6, 7, 10],
  [5, 12, 3, 8, 4, 11, 2, 9, 1, 10, 6, 7],
  [7, 6, 9, 5, 12, 4, 1, 10, 11, 2, 8, 3],
  [2, 7, 6, 12, 9, 10, 3, 1, 8, 5, 11, 4],
  [12, 2, 7, 6, 11, 1, 8, 4, 10, 3, 5, 9],
  [10, 11, 2, 7, 6, 12, 4, 8, 3, 1, 9, 5],
  [8, 5, 11, 10, 7, 6, 12, 3, 9, 4, 1, 2],
  [6, 10, 5, 11, 2, 8, 7, 12, 4, 9, 3, 1],
  // वर्ष 13 से
  [1, 5, 10, 8, 11, 6, 7, 2, 12, 3, 9, 4],
  [4, 1, 3, 2, 5, 7, 8, 11, 6, 12, 10, 9],
  [9, 4, 1, 6, 8, 5, 2, 7, 11, 10, 12, 3],
  [3, 9, 4, 1, 12, 8, 6, 5, 2, 7, 11, 10],
  [11, 3, 9, 4, 1, 10, 5, 6, 7, 8, 2, 12],
  [5, 11, 6, 9, 4, 1, 12, 8, 10, 2, 3, 7],
  [7, 10, 11, 3, 9, 4, 1, 12, 8, 5, 6, 2],
  [2, 7, 5, 12, 3, 9, 10, 1, 4, 6, 8, 11],
  [12, 2, 8, 5, 10, 3, 9, 4, 1, 11, 7, 6],
  [10, 12, 2, 7, 6, 11, 3, 9, 5, 1, 4, 8],
  [8, 6, 12, 10, 7, 2, 11, 3, 9, 4, 1, 5],
  [6, 8, 7, 11, 2, 12, 4, 10, 3, 9, 5, 1],
  // वर्ष 25 से
  [1, 6, 10, 3, 2, 8, 7, 4, 11, 5, 12, 9],
  [4, 1, 3, 8, 6, 7, 2, 11, 12, 9, 5, 10],
  [9, 4, 1, 5, 10, 11, 12, 7, 6, 8, 2, 3],
  [3, 9, 4, 1, 11, 5, 6, 8, 7, 2, 10, 12],
  [11, 3, 9, 4, 1, 6, 8, 2, 10, 12, 7, 5],
  [5, 11, 8, 9, 4, 1, 3, 12, 2, 10, 6, 7],
  [7, 5, 11, 12, 9, 4, 1, 10, 8, 6, 3, 2],
  [2, 7, 5, 11, 3, 12, 10, 6, 4, 1, 9, 8],
  [12, 2, 6, 10, 8, 3, 9, 1, 5, 7, 4, 11],
  [10, 12, 2, 7, 5, 9, 11, 3, 1, 4, 8, 6],
  [8, 10, 12, 6, 7, 2, 4, 5, 9, 3, 11, 1],
  [6, 8, 7, 2, 12, 10, 5, 9, 3, 11, 1, 4],
  // वर्ष 37 से
  [1, 3, 10, 6, 9, 12, 7, 5, 11, 2, 4, 8],
  [4, 1, 3, 8, 6, 5, 2, 7, 12, 10, 11, 9],
  [9, 4, 1, 12, 8, 2, 10, 11, 6, 3, 5, 7],
  [3, 9, 4, 1, 11, 8, 6, 12, 2, 5, 7, 10],
  [11, 7, 9, 4, 1, 6, 8, 2, 10, 12, 3, 5],
  [5, 11, 8, 9, 12, 1, 3, 4, 7, 6, 10, 2],
  [7, 5, 11, 2, 3, 4, 1, 10, 8, 9, 12, 6],
  [2, 10, 5, 3, 4, 9, 12, 8, 1, 7, 6, 11],
  [12, 2, 6, 5, 10, 7, 9, 1, 3, 11, 8, 4],
  [10, 12, 2, 7, 5, 3, 11, 6, 4, 8, 9, 1],
  [8, 6, 12, 10, 7, 11, 4, 9, 5, 1, 2, 3],
  [6, 8, 7, 11, 2, 10, 5, 3, 9, 4, 1, 12],
  // वर्ष 49 से
  [1, 7, 10, 6, 12, 2, 8, 4, 11, 9, 3, 5],
  [4, 1, 8, 3, 6, 12, 5, 11, 2, 7, 10, 9],
  [9, 4, 1, 2, 8, 3, 12, 6, 7, 10, 5, 11],
  [3, 9, 4, 1, 11, 7, 2, 12, 5, 8, 6, 10],
  [11, 10, 7, 4, 1, 6, 3, 9, 12, 5, 8, 2],
  [5, 11, 3, 9, 4, 1, 6, 2, 10, 12, 7, 8],
  [7, 5, 11, 8, 3, 9, 1, 10, 6, 4, 2, 12],
  [2, 3, 5, 11, 9, 4, 10, 1, 8, 6, 12, 7],
  [12, 2, 6, 5, 10, 8, 9, 7, 4, 11, 1, 3],
  [10, 12, 2, 7, 5, 11, 4, 8, 3, 1, 9, 6],
  [8, 6, 12, 10, 7, 5, 11, 3, 9, 2, 4, 1],
  [6, 8, 9, 12, 2, 10, 7, 5, 1, 3, 11, 4],
  // वर्ष 61 से
  [1, 11, 10, 6, 12, 2, 4, 7, 8, 9, 5, 3],
  [4, 1, 6, 8, 3, 12, 2, 10, 9, 5, 7, 11],
  [9, 4, 1, 2, 8, 6, 12, 11, 7, 3, 10, 5],
  [3, 9, 4, 1, 6, 8, 7, 12, 5, 2, 11, 10],
  [11, 2, 9, 4, 1, 5, 8, 3, 10, 12, 6, 7],
  [5, 10, 3, 9, 2, 1, 6, 8, 11, 7, 12, 4],
  [7, 5, 11, 3, 10, 4, 1, 9, 12, 6, 8, 2],
  [2, 3, 5, 11, 9, 7, 10, 1, 6, 8, 4, 12],
  [12, 8, 7, 5, 11, 3, 9, 4, 1, 10, 2, 6],
  [10, 12, 2, 7, 5, 11, 3, 6, 4, 1, 9, 8],
  [8, 6, 12, 10, 7, 9, 11, 5, 2, 4, 3, 1],
  [6, 7, 8, 12, 4, 10, 5, 2, 3, 11, 1, 9],
  // वर्ष 73 से
  [1, 4, 10, 6, 12, 11, 7, 8, 2, 5, 9, 3],
  [4, 2, 3, 8, 6, 12, 1, 11, 7, 10, 5, 9],
  [9, 10, 1, 3, 8, 6, 2, 7, 5, 4, 12, 11],
  [3, 9, 6, 1, 2, 8, 5, 12, 11, 7, 10, 4],
  [11, 3, 9, 4, 1, 2, 8, 10, 12, 6, 7, 5],
  [5, 11, 4, 9, 7, 1, 6, 2, 10, 12, 3, 8],
  [7, 5, 11, 2, 9, 4, 12, 6, 3, 1, 8, 10],
  [2, 8, 5, 11, 4, 7, 10, 3, 1, 9, 6, 12],
  [12, 1, 7, 5, 11, 10, 9, 4, 8, 3, 2, 6],
  [10, 12, 2, 7, 5, 3, 4, 9, 6, 8, 11, 1],
  [8, 6, 12, 10, 3, 5, 11, 1, 9, 2, 4, 7],
  [6, 7, 8, 12, 10, 9, 3, 5, 4, 11, 1, 2],
  // वर्ष 85 से
  [1, 3, 10, 6, 12, 2, 8, 11, 5, 4, 9, 7],
  [4, 1, 8, 3, 6, 12, 11, 2, 7, 9, 10, 5],
  [9, 4, 1, 7, 3, 8, 12, 5, 2, 6, 11, 10],
  [3, 9, 4, 1, 8, 10, 2, 7, 12, 5, 6, 11],
  [11, 10, 9, 4, 1, 6, 7, 12, 3, 8, 5, 2],
  [5, 11, 6, 9, 4, 1, 3, 8, 10, 2, 7, 12],
  [7, 5, 11, 2, 10, 4, 6, 9, 8, 3, 12, 1],
  [2, 7, 5, 11, 9, 3, 10, 4, 1, 12, 8, 6],
  [12, 8, 7, 5, 2, 11, 9, 1, 6, 10, 3, 4],
  [10, 12, 2, 8, 11, 5, 4, 6, 9, 7, 1, 3],
  [8, 6, 12, 10, 5, 7, 1, 3, 4, 11, 2, 9],
  [6, 2, 3, 12, 7, 9, 5, 10, 11, 1, 4, 8],
  // वर्ष 97 से
  [1, 9, 10, 6, 12, 2, 7, 5, 3, 4, 8, 11],
  [4, 1, 6, 8, 10, 12, 11, 2, 9, 7, 3, 5],
  [9, 4, 1, 2, 6, 8, 12, 11, 5, 3, 10, 7],
  [3, 10, 8, 1, 5, 7, 6, 12, 2, 9, 11, 4],
  [11, 3, 9, 4, 1, 6, 8, 10, 7, 5, 12, 2],
  [5, 11, 3, 9, 4, 1, 2, 6, 8, 12, 7, 10],
  [7, 5, 11, 3, 9, 4, 1, 8, 12, 10, 2, 6],
  [2, 7, 5, 11, 3, 9, 10, 1, 6, 8, 4, 12],
  [12, 2, 4, 5, 11, 3, 9, 7, 10, 6, 1, 8],
  [10, 12, 2, 7, 8, 5, 3, 9, 4, 11, 6, 1],
  [8, 6, 12, 10, 7, 11, 4, 3, 1, 2, 5, 9],
  [6, 8, 7, 12, 2, 10, 5, 4, 11, 1, 9, 3],
  // वर्ष 109 से
  [1, 9, 10, 6, 12, 2, 7, 11, 5, 3, 4, 8],
  [4, 1, 6, 8, 10, 12, 3, 5, 7, 2, 11, 9],
  [9, 4, 1, 2, 5, 8, 12, 10, 6, 7, 3, 11],
  [3, 10, 8, 9, 11, 7, 4, 1, 2, 12, 6, 5],
  [11, 3, 9, 4, 1, 6, 2, 7, 10, 5, 8, 12],
  [5, 11, 3, 1, 4, 10, 6, 8, 12, 9, 7, 2],
  [7, 5, 11, 3, 9, 4, 1, 12, 8, 10, 2, 6],
  [2, 7, 5, 11, 3, 9, 10, 6, 4, 8, 12, 1],
  [12, 2, 4, 5, 6, 1, 8, 9, 3, 11, 10, 7],
  [10, 12, 2, 7, 8, 11, 9, 3, 1, 6, 5, 4],
  [8, 6, 12, 10, 7, 5, 11, 2, 9, 4, 1, 3],
  [6, 8, 7, 12, 2, 3, 5, 4, 11, 1, 9, 10],
];

const HOUSE_DOMAINS_EN: Record<number, string> = {
  1: 'Self, Health, Confidence & First Impression',
  2: 'Savings, Family Values, Food & Speech',
  3: 'Courage, Siblings, Communication & Short Travel',
  4: 'Home Peace, Mother, Property & Vehicles',
  5: 'Children, Intellect, Education & Creative Gains',
  6: 'Daily Work, Debt Control, Health & Competition',
  7: 'Marriage, Spouse, Business Partnerships & Public Image',
  8: 'Deep Transformation, Insurance, Shared Assets & Resilience',
  9: 'Luck (Bhagya), Father, Mentors & Long Travel',
  10: 'Career, Promotion, Authority & Social Respect',
  11: 'Income Flow, Friendships, Fulfilled Wishes & Gains',
  12: 'Rest, Sleep, Expenses, Foreign Links & Spiritual Peace',
};

const HOUSE_DOMAINS_HI: Record<number, string> = {
  1: 'स्वयं, स्वास्थ्य, आत्मविश्वास व व्यक्तित्व',
  2: 'बचत, कुटुंब, वाणी व पारिवारिक संस्कार',
  3: 'साहस, भाई-बहन, संवाद व छोटी यात्राएँ',
  4: 'गृह-सुख, माता, मकान-वाहन व मन की शांति',
  5: 'संतान, बुद्धि, शिक्षा व रचनात्मक लाभ',
  6: 'दैनिक कर्म, ऋण-मुक्ति, स्वास्थ्य व प्रतिस्पर्धा',
  7: 'विवाह, जीवनसाथी, व्यापार साझेदारी व प्रतिष्ठा',
  8: 'आकस्मिक परिवर्तन, शोध, बीमा व धैर्य परीक्षा',
  9: 'भाग्य, पिता, गुरु-कृपा व धर्म-यात्रा',
  10: 'करियर, पदोन्नति, शासन-सम्मान व आजीविका',
  11: 'आय-प्रवाह, बड़े लाभ, मित्र व इच्छा-पूर्ति',
  12: 'विश्राम, निद्रा, व्यय नियंत्रण, विदेश व आध्यात्मिक शांति',
};

// Lal Kitab English/Hindi quick remedies per planet
export const LAL_KITAB_PLANET_SHORT: Record<
  PlanetKey,
  {
    pakkaHouseEn: string;
    goodEn: string;
    badEn: string;
    laymanFixEn: string;
    laymanFixHi: string;
    lkRemedyEn: string;
    lkRemedyHi: string;
    itemsEn: string;
    itemsHi: string;
    pocketCharmEn: string;
    pocketCharmHi: string;
  }
> = {
  sun: {
    pakkaHouseEn: '1st House (Crown & Authority)',
    goodEn: 'Natural leadership, steady respect at work, strong willpower, and support from elders/government.',
    badEn: 'Ego clashes with seniors or father, delayed recognition, eye/head fatigue, or promises left unfinished.',
    laymanFixEn: 'Wake before sunrise, honor elders, and always complete every commitment you give.',
    laymanFixHi: 'सूर्योदय से पहले उठें, पिता व बड़ों का सम्मान करें और दिया हुआ वचन समय पर निभाएँ।',
    lkRemedyEn: 'Eat a small piece of jaggery (Gud) and sip water before stepping out; keep a small square piece of copper in your wallet.',
    lkRemedyHi: 'घर से निकलने से पहले थोड़ा गुड़ खाकर जल पिएँ; पर्स में ताँबे का छोटा चौकोर टुकड़ा रखें।',
    itemsEn: 'Wheat, jaggery (Gud), copper, saffron/red cloth',
    itemsHi: 'गेहूँ, गुड़, ताँबा, केसरिया/लाल वस्त्र',
    pocketCharmEn: 'Small copper square + jaggery before leaving home',
    pocketCharmHi: 'ताँबे का चौकोर टुकड़ा + निकलते समय गुड़-जल',
  },
  moon: {
    pakkaHouseEn: '4th House (Mother & Inner Peace)',
    goodEn: 'Warm home atmosphere, steady liquid cashflow, mother’s blessings, and intuitive calm under pressure.',
    badEn: 'Overthinking, restless sleep, mood swings, cash slipping away quickly, or household dampness/stress.',
    laymanFixEn: 'Touch mother’s feet or call her warmly, fix any leaking taps at home, and keep a calm bedtime ritual.',
    laymanFixHi: 'माता का आशीर्वाद लें, घर के टपकते नल तुरंत ठीक कराएँ और रात्रि में शांत दिनचर्या रखें।',
    lkRemedyEn: 'Drink water from a silver glass or keep a small square of silver with you; keep rainwater/Ganga Jal in a clean glass bottle in the North-East.',
    lkRemedyHi: 'चाँदी के गिलास में जल पिएँ या चाँदी का चौकोर टुकड़ा साथ रखें; ईशान कोण में काँच की बोतल में गंगाजल/वर्षाजल रखें।',
    itemsEn: 'Milk, rice, silver, white sweets, clean water',
    itemsHi: 'दूध, चावल, चाँदी, सफेद मिठाई, स्वच्छ जल',
    pocketCharmEn: 'Small solid silver square in wallet',
    pocketCharmHi: 'चाँदी का छोटा चौकोर टुकड़ा पर्स में',
  },
  mars: {
    pakkaHouseEn: '3rd & 8th House (Courage & Protection)',
    goodEn: 'Fearless action, property/land growth, loyal support from siblings/friends, and quick problem-solving (Mangal Nek).',
    badEn: 'Sudden anger, impatient decisions, blood-pressure/minor injury proneness, or friction with siblings/spouse (Mangal Bad).',
    laymanFixEn: 'Channel high energy into daily brisk walking/exercise and pause 10 seconds before replying in anger.',
    laymanFixHi: 'अतिरिक्त ऊर्जा को नियमित व्यायाम में लगाएँ और गुस्सा आने पर १० सेकंड मौन रहने का नियम रखें।',
    lkRemedyEn: 'Feed sweet roti (with jaggery) or sweet biscuits to street dogs/birds on Tuesdays; keep pure honey or fennel seeds (saunf) in a small red cloth in the kitchen.',
    lkRemedyHi: 'मंगलवार को गुड़ की मीठी रोटी या बिस्किट कुत्तों/पक्षियों को खिलाएँ; रसोई में शुद्ध शहद या लाल पोटली में सौंफ रखें।',
    itemsEn: 'Sweet roti, red masoor dal, honey, fennel (saunf), copper',
    itemsHi: 'मीठी रोटी, लाल मसूर, शहद, सौंफ, ताँबा',
    pocketCharmEn: 'Small red handkerchief + sweet offering on Tuesday',
    pocketCharmHi: 'स्वच्छ लाल रुमाल + मंगलवार को मीठा वितरण',
  },
  mercury: {
    pakkaHouseEn: '7th House (Speech, Trade & Clarity)',
    goodEn: 'Sharp business instinct, persuasive speech, organized finances, and clever solutions in tough meetings.',
    badEn: 'Mental scatter, foot-in-mouth misunderstandings, paperwork errors, nervous fatigue, or distance with sister/aunt.',
    laymanFixEn: 'Read contracts twice before signing, listen more than you speak, and keep your work desk clutter-free.',
    laymanFixHi: 'कागज़ात दो बार पढ़कर हस्ताक्षर करें, बोलने से अधिक सुनें और कार्य-मेज़ व्यवस्थित रखें।',
    lkRemedyEn: 'Soak whole green moong overnight and feed birds on Wednesdays; gift sweets or green cloth to sister/aunt/young girls; clean teeth with alum/neem.',
    lkRemedyHi: 'बुधवार को भीगी हरी साबुत मूँग पक्षियों को डालें; बहन, बुआ या कन्याओं को मीठा/हरा उपहार दें; फिटकरी या नीम से दाँत स्वच्छ रखें।',
    itemsEn: 'Green moong, green leafy fodder, copper coin with hole, green clothes',
    itemsHi: 'हरी साबुत मूँग, हरा चारा, छेद वाला ताँबे का सिक्का, हरे वस्त्र',
    pocketCharmEn: 'Clean green pen or handkerchief on Wednesday',
    pocketCharmHi: 'बुधवार को स्वच्छ हरा रुमाल या कलम',
  },
  jupiter: {
    pakkaHouseEn: '2nd, 5th, 9th, 11th & 12th Houses (Wisdom & Grace)',
    goodEn: 'Wise judgment, steady financial growth, respect as a mentor, supportive children/education, and timely divine help.',
    badEn: 'Stalled savings/gold, overconfidence ignoring details, sluggish digestion, or delays in higher milestones.',
    laymanFixEn: 'Read 10 minutes of uplifting wisdom daily, respect teachers/elders, and keep your word ethically.',
    laymanFixHi: 'प्रतिदिन १० मिनट सत्साहित्य पढ़ें, गुरुजनों का सम्मान करें और नैतिकता पर अडिग रहें।',
    lkRemedyEn: 'Apply a gentle saffron (kesar) or turmeric tilak on forehead/navel daily; offer chana dal or yellow fruit at a temple on Thursdays.',
    lkRemedyHi: 'प्रतिदिन माथे या नाभि पर शुद्ध केसर/हल्दी का तिलक लगाएँ; गुरुवार को चने की दाल या पीले फल मंदिर में अर्पित करें।',
    itemsEn: 'Chana dal, turmeric, saffron (kesar), gold, yellow books/fruits',
    itemsHi: 'चने की दाल, हल्दी, केसर, सोना, पीले फल/पुस्तकें',
    pocketCharmEn: 'Kesar/haldi tilak + yellow handkerchief on Thursday',
    pocketCharmHi: 'केसर-हल्दी तिलक + गुरुवार को पीला रुमाल',
  },
  venus: {
    pakkaHouseEn: '7th House (Harmony, Comfort & Wealth)',
    goodEn: 'Loving marriage/partnership, home comfort, vehicles, artistic taste, and graceful social charm.',
    badEn: 'Impulse luxury spending, marital misunderstandings, messy living space draining prosperity, or lethargy.',
    laymanFixEn: 'Dress neatly every day, appreciate your spouse openly, and automate monthly savings before lifestyle spending.',
    laymanFixHi: 'स्वच्छ व सलीकेदार वस्त्र पहनें, जीवनसाथी का सम्मान करें और खर्च से पहले निश्चित बचत अलग रखें।',
    lkRemedyEn: 'Set aside the first chapati/portion of daily meals for a cow; keep bedroom spotless and fragrant; donate curd or kheer on Fridays.',
    lkRemedyHi: 'प्रतिदिन भोजन से पहली रोटी गाय के लिए निकालें; शयनकक्ष स्वच्छ व सुगंधित रखें; शुक्रवार को दही/खीर का दान करें।',
    itemsEn: 'Curd, ghee, white sweets, cow fodder, clean cotton clothes',
    itemsHi: 'दही, घी, सफेद मिठाई, गौ-चारा, स्वच्छ सूती वस्त्र',
    pocketCharmEn: 'Mild natural fragrance + spotless white handkerchief',
    pocketCharmHi: 'हल्की प्राकृतिक सुगंध + स्वच्छ सफेद रुमाल',
  },
  saturn: {
    pakkaHouseEn: '8th & 10th House (Karma, Discipline & Longevity)',
    goodEn: 'Unshakable work ethic, lasting property/assets, fair leadership, and rewards that stay permanent.',
    badEn: 'Repeated delays, joint/back stiffness, pessimism, or heavy penalties whenever shortcuts are taken.',
    laymanFixEn: 'Be punctual, treat workers/helpers with dignity, avoid shortcuts, and stick to a steady daily schedule.',
    laymanFixHi: 'समय के पाबंद रहें, श्रमिकों व सहायकों का सम्मान करें, शॉर्टकट छोड़ें और नियमित दिनचर्या अपनाएँ।',
    lkRemedyEn: 'Do Chhaya Daan on Saturday (look at your reflection in a small bowl of mustard oil and donate the oil); feed crows, ants, or a black dog; light a mustard oil diya under Peepal at dusk.',
    lkRemedyHi: 'शनिवार को कटोरी में सरसों के तेल में छाया देखकर दान करें; कौवों, चींटियों या काले कुत्ते को भोजन दें; पीपल के नीचे दीपक जलाएँ।',
    itemsEn: 'Mustard oil, black sesame, iron, black urad, footwear for needy',
    itemsHi: 'सरसों का तेल, काला तिल, लोहा, काली उड़द, ज़रूरतमंद को जूते-चप्पल',
    pocketCharmEn: 'Serve workers kindly + keep shoes clean & tidy',
    pocketCharmHi: 'श्रमजीवियों का आदर + अपने जूते-चप्पल स्वच्छ रखें',
  },
  rahu: {
    pakkaHouseEn: '12th House (Vision, Tech & Foreign Reach)',
    goodEn: 'Out-of-the-box innovation, sudden breakthroughs in tech/foreign markets, and strategic sharpness.',
    badEn: 'Mental fog, sudden anxiety, sleeplessness, risky speculation, or clutter/broken gadgets causing friction at home.',
    laymanFixEn: 'Cut late-night scrolling, verify all financial tips twice, and keep rooftop/stairs free of junk.',
    laymanFixHi: 'देर रात मोबाइल स्क्रीन कम करें, हर निवेश की दो बार जाँच करें और छत/सीढ़ियों से कबाड़ हटाएँ।',
    lkRemedyEn: 'Eat at least one calm meal sitting inside the kitchen (classic Lal Kitab Rahu equalizer); carry a small solid silver ball/square; feed seven-grain mix (satnaja) to birds.',
    lkRemedyHi: 'रसोई में बैठकर सात्त्विक भोजन करें (लाल किताब का प्रमुख राहु उपाय); ठोस चाँदी की गोली/टुकड़ा साथ रखें; पक्षियों को सतनाजा डालें।',
    itemsEn: 'Barley (jau), dry coconut, seven-grain satnaja, blue/grey blanket',
    itemsHi: 'जौ, सूखा नारियल, सतनाजा (सात अनाज), नीला/सलेटी कंबल',
    pocketCharmEn: 'Solid silver piece + eat mindfully in the kitchen',
    pocketCharmHi: 'ठोस चाँदी का टुकड़ा + रसोई में शांत भोजन',
  },
  ketu: {
    pakkaHouseEn: '6th House (Intuition, Research & Protection)',
    goodEn: 'Deep intuitive clarity, research mastery, quiet spiritual protection, and calm detachment from drama.',
    badEn: 'Sudden loss of interest mid-project, feeling misunderstood, leg/joint tiredness, or withdrawing from loved ones.',
    laymanFixEn: 'Balance quiet alone-time with warm regular check-ins with family; finish what you start before switching.',
    laymanFixHi: 'एकांत के साथ परिवार से नियमित खुला संवाद रखें; नया काम शुरू करने से पहले पुराना कार्य पूर्ण करें।',
    lkRemedyEn: 'Feed a two-colored or street dog daily (signature Lal Kitab Ketu Upaay); apply saffron/turmeric tilak; donate a black-and-white blanket or sesame on Tuesday/Saturday.',
    lkRemedyHi: 'प्रतिदिन दो-रंगे या गली के कुत्ते को रोटी/बिस्किट खिलाएँ (लाल किताब का प्रमुख केतु उपाय); केसर तिलक लगाएँ; काला-सफेद कंबल दान करें।',
    itemsEn: 'Black-and-white blanket, sesame (til), bananas, feeding dogs',
    itemsHi: 'काला-सफेद कंबल, तिल, केले, कुत्तों को भोजन',
    pocketCharmEn: 'Saffron tilak + feed a street dog kindly',
    pocketCharmHi: 'केसर तिलक + कुत्ते को प्रेमपूर्वक भोजन',
  },
};

export function computeRunningAge(birthDateStr: string, referenceDate: Date = new Date()): number {
  const parts = birthDateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 30;
  const [by, bm, bd] = parts;
  let completed = referenceDate.getFullYear() - by;
  const mDiff = referenceDate.getMonth() + 1 - bm;
  if (mDiff < 0 || (mDiff === 0 && referenceDate.getDate() < bd)) {
    completed -= 1;
  }
  return Math.max(1, Math.min(120, completed + 1)); // Lal Kitab uses running age (Varsh)
}

export function getLalKitabVarshaphalHouse(natalHouse: number, runningAge: number): number {
  const safeAge = Math.max(1, Math.min(120, Math.round(runningAge)));
  const rowIdx = safeAge - 1;
  const colIdx = Math.max(0, Math.min(11, natalHouse - 1));
  return LAL_KITAB_VARSHAPHAL_TABLE[rowIdx][colIdx];
}

export function calculateLalKitabVarshaphal(
  kundali: KundaliData,
  runningAge: number
): LalKitabVarshaphalShift[] {
  const favorableAnnualHouses: Record<PlanetKey, number[]> = {
    sun: [1, 2, 4, 5, 9, 11],
    moon: [1, 2, 3, 4, 5, 7, 9],
    mars: [1, 2, 3, 5, 9, 10, 11],
    mercury: [1, 2, 4, 5, 6, 7, 10, 11],
    jupiter: [1, 2, 4, 5, 9, 11, 12],
    venus: [2, 3, 4, 5, 7, 11, 12],
    saturn: [2, 3, 6, 7, 10, 11],
    rahu: [3, 4, 6, 10, 11],
    ketu: [1, 6, 9, 11, 12],
  };
  const challengingAnnualHouses: Record<PlanetKey, number[]> = {
    sun: [6, 7, 8, 12],
    moon: [6, 8, 10, 12],
    mars: [4, 7, 8, 12],
    mercury: [3, 8, 9, 12],
    jupiter: [6, 7, 10],
    venus: [1, 6, 8, 9],
    saturn: [1, 4, 5, 8],
    rahu: [1, 5, 7, 8, 9, 12],
    ketu: [3, 4, 5, 7, 8],
  };

  return kundali.planets.map((planet) => {
    const annualHouse = getLalKitabVarshaphalHouse(planet.house, runningAge);
    const isFav = favorableAnnualHouses[planet.key].includes(annualHouse);
    const isChal = challengingAnnualHouses[planet.key].includes(annualHouse);
    const annualVerdict: LalKitabVerdict = isFav
      ? 'good'
      : isChal
        ? 'challenging'
        : 'mixed';
    const spec = LAL_KITAB_PLANET_SHORT[planet.key];
    const domainEn = HOUSE_DOMAINS_EN[annualHouse];
    const domainHi = HOUSE_DOMAINS_HI[annualHouse];

    return {
      planet,
      natalHouse: planet.house,
      annualHouse,
      annualVerdict,
      annualThemeEn: `Shifts from Birth H${planet.house} → Annual H${annualHouse} (${domainEn})`,
      annualThemeHi: `जन्म भाव ${planet.house} → वर्षफल भाव ${annualHouse} (${domainHi})`,
      goodEn:
        annualVerdict === 'good'
          ? `This year ${PLANET_NAMES_EN[planet.key]} activates your ${annualHouse}th house positively — expect smoother progress in ${domainEn.toLowerCase()}.`
          : `Steady effort in ${domainEn.toLowerCase()} still pays off when you avoid rushing.`,
      goodHi:
        annualVerdict === 'good'
          ? `इस वर्ष ${planet.nameHi} आपके ${annualHouse}वें भाव में शुभ होकर ${domainHi} में सहज प्रगति देगा।`
          : `${domainHi} में धैर्यपूर्ण नियमित कर्म से स्थिर लाभ संभव है।`,
      badEn:
        annualVerdict === 'challenging'
          ? `Watch for friction, delays, or extra pressure around ${domainEn.toLowerCase()} this birthday year.`
          : `Avoid complacency or ignoring small warning signs in ${domainEn.toLowerCase()}.`,
      badHi:
        annualVerdict === 'challenging'
          ? `इस जन्मवर्ष में ${domainHi} को लेकर अनावश्यक तनाव, विलंब या अतिरिक्त सावधानी की आवश्यकता रहेगी।`
          : `${domainHi} में लापरवाही या जल्दबाज़ी से बचने पर वर्ष संतुलित रहेगा।`,
      remedyEn: spec.lkRemedyEn,
      remedyHi: spec.lkRemedyHi,
    };
  });
}

function detectLalKitabTevaTypes(kundali: KundaliData): LalKitabTevaStatus[] {
  const byHouse = new Map<number, PlanetKey[]>();
  for (let h = 1; h <= 12; h += 1) byHouse.set(h, []);
  for (const p of kundali.planets) {
    byHouse.get(p.house)?.push(p.key);
  }

  const h10 = byHouse.get(10) ?? [];
  const h4 = byHouse.get(4) ?? [];
  const h1 = byHouse.get(1) ?? [];
  const h7 = byHouse.get(7) ?? [];
  const h9 = byHouse.get(9) ?? [];

  // Andha Teva (Blind Chart): 2 or more mutually enemy planets in House 10
  const hasSunSat10 = h10.includes('sun') && h10.includes('saturn');
  const hasSunRahu10 = h10.includes('sun') && (h10.includes('rahu') || h10.includes('ketu'));
  const hasMoonRahu10 = h10.includes('moon') && (h10.includes('rahu') || h10.includes('ketu'));
  const isAndha = hasSunSat10 || hasSunRahu10 || hasMoonRahu10 || h10.length >= 3;

  // Ardh-Andha Teva: Sun in House 4 (night-born blind aspect on 10th)
  const isArdhAndha = h4.includes('sun');

  // Dharmi Teva: Jupiter/Sun/Moon in 1, 5, 9, or 4 cleanly without Rahu/Ketu/Saturn affliction there
  const jupPos = kundali.planets.find((p) => p.key === 'jupiter');
  const isDharmi = Boolean(
    jupPos &&
      [1, 4, 5, 9, 11].includes(jupPos.house) &&
      !(byHouse.get(jupPos.house) ?? []).some((k) => k === 'rahu' || k === 'ketu')
  );

  // Nabaligh / Dependent Balance check: Empty 1st and 7th houses
  const isLightAxis = h1.length === 0 && h7.length === 0;

  // Strong Karma/Bhagya Teva: Planets in 9th or 10th cleanly
  const isBhagyaTeva = h9.length > 0 && !h9.includes('rahu');

  return [
    {
      id: 'dharmi-teva',
      nameEn: 'Dharmi Teva (Righteous & Protected Chart)',
      nameHi: 'धर्मी टेवा (शुभ व सुरक्षित कुंडली)',
      active: isDharmi,
      severity: 'supportive',
      meaningEn: isDharmi
        ? 'Jupiter sits cleanly in a pillar house, giving natural ethical protection — your honesty acts as your strongest shield.'
        : 'Your chart relies more on active effort and practical remedies than passive luck alone.',
      meaningHi: isDharmi
        ? 'बृहस्पति प्रमुख शुभ भाव में स्वच्छ स्थित है — आपका नैतिक आचरण और सत्यनिष्ठा आपकी सबसे बड़ी ढाल है।'
        : 'आपकी कुंडली में भाग्य से अधिक व्यावहारिक कर्म और नियमित उपायों से श्रेष्ठ परिणाम मिलते हैं।',
      goodEn: 'Difficulties dissolve smoothly when you stay truthful and avoid unethical shortcuts.',
      goodHi: 'सत्य, मर्यादा और बड़ों के सम्मान से बड़ी से बड़ी बाधा स्वतः शांत हो जाती है।',
      badEn: 'Breaking promises or disrespecting mentors weakens this natural protection quickly.',
      badHi: 'झूठे वादे या गुरुजनों की उपेक्षा करने पर यह सुरक्षा कवच कमजोर पड़ सकता है।',
      remedyEn: 'Apply saffron tilak on forehead and donate yellow sweets or books on Thursdays.',
      remedyHi: 'माथे पर केसर तिलक लगाएँ और गुरुवार को पीली मिठाई या पुस्तक का दान करें।',
    },
    {
      id: 'andha-teva',
      nameEn: 'Andha Teva (Career Blind-Spot Check)',
      nameHi: 'अंधा टेवा परीक्षण (दशम भाव विश्लेषण)',
      active: isAndha,
      severity: isAndha ? 'priority' : 'supportive',
      meaningEn: isAndha
        ? 'Conflicting planetary energies in the 10th house can cause temporary blind spots in career choices or trusting the wrong advisor.'
        : 'Clear — your 10th house does not carry the classical Andha Teva planetary clash.',
      meaningHi: isAndha
        ? 'दशम भाव में विरोधी ग्रहों के संयोग से कभी-कभी सही अवसर या सलाहकार चुनने में भ्रम हो सकता है।'
        : 'शुभ संकेत — आपकी कुंडली में दशम भाव का अंधा टेवा दोष नहीं बना है।',
      goodEn: 'When corrected, 10th house pressure converts into fierce determination and high career rank.',
      goodHi: 'उचित मार्गदर्शन और उपाय से यही दशम भाव दृढ़ संकल्प और उच्च पद प्रदान करता है।',
      badEn: 'Acting on rumors, impulsive career switches, or ignoring seasoned advice causes avoidable setbacks.',
      badHi: 'बिना जाँचे विश्वास करने या आवेश में नौकरी/व्यापार बदलने से हानि संभव है।',
      remedyEn: 'Serve visually impaired persons or donate food to 10 needy people on a Saturday; keep your work desk well-lit.',
      remedyHi: 'शनिवार को नेत्रहीन आश्रम या १० ज़रूरतमंदों को सात्त्विक भोजन कराएँ और कार्यस्थल पर पर्याप्त प्रकाश रखें।',
    },
    {
      id: 'ardh-andha-teva',
      nameEn: 'Ardh-Andha Teva (Sun in 4th House Check)',
      nameHi: 'अर्ध-अंधा टेवा (चतुर्थ सूर्य परीक्षण)',
      active: isArdhAndha,
      severity: isArdhAndha ? 'watch' : 'supportive',
      meaningEn: isArdhAndha
        ? 'Sun in the 4th house means daytime effort flourishes, while late-night decisions or anger at home drain peace.'
        : 'Clear — Sun is outside the 4th house, keeping daytime and evening clarity balanced.',
      meaningHi: isArdhAndha
        ? 'चतुर्थ भाव में सूर्य होने से दिन के समय लिए गए निर्णय फलते हैं, पर रात में क्रोध या बड़े निर्णय तनाव देते हैं।'
        : 'शुभ — सूर्य चतुर्थ भाव में न होने से अर्ध-अंधा योग सक्रिय नहीं है।',
      goodEn: 'Strong ancestral roots, property potential, and warm daytime productivity.',
      goodHi: 'पैतृक आधार मजबूत रहता है और दिन के उजाले में किए गए कार्य सफलता देते हैं।',
      badEn: 'Taking major financial or emotional decisions late at night leads to regret.',
      badHi: 'रात्रि में किए गए आर्थिक या भावनात्मक निर्णयों से पछतावा हो सकता है।',
      remedyEn: 'Keep eastern windows bright in the morning; avoid taking free electronics or iron items.',
      remedyHi: 'प्रातः घर की पूर्व दिशा की खिड़कियाँ खोलें और मुफ़्त में लोहा या इलेक्ट्रॉनिक वस्तु न लें।',
    },
    {
      id: 'bhagya-axis',
      nameEn: isLightAxis
        ? 'Open Lagna–Partner Axis (Self-Made Path)'
        : 'Bhagya & Karma Balance Check',
      nameHi: isLightAxis
        ? 'स्व-निर्मित लग्न-सप्तम अक्ष (स्वावलंबी पथ)'
        : 'भाग्य व कर्म संतुलन परीक्षण',
      active: isBhagyaTeva || isLightAxis,
      severity: 'supportive',
      meaningEn: isLightAxis
        ? 'Empty 1st and 7th houses mean you are not boxed in by rigid planetary friction — your daily habits directly shape health and marriage.'
        : 'Active 9th/10th house energy rewards steady mentorship, ethical work, and long-term skill building.',
      meaningHi: isLightAxis
        ? 'प्रथम व सप्तम भाव रिक्त होने से आप पर कठोर ग्रह टकराव नहीं है — आपकी दिनचर्या ही स्वास्थ्य और संबंधों को सँवारती है।'
        : 'नवम व दशम भाव की सक्रियता से गुरु-कृपा, ईमानदार कर्म और दीर्घकालिक कौशल में विशेष उन्नति मिलती है।',
      goodEn: 'High personal freedom to steer career and relationships through consistent positive habits.',
      goodHi: 'सकारात्मक आदतों और विनम्र संवाद से जीवन को अपनी इच्छानुसार दिशा देने की पूरी शक्ति है।',
      badEn: 'Waiting passively for miracles instead of taking the first step delays visible results.',
      badHi: 'केवल भाग्य के भरोसे बैठने से अवसर धीमे पड़ते हैं — पहला कदम स्वयं बढ़ाना ज़रूरी है।',
      remedyEn: 'Start every morning with Surya Arghya (water to rising Sun) and write 1 concrete daily goal.',
      remedyHi: 'प्रातः उगते सूर्य को जल अर्पित करें और प्रतिदिन का १ ठोस कर्म-लक्ष्य तय करें।',
    },
  ];
}

function detectSleepingPlanets(kundali: KundaliData): SleepingPlanetItem[] {
  const occupied = new Set(kundali.planets.map((p) => p.house));
  // Lal Kitab activator rules: planet awakens via specific friendly/aspect house or activator planet
  const activators: Record<
    PlanetKey,
    {
      checkHouses: number[];
      activatorEn: string;
      activatorHi: string;
      upayEn: string;
      upayHi: string;
    }
  > = {
    sun: {
      checkHouses: [1, 5, 9],
      activatorEn: 'Mars (Courage & Initiative)',
      activatorHi: 'मंगल (साहस व पहल)',
      upayEn: 'Offer water to rising Sun and eat a bite of jaggery before important meetings.',
      upayHi: 'उगते सूर्य को जल दें और महत्वपूर्ण मीटिंग से पहले थोड़ा गुड़ खाकर पानी पिएँ।',
    },
    moon: {
      checkHouses: [4, 2, 7],
      activatorEn: 'Jupiter (Wisdom & Elders)',
      activatorHi: 'बृहस्पति (विवेक व बड़े-बुजुर्ग)',
      upayEn: 'Drink water in a silver tumbler and seek blessings from mother or elder women.',
      upayHi: 'चाँदी के पात्र में जल पिएँ और माता या वृद्ध स्त्रियों का आशीर्वाद लें।',
    },
    mars: {
      checkHouses: [3, 8, 10],
      activatorEn: 'Sun (Discipline & Clarity)',
      activatorHi: 'सूर्य (अनुशासन व स्पष्टता)',
      upayEn: 'Share sweet bread/biscuits with dogs or birds on Tuesday mornings.',
      upayHi: 'मंगलवार प्रातः कुत्तों या पक्षियों को मीठी रोटी/बिस्किट खिलाएँ।',
    },
    mercury: {
      checkHouses: [7, 6, 1],
      activatorEn: 'Moon (Calm Mind & Empathy)',
      activatorHi: 'चन्द्र (शांत मन व सौम्यता)',
      upayEn: 'Feed soaked green moong to birds on Wednesday and gift sweets to sisters/young girls.',
      upayHi: 'बुधवार को भीगी हरी मूँग पक्षियों को डालें और बहन/कन्याओं को मीठा भेंट करें।',
    },
    jupiter: {
      checkHouses: [2, 5, 9, 11],
      activatorEn: 'Sun & Moon (Respect & Peace)',
      activatorHi: 'सूर्य व चन्द्र (सम्मान व शांति)',
      upayEn: 'Apply saffron/turmeric tilak daily and water a Peepal tree on Thursdays.',
      upayHi: 'प्रतिदिन केसर-हल्दी तिलक लगाएँ और गुरुवार को पीपल के वृक्ष को जल अर्पित करें।',
    },
    venus: {
      checkHouses: [7, 2, 12],
      activatorEn: 'Mercury (Clean Speech & Care)',
      activatorHi: 'बुध (मधुर संवाद व व्यवस्था)',
      upayEn: 'Offer the first meal chapati to a cow and keep bedroom fresh, tidy, and pleasant.',
      upayHi: 'भोजन की पहली रोटी गाय को दें और शयनकक्ष स्वच्छ व सुगंधित रखें।',
    },
    saturn: {
      checkHouses: [8, 10, 11],
      activatorEn: 'Venus & Mars (Service & Action)',
      activatorHi: 'शुक्र व मंगल (सेवा व कर्मठता)',
      upayEn: 'Light a mustard oil diya under Peepal on Saturday dusk and help a hardworking laborer.',
      upayHi: 'शनिवार संध्या पीपल के नीचे सरसों तेल का दीपक जलाएँ और श्रमजीवी की सहायता करें।',
    },
    rahu: {
      checkHouses: [3, 6, 12],
      activatorEn: 'Mars (Grounded Routine)',
      activatorHi: 'मंगल (संतुलित दिनचर्या)',
      upayEn: 'Eat sitting inside the kitchen and clear broken electronics or junk from the rooftop.',
      upayHi: 'रसोई में बैठकर भोजन करें और घर की छत से कबाड़ व बंद इलेक्ट्रॉनिक सामान हटाएँ।',
    },
    ketu: {
      checkHouses: [6, 9, 12],
      activatorEn: 'Jupiter (Spiritual Clarity)',
      activatorHi: 'बृहस्पति (आध्यात्मिक विवेक)',
      upayEn: 'Feed a two-colored street dog regularly and practice 5 minutes of silent morning gratitude.',
      upayHi: 'नियमित रूप से दो-रंगे कुत्ते को भोजन दें और प्रातः ५ मिनट शांत कृतज्ञता ध्यान करें।',
    },
  };

  // Lal Kitab concept: a planet is "sleeping" (Soya) if no other planet aspects it via Lal Kitab aspect or sits in its own activating houses while it sits isolated in a weak/dusthana house
  return kundali.planets.map((p) => {
    const rule = activators[p.key];
    const hasSupportInKeyHouses = rule.checkHouses.some((h) => occupied.has(h) && h !== p.house);
    const isIsolated =
      kundali.planets.filter((other) => other.house === p.house).length === 1;
    const isSleeping =
      isIsolated &&
      !hasSupportInKeyHouses &&
      (p.dignity === 'enemy' || p.dignity === 'debilitated' || [6, 8, 12].includes(p.house));

    return {
      planet: p,
      isSleeping,
      activatorPlanetEn: rule.activatorEn,
      activatorPlanetHi: rule.activatorHi,
      reasonEn: isSleeping
        ? `${PLANET_NAMES_EN[p.key]} sits solo in House ${p.house} without direct support in its pillar houses — its potential stays dormant until awakened.`
        : `${PLANET_NAMES_EN[p.key]} is awake and actively delivering results from House ${p.house}.`,
      reasonHi: isSleeping
        ? `${p.nameHi} भाव ${p.house} में अकेला व सहायक ग्रहों से दूर स्थित है — सही उपाय से जगाने पर इसके शुभ फल खुलते हैं।`
        : `${p.nameHi} भाव ${p.house} में जाग्रत अवस्था में सक्रिय रूप से फल दे रहा है।`,
      awakeningUpaayEn: rule.upayEn,
      awakeningUpaayHi: rule.upayHi,
    };
  });
}

function build35YearCycle(runningAge: number): {
  items: LalKitab35YearCycleItem[];
  active: LalKitab35YearCycleItem;
} {
  const posInCycle = ((Math.max(1, runningAge) - 1) % 35) + 1;
  const defs: {
    key: PlanetKey;
    years: number;
    themeEn: string;
    themeHi: string;
  }[] = [
    { key: 'saturn', years: 6, themeEn: 'Foundation, Discipline & Karmic Structure', themeHi: 'आधार निर्माण, अनुशासन व कर्म-स्थिरता' },
    { key: 'rahu', years: 6, themeEn: 'Ambition, Exploration & Breaking Old Limits', themeHi: 'महत्वाकांक्षा, नए प्रयोग व विस्तार' },
    { key: 'ketu', years: 3, themeEn: 'Inner Clarity, Detachment & Skill Refinement', themeHi: 'अंतर्दृष्टि, विवेक व कौशल निखार' },
    { key: 'jupiter', years: 6, themeEn: 'Wisdom, Expansion, Family & Wealth Growth', themeHi: 'ज्ञान, समृद्धि, परिवार व भाग्योदय' },
    { key: 'sun', years: 2, themeEn: 'Authority, Visibility & Leadership Peak', themeHi: 'नेतृत्व, मान-सम्मान व तेजस्विता' },
    { key: 'moon', years: 1, themeEn: 'Emotional Reset, Home Peace & Cashflow Shift', themeHi: 'मनःशांति, गृह-सुख व आर्थिक प्रवाह' },
    { key: 'venus', years: 3, themeEn: 'Harmony, Comfort, Partnerships & Creativity', themeHi: 'दांपत्य मधुरता, सुख-साधन व कला' },
    { key: 'mars', years: 6, themeEn: 'Bold Action, Property & Courageous Building', themeHi: 'साहस, भूमि-संपत्ति व तीव्र क्रियान्वयन' },
    { key: 'mercury', years: 2, themeEn: 'Trade, Communication, Contracts & Wit', themeHi: 'व्यापार, संवाद, दस्तावेज़ व बुद्धि-लाभ' },
  ];

  let cursor = 1;
  const items: LalKitab35YearCycleItem[] = defs.map((d) => {
    const start = cursor;
    const end = cursor + d.years - 1;
    cursor = end + 1;
    const isCurrent = posInCycle >= start && posInCycle <= end;
    const spec = LAL_KITAB_PLANET_SHORT[d.key];
    return {
      planetKey: d.key,
      planetEn: PLANET_NAMES_EN[d.key],
      planetHi: PLANET_NAMES_HI[d.key],
      durationYears: d.years,
      startYearInCycle: start,
      endYearInCycle: end,
      isCurrent,
      lifeThemeEn: d.themeEn,
      lifeThemeHi: d.themeHi,
      goodEn: spec.goodEn,
      goodHi: spec.goodEn, // localized below via base report when needed
      badEn: spec.badEn,
      badHi: spec.badEn,
      remedyEn: spec.lkRemedyEn,
      remedyHi: spec.lkRemedyHi,
    };
  });

  const active = items.find((i) => i.isCurrent) ?? items[0];
  return { items, active };
}

function buildExtended9Rins(
  kundali: KundaliData,
  baseReport: LalKitabAndEasternReport
): ExtendedLalKitabRin[] {
  const byKey = new Map<PlanetKey, KundaliPlanetPosition>();
  for (const p of kundali.planets) byKey.set(p.key, p);

  const jup = byKey.get('jupiter');
  const ven = byKey.get('venus');
  const sat = byKey.get('saturn');
  const rahu = byKey.get('rahu');
  const ketu = byKey.get('ketu');
  const mars = byKey.get('mars');
  const moon = byKey.get('moon');

  const baseEnNames: Record<string, { en: string; lifeEn: string; goodEn: string; badEn: string; remEn: string }> = {
    'pitra-rin': {
      en: 'Pitra Rin (Ancestral & Lineage Debt)',
      lifeEn: 'Shows whether family traditions and elder blessings flow smoothly or face sudden last-minute hurdles.',
      goodEn: 'Ancestral goodwill and elders’ advice protect your reputation naturally.',
      badEn: 'Last-minute delays in important work or family property disputes.',
      remEn: 'Collect equal small coins from all family members and donate to a temple or feed elders on Amavasya.',
    },
    'matri-rin': {
      en: 'Matri Rin (Mother & Home Peace Debt)',
      lifeEn: 'Reflects emotional comfort at home, mother’s wellbeing, and inner peace.',
      goodEn: 'Home feels peaceful and nurturing; emotional recovery is quick.',
      badEn: 'Restlessness at home, property delays, or worry regarding mother’s comfort.',
      remEn: 'Collect equal silver/coins from family members and immerse in flowing water or offer sweets to mother with gratitude.',
    },
    'swayam-rin': {
      en: 'Swayam Rin (Self-Discipline & Wisdom Debt)',
      lifeEn: 'Measures how well your own past choices support current education, creativity, and judgment.',
      goodEn: 'Clear thinking and steady self-reliance lead to reliable growth.',
      badEn: 'Hasty risks or breaking personal promises create avoidable setbacks.',
      remEn: 'Host or contribute to Sattvic food charity (Anna-Daan) with family participation and write a clear morning promise.',
    },
    'stri-rin': {
      en: 'Stri Rin (Spouse & Griha-Lakshmi Debt)',
      lifeEn: 'Governs warmth in marriage, respect for women at home, and household prosperity.',
      goodEn: 'Spouse harmony and steady household abundance stay protected.',
      badEn: 'Tension on auspicious family occasions or prosperity feeling stalled.',
      remEn: 'Respect all women in the family, donate green fodder to a Gaushala on Fridays, and gift something sweet to your spouse.',
    },
    'sambandhi-rin': {
      en: 'Sambandhi Rin (Relatives & Siblings Debt)',
      lifeEn: 'Reflects reliability of siblings, extended relatives, and close teammates.',
      goodEn: 'Siblings and friends stand by you reliably in times of need.',
      badEn: 'Misunderstandings with relatives or lack of support during crucial milestones.',
      remEn: 'Collect equal small contributions from family and donate medicine or warm blankets to a charitable clinic.',
    },
  };

  const baseMapped: ExtendedLalKitabRin[] = baseReport.rins.map((r) => {
    const meta = baseEnNames[r.id] ?? {
      en: r.nameHi,
      lifeEn: r.triggerDetailHi,
      goodEn: r.goodIfClearHi,
      badEn: r.badIfPresentHi,
      remEn: r.homeRemedyHi,
    };
    return {
      id: r.id,
      nameEn: meta.en,
      nameHi: r.nameHi,
      present: r.present,
      triggerEn: r.present
        ? `Active from natal placement — ${r.triggerDetailHi}`
        : 'Not active in your birth chart.',
      triggerHi: r.triggerDetailHi,
      lifeImpactEn: meta.lifeEn,
      lifeImpactHi: r.behaviourSignHi,
      goodIfClearEn: meta.goodEn,
      goodIfClearHi: r.goodIfClearHi,
      badIfPresentEn: meta.badEn,
      badIfPresentHi: r.badIfPresentHi,
      remedyEn: meta.remEn,
      remedyHi: r.homeRemedyHi,
    };
  });

  // 4 Additional Classical Lal Kitab Rins -> Total 9 Rins
  const devRinPresent = Boolean(jup && [6, 7, 10].includes(jup.house)) || Boolean(rahu && rahu.house === 9);
  const kudratiRinPresent = Boolean(sat && [5, 10, 11].includes(sat.house) && (moon?.house === 6 || moon?.house === 12));
  const buzurgRinPresent = Boolean((mars && mars.house === 12) || (ketu && ketu.house === 10));
  const jalPashuRinPresent = Boolean((moon && [6, 8].includes(moon.house)) || (ven && ven.house === 6));

  const extraFour: ExtendedLalKitabRin[] = [
    {
      id: 'dev-rin',
      nameEn: 'Dev / Guru Rin (Spiritual & Mentor Debt)',
      nameHi: 'देव / गुरु ऋण (धार्मिक व गुरु-परंपरा ऋण)',
      present: devRinPresent,
      triggerEn: devRinPresent
        ? `Jupiter in H${jup?.house ?? '?'} or Rahu in 9th activates Guru/Dev Rin check.`
        : 'Clear — Jupiter and 9th house remain free from Dev Rin pressure.',
      triggerHi: devRinPresent
        ? `बृहस्पति (भाव ${jup?.house ?? '?'}) या नवम राहु के कारण देव/गुरु ऋण का संकेत है।`
        : 'शुभ — देव/गुरु ऋण सक्रिय नहीं है।',
      lifeImpactEn: 'Affects faith, mentor guidance, and timely breakthroughs when effort hits a wall.',
      lifeImpactHi: 'सही समय पर योग्य गुरु/मार्गदर्शक मिलना और धर्म-कर्म से मन की स्थिरता तय करता है।',
      goodIfClearEn: 'Right mentors and ethical luck show up naturally at turning points.',
      goodIfClearHi: 'जीवन के मोड़ पर योग्य मार्गदर्शक और सात्त्विक भाग्य स्वतः साथ देते हैं।',
      badIfPresentEn: 'Feeling cynical about guidance or delays in higher recognition/education.',
      badIfPresentHi: 'अनावश्यक संदेह, मार्गदर्शन की कमी या उच्च शिक्षा/मान-सम्मान में विलंब संभव है।',
      remedyEn: 'Contribute to a temple, school, or library and offer yellow chana dal on Thursday mornings.',
      remedyHi: 'मंदिर, पाठशाला या पुस्तकालय में सहयोग करें और गुरुवार प्रातः चने की दाल अर्पित करें।',
    },
    {
      id: 'kudrati-rin',
      nameEn: 'Kudrati Rin (Nature & Environment Debt)',
      nameHi: 'कुदरती ऋण (प्रकृति व पर्यावरण संतुलन ऋण)',
      present: kudratiRinPresent,
      triggerEn: kudratiRinPresent
        ? 'Saturn–Moon house balance signals sensitivity to home environment and nature care.'
        : 'Clear — harmonious natural rhythm.',
      triggerHi: kudratiRinPresent
        ? 'शनि-चन्द्र भाव संतुलन प्रकृति व घर की स्वच्छता के प्रति विशेष जागरूकता दर्शाता है।'
        : 'शुभ — कुदरती ऋण सक्रिय नहीं है।',
      lifeImpactEn: 'Links personal peace to living cleanly, planting trees, and avoiding waste.',
      lifeImpactHi: 'घर की स्वच्छता, वृक्षारोपण और संसाधनों के सदुपयोग से भाग्य की स्थिरता जुड़ती है।',
      goodIfClearEn: 'Strong physical resilience and grounded calm in changing environments.',
      goodIfClearHi: 'बदलती परिस्थितियों में भी शारीरिक ऊर्जा और आंतरिक शांति बनी रहती है।',
      badIfPresentEn: 'Unexplained fatigue or recurring minor maintenance issues at home/work.',
      badIfPresentHi: 'अकारण थकान या घर-कार्यस्थल में बार-बार छोटी मरम्मत/अवरोध आ सकते हैं।',
      remedyEn: 'Plant and water a Peepal, Neem, or Tulsi sapling and avoid wasting food or water.',
      remedyHi: 'पीपल, नीम या तुलसी का पौधा लगाकर सेवा करें तथा अन्न व जल की बर्बादी पूर्णतः रोकें।',
    },
    {
      id: 'buzurg-rin',
      nameEn: 'Buzurg / Seva Rin (Elders & Helpers Debt)',
      nameHi: 'बुजुर्ग व सेवा ऋण (वरिष्ठ व सहयोगी ऋण)',
      present: buzurgRinPresent,
      triggerEn: buzurgRinPresent
        ? 'Mars in 12th or Ketu in 10th invites conscious humility toward seniors and support staff.'
        : 'Clear — respectful elder and team equations.',
      triggerHi: buzurgRinPresent
        ? 'द्वादश मंगल या दशम केतु वरिष्ठों व सहयोगियों के प्रति विनम्र सेवा का संकेत देता है।'
        : 'शुभ — बुजुर्ग/सेवा ऋण सक्रिय नहीं है।',
      lifeImpactEn: 'Influences how smoothly bosses, elders, and domestic/office staff support your goals.',
      lifeImpactHi: 'वरिष्ठ अधिकारियों, बुजुर्गों और अधीनस्थ कर्मचारियों के सहयोग को प्रभावित करता है।',
      goodIfClearEn: 'Team members and seniors trust you and back your initiatives willingly.',
      goodIfClearHi: 'वरिष्ठजन और टीम के सदस्य आप पर भरोसा करते हैं और खुले मन से सहयोग देते हैं।',
      badIfPresentEn: 'Sudden friction with bosses, helpers quitting abruptly, or credit going elsewhere.',
      badIfPresentHi: 'अधिकारियों से अनबन या सहयोगियों से अपेक्षित साथ न मिल पाने की स्थिति बन सकती है।',
      remedyEn: 'Feed stray dogs kindly and give warm respect + fair appreciation to helpers and elders.',
      remedyHi: 'गली के कुत्तों को नियमित भोजन दें तथा बुजुर्गों व सहायकों का सम्मानपूर्वक आभार व्यक्त करें।',
    },
    {
      id: 'jal-pashu-rin',
      nameEn: 'Jal & Jeev Daya Rin (Water & Animal Compassion Debt)',
      nameHi: 'जल व जीव-दया ऋण (करुणा व प्रकृति सेवा)',
      present: jalPashuRinPresent,
      triggerEn: jalPashuRinPresent
        ? 'Moon in 6th/8th or Venus in 6th highlights water conservation and animal kindness.'
        : 'Clear — gentle emotional and compassionate flow.',
      triggerHi: jalPashuRinPresent
        ? 'षष्ठ/अष्टम चन्द्र या षष्ठ शुक्र जल-संरक्षण व जीव-दया द्वारा भाग्य-उन्नति दर्शाता है।'
        : 'शुभ — जल व जीव-दया ऋण सक्रिय नहीं है।',
      lifeImpactEn: 'Directly stabilizes cashflow, emotional softness, and household harmony.',
      lifeImpactHi: 'सीधे तौर पर धन-प्रवाह, मानसिक कोमलता और पारिवारिक स्नेह को स्थिर करता है।',
      goodIfClearEn: 'Smooth liquid finances and warm empathy across friendships and family.',
      goodIfClearHi: 'तरल धन का प्रवाह सहज रहता है और रिश्तों में मधुरता बनी रहती है।',
      badIfPresentEn: 'Sudden emotional drain or unexpected household/health expenses.',
      badIfPresentHi: 'अचानक भावनात्मक थकान या अनपेक्षित घरेलू/स्वास्थ्य व्यय बढ़ सकते हैं।',
      remedyEn: 'Keep a clean water bowl for birds outside daily and feed a cow or fish whenever possible.',
      remedyHi: 'प्रतिदिन पक्षियों के लिए स्वच्छ जल रखें और यथासंभव गाय या मछलियों को भोजन दें।',
    },
  ];

  return [...baseMapped, ...extraFour];
}

function analyzeLalKitabSpecialDrishtis(kundali: KundaliData): LalKitabHouseDrishtiLink[] {
  // Classical Lal Kitab House-to-House Drishti pairs
  const pairs: [number, number][] = [
    [1, 7],
    [2, 6],
    [3, 9],
    [3, 11],
    [4, 10],
    [5, 9],
    [8, 2],
    [9, 3],
    [10, 4],
  ];

  const links: LalKitabHouseDrishtiLink[] = [];
  for (const [fromH, toH] of pairs) {
    const fromP = kundali.planets.filter((p) => p.house === fromH);
    const toP = kundali.planets.filter((p) => p.house === toH);
    if (fromP.length === 0) continue;

    const hasHard = fromP.some((p) => ['saturn', 'rahu', 'ketu', 'mars'].includes(p.key));
    const hasSoft = fromP.some((p) => ['jupiter', 'venus', 'moon', 'mercury'].includes(p.key));
    const relation: 'supportive' | 'friction' | 'mixed' =
      hasSoft && !hasHard ? 'supportive' : hasHard && !hasSoft ? 'friction' : 'mixed';

    const leadPlanet = fromP[0];
    const spec = LAL_KITAB_PLANET_SHORT[leadPlanet.key];

    links.push({
      fromHouse: fromH,
      toHouse: toH,
      fromPlanetsEn: fromP.map((p) => PLANET_NAMES_EN[p.key]).join(', '),
      fromPlanetsHi: fromP.map((p) => p.nameHi).join(', '),
      toPlanetsEn: toP.length > 0 ? toP.map((p) => PLANET_NAMES_EN[p.key]).join(', ') : 'Open House',
      toPlanetsHi: toP.length > 0 ? toP.map((p) => p.nameHi).join(', ') : 'रिक्त भाव',
      relation,
      laymanEffectEn:
        relation === 'supportive'
          ? `Your House ${fromH} (${fromP.map((p) => PLANET_NAMES_EN[p.key]).join('/')}) sends warm support directly to House ${toH} (${HOUSE_DOMAINS_EN[toH]}).`
          : relation === 'friction'
            ? `House ${fromH} (${fromP.map((p) => PLANET_NAMES_EN[p.key]).join('/')}) puts testing pressure on House ${toH} (${HOUSE_DOMAINS_EN[toH]}) — patience and calm rules turn this into mastery.`
            : `House ${fromH} actively stimulates House ${toH} (${HOUSE_DOMAINS_EN[toH]}) with mixed results depending on your daily habits.`,
      laymanEffectHi:
        relation === 'supportive'
          ? `भाव ${fromH} (${fromP.map((p) => p.nameHi).join('/')}) की शुभ लाल किताब दृष्टि भाव ${toH} (${HOUSE_DOMAINS_HI[toH]}) को सीधा बल देती है।`
          : relation === 'friction'
            ? `भाव ${fromH} (${fromP.map((p) => p.nameHi).join('/')}) की दृष्टि भाव ${toH} (${HOUSE_DOMAINS_HI[toH]}) पर परीक्षा व श्रम बढ़ाती है — धैर्य व उपाय से यही शक्ति बनती है।`
            : `भाव ${fromH} की दृष्टि भाव ${toH} (${HOUSE_DOMAINS_HI[toH]}) को सक्रिय करती है — संतुलित व्यवहार से श्रेष्ठ परिणाम मिलेंगे।`,
      remedyEn: spec.lkRemedyEn,
      remedyHi: spec.lkRemedyHi,
    });
  }
  return links.slice(0, 6);
}

function analyzeMasnuiConjunctions(kundali: KundaliData): MasnuiConjunctionItem[] {
  const byHouse = new Map<number, KundaliPlanetPosition[]>();
  for (const p of kundali.planets) {
    const list = byHouse.get(p.house) ?? [];
    list.push(p);
    byHouse.set(p.house, list);
  }

  const results: MasnuiConjunctionItem[] = [];
  byHouse.forEach((list, house) => {
    if (list.length < 2) return;
    const keys = new Set(list.map((p) => p.key));
    const namesEn = list.map((p) => PLANET_NAMES_EN[p.key]).join(' + ');
    const namesHi = list.map((p) => p.nameHi).join(' + ');

    let createsEn = 'Combined Planetary Synergy';
    let createsHi = 'संयुक्त ग्रह प्रभाव';
    let verdict: 'good' | 'mixed' | 'caution' = 'mixed';
    let lifeStoryEn = `Multiple planets work together in House ${house} (${HOUSE_DOMAINS_EN[house]}), making this life area unusually active and eventful.`;
    let lifeStoryHi = `भाव ${house} (${HOUSE_DOMAINS_HI[house]}) में एक से अधिक ग्रह साथ होने से यह क्षेत्र जीवन में विशेष सक्रिय रहता है।`;
    let goodEn = `High focus, versatility, and multiple talents focused on ${HOUSE_DOMAINS_EN[house].toLowerCase()}.`;
    let goodHi = `${HOUSE_DOMAINS_HI[house]} में बहुमुखी प्रतिभा और सक्रिय अवसर मिलते हैं।`;
    let badEn = 'Competing urges can create occasional overthinking or tug-of-war in priorities.';
    let badHi = 'एक साथ कई इच्छाएँ होने पर कभी-कभी निर्णय में दुविधा हो सकती है।';
    let remedyEn = LAL_KITAB_PLANET_SHORT[list[0].key].lkRemedyEn;
    let remedyHi = LAL_KITAB_PLANET_SHORT[list[0].key].lkRemedyHi;

    if (keys.has('sun') && keys.has('mercury')) {
      createsEn = 'Mangal Nek (Benefic Courage & Sharp Intellect)';
      createsHi = 'मंगल नेक (सूर्य+बुध = शुद्ध पराक्रम व तीक्ष्ण बुद्धि)';
      verdict = 'good';
      lifeStoryEn = `In Lal Kitab, Sun + Mercury in House ${house} creates Mangal Nek — combining confidence with quick business wit.`;
      lifeStoryHi = `लाल किताब अनुसार भाव ${house} में सूर्य + बुध मिलकर “मंगल नेक” बनाते हैं — आत्मविश्वास और चतुर बुद्धि का दुर्लभ संगम।`;
      goodEn = 'Strong speaking presence, financial smarts, and earned respect without harshness.';
      goodHi = 'प्रभावशाली वाणी, व्यापारिक सूझबूझ और बिना कठोरता के उच्च सम्मान मिलता है।';
      badEn = 'Avoid arrogant speech or over-promising when excited.';
      badHi = 'उत्साह में आकर बड़े दावे या कठोर वाणी से बचना हितकर रहेगा।';
      remedyEn = 'Feed green moong to birds on Wednesday and sip water after jaggery before important deals.';
      remedyHi = 'बुधवार को हरी मूँग पक्षियों को डालें और बड़े कार्य से पहले गुड़-जल ग्रहण करें।';
    } else if (keys.has('moon') && keys.has('mars')) {
      createsEn = 'Chandra–Mangal Wealth & Emotional Courage';
      createsHi = 'चन्द्र-मंगल लक्ष्मी योग (मन व साहस का मेल)';
      verdict = 'good';
      lifeStoryEn = `Moon + Mars in House ${house} blends emotional empathy with financial drive — self-earned wealth grows steadily.`;
      lifeStoryHi = `भाव ${house} में चन्द्र + मंगल का संयोग स्व-अर्जित धन, साहस और परिवार की रक्षा करने की प्रबल शक्ति देता है।`;
      goodEn = 'Strong earning drive, quick bounce-back from setbacks, and solid property potential.';
      goodHi = 'धन कमाने की व्यावहारिक क्षमता, संकट से शीघ्र उबरना और संपत्ति लाभ।';
      badEn = 'Mood-driven anger or impatience with family members when tired.';
      badHi = 'थकान में भावुक क्रोध या परिवार पर अधीरता दिखाने से बचें।';
      remedyEn = 'Keep pure honey in a silver or glass jar at home and respect your mother warmly.';
      remedyHi = 'घर में शुद्ध शहद स्वच्छ पात्र में रखें और माता का नियमित आशीर्वाद लें।';
    } else if (keys.has('sun') && keys.has('saturn')) {
      createsEn = 'Masnui Shukra / Rahu Friction (Authority vs Patience)';
      createsHi = 'मसनूई राहु-शुक्र प्रभाव (सूर्य+शनि संघर्ष-विजय)';
      verdict = 'caution';
      lifeStoryEn = `Sun + Saturn in House ${house} brings classic push-pull between wanting fast recognition and Saturn’s slow mastery.`;
      lifeStoryHi = `भाव ${house} में सूर्य + शनि शीघ्र सफलता की चाह और धैर्यपूर्ण तपस्या के बीच संतुलन सिखाते हैं।`;
      goodEn = 'Once disciplined, you build unbreakable career authority and resilience.';
      goodHi = 'धैर्य व ईमानदारी अपनाने पर अडिग पद और दीर्घकालिक प्रतिष्ठा बनती है।';
      badEn = 'Friction with father/bosses, marriage stress if ego enters, or delayed recognition.';
      badHi = 'पिता या वरिष्ठों से वैचारिक मतभेद और श्रेय मिलने में विलंब संभव है।';
      remedyEn = 'Serve elders with patience, avoid ego arguments at home, and feed crows or needy workers on Saturdays.';
      remedyHi = 'शनिवार को कौवों या श्रमिकों को भोजन दें और पिता/वरिष्ठों से विनम्र संवाद रखें।';
    } else if (keys.has('saturn') && keys.has('venus')) {
      createsEn = 'Masnui High Rahu / Ketu (Luxury + Discipline)';
      createsHi = 'मसनूई उच्च केतु/राहु (शनि+शुक्र कर्म व वैभव)';
      verdict = 'mixed';
      lifeStoryEn = `Saturn + Venus in House ${house} gives refined taste and enduring comfort when relationships stay loyal and clean.`;
      lifeStoryHi = `भाव ${house} में शनि + शुक्र निष्ठा और अनुशासन रखने पर स्थायी वैभव और कलात्मक समृद्धि देते हैं।`;
      goodEn = 'Long-lasting wealth, elegant assets, and disciplined artistic or business success.';
      goodHi = 'स्थायी संपत्ति, सुरुचिपूर्ण जीवनशैली और व्यापार में दीर्घकालिक स्थिरता।';
      badEn = 'Clutter, unfaithfulness, or laziness quickly drains Venusian harmony.';
      badHi = 'आलस्य, अव्यवस्था या रिश्तों में अविश्वास से समृद्धि घट सकती है।';
      remedyEn = 'Feed first chapati to a cow daily and keep shoes/bedroom meticulously tidy.';
      remedyHi = 'पहली रोटी गाय को दें तथा घर व शयनकक्ष को अत्यंत स्वच्छ रखें।';
    } else if (keys.has('jupiter') && (keys.has('rahu') || keys.has('ketu'))) {
      createsEn = 'Guru–Chandal / Spiritual Breakthrough Blend';
      createsHi = 'गुरु + राहु/केतु (नवाचार व आध्यात्मिक परीक्षा)';
      verdict = 'caution';
      lifeStoryEn = `Jupiter paired with a Lunar Node in House ${house} gives brilliant unconventional thinking, yet requires ethical anchors.`;
      lifeStoryHi = `भाव ${house} में गुरु के साथ राहु/केतु लीक से हटकर अद्भुत सूझबूझ देता है, पर नैतिक धैर्य आवश्यक रखता है।`;
      goodEn = 'Original ideas, strong modern/global vision, and sharp intuitive insight.';
      goodHi = 'मौलिक विचार, आधुनिक/विदेश क्षेत्र में सफलता और सूक्ष्म अंतर्दृष्टि।';
      badEn = 'Sudden doubts, ignoring wise mentors, or restless decision-making.';
      badHi = 'अकारण भ्रम, बड़ों की सलाह अनसुनी करना या जल्दबाज़ी में निर्णय लेना।';
      remedyEn = 'Apply daily saffron tilak on forehead and eat at least one quiet meal in the kitchen.';
      remedyHi = 'प्रतिदिन केसर तिलक लगाएँ और रसोई में शांत बैठकर भोजन करें।';
    }

    results.push({
      id: `masnui_h${house}`,
      house,
      planetsEn: namesEn,
      planetsHi: namesHi,
      createsEn,
      createsHi,
      verdict,
      lifeStoryEn,
      lifeStoryHi,
      goodEn,
      goodHi,
      badEn,
      badHi,
      remedyEn,
      remedyHi,
    });
  });

  return results;
}

function buildDonationCautions(baseReport: LalKitabAndEasternReport): LalKitabDonationCaution[] {
  return baseReport.planets.map((evalItem) => {
    const key = evalItem.planet.key;
    const spec = LAL_KITAB_PLANET_SHORT[key];
    if (evalItem.verdict === 'good') {
      return {
        planetKey: key,
        planetEn: PLANET_NAMES_EN[key],
        planetHi: evalItem.planet.nameHi,
        house: evalItem.planet.house,
        status: 'do-not-donate',
        ruleTitleEn: 'Strong (Nek) — Do NOT Donate Its Core Items',
        ruleTitleHi: 'नेक (प्रबल) ग्रह — इसकी वस्तुएँ दान न करें',
        itemsEn: spec.itemsEn,
        itemsHi: spec.itemsHi,
        whyEn: `In Lal Kitab, donating items of a strong benefic planet (${PLANET_NAMES_EN[key]} in H${evalItem.planet.house}) reduces its own blessings. Instead, respect and use them gracefully.`,
        whyHi: `लाल किताब नियम: शुभ/नेक ग्रह (${evalItem.planet.nameHi}, भाव ${evalItem.planet.house}) की वस्तुएँ दान करने से उसका बल घटता है — इन्हें सम्मानपूर्वक स्वयं उपयोग करें।`,
      };
    }
    if (evalItem.verdict === 'challenging') {
      return {
        planetKey: key,
        planetEn: PLANET_NAMES_EN[key],
        planetHi: evalItem.planet.nameHi,
        house: evalItem.planet.house,
        status: 'safe-to-donate',
        ruleTitleEn: 'Challenging (Bad) — Safe & Helpful to Donate',
        ruleTitleHi: 'कमजोर/बद ग्रह — इनकी वस्तुओं का सात्त्विक दान शुभ',
        itemsEn: spec.itemsEn,
        itemsHi: spec.itemsHi,
        whyEn: `Donating ${PLANET_NAMES_EN[key]}’s items gently in daytime reduces friction from House ${evalItem.planet.house}. Never accept these items free from strangers.`,
        whyHi: `दिन के उजाले में ${evalItem.planet.nameHi} से जुड़ी वस्तुओं का शांत दान भाव ${evalItem.planet.house} के अवरोध घटाता है; इन्हें मुफ़्त न लें।`,
      };
    }
    return {
      planetKey: key,
      planetEn: PLANET_NAMES_EN[key],
      planetHi: evalItem.planet.nameHi,
      house: evalItem.planet.house,
      status: 'do-not-accept-free',
      ruleTitleEn: 'Mixed — Avoid Accepting Free Gifts of This Planet',
      ruleTitleHi: 'मिश्रित ग्रह — इनकी वस्तुएँ मुफ़्त में लेने से बचें',
      itemsEn: spec.itemsEn,
      itemsHi: spec.itemsHi,
      whyEn: `Keep ${PLANET_NAMES_EN[key]} balanced through clean daily habits rather than heavy donations; avoid free second-hand items linked to it.`,
      whyHi: `इस ग्रह को बड़े दान के बजाय स्वच्छ दैनिक व्यवहार से संतुलित रखें और इससे जुड़ी मुफ़्त वस्तुएँ स्वीकार न करें।`,
    };
  });
}

function buildHouseholdAuditItems(baseReport: LalKitabAndEasternReport): LalKitabHomeAuditItem[] {
  const verdictByKey = new Map<PlanetKey, LalKitabVerdict>();
  for (const p of baseReport.planets) verdictByKey.set(p.planet.key, p.verdict);

  const mapPriority = (k: PlanetKey): 'high' | 'medium' | 'good' => {
    const v = verdictByKey.get(k);
    if (v === 'challenging') return 'high';
    if (v === 'mixed') return 'medium';
    return 'good';
  };

  return [
    {
      id: 'home_kitchen',
      roomEn: 'Kitchen & Dining',
      roomHi: 'रसोई एवं भोजन स्थान',
      planetKey: 'rahu',
      planetEn: 'Rahu & Mars',
      planetHi: 'राहु व मंगल',
      priority: mapPriority('rahu'),
      keepEn: 'Eat at least one calm meal inside the kitchen; keep pure honey and fennel seeds neatly stored.',
      keepHi: 'रसोई में बैठकर शांत भोजन करें; शुद्ध शहद व सौंफ स्वच्छ डिब्बे में रखें।',
      avoidEn: 'Never leave unwashed utensils overnight or rusted iron knives lying scattered.',
      avoidHi: 'रात में जूठे बर्तन न छोड़ें और जंग लगे लोहे या टूटे बर्तन रसोई में न रखें।',
      whyEn: 'Lal Kitab links kitchen discipline directly to Rahu calm and steady household earnings.',
      whyHi: 'लाल किताब अनुसार रसोई की स्वच्छता सीधे राहु-शांति और घर की बरकत से जुड़ी है।',
    },
    {
      id: 'home_northeast',
      roomEn: 'North-East & Water Taps',
      roomHi: 'ईशान कोण एवं जल स्रोत',
      planetKey: 'moon',
      planetEn: 'Moon & Jupiter',
      planetHi: 'चन्द्र व बृहस्पति',
      priority: mapPriority('moon'),
      keepEn: 'Keep a clean glass bottle of rainwater/Ganga Jal and bright, light clutter-free space.',
      keepHi: 'काँच की स्वच्छ बोतल में गंगाजल/वर्षाजल रखें और ईशान कोण हल्का व प्रकाशयुक्त रखें।',
      avoidEn: 'Fix dripping taps, damp walls, and stagnant water immediately.',
      avoidHi: 'टपकते नल, दीवारों की सीलन और रुका हुआ गंदा पानी तुरंत ठीक कराएँ।',
      whyEn: 'Leaking water weakens Moon (cashflow and mental peace) in Lal Kitab.',
      whyHi: 'टपकता जल चन्द्रमा को मंद करता है जिससे मन की शांति व बचत घटती है।',
    },
    {
      id: 'home_roof',
      roomEn: 'Rooftop, Stairs & Store',
      roomHi: 'छत, सीढ़ियाँ एवं स्टोररूम',
      planetKey: 'saturn',
      planetEn: 'Saturn & Rahu',
      planetHi: 'शनि व राहु',
      priority: mapPriority('saturn'),
      keepEn: 'Keep rooftop swept, open, and place a clean water bowl for birds.',
      keepHi: 'छत को साफ-खुला रखें और पक्षियों के लिए स्वच्छ जल का सकोरा रखें।',
      avoidEn: 'Clear out broken clocks, dead electronics, rusted scrap, and torn footwear.',
      avoidHi: 'बंद घड़ियाँ, खराब इलेक्ट्रॉनिक कबाड़, जंग लगा लोहा और फटे जूते तुरंत हटाएँ।',
      whyEn: 'Roof clutter and dead electronics trigger Rahu–Saturn mental anxiety and sudden hurdles.',
      whyHi: 'छत पर कबाड़ व बंद घड़ियाँ राहु-शनि के अवरोध और मानसिक बेचैनी को बढ़ाती हैं।',
    },
    {
      id: 'home_bedroom',
      roomEn: 'Bedroom & Mirror Area',
      roomHi: 'शयनकक्ष एवं दर्पण क्षेत्र',
      planetKey: 'venus',
      planetEn: 'Venus',
      planetHi: 'शुक्र',
      priority: mapPriority('venus'),
      keepEn: 'Fresh bedsheets, mild natural aroma, tidy cupboards, and soft warm lighting.',
      keepHi: 'स्वच्छ चादरें, हल्की प्राकृतिक सुगंध, व्यवस्थित अलमारी और सौम्य प्रकाश।',
      avoidEn: 'Remove cracked mirrors, dried/thorny plants, and piles of unwashed clothes.',
      avoidHi: 'टूटे आइने, सूखे या काँटेदार पौधे और गंदे कपड़ों का ढेर बिल्कुल न रखें।',
      whyEn: 'Clean Venusian bedroom space protects marital warmth and financial comfort.',
      whyHi: 'स्वच्छ शयनकक्ष शुक्र को नेक रखकर दांपत्य प्रेम और समृद्धि को स्थिर करता है।',
    },
    {
      id: 'home_east',
      roomEn: 'East Entrance & Study Desk',
      roomHi: 'पूर्व प्रवेश द्वार एवं कार्य-मेज़',
      planetKey: 'sun',
      planetEn: 'Sun & Mercury',
      planetHi: 'सूर्य व बुध',
      priority: mapPriority('sun'),
      keepEn: 'Natural morning sunlight, clean entryway, and working pens/orderly documents.',
      keepHi: 'प्रातः प्राकृतिक धूप, स्वच्छ मुख्य द्वार और व्यवस्थित कागज़ात व चलती हुई कलमें।',
      avoidEn: 'Avoid dark cluttered entrances, thorny wide-leaf plants indoors, or broken pens.',
      avoidHi: 'मुख्य द्वार पर अँधेरा/कबाड़, घर के भीतर चौड़े काँटेदार पौधे या टूटी कलम न रखें।',
      whyEn: 'Bright East + organized papers strengthen Sun authority and Mercury career clarity.',
      whyHi: 'उजला पूर्व द्वार व व्यवस्थित दस्तावेज़ सूर्य के सम्मान और बुध की बुद्धि को प्रबल करते हैं।',
    },
    {
      id: 'home_south',
      roomEn: 'South Corner & Footwear',
      roomHi: 'दक्षिण दिशा एवं जूते-चप्पल स्थान',
      planetKey: 'ketu',
      planetEn: 'Ketu & Mars',
      planetHi: 'केतु व मंगल',
      priority: mapPriority('ketu'),
      keepEn: 'Shoes neatly arranged in a closed rack; warm earthy tones in the South.',
      keepHi: 'जूते-चप्पल व्यवस्थित रैक में रखें और दक्षिण दिशा को सुव्यवस्थित व शांत रखें।',
      avoidEn: 'Never scatter shoes near the doorway or mistreat household/street animals.',
      avoidHi: 'प्रवेश द्वार पर बिखरे जूते न छोड़ें और किसी भी पशु/कुत्ते को कष्ट न दें।',
      whyEn: 'Orderly footwear and compassion toward animals immediately soothe Ketu and Mars.',
      whyHi: 'व्यवस्थित जूते और पशुओं के प्रति करुणा केतु व मंगल को तुरंत शांत व शुभ करती है।',
    },
  ];
}

export function buildLalKitabDeepSuite(
  kundali: KundaliData,
  ashtakavargaReport: AshtakavargaReport,
  referenceDate: Date = new Date(),
  overrideAge?: number
): LalKitabDeepSuiteReport {
  const baseReport = buildLalKitabAndEasternReport(
    kundali,
    ashtakavargaReport,
    kundali.birthDateStr
  );
  const runningAge = overrideAge ?? computeRunningAge(kundali.birthDateStr, referenceDate);
  const nekCount = baseReport.goodPlanets.length;
  const badCount = baseReport.challengingPlanets.length;
  const mixedCount = baseReport.planets.length - nekCount - badCount;
  const nekScorePct = Math.round(((nekCount * 100 + mixedCount * 60 + badCount * 22) / 900) * 100);

  const varshaphalShifts = calculateLalKitabVarshaphal(kundali, runningAge);
  const tevaTypes = detectLalKitabTevaTypes(kundali);
  const sleepingPlanets = detectSleepingPlanets(kundali);
  const { items: cycle35Years, active: activeCycle35 } = build35YearCycle(runningAge);
  const extendedRins = buildExtended9Rins(kundali, baseReport);
  const activeExtendedRinCount = extendedRins.filter((r) => r.present).length;
  const specialDrishtis = analyzeLalKitabSpecialDrishtis(kundali);
  const masnuiConjunctions = analyzeMasnuiConjunctions(kundali);
  const donationCautions = buildDonationCautions(baseReport);
  const homeAuditItems = buildHouseholdAuditItems(baseReport);

  const strongestLk = baseReport.goodPlanets[0] ?? baseReport.planets[0];
  const primaryFocusLk = baseReport.challengingPlanets[0] ?? baseReport.planets[baseReport.planets.length - 1];
  const focusSpec = LAL_KITAB_PLANET_SHORT[primaryFocusLk.planet.key];
  const strongSpec = LAL_KITAB_PLANET_SHORT[strongestLk.planet.key];

  const overallLaymanVerdict: LaymanVerdictBundle = {
    titleEn: `Your Chart in Simple Everyday Words (Age Year ${runningAge})`,
    titleHi: `आपकी कुंडली का सरल जीवन-सार (वर्षफल आयु ${runningAge})`,
    subtitleEn: `${nekCount} Nek (Strong) · ${mixedCount} Mixed · ${badCount} Need Gentle Remedy · ${activeExtendedRinCount} Active Rin`,
    subtitleHi: `${nekCount} नेक (शुभ) · ${mixedCount} मिश्रित · ${badCount} सुधार योग्य · ${activeExtendedRinCount} सक्रिय ऋण`,
    tone: nekScorePct >= 66 ? 'good' : nekScorePct >= 48 ? 'mixed' : 'caution',
    goodPct: nekScorePct,
    lifeStoryEn: `In everyday life, your ${kundali.lagnaRashiNameHi} Lagna chart works best when you lean on your natural ${PLANET_NAMES_EN[strongestLk.planet.key]} strength (House ${strongestLk.planet.house}) while calmly managing ${PLANET_NAMES_EN[primaryFocusLk.planet.key]} in House ${primaryFocusLk.planet.house}. Right now, your Lal Kitab 35-Year Cycle is guided by ${activeCycle35.planetEn} (${activeCycle35.lifeThemeEn.toLowerCase()}).`,
    lifeStoryHi: `सामान्य जीवन में आपकी ${kundali.lagnaRashiNameHi} लग्न कुंडली तब सबसे अच्छा फल देती है जब आप अपने नेक ग्रह ${strongestLk.planet.nameHi} (भाव ${strongestLk.planet.house}) की शक्ति का उपयोग करें और ${primaryFocusLk.planet.nameHi} (भाव ${primaryFocusLk.planet.house}) के प्रति शांत सावधानी रखें। वर्तमान में आपका लाल किताब ३५-वर्षीय चक्र ${activeCycle35.planetHi} (${activeCycle35.lifeThemeHi}) के अधीन है।`,
    goodEn: `${PLANET_NAMES_EN[strongestLk.planet.key]} is in a supportive Lal Kitab position: ${strongSpec.goodEn}`,
    goodHi: `${strongestLk.planet.nameHi} लाल किताब में नेक स्थिति में है: ${strongestLk.goodEffectsHi[0]}`,
    badEn: `${PLANET_NAMES_EN[primaryFocusLk.planet.key]} (House ${primaryFocusLk.planet.house}) asks for patience: ${focusSpec.badEn}`,
    badHi: `${primaryFocusLk.planet.nameHi} (भाव ${primaryFocusLk.planet.house}) विशेष ध्यान माँगता है: ${primaryFocusLk.badEffectsHi[0]}`,
    laymanRemedyEn: focusSpec.laymanFixEn,
    laymanRemedyHi: focusSpec.laymanFixHi,
    lalKitabAnalysisEn: `Lal Kitab places ${activeCycle35.planetEn} as your active 35-year cycle ruler, with ${activeExtendedRinCount} Karmic Rin check(s) and ${sleepingPlanets.filter((s) => s.isSleeping).length} sleeping planet(s) ready to awaken.`,
    lalKitabAnalysisHi: `लाल किताब अनुसार अभी ${activeCycle35.planetHi} चक्र सक्रिय है; ${activeExtendedRinCount} ऋण योग और ${sleepingPlanets.filter((s) => s.isSleeping).length} सोए हुए ग्रहों के उपाय से जीवन की गति सहज होती है।`,
    lalKitabRemedyEn: `${focusSpec.lkRemedyEn} (Practice during daytime for 43 days, one remedy at a time.)`,
    lalKitabRemedyHi: `${focusSpec.lkRemedyHi} (दिन के समय ४३ दिन तक एक समय में एक ही उपाय करें।)`,
    precautionEn: `Do not donate items of your strong ${PLANET_NAMES_EN[strongestLk.planet.key]} (${strongSpec.itemsEn}); avoid accepting free gifts linked to ${PLANET_NAMES_EN[primaryFocusLk.planet.key]}.`,
    precautionHi: `अपने नेक ग्रह ${strongestLk.planet.nameHi} की वस्तुएँ (${strongSpec.itemsHi}) दान न करें और ${primaryFocusLk.planet.nameHi} से जुड़ी मुफ़्त वस्तुएँ न लें।`,
  };

  return {
    baseReport,
    runningAge,
    nekCount,
    mixedCount,
    badCount,
    nekScorePct,
    varshaphalShifts,
    tevaTypes,
    sleepingPlanets,
    cycle35Years,
    activeCycle35,
    extendedRins,
    activeExtendedRinCount,
    specialDrishtis,
    masnuiConjunctions,
    donationCautions,
    homeAuditItems,
    overallLaymanVerdict,
  };
}

/**
 * Builds a complete Layman Good / Bad / Everyday Fix / Lal Kitab Verdict for any single planet
 */
export function buildPlanetLaymanVerdict(
  evalItem: LalKitabPlanetEvaluation
): LaymanVerdictBundle {
  const p = evalItem.planet;
  const spec = LAL_KITAB_PLANET_SHORT[p.key];
  const domainEn = HOUSE_DOMAINS_EN[p.house];
  const domainHi = HOUSE_DOMAINS_HI[p.house];
  const goodPct = evalItem.verdict === 'good' ? 82 : evalItem.verdict === 'mixed' ? 58 : 34;

  return {
    titleEn: `${PLANET_NAMES_EN[p.key]} in House ${p.house} (${domainEn})`,
    titleHi: `${p.nameHi} — भाव ${p.house} (${domainHi})`,
    subtitleEn: `Pakka Ghar: ${spec.pakkaHouseEn} · ${evalItem.verdict === 'good' ? 'Nek (Benefic)' : evalItem.verdict === 'challenging' ? 'Needs Care' : 'Balanced'}`,
    subtitleHi: `पक्का घर: ${evalItem.pakkaGharHi} · ${evalItem.verdictLabelHi}`,
    tone: evalItem.verdict === 'good' ? 'good' : evalItem.verdict === 'challenging' ? 'caution' : 'mixed',
    goodPct,
    lifeStoryEn: `In practical daily life, ${PLANET_NAMES_EN[p.key]} shapes your ${domainEn.toLowerCase()}. Because it sits in House ${p.house} (${p.dignity}), you experience its ${evalItem.verdict === 'good' ? 'supportive flow naturally' : evalItem.verdict === 'challenging' ? 'lessons as extra effort until balanced' : 'results in proportion to your consistency'}.`,
    lifeStoryHi: `सामान्य जीवन में ${p.nameHi} आपके भाव ${p.house} (${domainHi}) को सीधे प्रभावित करता है। ${evalItem.houseStatusHi} होने से ${evalItem.behaviourTendencyHi}`,
    goodEn: spec.goodEn,
    goodHi: evalItem.goodEffectsHi.join(' '),
    badEn: spec.badEn,
    badHi: evalItem.badEffectsHi.join(' '),
    laymanRemedyEn: spec.laymanFixEn,
    laymanRemedyHi: evalItem.improvementActionHi,
    lalKitabAnalysisEn: `${PLANET_NAMES_EN[p.key]}’s Pakka Ghar is ${spec.pakkaHouseEn}. In House ${p.house}, Lal Kitab grades it as ${evalItem.verdict === 'good' ? 'Nek (supportive)' : evalItem.verdict === 'challenging' ? 'Bad (needs household correction)' : 'Mixed (habit-dependent)'}.`,
    lalKitabAnalysisHi: `${p.nameHi} का पक्का घर ${evalItem.pakkaGharHi} है। वर्तमान में ${evalItem.houseStatusHi}।`,
    lalKitabRemedyEn: spec.lkRemedyEn,
    lalKitabRemedyHi: evalItem.lalKitabHomeRemediesHi[0] ?? spec.lkRemedyHi,
    precautionEn: evalItem.verdict === 'good'
      ? `Avoid donating ${spec.itemsEn} since ${PLANET_NAMES_EN[p.key]} is already helping you.`
      : `Avoid taking free ${spec.itemsEn} and follow the daytime-only Lal Kitab rule.`,
    precautionHi: evalItem.precautionsHi[0] ?? `दिन के समय उपाय करें और ${spec.itemsHi} मुफ़्त न लें।`,
  };
}

/**
 * Builds Layman Good / Bad / Everyday Fix / Lal Kitab Verdict for Active Dasha Pair
 */
export function buildDashaLaymanVerdict(
  mdKey: PlanetKey,
  adKey: PlanetKey,
  kundali: KundaliData
): LaymanVerdictBundle {
  const mdPos = kundali.planets.find((p) => p.key === mdKey);
  const adPos = kundali.planets.find((p) => p.key === adKey);
  const mdSpec = LAL_KITAB_PLANET_SHORT[mdKey];
  const adSpec = LAL_KITAB_PLANET_SHORT[adKey];
  const mdGood = mdPos && (mdPos.dignity === 'exalted' || mdPos.dignity === 'own' || mdPos.dignity === 'friend');
  const adGood = adPos && (adPos.dignity === 'exalted' || adPos.dignity === 'own' || adPos.dignity === 'friend');
  const tone: 'good' | 'mixed' | 'caution' =
    mdGood && adGood ? 'good' : !mdGood && !adGood ? 'caution' : 'mixed';
  const goodPct = tone === 'good' ? 78 : tone === 'mixed' ? 58 : 38;

  return {
    titleEn: `${PLANET_NAMES_EN[mdKey]} Mahadasha · ${PLANET_NAMES_EN[adKey]} Antardasha (Plain Life Guide)`,
    titleHi: `${PLANET_NAMES_HI[mdKey]} महादशा · ${PLANET_NAMES_HI[adKey]} अन्तर्दशा (सरल जीवन व्याख्या)`,
    subtitleEn: `Active Houses: H${mdPos?.house ?? '?'} & H${adPos?.house ?? '?'} · Lal Kitab Pairing`,
    subtitleHi: `सक्रिय भाव: ${mdPos?.house ?? '?'} व ${adPos?.house ?? '?'} · लाल किताब उपाय सहित`,
    tone,
    goodPct,
    lifeStoryEn: `Think of ${PLANET_NAMES_EN[mdKey]} (House ${mdPos?.house ?? '?'}) as the season you are living in, and ${PLANET_NAMES_EN[adKey]} (House ${adPos?.house ?? '?'}) as today’s weather. Everyday focus revolves around ${HOUSE_DOMAINS_EN[mdPos?.house ?? 1].toLowerCase()} paired with ${HOUSE_DOMAINS_EN[adPos?.house ?? 1].toLowerCase()}.`,
    lifeStoryHi: `${PLANET_NAMES_HI[mdKey]} महादशा (भाव ${mdPos?.house ?? '?'}) इस समय का मुख्य मौसम है और ${PLANET_NAMES_HI[adKey]} अन्तर्दशा (भाव ${adPos?.house ?? '?'}) रोज़मर्रा की परिस्थिति तय कर रही है। आपका मुख्य ध्यान ${HOUSE_DOMAINS_HI[mdPos?.house ?? 1]} व ${HOUSE_DOMAINS_HI[adPos?.house ?? 1]} पर केंद्रित है।`,
    goodEn: `${mdSpec.goodEn} Antardasha also brings: ${adSpec.goodEn}`,
    goodHi: `अच्छा पक्ष: ${PLANET_NAMES_HI[mdKey]} से ${HOUSE_DOMAINS_HI[mdPos?.house ?? 1]} में स्थिरता तथा ${PLANET_NAMES_HI[adKey]} से नए अवसर खुलते हैं।`,
    badEn: `Watch-out during this Antardasha: ${adSpec.badEn}`,
    badHi: `सावधानी पक्ष: ${PLANET_NAMES_HI[adKey]} के दबाव में जल्दबाज़ी, तनाव या ${HOUSE_DOMAINS_HI[adPos?.house ?? 1]} में अधीरता से बचें।`,
    laymanRemedyEn: adSpec.laymanFixEn,
    laymanRemedyHi: adSpec.laymanFixHi,
    lalKitabAnalysisEn: `Lal Kitab emphasizes keeping ${PLANET_NAMES_EN[adKey]}’s Pakka Ghar (${adSpec.pakkaHouseEn}) calm right now so the Mahadasha delivers its best fruit cleanly.`,
    lalKitabAnalysisHi: `लाल किताब अनुसार वर्तमान में ${PLANET_NAMES_HI[adKey]} के पक्के घर को शांत और व्यवस्थित रखने से महादशा का सर्वोत्तम लाभ मिलता है।`,
    lalKitabRemedyEn: adSpec.lkRemedyEn,
    lalKitabRemedyHi: adSpec.lkRemedyHi,
    precautionEn: `Carry or practice: ${adSpec.pocketCharmEn}. Perform remedies in daylight only.`,
    precautionHi: `दैनिक सहयोगी नियम: ${adSpec.pocketCharmHi}। सभी लाल किताब उपाय सूर्योदय से सूर्यास्त के बीच करें।`,
  };
}

/**
 * Builds Daily Layman Life Narration & Weekday Lal Kitab Totka for Home & Panchang
 */
export function buildDailyLaymanAndLalKitabGuide(
  panchang: PanchangData,
  kundali: KundaliData,
  dasha: VimshottariResult
): LaymanVerdictBundle {
  const weekdayPlanets: PlanetKey[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  const dayKey = weekdayPlanets[panchang.weekdayIndex % 7] ?? 'sun';
  const daySpec = LAL_KITAB_PLANET_SHORT[dayKey];
  const adKey = dasha.activeAntardasha.planet.key;
  const adSpec = LAL_KITAB_PLANET_SHORT[adKey];

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const moonNatal = kundali.planets.find((p) => p.key === 'moon');
  const todayMoonRashi = Math.floor((((panchang.moonLongitude % 360) + 360) % 360) / 30);
  const houseFromMoon = moonNatal ? ((todayMoonRashi - moonNatal.rashiIndex + 12) % 12) + 1 : 1;
  const goodHouses = new Set([1, 3, 6, 7, 10, 11]);
  const cautionHouses = new Set([4, 8, 12]);
  const tone: 'good' | 'mixed' | 'caution' = goodHouses.has(houseFromMoon)
    ? 'good'
    : cautionHouses.has(houseFromMoon)
      ? 'caution'
      : 'mixed';
  const goodPct = tone === 'good' ? 80 : tone === 'mixed' ? 60 : 40;

  return {
    titleEn: `Today's Simple Life Narration & Lal Kitab Daily Tip (${PLANET_NAMES_EN[dayKey]} Day)`,
    titleHi: `आज का सरल जीवन-मार्गदर्शन व लाल किताब दैनिक उपाय (${panchang.weekdayHi})`,
    subtitleEn: `${tithiLimb?.nameHi ?? ''} · ${nakLimb?.nameHi ?? ''} · Moon H${houseFromMoon} from your Rashi`,
    subtitleHi: `${tithiLimb?.nameHi ?? ''} · ${nakLimb?.nameHi ?? ''} · आपकी राशि से चन्द्र भाव ${houseFromMoon}`,
    tone,
    goodPct,
    lifeStoryEn:
      tone === 'good'
        ? `Today is a green-light day for practical progress. With ${PLANET_NAMES_EN[dayKey]} ruling the day and Transit Moon supporting your ${houseFromMoon}th house, conversations, payments, and planned tasks move more smoothly than usual.`
        : tone === 'caution'
          ? `Today calls for calm pacing rather than forcing big breakthroughs. With Moon in your ${houseFromMoon}th house, protect your mood, finish routine work neatly, and postpone heated talks or impulsive purchases.`
          : `Today gives steady, workmanlike results. Follow your schedule cleanly, honor today’s ${PLANET_NAMES_EN[dayKey]} rhythm, and let patience work in your favor.`,
    lifeStoryHi:
      tone === 'good'
        ? `आज व्यावहारिक प्रगति का शुभ दिन है। ${panchang.weekdayHi} की ऊर्जा और आपकी राशि से ${houseFromMoon}वें भाव का चन्द्रमा संवाद, कार्य-निर्णय और परिवार में सहज सहयोग देगा।`
        : tone === 'caution'
          ? `आज जल्दबाज़ी या बड़े जोखिम के बजाय शांत व नियमित कार्यों का दिन है। ${houseFromMoon}वें चन्द्रमा के कारण मन को शांत रखें और भावुक बहस या अचानक खर्च टालें।`
          : `आज संतुलित परिश्रम से स्थिर परिणाम मिलेंगे। ${panchang.weekdayHi} की दिनचर्या का पालन करें और महत्वपूर्ण कार्य शुभ मुहूर्त में करें।`,
    goodEn: `${daySpec.goodEn} Best Pocket Support: ${daySpec.pocketCharmEn}.`,
    goodHi: `आज का शुभ पक्ष: ${panchang.weekdayHi} स्वामी ${PLANET_NAMES_HI[dayKey]} की कृपा से एकाग्र कार्य सफल होंगे। सहयोगी उपाय: ${daySpec.pocketCharmHi}।`,
    badEn: `Avoid today: ${daySpec.badEn}`,
    badHi: `आज की सावधानी: क्रोध, अधूरे वादे, अनावश्यक वाद-विवाद और राहुकाल में नया बड़ा लेन-देन टालें।`,
    laymanRemedyEn: daySpec.laymanFixEn,
    laymanRemedyHi: daySpec.laymanFixHi,
    lalKitabAnalysisEn: `Today’s weekday ruler (${PLANET_NAMES_EN[dayKey]}) blends with your active Antardasha lord (${PLANET_NAMES_EN[adKey]}). Keeping your home’s ${dayKey === 'moon' ? 'water taps' : dayKey === 'venus' ? 'bedroom' : 'entrance & kitchen'} neat amplifies today’s luck.`,
    lalKitabAnalysisHi: `आज के वार स्वामी (${PLANET_NAMES_HI[dayKey]}) और आपकी सक्रिय अन्तर्दशा (${PLANET_NAMES_HI[adKey]}) का संयोग है — दिन के उजाले में किया गया छोटा सा लाल किताब उपाय आज की बाधाएँ शांत करेगा।`,
    lalKitabRemedyEn: `${daySpec.lkRemedyEn} (Dasha bonus: ${adSpec.pocketCharmEn})`,
    lalKitabRemedyHi: `${daySpec.lkRemedyHi} (दशा सहयोग: ${adSpec.pocketCharmHi})`,
    precautionEn: `Perform remedies between Sunrise and Sunset; never take free items of ${PLANET_NAMES_EN[dayKey]} today.`,
    precautionHi: `सभी उपाय सूर्योदय से सूर्यास्त के बीच करें और आज किसी से मुफ़्त वस्तु लेने से बचें।`,
  };
}

/**
 * Interactive Life-Problem -> Chart-Matched Lal Kitab + Vedic Remedy Finder (#37)
 */
export function buildLifeProblemMatches(
  kundali: KundaliData,
  deepSuite: LalKitabDeepSuiteReport
): LalKitabProblemMatch[] {
  const byKey = new Map<PlanetKey, LalKitabPlanetEvaluation>();
  for (const p of deepSuite.baseReport.planets) byKey.set(p.planet.key, p);

  const pickWeakestOf = (keys: PlanetKey[]): LalKitabPlanetEvaluation => {
    const candidates = keys
      .map((k) => byKey.get(k))
      .filter((x): x is LalKitabPlanetEvaluation => Boolean(x));
    const chal = candidates.find((c) => c.verdict === 'challenging');
    if (chal) return chal;
    const mixed = candidates.find((c) => c.verdict === 'mixed');
    return mixed ?? candidates[0] ?? deepSuite.baseReport.planets[0];
  };

  const defs: {
    id: LalKitabProblemMatch['id'];
    labelEn: string;
    labelHi: string;
    keys: PlanetKey[];
    vedicEn: string;
    vedicHi: string;
    avoidEn: string;
    avoidHi: string;
  }[] = [
    {
      id: 'career-delay',
      labelEn: 'Delayed Promotion / Career Stagnation',
      labelHi: 'पदोन्नति में विलंब / करियर अवरोध',
      keys: ['saturn', 'sun', 'mercury'],
      vedicEn: 'Offer Surya Arghya at sunrise and chant Gayatri or Shani Stotra 11 times on Saturdays.',
      vedicHi: 'प्रातः सूर्य को अर्घ्य दें और शनिवार को ११ बार शनि मंत्र या हनुमान चालीसा का पाठ करें।',
      avoidEn: 'Avoid office gossip, lateness, and speaking harshly to juniors or bosses.',
      avoidHi: 'कार्यस्थल पर आलोचना, देर से पहुँचना और अधीनस्थों से कठोर व्यवहार टालें।',
    },
    {
      id: 'money-leak',
      labelEn: 'Money Comes But Does Not Stay',
      labelHi: 'धन आता है पर टिकता नहीं',
      keys: ['moon', 'jupiter', 'venus'],
      vedicEn: 'Recite Shri Suktam or Kanakadhara on Fridays and fix a small monthly automated saving first.',
      vedicHi: 'शुक्रवार को श्रीसूक्त का पाठ करें और आय आते ही पहले निश्चित बचत अलग रखें।',
      avoidEn: 'Fix dripping taps immediately and stop impulse status purchases.',
      avoidHi: 'घर के टपकते नल तुरंत ठीक कराएँ और दिखावे के अनावश्यक खर्च रोकें।',
    },
    {
      id: 'home-tension',
      labelEn: 'Arguments & Restlessness at Home',
      labelHi: 'घर में तनाव या बार-बार बहस',
      keys: ['moon', 'mars', 'venus'],
      vedicEn: 'Light a ghee lamp at dusk (Sandhya) and play soft calming Vedic chants for 10 minutes.',
      vedicHi: 'सायंकाल संध्या समय घी का दीपक जलाएँ और १० मिनट शांत भजन/मंत्र सुनें।',
      avoidEn: 'Never argue over meals or keep broken mirrors/dead clocks in the living room.',
      avoidHi: 'भोजन के समय बहस न करें और घर से टूटे आइने व बंद घड़ियाँ तुरंत हटाएँ।',
    },
    {
      id: 'overthinking',
      labelEn: 'Mental Stress, Anxiety & Overthinking',
      labelHi: 'मानसिक तनाव, चिंता व अनिद्रा',
      keys: ['moon', 'rahu', 'mercury'],
      vedicEn: 'Practice 5 cycles of Anulom Vilom Pranayama and chant "Om Namah Shivaya" 27 times before sleep.',
      vedicHi: 'सोने से पहले ५ चक्र अनुलोम-विलोम करें और २७ बार "ॐ नमः शिवाय" का शांत जप करें।',
      avoidEn: 'Cut late-night phone news scrolling and avoid heavy late dinners.',
      avoidHi: 'देर रात मोबाइल स्क्रीन और भारी भोजन से पूर्णतः बचें।',
    },
    {
      id: 'marriage-delay',
      labelEn: 'Marriage Delay or Partner Distance',
      labelHi: 'विवाह में विलंब या दांपत्य दूरी',
      keys: ['venus', 'jupiter', 'mars'],
      vedicEn: 'Worship Goddess Parvati / Lord Vishnu on Thursdays & Fridays with yellow/white flowers.',
      vedicHi: 'गुरुवार व शुक्रवार को विष्णु-लक्ष्मी या शिव-पार्वती का स्मरण कर पीले/सफेद पुष्प अर्पित करें।',
      avoidEn: 'Avoid perfectionist criticism and never neglect clean bedroom harmony.',
      avoidHi: 'अनावश्यक दोष-दर्शन से बचें और शयनकक्ष को स्वच्छ व सौम्य रखें।',
    },
    {
      id: 'obstacles',
      labelEn: 'Last-Minute Obstacles in Important Work',
      labelHi: 'बनते काम में अंतिम क्षण पर अड़चन',
      keys: ['rahu', 'ketu', 'saturn'],
      vedicEn: 'Offer Durva grass to Lord Ganesha on Wednesdays and recite Sankat Nashan Ganesh Stotra.',
      vedicHi: 'बुधवार को श्री गणेश को दूर्वा अर्पित करें और संकटनाशन गणेश स्तोत्र पढ़ें।',
      avoidEn: 'Never share confidential plans prematurely before contracts are signed.',
      avoidHi: 'कार्य पूर्ण होने से पहले अपनी योजनाएँ हर किसी से साझा न करें।',
    },
    {
      id: 'energy-fatigue',
      labelEn: 'Low Stamina, Sluggishness & Fatigue',
      labelHi: 'शारीरिक थकान व ऊर्जा की कमी',
      keys: ['sun', 'mars', 'saturn'],
      vedicEn: 'Take 10 minutes of morning sunlight and chant Aditya Hridaya or Surya Beej Mantra.',
      vedicHi: 'प्रातः १० मिनट धूप का सेवन करें और सूर्य बीज मंत्र या आदित्य हृदय स्तोत्र सुनें।',
      avoidEn: 'Avoid waking late after sunrise and skipping hydrated morning nutrition.',
      avoidHi: 'सूर्योदय के बाद देर तक सोना और अनियमित खानपान टालें।',
    },
    {
      id: 'property-stuck',
      labelEn: 'Property, Vehicle or Land Matters Stuck',
      labelHi: 'मकान, भूमि या वाहन कार्य अटका होना',
      keys: ['mars', 'venus', 'saturn'],
      vedicEn: 'Recite Hanuman Chalisa on Tuesdays and check all legal papers calmly on a Shubh Muhurat.',
      vedicHi: 'मंगलवार को हनुमान चालीसा का पाठ करें और शुभ मुहूर्त में सभी दस्तावेज़ शांत मन से जाँचें।',
      avoidEn: 'Do not keep rusted iron scrap in the South corner or sign papers during Rahu Kaal.',
      avoidHi: 'दक्षिण दिशा में जंग लगा लोहा न रखें और राहुकाल में कागज़ात पर हस्ताक्षर न करें।',
    },
  ];

  return defs.map((d) => {
    const focus = pickWeakestOf(d.keys);
    const spec = LAL_KITAB_PLANET_SHORT[focus.planet.key];
    return {
      id: d.id,
      labelEn: d.labelEn,
      labelHi: d.labelHi,
      involvedPlanetsEn: `${PLANET_NAMES_EN[focus.planet.key]} (House ${focus.planet.house})`,
      involvedPlanetsHi: `${focus.planet.nameHi} (भाव ${focus.planet.house})`,
      laymanDiagnosisEn: `In your chart, ${PLANET_NAMES_EN[focus.planet.key]} in House ${focus.planet.house} (${focus.verdict === 'challenging' ? 'under Lal Kitab strain' : 'needing steady tuning'}) is the primary lever behind this concern.`,
      laymanDiagnosisHi: `आपकी कुंडली में भाव ${focus.planet.house} का ${focus.planet.nameHi} (${focus.verdictLabelHi}) इस विषय का मुख्य नियंत्रक ग्रह है।`,
      goodStrengthEn: spec.goodEn,
      goodStrengthHi: focus.goodEffectsHi[0] ?? spec.goodEn,
      badTriggerEn: spec.badEn,
      badTriggerHi: focus.badEffectsHi[0] ?? spec.badEn,
      vedicRemedyEn: d.vedicEn,
      vedicRemedyHi: d.vedicHi,
      lalKitabRemedyEn: spec.lkRemedyEn,
      lalKitabRemedyHi: focus.lalKitabHomeRemediesHi[0] ?? spec.lkRemedyHi,
      avoidHabitEn: d.avoidEn,
      avoidHabitHi: d.avoidHi,
    };
  });
}

export const LAL_KITAB_GOLDEN_RULES: { titleEn: string; titleHi: string; detailEn: string; detailHi: string }[] = [
  {
    titleEn: 'Daytime Only (Sunrise to Sunset)',
    titleHi: 'केवल दिन के उजाले में उपाय',
    detailEn: 'Perform almost all Lal Kitab remedies between Sunrise and Sunset, when planetary solar light is active.',
    detailHi: 'लाल किताब के लगभग सभी उपाय सूर्योदय से सूर्यास्त के बीच ही करने चाहिए।',
  },
  {
    titleEn: 'One Remedy at a Time',
    titleHi: 'एक समय में एक ही उपाय',
    detailEn: 'Start one primary remedy and let it settle cleanly rather than mixing 4–5 remedies on the same day.',
    detailHi: 'एक ही दिन में ४-५ उपाय मिलाने के बजाय एक समय में एक प्रमुख उपाय शांतिपूर्वक करें।',
  },
  {
    titleEn: 'The 43-Day Continuity Rule',
    titleHi: '४३ दिन निरंतरता का नियम',
    detailEn: 'Continuous Lal Kitab Upaay are practiced for 43 days without interruption; if missed, resume cleanly with calm intention.',
    detailHi: 'प्रमुख लाल किताब उपाय ४३ दिन निरंतर किए जाते हैं; खंडित होने पर शांत भाव से पुनः प्रारंभ करें।',
  },
  {
    titleEn: 'Never Donate Strong (Nek) Planet Items',
    titleHi: 'नेक (प्रबल) ग्रह की वस्तु दान न करें',
    detailEn: 'Donate items only of challenging/afflicted planets; use and honor items of your already strong planets.',
    detailHi: 'केवल पीड़ित/बद ग्रह की वस्तु का दान करें; जो ग्रह पहले से नेक है उसकी वस्तु दान न करें।',
  },
];

export const LAL_KITAB_GLOSSARY_ITEMS: { termEn: string; termHi: string; explainEn: string; explainHi: string }[] = [
  {
    termEn: 'Pakka Ghar (Permanent House)',
    termHi: 'पक्का घर (स्थायी भाव)',
    explainEn: 'The natural home house of each planet in Lal Kitab (e.g., Sun=1, Moon=4, Jupiter=2/5/9/11/12, Venus=7, Saturn=8/10) where it feels safest.',
    explainHi: 'प्रत्येक ग्रह का अपना स्थायी घर (जैसे सूर्य=१, चन्द्र=४, शुक्र=७, शनि=८/१०) जहाँ वह सबसे सुरक्षित फल देता है।',
  },
  {
    termEn: 'Varshaphal (Annual Rotation)',
    termHi: 'लाल किताब वर्षफल (वार्षिक चक्र)',
    explainEn: 'Every birthday, planets shift houses using Lal Kitab’s 12-year rotation table to show which life areas become active that specific year.',
    explainHi: 'प्रत्येक जन्मदिन पर ग्रह अपनी स्थिति बदलते हैं जिससे पता चलता है कि उस विशेष वर्ष कौन-से विषय प्रबल रहेंगे।',
  },
  {
    termEn: 'Nek vs. Bad Grah',
    termHi: 'नेक बनाम बद ग्रह',
    explainEn: 'Nek means a planet acting like a supportive helper in everyday life; Bad means it creates friction until calmed by habits & home remedies.',
    explainHi: 'नेक ग्रह जीवन में सहज सहयोगी बनता है, जबकि बद ग्रह उचित व्यवहार व घरेलू उपाय न होने तक अड़चन देता है।',
  },
  {
    termEn: 'Rin (Karmic Debt)',
    termHi: 'ऋण (कर्मिक दायित्व)',
    explainEn: 'Specific planetary placements indicating unfinished family/ancestral obligations, cleared through collective family charity.',
    explainHi: 'विशेष ग्रह योग जो पारिवारिक या पूर्वज दायित्व दर्शाते हैं और परिवार के सामूहिक सात्त्विक दान से शांत होते हैं।',
  },
  {
    termEn: 'Soya Hua Grah (Sleeping Planet)',
    termHi: 'सोया हुआ ग्रह',
    explainEn: 'A planet sitting dormant without aspect support; once awakened via its friendly activator remedy, its stalled blessings unlock.',
    explainHi: 'बिना दृष्टि-सहयोग के शांत बैठा ग्रह, जिसे मित्र ग्रह के उपाय से जगाने पर रुके हुए शुभ फल मिलने लगते हैं।',
  },
  {
    termEn: 'Masnui Grah (Artificial Planet)',
    termHi: 'मसनूई ग्रह (संयुक्त ग्रह)',
    explainEn: 'When two planets sit in the same house, Lal Kitab reads their blend as a third combined planetary energy (e.g., Sun+Mercury = Mangal Nek).',
    explainHi: 'जब दो ग्रह एक भाव में मिलते हैं तो वे मिलकर तीसरे ग्रह जैसा प्रभाव बनाते हैं (जैसे सूर्य+बुध = मंगल नेक)।',
  },
];
