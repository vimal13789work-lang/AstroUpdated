import { cityAtLocal } from './cityTime';
import { CityLocation } from '../data/indianCities';
import type { AshtakavargaReport } from './ashtakavarga';
import { AppLanguageMode, pickLang } from './i18n';
import {
  DignityLevel,
  HeliocentricBodySnapshot,
  KundaliData,
  KundaliPlanetPosition,
  NAKSHATRA_NAMES_HI,
  PlanetKey,
  RASHI_NAMES_HI,
  calculateFastPlanetPositions,
  calculateVedicKundali,
  getHeliocentricSnapshotAtTimestamp,
  getPlanetDignityInRashi,
  getSinglePlanetSiderealLonAtTimestamp,
} from './vedicKundali';
import type { PanchangData } from './vedicPanchang';
import type { VimshottariResult } from './vimshottariDasha';

export type ObservatoryChartMode = 'natal' | 'sky' | 'synastry';

export type ObservatoryViewSpace = 'ecliptic' | 'horizon';

export type ObservatoryPerspectiveFrame = 'geocentric' | 'heliocentric';

export type ObservatoryVargaChart = 'd1' | 'd9' | 'd10';

export type SolarTwilightPhase = 'brahma' | 'sunrise' | 'day' | 'sandhya' | 'night';

export type ObservatoryAspectKind =
  | 'parashari'
  | 'trine'
  | 'square'
  | 'conjunction';

export type DailyCheckinMoodId =
  | 'grounded'
  | 'reflective'
  | 'devotional'
  | 'magnetic'
  | 'driven';

export interface ObservatoryPlanetNode {
  id: string;
  key: PlanetKey;
  layer: 'natal' | 'transit' | 'synastry';
  nameHi: string;
  nameEn: string;
  symbol: string;
  siderealLon: number;
  rashiIndex: number;
  rashiNameHi: string;
  rashiNameEn: string;
  degreeFormatted: string;
  house: number;
  nakshatraNameHi: string;
  nakshatraPada: number;
  dignity: DignityLevel;
  dignityLabelHi: string;
  isRetrograde: boolean;
  latDeg: number;
  orbitRadius: number;
  nodeRadius: number;
  color: string;
  insightHi: string;
  insightEn: string;
  isVargottama?: boolean;
  navamshaRashiIndex?: number;
  navamshaRashiNameHi?: string;
  navamshaRashiNameEn?: string;
  navamshaHouse?: number;
  navamshaDignity?: DignityLevel;
  navamshaDignityLabelHi?: string;
  navamshaLinkHi?: string;
  navamshaLinkEn?: string;
  personalImpactHi?: string;
  personalImpactEn?: string;
  personalTone?: 'shubh' | 'madhyam' | 'sanyam';
}

export interface ObservatoryAspectChord {
  id: string;
  fromId: string;
  toId: string;
  fromKey: PlanetKey;
  toKey: PlanetKey;
  fromNameHi: string;
  fromNameEn: string;
  toNameHi: string;
  toNameEn: string;
  fromHouse?: number;
  toHouse?: number;
  kind: ObservatoryAspectKind;
  labelHi: string;
  labelEn: string;
  orbDeg: number;
  color: string;
  dashed: boolean;
  isCrossTransit?: boolean;
  dashaBoostHi?: string;
  dashaBoostEn?: string;
  savBindus?: number;
  savContextHi?: string;
  savContextEn?: string;
  navamshaLinkHi?: string;
  navamshaLinkEn?: string;
  balaScore?: number;
  balaVirupas?: number;
  balaTier?: 'strong' | 'moderate' | 'mild';
  balaLabelHi?: string;
  balaLabelEn?: string;
  personalEffectTitleHi?: string;
  personalEffectTitleEn?: string;
  personalEffectHi?: string;
  personalEffectEn?: string;
  personalTone?: 'shubh' | 'madhyam' | 'sanyam';
}

export interface ObservatoryOrbitalArc {
  nodeId: string;
  planetKey: PlanetKey;
  color: string;
  glowColor: string;
  orbitRadius: number;
  latDeg: number;
  spanDeg: number;
  endSiderealLon: number;
  endRashiIndex: number;
  endRashiNameHi: string;
  endRashiNameEn: string;
  endDegreeFormatted: string;
  crossesSign: boolean;
  points: {
    dayOffset: number;
    siderealLon: number;
  }[];
  hasRetrogradeLoop?: boolean;
  startHouse?: number;
  endHouse?: number;
  dashaBoostHi?: string;
  dashaBoostEn?: string;
  savBindus?: number;
  savContextHi?: string;
  savContextEn?: string;
  navamshaLinkHi?: string;
  navamshaLinkEn?: string;
  personalEffectHi?: string;
  personalEffectEn?: string;
  personalTone?: 'shubh' | 'madhyam' | 'sanyam';
}

export type ObservatoryCompareTarget =
  | { kind: 'planet'; planetKey: PlanetKey; layer?: 'natal' | 'transit' | 'synastry' }
  | { kind: 'nakshatra'; nakIndex: number };

export interface ObservatoryPairSynthesis {
  id: string;
  pairKind: 'planet-planet' | 'planet-nakshatra' | 'nakshatra-nakshatra';
  labelAEn: string;
  labelAHi: string;
  labelBEn: string;
  labelBHi: string;
  headlineEn: string;
  headlineHi: string;
  maitriOrTaraBadgeEn: string;
  maitriOrTaraBadgeHi: string;
  relationshipDetailEn: string;
  relationshipDetailHi: string;
  personalSummaryEn: string;
  personalSummaryHi: string;
  affectedHouses: number[];
  tone: 'shubh' | 'madhyam' | 'sanyam';
}

export interface ObservatoryPlanetTelemetry {
  key: PlanetKey;
  speedDegPerDay: number;
  isStationary: boolean;
  isCombust: boolean;
  combustionOrbDeg: number | null;
  sunSeparationDeg: number;
  inPlanetaryWarWith: PlanetKey | null;
  warOrbDeg: number | null;
  nakshatraIndex: number;
  nakshatraNameHi: string;
  nakshatraNameEn: string;
  nakshatraPada: number;
  nakshatraLordHi: string;
  horizonAltDeg: number;
  horizonAzDeg: number;
  isAboveHorizon: boolean;
  isNakedEyeVisible: boolean;
  nearestYogataraHi: string;
  nearestYogataraEn: string;
}

export interface ObservatoryYogaConstellation {
  id: string;
  nameHi: string;
  nameEn: string;
  nature: 'auspicious' | 'challenging';
  planetKeys: PlanetKey[];
  summaryHi: string;
  summaryEn: string;
  color: string;
}

export interface ObservatorySolarArcSegment {
  id: string;
  startMin: number;
  endMin: number;
  nameHi: string;
  nameEn: string;
  quality: 'shubh' | 'madhyam' | 'ashubh';
  isRahuKaal?: boolean;
  isAbhijit?: boolean;
  points: { altDeg: number; azDeg: number }[];
}

export interface ObservatorySolarSkyData {
  sunriseMin: number;
  sunsetMin: number;
  segments: ObservatorySolarArcSegment[];
  activeChoghadiyaHi: string;
  activeChoghadiyaEn: string;
  activeQuality: 'shubh' | 'madhyam' | 'ashubh';
  inRahuKaal: boolean;
  inAbhijit: boolean;
  currentSunAltAz: { altDeg: number; azDeg: number };
}

export interface YogataraStarPoint {
  id: string;
  nakIndex: number;
  nakNameHi: string;
  nakNameEn: string;
  starNameEn: string;
  starNameHi: string;
  siderealLon: number;
  eclipticLatDeg: number;
  mag: number;
  constellationGroup: string;
  altDeg: number;
  azDeg: number;
  isAboveHorizon: boolean;
}

export interface ObservatorySadeSatiZones {
  natalMoonRashiIndex: number;
  sadeSatiRashis: number[];
  dhaiyaRashis: number[];
  guruBalaRashis: number[];
  activeStatusHi: string;
  activeStatusEn: string;
}

export interface ObservatoryIngressMilestone {
  id: string;
  dayOffset: number;
  planetKey: PlanetKey;
  symbol: string;
  kind: 'ingress' | 'retro' | 'direct';
  labelHi: string;
  labelEn: string;
}

export interface ObservatoryGrahanStatus {
  hasEclipseWindow: boolean;
  kind: 'solar' | 'lunar' | 'nodal-close' | 'none';
  labelHi: string;
  labelEn: string;
  rahuLon: number;
  ketuLon: number;
  sunNodeDistDeg: number;
  moonNodeDistDeg: number;
}

export interface ObservatorySavHouseItem {
  houseNumber: number;
  rashiIndex: number;
  savBindus: number;
  tier: 'strong' | 'balanced' | 'effort';
}

export interface ObservatoryDashaHighlight {
  mahadashaKey: PlanetKey | null;
  antardashaKey: PlanetKey | null;
  mahadashaLabelHi: string;
  antardashaLabelHi: string;
}

export interface ObservatoryTourStep {
  id: string;
  stepNumber: number;
  titleHi: string;
  titleEn: string;
  descriptionHi: string;
  descriptionEn: string;
  focusPlanetKey?: PlanetKey;
  focusLonDeg?: number;
  recommendedPreset?: 'oblique' | 'ecliptic-top' | 'horizon' | 'yantra';
  recommendedViewSpace?: ObservatoryViewSpace;
}

export interface NakshatraConstellationStar {
  dLon: number;
  lat: number;
  mag: number;
}

export interface NakshatraConstellationPattern {
  nakIndex: number;
  nameHi: string;
  nameEn: string;
  asterismHi: string;
  asterismEn: string;
  centerLon: number;
  baseLat: number;
  stars: NakshatraConstellationStar[];
  edges: [number, number][];
}

export interface ObservatoryMoonNakshatraPlacement {
  moonSiderealLon: number;
  moonLatDeg: number;
  nakIndex: number;
  nakNameHi: string;
  nakNameEn: string;
  pada: number;
  nakProgressPct: number;
  yogataraNameHi: string;
  yogataraNameEn: string;
  asterismHi: string;
  asterismEn: string;
  prevNakNameHi: string;
  prevNakNameEn: string;
  nextNakNameHi: string;
  nextNakNameEn: string;
  hoursRemainingInNak: number | null;
}

export interface ObservatoryNakshatraProfile {
  nakIndex: number;
  nameHi: string;
  nameEn: string;
  devataHi: string;
  devataEn: string;
  rulerKey: PlanetKey;
  rulerHi: string;
  rulerEn: string;
  symbolHi: string;
  symbolEn: string;
  ganaHi: string;
  ganaEn: string;
  nadiHi: string;
  nadiEn: string;
  qualityHi: string;
  qualityEn: string;
  asterismHi: string;
  asterismEn: string;
  yogataraHi: string;
  yogataraEn: string;
  natalResidents: { key: PlanetKey; nameHi: string; nameEn: string; house: number }[];
  transitResidents: { key: PlanetKey; nameHi: string; nameEn: string }[];
  isNatalMoonNak: boolean;
  isNatalLagnaNak: boolean;
  isTransitMoonNak: boolean;
  personalEffectHi: string;
  personalEffectEn: string;
  personalTone: 'shubh' | 'madhyam' | 'sanyam';
}

export interface ObservatoryMoonTithiTrailPoint {
  dayOffset: number;
  lonDeg: number;
  latDeg: number;
  tithiNum: number;
  isGandanta: boolean;
}

export interface ObservatoryMoonTithiMarker {
  id: string;
  kind: 'purnima' | 'amavasya' | 'ekadashi' | 'gandanta';
  dayOffset: number;
  lonDeg: number;
  latDeg: number;
  labelHi: string;
  labelEn: string;
}

export interface ObservatoryMoonTithiTrail {
  points: ObservatoryMoonTithiTrailPoint[];
  markers: ObservatoryMoonTithiMarker[];
}

export interface ObservatoryBhavaCuspItem {
  houseNumber: number;
  madhyaLon: number;
  sandhiLon: number;
}

export interface ObservatoryChalitShiftItem {
  key: PlanetKey;
  nameHi: string;
  nameEn: string;
  rashiHouse: number;
  chalitHouse: number;
}

export interface ObservatoryDigbalaAxis {
  dir: 'E' | 'S' | 'W' | 'N';
  lonDeg: number;
  houseNumber: number;
  titleHi: string;
  titleEn: string;
  planetsHi: string;
  planetsEn: string;
  color: string;
}

export interface ObservatoryDigbalaPushkaraData {
  axes: ObservatoryDigbalaAxis[];
  pushkaraLons: number[];
  natalPushkaraPlanets: PlanetKey[];
}

export interface ObservatoryCelestialEvent {
  id: string;
  kind: 'moon-nakshatra' | 'conjunction' | 'war' | 'station' | 'eclipse-pass';
  dayOffset: number;
  planetKey: PlanetKey;
  partnerKey?: PlanetKey;
  targetLonDeg: number;
  separationDeg?: number;
  titleHi: string;
  titleEn: string;
  summaryHi: string;
  summaryEn: string;
}

export interface ObservatoryExtras {
  telemetryByPlanet: Record<PlanetKey, ObservatoryPlanetTelemetry>;
  twilightPhase: SolarTwilightPhase;
  sunAltitudeDeg: number;
  sunSiderealLon: number;
  ayanamsaDeg: number;
  lagnaLon: number;
  lagnaRashiIndex: number;
  lagnaRashiNameHi: string;
  lagnaRashiNameEn: string;
  lagnaDegreeFormatted: string;
  grahanStatus: ObservatoryGrahanStatus;
  tourSteps: ObservatoryTourStep[];
  heliocentricSnapshot: HeliocentricBodySnapshot;
  yogaConstellations: ObservatoryYogaConstellation[];
  solarSkyData: ObservatorySolarSkyData | null;
  yogataras: YogataraStarPoint[];
  sadeSatiZones: ObservatorySadeSatiZones;
  ingressMilestones: ObservatoryIngressMilestone[];
  moonNakshatraPlacement: ObservatoryMoonNakshatraPlacement;
  nakshatraAsterisms: NakshatraConstellationPattern[];
  nakshatraProfiles: ObservatoryNakshatraProfile[];
  moonTithiTrail: ObservatoryMoonTithiTrail;
  bhavaCusps: ObservatoryBhavaCuspItem[];
  chalitShiftedPlanets: ObservatoryChalitShiftItem[];
  digbalaPushkara: ObservatoryDigbalaPushkaraData;
  celestialEvents: ObservatoryCelestialEvent[];
}

export interface PeakGocharTransit {
  id: string;
  transitKey: PlanetKey;
  natalKey: PlanetKey;
  transitNameHi: string;
  transitNameEn: string;
  natalNameHi: string;
  natalNameEn: string;
  aspectKind: 'conjunction' | 'trine' | 'square' | 'opposition';
  aspectLabelHi: string;
  aspectLabelEn: string;
  orbDeg: number;
  orbFormatted: string;
  exactnessScore: number;
  tone: 'shubh' | 'madhyam' | 'sanyam';
  summaryHi: string;
  summaryEn: string;
  peakWindowHi: string;
  peakWindowEn: string;
}

export interface DailyMoodConfig {
  id: DailyCheckinMoodId;
  rulingPlanet: PlanetKey;
  labelHi: string;
  labelEn: string;
  labelHinglish: string;
  planetLabelHi: string;
  planetLabelEn: string;
  guidanceHi: string;
  guidanceEn: string;
  remedyHi: string;
  remedyEn: string;
}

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
];

export const RASHI_SHORT_EN_SYMBOLS = [
  { sym: '♈', code: 'Ari' },
  { sym: '♉', code: 'Tau' },
  { sym: '♊', code: 'Gem' },
  { sym: '♋', code: 'Can' },
  { sym: '♌', code: 'Leo' },
  { sym: '♍', code: 'Vir' },
  { sym: '♎', code: 'Lib' },
  { sym: '♏', code: 'Sco' },
  { sym: '♐', code: 'Sag' },
  { sym: '♑', code: 'Cap' },
  { sym: '♒', code: 'Aqu' },
  { sym: '♓', code: 'Pis' },
];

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
  'Purva Bhadra',
  'Uttara Bhadra',
  'Revati',
];

export const PLANET_VISUAL_META: Record<
  PlanetKey,
  {
    nameEn: string;
    color: string;
    glowColor: string;
    orbitRadius: number;
    latDeg: number;
    nodeRadius: number;
  }
> = {
  sun: {
    nameEn: 'Surya (Sun)',
    color: '#C2410C',
    glowColor: '#FFA93A',
    orbitRadius: 0.78,
    latDeg: 0.5,
    nodeRadius: 11,
  },
  moon: {
    nameEn: 'Chandra (Moon)',
    color: '#004541',
    glowColor: '#7DD3FC',
    orbitRadius: 0.66,
    latDeg: 4.8,
    nodeRadius: 9.5,
  },
  mars: {
    nameEn: 'Mangal (Mars)',
    color: '#AC3400',
    glowColor: '#FF5E45',
    orbitRadius: 0.98,
    latDeg: -2.4,
    nodeRadius: 8.5,
  },
  mercury: {
    nameEn: 'Budha (Mercury)',
    color: '#0F766E',
    glowColor: '#34D399',
    orbitRadius: 0.56,
    latDeg: -3.6,
    nodeRadius: 7.5,
  },
  jupiter: {
    nameEn: 'Guru (Jupiter)',
    color: '#B45309',
    glowColor: '#FACC15',
    orbitRadius: 1.12,
    latDeg: 1.9,
    nodeRadius: 10.5,
  },
  venus: {
    nameEn: 'Shukra (Venus)',
    color: '#115E59',
    glowColor: '#F472B6',
    orbitRadius: 0.88,
    latDeg: 3.1,
    nodeRadius: 9,
  },
  saturn: {
    nameEn: 'Shani (Saturn)',
    color: '#3F4947',
    glowColor: '#818CF8',
    orbitRadius: 1.24,
    latDeg: -3.0,
    nodeRadius: 9.5,
  },
  rahu: {
    nameEn: 'Rahu (N. Node)',
    color: '#612F1A',
    glowColor: '#C084FC',
    orbitRadius: 1.32,
    latDeg: 5.1,
    nodeRadius: 8,
  },
  ketu: {
    nameEn: 'Ketu (S. Node)',
    color: '#8C4A27',
    glowColor: '#FB923C',
    orbitRadius: 1.32,
    latDeg: -5.1,
    nodeRadius: 8,
  },
};

export const DAILY_MOOD_CONFIGS: DailyMoodConfig[] = [
  {
    id: 'grounded',
    rulingPlanet: 'saturn',
    labelHi: 'स्थिर व केंद्रित',
    labelEn: 'Grounded',
    labelHinglish: 'Sthir (Grounded)',
    planetLabelHi: 'शनि देव',
    planetLabelEn: 'Shani (Saturn)',
    guidanceHi:
      'आज आपकी ऊर्जा धैर्य, अनुशासन और दीर्घकालिक कार्यों को व्यवस्थित करने के अनुकूल है।',
    guidanceEn:
      'Your temperament today favors steady structure, patience, and methodical follow-through.',
    remedyHi: 'तिल के तेल का शांत दीपक या १० मिनट मौन प्राणायाम करें।',
    remedyEn: 'Practice 10 minutes of silent grounding breathwork or disciplined journaling.',
  },
  {
    id: 'reflective',
    rulingPlanet: 'moon',
    labelHi: 'चिंतनशील व शांत',
    labelEn: 'Reflective',
    labelHinglish: 'Chintansheel',
    planetLabelHi: 'चन्द्र देव',
    planetLabelEn: 'Chandra (Moon)',
    guidanceHi:
      'मन आज अंतर्मुखी व संवेदनशील है—ध्यान, जल-सेवन और सौम्य संवाद विशेष लाभ देंगे।',
    guidanceEn:
      'Emotional receptivity is heightened today—quiet reflection and hydration support clarity.',
    remedyHi: 'ॐ सोमाय नमः का ११ बार स्मरण करें और शीतल जल पिएँ।',
    remedyEn: 'Chant "Om Somaya Namah" 11 times and take a calm evening pause.',
  },
  {
    id: 'devotional',
    rulingPlanet: 'jupiter',
    labelHi: 'भक्तिमय व कृतज्ञ',
    labelEn: 'Devotional',
    labelHinglish: 'Bhaktimaya',
    planetLabelHi: 'बृहस्पति (गुरु)',
    planetLabelEn: 'Guru (Jupiter)',
    guidanceHi:
      'गुरु तत्व सक्रिय है—स्वाध्याय, मार्गदर्शन और सात्विक दान से भाग्य-बल बढ़ेगा।',
    guidanceEn:
      'Wisdom and expansive faith are highlighted—study, gratitude, and teaching flow naturally.',
    remedyHi: 'पीले पुष्प या हल्दी तिलक के साथ गुरु मंत्र का उच्चारण करें।',
    remedyEn: 'Read a sacred verse or share generous encouragement with someone.',
  },
  {
    id: 'magnetic',
    rulingPlanet: 'venus',
    labelHi: 'सौम्य व सृजनात्मक',
    labelEn: 'Magnetic',
    labelHinglish: 'Srijanatmak',
    planetLabelHi: 'शुक्र देव',
    planetLabelEn: 'Shukra (Venus)',
    guidanceHi:
      'कला, संबंधों की मधुरता और सौंदर्य बोध प्रबल है—सृजन व सहयोग का उत्तम समय है।',
    guidanceEn:
      'Harmony, artistry, and relational warmth are amplified across your chart today.',
    remedyHi: 'संगीत, स्वच्छ सुगंध व कृतज्ञता के साथ श्री सूक्त का पाठ करें।',
    remedyEn: 'Spend time on creative beauty, music, or heartfelt appreciation.',
  },
  {
    id: 'driven',
    rulingPlanet: 'mars',
    labelHi: 'ऊर्जावान व साहसी',
    labelEn: 'Driven',
    labelHinglish: 'Urjawan',
    planetLabelHi: 'मंगल देव',
    planetLabelEn: 'Mangal (Mars)',
    guidanceHi:
      'तेज और संकल्प प्रबल हैं—साहसी निर्णय लेने से पहले क्रोध पर संयम रखना श्रेष्ठ रहेगा।',
    guidanceEn:
      'Vitality and initiative run high—channel decisive energy into constructive action.',
    remedyHi: 'हनुमान चालीसा का पाठ करें और तेज चाल से व्यायाम करें।',
    remedyEn: 'Ground excess fire through brisk movement and focused breathing.',
  },
];

function shortestAngleDiff(a: number, b: number): number {
  let diff = Math.abs((a % 360) - (b % 360));
  if (diff > 180) diff = 360 - diff;
  return diff;
}

export function formatOrbArcMin(deg: number): string {
  const whole = Math.floor(deg);
  const mins = Math.round((deg - whole) * 60);
  if (mins === 60) {
    return `${whole + 1}°00'`;
  }
  return `${whole}°${String(mins).padStart(2, '0')}'`;
}

function buildPlanetInsight(
  p: KundaliPlanetPosition,
  layer: 'natal' | 'transit' | 'synastry'
): { hi: string; en: string } {
  const rashiEn = RASHI_NAMES_EN[p.rashiIndex] ?? '';
  if (layer === 'synastry') {
    return {
      hi: `साथी की कुंडली में ${p.nameHi} (${p.rashiNameHi}) — आपकी कुंडली के ${p.house}वें भाव के क्षेत्र में संयोग बना रहा है।`,
      en: `Partner's ${PLANET_VISUAL_META[p.key].nameEn} in ${rashiEn} activates your chart's House ${p.house} themes.`,
    };
  }
  if (layer === 'transit') {
    return {
      hi: `गोचर ${p.nameHi} अभी ${p.rashiNameHi} (${p.nakshatraNameHi}) में ${p.degreeFormatted} पर संचरण कर रहे हैं${p.isRetrograde ? ' (वक्री)' : ''}।`,
      en: `Transit ${PLANET_VISUAL_META[p.key].nameEn} moves through ${rashiEn} (${p.degreeFormatted})${p.isRetrograde ? ' · Retrograde' : ''}.`,
    };
  }
  return {
    hi: `जन्म कुंडली के भाव ${p.house} (${p.rashiNameHi}) में ${p.dignityLabelHi} स्थिति · ${p.nakshatraNameHi} नक्षत्र (चरण ${p.nakshatraPada})।`,
    en: `Natal House ${p.house} in ${rashiEn} (${p.degreeFormatted}) · ${p.nakshatraNameHi} Pada ${p.nakshatraPada}.`,
  };
}

function formatDegMinObs(deg: number): string {
  const n = ((deg % 360) + 360) % 360;
  const d = Math.floor(n);
  const m = Math.floor((n - d) * 60);
  return `${d}° ${String(m).padStart(2, '0')}'`;
}

