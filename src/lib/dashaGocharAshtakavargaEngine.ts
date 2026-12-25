/**
 * ============================================================================
 * DEEP TRI-SYNTHESIS FORECAST ENGINE:
 * VIMSHOTTARI DASHA × GOCHAR TRANSITS × ASHTAKAVARGA BINDUS
 * ============================================================================
 * 100% Offline, Deterministic, Classical Parashari & Phaladeepika Math.
 *
 * Correlates three foundational Vedic timing pillars into one unified life
 * forecast report with explicit mathematical equations and analytical reasoning:
 *   1. Vimshottari Dasha Triad (Mahadasha + Antardasha + Pratyantardasha,
 *      Lagna functional nature, Shadbala strength, MD-AD mutual geometry)
 *   2. Gochar Transits (Moon/Lagna houses, Phaladeepika Vedha & Vipreet Vedha,
 *      BPHS Kakshya Bindu check, Guru-Shani Double Transit, Dasha-lord live transit)
 *   3. Ashtakavarga Bindu Matrix (Transit BAV 0..8 per planet, House SAV /337,
 *      Kendra/Trikona SAV balance, H11 Income vs H12 Expense Bindu Gate)
 */

import type { AshtakavargaPlanetKey, AshtakavargaReport } from './ashtakavarga';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  evaluateGocharVedhaAndAshtakavarga,
  type GocharAdvancedPlanetResult,
  type SevenGrahaKey,
} from './advancedParashariEngine';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';
import { buildNormalizedPlanetMap } from './planetNormalizer';