export function getVargaLongitudeProjection(
  siderealLon: number,
  varga: ObservatoryVargaChart
): { siderealLon: number; rashiIndex: number; degreeInRashi: number; isVargottama: boolean } {
  const lonNorm = ((siderealLon % 360) + 360) % 360;
  const d1Rashi = Math.floor(lonNorm / 30) % 12;
  const navPart = lonNorm / (30 / 9);
  const d9Rashi = Math.floor(navPart) % 12;
  const isVargottama = d1Rashi === d9Rashi;

  if (varga === 'd1') {
    return {
      siderealLon: lonNorm,
      rashiIndex: d1Rashi,
      degreeInRashi: lonNorm - d1Rashi * 30,
      isVargottama,
    };
  }
  if (varga === 'd9') {
    const frac = navPart - Math.floor(navPart);
    const degInRashi = frac * 30;
    return {
      siderealLon: d9Rashi * 30 + degInRashi,
      rashiIndex: d9Rashi,
      degreeInRashi: degInRashi,
      isVargottama,
    };
  }
  // D-10 Dashamsha: odd signs start from same sign, even signs start from 9th
  const degInD1 = lonNorm - d1Rashi * 30;
  const partFloat = degInD1 / 3;
  const partIdx = Math.floor(partFloat);
  const frac = partFloat - partIdx;
  const startSign = d1Rashi % 2 === 0 ? d1Rashi : (d1Rashi + 8) % 12;
  const d10Rashi = (startSign + partIdx) % 12;
  const degInRashi = frac * 30;
  return {
    siderealLon: d10Rashi * 30 + degInRashi,
    rashiIndex: d10Rashi,
    degreeInRashi: degInRashi,
    isVargottama,
  };
}

function toObservatoryNode(
  p: KundaliPlanetPosition,
  layer: 'natal' | 'transit' | 'synastry',
  relativeLagnaIndex?: number,
  varga: ObservatoryVargaChart = 'd1'
): ObservatoryPlanetNode {
  const visual = PLANET_VISUAL_META[p.key];
  const proj = getVargaLongitudeProjection(p.siderealLon, varga);
  const vargaDig = varga === 'd1' ? p.dignity : getPlanetDignityInRashi(p.key, proj.rashiIndex).dignity;
  const vargaDigLabel =
    varga === 'd1' ? p.dignityLabelHi : getPlanetDignityInRashi(p.key, proj.rashiIndex).dignityLabelHi;
  const effectiveHouse =
    relativeLagnaIndex !== undefined
      ? ((proj.rashiIndex - relativeLagnaIndex + 12) % 12) + 1
      : varga === 'd1'
        ? p.house
        : (proj.rashiIndex % 12) + 1;
  const projectedPlanet: KundaliPlanetPosition =
    varga === 'd1'
      ? { ...p, house: effectiveHouse }
      : {
          ...p,
          siderealLon: proj.siderealLon,
          rashiIndex: proj.rashiIndex,
          rashiNameHi: RASHI_NAMES_HI[proj.rashiIndex] ?? p.rashiNameHi,
          degreeInRashi: proj.degreeInRashi,
          degreeFormatted: formatDegMinObs(proj.degreeInRashi),
          house: effectiveHouse,
          dignity: vargaDig,
          dignityLabelHi: vargaDigLabel,
        };
  const d9Proj = getVargaLongitudeProjection(p.siderealLon, 'd9');
  const d9DigInfo = getPlanetDignityInRashi(p.key, d9Proj.rashiIndex);
  const d9SignHi = RASHI_NAMES_HI[d9Proj.rashiIndex] ?? p.navamshaRashiNameHi;
  const d9SignEn = RASHI_NAMES_EN[d9Proj.rashiIndex] ?? '';
  const d9DigEn =
    d9DigInfo.dignity === 'exalted'
      ? 'Exalted'
      : d9DigInfo.dignity === 'own'
        ? 'Own Sign'
        : d9DigInfo.dignity === 'friend'
          ? 'Friend Sign'
          : d9DigInfo.dignity === 'debilitated'
            ? 'Debilitated'
            : d9DigInfo.dignity === 'enemy'
              ? 'Enemy Sign'
              : 'Neutral';

  const navamshaLinkEn = d9Proj.isVargottama
    ? `D-9 Vargottama in ${d9SignEn} (${d9DigEn})`
    : `D-9 ${d9SignEn} (${d9DigEn})`;
  const navamshaLinkHi = d9Proj.isVargottama
    ? `D-9 वर्गोत्तम · ${d9SignHi} (${d9DigInfo.dignityLabelHi})`
    : `D-9 ${d9SignHi} (${d9DigInfo.dignityLabelHi})`;

  const insight = buildPlanetInsight(projectedPlanet, layer);
  const personal = buildPersonalizedPlanetImpact(
    projectedPlanet,
    layer,
    relativeLagnaIndex ?? 0
  );

  return {
    id: `${layer}-${p.key}`,
    key: p.key,
    layer,
    nameHi: p.nameHi,
    nameEn: visual.nameEn,
    symbol: p.symbol,
    siderealLon: projectedPlanet.siderealLon,
    rashiIndex: projectedPlanet.rashiIndex,
    rashiNameHi: projectedPlanet.rashiNameHi,
    rashiNameEn: RASHI_NAMES_EN[projectedPlanet.rashiIndex] ?? '',
    degreeFormatted: projectedPlanet.degreeFormatted,
    house: effectiveHouse,
    nakshatraNameHi: p.nakshatraNameHi,
    nakshatraPada: p.nakshatraPada,
    dignity: projectedPlanet.dignity,
    dignityLabelHi: projectedPlanet.dignityLabelHi,
    isRetrograde: p.isRetrograde,
    isVargottama: proj.isVargottama || d9Proj.isVargottama,
    navamshaRashiIndex: d9Proj.rashiIndex,
    navamshaRashiNameHi: d9SignHi,
    navamshaRashiNameEn: d9SignEn,
    navamshaHouse: p.navamshaHouse,
    navamshaDignity: d9DigInfo.dignity,
    navamshaDignityLabelHi: d9DigInfo.dignityLabelHi,
    navamshaLinkHi,
    navamshaLinkEn,
    latDeg:
      layer === 'synastry'
        ? visual.latDeg + 4.5
        : layer === 'transit'
          ? visual.latDeg - 2.2
          : visual.latDeg,
    orbitRadius:
      layer === 'synastry'
        ? 1.44
        : layer === 'transit'
          ? Math.min(1.38, visual.orbitRadius + 0.14)
          : visual.orbitRadius,
    nodeRadius: layer === 'natal' ? visual.nodeRadius : Math.max(6.5, visual.nodeRadius - 1.5),
    color: visual.color,
    insightHi: insight.hi,
    insightEn: insight.en,
    personalImpactHi: personal.hi,
    personalImpactEn: personal.en,
    personalTone: personal.tone,
  };
}

const orbitalTrajectoryCache = new Map<
  string,
  {
    points: { dayOffset: number; siderealLon: number }[];
    totalAngularSpan: number;
    hasRetrogradeLoop: boolean;
  }
>();

export function buildObservatorySceneData(options: {
  natalKundali: KundaliData;
  transitDate: Date;
  city: CityLocation;
  mode: ObservatoryChartMode;
  partnerKundali?: KundaliData | null;
  vargaChart?: ObservatoryVargaChart;
  dashaHighlight?: ObservatoryDashaHighlight | null;
  savHouses?: ObservatorySavHouseItem[];
}): {
  transitKundali: KundaliData;
  primaryNodes: ObservatoryPlanetNode[];
  overlayNodes: ObservatoryPlanetNode[];
  aspects: ObservatoryAspectChord[];
  peakTransits: PeakGocharTransit[];
  orbitalArcs: ObservatoryOrbitalArc[];
} {
  const {
    natalKundali,
    transitDate,
    city,
    mode,
    partnerKundali,
    vargaChart = 'd1',
    dashaHighlight = null,
    savHouses = [],
  } = options;

  const y = transitDate.getFullYear();
  const m = String(transitDate.getMonth() + 1).padStart(2, '0');
  const d = String(transitDate.getDate()).padStart(2, '0');
  const hh = String(transitDate.getHours()).padStart(2, '0');
  const mm = String(transitDate.getMinutes()).padStart(2, '0');

  const transitKundali = calculateFastPlanetPositions({
    name: 'Gochar',
    birthDateStr: `${y}-${m}-${d}`,
    birthTimeStr: `${hh}:${mm}`,
    city,
  });

  const activeNatalLagnaRashi = getVargaLongitudeProjection(
    natalKundali.lagnaLon,
    vargaChart
  ).rashiIndex;

  const primaryNodes: ObservatoryPlanetNode[] =
    mode === 'sky'
      ? transitKundali.planets.map((p) =>
          toObservatoryNode(p, 'transit', activeNatalLagnaRashi, vargaChart)
        )
      : natalKundali.planets.map((p) =>
          toObservatoryNode(p, 'natal', activeNatalLagnaRashi, vargaChart)
        );

  const overlayNodes: ObservatoryPlanetNode[] = [];
  if (mode === 'natal') {
    transitKundali.planets.forEach((p) => {
      overlayNodes.push(
        toObservatoryNode(p, 'transit', activeNatalLagnaRashi, vargaChart)
      );
    });
  } else if (mode === 'synastry' && partnerKundali) {
    partnerKundali.planets.forEach((p) => {
      overlayNodes.push(
        toObservatoryNode(p, 'synastry', activeNatalLagnaRashi, vargaChart)
      );
    });
  }

  const aspects = computeObservatoryAspects(
    primaryNodes,
    mode === 'synastry' ? overlayNodes : [],
    activeNatalLagnaRashi,
    mode === 'natal' ? overlayNodes : [],
    dashaHighlight,
    savHouses
  );
  const peakTransits = computePeakGocharTransits(
    natalKundali,
    transitKundali
  );

  const transitAnchorMs =
    Date.UTC(
      transitDate.getFullYear(),
      transitDate.getMonth(),
      transitDate.getDate(),
      transitDate.getHours(),
      transitDate.getMinutes(),
      0
    ) -
    cityAtLocal(city, transitDate.getFullYear(), transitDate.getMonth() + 1, transitDate.getDate()).tzOffset * 3600 * 1000;
  const arcSourceNodes =
    mode === 'sky'
      ? primaryNodes
      : mode === 'natal'
        ? overlayNodes
        : [];

  const orbitalArcs: ObservatoryOrbitalArc[] = arcSourceNodes.map((node) => {
    const stepDays =
      node.key === 'moon'
        ? 0.25
        : node.key === 'mercury' ||
            node.key === 'venus' ||
            node.key === 'sun' ||
            node.key === 'mars'
          ? 0.5
          : 1;
    const steps = Math.round(30 / stepDays);
    // Cache raw ephemeris trajectory curves at 10-minute resolution (192-entry LRU)
    const arcCacheBucket = Math.round(transitAnchorMs / 600000);
    const arcTrajectoryKey = `${node.key}:${arcCacheBucket}:${stepDays}`;
    let cachedTraj = orbitalTrajectoryCache.get(arcTrajectoryKey);
    if (!cachedTraj) {
      const points: { dayOffset: number; siderealLon: number }[] = [];
      let totalAngularSpan = 0;
      let prevLon: number | null = null;
      let prevSignedDir = 0;
      let hasRetrogradeLoop = false;

      for (let i = 0; i <= steps; i++) {
        const dayOffset = i * stepDays;
        const sampleMs = transitAnchorMs + dayOffset * 86400000;
        const lon = getSinglePlanetSiderealLonAtTimestamp(node.key, sampleMs);
        if (prevLon !== null) {
          totalAngularSpan += shortestAngleDiff(prevLon, lon);
          const signed = ((lon - prevLon + 540) % 360) - 180;
          if (Math.abs(signed) > 0.0005) {
            const dir = Math.sign(signed);
            if (prevSignedDir !== 0 && dir !== prevSignedDir) {
              hasRetrogradeLoop = true;
            }
            prevSignedDir = dir;
          }
        }
        prevLon = lon;
        points.push({
          dayOffset,
          siderealLon: lon,
        });
      }
      cachedTraj = { points, totalAngularSpan, hasRetrogradeLoop };
      if (orbitalTrajectoryCache.size >= 192) {
        const oldestKey = orbitalTrajectoryCache.keys().next().value;
        if (oldestKey) orbitalTrajectoryCache.delete(oldestKey);
      }
      orbitalTrajectoryCache.set(arcTrajectoryKey, cachedTraj);
    }
    const { points, totalAngularSpan, hasRetrogradeLoop } = cachedTraj;

    const endSiderealLon = points[points.length - 1]?.siderealLon ?? node.siderealLon;
    const normEndLon = ((endSiderealLon % 360) + 360) % 360;
    const endRashiIndex = Math.floor(normEndLon / 30) % 12;
    const degInEndRashi = normEndLon - endRashiIndex * 30;
    const meta = PLANET_VISUAL_META[node.key];
    const startHouse = node.house;
    const endHouse = ((endRashiIndex - activeNatalLagnaRashi + 12) % 12) + 1;
    const startDomEn = HOUSE_DOMAIN_SHORT_EN[(startHouse - 1 + 12) % 12];
    const endDomEn = HOUSE_DOMAIN_SHORT_EN[(endHouse - 1 + 12) % 12];
    const startDomHi = HOUSE_DOMAIN_SHORT_HI[(startHouse - 1 + 12) % 12];
    const endDomHi = HOUSE_DOMAIN_SHORT_HI[(endHouse - 1 + 12) % 12];
    const pShortEn = meta.nameEn.split(' ')[0];
    const isNatBenefic =
      node.key === 'jupiter' || node.key === 'venus' || node.key === 'moon' || node.key === 'mercury';

    const endSav = savHouses.find((h) => h.houseNumber === endHouse);
    const isMaha = dashaHighlight?.mahadashaKey === node.key;
    const isAntar = dashaHighlight?.antardashaKey === node.key;

    let pathTone: 'shubh' | 'madhyam' | 'sanyam' = hasRetrogradeLoop
      ? 'sanyam'
      : isNatBenefic
        ? 'shubh'
        : 'madhyam';
    if (!hasRetrogradeLoop && ((endSav && endSav.savBindus >= 30) || isMaha) && pathTone === 'madhyam') {
      pathTone = 'shubh';
    } else if (endSav && endSav.savBindus < 24 && !isNatBenefic) {
      pathTone = 'sanyam';
    }

    const dashaBoostEn = isMaha
      ? 'Mahadasha Lord Active'
      : isAntar
        ? 'Antardasha Lord Active'
        : undefined;
    const dashaBoostHi = isMaha
      ? 'महादशानाथ सक्रिय'
      : isAntar
        ? 'अन्तर्दशानाथ सक्रिय'
        : undefined;

    const savContextEn = endSav
      ? `H${endHouse} SAV ${endSav.savBindus} pts (${endSav.tier === 'strong' ? 'Strong Support' : endSav.tier === 'effort' ? 'Needs Care' : 'Balanced'})`
      : undefined;
    const savContextHi = endSav
      ? `भाव ${endHouse} SAV ${endSav.savBindus} बिंदु (${endSav.tier === 'strong' ? 'उत्तम बल' : endSav.tier === 'effort' ? 'सावधान' : 'संतुलित'})`
      : undefined;

    const endD9 = getVargaLongitudeProjection(normEndLon, 'd9');
    const endD9Dig = getPlanetDignityInRashi(node.key, endD9.rashiIndex);
    const navamshaLinkEn = `End D-9: ${RASHI_NAMES_EN[endD9.rashiIndex]} (${endD9Dig.dignity})`;
    const navamshaLinkHi = `अंत D-9: ${RASHI_NAMES_HI[endD9.rashiIndex]} (${endD9Dig.dignityLabelHi})`;

    const personalEffectEn =
      node.key === 'moon'
        ? `Over 30 days, Moon completes a full cycle through all 12 houses of your Kundali, refreshing emotional focus and ${PLANET_PSYCH_EN.moon}.`
        : startHouse !== endHouse
          ? `${pShortEn} shifts from your House ${startHouse} (${startDomEn}) into House ${endHouse} (${endDomEn}), turning attention toward ${endDomEn.toLowerCase()}${hasRetrogradeLoop ? ' (with a retrograde review loop).' : '.'}`
          : `${pShortEn} steadily deepens themes of your House ${startHouse} (${startDomEn})${hasRetrogradeLoop ? ' with a retrograde pause for reflection.' : '.'}`;

    const personalEffectHi =
      node.key === 'moon'
        ? 'अगले ३० दिनों में चन्द्रमा आपकी कुंडली के सभी १२ भावों का भ्रमण पूरा कर मन व भावनात्मक लय को नया रूप देंगे।'
        : startHouse !== endHouse
          ? `${node.nameHi} का ३०-दिवसीय पथ आपके ${startHouse}वें भाव (${startDomHi}) से ${endHouse}वें भाव (${endDomHi}) में प्रवेश कर नए परिणाम सक्रिय करेगा${hasRetrogradeLoop ? ' (वक्री पुनरावलोकन सहित)।' : '।'}`
          : `${node.nameHi} अगले ३० दिनों तक आपके ${startHouse}वें भाव (${startDomHi}) में रहकर ${PLANET_PSYCH_HI[node.key]} को सुदृढ़ करेंगे।`;

    return {
      nodeId: node.id,
      planetKey: node.key,
      color: node.color,
      glowColor: meta.glowColor,
      orbitRadius: node.orbitRadius,
      latDeg: node.latDeg,
      spanDeg: totalAngularSpan,
      endSiderealLon: normEndLon,
      endRashiIndex,
      endRashiNameHi: RASHI_NAMES_HI[endRashiIndex] ?? node.rashiNameHi,
      endRashiNameEn: RASHI_NAMES_EN[endRashiIndex] ?? node.rashiNameEn,
      endDegreeFormatted: formatOrbArcMin(degInEndRashi),
      crossesSign: endRashiIndex !== node.rashiIndex || totalAngularSpan >= 30,
      hasRetrogradeLoop,
      points,
      startHouse,
      endHouse,
      dashaBoostHi,
      dashaBoostEn,
      savBindus: endSav?.savBindus,
      savContextHi,
      savContextEn,
      navamshaLinkHi,
      navamshaLinkEn,
      personalEffectHi,
      personalEffectEn,
      personalTone: pathTone,
    };
  });

  return {
    transitKundali,
    primaryNodes,
    overlayNodes,
    aspects,
    peakTransits,
    orbitalArcs,
  };
}

const SIGN_RULER_KEYS: PlanetKey[] = [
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

const HOUSE_DOMAIN_SHORT_HI = [
  'व्यक्तित्व व स्वास्थ्य',
  'धन व वाणी',
  'साहस व प्रयास',
  'सुख व गृह',
  'बुद्धि व सृजन',
  'सेवा व अनुशासन',
  'संबंध व साझेदारी',
  'गहन परिवर्तन',
  'भाग्य व धर्म',
  'कर्म व प्रतिष्ठा',
  'लाभ व इच्छापूर्ति',
  'विश्राम व अंतर्दृष्टि',
];

const HOUSE_DOMAIN_SHORT_EN = [
  'Self & Vitality',
  'Wealth & Speech',
  'Courage & Drive',
  'Home & Inner Peace',
  'Intellect & Creativity',
  'Work & Wellness',
  'Partnerships',
  'Transformation',
  'Fortune & Wisdom',
  'Career & Status',
  'Gains & Networks',
  'Rest & Intuition',
];

const PLANET_PSYCH_EN: Record<PlanetKey, string> = {
  sun: 'clarity, confidence, and leadership',
  moon: 'emotional sensitivity, intuition, and rhythm',
  mars: 'courage, execution, and assertive drive',
  mercury: 'analytical speech, logic, and adaptability',
  jupiter: 'wisdom, growth, and protective grace',
  venus: 'harmony, creativity, and comfort',
  saturn: 'patience, structure, and long-term mastery',
  rahu: 'ambition, innovation, and intense focus',
  ketu: 'detachment, spiritual insight, and precision',
};

const PLANET_PSYCH_HI: Record<PlanetKey, string> = {
  sun: 'आत्मविश्वास, स्पष्टता और नेतृत्व',
  moon: 'मन, भावनात्मक संवेदनशीलता और अंतर्ज्ञान',
  mars: 'साहस, सक्रियता और संकल्प शक्ति',
  mercury: 'संवाद, तर्क और व्यावहारिक बुद्धि',
  jupiter: 'विवेक, विस्तार और गुरु-कृपा',
  venus: 'सौहार्द, कला और संबंध मधुरता',
  saturn: 'धैर्य, अनुशासन और दीर्घकालिक स्थिरता',
  rahu: 'तीव्र महत्वाकांक्षा और नवीन दृष्टिकोण',
  ketu: 'वैराग्य, सूक्ष्म अंतर्दृष्टि और ध्यान',
};

function getRuledHousesForLagna(key: PlanetKey, lagnaRashiIndex: number): number[] {
  const houses: number[] = [];
  for (let i = 0; i < 12; i++) {
    if (SIGN_RULER_KEYS[i] === key) {
      houses.push(((i - lagnaRashiIndex + 12) % 12) + 1);
    }
  }
  return houses;
}

function buildPersonalizedPlanetImpact(
  p: KundaliPlanetPosition,
  layer: 'natal' | 'transit' | 'synastry',
  lagnaRashiIndex: number
): { hi: string; en: string; tone: 'shubh' | 'madhyam' | 'sanyam' } {
  const ruled = getRuledHousesForLagna(p.key, lagnaRashiIndex);
  const ruledStrEn = ruled.length > 0 ? `ruling H${ruled.join('/H')}` : 'shadow node';
  const ruledStrHi = ruled.length > 0 ? `${ruled.join(' व ')}वें भाव के स्वामी` : 'छाया ग्रह';
  const hIdx = Math.max(0, Math.min(11, p.house - 1));
  const domHi = HOUSE_DOMAIN_SHORT_HI[hIdx];
  const domEn = HOUSE_DOMAIN_SHORT_EN[hIdx];

  const isNaturalBenefic =
    p.key === 'jupiter' || p.key === 'venus' || p.key === 'moon' || p.key === 'mercury';
  const tone: 'shubh' | 'madhyam' | 'sanyam' =
    p.dignity === 'exalted' || p.dignity === 'own' || (isNaturalBenefic && !p.isRetrograde)
      ? 'shubh'
      : p.dignity === 'debilitated' || p.isRetrograde
        ? 'sanyam'
        : 'madhyam';

  if (layer === 'transit') {
    return {
      tone,
      hi: `आपके ${p.house}वें भाव (${domHi}) से गोचर कर ${ruledStrHi} के रूप में ${PLANET_PSYCH_HI[p.key]} को सक्रिय कर रहे हैं${p.isRetrograde ? '—आत्ममंथन व धैर्य रखें।' : '।'}`,
      en: `Transiting your House ${p.house} (${domEn}) while ${ruledStrEn}, activating ${PLANET_PSYCH_EN[p.key]}${p.isRetrograde ? ' — favors review and patience.' : '.'}`,
    };
  }
  if (layer === 'synastry') {
    return {
      tone,
      hi: `साथी का यह ग्रह आपके ${p.house}वें भाव (${domHi}) को स्पर्श कर आप में ${PLANET_PSYCH_HI[p.key]} का अनुभव जगाता है।`,
      en: `Partner's placement touches your House ${p.house} (${domEn}), stimulating ${PLANET_PSYCH_EN[p.key]} in your shared bond.`,
    };
  }
  return {
    tone,
    hi: `आपकी कुंडली में ${ruledStrHi} होकर ${p.house}वें भाव (${domHi}) में ${p.dignityLabelHi} स्थिति से ${PLANET_PSYCH_HI[p.key]} प्रदान करते हैं।`,
    en: `In your chart (${ruledStrEn}), seated in House ${p.house} (${domEn}), shaping ${PLANET_PSYCH_EN[p.key]}.`,
  };
}

function buildPersonalizedAspectEffect(options: {
  a: ObservatoryPlanetNode;
  b: ObservatoryPlanetNode;
  kind: ObservatoryAspectKind;
  orbDeg: number;
  labelHi: string;
  labelEn: string;
  lagnaRashiIndex: number;
  isCrossTransit?: boolean;
  dashaHighlight?: ObservatoryDashaHighlight | null;
  savHouses?: ObservatorySavHouseItem[];
}): {
  titleHi: string;
  titleEn: string;
  hi: string;
  en: string;
  tone: 'shubh' | 'madhyam' | 'sanyam';
  dashaBoostHi?: string;
  dashaBoostEn?: string;
  savBindus?: number;
  savContextHi?: string;
  savContextEn?: string;
  navamshaLinkHi?: string;
  navamshaLinkEn?: string;
} {
  const {
    a,
    b,
    kind,
    orbDeg,
    labelHi,
    labelEn,
    lagnaRashiIndex,
    isCrossTransit,
    dashaHighlight,
    savHouses = [],
  } = options;
  const aShortEn = a.nameEn.split(' ')[0];
  const bShortEn = b.nameEn.split(' ')[0];
  const aDomEn = HOUSE_DOMAIN_SHORT_EN[(a.house - 1 + 12) % 12];
  const bDomEn = HOUSE_DOMAIN_SHORT_EN[(b.house - 1 + 12) % 12];
  const aDomHi = HOUSE_DOMAIN_SHORT_HI[(a.house - 1 + 12) % 12];
  const bDomHi = HOUSE_DOMAIN_SHORT_HI[(b.house - 1 + 12) % 12];

  const aRuled = getRuledHousesForLagna(a.key, lagnaRashiIndex);
  const aRuledNoteEn = aRuled.length > 0 ? ` (lord of H${aRuled.join('/H')})` : '';
  const aRuledNoteHi = aRuled.length > 0 ? ` (${aRuled.join('/')} भाव स्वामी)` : '';

  const aBenefic = a.key === 'jupiter' || a.key === 'venus' || a.key === 'moon' || a.key === 'mercury';
  const bBenefic = b.key === 'jupiter' || b.key === 'venus' || b.key === 'moon' || b.key === 'mercury';

  let tone: 'shubh' | 'madhyam' | 'sanyam' =
    kind === 'trine' || (kind === 'conjunction' && (aBenefic || bBenefic) && !(a.key === 'rahu' || b.key === 'saturn'))
      ? 'shubh'
      : kind === 'square' || a.key === 'saturn' || a.key === 'mars' || a.key === 'rahu'
        ? 'sanyam'
        : 'madhyam';

  // Dasha & SAV Bindus Weighting
  const isMahaA = dashaHighlight?.mahadashaKey === a.key;
  const isMahaB = dashaHighlight?.mahadashaKey === b.key;
  const isAntarA = dashaHighlight?.antardashaKey === a.key;
  const isAntarB = dashaHighlight?.antardashaKey === b.key;
  const targetSav = savHouses.find((h) => h.houseNumber === b.house);
  const savBindus = targetSav?.savBindus;

  if (targetSav && targetSav.savBindus >= 30 && tone === 'madhyam') {
    tone = 'shubh';
  } else if (targetSav && targetSav.savBindus < 24 && (kind === 'square' || !aBenefic)) {
    tone = 'sanyam';
  }

  let dashaBoostEn: string | undefined;
  let dashaBoostHi: string | undefined;
  if (isMahaA || isMahaB) {
    const dKey = isMahaA ? a.key : b.key;
    const dNameHi = isMahaA ? a.nameHi : b.nameHi;
    dashaBoostEn = `Mahadasha Lord (${PLANET_VISUAL_META[dKey].nameEn.split(' ')[0]}) Amplified`;
    dashaBoostHi = `सक्रिय महादशानाथ (${dNameHi}) द्वारा प्रबलित`;
  } else if (isAntarA || isAntarB) {
    const dKey = isAntarA ? a.key : b.key;
    const dNameHi = isAntarA ? a.nameHi : b.nameHi;
    dashaBoostEn = `Antardasha Lord (${PLANET_VISUAL_META[dKey].nameEn.split(' ')[0]}) Active`;
    dashaBoostHi = `अन्तर्दशानाथ (${dNameHi}) सक्रिय`;
  }

  const savContextEn = targetSav
    ? `H${b.house} SAV ${targetSav.savBindus} pts · ${
        targetSav.tier === 'strong'
          ? 'High Receptivity'
          : targetSav.tier === 'effort'
            ? 'Effort Zone'
            : 'Steady Support'
      }`
    : undefined;
  const savContextHi = targetSav
    ? `भाव ${b.house} SAV ${targetSav.savBindus} बिंदु · ${
        targetSav.tier === 'strong'
          ? 'सुदृढ़ आधार'
          : targetSav.tier === 'effort'
            ? 'संयम अपेक्षित'
            : 'संतुलित बल'
      }`
    : undefined;

  const navamshaLinkEn =
    a.navamshaRashiNameEn && b.navamshaRashiNameEn
      ? `D-9: ${aShortEn} in ${a.navamshaRashiNameEn} · ${bShortEn} in ${b.navamshaRashiNameEn}${a.isVargottama || b.isVargottama ? ' (Vargottama)' : ''}`
      : undefined;
  const navamshaLinkHi =
    a.navamshaRashiNameHi && b.navamshaRashiNameHi
      ? `D-9: ${a.nameHi} (${a.navamshaRashiNameHi}) · ${b.nameHi} (${b.navamshaRashiNameHi})${a.isVargottama || b.isVargottama ? ' · वर्गोत्तम' : ''}`
      : undefined;

  const modeLeadEn = isCrossTransit ? 'Live Transit ' : '';
  const modeLeadHi = isCrossTransit ? 'वर्तमान गोचर ' : '';

  if (kind === 'conjunction') {
    return {
      tone,
      dashaBoostHi,
      dashaBoostEn,
      savBindus,
      savContextHi,
      savContextEn,
      navamshaLinkHi,
      navamshaLinkEn,
      titleHi: `${modeLeadHi}${a.nameHi} + ${b.nameHi} युति (${orbDeg.toFixed(1)}°)`,
      titleEn: `${modeLeadEn}${aShortEn} + ${bShortEn} Conjunction (${orbDeg.toFixed(1)}°)`,
      hi: `आपके ${a.house}वें भाव (${aDomHi}) में ${a.nameHi}${aRuledNoteHi} व ${b.nameHi} का संयोग ${PLANET_PSYCH_HI[a.key]} और ${PLANET_PSYCH_HI[b.key]} को एक साथ केंद्रित करता है।`,
      en: `Uniting in your House ${a.house} (${aDomEn}), ${aShortEn}${aRuledNoteEn} and ${bShortEn} blend ${PLANET_PSYCH_EN[a.key]} with ${PLANET_PSYCH_EN[b.key]} directly in your life.`,
    };
  }
  if (kind === 'trine') {
    return {
      tone,
      dashaBoostHi,
      dashaBoostEn,
      savBindus,
      savContextHi,
      savContextEn,
      navamshaLinkHi,
      navamshaLinkEn,
      titleHi: `${modeLeadHi}${a.nameHi} ↔ ${b.nameHi} त्रिकोण (${orbDeg.toFixed(1)}°)`,
      titleEn: `${modeLeadEn}${aShortEn} ↔ ${bShortEn} 120° Trine (${orbDeg.toFixed(1)}°)`,
      hi: `आपके ${a.house}वें (${aDomHi}) व ${b.house}वें (${bDomHi}) भाव के बीच सहज भाग्य-प्रवाह—${PLANET_PSYCH_HI[a.key]} से शुभ अवसर बनते हैं।`,
      en: `A harmonious 120° flow links your House ${a.house} (${aDomEn}) and House ${b.house} (${bDomEn}), amplifying ease, insight, and ${PLANET_PSYCH_EN[a.key]}.`,
    };
  }
  if (kind === 'square') {
    return {
      tone,
      dashaBoostHi,
      dashaBoostEn,
      savBindus,
      savContextHi,
      savContextEn,
      navamshaLinkHi,
      navamshaLinkEn,
      titleHi: `${modeLeadHi}${a.nameHi} ⚡ ${b.nameHi} केंद्र-द्वंद्व (${orbDeg.toFixed(1)}°)`,
      titleEn: `${modeLeadEn}${aShortEn} ⚡ ${bShortEn} 90° Square (${orbDeg.toFixed(1)}°)`,
      hi: `आपके ${a.house}वें (${aDomHi}) व ${b.house}वें (${bDomHi}) भाव में कर्म-दबाव: जल्दबाज़ी से बचकर ${PLANET_PSYCH_HI[a.key]} व ${PLANET_PSYCH_HI[b.key]} में संतुलन साधें।`,
      en: `Dynamic friction between your House ${a.house} (${aDomEn}) and House ${b.house} (${bDomEn}) pushes decisive action—balance urgency with patience.`,
    };
  }
  return {
    tone,
    dashaBoostHi,
    dashaBoostEn,
    savBindus,
    savContextHi,
    savContextEn,
    navamshaLinkHi,
    navamshaLinkEn,
    titleHi: `${modeLeadHi}${a.nameHi} → ${b.nameHi} (${labelHi})`,
    titleEn: `${modeLeadEn}${aShortEn} → ${bShortEn} (${labelEn})`,
    hi: `${a.nameHi}${aRuledNoteHi} आपके ${a.house}वें भाव (${aDomHi}) से ${b.house}वें भाव (${bDomHi}) स्थित ${b.nameHi} पर दृष्टि डालकर ${PLANET_PSYCH_HI[b.key]} को प्रभावित कर रहे हैं।`,
    en: `From your House ${a.house} (${aDomEn}), ${aShortEn}${aRuledNoteEn} casts ${labelEn} onto ${bShortEn} in House ${b.house} (${bDomEn}), steering ${PLANET_PSYCH_EN[b.key]}.`,
  };
}

function getParashariDrishtiHouses(key: PlanetKey): number[] {
  if (key === 'mars') return [4, 7, 8];
  if (key === 'jupiter' || key === 'rahu' || key === 'ketu') return [5, 7, 9];
  if (key === 'saturn') return [3, 7, 10];
  return [7];
}

export function computeObservatoryAspects(
  primaryNodes: ObservatoryPlanetNode[],
  synastryNodes: ObservatoryPlanetNode[],
  lagnaRashiIndex = 0,
  transitNodesForNatalCross: ObservatoryPlanetNode[] = [],
  dashaHighlight: ObservatoryDashaHighlight | null = null,
  savHouses: ObservatorySavHouseItem[] = []
): ObservatoryAspectChord[] {
  const chords: ObservatoryAspectChord[] = [];
  const seen = new Set<string>();

  const targetPool =
    synastryNodes.length > 0 ? synastryNodes : primaryNodes;

  const pushChord = (
    a: ObservatoryPlanetNode,
    b: ObservatoryPlanetNode,
    kind: ObservatoryAspectKind,
    labelHi: string,
    labelEn: string,
    orbDeg: number,
    color: string,
    dashed: boolean,
    isCrossTransit = false
  ) => {
    const key = `${a.id}__${b.id}__${kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    const eff = buildPersonalizedAspectEffect({
      a,
      b,
      kind,
      orbDeg,
      labelHi,
      labelEn,
      lagnaRashiIndex,
      isCrossTransit,
      dashaHighlight,
      savHouses,
    });

    const orbFactor =
      kind === 'parashari'
        ? Math.max(0.28, 1 - orbDeg / 26)
        : Math.max(0.32, 1 - orbDeg / 9.5);
    const kindBase =
      kind === 'parashari'
        ? 0.56 + 0.36 * orbFactor
        : kind === 'conjunction'
          ? 0.54 + 0.38 * orbFactor
          : kind === 'trine'
            ? 0.46 + 0.38 * orbFactor
            : 0.36 + 0.36 * orbFactor;
    const dignityBonus =
      a.dignity === 'exalted' || a.dignity === 'own' || a.isVargottama ? 0.06 : 0;
    const dashaBonus = eff.dashaBoostEn ? 0.08 : 0;
    const savBonus =
      typeof eff.savBindus === 'number' && eff.savBindus >= 30
        ? 0.05
        : typeof eff.savBindus === 'number' && eff.savBindus < 24
          ? -0.05
          : 0;
    const balaScore = Number(
      Math.max(0.25, Math.min(1.0, kindBase + dignityBonus + dashaBonus + savBonus)).toFixed(3)
    );
    const balaVirupas = Math.round(balaScore * 60);
    const balaPct = Math.round(balaScore * 100);
    const balaTier: 'strong' | 'moderate' | 'mild' =
      balaScore >= 0.78 ? 'strong' : balaScore >= 0.55 ? 'moderate' : 'mild';
    const balaLabelEn = `${balaPct}% Bala · ${balaVirupas}/60 Virupa`;
    const balaLabelHi = `${balaPct}% बल · ${balaVirupas}/60 विरुपा`;

    chords.push({
      id: key,
      fromId: a.id,
      toId: b.id,
      fromKey: a.key,
      toKey: b.key,
      fromNameHi: a.nameHi,
      fromNameEn: a.nameEn,
      toNameHi: b.nameHi,
      toNameEn: b.nameEn,
      fromHouse: a.house,
      toHouse: b.house,
      kind,
      labelHi,
      labelEn,
      orbDeg,
      color,
      dashed,
      isCrossTransit,
      dashaBoostHi: eff.dashaBoostHi,
      dashaBoostEn: eff.dashaBoostEn,
      savBindus: eff.savBindus,
      savContextHi: eff.savContextHi,
      savContextEn: eff.savContextEn,
      navamshaLinkHi: eff.navamshaLinkHi,
      navamshaLinkEn: eff.navamshaLinkEn,
      balaScore,
      balaVirupas,
      balaTier,
      balaLabelHi,
      balaLabelEn,
      personalEffectTitleHi: eff.titleHi,
      personalEffectTitleEn: eff.titleEn,
      personalEffectHi: eff.hi,
      personalEffectEn: eff.en,
      personalTone: eff.tone,
    });
  };

  for (let i = 0; i < primaryNodes.length; i++) {
    const a = primaryNodes[i];
    const startJ = synastryNodes.length > 0 ? 0 : i + 1;

    for (let j = startJ; j < targetPool.length; j++) {
      const b = targetPool[j];
      if (a.id === b.id) continue;

      const diff = shortestAngleDiff(a.siderealLon, b.siderealLon);

      if (diff <= 8) {
        pushChord(a, b, 'conjunction', 'युति (0°)', 'Conjunction (0°)', diff, '#D97706', false);
      }
      if (Math.abs(diff - 120) <= 7) {
        pushChord(a, b, 'trine', 'नवपंचम त्रिकोण (120°)', 'Trine (120°)', Math.abs(diff - 120), '#0D9488', false);
      }
      if (Math.abs(diff - 90) <= 6.5) {
        pushChord(a, b, 'square', 'केंद्र समकोण (90°)', 'Square (90°)', Math.abs(diff - 90), '#E11D48', true);
      }

      const relHouseAtoB = ((b.rashiIndex - a.rashiIndex + 12) % 12) + 1;
      const aDrishtis = getParashariDrishtiHouses(a.key);
      if (aDrishtis.includes(relHouseAtoB)) {
        const aspectOrb = Math.abs(
          ((b.siderealLon - a.siderealLon + 360) % 360) - (relHouseAtoB - 1) * 30
        );
        pushChord(
          a,
          b,
          'parashari',
          `${relHouseAtoB}वीं पराशरी दृष्टि`,
          `${relHouseAtoB}th Parashari Drishti`,
          aspectOrb,
          '#6366F1',
          true
        );
      }
    }
  }

  // Tight Live Transit -> Natal Drishti links in Natal+Transit mode (top 6 tightest <= 6°)
  if (transitNodesForNatalCross.length > 0) {
    const candidates: {
      t: ObservatoryPlanetNode;
      n: ObservatoryPlanetNode;
      kind: ObservatoryAspectKind;
      labelHi: string;
      labelEn: string;
      orb: number;
      color: string;
      dashed: boolean;
    }[] = [];

    transitNodesForNatalCross.forEach((t) => {
      if (t.key === 'ketu') return;
      primaryNodes.forEach((n) => {
        const diff = shortestAngleDiff(t.siderealLon, n.siderealLon);
        if (diff <= 5.5) {
          candidates.push({
            t,
            n,
            kind: 'conjunction',
            labelHi: 'गोचर युति (0°)',
            labelEn: 'Transit Conjunction',
            orb: diff,
            color: '#F59E0B',
            dashed: false,
          });
        } else if (Math.abs(diff - 120) <= 5.5) {
          candidates.push({
            t,
            n,
            kind: 'trine',
            labelHi: 'गोचर त्रिकोण (120°)',
            labelEn: 'Transit Trine (120°)',
            orb: Math.abs(diff - 120),
            color: '#14B8A6',
            dashed: false,
          });
        } else if (Math.abs(diff - 90) <= 5.0) {
          candidates.push({
            t,
            n,
            kind: 'square',
            labelHi: 'गोचर केंद्र (90°)',
            labelEn: 'Transit Square (90°)',
            orb: Math.abs(diff - 90),
            color: '#FB7185',
            dashed: true,
          });
        }
      });
    });

    candidates
      .sort((x, y) => x.orb - y.orb)
      .slice(0, 6)
      .forEach((c) => {
        pushChord(
          c.t,
          c.n,
          c.kind,
          c.labelHi,
          c.labelEn,
          c.orb,
          c.color,
          c.dashed,
          true
        );
      });
  }

  return chords;
}

export function computePeakGocharTransits(
  natalKundali: KundaliData,
  transitKundali: KundaliData
): PeakGocharTransit[] {
  const results: PeakGocharTransit[] = [];
  const targets: {
    kind: 'conjunction' | 'trine' | 'square' | 'opposition';
    angle: number;
    maxOrb: number;
    labelHi: string;
    labelEn: string;
    tone: 'shubh' | 'madhyam' | 'sanyam';
  }[] = [
    {
      kind: 'conjunction',
      angle: 0,
      maxOrb: 6,
      labelHi: 'युति (0°)',
      labelEn: 'conjunct Natal',
      tone: 'shubh',
    },
    {
      kind: 'trine',
      angle: 120,
      maxOrb: 6,
      labelHi: 'नवपंचम त्रिकोण (120°)',
      labelEn: 'trine Natal',
      tone: 'shubh',
    },
    {
      kind: 'opposition',
      angle: 180,
      maxOrb: 5.5,
      labelHi: 'सप्तम समसप्तक (180°)',
      labelEn: 'opposite Natal',
      tone: 'madhyam',
    },
    {
      kind: 'square',
      angle: 90,
      maxOrb: 5,
      labelHi: 'चतुर्थ-दशम केंद्र (90°)',
      labelEn: 'square Natal',
      tone: 'sanyam',
    },
  ];

  for (const t of transitKundali.planets) {
    if (t.key === 'ketu') continue; // Rahu already mirrors exact axis
    for (const n of natalKundali.planets) {
      const diff = shortestAngleDiff(t.siderealLon, n.siderealLon);
      for (const spec of targets) {
        const orb = Math.abs(diff - spec.angle);
        if (orb <= spec.maxOrb) {
          const tEn = PLANET_VISUAL_META[t.key].nameEn.split(' ')[0];
          const nEn = PLANET_VISUAL_META[n.key].nameEn.split(' ')[0];
          const approxHours = Math.max(2, Math.round((orb / 0.9) * 24));
          const isNaturalBenefic =
            t.key === 'jupiter' || t.key === 'venus' || t.key === 'moon' || t.key === 'mercury';

          const tone: 'shubh' | 'madhyam' | 'sanyam' =
            spec.kind === 'square'
              ? 'sanyam'
              : spec.kind === 'trine' || (spec.kind === 'conjunction' && isNaturalBenefic)
                ? 'shubh'
                : 'madhyam';

          results.push({
            id: `${t.key}-${spec.kind}-${n.key}`,
            transitKey: t.key,
            natalKey: n.key,
            transitNameHi: t.nameHi,
            transitNameEn: tEn,
            natalNameHi: n.nameHi,
            natalNameEn: nEn,
            aspectKind: spec.kind,
            aspectLabelHi: spec.labelHi,
            aspectLabelEn: spec.labelEn,
            orbDeg: orb,
            orbFormatted: formatOrbArcMin(orb),
            exactnessScore: Math.max(1, Math.round(100 - (orb / spec.maxOrb) * 80)),
            tone,
            summaryHi:
              tone === 'shubh'
                ? `गोचर ${t.nameHi} और जन्म ${n.nameHi} के मध्य अत्यंत शुभ ${spec.labelHi} संयोग बन रहा है—सकारात्मक पहल व सद्भाव का समय।`
                : tone === 'sanyam'
                  ? `गोचर ${t.nameHi} की जन्म ${n.nameHi} से ${spec.labelHi} स्थिति सावधानी व धैर्य की अपेक्षा रखती है।`
                  : `गोचर ${t.nameHi} का जन्म ${n.nameHi} से ${spec.labelHi} संयोग सक्रिय होकर इस भाव को जाग्रत कर रहा है।`,
            summaryEn:
              tone === 'shubh'
                ? `Harmonious ${tEn} ${spec.labelEn} ${nEn} flow supports clarity, creativity, and gentle momentum.`
                : tone === 'sanyam'
                  ? `Dynamic tension between transit ${tEn} and natal ${nEn} calls for mindful pacing before major action.`
                  : `Transit ${tEn} directly activates natal ${nEn}, spotlighting House ${n.house} priorities.`,
            peakWindowHi:
              orb < 0.8
                ? 'चरम शिखर प्रभाव (आज सक्रिय)'
                : `~${approxHours} घंटे में सूक्ष्म शिखर`,
            peakWindowEn:
              orb < 0.8 ? 'Peak exactness active now' : `Exact within ~${approxHours} hrs`,
          });
        }
      }
    }
  }

  results.sort((a, b) => a.orbDeg - b.orbDeg);
  return results.slice(0, 5);
}

const MOOD_HISTORY_KEY = 'astropi_observatory_mood_v1';

export interface StoredMoodEntry {
  dateKey: string;
  moodId: DailyCheckinMoodId;
  rulingPlanet: PlanetKey;
  timestamp: number;
}

function toLocalMoodDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function loadTodayMoodEntry(date: Date): StoredMoodEntry | null {
  try {
    const raw = localStorage.getItem(MOOD_HISTORY_KEY);
    if (!raw) return null;
    const list = JSON.parse(raw) as StoredMoodEntry[];
    if (!Array.isArray(list)) return null;
    const key = toLocalMoodDateKey(date);
    return list.find((item) => item.dateKey === key) ?? null;
  } catch {
    return null;
  }
}

export function saveTodayMoodEntry(
  date: Date,
  moodId: DailyCheckinMoodId,
  rulingPlanet: PlanetKey
): StoredMoodEntry[] {
  const key = toLocalMoodDateKey(date);
  const entry: StoredMoodEntry = {
    dateKey: key,
    moodId,
    rulingPlanet,
    timestamp: Date.now(),
  };
  try {
    const raw = localStorage.getItem(MOOD_HISTORY_KEY);
    const prev = raw ? (JSON.parse(raw) as StoredMoodEntry[]) : [];
    const filtered = Array.isArray(prev)
      ? prev.filter((item) => item.dateKey !== key)
      : [];
    const next = [entry, ...filtered].slice(0, 30);
    localStorage.setItem(MOOD_HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [entry];
  }
}

export function getMoodLabel(
  mood: DailyMoodConfig,
  lang: AppLanguageMode
): string {
  return pickLang(lang, mood.labelHi, mood.labelEn, mood.labelHinglish);
}

// ============================================================================
// HORIZON ALT-AZIMUTH, SPEED / COMBUSTION / GRAHA YUDDHA, GRAHAN & TOUR
// ============================================================================

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function mod360Obs(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

function getCityUtcTimestampMs(date: Date, city: CityLocation): number {
  return (
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      0
    ) -
    cityAtLocal(city, date.getFullYear(), date.getMonth() + 1, date.getDate()).tzOffset * 3600 * 1000
  );
}

function getJulianDayFromUtcMs(utcMs: number): number {
  return utcMs / 86400000 + 2440587.5;
}

export const RAW_YOGATARA_STARS: Omit<
  YogataraStarPoint,
  'altDeg' | 'azDeg' | 'isAboveHorizon'
>[] = [
  { id: 'y0', nakIndex: 0, nakNameHi: 'अश्विनी', nakNameEn: 'Ashwini', starNameEn: 'Sheratan (β Ari)', starNameHi: 'शरातन (β मेष)', siderealLon: 9.8, eclipticLatDeg: 8.5, mag: 2.64, constellationGroup: 'aries' },
  { id: 'y1', nakIndex: 1, nakNameHi: 'भरणी', nakNameEn: 'Bharani', starNameEn: '41 Arietis', starNameHi: 'भरणी तारा', siderealLon: 24.1, eclipticLatDeg: 10.4, mag: 3.63, constellationGroup: 'aries' },
  { id: 'y2', nakIndex: 2, nakNameHi: 'कृत्तिका', nakNameEn: 'Krittika', starNameEn: 'Alcyone (Pleiades)', starNameHi: 'अलसियोनी (सप्तमातृका)', siderealLon: 35.9, eclipticLatDeg: 4.0, mag: 2.87, constellationGroup: 'taurus' },
  { id: 'y3', nakIndex: 3, nakNameHi: 'रोहिणी', nakNameEn: 'Rohini', starNameEn: 'Aldebaran (α Tau)', starNameHi: 'रोहिणी · एल्डेबरन', siderealLon: 45.7, eclipticLatDeg: -5.5, mag: 0.85, constellationGroup: 'taurus' },
  { id: 'y4', nakIndex: 4, nakNameHi: 'मृगशिरा', nakNameEn: 'Mrigashira', starNameEn: 'Meissa (λ Ori)', starNameHi: 'मृगशिरा · मेइसा', siderealLon: 59.6, eclipticLatDeg: -13.4, mag: 3.39, constellationGroup: 'orion' },
  { id: 'y5', nakIndex: 5, nakNameHi: 'आर्द्रा', nakNameEn: 'Ardra', starNameEn: 'Betelgeuse (α Ori)', starNameHi: 'आर्द्रा · बेटलगीज़', siderealLon: 64.7, eclipticLatDeg: -16.0, mag: 0.45, constellationGroup: 'orion' },
  { id: 'y6', nakIndex: 6, nakNameHi: 'पुनर्वसु', nakNameEn: 'Punarvasu', starNameEn: 'Pollux (β Gem)', starNameHi: 'पुनर्वसु · पोलक्स', siderealLon: 89.2, eclipticLatDeg: 6.7, mag: 1.14, constellationGroup: 'gemini' },
  { id: 'y7', nakIndex: 7, nakNameHi: 'पुष्य', nakNameEn: 'Pushya', starNameEn: 'Asellus Australis', starNameHi: 'पुष्य (δ कर्क)', siderealLon: 104.6, eclipticLatDeg: 0.1, mag: 3.94, constellationGroup: 'cancer' },
  { id: 'y8', nakIndex: 8, nakNameHi: 'आश्लेषा', nakNameEn: 'Ashlesha', starNameEn: 'Ashlesha (ε Hya)', starNameHi: 'आश्लेषा शीर्ष', siderealLon: 108.3, eclipticLatDeg: -11.1, mag: 3.38, constellationGroup: 'hydra' },
  { id: 'y9', nakIndex: 9, nakNameHi: 'मघा', nakNameEn: 'Magha', starNameEn: 'Regulus (α Leo)', starNameHi: 'मघा · रेगुलस', siderealLon: 125.8, eclipticLatDeg: 0.5, mag: 1.35, constellationGroup: 'leo' },
  { id: 'y10', nakIndex: 10, nakNameHi: 'पूर्वा फाल्गुनी', nakNameEn: 'Purva Phalguni', starNameEn: 'Zosma (δ Leo)', starNameHi: 'ज़ोस्मा (δ सिंह)', siderealLon: 137.3, eclipticLatDeg: 14.3, mag: 2.56, constellationGroup: 'leo' },
  { id: 'y11', nakIndex: 11, nakNameHi: 'उत्तरा फाल्गुनी', nakNameEn: 'Uttara Phalguni', starNameEn: 'Denebola (β Leo)', starNameHi: 'डेनेबोला (β सिंह)', siderealLon: 147.6, eclipticLatDeg: 12.3, mag: 2.14, constellationGroup: 'leo' },
  { id: 'y12', nakIndex: 12, nakNameHi: 'हस्त', nakNameEn: 'Hasta', starNameEn: 'Algorab (δ Crv)', starNameHi: 'हस्त · एल्गोरैब', siderealLon: 169.4, eclipticLatDeg: -12.2, mag: 2.95, constellationGroup: 'corvus' },
  { id: 'y13', nakIndex: 13, nakNameHi: 'चित्रा', nakNameEn: 'Chitra', starNameEn: 'Spica (α Vir)', starNameHi: 'चित्रा · स्पाइका', siderealLon: 179.8, eclipticLatDeg: -2.1, mag: 0.97, constellationGroup: 'virgo' },
  { id: 'y14', nakIndex: 14, nakNameHi: 'स्वाति', nakNameEn: 'Swati', starNameEn: 'Arcturus (α Boo)', starNameHi: 'स्वाति · आर्कटूरस', siderealLon: 180.2, eclipticLatDeg: 30.7, mag: -0.05, constellationGroup: 'bootes' },
  { id: 'y15', nakIndex: 15, nakNameHi: 'विशाखा', nakNameEn: 'Vishakha', starNameEn: 'Zubenelgenubi', starNameHi: 'विशाखा (α तुला)', siderealLon: 201.0, eclipticLatDeg: 0.3, mag: 2.75, constellationGroup: 'libra' },
  { id: 'y16', nakIndex: 16, nakNameHi: 'अनुराधा', nakNameEn: 'Anuradha', starNameEn: 'Dschubba (δ Sco)', starNameHi: 'अनुराधा (δ वृश्चिक)', siderealLon: 218.5, eclipticLatDeg: -1.9, mag: 2.29, constellationGroup: 'scorpius' },
  { id: 'y17', nakIndex: 17, nakNameHi: 'ज्येष्ठा', nakNameEn: 'Jyeshtha', starNameEn: 'Antares (α Sco)', starNameHi: 'ज्येष्ठा · एंटारेस', siderealLon: 225.7, eclipticLatDeg: -4.5, mag: 0.96, constellationGroup: 'scorpius' },
  { id: 'y18', nakIndex: 18, nakNameHi: 'मूल', nakNameEn: 'Mula', starNameEn: 'Shaula (λ Sco)', starNameHi: 'मूल · शौला', siderealLon: 240.5, eclipticLatDeg: -13.8, mag: 1.63, constellationGroup: 'scorpius' },
  { id: 'y19', nakIndex: 19, nakNameHi: 'पूर्वाषाढ़ा', nakNameEn: 'Purva Ashadha', starNameEn: 'Kaus Media (δ Sgr)', starNameHi: 'कौस मीडिया', siderealLon: 250.5, eclipticLatDeg: -6.5, mag: 2.7, constellationGroup: 'sagittarius' },
  { id: 'y20', nakIndex: 20, nakNameHi: 'उत्तराषाढ़ा', nakNameEn: 'Uttara Ashadha', starNameEn: 'Nunki (σ Sgr)', starNameHi: 'नुंकी (σ धनु)', siderealLon: 258.3, eclipticLatDeg: -3.5, mag: 2.05, constellationGroup: 'sagittarius' },
  { id: 'y21', nakIndex: 21, nakNameHi: 'श्रवण', nakNameEn: 'Shravana', starNameEn: 'Altair (α Aql)', starNameHi: 'श्रवण · आल्टेयर', siderealLon: 277.7, eclipticLatDeg: 29.3, mag: 0.77, constellationGroup: 'aquila' },
  { id: 'y22', nakIndex: 22, nakNameHi: 'धनिष्ठा', nakNameEn: 'Dhanishta', starNameEn: 'Rotanev (β Del)', starNameHi: 'धनिष्ठा (β डेल्फिनस)', siderealLon: 292.3, eclipticLatDeg: 31.9, mag: 3.63, constellationGroup: 'delphinus' },
  { id: 'y23', nakIndex: 23, nakNameHi: 'शतभिषा', nakNameEn: 'Shatabhisha', starNameEn: 'Sadachbia (γ Aqr)', starNameHi: 'शतभिषा (γ कुम्भ)', siderealLon: 312.6, eclipticLatDeg: 8.2, mag: 3.85, constellationGroup: 'aquarius' },
  { id: 'y24', nakIndex: 24, nakNameHi: 'पूर्व भाद्रपद', nakNameEn: 'Purva Bhadrapada', starNameEn: 'Markab (α Peg)', starNameHi: 'मर्कब (α पेगासस)', siderealLon: 329.4, eclipticLatDeg: 19.4, mag: 2.49, constellationGroup: 'pegasus' },
  { id: 'y25', nakIndex: 25, nakNameHi: 'उत्तर भाद्रपद', nakNameEn: 'Uttara Bhadrapada', starNameEn: 'Algenib (γ Peg)', starNameHi: 'एल्गेनिब (γ पेगासस)', siderealLon: 345.1, eclipticLatDeg: 12.6, mag: 2.83, constellationGroup: 'pegasus' },
  { id: 'y26', nakIndex: 26, nakNameHi: 'रेवती', nakNameEn: 'Revati', starNameEn: 'Revati (ζ Psc)', starNameHi: 'रेवती (ζ मीन)', siderealLon: 355.8, eclipticLatDeg: -0.2, mag: 5.2, constellationGroup: 'pisces' },
];

const NAKSHATRA_ASTERISM_SHAPES: {
  asterismHi: string;
  asterismEn: string;
  stars: NakshatraConstellationStar[];
  edges: [number, number][];
}[] = [
  // 0. Ashwini — Twin Horse Head (β/γ/α Arietis)
  { asterismHi: 'अश्वमुख (मेष युगल)', asterismEn: 'Horse Head (Aries Pair)', stars: [{ dLon: 0, lat: 0, mag: 2.6 }, { dLon: -0.8, lat: -1.6, mag: 3.9 }, { dLon: 3.1, lat: 1.4, mag: 2.0 }, { dLon: 4.9, lat: -0.8, mag: 4.2 }], edges: [[1, 0], [0, 2], [2, 3]] },
  // 1. Bharani — Musca/Aries Triangle (35/39/41 Ari)
  { asterismHi: 'त्रिकोण (योनिरूप)', asterismEn: 'Sacred Triangle (Aries)', stars: [{ dLon: 0, lat: 0, mag: 3.6 }, { dLon: -2.4, lat: -1.8, mag: 4.5 }, { dLon: -1.5, lat: 2.6, mag: 4.6 }], edges: [[0, 1], [1, 2], [2, 0]] },
  // 2. Krittika — Pleiades 6-Star Cluster (Saptamatrika)
  { asterismHi: 'सप्तमातृका कृत्तिका गुच्छ', asterismEn: 'Pleiades Cluster', stars: [{ dLon: 0, lat: 0, mag: 2.8 }, { dLon: -1.4, lat: 0.9, mag: 3.6 }, { dLon: -1.8, lat: -0.6, mag: 3.7 }, { dLon: 1.5, lat: 0.7, mag: 3.8 }, { dLon: 1.9, lat: -1.2, mag: 4.1 }, { dLon: 3.3, lat: 0.4, mag: 4.3 }], edges: [[1, 2], [2, 0], [0, 3], [3, 4], [0, 5], [1, 3]] },
  // 3. Rohini — Hyades Taurus V + Aldebaran
  { asterismHi: 'वृषभ-शकट (रोहिणी चक्र)', asterismEn: 'Taurus V-Chariot & Aldebaran', stars: [{ dLon: 0, lat: 0, mag: 0.85 }, { dLon: -2.4, lat: -0.3, mag: 3.5 }, { dLon: -4.2, lat: 1.1, mag: 3.6 }, { dLon: -2.1, lat: 2.8, mag: 3.4 }, { dLon: 1.2, lat: 4.4, mag: 3.8 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 3]] },
  // 4. Mrigashira — Orion's Deer Head Triad
  { asterismHi: 'मृगशीर्ष त्रितारा', asterismEn: "Orion's Gazelle Head", stars: [{ dLon: 0, lat: 0, mag: 3.4 }, { dLon: -1.8, lat: -2.1, mag: 3.7 }, { dLon: 1.9, lat: -1.9, mag: 4.0 }], edges: [[0, 1], [1, 2], [2, 0]] },
  // 5. Ardra — Betelgeuse Orion Shoulder & Bow
  { asterismHi: 'आर्द्रा (मणि-ज्योति)', asterismEn: 'Betelgeuse & Orion Arc', stars: [{ dLon: 0, lat: 0, mag: 0.45 }, { dLon: -3.2, lat: 2.6, mag: 4.1 }, { dLon: 2.8, lat: -3.8, mag: 3.9 }, { dLon: 3.6, lat: 2.1, mag: 4.2 }], edges: [[1, 0], [0, 2], [0, 3]] },
  // 6. Punarvasu — Gemini Twins Castor & Pollux Arch
  { asterismHi: 'मिथुन-धनुष (पुनर्वसु युगल)', asterismEn: 'Gemini Twins (Castor & Pollux)', stars: [{ dLon: 0, lat: 0, mag: 1.14 }, { dLon: -3.4, lat: 3.4, mag: 1.58 }, { dLon: -2.6, lat: -2.8, mag: 3.5 }, { dLon: 1.4, lat: -3.6, mag: 3.6 }], edges: [[1, 0], [0, 3], [1, 2], [2, 3]] },
  // 7. Pushya — Cancer Arrow / Udder Triad
  { asterismHi: 'बाण-पुष्य चक्र (कर्क)', asterismEn: 'Cancer Arrow Triad', stars: [{ dLon: 0, lat: 0, mag: 3.9 }, { dLon: -0.6, lat: 3.1, mag: 4.6 }, { dLon: -2.9, lat: -1.2, mag: 4.2 }, { dLon: 2.1, lat: -2.1, mag: 4.0 }], edges: [[1, 0], [0, 2], [0, 3], [2, 3]] },
  // 8. Ashlesha — Hydra Serpent Head Coil
  { asterismHi: 'सर्प-चक्र (आश्लेषा कुंडली)', asterismEn: 'Hydra Serpent Coil', stars: [{ dLon: 0, lat: 0, mag: 3.38 }, { dLon: -1.6, lat: 1.4, mag: 3.4 }, { dLon: 0.8, lat: 2.6, mag: 4.1 }, { dLon: 2.5, lat: 1.0, mag: 3.9 }, { dLon: 2.2, lat: -1.5, mag: 4.3 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
  // 9. Magha — Leo Sickle & Regulus
  { asterismHi: 'सिंह हँसिया व राजसिंहासन', asterismEn: 'Leo Sickle & Regulus', stars: [{ dLon: 0, lat: 0, mag: 1.35 }, { dLon: -1.2, lat: 4.2, mag: 3.5 }, { dLon: 0.9, lat: 8.1, mag: 2.0 }, { dLon: 3.1, lat: 11.2, mag: 3.4 }, { dLon: 4.9, lat: 10.6, mag: 2.9 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  // 10. Purva Phalguni — Couch Front Pair (δ/θ Leo)
  { asterismHi: 'पूर्वा फाल्गुनी पर्यंक', asterismEn: 'Leo Couch (Zosma–Chertan)', stars: [{ dLon: 0, lat: 0, mag: 2.56 }, { dLon: 0.4, lat: -5.4, mag: 3.3 }, { dLon: -3.2, lat: -3.8, mag: 4.3 }], edges: [[0, 1], [1, 2], [2, 0]] },
  // 11. Uttara Phalguni — Couch Rear Pair (β/93 Leo)
  { asterismHi: 'उत्तरा फाल्गुनी (सिंह पुच्छ)', asterismEn: 'Denebola Twin Anchor', stars: [{ dLon: 0, lat: 0, mag: 2.14 }, { dLon: -3.1, lat: 3.2, mag: 4.5 }, { dLon: -2.4, lat: -3.6, mag: 3.9 }], edges: [[1, 0], [0, 2]] },
  // 12. Hasta — Corvus Five-Star Palm
  { asterismHi: 'हस्त-पञ्चतारा (करतल)', asterismEn: 'Corvus 5-Star Palm', stars: [{ dLon: 0, lat: 0, mag: 2.95 }, { dLon: -2.3, lat: -2.9, mag: 2.65 }, { dLon: -3.7, lat: 0.5, mag: 3.0 }, { dLon: -2.6, lat: 3.1, mag: 2.59 }, { dLon: 0.9, lat: 1.8, mag: 4.0 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4]] },
  // 13. Chitra — Spica Diamond Spark
  { asterismHi: 'चित्रा मुक्तामणि (स्पाइका)', asterismEn: 'Spica Jewel Diamond', stars: [{ dLon: 0, lat: 0, mag: 0.97 }, { dLon: -2.8, lat: 2.4, mag: 3.9 }, { dLon: 2.7, lat: 2.1, mag: 4.1 }, { dLon: 0.2, lat: -2.6, mag: 4.3 }], edges: [[0, 1], [1, 2], [2, 0], [0, 3], [1, 3]] },
  // 14. Swati — Arcturus Kite Sail
  { asterismHi: 'स्वाति रत्न (आर्कटूरस)', asterismEn: 'Arcturus Boötes Kite', stars: [{ dLon: 0, lat: 0, mag: -0.05 }, { dLon: -3.2, lat: 4.1, mag: 2.68 }, { dLon: 2.6, lat: 4.6, mag: 2.35 }, { dLon: 0.3, lat: -4.2, mag: 3.6 }], edges: [[0, 1], [1, 2], [2, 0], [0, 3]] },
  // 15. Vishakha — Libra Triumphal Arch
  { asterismHi: 'विशाखा तोरण (तुला द्वार)', asterismEn: 'Libra Scale Archway', stars: [{ dLon: 0, lat: 0, mag: 2.75 }, { dLon: 3.6, lat: 7.4, mag: 2.61 }, { dLon: 6.4, lat: 4.2, mag: 3.9 }, { dLon: 2.8, lat: -2.9, mag: 3.3 }], edges: [[0, 1], [1, 2], [0, 3], [3, 2]] },
  // 16. Anuradha — Scorpius Frontal Crown Row
  { asterismHi: 'अनुराधा माला (वृश्चिक मुकुट)', asterismEn: 'Scorpius Frontal Crown', stars: [{ dLon: 0, lat: 0, mag: 2.29 }, { dLon: 0.6, lat: 3.2, mag: 2.62 }, { dLon: -0.4, lat: -3.5, mag: 2.89 }, { dLon: 2.6, lat: -0.6, mag: 3.9 }], edges: [[1, 0], [0, 2], [0, 3]] },
  // 17. Jyeshtha — Antares & Flanking Guard Stars
  { asterismHi: 'ज्येष्ठा कुण्डल (एंटारेस त्रिक)', asterismEn: 'Antares Heart Triad', stars: [{ dLon: 0, lat: 0, mag: 0.96 }, { dLon: -1.6, lat: 1.8, mag: 2.89 }, { dLon: 1.9, lat: -2.1, mag: 2.82 }], edges: [[1, 0], [0, 2]] },
  // 18. Mula — Scorpius Stinger & Hooked Tail
  { asterismHi: 'मूल वृश्चिक पुच्छ व अंकुश', asterismEn: 'Scorpius Stinger Hook', stars: [{ dLon: 0, lat: 0, mag: 1.63 }, { dLon: -3.2, lat: -3.6, mag: 1.86 }, { dLon: -5.4, lat: -2.2, mag: 2.4 }, { dLon: -6.2, lat: 1.1, mag: 2.9 }, { dLon: 1.1, lat: 0.9, mag: 2.7 }], edges: [[4, 0], [0, 1], [1, 2], [2, 3]] },
  // 19. Purva Ashadha — Sagittarius Bow Fan
  { asterismHi: 'पूर्वाषाढ़ा शूर्प व धनुष', asterismEn: 'Sagittarius Fan Arc', stars: [{ dLon: 0, lat: 0, mag: 2.7 }, { dLon: -1.2, lat: -3.4, mag: 1.85 }, { dLon: 1.4, lat: 3.6, mag: 2.81 }, { dLon: 3.8, lat: 0.4, mag: 3.1 }], edges: [[1, 0], [0, 2], [2, 3], [3, 1]] },
  // 20. Uttara Ashadha — Sagittarius Milkmaid Pot
  { asterismHi: 'उत्तराषाढ़ा धनु-चतुष्कोण', asterismEn: 'Sagittarius Milkmaid Dipper', stars: [{ dLon: 0, lat: 0, mag: 2.05 }, { dLon: -2.1, lat: -3.1, mag: 2.6 }, { dLon: 2.4, lat: -2.8, mag: 3.2 }, { dLon: 3.1, lat: 1.8, mag: 3.5 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  // 21. Shravana — Aquila Three Footsteps (Altair, Tarazed, Alshain)
  { asterismHi: 'श्रवण त्रिविक्रम-पद (गरुड़)', asterismEn: 'Aquila 3 Footsteps (Altair)', stars: [{ dLon: 0, lat: 0, mag: 0.77 }, { dLon: -1.8, lat: 2.1, mag: 2.72 }, { dLon: 1.7, lat: -2.3, mag: 3.71 }], edges: [[1, 0], [0, 2]] },
  // 22. Dhanishta — Delphinus Four-Star Drum (Mrdanga)
  { asterismHi: 'धनिष्ठा मृदंग चतुष्कोण', asterismEn: "Delphinus Job's Coffin Drum", stars: [{ dLon: 0, lat: 0, mag: 3.63 }, { dLon: 1.2, lat: 1.6, mag: 3.77 }, { dLon: 2.8, lat: 0.9, mag: 3.86 }, { dLon: 1.7, lat: -0.9, mag: 4.0 }, { dLon: 0.2, lat: -3.2, mag: 4.4 }], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4]] },
  // 23. Shatabhisha — Aquarius Water-Jar Circle
  { asterismHi: 'शतभिषा कुम्भ-वृत्त (सौ तारे)', asterismEn: 'Aquarius Urn Star Ring', stars: [{ dLon: 0, lat: 0, mag: 3.85 }, { dLon: -2.1, lat: 1.4, mag: 3.68 }, { dLon: 2.3, lat: 1.3, mag: 4.16 }, { dLon: 0.4, lat: -2.4, mag: 3.87 }, { dLon: -1.4, lat: -1.6, mag: 4.4 }], edges: [[1, 0], [0, 2], [0, 3], [1, 4], [4, 3]] },
  // 24. Purva Bhadrapada — Western Legs of Pegasus Square
  { asterismHi: 'पूर्व भाद्रपद मञ्च पूर्व-पाय', asterismEn: 'Pegasus West Pillar', stars: [{ dLon: 0, lat: 0, mag: 2.49 }, { dLon: 2.8, lat: 11.4, mag: 2.42 }, { dLon: -3.1, lat: 2.8, mag: 3.5 }], edges: [[0, 1], [0, 2]] },
  // 25. Uttara Bhadrapada — Eastern Legs of Pegasus Square
  { asterismHi: 'उत्तर भाद्रपद मञ्च उत्तर-पाय', asterismEn: 'Pegasus East Pillar', stars: [{ dLon: 0, lat: 0, mag: 2.83 }, { dLon: 4.8, lat: 12.1, mag: 2.06 }, { dLon: -2.6, lat: -2.4, mag: 4.1 }], edges: [[0, 1], [0, 2]] },
  // 26. Revati — Pisces Fish Circlet & Drum
  { asterismHi: 'रेवती मीन-मृदंग चक्र', asterismEn: 'Pisces Fish Circlet', stars: [{ dLon: 0, lat: 0, mag: 5.2 }, { dLon: -3.4, lat: -1.6, mag: 4.2 }, { dLon: -5.2, lat: 0.8, mag: 4.3 }, { dLon: -3.2, lat: 2.6, mag: 4.4 }, { dLon: -0.9, lat: 1.9, mag: 4.6 }], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] },
];

export const NAKSHATRA_ASTERISMS_27: NakshatraConstellationPattern[] = RAW_YOGATARA_STARS.map(
  (st, idx) => {
    const shape = NAKSHATRA_ASTERISM_SHAPES[idx] ?? {
      asterismHi: st.starNameHi,
      asterismEn: st.starNameEn,
      stars: [{ dLon: 0, lat: 0, mag: st.mag }],
      edges: [],
    };
    return {
      nakIndex: st.nakIndex,
      nameHi: st.nakNameHi,
      nameEn: st.nakNameEn,
      asterismHi: shape.asterismHi,
      asterismEn: shape.asterismEn,
      centerLon: st.siderealLon,
      baseLat: st.eclipticLatDeg,
      stars: shape.stars,
      edges: shape.edges,
    };
  }
);

export function computeHorizonAltAz(options: {
  siderealLonDeg: number;
  eclipticLatDeg: number;
  ayanamsaDeg: number;
  lstDeg: number;
  obliquityDeg: number;
  observerLatDeg: number;
}): { altitudeDeg: number; azimuthDeg: number; isAboveHorizon: boolean } {
  const { siderealLonDeg, eclipticLatDeg, ayanamsaDeg, lstDeg, obliquityDeg, observerLatDeg } =
    options;
  const lambda = mod360Obs(siderealLonDeg + ayanamsaDeg) * DEG2RAD;
  const beta = eclipticLatDeg * DEG2RAD;
  const eps = obliquityDeg * DEG2RAD;
  const phi = observerLatDeg * DEG2RAD;

  const sinDec = Math.sin(beta) * Math.cos(eps) + Math.cos(beta) * Math.sin(eps) * Math.sin(lambda);
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const yEq = Math.sin(lambda) * Math.cos(eps) - Math.tan(beta) * Math.sin(eps);
  const xEq = Math.cos(lambda);
  const raDeg = mod360Obs(Math.atan2(yEq, xEq) * RAD2DEG);

  const ha = (lstDeg - raDeg) * DEG2RAD;
  const sinAlt = Math.sin(dec) * Math.sin(phi) + Math.cos(dec) * Math.cos(phi) * Math.cos(ha);
  const altDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD2DEG;

  const azRad = Math.atan2(
    -Math.cos(dec) * Math.sin(ha),
    Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.sin(phi) * Math.cos(ha)
  );
  const azDeg = mod360Obs(azRad * RAD2DEG);

  return {
    altitudeDeg: altDeg,
    azimuthDeg: azDeg,
    isAboveHorizon: altDeg >= 0,
  };
}

const COMBUSTION_ORBS: Partial<Record<PlanetKey, { direct: number; retro?: number }>> = {
  moon: { direct: 12 },
  mars: { direct: 17 },
  mercury: { direct: 14, retro: 12 },
  jupiter: { direct: 11 },
  venus: { direct: 10, retro: 8 },
  saturn: { direct: 15 },
};

const WAR_PLANETS: PlanetKey[] = ['mars', 'mercury', 'jupiter', 'venus', 'saturn'];

export function detectObservatoryYogas(kundali: KundaliData): ObservatoryYogaConstellation[] {
  const byKey = {} as Record<PlanetKey, KundaliPlanetPosition>;
  kundali.planets.forEach((p) => {
    byKey[p.key] = p;
  });
  const { sun, moon, mars, mercury, jupiter, venus, saturn, rahu, ketu } = byKey;
  const yogas: ObservatoryYogaConstellation[] = [];

  const relHouse = (a: number, b: number) => ((b - a + 12) % 12) + 1;

  // 1. Gajakesari Yoga (Moon + Jupiter in Kendra)
  if (moon && jupiter) {
    const dMoonJup = relHouse(moon.rashiIndex, jupiter.rashiIndex);
    if ([1, 4, 7, 10].includes(dMoonJup)) {
      yogas.push({
        id: 'yoga-gajakesari',
        nameHi: 'गजकेसरी योग',
        nameEn: 'Gajakesari Yoga',
        nature: 'auspicious',
        planetKeys: ['moon', 'jupiter'],
        summaryHi: `गुरु व चन्द्र परस्पर केंद्र (${dMoonJup}वें भाव) में स्थित हैं—विवेक, सम्मान व समृद्धि योग।`,
        summaryEn: `Jupiter & Moon form an active Kendra harmony (House ${dMoonJup} apart), strengthening wisdom and vitality.`,
        color: '#F59E0B',
      });
    }
  }

  // 2. Budhaditya Yoga (Sun + Mercury same sign)
  if (sun && mercury && sun.rashiIndex === mercury.rashiIndex) {
    yogas.push({
      id: 'yoga-budhaditya',
      nameHi: 'बुधादित्य योग',
      nameEn: 'Budhaditya Yoga',
      nature: 'auspicious',
      planetKeys: ['sun', 'mercury'],
      summaryHi: `सूर्य व बुध ${sun.rashiNameHi} राशि में युति बना रहे हैं—तीक्ष्ण बुद्धि व अभिव्यक्ति का संयोग।`,
      summaryEn: `Sun & Mercury unite in ${RASHI_NAMES_EN[sun.rashiIndex]}, illuminating intellect and speech.`,
      color: '#10B981',
    });
  }

  // 3. Pancha Mahapurusha Yoga (Mars..Saturn in own/exalted sign in Kendra 1,4,7,10 from Lagna)
  const mpCandidates: { key: PlanetKey; nameHi: string; nameEn: string }[] = [
    { key: 'mars', nameHi: 'रुचक महापुरुष योग', nameEn: 'Ruchaka Mahapurusha' },
    { key: 'mercury', nameHi: 'भद्र महापुरुष योग', nameEn: 'Bhadra Mahapurusha' },
    { key: 'jupiter', nameHi: 'हंस महापुरुष योग', nameEn: 'Hamsa Mahapurusha' },
    { key: 'venus', nameHi: 'मालव्य महापुरुष योग', nameEn: 'Malavya Mahapurusha' },
    { key: 'saturn', nameHi: 'शश महापुरुष योग', nameEn: 'Shasha Mahapurusha' },
  ];
  mpCandidates.forEach((cand) => {
    const p = byKey[cand.key];
    if (
      p &&
      [1, 4, 7, 10].includes(p.house) &&
      (p.dignity === 'exalted' || p.dignity === 'own')
    ) {
      yogas.push({
        id: `yoga-${cand.key}-mp`,
        nameHi: cand.nameHi,
        nameEn: cand.nameEn,
        nature: 'auspicious',
        planetKeys: [cand.key, 'moon', 'sun'].filter(Boolean).slice(0, 2) as PlanetKey[],
        summaryHi: `${p.nameHi} केंद्र भाव (${p.house}) में स्व/उच्च राशि के हैं—सशक्त पञ्चमहापुरुष योग।`,
        summaryEn: `${PLANET_VISUAL_META[cand.key].nameEn} is exalted or in own sign inside Kendra House ${p.house}.`,
        color: '#D97706',
      });
    }
  });

  // 4. Shubh Trikona Constellation (3 planets in 1-5-9 or 120° trine triangle)
  const trineCandidates = kundali.planets.filter(
    (p) => p.key !== 'rahu' && p.key !== 'ketu'
  );
  outerTrine: for (let i = 0; i < trineCandidates.length; i++) {
    for (let j = i + 1; j < trineCandidates.length; j++) {
      for (let k = j + 1; k < trineCandidates.length; k++) {
        const a = trineCandidates[i];
        const b = trineCandidates[j];
        const c = trineCandidates[k];
        if (
          a.rashiIndex !== b.rashiIndex &&
          b.rashiIndex !== c.rashiIndex &&
          a.rashiIndex !== c.rashiIndex &&
          a.rashiIndex % 4 === b.rashiIndex % 4 &&
          b.rashiIndex % 4 === c.rashiIndex % 4
        ) {
          yogas.push({
            id: 'yoga-trikona-triangle',
            nameHi: 'त्रिकोण तत्व त्रिभुज',
            nameEn: 'Grand Trine Trikona',
            nature: 'auspicious',
            planetKeys: [a.key, b.key, c.key],
            summaryHi: `${a.nameHi}, ${b.nameHi} व ${c.nameHi} समान तत्व राशियों में धर्म-त्रिकोण (120°) बना रहे हैं।`,
            summaryEn: `${PLANET_VISUAL_META[a.key].nameEn}, ${PLANET_VISUAL_META[b.key].nameEn} & ${PLANET_VISUAL_META[c.key].nameEn} link in a sacred 120° elemental triangle.`,
            color: '#14B8A6',
          });
          break outerTrine;
        }
      }
    }
  }

  // 5. Challenging conjunctions: Guru-Chandal, Vish-Yoga, Angarak
  if (jupiter && rahu && jupiter.rashiIndex === rahu.rashiIndex) {
    yogas.push({
      id: 'yoga-guru-chandal',
      nameHi: 'गुरु-चाण्डाल संयोग',
      nameEn: 'Guru–Chandal Pairing',
      nature: 'challenging',
      planetKeys: ['jupiter', 'rahu'],
      summaryHi: 'बृहस्पति व राहु एक ही राशि में हैं—निर्णयों में विवेक व गुरुजनों से परामर्श लाभकारी।',
      summaryEn: 'Jupiter & Rahu share the same Rashi; discernment and grounded guidance keep focus clear.',
      color: '#A855F7',
    });
  }
  if (moon && saturn && moon.rashiIndex === saturn.rashiIndex) {
    yogas.push({
      id: 'yoga-vish',
      nameHi: 'चन्द्र-शनि विष संयोग',
      nameEn: 'Moon–Saturn Pairing',
      nature: 'challenging',
      planetKeys: ['moon', 'saturn'],
      summaryHi: 'चन्द्र व शनि एक साथ संचरण/स्थिति में हैं—धैर्य, प्राणायाम व शांत दिनचर्या उपयोगी।',
      summaryEn: 'Moon & Saturn conjoin—mindfulness and steady pacing cultivate emotional steadiness.',
      color: '#6366F1',
    });
  }
  if (mars && rahu && mars.rashiIndex === rahu.rashiIndex) {
    yogas.push({
      id: 'yoga-angarak',
      nameHi: 'अंगारक योग',
      nameEn: 'Angarak Pairing',
      nature: 'challenging',
      planetKeys: ['mars', 'rahu'],
      summaryHi: 'मंगल व राहु की युति तीव्र ऊर्जा देती है—संयम व सकारात्मक कर्मयोग से संतुलन रखें।',
      summaryEn: 'Mars & Rahu align—channel intense drive deliberately into constructive action.',
      color: '#EF4444',
    });
  }

  // 6. Kala Sarpa Corridor (all 7 planets on one side of Rahu -> Ketu arc)
  if (rahu && ketu) {
    const rLon = rahu.siderealLon;
    const kLon = ketu.siderealLon;
    const cwSpan = mod360Obs(kLon - rLon);
    const seven = kundali.planets.filter((p) => p.key !== 'rahu' && p.key !== 'ketu');
    const allInA = seven.every((p) => mod360Obs(p.siderealLon - rLon) <= cwSpan);
    const allInB = seven.every((p) => mod360Obs(p.siderealLon - rLon) >= cwSpan);
    if (allInA || allInB) {
      yogas.push({
        id: 'yoga-kalasarpa',
        nameHi: 'कालसर्प अक्ष संयोग',
        nameEn: 'Kala Sarpa Nodal Corridor',
        nature: 'challenging',
        planetKeys: ['rahu', 'moon', 'sun', 'jupiter', 'ketu'],
        summaryHi: 'सभी सात ग्रह राहु-केतु अक्ष के एक ही अर्धवृत्त में संकेंद्रित हैं।',
        summaryEn: 'All 7 classical planets lie within a single hemisphere of the Rahu–Ketu nodal axis.',
        color: '#9333EA',
      });
    }
  }

  return yogas;
}

const CHOGHADIYA_EN_MAP: Record<string, string> = {
  अमृत: 'Amrit (Nectar)',
  शुभ: 'Shubh (Auspicious)',
  लाभ: 'Labh (Gain)',
  चर: 'Char (Dynamic)',
  उद्वेग: 'Udveg (Restless)',
  काल: 'Kaal (Caution)',
  रोग: 'Rog (Effort)',
};

function computeSolarSkyArc(options: {
  panchang: PanchangData;
  city: CityLocation;
  date: Date;
  currentMinutes: number;
  sunSiderealLon: number;
  sunAyanamsa: number;
}): ObservatorySolarSkyData {
  const { panchang, city, date, currentMinutes, sunSiderealLon, sunAyanamsa } = options;
  const sunriseMin = panchang.sunriseMinutes;
  const sunsetMin = panchang.sunsetMinutes;

  const rahuWindow = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const abhijitWindow = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');

  const computeSunAltAzAtMinute = (minuteOfDay: number) => {
    const hh = Math.floor(minuteOfDay / 60);
    const mm = Math.round(minuteOfDay % 60);
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm, 0);
    const utcMs = getCityUtcTimestampMs(d, city);
    const jd = getJulianDayFromUtcMs(utcMs);
    const T = (jd - 2451545.0) / 36525.0;
    const gmst = mod360Obs(
      280.46061837 +
        360.98564736629 * (jd - 2451545.0) +
        0.000387933 * T * T -
        (T * T * T) / 38710000
    );
    const lstDeg = mod360Obs(gmst + city.lon);
    const epsDeg = 23.439291 - 0.0130042 * T;
    const res = computeHorizonAltAz({
      siderealLonDeg: sunSiderealLon,
      eclipticLatDeg: 0,
      ayanamsaDeg: sunAyanamsa,
      lstDeg,
      obliquityDeg: epsDeg,
      observerLatDeg: city.lat,
    });
    return { altDeg: res.altitudeDeg, azDeg: res.azimuthDeg };
  };

  const segments: ObservatorySolarArcSegment[] = panchang.dayChoghadiya.map((w) => {
    const steps = 6;
    const points: { altDeg: number; azDeg: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const m = w.startMinutes + (i / steps) * (w.endMinutes - w.startMinutes);
      points.push(computeSunAltAzAtMinute(m));
    }
    const mid = (w.startMinutes + w.endMinutes) * 0.5;
    const isRahu = Boolean(
      rahuWindow && mid >= rahuWindow.startMinutes && mid <= rahuWindow.endMinutes
    );
    const isAbhijit = Boolean(
      abhijitWindow && mid >= abhijitWindow.startMinutes && mid <= abhijitWindow.endMinutes
    );
    const normQuality = (
      w.quality === 'ati-shubh' ? 'shubh' : w.quality
    ) as 'shubh' | 'madhyam' | 'ashubh';
    return {
      id: w.id,
      startMin: w.startMinutes,
      endMin: w.endMinutes,
      nameHi: w.nameHi,
      nameEn: CHOGHADIYA_EN_MAP[w.nameHi] ?? w.nameHi,
      quality: normQuality,
      isRahuKaal: isRahu,
      isAbhijit,
      points,
    };
  });

  // Add dedicated Abhijit & Rahu Kaal overlays if available so boundaries stay exact
  if (abhijitWindow) {
    const pts: { altDeg: number; azDeg: number }[] = [];
    for (let i = 0; i <= 6; i++) {
      pts.push(
        computeSunAltAzAtMinute(
          abhijitWindow.startMinutes +
            (i / 6) * (abhijitWindow.endMinutes - abhijitWindow.startMinutes)
        )
      );
    }
    segments.push({
      id: 'overlay-abhijit',
      startMin: abhijitWindow.startMinutes,
      endMin: abhijitWindow.endMinutes,
      nameHi: 'अभिजित मुहूर्त',
      nameEn: 'Abhijit Muhurat',
      quality: 'shubh',
      isAbhijit: true,
      points: pts,
    });
  }
  if (rahuWindow) {
    const pts: { altDeg: number; azDeg: number }[] = [];
    for (let i = 0; i <= 6; i++) {
      pts.push(
        computeSunAltAzAtMinute(
          rahuWindow.startMinutes +
            (i / 6) * (rahuWindow.endMinutes - rahuWindow.startMinutes)
        )
      );
    }
    segments.push({
      id: 'overlay-rahu-kaal',
      startMin: rahuWindow.startMinutes,
      endMin: rahuWindow.endMinutes,
      nameHi: 'राहुकाल',
      nameEn: 'Rahu Kaal',
      quality: 'ashubh',
      isRahuKaal: true,
      points: pts,
    });
  }

  const allChog = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
  const activeChog =
    allChog.find((c) => currentMinutes >= c.startMinutes && currentMinutes < c.endMinutes) ??
    panchang.dayChoghadiya[0];

  const inRahuKaal = Boolean(
    rahuWindow && currentMinutes >= rahuWindow.startMinutes && currentMinutes < rahuWindow.endMinutes
  );
  const inAbhijit = Boolean(
    abhijitWindow &&
      currentMinutes >= abhijitWindow.startMinutes &&
      currentMinutes < abhijitWindow.endMinutes
  );

  const activeQualityNorm = (
    activeChog?.quality === 'ati-shubh' ? 'shubh' : activeChog?.quality ?? 'madhyam'
  ) as 'shubh' | 'madhyam' | 'ashubh';

  return {
    sunriseMin,
    sunsetMin,
    segments,
    activeChoghadiyaHi: activeChog ? `${activeChog.nameHi} चौघड़िया` : 'सूर्य पथ',
    activeChoghadiyaEn: activeChog
      ? CHOGHADIYA_EN_MAP[activeChog.nameHi] ?? activeChog.nameHi
      : 'Solar Path',
    activeQuality: activeQualityNorm,
    inRahuKaal,
    inAbhijit,
    currentSunAltAz: computeSunAltAzAtMinute(currentMinutes),
  };
}

function computeSadeSatiZones(
  natalKundali: KundaliData,
  transitKundali: KundaliData
): ObservatorySadeSatiZones {
  const natalMoon = natalKundali.planets.find((p) => p.key === 'moon');
  const mRashi = natalMoon?.rashiIndex ?? 0;
  const sadeSatiRashis = [(mRashi + 11) % 12, mRashi, (mRashi + 1) % 12];
  const dhaiyaRashis = [(mRashi + 3) % 12, (mRashi + 7) % 12];
  const guruBalaRashis = [
    (mRashi + 1) % 12,
    (mRashi + 4) % 12,
    (mRashi + 6) % 12,
    (mRashi + 8) % 12,
    (mRashi + 10) % 12,
  ];

  const transitSat = transitKundali.planets.find((p) => p.key === 'saturn');
  const transitJup = transitKundali.planets.find((p) => p.key === 'jupiter');

  let satPhaseHi = 'शनि साढ़ेसाती/ढैया से मुक्त';
  let satPhaseEn = 'Outside Saturn Sade-Sati';
  if (transitSat) {
    if (sadeSatiRashis.includes(transitSat.rashiIndex)) {
      const idx = sadeSatiRashis.indexOf(transitSat.rashiIndex) + 1;
      satPhaseHi = `साढ़ेसाती चरण ${idx} (शनि ${transitSat.rashiNameHi})`;
      satPhaseEn = `Sade-Sati Phase ${idx} (Saturn in ${RASHI_NAMES_EN[transitSat.rashiIndex]})`;
    } else if (dhaiyaRashis.includes(transitSat.rashiIndex)) {
      satPhaseHi = `शनि ढैया (${transitSat.rashiNameHi})`;
      satPhaseEn = `Shani Dhaiya (Saturn in ${RASHI_NAMES_EN[transitSat.rashiIndex]})`;
    }
  }
  const hasGuruBala = transitJup && guruBalaRashis.includes(transitJup.rashiIndex);
  return {
    natalMoonRashiIndex: mRashi,
    sadeSatiRashis,
    dhaiyaRashis,
    guruBalaRashis,
    activeStatusHi: `${satPhaseHi}${hasGuruBala ? ' · गुरुबल प्रबल' : ''}`,
    activeStatusEn: `${satPhaseEn}${hasGuruBala ? ' · Strong Guru-Bala' : ''}`,
  };
}

const PLANET_SYMBOLS: Record<PlanetKey, string> = {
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

function computeIngressMilestones(
  transitAnchorMs: number
): ObservatoryIngressMilestone[] {
  const milestones: ObservatoryIngressMilestone[] = [];
  const keys: PlanetKey[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

  keys.forEach((key) => {
    const sym = PLANET_SYMBOLS[key];
    const stepDays = key === 'moon' ? 0.5 : 1;
    let prevRashi = Math.floor(
      mod360Obs(getSinglePlanetSiderealLonAtTimestamp(key, transitAnchorMs)) / 30
    );
    let prevDir = 0;

    for (let d = 1; d <= 30; d += stepDays) {
      const ms = transitAnchorMs + d * 86400000;
      const lon = mod360Obs(getSinglePlanetSiderealLonAtTimestamp(key, ms));
      const rashi = Math.floor(lon / 30) % 12;

      if (rashi !== prevRashi && milestones.filter((m) => m.planetKey === key && m.kind === 'ingress').length < 1) {
        milestones.push({
          id: `ing-${key}-${d}`,
          dayOffset: Math.round(d),
          planetKey: key,
          symbol: sym,
          kind: 'ingress',
          labelHi: `${sym} → ${RASHI_NAMES_HI[rashi]} (+${Math.round(d)}d)`,
          labelEn: `${sym} → ${RASHI_NAMES_EN[rashi].slice(0, 3)} (+${Math.round(d)}d)`,
        });
      }
      prevRashi = rashi;

      if (key !== 'sun' && key !== 'moon') {
        const lonNext = getSinglePlanetSiderealLonAtTimestamp(key, ms + 12 * 3600 * 1000);
        const signed = ((lonNext - lon + 540) % 360) - 180;
        if (Math.abs(signed) > 0.002) {
          const dir = Math.sign(signed);
          if (prevDir !== 0 && dir !== prevDir) {
            milestones.push({
              id: `stn-${key}-${d}`,
              dayOffset: Math.round(d),
              planetKey: key,
              symbol: sym,
              kind: dir < 0 ? 'retro' : 'direct',
              labelHi: `${sym} ${dir < 0 ? 'वक्री' : 'मार्गी'} (+${Math.round(d)}d)`,
              labelEn: `${sym} ${dir < 0 ? '℞ Retro' : 'Direct'} (+${Math.round(d)}d)`,
            });
          }
          prevDir = dir;
        }
      }
    }
  });

  milestones.sort((a, b) => a.dayOffset - b.dayOffset);
  return milestones.slice(0, 8);
}

export function computeObservatoryExtras(options: {
  natalKundali: KundaliData;
  transitKundali: KundaliData;
  transitDate: Date;
  city: CityLocation;
  peakTransits: PeakGocharTransit[];
  dasha?: VimshottariResult | null;
  ashtakavargaReport?: AshtakavargaReport | null;
  panchang?: PanchangData | null;
  mode?: ObservatoryChartMode;
}): ObservatoryExtras {
  const { natalKundali, transitKundali, transitDate, city, peakTransits, dasha, panchang, mode } =
    options;

  const transitAnchorMs = getCityUtcTimestampMs(transitDate, city);
  const jd = getJulianDayFromUtcMs(transitAnchorMs);
  const T = (jd - 2451545.0) / 36525.0;
  const gmst = mod360Obs(
    280.46061837 +
      360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T -
      (T * T * T) / 38710000
  );
  const lstDeg = mod360Obs(gmst + city.lon);
  const epsDeg = 23.439291 - 0.0130042 * T;
  const ayanamsaDeg = transitKundali.ayanamsa;

  const sixHoursMs = 6 * 3600 * 1000;

  const sunNode = transitKundali.planets.find((p) => p.key === 'sun');
  const moonNode = transitKundali.planets.find((p) => p.key === 'moon');
  const rahuNode = transitKundali.planets.find((p) => p.key === 'rahu');
  const ketuNode = transitKundali.planets.find((p) => p.key === 'ketu');

  const sunLon = sunNode?.siderealLon ?? 0;

  // Compute Sun altitude first so naked-eye visibility knows day vs twilight/night
  const sunHoriz = computeHorizonAltAz({
    siderealLonDeg: sunLon,
    eclipticLatDeg: 0,
    ayanamsaDeg,
    lstDeg,
    obliquityDeg: epsDeg,
    observerLatDeg: city.lat,
  });
  const sunAltitudeDeg = sunHoriz.altitudeDeg;

  // Planetary War check (<= 1.0° between Mars..Saturn)
  const warPairs = new Map<PlanetKey, { rival: PlanetKey; orb: number }>();
  for (let i = 0; i < WAR_PLANETS.length; i++) {
    for (let j = i + 1; j < WAR_PLANETS.length; j++) {
      const kA = WAR_PLANETS[i];
      const kB = WAR_PLANETS[j];
      const pA = transitKundali.planets.find((p) => p.key === kA);
      const pB = transitKundali.planets.find((p) => p.key === kB);
      if (pA && pB) {
        const sep = shortestAngleDiff(pA.siderealLon, pB.siderealLon);
        if (sep <= 1.0) {
          warPairs.set(kA, { rival: kB, orb: sep });
          warPairs.set(kB, { rival: kA, orb: sep });
        }
      }
    }
  }

  // 27 Yogataras in local Horizon + Ecliptic space
  const yogataras: YogataraStarPoint[] = RAW_YOGATARA_STARS.map((st) => {
    const h = computeHorizonAltAz({
      siderealLonDeg: st.siderealLon,
      eclipticLatDeg: st.eclipticLatDeg,
      ayanamsaDeg,
      lstDeg,
      obliquityDeg: epsDeg,
      observerLatDeg: city.lat,
    });
    return {
      ...st,
      altDeg: h.altitudeDeg,
      azDeg: h.azimuthDeg,
      isAboveHorizon: h.isAboveHorizon,
    };
  });

  const telemetryByPlanet = {} as Record<PlanetKey, ObservatoryPlanetTelemetry>;

  transitKundali.planets.forEach((p) => {
    const lonNext = getSinglePlanetSiderealLonAtTimestamp(p.key, transitAnchorMs + sixHoursMs);
    const lonPrev = getSinglePlanetSiderealLonAtTimestamp(p.key, transitAnchorMs - sixHoursMs);
    const signedDelta12h = ((lonNext - lonPrev + 540) % 360) - 180;
    const speedDegPerDay = signedDelta12h * 2;
    const isStationary =
      p.key !== 'sun' &&
      p.key !== 'moon' &&
      p.key !== 'rahu' &&
      p.key !== 'ketu' &&
      Math.abs(speedDegPerDay) < 0.04;

    const sunSep = p.key === 'sun' ? 0 : shortestAngleDiff(p.siderealLon, sunLon);
    const combSpec = COMBUSTION_ORBS[p.key];
    const combThreshold = combSpec
      ? p.isRetrograde && combSpec.retro !== undefined
        ? combSpec.retro
        : combSpec.direct
      : null;
    const isCombust = combThreshold !== null && sunSep <= combThreshold;

    const war = warPairs.get(p.key) ?? null;
    const horiz = computeHorizonAltAz({
      siderealLonDeg: p.siderealLon,
      eclipticLatDeg: PLANET_VISUAL_META[p.key].latDeg,
      ayanamsaDeg,
      lstDeg,
      obliquityDeg: epsDeg,
      observerLatDeg: city.lat,
    });

    const isDarkEnoughForStars = sunAltitudeDeg < -3;
    const isNakedEyeVisible =
      p.key !== 'rahu' &&
      p.key !== 'ketu' &&
      (p.key === 'sun' || p.key === 'moon'
        ? horiz.altitudeDeg >= 2
        : horiz.altitudeDeg >= 5 && !isCombust && isDarkEnoughForStars);

    const yog = RAW_YOGATARA_STARS[p.nakshatraIndex] ?? RAW_YOGATARA_STARS[0];

    telemetryByPlanet[p.key] = {
      key: p.key,
      speedDegPerDay,
      isStationary,
      isCombust,
      combustionOrbDeg: combThreshold,
      sunSeparationDeg: sunSep,
      inPlanetaryWarWith: war?.rival ?? null,
      warOrbDeg: war?.orb ?? null,
      nakshatraIndex: p.nakshatraIndex,
      nakshatraNameHi: p.nakshatraNameHi,
      nakshatraNameEn: NAKSHATRA_NAMES_EN[p.nakshatraIndex] ?? p.nakshatraNameHi,
      nakshatraPada: p.nakshatraPada,
      nakshatraLordHi: p.nakshatraLordHi,
      horizonAltDeg: horiz.altitudeDeg,
      horizonAzDeg: horiz.azimuthDeg,
      isAboveHorizon: horiz.isAboveHorizon,
      isNakedEyeVisible,
      nearestYogataraHi: yog.starNameHi,
      nearestYogataraEn: yog.starNameEn,
    };
  });

  const localHour = transitDate.getHours() + transitDate.getMinutes() / 60;
  let twilightPhase: SolarTwilightPhase = 'day';
  if (sunAltitudeDeg >= 8) {
    twilightPhase = 'day';
  } else if (sunAltitudeDeg >= -6 && localHour < 12) {
    twilightPhase = 'sunrise';
  } else if (sunAltitudeDeg >= -18 && sunAltitudeDeg < -6 && localHour < 12) {
    twilightPhase = 'brahma';
  } else if (sunAltitudeDeg >= -8 && localHour >= 12) {
    twilightPhase = 'sandhya';
  } else {
    twilightPhase = 'night';
  }

  const rahuLon = rahuNode?.siderealLon ?? 0;
  const ketuLon = ketuNode?.siderealLon ?? 180;
  const sunNodeDistDeg = sunNode
    ? Math.min(
        shortestAngleDiff(sunNode.siderealLon, rahuLon),
        shortestAngleDiff(sunNode.siderealLon, ketuLon)
      )
    : 90;
  const moonNodeDistDeg = moonNode
    ? Math.min(
        shortestAngleDiff(moonNode.siderealLon, rahuLon),
        shortestAngleDiff(moonNode.siderealLon, ketuLon)
      )
    : 90;
  const elongation =
    sunNode && moonNode ? shortestAngleDiff(sunNode.siderealLon, moonNode.siderealLon) : 90;

  let grahanKind: ObservatoryGrahanStatus['kind'] = 'none';
  let grahanLabelHi = 'सामान्य चंद्र-सूर्य कक्षा (ग्रहण मुक्त)';
  let grahanLabelEn = 'Clear Luminaries · Outside Eclipse Cone';
  if (elongation <= 14 && sunNodeDistDeg <= 16) {
    grahanKind = 'solar';
    grahanLabelHi = `सूर्य ग्रहण संयोग क्षेत्र (${sunNodeDistDeg.toFixed(1)}° अक्ष पर)`;
    grahanLabelEn = `Solar Eclipse Window (${sunNodeDistDeg.toFixed(1)}° from Nodal Axis)`;
  } else if (Math.abs(elongation - 180) <= 13 && moonNodeDistDeg <= 13) {
    grahanKind = 'lunar';
    grahanLabelHi = `चंद्र ग्रहण संयोग क्षेत्र (${moonNodeDistDeg.toFixed(1)}° अक्ष पर)`;
    grahanLabelEn = `Lunar Eclipse Window (${moonNodeDistDeg.toFixed(1)}° from Nodal Axis)`;
  } else if (sunNodeDistDeg <= 15 || moonNodeDistDeg <= 13) {
    grahanKind = 'nodal-close';
    grahanLabelHi = 'राहु-केतु ग्रहण अक्ष के समीप संचरण';
    grahanLabelEn = 'Luminary Near Rahu–Ketu Nodal Plane';
  }

  const grahanStatus: ObservatoryGrahanStatus = {
    hasEclipseWindow: grahanKind === 'solar' || grahanKind === 'lunar',
    kind: grahanKind,
    labelHi: grahanLabelHi,
    labelEn: grahanLabelEn,
    rahuLon,
    ketuLon,
    sunNodeDistDeg,
    moonNodeDistDeg,
  };

  const lagnaLon = transitKundali.lagnaLon;
  const lagnaRashiIndex = transitKundali.lagnaRashiIndex;
  const lagnaRashiNameHi = transitKundali.lagnaRashiNameHi;
  const lagnaRashiNameEn = RASHI_NAMES_EN[lagnaRashiIndex] ?? '';
  const lagnaDegreeFormatted = formatOrbArcMin(transitKundali.lagnaDegreeInRashi);

  const natalMoon = natalKundali.planets.find((p) => p.key === 'moon');
  const mahaKey = (dasha?.activeMahadasha.planet.key as PlanetKey | undefined) ?? 'jupiter';
  const mahaHi = dasha?.activeMahadasha.planet.nameHi ?? 'गुरु';
  const antarHi = dasha?.activeAntardasha?.planet.nameHi ?? '';
  const topPeak = peakTransits[0];
  const moonNakEn = natalMoon ? NAKSHATRA_NAMES_EN[natalMoon.nakshatraIndex] ?? '' : '';

  const tourSteps: ObservatoryTourStep[] = [
    {
      id: 'tour-lagna',
      stepNumber: 1,
      titleHi: `१. पूर्वी क्षितिज पर लग्न उदय · ${lagnaRashiNameHi}`,
      titleEn: `1. Rising Lagna · ${lagnaRashiNameEn} ${lagnaDegreeFormatted}`,
      descriptionHi: `वर्तमान समय (${String(transitDate.getHours()).padStart(2, '0')}:${String(transitDate.getMinutes()).padStart(2, '0')}) पर पूर्वी क्षितिज पर ${lagnaRashiNameHi} राशि उदित हो रही है। समय स्क्रबर से लग्न घूर्णन देखें।`,
      descriptionEn: `On the Eastern Horizon at this hour, ${lagnaRashiNameEn} (${lagnaDegreeFormatted}) ascends. Scrub the intraday clock to sweep Lagna live across all 12 signs.`,
      focusLonDeg: lagnaLon,
      recommendedPreset: 'horizon',
      recommendedViewSpace: 'ecliptic',
    },
    {
      id: 'tour-moon',
      stepNumber: 2,
      titleHi: `२. जन्म चन्द्र व नक्षत्र · ${natalMoon?.nakshatraNameHi ?? ''} (च.${natalMoon?.nakshatraPada ?? 1})`,
      titleEn: `2. Natal Moon · ${moonNakEn || natalMoon?.nakshatraNameHi || ''} Pada ${natalMoon?.nakshatraPada ?? 1}`,
      descriptionHi: `जन्म चन्द्र ${natalMoon?.rashiNameHi ?? ''} राशि के ${natalMoon?.nakshatraNameHi ?? ''} नक्षत्र में स्थित हैं—यह आपकी विंशोत्तरी दशा व मन की प्रवृत्ति का मूल आधार है।`,
      descriptionEn: `Your natal Moon illuminates ${moonNakEn} (Pada ${natalMoon?.nakshatraPada ?? 1}) in ${RASHI_NAMES_EN[natalMoon?.rashiIndex ?? 0]}, anchoring your Vimshottari Dasha timeline.`,
      focusPlanetKey: 'moon',
      recommendedPreset: 'oblique',
      recommendedViewSpace: 'ecliptic',
    },
    {
      id: 'tour-dasha',
      stepNumber: 3,
      titleHi: `३. सक्रिय महादशानाथ · ${mahaHi}${antarHi ? ` / ${antarHi}` : ''}`,
      titleEn: `3. Active Mahadasha Lord · ${PLANET_VISUAL_META[mahaKey].nameEn}`,
      descriptionHi: `सुनहरे दशा वलय से चिह्नित ${mahaHi} ग्रह वर्तमान समय की मुख्य जीवन-ऊर्जा का संचालन कर रहे हैं।`,
      descriptionEn: `Highlighted by its golden orbital crown, ${PLANET_VISUAL_META[mahaKey].nameEn} governs your present Mahadasha cycle and karmic emphasis.`,
      focusPlanetKey: mahaKey,
      recommendedPreset: 'oblique',
      recommendedViewSpace: 'ecliptic',
    },
    {
      id: 'tour-transit',
      stepNumber: 4,
      titleHi: topPeak
        ? `४. सघन गोचर योग · ${topPeak.transitNameHi} → ${topPeak.natalNameHi} (${topPeak.orbFormatted})`
        : '४. सर्वाधिक सक्रिय ३D दृष्टि संयोग',
      titleEn: topPeak
        ? `4. Tightest Transit · ${topPeak.transitNameEn} ${topPeak.aspectLabelEn} ${topPeak.natalNameEn} (${topPeak.orbFormatted})`
        : '4. Active 3D Drishti Aspect Network',
      descriptionHi: topPeak
        ? topPeak.summaryHi
        : 'क्रांतिवृत्त की सक्रिय पराशरी व त्रिकोण किरणें ग्रहों के मध्य वर्तमान ऊर्जा संवाद दिखाती हैं।',
      descriptionEn: topPeak
        ? topPeak.summaryEn
        : 'Luminous 3D aspect chords reveal active Parashari Drishti and harmonious Trine geometry across the sky.',
      focusPlanetKey: topPeak ? topPeak.natalKey : 'jupiter',
      recommendedPreset: 'ecliptic-top',
      recommendedViewSpace: 'ecliptic',
    },
    {
      id: 'tour-nodes',
      stepNumber: 5,
      titleHi: '५. राहु–केतु क्रांति अक्ष (५.१° चंद्र कक्षा झुकाव)',
      titleEn: '5. Rahu–Ketu Nodal Axis (5.14° Lunar Orbital Tilt)',
      descriptionHi: `चंद्रमा का कक्षीय तल सूर्य-पथ से ५.१४° झुका हुआ राहु (${rahuNode?.rashiNameHi ?? ''}) व केतु (${ketuNode?.rashiNameHi ?? ''}) पर काटता है—यही ग्रहण बिंदु हैं।`,
      descriptionEn: `The Moon's 5.14° inclined orbital ring intersects the ecliptic at Rahu (${RASHI_NAMES_EN[rahuNode?.rashiIndex ?? 0]}) and Ketu (${RASHI_NAMES_EN[ketuNode?.rashiIndex ?? 6]}), defining eclipse points.`,
      focusPlanetKey: 'rahu',
      recommendedPreset: 'horizon',
      recommendedViewSpace: 'ecliptic',
    },
  ];

  const heliocentricSnapshot = getHeliocentricSnapshotAtTimestamp(transitAnchorMs);
  const yogaConstellations = detectObservatoryYogas(
    mode === 'sky' ? transitKundali : natalKundali
  );
  const sadeSatiZones = computeSadeSatiZones(natalKundali, transitKundali);
  const ingressMilestones = computeIngressMilestones(transitAnchorMs);
  const currentMinutes = transitDate.getHours() * 60 + transitDate.getMinutes();
  const solarSkyData = panchang
    ? computeSolarSkyArc({
        panchang,
        city,
        date: transitDate,
        currentMinutes,
        sunSiderealLon: sunLon,
        sunAyanamsa: ayanamsaDeg,
      })
    : null;

  const rawMoonLon = mod360Obs(moonNode?.siderealLon ?? 0);
  const sectorSpanDeg = 360 / 27;
  const moonNakIdx = Math.floor(rawMoonLon / sectorSpanDeg) % 27;
  const degIntoNak = rawMoonLon - moonNakIdx * sectorSpanDeg;
  const moonPada = Math.min(4, Math.max(1, Math.floor(degIntoNak / (sectorSpanDeg / 4)) + 1));
  const moonNakProgressPct = Math.min(100, Math.max(0, (degIntoNak / sectorSpanDeg) * 100));
  const moonSpeedPerDay = telemetryByPlanet.moon?.speedDegPerDay ?? 13.18;
  const degRemainingInNak = Math.max(0, sectorSpanDeg - degIntoNak);
  const hoursRemainingInNak =
    moonSpeedPerDay > 0.2 ? (degRemainingInNak / moonSpeedPerDay) * 24 : null;
  const prevNakIdx = (moonNakIdx + 26) % 27;
  const nextNakIdx = (moonNakIdx + 1) % 27;
  const moonAsterism = NAKSHATRA_ASTERISMS_27[moonNakIdx] ?? NAKSHATRA_ASTERISMS_27[0];
  const moonYogatara = RAW_YOGATARA_STARS[moonNakIdx] ?? RAW_YOGATARA_STARS[0];
  const moonNakshatraPlacement: ObservatoryMoonNakshatraPlacement = {
    moonSiderealLon: rawMoonLon,
    moonLatDeg:
      moonNode && Number.isFinite(PLANET_VISUAL_META.moon.latDeg)
        ? PLANET_VISUAL_META.moon.latDeg *
          Math.sin((rawMoonLon - rahuLon) * DEG2RAD)
        : 0,
    nakIndex: moonNakIdx,
    nakNameHi: NAKSHATRA_NAMES_HI[moonNakIdx] ?? moonYogatara.nakNameHi,
    nakNameEn: NAKSHATRA_NAMES_EN[moonNakIdx] ?? moonYogatara.nakNameEn,
    pada: moonPada,
    nakProgressPct: moonNakProgressPct,
    yogataraNameHi: moonYogatara.starNameHi,
    yogataraNameEn: moonYogatara.starNameEn,
    asterismHi: moonAsterism.asterismHi,
    asterismEn: moonAsterism.asterismEn,
    prevNakNameHi: NAKSHATRA_NAMES_HI[prevNakIdx] ?? '',
    prevNakNameEn: NAKSHATRA_NAMES_EN[prevNakIdx] ?? '',
    nextNakNameHi: NAKSHATRA_NAMES_HI[nextNakIdx] ?? '',
    nextNakNameEn: NAKSHATRA_NAMES_EN[nextNakIdx] ?? '',
    hoursRemainingInNak,
  };

  const natalNakPlacements = computeBhavaChalitData({
    lagnaLon: natalKundali.lagnaLon,
    transitAnchorMs,
    natalKundali,
    city,
  });

  const nakshatraProfiles = buildNakshatraProfiles({
    natalKundali,
    transitKundali,
    moonNakIdx,
    nakshatraAsterisms: NAKSHATRA_ASTERISMS_27,
  });

  const moonTithiTrail = computeMoonTithiTrail(transitAnchorMs, rahuLon);
  const digbalaPushkara = computeDigbalaPushkara(
    natalKundali.lagnaLon,
    natalKundali
  );
  const celestialEvents = computeCelestialEvents(transitAnchorMs, transitKundali);

  return {
    telemetryByPlanet,
    twilightPhase,
    sunAltitudeDeg,
    sunSiderealLon: sunLon,
    ayanamsaDeg,
    lagnaLon,
    lagnaRashiIndex,
    lagnaRashiNameHi,
    lagnaRashiNameEn,
    lagnaDegreeFormatted,
    grahanStatus,
    tourSteps,
    heliocentricSnapshot,
    yogaConstellations,
    solarSkyData,
    yogataras,
    sadeSatiZones,
    ingressMilestones,
    moonNakshatraPlacement,
    nakshatraAsterisms: NAKSHATRA_ASTERISMS_27,
    nakshatraProfiles,
    moonTithiTrail,
    bhavaCusps: natalNakPlacements.bhavaCusps,
    chalitShiftedPlanets: natalNakPlacements.chalitShiftedPlanets,
    digbalaPushkara,
    celestialEvents,
  };
}