const SEVEN_GRAHAS: SevenGrahaKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const PLANET_HI: Record<PlanetKey, string> = {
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

const PLANET_EN: Record<PlanetKey, string> = {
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

const PLANET_SYMBOL: Record<PlanetKey, string> = {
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

const RASHI_EN = [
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

const HOUSE_NAME_HI: Record<number, string> = {
  1: 'लग्न (स्वयं व स्वास्थ्य)',
  2: 'द्वितीय (धन व कुटुंब)',
  3: 'तृतीय (पराक्रम व संवाद)',
  4: 'चतुर्थ (गृह, माता व संपत्ति)',
  5: 'पंचम (बुद्धि, संतान व सृजन)',
  6: 'षष्ठ (सेवा, ऋण व प्रतियोगिता)',
  7: 'सप्तम (विवाह व साझेदारी)',
  8: 'अष्टम (परिवर्तन व शोध)',
  9: 'नवम (भाग्य, धर्म व लंबी यात्रा)',
  10: 'दशम (कर्म, पद व प्रतिष्ठा)',
  11: 'एकादश (आय, लाभ व इच्छापूर्ति)',
  12: 'द्वादश (व्यय, विदेश व मोक्ष)',
};

const HOUSE_NAME_EN: Record<number, string> = {
  1: 'H1 (Self & Vitality)',
  2: 'H2 (Wealth & Family)',
  3: 'H3 (Courage & Effort)',
  4: 'H4 (Home & Property)',
  5: 'H5 (Intellect & Creativity)',
  6: 'H6 (Work, Debt & Health)',
  7: 'H7 (Marriage & Partnerships)',
  8: 'H8 (Transformation & Research)',
  9: 'H9 (Fortune & Higher Growth)',
  10: 'H10 (Career & Authority)',
  11: 'H11 (Income & Gains)',
  12: 'H12 (Expenses, Foreign & Rest)',
};

function clamp(v: number, min = 20, max = 96): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function isSevenGraha(key: PlanetKey): key is SevenGrahaKey {
  return key !== 'rahu' && key !== 'ketu';
}

function getPlanet(kundali: KundaliData, key: PlanetKey): KundaliPlanetPosition | undefined {
  return kundali.planets.find((p) => p.key === key);
}

function getSavForHouse(av: AshtakavargaReport, houseNumber: number): number {
  const idx = ((houseNumber - 1) % 12 + 12) % 12;
  return av.houses[idx]?.savBindus ?? 28;
}

function getBavForPlanetInHouse(
  av: AshtakavargaReport,
  planetKey: PlanetKey,
  houseNumber: number
): number | null {
  if (!isSevenGraha(planetKey)) return null;
  const row = av.planetRows.find((r) => r.key === (planetKey as AshtakavargaPlanetKey));
  if (!row) return null;
  const idx = ((houseNumber - 1) % 12 + 12) % 12;
  return row.bindusByHouse[idx] ?? 4;
}

/** Houses aspected by a planet from its occupied house (Parashari special aspects included) */
function getAspectedHouses(planetKey: PlanetKey, fromHouse: number): number[] {
  const offsets = [7];
  if (planetKey === 'mars') offsets.push(4, 8);
  if (planetKey === 'jupiter') offsets.push(5, 9);
  if (planetKey === 'saturn') offsets.push(3, 10);
  if (planetKey === 'rahu' || planetKey === 'ketu') offsets.push(5, 9);
  return offsets.map((off) => ((fromHouse - 1 + off - 1) % 12) + 1);
}

// ============================================================================
// PUBLIC DATA INTERFACES
// ============================================================================

export type TriForecastVerdictTier =
  | 'amplified_growth'
  | 'steady_build'
  | 'mixed_friction'
  | 'protect_consolidate';

export interface TriPillarSummary {
  id: 'dasha' | 'gochar' | 'ashtakavarga';
  titleHi: string;
  titleEn: string;
  score: number;
  weightPct: number;
  headlineHi: string;
  headlineEn: string;
  formulaStr: string;
  keyMetricHi: string;
  keyMetricEn: string;
  reasoningHi: string;
  reasoningEn: string;
}

export interface TriCorrelationSignal {
  id: string;
  categoryHi: string;
  categoryEn: string;
  tone: 'good' | 'mixed' | 'caution';
  titleHi: string;
  titleEn: string;
  metricSummaryHi: string;
  metricSummaryEn: string;
  reasoningHi: string;
  reasoningEn: string;
}

export type ForecastDomainId =
  | 'career'
  | 'wealth'
  | 'relationships'
  | 'health'
  | 'property'
  | 'growth';

export interface UnifiedDomainForecast {
  id: ForecastDomainId;
  icon: string;
  titleHi: string;
  titleEn: string;
  houses: number[];
  karakas: PlanetKey[];
  dashaScore: number;
  gocharScore: number;
  ashtakavargaScore: number;
  avgHouseSav: number;
  avgKarakaTransitBav: number;
  unifiedScore: number;
  verdictTier: TriForecastVerdictTier;
  verdictLabelHi: string;
  verdictLabelEn: string;
  formulaStr: string;
  step1DashaHi: string;
  step1DashaEn: string;
  step2GocharHi: string;
  step2GocharEn: string;
  step3AshtakavargaHi: string;
  step3AshtakavargaEn: string;
  synthesizedConclusionHi: string;
  synthesizedConclusionEn: string;
  generalLifeImpactHi: string;
  generalLifeImpactEn: string;
  actionPlanHi: string;
  actionPlanEn: string;
  guardrailHi: string;
  guardrailEn: string;
}

export interface PlanetTriCorrelationRow {
  planetKey: SevenGrahaKey;
  symbol: string;
  nameHi: string;
  nameEn: string;
  dashaRoleTagsHi: string[];
  dashaRoleTagsEn: string[];
  functionalRoleHi: string;
  functionalRoleEn: string;
  natalHouse: number;
  shadbalaRatio: number;
  transitRashiHi: string;
  transitRashiEn: string;
  houseFromMoon: number;
  houseFromLagna: number;
  vedhaStatus: GocharAdvancedPlanetResult['vedhaStatus'];
  vedhaNoteHi: string;
  vedhaNoteEn: string;
  bavBindus: number; // 0..8 in current transit sign
  savBindus: number; // SAV in current transit sign
  hasKakshyaBindu: boolean;
  kakshyaLabelHi: string;
  kakshyaLabelEn: string;
  correlatedScore: number;
  formulaStr: string;
  generalLifeImpactHi: string;
  generalLifeImpactEn: string;
  reasoningHi: string;
  reasoningEn: string;
}

export interface UnifiedLifeForecastReport {
  overallScore: number;
  verdictTier: TriForecastVerdictTier;
  verdictLabelHi: string;
  verdictLabelEn: string;
  overallFormulaStr: string;
  executiveSummaryHi: string;
  executiveSummaryEn: string;
  generalLifeImpactHi: string;
  generalLifeImpactEn: string;
  activeDashaTriadHi: string;
  activeDashaTriadEn: string;
  mdAdGeometryHi: string;
  mdAdGeometryEn: string;
  doubleTransitHouses: number[];
  doubleTransitSummaryHi: string;
  doubleTransitSummaryEn: string;
  incomeSavH11: number;
  expenseSavH12: number;
  pillars: [TriPillarSummary, TriPillarSummary, TriPillarSummary];
  correlationSignals: TriCorrelationSignal[];
  domainForecasts: UnifiedDomainForecast[];
  planetRows: PlanetTriCorrelationRow[];
}

// ============================================================================
// DOMAIN SPECIFICATIONS
// ============================================================================

interface ForecastDomainSpec {
  id: ForecastDomainId;
  icon: string;
  titleHi: string;
  titleEn: string;
  houses: number[];
  karakas: PlanetKey[];
}

const DOMAIN_SPECS: ForecastDomainSpec[] = [
  {
    id: 'career',
    icon: 'work',
    titleHi: 'आजीविका, पदोन्नति व कर्म-प्रतिष्ठा',
    titleEn: 'Career, Authority & Execution',
    houses: [10, 6, 11],
    karakas: ['saturn', 'sun', 'mercury'],
  },
  {
    id: 'wealth',
    icon: 'account_balance',
    titleHi: 'धन-संचय, आय-प्रवाह व वित्तीय स्थिरता',
    titleEn: 'Wealth, Cashflow & Savings',
    houses: [2, 11, 12],
    karakas: ['jupiter', 'venus', 'mercury'],
  },
  {
    id: 'relationships',
    icon: 'favorite',
    titleHi: 'दांपत्य, परिवार व प्रमुख साझेदारियाँ',
    titleEn: 'Marriage, Family & Partnerships',
    houses: [7, 2, 5],
    karakas: ['venus', 'jupiter', 'moon'],
  },
  {
    id: 'health',
    icon: 'vital_signs',
    titleHi: 'आरोग्य, प्राण-शक्ति व मानसिक संतुलन',
    titleEn: 'Health, Vitality & Mental Calm',
    houses: [1, 6, 8, 4],
    karakas: ['sun', 'moon', 'mars'],
  },
  {
    id: 'property',
    icon: 'home',
    titleHi: 'भूमि, भवन, वाहन व गृह-सुख',
    titleEn: 'Property, Home & Fixed Assets',
    houses: [4, 11, 2],
    karakas: ['mars', 'venus', 'moon'],
  },
  {
    id: 'growth',
    icon: 'auto_awesome',
    titleHi: 'भाग्य, उच्च शिक्षा, यात्रा व आध्यात्मिक उत्कर्ष',
    titleEn: 'Fortune, Learning & Long Journeys',
    houses: [9, 5, 12],
    karakas: ['jupiter', 'mercury', 'sun'],
  },
];

function scoreToTier(score: number): TriForecastVerdictTier {
  if (score >= 74) return 'amplified_growth';
  if (score >= 60) return 'steady_build';
  if (score >= 47) return 'mixed_friction';
  return 'protect_consolidate';
}

function tierLabel(tier: TriForecastVerdictTier): { hi: string; en: string } {
  switch (tier) {
    case 'amplified_growth':
      return {
        hi: 'प्रबल अभिसरण · तीव्र उन्नति चरण',
        en: 'Amplified Convergence · High Growth',
      };
    case 'steady_build':
      return {
        hi: 'संतुलित सहयोग · स्थिर निर्माण चरण',
        en: 'Supportive Alignment · Steady Build',
      };
    case 'mixed_friction':
      return {
        hi: 'मिश्रित संयोग · सचेत गति आवश्यक',
        en: 'Mixed Friction · Measured Pace',
      };
    default:
      return {
        hi: 'संरक्षण व पुनर्गठन चरण · जोखिम टालें',
        en: 'Consolidate & Protect · Avoid Risk',
      };
  }
}

function gocharQualityToBase(q: GocharAdvancedPlanetResult['netTransitQuality']): number {
  switch (q) {
    case 'excellent':
      return 88;
    case 'favorable':
      return 76;
    case 'mixed':
      return 60;
    case 'obstructed':
      return 48;
    case 'challenging':
      return 38;
  }
}

// ============================================================================
// MAIN BUILDER
// ============================================================================

export function buildUnifiedLifeForecastReport(params: {
  kundali: KundaliData;
  transitKundali: KundaliData;
  dasha: VimshottariResult;
  ashtakavargaReport: AshtakavargaReport;
  selectedDate: Date;
}): UnifiedLifeForecastReport {
  const { kundali, transitKundali, dasha, ashtakavargaReport } = params;

  const lagnaNature = analyzeLagnaFunctionalNature(kundali);
  const shadbala = calculateFullShadbala(kundali);
  const normMap = buildNormalizedPlanetMap(kundali, {
    shadbala,
    ashtakavarga: ashtakavargaReport,
  });
  const gocharMap = evaluateGocharVedhaAndAshtakavarga(
    kundali,
    transitKundali,
    ashtakavargaReport
  );

  const mdKey = dasha.activeMahadasha.planet.key as PlanetKey;
  const adKey = dasha.activeAntardasha.planet.key as PlanetKey;
  const pdKey = dasha.activePratyantardasha.planet.key as PlanetKey;

  const mdNatal = getPlanet(kundali, mdKey);
  const adNatal = getPlanet(kundali, adKey);
  const pdNatal = getPlanet(kundali, pdKey);

  // Evaluate single Dasha Lord inherent promise (0..100) using shared normalized context
  const scoreDashaLord = (key: PlanetKey): { score: number; sav: number; bav: number | null; ratio: number } => {
    const func = lagnaNature.profiles[key];
    const natal = getPlanet(kundali, key);
    const norm = normMap[key];
    const natalHouse = norm?.effectiveHouse ?? natal?.house ?? 1;
    const sav = getSavForHouse(ashtakavargaReport, natalHouse);
    const bav = norm?.bavBindusInSign ?? getBavForPlanetInHouse(ashtakavargaReport, key, natalHouse);
    const ratio = norm?.shadbalaRatio ?? 1.0;

    let s = 58;
    if (func?.isYogakaraka) s += 16;
    else if (func?.isFunctionalBenefic) s += 10;
    else if (func?.role === 'dusthana-malefic') s -= 9;
    if (func?.isBadhakesh) s -= 5;

    if (natal?.dignity === 'exalted' || natal?.dignity === 'own') s += 10;
    else if (natal?.dignity === 'debilitated' && !natal?.hasNeechaBhanga) s -= 10;
    if (norm?.isCombust) s -= norm.combustionPct >= 60 ? 10 : 5;
    if (norm?.inGrahaYuddha) s += norm.grahaYuddhaWinner ? 4 : -7;

    if ([1, 4, 5, 7, 9, 10, 11].includes(natalHouse)) s += 6;
    else if ([6, 8, 12].includes(natalHouse)) s -= 7;

    if (ratio >= 1.15) s += 6;
    else if (!norm?.meetsShadbalaThreshold) s -= 6;
    if (norm?.kakshaHasBindu === true) s += 4;

    s += Math.round((sav - 28) * 0.9);
    if (bav !== null) s += (bav - 4) * 3;

    return { score: clamp(s, 28, 95), sav, bav, ratio };
  };

  const mdEval = scoreDashaLord(mdKey);
  const adEval = scoreDashaLord(adKey);
  const pdEval = scoreDashaLord(pdKey);

  // MD-AD mutual house axis (classical Parashari 6/8 Shadashtaka, 2/12 Dwidwadasha vs 1/5/9/11 & 4/7/10)
  const mdAdDist =
    mdNatal && adNatal ? ((adNatal.house - mdNatal.house + 12) % 12) + 1 : 1;
  let mdAdDelta = 0;
  let mdAdGeometryHi = '';
  let mdAdGeometryEn = '';
  if ([1, 5, 9, 11].includes(mdAdDist)) {
    mdAdDelta = 7;
    mdAdGeometryHi = `त्रिकोण/लाभ संबंध (${mdAdDist}वां स्थान — महादशा व अन्तर्दशा स्वामी परस्पर पूर्ण सहयोगी)`;
    mdAdGeometryEn = `Trine / Gain Axis (${mdAdDist}th from MD — Mahadasha & Antardasha harmonize strongly)`;
  } else if ([4, 7, 10].includes(mdAdDist)) {
    mdAdDelta = 4;
    mdAdGeometryHi = `केंद्र संबंध (${mdAdDist}वां स्थान — सक्रिय कर्म व स्पष्ट परिणाम)`;
    mdAdGeometryEn = `Kendra Axis (${mdAdDist}th from MD — active momentum & tangible output)`;
  } else if (mdAdDist === 6 || mdAdDist === 8) {
    mdAdDelta = -8;
    mdAdGeometryHi = `षडाष्टक संबंध (${mdAdDist}वां स्थान — महादशा व अन्तर्दशा के बीच तनाव, धीरज व अनुशासन अपेक्षित)`;
    mdAdGeometryEn = `Shadashtaka 6/8 Axis (${mdAdDist}th from MD — internal friction requiring calm adjustment)`;
  } else if (mdAdDist === 2 || mdAdDist === 12) {
    mdAdDelta = -5;
    mdAdGeometryHi = `द्विर्द्वादश संबंध (${mdAdDist}वां स्थान — धन/संसाधन व प्रयासों के संतुलन की परीक्षा)`;
    mdAdGeometryEn = `Dwidwadasha 2/12 Axis (${mdAdDist}th from MD — balancing outlays against long-term returns)`;
  } else {
    mdAdDelta = 2;
    mdAdGeometryHi = `तृतीय/उपचय संबंध (${mdAdDist}वां स्थान — स्वप्रयास व कौशल से क्रमिक वृद्धि)`;
    mdAdGeometryEn = `Upachaya Axis (${mdAdDist}th from MD — steady improvement through initiative)`;
  }

  const dashaPillarScore = clamp(
    Math.round(mdEval.score * 0.5 + adEval.score * 0.35 + pdEval.score * 0.15 + mdAdDelta),
    28,
    95
  );
  const dashaFormula = `MD(${PLANET_EN[mdKey]} ${mdEval.score}×.50) + AD(${PLANET_EN[adKey]} ${adEval.score}×.35) + PD(${PLANET_EN[pdKey]} ${pdEval.score}×.15) + Axis(${mdAdDelta >= 0 ? `+${mdAdDelta}` : mdAdDelta}) = ${dashaPillarScore}%`;

  // --------------------------------------------------------------------------
  // PILLAR 2: GOCHAR TRANSITS (WITH VEDHA, KAKSHYA & DOUBLE TRANSIT)
  // --------------------------------------------------------------------------
  const transitWeights: Record<SevenGrahaKey, number> = {
    saturn: 0.24,
    jupiter: 0.24,
    mars: 0.12,
    sun: 0.12,
    venus: 0.1,
    mercury: 0.1,
    moon: 0.08,
  };

  let weightedGocharSum = 0;
  let favorableGocharCount = 0;
  let vedhaObstructedCount = 0;
  let kakshyaBinduCount = 0;

  const planetRows: PlanetTriCorrelationRow[] = SEVEN_GRAHAS.map((gKey) => {
    const g = gocharMap[gKey];
    const natal = getPlanet(kundali, gKey);
    const func = lagnaNature.profiles[gKey];
    const sb = shadbala.planets[gKey];
    const baseG = gocharQualityToBase(g.netTransitQuality);

    // Correlate Gochar quality + Transit BAV (0..8) + Transit House SAV + Kakshya + Dasha emphasis
    const bavBonus = (g.bavBindus - 4) * 4;
    const savBonus = Math.round((g.savBindus - 28) * 1.1);
    const kakshyaBonus = g.hasKakshyaBindu ? 5 : -3;
    const isDashaActive = gKey === mdKey || gKey === adKey || gKey === pdKey;
    const dashaTagsHi: string[] = [];
    const dashaTagsEn: string[] = [];
    if (gKey === mdKey) {
      dashaTagsHi.push('महादशा स्वामी');
      dashaTagsEn.push('Mahadasha');
    }
    if (gKey === adKey) {
      dashaTagsHi.push('अन्तर्दशा स्वामी');
      dashaTagsEn.push('Antardasha');
    }
    if (gKey === pdKey) {
      dashaTagsHi.push('प्रत्यन्तर्दशा');
      dashaTagsEn.push('Pratyantardasha');
    }

    const correlatedScore = clamp(
      Math.round(baseG * 0.65 + 24 + bavBonus + savBonus + kakshyaBonus),
      22,
      96
    );

    weightedGocharSum += correlatedScore * transitWeights[gKey];
    if (g.isEffectiveGocharFavorable) favorableGocharCount++;
    if (g.vedhaStatus === 'obstructed') vedhaObstructedCount++;
    if (g.hasKakshyaBindu) kakshyaBinduCount++;

    const vedhaNoteHi =
      g.vedhaStatus === 'obstructed'
        ? `वेध अवरोध (${g.vedhaByPlanetsHi.join(', ')} द्वारा भाव ${g.vedhaHouse})`
        : g.vedhaStatus === 'vipreet-relief'
          ? `विपरीत वेध राहत (${g.vedhaByPlanetsHi.join(', ')} द्वारा)`
          : 'वेध-मुक्त (स्पष्ट फल)';

    const vedhaNoteEn =
      g.vedhaStatus === 'obstructed'
        ? `Vedha blocked by ${g.vedhaByPlanetsEn.join(', ')} (H${g.vedhaHouse})`
        : g.vedhaStatus === 'vipreet-relief'
          ? `Vipreet Vedha relief via ${g.vedhaByPlanetsEn.join(', ')}`
          : 'Vedha-Free (Unobstructed)';

    const rowFormula = `Gochar(${baseG}×.65 + 24) + BAV(${g.bavBindus}-4)×4 + SAV(${g.savBindus}-28)×1.1 + Kakshya(${kakshyaBonus >= 0 ? '+5' : '-3'}) = ${correlatedScore}%`;

    const rowReasonHi = `${g.nameHi} वर्तमान में ${g.transitRashiHi} राशि (चन्द्र से ${g.houseFromMoon}वें व लग्न से ${g.houseFromLagna}वें भाव) में गोचर कर रहा है। ${vedhaNoteHi}; इस राशि में इसका भिन्नाष्टकवर्ग बल ${g.bavBindus}/8 बिंदु व सर्वाष्टकवर्ग ${g.savBindus} है और ${g.kakshyaLordHi} कक्ष्या में बिंदु ${g.hasKakshyaBindu ? 'उपस्थित' : 'अनुपस्थित'} है।${isDashaActive ? ' सक्रिय दशा स्वामी होने के कारण इसका प्रभाव दोगुना प्रत्यक्ष है।' : ''}`;

    const rowReasonEn = `${g.nameEn} transits ${RASHI_EN[g.transitRashiIndex]} (H${g.houseFromMoon} from Moon, H${g.houseFromLagna} from Lagna). ${vedhaNoteEn}; transit BAV is ${g.bavBindus}/8 with ${g.savBindus} SAV bindus, and ${g.kakshyaLordEn} Kakshya bindu is ${g.hasKakshyaBindu ? 'present' : 'absent'}.${isDashaActive ? ' Amplified impact as an active Dasha lord.' : ''}`;

    const planetDomainMap: Record<SevenGrahaKey, { hi: string; en: string }> = {
      sun: { hi: 'आत्मविश्वास, पिता/वरिष्ठ संबंध व स्वास्थ्य तेज', en: 'confidence, seniors & physical vitality' },
      moon: { hi: 'मन की शांति, नींद, माता व घरेलू सौहार्द', en: 'emotional calm, sleep & domestic peace' },
      mars: { hi: 'साहस, भूमि-संपत्ति, ऊर्जा व कार्य-गति', en: 'courage, property & execution drive' },
      mercury: { hi: 'बुद्धि, व्यापार, संवाद व वित्तीय दस्तावेज़', en: 'intellect, trade, speech & contracts' },
      jupiter: { hi: 'भाग्य, बचत, ज्ञान, संतान व शुभ अवसर', en: 'fortune, savings, wisdom & expansion' },
      venus: { hi: 'दांपत्य सुख, वाहन, कला व भौतिक सुविधा', en: 'relationships, comfort & cash liquidity' },
      saturn: { hi: 'करियर स्थिरता, दीर्घकालीन कर्मफल व अनुशासन', en: 'career durability, discipline & long-term gains' },
    };
    const pdMeta = planetDomainMap[gKey];
    const generalLifeImpactHi =
      correlatedScore >= 72
        ? `${pdMeta.hi} में सहज प्रगति, अनुकूल सहयोग व स्पष्ट सकारात्मक परिणाम मिलेंगे।`
        : correlatedScore >= 54
          ? `${pdMeta.hi} में सामान्य गति रहेगी—नियमित प्रयास व धैर्य से संतोषजनक लाभ होगा।`
          : `${pdMeta.hi} में अस्थायी विलंब या दबाव संभव—जल्दबाज़ी टालें और शांत संयम रखें।`;
    const generalLifeImpactEn =
      correlatedScore >= 72
        ? `Noticeable tailwinds in ${pdMeta.en}—smooth support and tangible breakthroughs.`
        : correlatedScore >= 54
          ? `Steady day-to-day flow in ${pdMeta.en}—consistent effort delivers reliable output.`
          : `Temporary friction or delays in ${pdMeta.en}—avoid rushing and protect balance.`;

    return {
      planetKey: gKey,
      symbol: PLANET_SYMBOL[gKey],
      nameHi: g.nameHi,
      nameEn: g.nameEn,
      dashaRoleTagsHi: dashaTagsHi,
      dashaRoleTagsEn: dashaTagsEn,
      functionalRoleHi: func?.roleLabelHi ?? 'सम',
      functionalRoleEn: func?.roleLabelEn ?? 'Neutral',
      natalHouse: natal?.house ?? 1,
      shadbalaRatio: sb ? Number(sb.strengthRatio.toFixed(2)) : 1.0,
      transitRashiHi: g.transitRashiHi,
      transitRashiEn: RASHI_EN[g.transitRashiIndex] ?? '',
      houseFromMoon: g.houseFromMoon,
      houseFromLagna: g.houseFromLagna,
      vedhaStatus: g.vedhaStatus,
      vedhaNoteHi,
      vedhaNoteEn,
      bavBindus: g.bavBindus,
      savBindus: g.savBindus,
      hasKakshyaBindu: g.hasKakshyaBindu,
      kakshyaLabelHi: `${g.kakshyaLordHi} (${g.hasKakshyaBindu ? 'बिंदु ✓' : 'रिक्त'})`,
      kakshyaLabelEn: `${g.kakshyaLordEn} (${g.hasKakshyaBindu ? 'Bindu ✓' : 'Empty'})`,
      correlatedScore,
      formulaStr: rowFormula,
      generalLifeImpactHi,
      generalLifeImpactEn,
      reasoningHi: rowReasonHi,
      reasoningEn: rowReasonEn,
    };
  });

  // Guru-Shani Double Transit activated houses (occupied or aspected by BOTH Jupiter & Saturn from Lagna)
  const jupT = gocharMap.jupiter;
  const satT = gocharMap.saturn;
  const jupTouches = new Set<number>([
    jupT.houseFromLagna,
    ...getAspectedHouses('jupiter', jupT.houseFromLagna),
  ]);
  const satTouches = new Set<number>([
    satT.houseFromLagna,
    ...getAspectedHouses('saturn', satT.houseFromLagna),
  ]);
  const doubleTransitHouses = Array.from(jupTouches)
    .filter((h) => satTouches.has(h))
    .sort((a, b) => a - b);

  const doubleTransitSummaryHi =
    doubleTransitHouses.length > 0
      ? `गुरु (भाव ${jupT.houseFromLagna}) व शनि (भाव ${satT.houseFromLagna}) का द्वि-गोचर सक्रियण: ${doubleTransitHouses.map((h) => `${HOUSE_NAME_HI[h]} (SAV ${getSavForHouse(ashtakavargaReport, h)})`).join(' · ')}।`
      : `गुरु (भाव ${jupT.houseFromLagna}) व शनि (भाव ${satT.houseFromLagna}) पृथक भावों को सक्रिय कर रहे हैं—लक्ष्य क्रमिक रूप से फलित होंगे।`;

  const doubleTransitSummaryEn =
    doubleTransitHouses.length > 0
      ? `Jupiter (H${jupT.houseFromLagna}) + Saturn (H${satT.houseFromLagna}) Double Transit activates: ${doubleTransitHouses.map((h) => `${HOUSE_NAME_EN[h]} (SAV ${getSavForHouse(ashtakavargaReport, h)})`).join(' · ')}.`
      : `Jupiter (H${jupT.houseFromLagna}) and Saturn (H${satT.houseFromLagna}) activate distinct zones—steady, sequential unfolding.`;

  const gocharPillarScore = clamp(Math.round(weightedGocharSum), 28, 95);
  const gocharFormula = `Weighted7Grahas(Sat ${planetRows[6].correlatedScore}×.24 + Jup ${planetRows[4].correlatedScore}×.24 + FastGrahas×.52) = ${gocharPillarScore}%`;

  // --------------------------------------------------------------------------
  // PILLAR 3: ASHTAKAVARGA BINDU RECEPTIVITY (TRANSIT BAV + SAV CAPACITY)
  // --------------------------------------------------------------------------
  const avgTransitBav = Number(
    (planetRows.reduce((a, r) => a + r.bavBindus, 0) / planetRows.length).toFixed(2)
  );
  const avgTransitSav = Math.round(
    planetRows.reduce((a, r) => a + r.savBindus, 0) / planetRows.length
  );
  const highBavPlanets = planetRows.filter((r) => r.bavBindus >= 5);
  const lowBavPlanets = planetRows.filter((r) => r.bavBindus <= 3);

  const incomeSavH11 = getSavForHouse(ashtakavargaReport, 11);
  const expenseSavH12 = getSavForHouse(ashtakavargaReport, 12);
  const incomeGateDelta = Math.max(-8, Math.min(8, (incomeSavH11 - expenseSavH12) * 0.9));

  const ashtakavargaPillarScore = clamp(
    Math.round(
      56 +
        (avgTransitBav - 4) * 11 +
        (avgTransitSav - 28) * 1.6 +
        (ashtakavargaReport.kendraAvg - 28) * 1.1 +
        incomeGateDelta * 0.6
    ),
    30,
    95
  );
  const avFormula = `56 + AvgTransitBAV(${avgTransitBav}-4)×11 + AvgTransitSAV(${avgTransitSav}-28)×1.6 + KendraSAV(${ashtakavargaReport.kendraAvg.toFixed(1)}-28)×1.1 = ${ashtakavargaPillarScore}%`;

  // --------------------------------------------------------------------------
  // OVERALL UNIFIED FORECAST SCORE (42% DASHA + 30% GOCHAR + 28% ASHTAKAVARGA)
  // --------------------------------------------------------------------------
  const overallScore = clamp(
    Math.round(
      dashaPillarScore * 0.42 +
        gocharPillarScore * 0.3 +
        ashtakavargaPillarScore * 0.28
    ),
    28,
    95
  );
  const overallTier = scoreToTier(overallScore);
  const overallTierLabels = tierLabel(overallTier);
  const overallFormulaStr = `Dasha(${dashaPillarScore}×.42) + Gochar(${gocharPillarScore}×.30) + Ashtakavarga(${ashtakavargaPillarScore}×.28) = ${overallScore}%`;

  const activeDashaTriadHi = `${dasha.activeMahadasha.planet.nameHi} महादशा → ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा → ${dasha.activePratyantardasha.planet.nameHi} प्रत्यन्तर्दशा`;
  const activeDashaTriadEn = `${PLANET_EN[mdKey]} Mahadasha → ${PLANET_EN[adKey]} Antardasha → ${PLANET_EN[pdKey]} Pratyantardasha`;

  const pillars: [TriPillarSummary, TriPillarSummary, TriPillarSummary] = [
    {
      id: 'dasha',
      titleHi: '१. विंशोत्तरी दशा संकल्प (जन्म-फल)',
      titleEn: '1. Vimshottari Dasha Promise',
      score: dashaPillarScore,
      weightPct: 42,
      headlineHi: activeDashaTriadHi,
      headlineEn: activeDashaTriadEn,
      formulaStr: dashaFormula,
      keyMetricHi: `महादशा शेष: ${dasha.remainingMahaHi} · अन्तर्दशा शेष: ${dasha.remainingAntarHi}`,
      keyMetricEn: `MD Score ${mdEval.score}% · AD Score ${adEval.score}% · MD–AD Axis H${mdAdDist}`,
      reasoningHi: `महादशा स्वामी ${PLANET_HI[mdKey]} (${lagnaNature.profiles[mdKey]?.roleLabelHi}, जन्म भाव ${mdNatal?.house ?? 1}, SAV ${mdEval.sav}) तथा अन्तर्दशा स्वामी ${PLANET_HI[adKey]} (${lagnaNature.profiles[adKey]?.roleLabelHi}) के मध्य ${mdAdGeometryHi}।`,
      reasoningEn: `Mahadasha lord ${PLANET_EN[mdKey]} (${lagnaNature.profiles[mdKey]?.roleLabelEn}, natal H${mdNatal?.house ?? 1}, SAV ${mdEval.sav}) and Antardasha lord ${PLANET_EN[adKey]} (${lagnaNature.profiles[adKey]?.roleLabelEn}) form a ${mdAdGeometryEn}.`,
    },
    {
      id: 'gochar',
      titleHi: '२. गोचर व वेध सक्रियण (वर्तमान आकाश)',
      titleEn: '2. Gochar Transit & Vedha Trigger',
      score: gocharPillarScore,
      weightPct: 30,
      headlineHi: `${favorableGocharCount}/7 ग्रह प्रभावी शुभ · ${kakshyaBinduCount}/7 कक्ष्या बिंदु सक्रिय`,
      headlineEn: `${favorableGocharCount}/7 Effective Favorable · ${kakshyaBinduCount}/7 Kakshya Active`,
      formulaStr: gocharFormula,
      keyMetricHi: `गुरु चन्द्र से भाव ${jupT.houseFromMoon} · शनि चन्द्र से भाव ${satT.houseFromMoon} · वेध अवरोध: ${vedhaObstructedCount}`,
      keyMetricEn: `Jupiter H${jupT.houseFromMoon} / Saturn H${satT.houseFromMoon} from Moon · Vedha blocks: ${vedhaObstructedCount}`,
      reasoningHi: `${doubleTransitSummaryHi} फलदीपिका वेध परीक्षण में ${vedhaObstructedCount === 0 ? 'कोई प्रमुख शुभ गोचर अवरुद्ध नहीं है।' : `${vedhaObstructedCount} ग्रह पर वेध प्रभाव है जिससे परिणाम में थोड़ा विलंब संभव है।`}`,
      reasoningEn: `${doubleTransitSummaryEn} Phaladeepika Vedha audit detects ${vedhaObstructedCount === 0 ? 'zero obstruction on favorable transits.' : `${vedhaObstructedCount} obstructed transit(s), tempering instant fruition.`}`,
    },
    {
      id: 'ashtakavarga',
      titleHi: '३. अष्टकवर्ग बिंदु क्षमता (BAV / SAV)',
      titleEn: '3. Ashtakavarga Bindu Capacity',
      score: ashtakavargaPillarScore,
      weightPct: 28,
      headlineHi: `औसत गोचर BAV ${avgTransitBav}/8 · औसत गोचर SAV ${avgTransitSav} बिंदु`,
      headlineEn: `Avg Transit BAV ${avgTransitBav}/8 · Avg Transit SAV ${avgTransitSav} Bindus`,
      formulaStr: avFormula,
      keyMetricHi: `उच्च बिंदु (≥5): ${highBavPlanets.length} ग्रह · आय (H11) ${incomeSavH11} बनाम व्यय (H12) ${expenseSavH12}`,
      keyMetricEn: `High BAV (≥5): ${highBavPlanets.length} planets · H11 (${incomeSavH11}) vs H12 (${expenseSavH12}) SAV`,
      reasoningHi: `३३७ कुल सर्वाष्टकवर्ग बिंदुओं में केंद्र औसत ${ashtakavargaReport.kendraAvg.toFixed(1)} व त्रिकोण औसत ${ashtakavargaReport.trikonaAvg.toFixed(1)} है। वर्तमान गोचर में ${highBavPlanets.length > 0 ? highBavPlanets.map((p) => `${p.nameHi} (${p.bavBindus}/8)`).join(', ') : 'ग्रह सामान्य'} उच्च बिंदु सुरक्षा दे रहे हैं।`,
      reasoningEn: `Out of 337 total SAV bindus, Kendra averages ${ashtakavargaReport.kendraAvg.toFixed(1)} and Trikona averages ${ashtakavargaReport.trikonaAvg.toFixed(1)}. High transit BAV (≥5) currently cushions ${highBavPlanets.length > 0 ? highBavPlanets.map((p) => `${p.nameEn} (${p.bavBindus}/8)`).join(', ') : 'baseline positions'}.`,
    },
  ];

  // --------------------------------------------------------------------------
  // CROSS-CORRELATION ANALYTICAL SIGNALS
  // --------------------------------------------------------------------------
  const mdTransit = isSevenGraha(mdKey) ? gocharMap[mdKey] : null;
  const adTransit = isSevenGraha(adKey) ? gocharMap[adKey] : null;

  const correlationSignals: TriCorrelationSignal[] = [
    {
      id: 'md-live-sync',
      categoryHi: 'दशा × गोचर × BAV संयोग',
      categoryEn: 'Dasha × Gochar × BAV Sync',
      tone:
        mdTransit && mdTransit.bavBindus >= 5 && mdTransit.isEffectiveGocharFavorable
          ? 'good'
          : mdTransit && mdTransit.bavBindus <= 3
            ? 'caution'
            : 'mixed',
      titleHi: `महादशा स्वामी ${PLANET_HI[mdKey]} का वर्तमान गोचर व बिंदु-बल`,
      titleEn: `Mahadasha Lord ${PLANET_EN[mdKey]} Live Transit & Bindu Audit`,
      metricSummaryHi: mdTransit
        ? `गोचर भाव ${mdTransit.houseFromLagna} (लग्न से) · BAV ${mdTransit.bavBindus}/8 · SAV ${mdTransit.savBindus} · कक्ष्या ${mdTransit.hasKakshyaBindu ? 'सक्रिय' : 'रिक्त'}`
        : `छाया ग्रह ${PLANET_HI[mdKey]} (जन्म भाव ${mdNatal?.house ?? 1}, SAV ${mdEval.sav})`,
      metricSummaryEn: mdTransit
        ? `Transit H${mdTransit.houseFromLagna} (Lagna) · BAV ${mdTransit.bavBindus}/8 · SAV ${mdTransit.savBindus} · Kakshya ${mdTransit.hasKakshyaBindu ? 'Active' : 'Empty'}`
        : `Shadow Node ${PLANET_EN[mdKey]} (Natal H${mdNatal?.house ?? 1}, SAV ${mdEval.sav})`,
      reasoningHi: mdTransit
        ? `पाराशरी सिद्धांत अनुसार जब महादशा स्वामी स्वयं उच्च BAV (${mdTransit.bavBindus}/8) राशि से गोचर करे तो दशा के शुभ फल शीघ्र प्रकट होते हैं। ${mdTransit.bavBindus >= 4 ? `यहाँ ${mdTransit.bavBindus}/8 बिंदु व ${mdTransit.savBindus} SAV इसे मजबूत आधार दे रहे हैं।` : `कम BAV (${mdTransit.bavBindus}/8) होने से महादशा के परिणाम धीमे पर धैर्य से प्राप्त होंगे।`}`
        : `${PLANET_HI[mdKey]} छाया ग्रह होने के कारण अपने राशि-स्वामी (${lagnaNature.profiles[mdKey]?.roleLabelHi}) और जन्म भाव के SAV (${mdEval.sav} बिंदु) के माध्यम से फल देता है।`,
      reasoningEn: mdTransit
        ? `Per classical synthesis, a Mahadasha lord transiting a high-BAV sign accelerates natal promises. With ${mdTransit.bavBindus}/8 BAV and ${mdTransit.savBindus} SAV, ${mdTransit.bavBindus >= 4 ? 'delivery is well-supported.' : 'low transit BAV slows delivery—steady execution pays off.'}`
        : `${PLANET_EN[mdKey]} channels its dispositor (${lagnaNature.profiles[mdKey]?.roleLabelEn}) scaled by natal house SAV (${mdEval.sav} bindus).`,
    },
    {
      id: 'ad-live-sync',
      categoryHi: 'अन्तर्दशा × MD–AD अक्ष',
      categoryEn: 'Antardasha × MD–AD Geometry',
      tone: mdAdDelta >= 4 ? 'good' : mdAdDelta <= -5 ? 'caution' : 'mixed',
      titleHi: `अन्तर्दशा स्वामी ${PLANET_HI[adKey]} व महादशा से ${mdAdDist}वां स्थान`,
      titleEn: `Antardasha Lord ${PLANET_EN[adKey]} & H${mdAdDist} Axis from MD`,
      metricSummaryHi: adTransit
        ? `MD–AD दूरी: ${mdAdDist} · AD गोचर BAV ${adTransit.bavBindus}/8 · SAV ${adTransit.savBindus}`
        : `MD–AD दूरी: ${mdAdDist} · AD जन्म SAV ${adEval.sav}`,
      metricSummaryEn: adTransit
        ? `MD–AD Distance: ${mdAdDist} · AD Transit BAV ${adTransit.bavBindus}/8 · SAV ${adTransit.savBindus}`
        : `MD–AD Distance: ${mdAdDist} · AD Natal SAV ${adEval.sav}`,
      reasoningHi: `${mdAdGeometryHi}। ${adTransit ? `साथ ही ${PLANET_HI[adKey]} का गोचर भाव ${adTransit.houseFromLagna} में ${adTransit.bavBindus}/8 BAV बिंदुओं के साथ इस चरण की व्यावहारिक गति तय कर रहा है।` : `अन्तर्दशा शेष अवधि (${dasha.remainingAntarHi}) में इस अक्ष का संतुलन निर्णायक रहेगा।`}`,
      reasoningEn: `${mdAdGeometryEn}. ${adTransit ? `Additionally, ${PLANET_EN[adKey]} transits House ${adTransit.houseFromLagna} with ${adTransit.bavBindus}/8 BAV bindus, setting the real-world tempo for the remaining Antardasha.` : `Focus on harmonizing this axis throughout the remaining Antardasha window.`}`,
    },
    {
      id: 'double-transit-sav',
      categoryHi: 'गुरु–शनि द्वि-गोचर × SAV',
      categoryEn: 'Double Transit × House SAV',
      tone:
        doubleTransitHouses.some((h) => getSavForHouse(ashtakavargaReport, h) >= 30)
          ? 'good'
          : doubleTransitHouses.length > 0
            ? 'mixed'
            : 'mixed',
      titleHi: 'गुरु–शनि द्वि-गोचर सक्रियण व अष्टकवर्ग पुष्टि',
      titleEn: 'Jupiter–Saturn Double Transit & SAV Confirmation',
      metricSummaryHi:
        doubleTransitHouses.length > 0
          ? `सक्रिय भाव: ${doubleTransitHouses.map((h) => `भाव ${h} (SAV ${getSavForHouse(ashtakavargaReport, h)})`).join(' · ')}`
          : `गुरु भाव ${jupT.houseFromLagna} · शनि भाव ${satT.houseFromLagna}`,
      metricSummaryEn:
        doubleTransitHouses.length > 0
          ? `Triggered: ${doubleTransitHouses.map((h) => `H${h} (SAV ${getSavForHouse(ashtakavargaReport, h)})`).join(' · ')}`
          : `Jupiter H${jupT.houseFromLagna} · Saturn H${satT.houseFromLagna}`,
      reasoningHi:
        doubleTransitHouses.length > 0
          ? `${doubleTransitSummaryHi} जब गुरु का विस्तार और शनि की स्थिरता एक ही भाव पर पड़ती है तो उस भाव से जुड़ी बड़ी घटनाएँ घटित होती हैं—जिन भावों में SAV ≥ 28 है वहाँ सहज व स्थायी सफलता मिलती है।`
          : `वर्तमान में गुरु (BAV ${jupT.bavBindus}/8) और शनि (BAV ${satT.bavBindus}/8) अलग-अलग भावों पर कार्य कर रहे हैं—अतः परिणाम अचानक उछाल के बजाय सुनियोजित चरणों में मिलेंगे।`,
      reasoningEn:
        doubleTransitHouses.length > 0
          ? `${doubleTransitSummaryEn} Simultaneous Jupiter expansion and Saturn structure mark major turning points—houses with SAV ≥ 28 convert effort into durable outcomes.`
          : `Jupiter (BAV ${jupT.bavBindus}/8) and Saturn (BAV ${satT.bavBindus}/8) act on separate sectors right now, favoring steady incremental progress over sudden leaps.`,
    },
    {
      id: 'income-expense-bindu',
      categoryHi: 'आय–व्यय अष्टकवर्ग संतुलन',
      categoryEn: 'Income vs. Outflow SAV Gate',
      tone:
        incomeSavH11 >= expenseSavH12 + 3
          ? 'good'
          : expenseSavH12 > incomeSavH11 + 2
            ? 'caution'
            : 'mixed',
      titleHi: `एकादश (आय: ${incomeSavH11}) बनाम द्वादश (व्यय: ${expenseSavH12}) बिंदु अनुपात`,
      titleEn: `11th House Income (${incomeSavH11}) vs. 12th House Expense (${expenseSavH12}) SAV`,
      metricSummaryHi: `लाभ अंतर: ${incomeSavH11 - expenseSavH12 >= 0 ? `+${incomeSavH11 - expenseSavH12}` : incomeSavH11 - expenseSavH12} बिंदु · कम BAV (≤3) गोचर: ${lowBavPlanets.length} ग्रह`,
      metricSummaryEn: `Net Spread: ${incomeSavH11 - expenseSavH12 >= 0 ? `+${incomeSavH11 - expenseSavH12}` : incomeSavH11 - expenseSavH12} bindus · Low-BAV (≤3) transits: ${lowBavPlanets.length}`,
      reasoningHi:
        incomeSavH11 > expenseSavH12
          ? `अष्टकवर्ग नियम अनुसार एकादश भाव (${incomeSavH11}) का द्वादश (${expenseSavH12}) से अधिक होना प्राकृतिक बचत व धन-वृद्धि की क्षमता देता है—इस चरण के शुभ गोचर सीधे संपत्ति निर्माण में बदलेंगे।`
          : `द्वादश भाव (${expenseSavH12}) के बिंदु एकादश (${incomeSavH11}) के बराबर या अधिक होने से व्यय, निवेश या विदेश/चिकित्सा खर्च पर सचेत बजट अनुशासन आवश्यक है।`,
      reasoningEn:
        incomeSavH11 > expenseSavH12
          ? `Per BPHS Ashtakavarga rules, H11 SAV (${incomeSavH11}) exceeding H12 (${expenseSavH12}) gives structural surplus—favorable Dasha/Gochar waves convert cleanly into retained wealth.`
          : `With H12 SAV (${expenseSavH12}) matching or exceeding H11 (${incomeSavH11}), proactive budgeting prevents gains from leaking into avoidable expenses.`,
    },
  ];

  // --------------------------------------------------------------------------
  // 6 UNIFIED LIFE-DOMAIN FORECASTS (STEP-BY-STEP TRI-CORRELATION REASONING)
  // --------------------------------------------------------------------------
  const domainForecasts: UnifiedDomainForecast[] = DOMAIN_SPECS.map((spec) => {
    // 1. Dasha correlation to domain
    const mdOwned = lagnaNature.profiles[mdKey]?.ownedHouses ?? [];
    const adOwned = lagnaNature.profiles[adKey]?.ownedHouses ?? [];
    const mdHitsDomain =
      (mdNatal && spec.houses.includes(mdNatal.house)) ||
      mdOwned.some((h) => spec.houses.includes(h)) ||
      spec.karakas.includes(mdKey);
    const adHitsDomain =
      (adNatal && spec.houses.includes(adNatal.house)) ||
      adOwned.some((h) => spec.houses.includes(h)) ||
      spec.karakas.includes(adKey);

    const domainDashaScore = clamp(
      Math.round(
        dashaPillarScore * 0.72 +
          14 +
          (mdHitsDomain ? 10 : 0) +
          (adHitsDomain ? 8 : 0) +
          (mdAdDelta < 0 ? -4 : 2)
      ),
      30,
      95
    );

    // 2. Gochar correlation to domain (karakas + double transit)
    const karakaGocharScores = spec.karakas.map((k) => {
      if (isSevenGraha(k)) {
        const pr = planetRows.find((r) => r.planetKey === k);
        return pr ? pr.correlatedScore : 60;
      }
      return 62;
    });
    const avgKarakaGochar = Math.round(
      karakaGocharScores.reduce((a, b) => a + b, 0) / karakaGocharScores.length
    );
    const domainDoubleHit = spec.houses.some((h) => doubleTransitHouses.includes(h));
    const jupHitsDomain = spec.houses.some((h) => jupTouches.has(h));
    const domainGocharScore = clamp(
      avgKarakaGochar + (domainDoubleHit ? 9 : 0) + (jupHitsDomain ? 5 : -2),
      28,
      95
    );

    // 3. Ashtakavarga correlation (exact average SAV of domain houses + karaka transit BAV)
    const houseSavs = spec.houses.map((h) => getSavForHouse(ashtakavargaReport, h));
    const avgHouseSav = Number(
      (houseSavs.reduce((a, b) => a + b, 0) / houseSavs.length).toFixed(1)
    );
    const karakaBavs = spec.karakas
      .filter(isSevenGraha)
      .map((k) => gocharMap[k].bavBindus);
    const avgKarakaTransitBav = Number(
      (karakaBavs.reduce((a, b) => a + b, 0) / Math.max(1, karakaBavs.length)).toFixed(1)
    );

    const domainAvScore = clamp(
      Math.round(58 + (avgHouseSav - 28) * 2.4 + (avgKarakaTransitBav - 4) * 8.5),
      26,
      95
    );

    const unifiedScore = clamp(
      Math.round(
        domainDashaScore * 0.42 + domainGocharScore * 0.3 + domainAvScore * 0.28
      ),
      28,
      95
    );
    const verdictTier = scoreToTier(unifiedScore);
    const vLbl = tierLabel(verdictTier);
    const formulaStr = `Dasha(${domainDashaScore}×.42) + Gochar(${domainGocharScore}×.30) + Ashtakavarga(${domainAvScore}×.28) = ${unifiedScore}%`;

    const step1DashaHi = `${PLANET_HI[mdKey]}-${PLANET_HI[adKey]} दशा ${mdHitsDomain || adHitsDomain ? `सीधे भाव [${spec.houses.join(', ')}] या कारक (${spec.karakas.map((k) => PLANET_HI[k]).join(', ')}) को सक्रिय कर रही है` : `अप्रत्यक्ष रूप से इस क्षेत्र को संबल दे रही है`} (दशा बल ${domainDashaScore}%)।`;
    const step1DashaEn = `${PLANET_EN[mdKey]}–${PLANET_EN[adKey]} Dasha ${mdHitsDomain || adHitsDomain ? `directly activates Houses [${spec.houses.join(', ')}] or karakas (${spec.karakas.map((k) => PLANET_EN[k]).join(', ')})` : `provides indirect background support to this sector`} (Dasha score ${domainDashaScore}%).`;

    const step2GocharHi = `कारक ग्रहों का औसत गोचर बल ${avgKarakaGochar}% है। ${domainDoubleHit ? 'गुरु व शनि का द्वि-गोचर सीधे इस क्षेत्र को जागृत कर रहा है—बड़े बदलाव/उपलब्धि का स्पष्ट संकेत।' : jupHitsDomain ? 'बृहस्पति की शुभ दृष्टि इस क्षेत्र में विस्तार व संरक्षण दे रही है।' : 'धीमी किंतु स्थिर गोचर गति है; जल्दबाज़ी से बचें।'} (गोचर बल ${domainGocharScore}%)।`;
    const step2GocharEn = `Domain karakas average ${avgKarakaGochar}% in live Gochar. ${domainDoubleHit ? 'Jupiter–Saturn Double Transit directly triggers this sector—marking a milestone window.' : jupHitsDomain ? 'Jupiterian aspect shields and expands results here.' : 'Measured transit pace favors disciplined follow-through.'} (Gochar score ${domainGocharScore}%).`;

    const step3AshtakavargaHi = `लक्ष्य भाव [${spec.houses.join(', ')}] का औसत सर्वाष्टकवर्ग (SAV) ${avgHouseSav} बिंदु (मानक २८) तथा कारक ग्रहों का वर्तमान गोचर BAV औसत ${avgKarakaTransitBav}/8 है। ${avgHouseSav >= 28 && avgKarakaTransitBav >= 4 ? 'उच्च बिंदु-क्षमता के कारण अवसर स्थायी फल में बदलेंगे।' : avgHouseSav < 26 ? 'भाव-बिंदु २८ से कम होने के कारण अतिरिक्त परिश्रम व योजनाबद्धता आवश्यक है।' : 'संतुलित बिंदु क्षमता नियमित प्रयास का पूरा प्रतिफल देगी।'}`;
    const step3AshtakavargaEn = `Target houses [${spec.houses.join(', ')}] average ${avgHouseSav} SAV bindus (benchmark 28) with karaka transit BAV averaging ${avgKarakaTransitBav}/8. ${avgHouseSav >= 28 && avgKarakaTransitBav >= 4 ? 'High bindu receptivity converts openings into lasting gains.' : avgHouseSav < 26 ? 'Sub-28 SAV means extra preparation and patience are needed.' : 'Balanced bindu capacity rewards steady execution.'}`;

    const synthesizedConclusionHi =
      verdictTier === 'amplified_growth'
        ? `तीनों प्रणालियाँ एक साथ अनुकूल हैं: दशा (${domainDashaScore}%), गोचर (${domainGocharScore}%) और अष्टकवर्ग (${domainAvScore}%) का संयुक्त योग इस क्षेत्र में निर्णायक पहल व विस्तार के लिए सर्वश्रेष्ठ समय दर्शाता है।`
        : verdictTier === 'steady_build'
          ? `संतुलित त्रि-संयोग (${unifiedScore}%): मजबूत आधार मौजूद है—सुनियोजित लक्ष्य तय कर आगे बढ़ने पर विश्वसनीय परिणाम प्राप्त होंगे।`
          : verdictTier === 'mixed_friction'
            ? `मिश्रित संयोग (${unifiedScore}%): दशा व अष्टकवर्ग में कुछ असमानता है—अनावश्यक जोखिम के बजाय गुणवत्ता, समीक्षा व सुधार पर ध्यान दें।`
            : `संरक्षण चरण (${unifiedScore}%): कम बिंदु या कठिन गोचर के कारण बड़ा दांव लगाने के बजाय मौजूदा संसाधनों की रक्षा और धैर्यपूर्वक तैयारी श्रेष्ठ है।`;

    const synthesizedConclusionEn =
      verdictTier === 'amplified_growth'
        ? `Strong 3-way convergence: Dasha (${domainDashaScore}%), Gochar (${domainGocharScore}%), and Ashtakavarga (${domainAvScore}%) align to make this a prime expansion window.`
        : verdictTier === 'steady_build'
          ? `Reliable alignment (${unifiedScore}%): solid structural capacity supports methodical growth and compounding progress.`
          : verdictTier === 'mixed_friction'
            ? `Mixed alignment (${unifiedScore}%): partial friction between timing and bindu capacity calls for careful verification over rushed leaps.`
            : `Consolidation phase (${unifiedScore}%): protect existing gains, refine fundamentals, and wait for higher BAV/Gochar support before major bets.`;

    const actionPlanHi =
      verdictTier === 'amplified_growth' || verdictTier === 'steady_build'
        ? `${PLANET_HI[spec.karakas[0]]} व ${PLANET_HI[mdKey]} के शुभ वार को प्रमुख निर्णय, प्रस्ताव या निवेश आगे बढ़ाएँ।`
        : `बड़े बदलाव टालकर ${PLANET_HI[spec.karakas[0]]} से जुड़े अनुशासन, लिखित समीक्षा व सात्त्विक संतुलन को प्राथमिकता दें।`;

    const actionPlanEn =
      verdictTier === 'amplified_growth' || verdictTier === 'steady_build'
        ? `Advance key proposals, agreements, or milestones on weekdays ruled by ${PLANET_EN[spec.karakas[0]]} or ${PLANET_EN[mdKey]}.`
        : `Prioritize audits, skill consolidation, and steady habits linked to ${PLANET_EN[spec.karakas[0]]} before committing capital.`;

    const guardrailHi =
      avgHouseSav < 28
        ? `SAV औसत (${avgHouseSav}) २८ से कम है—अति-आत्मविश्वास या बिना बैकअप के बड़ा निर्णय न लें।`
        : avgKarakaTransitBav < 4
          ? `कारक गोचर BAV (${avgKarakaTransitBav}/8) मध्यम से कम है—परिणाम में थोड़े विलंब पर धैर्य बनाए रखें।`
          : `अनुकूल समय में भी हर कागज़ी विवरण व समय-सीमा की दोहरी पुष्टि करें।`;

    const guardrailEn =
      avgHouseSav < 28
        ? `House SAV (${avgHouseSav}) sits below 28—keep a safety margin and avoid unhedged commitments.`
        : avgKarakaTransitBav < 4
          ? `Karaka transit BAV (${avgKarakaTransitBav}/8) is modest—allow extra lead time for approvals.`
          : `Even under strong tailwinds, verify fine print and timelines twice.`;

    const generalLifeImpactHi =
      verdictTier === 'amplified_growth'
        ? `दैनिक जीवन प्रभाव (संयुक्त फल): ${spec.titleHi} में कम अवरोध के साथ तेज प्रगति, लोगों का सहयोग व स्पष्ट शुभ समाचार मिलने के प्रबल योग हैं।`
        : verdictTier === 'steady_build'
          ? `दैनिक जीवन प्रभाव (संयुक्त फल): ${spec.titleHi} में क्रमिक व भरोसेमंद सुधार दिखेगा—आपकी मेहनत का ठोस व स्थायी परिणाम सामने आएगा।`
          : verdictTier === 'mixed_friction'
            ? `दैनिक जीवन प्रभाव (संयुक्त फल): ${spec.titleHi} में उतार-चढ़ाव या थोड़ी देरी अनुभव हो सकती है—धैर्य व स्पष्ट संवाद से स्थिति आपके पक्ष में रहेगी।`
            : `दैनिक जीवन प्रभाव (संयुक्त फल): ${spec.titleHi} में अतिरिक्त दबाव या अनावश्यक उलझन से बचने के लिए अभी बड़े जोखिम टालकर स्थिरता बनाए रखना हितकर है।`;

    const generalLifeImpactEn =
      verdictTier === 'amplified_growth'
        ? `Everyday Impact: Expect smoother approvals, supportive people, and clear forward breakthroughs in ${spec.titleEn.toLowerCase()}.`
        : verdictTier === 'steady_build'
          ? `Everyday Impact: Reliable step-by-step progress in ${spec.titleEn.toLowerCase()}—consistent effort converts into durable results.`
          : verdictTier === 'mixed_friction'
            ? `Everyday Impact: Occasional stops-and-starts in ${spec.titleEn.toLowerCase()}—calm patience and clear documentation keep you ahead.`
            : `Everyday Impact: Temporary pressure in ${spec.titleEn.toLowerCase()}—focus on protecting existing stability rather than taking fresh risks.`;

    return {
      id: spec.id,
      icon: spec.icon,
      titleHi: spec.titleHi,
      titleEn: spec.titleEn,
      houses: spec.houses,
      karakas: spec.karakas,
      dashaScore: domainDashaScore,
      gocharScore: domainGocharScore,
      ashtakavargaScore: domainAvScore,
      avgHouseSav,
      avgKarakaTransitBav,
      unifiedScore,
      verdictTier,
      verdictLabelHi: vLbl.hi,
      verdictLabelEn: vLbl.en,
      formulaStr,
      step1DashaHi,
      step1DashaEn,
      step2GocharHi,
      step2GocharEn,
      step3AshtakavargaHi,
      step3AshtakavargaEn,
      synthesizedConclusionHi,
      synthesizedConclusionEn,
      generalLifeImpactHi,
      generalLifeImpactEn,
      actionPlanHi,
      actionPlanEn,
      guardrailHi,
      guardrailEn,
    };
  });

  const bestDomain = [...domainForecasts].sort((a, b) => b.unifiedScore - a.unifiedScore)[0];
  const watchDomain = [...domainForecasts].sort((a, b) => a.unifiedScore - b.unifiedScore)[0];

  const executiveSummaryHi = `वर्तमान ${activeDashaTriadHi} (दशा बल ${dashaPillarScore}%), ${favorableGocharCount}/7 प्रभावी शुभ गोचर (गोचर बल ${gocharPillarScore}%) तथा औसत ${avgTransitBav}/8 गोचर BAV व ${avgTransitSav} SAV बिंदु (अष्टकवर्ग बल ${ashtakavargaPillarScore}%) के सह-संबंध से आपका समग्र जीवन पूर्वानुमान सूचकांक ${overallScore}% (${overallTierLabels.hi}) है। अभी सर्वाधिक प्रबल क्षेत्र "${bestDomain.titleHi}" (${bestDomain.unifiedScore}%) है, जबकि "${watchDomain.titleHi}" (${watchDomain.unifiedScore}%) में सचेत प्रबंधन आवश्यक है।`;

  const executiveSummaryEn = `Correlating your active ${activeDashaTriadEn} (Dasha ${dashaPillarScore}%), ${favorableGocharCount}/7 favorable Vedha-adjusted transits (Gochar ${gocharPillarScore}%), and ${avgTransitBav}/8 avg transit BAV / ${avgTransitSav} SAV (Ashtakavarga ${ashtakavargaPillarScore}%) yields a Unified Life Forecast Index of ${overallScore}% (${overallTierLabels.en}). Strongest momentum lies in ${bestDomain.titleEn} (${bestDomain.unifiedScore}%), while ${watchDomain.titleEn} (${watchDomain.unifiedScore}%) warrants deliberate pacing.`;

  const generalLifeImpactHi =
    overallTier === 'amplified_growth'
      ? `संयुक्त जीवन प्रभाव: आज के समय में आपके प्रयासों को भाग्य और वातावरण दोनों का मजबूत साथ मिल रहा है—विशेषकर ${bestDomain.titleHi} में बड़े लक्ष्य साधने, नई पहल करने व महत्वपूर्ण निर्णय लेने के लिए यह श्रेष्ठ समय है।`
      : overallTier === 'steady_build'
        ? `संयुक्त जीवन प्रभाव: आपका दैनिक जीवन स्थिर और उत्पादक लय में है—${bestDomain.titleHi} में निरंतर लाभ मिलेगा, बस ${watchDomain.titleHi} में संतुलित गति और नियमितता बनाए रखें।`
        : overallTier === 'mixed_friction'
          ? `संयुक्त जीवन प्रभाव: कुछ क्षेत्रों में प्रगति और कुछ में धैर्य की परीक्षा चल रही है—${bestDomain.titleHi} से आत्मबल लें और ${watchDomain.titleHi} में जल्दबाज़ी व आवेशी निर्णय टालें।`
          : `संयुक्त जीवन प्रभाव: यह आत्म-संरक्षण, बचत और तैयारी का समय है—बड़े आर्थिक या व्यक्तिगत जोखिम टालें, स्वास्थ्य व मन को शांत रखें और आने वाले शुभ गोचर की नींव तैयार करें।`;

  const generalLifeImpactEn =
    overallTier === 'amplified_growth'
      ? `General Life Impact: Timing, transits, and bindu capacity are moving in your favor—an ideal stretch to launch key goals in ${bestDomain.titleEn.toLowerCase()} with confidence.`
      : overallTier === 'steady_build'
        ? `General Life Impact: Daily life runs on a productive, grounded rhythm—compound steady wins in ${bestDomain.titleEn.toLowerCase()} while staying organized in ${watchDomain.titleEn.toLowerCase()}.`
        : overallTier === 'mixed_friction'
          ? `General Life Impact: Mixed everyday tempo—lean on strong traction in ${bestDomain.titleEn.toLowerCase()} while double-checking commitments in ${watchDomain.titleEn.toLowerCase()}.`
          : `General Life Impact: A protective consolidation phase—safeguard energy, budget, and peace of mind rather than forcing high-risk breakthroughs right now.`;

  return {
    overallScore,
    verdictTier: overallTier,
    verdictLabelHi: overallTierLabels.hi,
    verdictLabelEn: overallTierLabels.en,
    overallFormulaStr,
    executiveSummaryHi,
    executiveSummaryEn,
    generalLifeImpactHi,
    generalLifeImpactEn,
    activeDashaTriadHi,
    activeDashaTriadEn,
    mdAdGeometryHi,
    mdAdGeometryEn,
    doubleTransitHouses,
    doubleTransitSummaryHi,
    doubleTransitSummaryEn,
    incomeSavH11,
    expenseSavH12,
    pillars,
    correlationSignals,
    domainForecasts,
    planetRows,
  };
}