interface NakshatraDeepMetaItem {
  devataHi: string;
  devataEn: string;
  rulerKey: PlanetKey;
  rulerHi: string;
  rulerEn: string;
  symbolHi: string;
  symbolEn: string;
  ganaHi: string;
  ganaEn: string;
  nadiHi: string;
  nadiEn: string;
  qualityHi: string;
  qualityEn: string;
  effectHi: string;
  effectEn: string;
}

const NAKSHATRA_RULER_HI: Record<PlanetKey, string> = {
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

const NAKSHATRA_DEEP_META: NakshatraDeepMetaItem[] = [
  { devataHi: 'अश्विनी कुमार', devataEn: 'Ashwini Kumaras (Healers)', rulerKey: 'ketu', rulerHi: 'केतु', rulerEn: 'Ketu', symbolHi: 'अश्व मुख', symbolEn: 'Horse Head', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'क्षुद्र/क्षिप्र', qualityEn: 'Swift & Healing', effectHi: 'शीघ्र पहल, उपचार-शक्ति व नव-आरंभ की प्रेरणा', effectEn: 'Swift initiation, healing vitality, and pioneering stamina' },
  { devataHi: 'यम देव', devataEn: 'Yama (Moral Order)', rulerKey: 'venus', rulerHi: 'शुक्र', rulerEn: 'Venus', symbolHi: 'योनि / त्रिकोण', symbolEn: 'Sacred Vessel', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'उग्र', qualityEn: 'Transformative', effectHi: 'रचनात्मक गहराई, उत्तरदायित्व व आंतरिक रूपांतरण', effectEn: 'Deep creative gestation, endurance, and ethical stewardship' },
  { devataHi: 'अग्नि देव', devataEn: 'Agni (Sacred Fire)', rulerKey: 'sun', rulerHi: 'सूर्य', rulerEn: 'Sun', symbolHi: 'क्षुर / ज्वाला', symbolEn: 'Flame / Razor', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'मिश्र', qualityEn: 'Purifying Clarity', effectHi: 'तीक्ष्ण विवेक, सत्य-निष्ठा व बाधाओं का शोधन', effectEn: 'Sharp discernment, truth-speaking, and purifying focus' },
  { devataHi: 'प्रजापति ब्रह्मा', devataEn: 'Brahma (Creator)', rulerKey: 'moon', rulerHi: 'चन्द्र', rulerEn: 'Moon', symbolHi: 'रथ / शकट', symbolEn: 'Chariot', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'ध्रुव (स्थिर)', qualityEn: 'Lush & Steadfast', effectHi: 'समृद्धि, कला-सृजन, पोषण व आकर्षण शक्ति', effectEn: 'Fertility, artistic elegance, abundance, and emotional magnetism' },
  { devataHi: 'सोम (चन्द्र)', devataEn: 'Soma (Nectar Moon)', rulerKey: 'mars', rulerHi: 'मंगल', rulerEn: 'Mars', symbolHi: 'मृग शीर्ष', symbolEn: 'Deer Head', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'मृदु', qualityEn: 'Curious & Gentle', effectHi: 'जिज्ञासा, सूक्ष्म खोज, यात्रा व सौम्य संवाद', effectEn: 'Curious inquiry, gentle exploration, and perceptive taste' },
  { devataHi: 'रुद्र (शिव)', devataEn: 'Rudra (Storm Shiva)', rulerKey: 'rahu', rulerHi: 'राहु', rulerEn: 'Rahu', symbolHi: 'अश्रु / हीरा', symbolEn: 'Teardrop / Gem', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'तीक्ष्ण', qualityEn: 'Cathartic Depth', effectHi: 'तीव्र शोध, संकट के बाद स्पष्टता व नवाचार', effectEn: 'Breakthrough clarity after emotional storms and fierce research' },
  { devataHi: 'अदिति (देवमाता)', devataEn: 'Aditi (Boundless Mother)', rulerKey: 'jupiter', rulerHi: 'बृहस्पति', rulerEn: 'Jupiter', symbolHi: 'धनुष व तरकश', symbolEn: 'Quiver of Arrows', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'चर', qualityEn: 'Restorative Grace', effectHi: 'पुनरुत्थान, उदारता, गृह-सुख व आशावाद', effectEn: 'Renewal, boundless generosity, shelter, and protective optimism' },
  { devataHi: 'बृहस्पति', devataEn: 'Brihaspati (Guru)', rulerKey: 'saturn', rulerHi: 'शनि', rulerEn: 'Saturn', symbolHi: 'कमल / बाण', symbolEn: 'Lotus Blossom', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'क्षिप्र', qualityEn: 'Nourishing & Sacred', effectHi: 'पोषण, आध्यात्मिक परिपक्वता व लोक-कल्याण', effectEn: 'Nourishment, spiritual maturity, and disciplined stewardship' },
  { devataHi: 'सर्प (नाग देव)', devataEn: 'Nagas (Serpent Wisdom)', rulerKey: 'mercury', rulerHi: 'बुध', rulerEn: 'Mercury', symbolHi: 'कुण्डलित सर्प', symbolEn: 'Coiled Serpent', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'तीक्ष्ण', qualityEn: 'Hypnotic Insight', effectHi: 'गूढ़ अंतर्दृष्टि, रणनीति व मनोवैज्ञानिक समझ', effectEn: 'Penetrating psychological insight, strategy, and kundalini alertness' },
  { devataHi: 'पितर (पूर्वज)', devataEn: 'Pitris (Ancestors)', rulerKey: 'ketu', rulerHi: 'केतु', rulerEn: 'Ketu', symbolHi: 'राजसिंहासन', symbolEn: 'Royal Throne', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'उग्र', qualityEn: 'Regal Lineage', effectHi: 'कुल-गौरव, नेतृत्व व परंपरा से सम्मान प्राप्ति', effectEn: 'Ancestral dignity, leadership authority, and ceremonial grace' },
  { devataHi: 'भग (सौभाग्य)', devataEn: 'Bhaga (Delight)', rulerKey: 'venus', rulerHi: 'शुक्र', rulerEn: 'Venus', symbolHi: 'पर्यंक (शैया)', symbolEn: 'Hammock / Couch', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'उग्र', qualityEn: 'Joyful Union', effectHi: 'आनंद, कलात्मक अभिव्यक्ति, विश्राम व प्रेम-सौहार्द', effectEn: 'Warmth, creative romance, charisma, and celebratory harmony' },
  { devataHi: 'अर्यमा (मित्रता)', devataEn: 'Aryaman (Patronage)', rulerKey: 'sun', rulerHi: 'सूर्य', rulerEn: 'Sun', symbolHi: 'शैया के पिछले पाए', symbolEn: 'Bed Rear Legs', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'ध्रुव', qualityEn: 'Noble Alliance', effectHi: 'सद्व्यवहार, स्थायी साझेदारी व सेवा-भाव से उन्नति', effectEn: 'Noble alliances, honorable contracts, and helpful patronage' },
  { devataHi: 'सवितृ (सूर्य)', devataEn: 'Savitr (Creative Sun)', rulerKey: 'moon', rulerHi: 'चन्द्र', rulerEn: 'Moon', symbolHi: 'खुला हाथ', symbolEn: 'Open Hand', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'क्षिप्र', qualityEn: 'Dexterous Craft', effectHi: 'हस्त-कौशल, व्यावहारिक निपुणता व हास्य-बुद्धि', effectEn: 'Craftsmanship, clever skill, adaptability, and healing touch' },
  { devataHi: 'त्वष्टा (विश्वकर्मा)', devataEn: 'Tvashtar (Celestial Architect)', rulerKey: 'mars', rulerHi: 'मंगल', rulerEn: 'Mars', symbolHi: 'उज्ज्वल रत्न', symbolEn: 'Bright Pearl', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'मृदु', qualityEn: 'Architectural Beauty', effectHi: 'डिज़ाइन-प्रतिभा, चमकीला व्यक्तित्व व सटीक निर्माण', effectEn: 'Structural artistry, radiant charisma, and precise craftsmanship' },
  { devataHi: 'वायु देव', devataEn: 'Vayu (Wind Spirit)', rulerKey: 'rahu', rulerHi: 'राहु', rulerEn: 'Rahu', symbolHi: 'अंकुर / प्रवाल', symbolEn: 'Young Shoot', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'चर', qualityEn: 'Independent Breeze', effectHi: 'स्वतंत्र चिंतन, कूटनीति, व्यापार व लचीलापन', effectEn: 'Independent freedom, diplomatic balance, and buoyant adaptability' },
  { devataHi: 'इन्द्राग्नि', devataEn: 'Indragni (Focus & Triumph)', rulerKey: 'jupiter', rulerHi: 'बृहस्पति', rulerEn: 'Jupiter', symbolHi: 'विजय तोरण', symbolEn: 'Triumphal Arch', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'मिश्र', qualityEn: 'Focused Ambition', effectHi: 'लक्ष्य-निष्ठा, दीर्घ संकल्प व निर्णायक उपलब्धि', effectEn: 'Single-pointed ambition, stamina, and hard-won milestone victories' },
  { devataHi: 'मित्र देव', devataEn: 'Mitra (Friendship)', rulerKey: 'saturn', rulerHi: 'शनि', rulerEn: 'Saturn', symbolHi: 'कमल पुष्प', symbolEn: 'Lotus Offering', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'मृदु', qualityEn: 'Loyal Devotion', effectHi: 'निष्ठावान मित्रता, संगठन कौशल व संकट में संतुलन', effectEn: 'Devoted friendship, organizational grace, and resilience under pressure' },
  { devataHi: 'इन्द्र (देवराज)', devataEn: 'Indra (Sovereign Protector)', rulerKey: 'mercury', rulerHi: 'बुध', rulerEn: 'Mercury', symbolHi: 'कुण्डल / छत्र', symbolEn: 'Talisman / Umbrella', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'तीक्ष्ण', qualityEn: 'Seniority & Valor', effectHi: 'रक्षात्मक नेतृत्व, तीव्र बुद्धि व वरिष्ठ उत्तरदायित्व', effectEn: 'Protective seniority, strategic sharpness, and courageous command' },
  { devataHi: 'निर्ऋति (मूल प्रकृति)', devataEn: 'Nirriti (Root Dissolution)', rulerKey: 'ketu', rulerHi: 'केतु', rulerEn: 'Ketu', symbolHi: 'जड़ें / अंकुश', symbolEn: 'Tied Roots', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'तीक्ष्ण', qualityEn: 'Root Inquiry', effectHi: 'जड़ों की खोज, दार्शनिक गहराई व भ्रम का उन्मूलन', effectEn: 'Getting to the root truth, philosophical depth, and fearless inquiry' },
  { devataHi: 'आपः (जल देवी)', devataEn: 'Apah (Cosmic Waters)', rulerKey: 'venus', rulerHi: 'शुक्र', rulerEn: 'Venus', symbolHi: 'शूर्प / पंखा', symbolEn: 'Winnowing Fan', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'उग्र', qualityEn: 'Invincible Flow', effectHi: 'अदम्य उत्साह, वाक्-शक्ति व भावनात्मक शुद्धिकरण', effectEn: 'Unstoppable momentum, persuasive warmth, and revitalizing clarity' },
  { devataHi: 'विश्वेदेवा', devataEn: 'Vishvedevas (Universal Virtues)', rulerKey: 'sun', rulerHi: 'सूर्य', rulerEn: 'Sun', symbolHi: 'गजदंत', symbolEn: 'Elephant Tusk', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'ध्रुव', qualityEn: 'Enduring Victory', effectHi: 'स्थायी सफलता, सार्वभौमिक दृष्टिकोण व कर्तव्य-निष्ठा', effectEn: 'Universal principles, lasting endurance, and honorable triumph' },
  { devataHi: 'विष्णु (वामन)', devataEn: 'Vishnu (Preserver)', rulerKey: 'moon', rulerHi: 'चन्द्र', rulerEn: 'Moon', symbolHi: 'तीन पदचिह्न / कान', symbolEn: 'Three Footsteps / Ear', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'चर', qualityEn: 'Sacred Listening', effectHi: 'गहन श्रवण, विद्या-ग्रहण, अनुशासन व लोक-संपर्क', effectEn: 'Attentive listening, wisdom preservation, and serene stewardship' },
  { devataHi: 'अष्ट वसु', devataEn: 'Eight Vasus (Elemental Wealth)', rulerKey: 'mars', rulerHi: 'मंगल', rulerEn: 'Mars', symbolHi: 'मृदंग (ढोल)', symbolEn: 'Musical Drum', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'चर', qualityEn: 'Rhythmic Prosperity', effectHi: 'ताल-लय, संगीत-प्रेम, संसाधन समृद्धि व सामूहिक तालमेल', effectEn: 'Cosmic rhythm, musical cadence, prosperity, and team coordination' },
  { devataHi: 'वरुण देव', devataEn: 'Varuna (Cosmic Healer)', rulerKey: 'rahu', rulerHi: 'राहु', rulerEn: 'Rahu', symbolHi: 'रिक्त वृत्त', symbolEn: 'Empty Circle', ganaHi: 'राक्षस', ganaEn: 'Rakshasa', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'चर', qualityEn: 'Cosmic Healing', effectHi: 'औषधीय ज्ञान, गूढ़ विज्ञान, एकांत-चिंतन व सत्य-शोध', effectEn: 'Holistic healing, scientific mysticism, and boundary-transcending insight' },
  { devataHi: 'अजैकपाद', devataEn: 'Aja Ekapada (Mystic Fire)', rulerKey: 'jupiter', rulerHi: 'बृहस्पति', rulerEn: 'Jupiter', symbolHi: 'असि / दो मुख', symbolEn: 'Two-Faced Sword', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'आदि', nadiEn: 'Adi', qualityHi: 'उग्र', qualityEn: 'Visionary Zeal', effectHi: 'उच्च आदर्श, तीव्र रूपांतरण व आध्यात्मिक तेज', effectEn: 'Visionary idealism, fierce transformation, and philosophical fire' },
  { devataHi: 'अहिर्बुध्न्य', devataEn: 'Ahir Budhnya (Deep Ocean)', rulerKey: 'saturn', rulerHi: 'शनि', rulerEn: 'Saturn', symbolHi: 'शैया के पिछले पाए / युगल', symbolEn: 'Water Twins', ganaHi: 'मनुष्य', ganaEn: 'Manushya', nadiHi: 'मध्य', nadiEn: 'Madhya', qualityHi: 'ध्रुव', qualityEn: 'Deep Equanimity', effectHi: 'गंभीर स्थिरता, परोपकार, धैर्य व शांत अंतर्ज्ञान', effectEn: 'Oceanic equanimity, charitable wisdom, and quiet spiritual depth' },
  { devataHi: 'पूषा (मार्गदर्शक)', devataEn: 'Pushan (Nurturing Guide)', rulerKey: 'mercury', rulerHi: 'बुध', rulerEn: 'Mercury', symbolHi: 'मृदंग / मीन', symbolEn: 'Drum / Guiding Fish', ganaHi: 'देव', ganaEn: 'Deva', nadiHi: 'अंत्य', nadiEn: 'Antya', qualityHi: 'मृदु', qualityEn: 'Gentle Completion', effectHi: 'करुणा, सुरक्षित यात्रा, संरक्षण व सुमधुर पूर्णता', effectEn: 'Safe journeys, gentle compassion, protection, and graceful completion' },
];

function buildNakshatraProfiles(options: {
  natalKundali: KundaliData;
  transitKundali: KundaliData;
  moonNakIdx: number;
  nakshatraAsterisms: NakshatraConstellationPattern[];
}): ObservatoryNakshatraProfile[] {
  const { natalKundali, transitKundali, moonNakIdx, nakshatraAsterisms } = options;
  const natalMoon = natalKundali.planets.find((p) => p.key === 'moon');
  const natalMoonNak = natalMoon?.nakshatraIndex ?? -1;
  const natalLagnaNak = Math.floor(mod360Obs(natalKundali.lagnaLon) / (360 / 27)) % 27;

  return NAKSHATRA_DEEP_META.map((meta, idx) => {
    const ast = nakshatraAsterisms[idx];
    const yog = RAW_YOGATARA_STARS[idx];
    const nameHi = NAKSHATRA_NAMES_HI[idx] ?? ast?.nameHi ?? '';
    const nameEn = NAKSHATRA_NAMES_EN[idx] ?? ast?.nameEn ?? '';

    const natalResidents = natalKundali.planets
      .filter((p) => p.nakshatraIndex === idx)
      .map((p) => ({
        key: p.key,
        nameHi: p.nameHi,
        nameEn: PLANET_VISUAL_META[p.key].nameEn.split(' ')[0],
        house: p.house,
      }));

    const transitResidents = transitKundali.planets
      .filter((p) => p.nakshatraIndex === idx)
      .map((p) => ({
        key: p.key,
        nameHi: p.nameHi,
        nameEn: PLANET_VISUAL_META[p.key].nameEn.split(' ')[0],
      }));

    const isNatalMoonNak = idx === natalMoonNak;
    const isNatalLagnaNak = idx === natalLagnaNak;
    const isTransitMoonNak = idx === moonNakIdx;

    // House alignment by Nakshatra midpoint relative to Natal Lagna
    const midLon = (idx + 0.5) * (360 / 27);
    const midRashi = Math.floor(mod360Obs(midLon) / 30) % 12;
    const approxHouse = ((midRashi - natalKundali.lagnaRashiIndex + 12) % 12) + 1;
    const domHi = HOUSE_DOMAIN_SHORT_HI[(approxHouse - 1 + 12) % 12];
    const domEn = HOUSE_DOMAIN_SHORT_EN[(approxHouse - 1 + 12) % 12];

    const taraDist = natalMoonNak >= 0 ? ((idx - natalMoonNak + 27) % 27) % 9 : 0;
    const isStrongTara = taraDist === 1 || taraDist === 3 || taraDist === 5 || taraDist === 7 || natalResidents.length > 0 || isNatalMoonNak || isNatalLagnaNak;
    const isWatchTara = taraDist === 2 || taraDist === 4 || taraDist === 6;

    const personalTone: 'shubh' | 'madhyam' | 'sanyam' = isStrongTara
      ? 'shubh'
      : isWatchTara
        ? 'sanyam'
        : 'madhyam';

    const resSummaryEn =
      natalResidents.length > 0
        ? `Your natal ${natalResidents.map((r) => `${r.nameEn} (H${r.house})`).join(', ')} reside here.`
        : `Aligns primarily with your House ${approxHouse} (${domEn}).`;
    const resSummaryHi =
      natalResidents.length > 0
        ? `आपकी कुंडली के ${natalResidents.map((r) => `${r.nameHi} (भाव ${r.house})`).join(', ')} यहीं स्थित हैं।`
        : `यह क्षेत्र मुख्यतः आपके ${approxHouse}वें भाव (${domHi}) से जुड़ता है।`;

    const tagEn = isNatalMoonNak
      ? 'Your Janma Nakshatra (core emotional rhythm). '
      : isNatalLagnaNak
        ? 'Your Lagna Nakshatra (vitality & life posture). '
        : '';
    const tagHi = isNatalMoonNak
      ? 'यह आपका जन्म नक्षत्र है (मन व दशा का आधार)। '
      : isNatalLagnaNak
        ? 'यह आपका लग्न नक्षत्र है (व्यक्तित्व व स्वास्थ्य का आधार)। '
        : '';

    return {
      nakIndex: idx,
      nameHi,
      nameEn,
      devataHi: meta.devataHi,
      devataEn: meta.devataEn,
      rulerKey: meta.rulerKey,
      rulerHi: meta.rulerHi,
      rulerEn: meta.rulerEn,
      symbolHi: meta.symbolHi,
      symbolEn: meta.symbolEn,
      ganaHi: meta.ganaHi,
      ganaEn: meta.ganaEn,
      nadiHi: meta.nadiHi,
      nadiEn: meta.nadiEn,
      qualityHi: meta.qualityHi,
      qualityEn: meta.qualityEn,
      asterismHi: ast?.asterismHi ?? yog?.starNameHi ?? nameHi,
      asterismEn: ast?.asterismEn ?? yog?.starNameEn ?? nameEn,
      yogataraHi: yog?.starNameHi ?? nameHi,
      yogataraEn: yog?.starNameEn ?? nameEn,
      natalResidents,
      transitResidents,
      isNatalMoonNak,
      isNatalLagnaNak,
      isTransitMoonNak,
      personalEffectHi: `${tagHi}${resSummaryHi} प्रभाव: ${meta.effectHi}।`,
      personalEffectEn: `${tagEn}${resSummaryEn} Influence: ${meta.effectEn}.`,
      personalTone,
    };
  });
}

function computeMoonTithiTrail(
  transitAnchorMs: number,
  rahuLon: number
): ObservatoryMoonTithiTrail {
  const points: ObservatoryMoonTithiTrailPoint[] = [];
  const markers: ObservatoryMoonTithiMarker[] = [];

  let prevElong: number | null = null;
  let lastGandantaDay = -5;
  let lastEkadashiDay = -5;

  for (let d = 0; d <= 29.5; d += 0.25) {
    const ms = transitAnchorMs + d * 86400000;
    const moonLon = mod360Obs(getSinglePlanetSiderealLonAtTimestamp('moon', ms));
    const sunLon = mod360Obs(getSinglePlanetSiderealLonAtTimestamp('sun', ms));
    const elong = mod360Obs(moonLon - sunLon);
    const tithiNum = Math.min(30, Math.floor(elong / 12) + 1);
    const moonLat = 5.14 * Math.sin((moonLon - rahuLon) * DEG2RAD);

    // Gandanta knots around 0° (Revati-Ashwini), 120° (Ashlesha-Magha), 240° (Jyeshtha-Mula) ± 3.33°
    const distToGandanta = Math.min(
      shortestAngleDiff(moonLon, 0),
      shortestAngleDiff(moonLon, 120),
      shortestAngleDiff(moonLon, 240)
    );
    const isGandanta = distToGandanta <= 3.33;

    points.push({
      dayOffset: Number(d.toFixed(2)),
      lonDeg: moonLon,
      latDeg: moonLat,
      tithiNum,
      isGandanta,
    });

    if (isGandanta && d - lastGandantaDay >= 4) {
      lastGandantaDay = d;
      const degLabel =
        shortestAngleDiff(moonLon, 0) <= 3.5
          ? '0° (रेवती–अश्विनी)'
          : shortestAngleDiff(moonLon, 120) <= 3.5
            ? '120° (आश्लेषा–मघा)'
            : '240° (ज्येष्ठा–मूल)';
      const degLabelEn =
        shortestAngleDiff(moonLon, 0) <= 3.5
          ? '0° Revati–Ashwini'
          : shortestAngleDiff(moonLon, 120) <= 3.5
            ? '120° Ashlesha–Magha'
            : '240° Jyeshtha–Mula';
      markers.push({
        id: `tithi-gandanta-${d}`,
        kind: 'gandanta',
        dayOffset: Number(d.toFixed(2)),
        lonDeg: moonLon,
        latDeg: moonLat,
        labelHi: `गण्डांत ग्रंथि · ${degLabel}`,
        labelEn: `Gandanta · ${degLabelEn}`,
      });
    }

    if (prevElong !== null) {
      // Purnima (180° crossing)
      if (prevElong < 180 && elong >= 180) {
        markers.push({
          id: `tithi-purnima-${d}`,
          kind: 'purnima',
          dayOffset: Number(d.toFixed(2)),
          lonDeg: moonLon,
          latDeg: moonLat,
          labelHi: `पूर्णिमा (+${Math.round(d)}d)`,
          labelEn: `Purnima (+${Math.round(d)}d)`,
        });
      }
      // Amavasya (360° -> 0° wrap crossing)
      if (prevElong > 300 && elong < 60) {
        markers.push({
          id: `tithi-amavasya-${d}`,
          kind: 'amavasya',
          dayOffset: Number(d.toFixed(2)),
          lonDeg: moonLon,
          latDeg: moonLat,
          labelHi: `अमावस्या (+${Math.round(d)}d)`,
          labelEn: `Amavasya (+${Math.round(d)}d)`,
        });
      }
      // Shukla/Krishna Ekadashi (~120° or ~300°)
      if (
        d - lastEkadashiDay >= 8 &&
        ((prevElong < 120 && elong >= 120) || (prevElong < 300 && elong >= 300))
      ) {
        lastEkadashiDay = d;
        markers.push({
          id: `tithi-ekadashi-${d}`,
          kind: 'ekadashi',
          dayOffset: Number(d.toFixed(2)),
          lonDeg: moonLon,
          latDeg: moonLat,
          labelHi: `एकादशी (+${Math.round(d)}d)`,
          labelEn: `Ekadashi (+${Math.round(d)}d)`,
        });
      }
    }
    prevElong = elong;
  }

  return { points, markers };
}

function forwardLonArc(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg) % 360 + 360) % 360;
}

function computeBhavaChalitData(options: {
  lagnaLon: number;
  transitAnchorMs: number;
  natalKundali: KundaliData;
  city: CityLocation;
}): {
  bhavaCusps: ObservatoryBhavaCuspItem[];
  chalitShiftedPlanets: ObservatoryChalitShiftItem[];
} {
  const { lagnaLon, natalKundali, city } = options;

  const parsedNatalDate = new Date(
    `${natalKundali.birthDateStr}T${natalKundali.birthTimeStr || '12:00'}:00`
  );
  const safeNatalDate = Number.isNaN(parsedNatalDate.getTime())
    ? new Date(options.transitAnchorMs)
    : parsedNatalDate;
  const jdNatal = getJulianDayFromUtcMs(getCityUtcTimestampMs(safeNatalDate, city));
  const T = (jdNatal - 2451545.0) / 36525.0;
  const gmst = mod360Obs(
    280.46061837 +
      360.98564736629 * (jdNatal - 2451545.0) +
      0.000387933 * T * T -
      (T * T * T) / 38710000
  );
  const ramc = mod360Obs(gmst + city.lon) * DEG2RAD;
  const eps = (23.439291 - 0.0130042 * T) * DEG2RAD;
  const tropMc = mod360Obs(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * RAD2DEG);
  const mcSid = mod360Obs(tropMc - natalKundali.ayanamsa);
  const asc = mod360Obs(lagnaLon);
  const dsc = mod360Obs(asc + 180);
  const icSid = mod360Obs(mcSid + 180);

  // Sripati unequal quadrant trisection
  const span1 = forwardLonArc(asc, icSid) || 90;
  const span2 = forwardLonArc(icSid, dsc) || 90;
  const span3 = forwardLonArc(dsc, mcSid) || 90;
  const span4 = forwardLonArc(mcSid, asc) || 90;

  const madhyas = [
    asc,
    mod360Obs(asc + span1 / 3),
    mod360Obs(asc + (2 * span1) / 3),
    icSid,
    mod360Obs(icSid + span2 / 3),
    mod360Obs(icSid + (2 * span2) / 3),
    dsc,
    mod360Obs(dsc + span3 / 3),
    mod360Obs(dsc + (2 * span3) / 3),
    mcSid,
    mod360Obs(mcSid + span4 / 3),
    mod360Obs(mcSid + (2 * span4) / 3),
  ];

  // Sandhi = midpoint before each house's madhya
  const bhavaCusps: ObservatoryBhavaCuspItem[] = madhyas.map((madhyaLon, idx) => {
    const prevM = madhyas[(idx + 11) % 12];
    const halfArc = forwardLonArc(prevM, madhyaLon) * 0.5;
    const sandhiLon = mod360Obs(prevM + halfArc);
    return {
      houseNumber: idx + 1,
      madhyaLon,
      sandhiLon,
    };
  });

  const chalitShiftedPlanets: ObservatoryChalitShiftItem[] = [];
  natalKundali.planets.forEach((p) => {
    const pLon = mod360Obs(p.siderealLon);
    let chalitHouse = p.house;
    for (let h = 0; h < 12; h++) {
      const start = bhavaCusps[h].sandhiLon;
      const end = bhavaCusps[(h + 1) % 12].sandhiLon;
      const width = forwardLonArc(start, end);
      const offset = forwardLonArc(start, pLon);
      if (offset <= width) {
        chalitHouse = h + 1;
        break;
      }
    }
    if (chalitHouse !== p.house) {
      chalitShiftedPlanets.push({
        key: p.key,
        nameHi: p.nameHi,
        nameEn: PLANET_VISUAL_META[p.key].nameEn.split(' ')[0],
        rashiHouse: p.house,
        chalitHouse,
      });
    }
  });

  return { bhavaCusps, chalitShiftedPlanets };
}

// 24 Pushkara Navamsha padas across 12 signs (center degrees)
const PUSHKARA_PADA_INDICES_BY_SIGN_MOD4: Record<number, [number, number]> = {
  0: [6, 8], // Fire (Ari/Leo/Sag): 20°00'-23°20' (7th nav -> idx 6), 26°40'-30°00' (9th nav -> idx 8)
  1: [2, 4], // Earth (Tau/Vir/Cap): 6°40'-10°00' (3rd nav -> idx 2), 13°20'-16°40' (5th nav -> idx 4)
  2: [5, 7], // Air (Gem/Lib/Aqu): 16°40'-20°00' (6th nav -> idx 5), 23°20'-26°40' (8th nav -> idx 7)
  3: [0, 2], // Water (Can/Sco/Pis): 0°00'-3°20' (1st nav -> idx 0), 6°40'-10°00' (3rd nav -> idx 2)
};

function computeDigbalaPushkara(
  lagnaLon: number,
  natalKundali: KundaliData
): ObservatoryDigbalaPushkaraData {
  const axes: ObservatoryDigbalaAxis[] = [
    {
      dir: 'E',
      lonDeg: mod360Obs(lagnaLon),
      houseNumber: 1,
      titleHi: 'पूर्व दिग्बल (भाव १)',
      titleEn: 'East Digbala (House 1)',
      planetsHi: 'गुरु · बुध प्रबल',
      planetsEn: 'Jupiter & Mercury Peak',
      color: '#F59E0B',
    },
    {
      dir: 'S',
      lonDeg: mod360Obs(lagnaLon + 270),
      houseNumber: 10,
      titleHi: 'दक्षिण दिग्बल (भाव १०)',
      titleEn: 'South Digbala (House 10)',
      planetsHi: 'सूर्य · मंगल प्रबल',
      planetsEn: 'Sun & Mars Peak',
      color: '#EA580C',
    },
    {
      dir: 'W',
      lonDeg: mod360Obs(lagnaLon + 180),
      houseNumber: 7,
      titleHi: 'पश्चिम दिग्बल (भाव ७)',
      titleEn: 'West Digbala (House 7)',
      planetsHi: 'शनि प्रबल',
      planetsEn: 'Saturn Peak',
      color: '#6366F1',
    },
    {
      dir: 'N',
      lonDeg: mod360Obs(lagnaLon + 90),
      houseNumber: 4,
      titleHi: 'उत्तर दिग्बल (भाव ४)',
      titleEn: 'North Digbala (House 4)',
      planetsHi: 'चन्द्र · शुक्र प्रबल',
      planetsEn: 'Moon & Venus Peak',
      color: '#10B981',
    },
  ];

  const pushkaraLons: number[] = [];
  const navSpan = 30 / 9;
  for (let sign = 0; sign < 12; sign++) {
    const pair = PUSHKARA_PADA_INDICES_BY_SIGN_MOD4[sign % 4];
    pair.forEach((navIdx) => {
      pushkaraLons.push(sign * 30 + (navIdx + 0.5) * navSpan);
    });
  }

  const natalPushkaraPlanets: PlanetKey[] = natalKundali.planets
    .filter((p) =>
      pushkaraLons.some((pLon) => shortestAngleDiff(p.siderealLon, pLon) <= navSpan * 0.5)
    )
    .map((p) => p.key);

  return {
    axes,
    pushkaraLons,
    natalPushkaraPlanets,
  };
}

function computeCelestialEvents(
  transitAnchorMs: number,
  transitKundali: KundaliData
): ObservatoryCelestialEvent[] {
  const events: ObservatoryCelestialEvent[] = [];
  const keys: PlanetKey[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
  const rahuRef = transitKundali.planets.find((p) => p.key === 'rahu')?.siderealLon ?? 0;

  // 1. Conjunctions & Planetary Wars across +30d
  const recordedPairs = new Set<string>();
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const kA = keys[i];
      const kB = keys[j];
      let bestSep = 999;
      let bestDay = 0;
      let bestLon = 0;

      for (let d = 0.5; d <= 30; d += 0.5) {
        const ms = transitAnchorMs + d * 86400000;
        const lA = mod360Obs(getSinglePlanetSiderealLonAtTimestamp(kA, ms));
        const lB = mod360Obs(getSinglePlanetSiderealLonAtTimestamp(kB, ms));
        const sep = shortestAngleDiff(lA, lB);
        if (sep < bestSep) {
          bestSep = sep;
          bestDay = d;
          bestLon = lA;
        }
      }

      if (bestSep <= 3.2 && bestDay > 0) {
        const pairId = `${kA}-${kB}`;
        if (!recordedPairs.has(pairId)) {
          recordedPairs.add(pairId);
          const isWar = bestSep <= 1.0 && WAR_PLANETS.includes(kA) && WAR_PLANETS.includes(kB);
          const nAEn = PLANET_VISUAL_META[kA].nameEn.split(' ')[0];
          const nBEn = PLANET_VISUAL_META[kB].nameEn.split(' ')[0];
          const symA = PLANET_SYMBOLS[kA];
          const symB = PLANET_SYMBOLS[kB];

          events.push({
            id: `evt-conj-${pairId}-${Math.round(bestDay)}`,
            kind: isWar ? 'war' : 'conjunction',
            dayOffset: Math.round(bestDay * 2) / 2,
            planetKey: kA,
            partnerKey: kB,
            targetLonDeg: bestLon,
            separationDeg: Number(bestSep.toFixed(2)),
            titleHi: isWar
              ? `${symA}${symB} ग्रह युद्ध (${bestSep.toFixed(1)}°)`
              : `${symA}–${symB} युति संयोग (${bestSep.toFixed(1)}°)`,
            titleEn: isWar
              ? `Graha Yuddha · ${nAEn} ☌ ${nBEn} (${bestSep.toFixed(1)}°)`
              : `${nAEn}–${nBEn} Conjunction (${bestSep.toFixed(1)}°)`,
            summaryHi: `लगभग +${Math.round(bestDay)} दिनों में दोनों ग्रह क्रांतिवृत्त पर निकटतम संयोग में आएंगे।`,
            summaryEn: `Closest ecliptic alignment around +${Math.round(bestDay)}d at ${bestSep.toFixed(1)}° orb.`,
          });
        }
      }
    }
  }

  // 2. Highlighted Moon Nakshatra Passes (Ashwini=0, Rohini=3, Pushya=7, Chitra=13, Shravana=21)
  const auspiciousMoonNaks = new Set([0, 3, 7, 13, 21]);
  const seenMoonNaks = new Set<number>();
  const spanNak = 360 / 27;
  for (let d = 1; d <= 28; d += 0.5) {
    const ms = transitAnchorMs + d * 86400000;
    const mLon = mod360Obs(getSinglePlanetSiderealLonAtTimestamp('moon', ms));
    const idx = Math.floor(mLon / spanNak) % 27;
    if (auspiciousMoonNaks.has(idx) && !seenMoonNaks.has(idx) && events.filter((e) => e.kind === 'moon-nakshatra').length < 3) {
      seenMoonNaks.add(idx);
      events.push({
        id: `evt-moon-nak-${idx}-${d}`,
        kind: 'moon-nakshatra',
        dayOffset: Math.round(d * 2) / 2,
        planetKey: 'moon',
        targetLonDeg: mLon,
        titleHi: `☽ ${NAKSHATRA_NAMES_HI[idx]} प्रवेश (+${Math.round(d)}d)`,
        titleEn: `☽ enters ${NAKSHATRA_NAMES_EN[idx]} (+${Math.round(d)}d)`,
        summaryHi: `चन्द्रमा शुभ ${NAKSHATRA_NAMES_HI[idx]} नक्षत्र (स्वामी ${NAKSHATRA_RULER_HI[NAKSHATRA_DEEP_META[idx].rulerKey]}) में रहेंगे।`,
        summaryEn: `Moon illuminates auspicious ${NAKSHATRA_NAMES_EN[idx]} (${NAKSHATRA_DEEP_META[idx].qualityEn}).`,
      });
    }
  }

  // 3. Closest Moon Nodal Pass (Eclipse / Nodal Crossing Window)
  let minNodeDist = 999;
  let minNodeDay = 1;
  let minNodeLon = 0;
  for (let d = 1; d <= 28; d += 0.5) {
    const ms = transitAnchorMs + d * 86400000;
    const mLon = mod360Obs(getSinglePlanetSiderealLonAtTimestamp('moon', ms));
    const rLon = mod360Obs(getSinglePlanetSiderealLonAtTimestamp('rahu', ms) || rahuRef);
    const kLon = mod360Obs(rLon + 180);
    const dist = Math.min(shortestAngleDiff(mLon, rLon), shortestAngleDiff(mLon, kLon));
    if (dist < minNodeDist) {
      minNodeDist = dist;
      minNodeDay = d;
      minNodeLon = mLon;
    }
  }
  if (minNodeDist <= 6) {
    events.push({
      id: `evt-nodal-${minNodeDay}`,
      kind: 'eclipse-pass',
      dayOffset: Math.round(minNodeDay * 2) / 2,
      planetKey: 'moon',
      partnerKey: 'rahu',
      targetLonDeg: minNodeLon,
      separationDeg: Number(minNodeDist.toFixed(1)),
      titleHi: `☽–☊ राहु-केतु पात क्रॉस (+${Math.round(minNodeDay)}d)`,
      titleEn: `Moon Nodal Axis Pass (+${Math.round(minNodeDay)}d)`,
      summaryHi: `चन्द्रमा क्रांतिवृत्त को ०° शरांश पर काटेंगे—तीव्र मानसिक व ग्रहण-समीप क्षेत्र।`,
      summaryEn: `Moon crosses the 0° ecliptic nodal line within ${minNodeDist.toFixed(1)}° orb.`,
    });
  }

  events.sort((a, b) => a.dayOffset - b.dayOffset);
  return events.slice(0, 8);
}

// ============================================================================
// TWO-TARGET VEDIC PAIR SYNTHESIS (PANCHADHA MAITRI + TARA BALA + HOUSE LINK)
// ============================================================================

const NAISARGIKA_FRIENDS: Record<PlanetKey, PlanetKey[]> = {
  sun: ['moon', 'mars', 'jupiter'],
  moon: ['sun', 'mercury'],
  mars: ['sun', 'moon', 'jupiter'],
  mercury: ['sun', 'venus'],
  jupiter: ['sun', 'moon', 'mars'],
  venus: ['mercury', 'saturn'],
  saturn: ['mercury', 'venus'],
  rahu: ['venus', 'saturn', 'mercury'],
  ketu: ['mars', 'jupiter', 'venus'],
};

const NAISARGIKA_ENEMIES: Record<PlanetKey, PlanetKey[]> = {
  sun: ['venus', 'saturn'],
  moon: [],
  mars: ['mercury'],
  mercury: ['moon'],
  jupiter: ['mercury', 'venus'],
  venus: ['sun', 'moon'],
  saturn: ['sun', 'moon', 'mars'],
  rahu: ['sun', 'moon', 'mars'],
  ketu: ['sun', 'moon'],
};

function getNaturalMaitriScore(a: PlanetKey, b: PlanetKey): number {
  if (a === b) return 1;
  if (NAISARGIKA_FRIENDS[a].includes(b)) return 1;
  if (NAISARGIKA_ENEMIES[a].includes(b)) return -1;
  return 0;
}

function getPanchadhaMaitri(
  aKey: PlanetKey,
  bKey: PlanetKey,
  aHouse: number,
  bHouse: number
): { labelEn: string; labelHi: string; tone: 'shubh' | 'madhyam' | 'sanyam' } {
  const natScore = getNaturalMaitriScore(aKey, bKey);
  const rel = ((bHouse - aHouse + 12) % 12) + 1;
  // Tatkalika Maitri: planets in 2, 3, 4, 10, 11, 12 from each other are temporary friends
  const tempFriend = rel === 2 || rel === 3 || rel === 4 || rel === 10 || rel === 11 || rel === 12;
  const total = natScore + (tempFriend ? 1 : -1);

  if (total >= 2) {
    return { labelEn: 'Adhi Mitra (Deep Harmony)', labelHi: 'अधिमित्र (अत्यंत मैत्री)', tone: 'shubh' };
  }
  if (total === 1) {
    return { labelEn: 'Mitra (Supportive)', labelHi: 'मित्र (सहयोगी)', tone: 'shubh' };
  }
  if (total === 0) {
    return { labelEn: 'Sama (Balanced Neutral)', labelHi: 'सम (संतुलित तटस्थ)', tone: 'madhyam' };
  }
  if (total === -1) {
    return { labelEn: 'Shatru (Friction)', labelHi: 'शत्रु (सावधानी योग्य)', tone: 'sanyam' };
  }
  return { labelEn: 'Adhi Shatru (Karmic Contrast)', labelHi: 'अधिशत्रु (संघर्षपूर्ण)', tone: 'sanyam' };
}

const NAVATARA_INFO: {
  nameEn: string;
  nameHi: string;
  tone: 'shubh' | 'madhyam' | 'sanyam';
  descEn: string;
  descHi: string;
}[] = [
  { nameEn: '1. Janma Tara (Core Self)', nameHi: '१. जन्म तारा (आत्म-केंद्र)', tone: 'madhyam', descEn: 'Mirrors core temperament and vitality.', descHi: 'मूल स्वभाव, मन और आत्म-बल का दर्पण।' },
  { nameEn: '2. Sampat Tara (Prosperity)', nameHi: '२. सम्पत् तारा (समृद्धि)', tone: 'shubh', descEn: 'Bestows resourcefulness, ease, and flourishing gains.', descHi: 'धन, सौभाग्य और कार्य-सफलता देने वाला संयोग।' },
  { nameEn: '3. Vipat Tara (Alert Caution)', nameHi: '३. विपत् तारा (सचेत संयम)', tone: 'sanyam', descEn: 'Advises slowing down and checking blind spots.', descHi: 'जल्दबाज़ी से बचकर सजग रहने का संकेत।' },
  { nameEn: '4. Kshema Tara (Grace & Sanctuary)', nameHi: '४. क्षेम तारा (कल्याण व शांति)', tone: 'shubh', descEn: 'Nurtures emotional safety, healing, and peace.', descHi: 'मानसिक शांति, सुरक्षा और आरोग्य प्रदायक।' },
  { nameEn: '5. Pratyak Tara (Test & Adaptation)', nameHi: '५. प्रत्यरि तारा (परीक्षा)', tone: 'sanyam', descEn: 'Reveals obstacles meant to refine patience.', descHi: 'धैर्य व रणनीति से बाधा पार करने का अवसर।' },
  { nameEn: '6. Sadhana Tara (Achievement)', nameHi: '६. साधना तारा (सिद्धि)', tone: 'shubh', descEn: 'Rewards disciplined practice with concrete breakthroughs.', descHi: 'निरंतर प्रयास से सिद्धि व उन्नति प्राप्त होती है।' },
  { nameEn: '7. Naidhana Tara (Deep Reset)', nameHi: '७. नैधन तारा (गहन शोधन)', tone: 'sanyam', descEn: 'Calls for letting go of old patterns gently.', descHi: 'पुरानी आदतों के रूपांतरण व आत्म-शोधन का संकेत।' },
  { nameEn: '8. Mitra Tara (Warm Allies)', nameHi: '८. मित्र तारा (मित्र-सहयोग)', tone: 'shubh', descEn: 'Attracts loyal mentors, camaraderie, and smooth flow.', descHi: 'विश्वस्त मित्रों व मार्गदर्शकों से शुभ सहयोग।' },
  { nameEn: '9. Parama Mitra (Highest Blessing)', nameHi: '९. परम मित्र तारा (सर्वोत्तम)', tone: 'shubh', descEn: 'Peak auspicious alignment with effortless grace.', descHi: 'अत्यंत मंगलकारी व सहज अनुग्रह का संयोग।' },
];

export function analyzeObservatoryPair(options: {
  targetA: ObservatoryCompareTarget;
  targetB: ObservatoryCompareTarget;
  primaryNodes: ObservatoryPlanetNode[];
  overlayNodes: ObservatoryPlanetNode[];
  natalKundali: KundaliData;
  transitKundali?: KundaliData | null;
  nakshatraProfiles?: ObservatoryNakshatraProfile[];
  dashaHighlight?: ObservatoryDashaHighlight | null;
  savHouses?: ObservatorySavHouseItem[];
}): ObservatoryPairSynthesis {
  const {
    targetA,
    targetB,
    primaryNodes,
    overlayNodes,
    natalKundali,
    nakshatraProfiles,
    dashaHighlight,
    savHouses = [],
  } = options;

  const findNode = (key: PlanetKey, layer?: 'natal' | 'transit' | 'synastry') =>
    (layer
      ? [...primaryNodes, ...overlayNodes].find((n) => n.key === key && n.layer === layer)
      : undefined) ??
    primaryNodes.find((n) => n.key === key) ??
    overlayNodes.find((n) => n.key === key);

  const natalMoon = natalKundali.planets.find((p) => p.key === 'moon');
  const janmaNak = natalMoon?.nakshatraIndex ?? 0;

  // Case 1: Planet × Planet
  if (targetA.kind === 'planet' && targetB.kind === 'planet') {
    const nA = findNode(targetA.planetKey, targetA.layer);
    const nB = findNode(targetB.planetKey, targetB.layer);
    const kA = targetA.planetKey;
    const kB = targetB.planetKey;
    const hA = nA?.house ?? 1;
    const hB = nB?.house ?? 1;
    const nameAEn = nA?.nameEn.split(' ')[0] ?? PLANET_VISUAL_META[kA].nameEn.split(' ')[0];
    const nameBEn = nB?.nameEn.split(' ')[0] ?? PLANET_VISUAL_META[kB].nameEn.split(' ')[0];
    const nameAHi = nA?.nameHi ?? NAKSHATRA_RULER_HI[kA];
    const nameBHi = nB?.nameHi ?? NAKSHATRA_RULER_HI[kB];

    const maitri = getPanchadhaMaitri(kA, kB, hA, hB);
    const orb = nA && nB ? shortestAngleDiff(nA.siderealLon, nB.siderealLon) : 90;
    const relSign = nA && nB ? ((nB.rashiIndex - nA.rashiIndex + 12) % 12) + 1 : 7;
    const aViewsB = getParashariDrishtiHouses(kA).includes(relSign);
    const bViewsA = getParashariDrishtiHouses(kB).includes(((14 - relSign) % 12) + 1);
    const hasLink = orb <= 10 || aViewsB || bViewsA || Math.abs(orb - 120) <= 8;

    const ruledA = getRuledHousesForLagna(kA, natalKundali.lagnaRashiIndex);
    const ruledB = getRuledHousesForLagna(kB, natalKundali.lagnaRashiIndex);
    const kendraSet = new Set([1, 4, 7, 10]);
    const trikonaSet = new Set([1, 5, 9]);
    const formsRajaLink =
      (ruledA.some((h) => kendraSet.has(h)) && ruledB.some((h) => trikonaSet.has(h))) ||
      (ruledA.some((h) => trikonaSet.has(h)) && ruledB.some((h) => kendraSet.has(h)));

    const savB = savHouses.find((s) => s.houseNumber === hB)?.savBindus;
    const isDashaPair =
      dashaHighlight?.mahadashaKey === kA ||
      dashaHighlight?.mahadashaKey === kB ||
      dashaHighlight?.antardashaKey === kA ||
      dashaHighlight?.antardashaKey === kB;

    const tone: 'shubh' | 'madhyam' | 'sanyam' =
      formsRajaLink && hasLink ? 'shubh' : maitri.tone;

    const domAEn = HOUSE_DOMAIN_SHORT_EN[(hA - 1 + 12) % 12];
    const domBEn = HOUSE_DOMAIN_SHORT_EN[(hB - 1 + 12) % 12];
    const domAHi = HOUSE_DOMAIN_SHORT_HI[(hA - 1 + 12) % 12];
    const domBHi = HOUSE_DOMAIN_SHORT_HI[(hB - 1 + 12) % 12];

    const linkTextEn =
      orb <= 10
        ? `Tight ${orb.toFixed(1)}° Conjunction`
        : aViewsB || bViewsA
          ? `Parashari Drishti link (${orb.toFixed(1)}° apart)`
          : `${relSign}/${((14 - relSign) % 12) + 1} Axis (${orb.toFixed(0)}° apart)`;
    const linkTextHi =
      orb <= 10
        ? `सघन ${orb.toFixed(1)}° युति`
        : aViewsB || bViewsA
          ? `परस्पर पराशरी दृष्टि (${orb.toFixed(1)}°)`
          : `${relSign}/${((14 - relSign) % 12) + 1} भाव अंतर (${orb.toFixed(0)}°)`;

    return {
      id: `pair-p-${kA}-${kB}`,
      pairKind: 'planet-planet',
      labelAEn: `${nA?.symbol ?? ''} ${nameAEn}`,
      labelAHi: `${nA?.symbol ?? ''} ${nameAHi}`,
      labelBEn: `${nB?.symbol ?? ''} ${nameBEn}`,
      labelBHi: `${nB?.symbol ?? ''} ${nameBHi}`,
      headlineEn: `${nameAEn} × ${nameBEn} · ${linkTextEn}`,
      headlineHi: `${nameAHi} × ${nameBHi} · ${linkTextHi}`,
      maitriOrTaraBadgeEn: maitri.labelEn,
      maitriOrTaraBadgeHi: maitri.labelHi,
      relationshipDetailEn: `${formsRajaLink ? 'Kendra–Trikona Raja Yoga lords! ' : ''}H${hA} (${domAEn}) ↔ H${hB} (${domBEn})${savB ? ` · SAV H${hB}: ${savB} pts` : ''}${isDashaPair ? ' · Active Dasha Link' : ''}`,
      relationshipDetailHi: `${formsRajaLink ? 'केंद्र-त्रिकोण राजयोग कारक! ' : ''}भाव ${hA} (${domAHi}) ↔ भाव ${hB} (${domBHi})${savB ? ` · SAV ${savB} बिंदु` : ''}${isDashaPair ? ' · सक्रिय दशा' : ''}`,
      personalSummaryEn: `Combines ${PLANET_PSYCH_EN[kA]} with ${PLANET_PSYCH_EN[kB]} across your ${domAEn.toLowerCase()} and ${domBEn.toLowerCase()} spheres.${nA?.navamshaRashiNameEn && nB?.navamshaRashiNameEn ? ` In D-9 Navamsha: ${nameAEn} (${nA.navamshaRashiNameEn}) meets ${nameBEn} (${nB.navamshaRashiNameEn}).` : ''}`,
      personalSummaryHi: `आपकी कुंडली के भाव ${hA} (${domAHi}) व भाव ${hB} (${domBHi}) के बीच ${PLANET_PSYCH_HI[kA]} और ${PLANET_PSYCH_HI[kB]} का समन्वय बनता है।${nA?.navamshaRashiNameHi && nB?.navamshaRashiNameHi ? ` नवमांश (D-9) में ${nA.navamshaRashiNameHi} व ${nB.navamshaRashiNameHi} का संबंध है।` : ''}`,
      affectedHouses: Array.from(new Set([hA, hB])),
      tone,
    };
  }

  // Case 2: Nakshatra × Nakshatra
  if (targetA.kind === 'nakshatra' && targetB.kind === 'nakshatra') {
    const idxA = ((targetA.nakIndex % 27) + 27) % 27;
    const idxB = ((targetB.nakIndex % 27) + 27) % 27;
    const metaA = NAKSHATRA_DEEP_META[idxA];
    const metaB = NAKSHATRA_DEEP_META[idxB];
    const nameAHi = NAKSHATRA_NAMES_HI[idxA];
    const nameBHi = NAKSHATRA_NAMES_HI[idxB];
    const nameAEn = NAKSHATRA_NAMES_EN[idxA];
    const nameBEn = NAKSHATRA_NAMES_EN[idxB];

    const taraIdx = ((idxB - idxA + 27) % 27) % 9;
    const tara = NAVATARA_INFO[taraIdx];
    const sameNadi = metaA.nadiEn === metaB.nadiEn;
    const rulerMaitri = getPanchadhaMaitri(metaA.rulerKey, metaB.rulerKey, 1, 5);
    const profA = nakshatraProfiles?.[idxA];
    const profB = nakshatraProfiles?.[idxB];
    const resHouses = Array.from(
      new Set([
        ...(profA?.natalResidents.map((r) => r.house) ?? []),
        ...(profB?.natalResidents.map((r) => r.house) ?? []),
      ])
    ).slice(0, 2);

    return {
      id: `pair-n-${idxA}-${idxB}`,
      pairKind: 'nakshatra-nakshatra',
      labelAEn: nameAEn,
      labelAHi: nameAHi,
      labelBEn: nameBEn,
      labelBHi: nameBHi,
      headlineEn: `${nameAEn} × ${nameBEn} · ${tara.nameEn}`,
      headlineHi: `${nameAHi} × ${nameBHi} · ${tara.nameHi}`,
      maitriOrTaraBadgeEn: sameNadi ? `${metaA.nadiEn} Nadi Match · ${rulerMaitri.labelEn.split(' ')[0]}` : `${metaA.nadiEn} ↔ ${metaB.nadiEn} Nadi`,
      maitriOrTaraBadgeHi: sameNadi ? `एक नाड़ी (${metaA.nadiHi}) · ${rulerMaitri.labelHi.split(' ')[0]}` : `${metaA.nadiHi} ↔ ${metaB.nadiHi} नाड़ी`,
      relationshipDetailEn: `Lords: ${metaA.rulerEn} & ${metaB.rulerEn} · Gana: ${metaA.ganaEn} × ${metaB.ganaEn}`,
      relationshipDetailHi: `स्वामी: ${metaA.rulerHi} व ${metaB.rulerHi} · गण: ${metaA.ganaHi} × ${metaB.ganaHi}`,
      personalSummaryEn: `Weaves ${metaA.qualityEn.toLowerCase()} ${nameAEn} with ${metaB.qualityEn.toLowerCase()} ${nameBEn}. ${tara.descEn}`,
      personalSummaryHi: `${nameAHi} (${metaA.qualityHi}) और ${nameBHi} (${metaB.qualityHi}) के बीच ${tara.nameHi}: ${tara.descHi}`,
      affectedHouses: resHouses.length > 0 ? resHouses : [Math.floor((idxB * 12) / 27) + 1],
      tone: sameNadi && idxA !== idxB ? 'madhyam' : tara.tone,
    };
  }

  // Case 3: Planet × Nakshatra (either order)
  const pTarget = targetA.kind === 'planet' ? targetA : (targetB as Extract<ObservatoryCompareTarget, { kind: 'planet' }>);
  const nTarget = targetA.kind === 'nakshatra' ? targetA : (targetB as Extract<ObservatoryCompareTarget, { kind: 'nakshatra' }>);
  const pNode = findNode(pTarget.planetKey, pTarget.layer);
  const k = pTarget.planetKey;
  const nakIdx = ((nTarget.nakIndex % 27) + 27) % 27;
  const nMeta = NAKSHATRA_DEEP_META[nakIdx];
  const nakEn = NAKSHATRA_NAMES_EN[nakIdx];
  const nakHi = NAKSHATRA_NAMES_HI[nakIdx];
  const pEn = pNode?.nameEn.split(' ')[0] ?? PLANET_VISUAL_META[k].nameEn.split(' ')[0];
  const pHi = pNode?.nameHi ?? NAKSHATRA_RULER_HI[k];

  const taraFromJanmaIdx = ((nakIdx - janmaNak + 27) % 27) % 9;
  const tara = NAVATARA_INFO[taraFromJanmaIdx];
  const rulerMaitri = getPanchadhaMaitri(k, nMeta.rulerKey, pNode?.house ?? 1, ((Math.floor((nakIdx * 360) / 27 / 30) - natalKundali.lagnaRashiIndex + 12) % 12) + 1);

  const midLon = (nakIdx + 0.5) * (360 / 27);
  const nakHouse = ((Math.floor(midLon / 30) - natalKundali.lagnaRashiIndex + 12) % 12) + 1;
  const isOccupied = natalKundali.planets.some((pl) => pl.key === k && pl.nakshatraIndex === nakIdx);
  const savNak = savHouses.find((s) => s.houseNumber === nakHouse)?.savBindus;

  const combinedTone: 'shubh' | 'madhyam' | 'sanyam' =
    isOccupied && rulerMaitri.tone !== 'sanyam'
      ? 'shubh'
      : tara.tone === 'sanyam' && rulerMaitri.tone === 'sanyam'
        ? 'sanyam'
        : rulerMaitri.tone;

  return {
    id: `pair-pn-${k}-${nakIdx}`,
    pairKind: 'planet-nakshatra',
    labelAEn: `${pNode?.symbol ?? ''} ${pEn}`,
    labelAHi: `${pNode?.symbol ?? ''} ${pHi}`,
    labelBEn: `✦ ${nakEn}`,
    labelBHi: `✦ ${nakHi}`,
    headlineEn: `${pEn} in ${nakEn} · ${tara.nameEn}`,
    headlineHi: `${pHi} × ${nakHi} · ${tara.nameHi}`,
    maitriOrTaraBadgeEn: `${pEn} ↔ ${nMeta.rulerEn}: ${rulerMaitri.labelEn.split(' ')[0]}`,
    maitriOrTaraBadgeHi: `${pHi} ↔ ${nMeta.rulerHi}: ${rulerMaitri.labelHi.split(' ')[0]}`,
    relationshipDetailEn: `${isOccupied ? `Natal ${pEn} resides inside ${nakEn}! ` : `Aligns House ${pNode?.house ?? 1} with House ${nakHouse} (${HOUSE_DOMAIN_SHORT_EN[(nakHouse - 1 + 12) % 12]})`}${savNak ? ` · H${nakHouse} SAV: ${savNak} pts` : ''}`,
    relationshipDetailHi: `${isOccupied ? `जन्म ${pHi} इसी नक्षत्र में स्थित हैं! ` : `भाव ${pNode?.house ?? 1} का भाव ${nakHouse} (${HOUSE_DOMAIN_SHORT_HI[(nakHouse - 1 + 12) % 12]}) से संबंध`}${savNak ? ` · SAV ${savNak} बिंदु` : ''}`,
    personalSummaryEn: `Filters ${PLANET_PSYCH_EN[k]} through ${nakEn}'s "${nMeta.qualityEn}" (Devata: ${nMeta.devataEn}). From your Janma Nakshatra: ${tara.descEn}`,
    personalSummaryHi: `${pHi} की ऊर्जा (${PLANET_PSYCH_HI[k]}) पर ${nakHi} नक्षत्र (${nMeta.effectHi}) का प्रभाव पड़ता है। ${tara.descHi}`,
    affectedHouses: Array.from(new Set([pNode?.house ?? 1, nakHouse])),
    tone: combinedTone,
  };
}

