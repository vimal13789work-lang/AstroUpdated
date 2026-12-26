/**
 * ============================================================================
 * आम भाषा की परत (PLAIN READING LAYER)
 * ============================================================================
 * Every analysis engine passes its own finished output through one of the
 * `attach…` functions below just before returning it. The sentence shown to the
 * user is chosen ONLY from that output (scores, verdict levels, houses, dates),
 * so when an engine's calculation improves, the everyday-language meaning
 * changes with it. Screens never write their own meaning: they only render
 * `result.plain` through <PlainMeaning />.
 *
 * Rules for wording: no Jyotish jargon, say what it means for daily life, and
 * never predict death, illness or divorce as a fact.
 *
 * "असर" और "क्या करें" सिर्फ़ वहाँ हैं जहाँ ग्रंथ का फल है; नहीं तो खाली (NONE) रहते हैं
 * और स्क्रीन पर नहीं दिखते। सेहत और "फ़ैसला आपका" वाली सावधानी ऐप की अपनी है।
 *
 * Besides book data (bookRules, timeWindows), only `import type` is allowed here,
 * so engines can import this file freely.
 */
import { gocharAny, grahanFal, munthaFal } from './bookRules';
import { cleanPart } from './timeWindows';
import type { AshtakootaItem, AshtakootaMilanReport } from './ashtakootaMilan';
import type { GunaDoshaDetail, NakshatraQuickMilanReport } from './nakshatraQuickMilan';
import type { KundaliYogasReport } from './kundaliYogas';
import type { KundaliDoshItem, KundaliDoshReport, PlanetKey } from './vedicKundali';
import type { PitraDoshAnalysisReport } from './pitraDoshAnalysis';
import type { LifeEventsPredictionReport, TurningPointCategory } from './lifeEventsPrediction';
import type { PrashnaReading, VarshaphalReport } from './varshaphalAndPrashna';
import type { TimingEvaluationResult } from './kundaliTimingEngine';
import type { PlanetaryIngressTimelineData } from './planetaryIngress';
import type { EvaluatedGrahanEvent, VakriRetrogradeWindow } from './grahanAndVakri';
import type { AntardashaTransitionAlertInfo } from './antardashaTransitionAlert';
import type { ComprehensiveDashaAnalysis } from './vedicDashaPsychology';
import type {
  AntardashaTimelineItem,
  DashaTransitionAnalysis,
  PratyantardashaTimelineItem,
} from './dashaTransitionEngine';
import type { DashaTransitOverlayData } from './dashaForecastRemedies';
import type { MonthlyCosmicTrendSummary } from './monthlyCosmicTrend';
import type { CosmicAlignmentSummary } from './cosmicAlignment';
import type { CosmicTransitMapData } from './cosmicTransitMap';
import type { DreamSymbolMeta } from './swapnaShastra';
import type { VastuSectorInfo } from './vastuShastra';
import type { ShadbalaReport } from './advancedParashariEngine';
import type { JaiminiProfileReport } from './kundaliDeepSuiteEngine';
import type { CouplePowerDominanceReport, KundaliGrahaPowerReport } from './grahaPowerAndDominance';
import type { RankedPersonalMuhurat } from './multiPersonMuhurat';
import type { DailyBehaviourPulse, NatalBehaviourProfile } from './vedicBehaviour';
import type { MuhuratDateEntry, MuhuratEventCategoryId } from './vedicMuhuratCalendar';
import type { PlannedMuhuratOption } from './muhuratPlanner';
import type { ComputedVargaChart, VargaChartId } from './vargaAndChalit';
import type { KundaliDeepSectionId, SectionDeepAnalysis } from './kundaliDeepAnalysis';
import type { HandLineReading, HandPhotoAnalysisResponse } from './handPhotoEngine';
import type { AngoothaAnalysisResult } from './angoothaPhotoEngine';
import type { SamudrikaPhotoAnalysisResult } from './samudrikaPhotoEngine';
import type {
  DetailedNameAnalysis,
  LoShuGridResult,
  NandiNadiReport,
  PersonalCycleReport,
  VibrationCheckResult,
} from './bhavishyaVidyaEngine';
import type {
  ConsensusDecisionId,
  CrisisResolutionReport,
  DiscrepancyResolverReport,
  GrandConsensusDecisionResult,
  KarmicAuditReport,
  LiveTriClockPilotReport,
  TripleConvergenceMonth,
} from './bhavishyaMultiReportEngine';
import type { MomentInspection, PanchangData, PanchangLimbDetail, QualityLevel } from './vedicPanchang';
import type { VedicGhatiClockState } from './vedicGhatiClock';
import type { GocharImpactEvaluation } from './gocharRashiImpact';
import type { ComputedDailyRashifal } from './dailyRashifal';
import type { UpcomingVedicEvent } from './vedicFestivals';

export type PlainTone = 'good' | 'mixed' | 'care';

export interface PlainReading {
  tone: PlainTone;
  /** इसका मतलब क्या है */
  meaningHi: string;
  meaningEn: string;
  /** आपकी ज़िंदगी पर असर */
  effectHi: string;
  effectEn: string;
  /** आप क्या करें */
  actionHi: string;
  actionEn: string;
  /**
   * सिर्फ़ तब होता है जब इंजन ने कोई नई तरह का नतीजा दिया हो। ऊपर का मतलब तब भी
   * नतीजे से बनता है; स्क्रीन इसी टेक्निकल पाठ से और साफ़ वाक्य AI से खुद मँगा लेती है।
   */
  auto?: { title: string; text: string };
}

type Pair = readonly [hi: string, en: string];
/** ग्रंथ में फल या सलाह नहीं */
const NONE: Pair = ['', ''];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function make(tone: PlainTone, meaning: Pair, effect: Pair, action: Pair): PlainReading {
  return {
    tone,
    meaningHi: meaning[0],
    meaningEn: cap(meaning[1]),
    effectHi: effect[0],
    effectEn: cap(effect[1]),
    actionHi: action[0],
    actionEn: cap(action[1]),
  };
}

const pct = (n: number) => Math.round(n);
const toneFromScore = (score: number, good = 70, mixed = 50): PlainTone =>
  score >= good ? 'good' : score >= mixed ? 'mixed' : 'care';
const toneFromQuality = (q: QualityLevel): PlainTone =>
  q === 'ati-shubh' || q === 'shubh' ? 'good' : q === 'samanya' ? 'mixed' : 'care';

/* ---------------------------------------------------------------------------
 * Shared everyday vocabulary
 * ------------------------------------------------------------------------- */

/** Which part of life each house talks about, in words anyone uses. */
const AREA: Record<number, Pair> = {
  1: ['सेहत और आत्मविश्वास', 'health and self-confidence'],
  2: ['पैसे की बचत और परिवार', 'savings and family'],
  3: ['हिम्मत, भाई-बहन और छोटी यात्राएँ', 'courage, siblings and short trips'],
  4: ['घर, माँ और मन का सुकून', 'home, mother and peace of mind'],
  5: ['पढ़ाई, बच्चे और सूझ-बूझ', 'learning, children and good judgement'],
  6: ['रोज़ का काम, कर्ज़ और झगड़े', 'daily work, debts and disputes'],
  7: ['जीवनसाथी और साझेदारी', 'spouse and partnerships'],
  8: ['अचानक बदलाव और छिपी चिंताएँ', 'sudden changes and hidden worries'],
  9: ['किस्मत का साथ, पिता और लंबी यात्रा', 'luck, father and long journeys'],
  10: ['नौकरी, कारोबार और नाम', 'job, business and reputation'],
  11: ['कमाई, फ़ायदा और दोस्त', 'income, gains and friends'],
  12: ['खर्च, नींद और घर से दूर के काम', 'expenses, sleep and matters away from home'],
};
const area = (house: number): Pair => AREA[((((house - 1) % 12) + 12) % 12) + 1];

/** What each planet stands for, in words anyone uses. */
export const FORCE: Record<PlanetKey, Pair> = {
  sun: ['आत्मविश्वास और मान-सम्मान', 'confidence and respect'],
  moon: ['मन और भावनाएँ', 'mind and emotions'],
  mars: ['हिम्मत और गुस्सा', 'courage and temper'],
  mercury: ['बातचीत, हिसाब और समझदारी', 'speech, accounts and quick thinking'],
  jupiter: ['सही सलाह और तरक्की', 'good advice and growth'],
  venus: ['प्यार, आराम और सुख-सुविधा', 'love, comfort and pleasures'],
  saturn: ['मेहनत, धैर्य और ज़िम्मेदारी', 'hard work, patience and responsibility'],
  rahu: ['बड़ी चाहत और अचानक बदलाव', 'big ambition and sudden change'],
  ketu: ['अकेले सोचना और मोह कम होना', 'reflection and letting go'],
};

/** ग्रह जन्म चन्द्र से किस घर में आया: फल बृहत्संहिता और फलदीपिका से */
function readTransit(key: PlanetKey, house: number, nameHi: string, nameEn: string): PlainReading {
  const r = gocharAny(key, house);
  return make(r.tone, [`${nameHi} आपकी चन्द्र राशि से ${house}वें घर में है।`, `${nameEn} is in house ${house} from your Moon sign.`], [r.hi, r.en], NONE);
}

/* ---------------------------------------------------------------------------
 * अपने-आप बनने वाला मतलब (नए तरह के नतीजों के लिए, कुछ लिखे बिना)
 * ------------------------------------------------------------------------- */

const GOOD_WORD = /good|benefic|shubh|uttam|favou?rable|strong|support|positive|excellent|auspicious|harmoni|protected|clear|green|golden|yes|go\b/i;
const CARE_WORD = /care|caution|malefic|ashubh|sanyam|weak|challeng|negative|dosh|high|severe|tense|sensitive|priority|wait|pause|diluted|obstruct|effort|conflict/i;
const TONE_KEYS = ['tone', 'verdictTone', 'nature', 'quality', 'verdict', 'verdictTier', 'verdictLevel', 'tier', 'status', 'level', 'severity', 'intensity', 'netHarmony'];
const SCORE_KEYS = ['score', 'overallScore', 'consensusScore', 'goodPct', 'strengthPct', 'percentage', 'harmonyScore', 'compatibilityScore', 'effectivePower', 'resilienceScore', 'convergenceScore'];
const TEXT_KEY = /(summary|description|explanation|significance|reason|interpretation|prediction|detail|meaning|insight|effect|impact|verdict).*(Hi)$|^(summary|description|explanation|meaning|interpretation)$/i;

function autoTone(o: Record<string, unknown>): PlainTone {
  if (o.present === false || o.active === false) return 'mixed';
  for (const k of TONE_KEYS) {
    const v = o[k];
    if (typeof v !== 'string') continue;
    if (CARE_WORD.test(v)) return 'care';
    if (GOOD_WORD.test(v)) return 'good';
  }
  for (const k of SCORE_KEYS) {
    const v = o[k];
    if (typeof v === 'number' && Number.isFinite(v)) return toneFromScore(v, 70, 50);
  }
  return 'mixed';
}

/** किसी भी इंजन के किसी भी नतीजे से आसान मतलब: रंग स्कोर से, विषय भाव या ग्रह से। */
export function autoPlain(result: object, titleHint?: Pair): PlainReading {
  const o = result as Record<string, unknown>;
  const str = (...keys: string[]) => {
    for (const k of keys) {
      const v = o[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  };
  const titleHi = titleHint?.[0] || str('titleHi', 'nameHi', 'labelHi', 'title', 'headlineHi') || 'यह नतीजा';
  const titleEn = titleHint?.[1] || str('titleEn', 'nameEn', 'labelEn') || titleHi;
  const tone = autoTone(o);
  const reading = make(
    tone,
    tone === 'good'
      ? [`‘${titleHi}’ आपके लिए अच्छी बात है।`, `‘${titleEn}’ is a good point for you.`]
      : tone === 'mixed'
        ? [`‘${titleHi}’ का असर सामान्य है।`, `‘${titleEn}’ has an ordinary effect.`]
        : [`‘${titleHi}’ पर थोड़ा ध्यान देने की ज़रूरत है।`, `‘${titleEn}’ needs some attention.`],
    NONE,
    NONE
  );
  const text = Object.entries(o)
    .filter(([k, v]) => TEXT_KEY.test(k) && typeof v === 'string' && v.trim())
    .map(([, v]) => (v as string).trim())
    .slice(0, 4)
    .join(' ')
    .slice(0, 900);
  if (text) reading.auto = { title: titleHi, text };
  return reading;
}

type PlainHost = Record<string, unknown> & { plain?: PlainReading };
const isHost = (v: unknown): v is PlainHost =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);

/** जिस सूची के कुछ नतीजों में मतलब है, उसके बाकी (नए) नतीजों में भी भर दें। */
function fillGaps(node: unknown, depth = 0): void {
  if (depth > 3 || !node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    const hosts = node.filter(isHost);
    if (hosts.some((h) => h.plain)) {
      for (const h of hosts) h.plain ??= autoPlain(h);
    }
    if (node.length <= 40) hosts.forEach((h) => fillGaps(h, depth + 1));
    return;
  }
  if (!isHost(node)) return;
  for (const v of Object.values(node)) if (Array.isArray(v)) fillGaps(v, depth + 1);
}

/**
 * हर इंजन अपना टेक्निकल नतीजा इसी से होकर लौटाता है: साथ में आसान मतलब जुड़ जाता है।
 * मतलब बनाने में कोई दिक्कत आए तब भी टेक्निकल नतीजा सुरक्षित लौटता है।
 */
export function withPlain<T>(attach: (out: T) => unknown, out: T): T {
  try {
    attach(out);
  } catch (err) {
    console.warn('plain meaning: using automatic fallback', err);
    if (isHost(out)) (out as PlainHost).plain ??= autoPlain(out);
    if (Array.isArray(out)) out.filter(isHost).forEach((h) => (h.plain ??= autoPlain(h)));
  }
  fillGaps(out);
  return out;
}

/** Topic wording for a known id; a new id falls back to the engine's own title. */
function topicOf(map: Record<string, Pair>, id: string, titleHi?: string, titleEn?: string): Pair {
  return map[id] ?? [titleHi || 'यह विषय', titleEn || titleHi || 'this topic'];
}

/* ---------------------------------------------------------------------------
 * विवाह मिलान
 * ------------------------------------------------------------------------- */

const KOOTA_TOPIC: Record<AshtakootaItem['id'], Pair> = {
  varna: ['वर्ण', 'Varna'],
  vashya: ['वश्य', 'Vashya'],
  tara: ['तारा', 'Tara'],
  yoni: ['योनि', 'Yoni'],
  'graha-maitri': ['ग्रह मैत्री', 'Graha Maitri'],
  gana: ['गण', 'Gana'],
  bhakoot: ['भकूट', 'Bhakoot'],
  nadi: ['नाड़ी', 'Nadi'],
};

/** दोष और परिहार: मुहूर्त चिन्तामणि 6.21-37 */
function readKoota(k: AshtakootaItem): PlainReading {
  const t = topicOf(KOOTA_TOPIC, k.id, k.nameHi);
  const share = k.maxPoints > 0 ? k.obtained / k.maxPoints : 0;
  if (k.status === 'parihar') {
    return make('mixed', [`${t[0]} में कमी थी, पर ग्रंथ का परिहार लागू है।`, `${t[1]} falls short, but the text’s exception applies.`], ['इसलिए यह दोष नहीं गिना जाता।', 'So it is not counted as a fault.'], NONE);
  }
  const tone: PlainTone = k.status === 'dosh' || share < 0.34 ? 'care' : share >= 0.75 ? 'good' : 'mixed';
  const word: Pair = tone === 'care' ? ['कम', 'low'] : tone === 'good' ? ['अच्छा', 'good'] : ['बीच का', 'medium'];
  return make(tone, [`${t[0]} का मेल ${word[0]} है: ${k.maxPoints} में से ${k.obtained} अंक।`, `${t[1]} match is ${word[1]}: ${k.obtained} of ${k.maxPoints} points.`], NONE, NONE);
}

export function attachMilanPlain(report: AshtakootaMilanReport): AshtakootaMilanReport {
  report.kootas.forEach((k) => {
    k.plain = readKoota(k);
  });
  const m = report.manglikComparison;
  m.plain = m.compatible
    ? make('good', ['मंगल दोष इस जोड़ी में रुकावट नहीं है।', 'Mangal dosha is no obstacle for this couple.'], NONE, NONE)
    : make('care', ['मंगल दोष एक की कुंडली में है, दूसरे की में नहीं।', 'Mangal dosha is in one chart and not the other.'], ['पाराशर के अनुसार दोनों में हो, तभी यह कटता है।', 'By Parashara it is cancelled only when both have it.'], NONE);
  const got = report.totalObtained;
  const weak = report.kootas.filter((k) => k.status === 'dosh');
  const tone: PlainTone = got >= 24 && weak.length === 0 ? 'good' : got >= 18 ? 'mixed' : 'care';
  report.plain = make(
    tone,
    tone === 'good'
      ? [`36 में से ${got} गुण मिले, यानी मेल अच्छा है।`, `${got} of 36 points match, which is a good match.`]
      : tone === 'mixed'
        ? [`36 में से ${got} गुण मिले, यानी रिश्ता चल सकता है।`, `${got} of 36 points match, so the relationship can work.`]
        : [`36 में से ${got} गुण मिले, यानी मेल कम है।`, `${got} of 36 points match, which is a weak match.`],
    weak.length > 0
      ? [`ध्यान देने वाली बात: ${weak.map((k) => topicOf(KOOTA_TOPIC, k.id, k.nameHi)[0]).join('; ')}।`, `Needs attention: ${weak.map((k) => topicOf(KOOTA_TOPIC, k.id, k.nameHi)[1]).join('; ')}.`]
      : ['किसी एक बात में बड़ी रुकावट नहीं दिखती।', 'No single area shows a major obstacle.'],
    ['मिलकर और खुलकर बात करके फ़ैसला लें; अंक सिर्फ़ इशारा हैं।', 'Meet and talk openly before deciding; the score is only a hint.']
  );
  return report;
}

function readGunaDosha(d: GunaDoshaDetail): PlainReading {
  const [hi, en] = [d.nameHi, d.nameEn];
  if (d.status === 'clear') return make('good', [`‘${hi}’ इस जोड़ी में नहीं है।`, `‘${en}’ is not present.`], NONE, NONE);
  if (d.status === 'cancelled') {
    return make('mixed', [`‘${hi}’ था, पर ग्रंथ के परिहार से कट गया है।`, `‘${en}’ was present, but the text’s exception cancels it.`], ['इसलिए इसे दोष नहीं गिना जाता।', 'So it is not counted as a fault.'], NONE);
  }
  return make(d.status === 'high' ? 'care' : 'mixed', [`‘${hi}’ इस जोड़ी में है।`, `‘${en}’ is present.`], NONE, NONE);
}

export function attachQuickMilanPlain(report: NakshatraQuickMilanReport): NakshatraQuickMilanReport {
  report.kootas.forEach((k) => {
    k.plain = readKoota(k);
  });
  report.doshas.forEach((d) => {
    d.plain = readGunaDosha(d);
  });
  const got = report.totalObtained;
  const serious = report.doshaSummary.activeHighCount;
  const tone: PlainTone = got >= 24 && serious === 0 ? 'good' : got >= 18 && serious <= 1 ? 'mixed' : 'care';
  report.plain = make(
    tone,
    tone === 'good'
      ? [`36 में से ${got} गुण मिले, यानी मेल अच्छा है।`, `${got} of 36 points match, which is a good match.`]
      : tone === 'mixed'
        ? [`36 में से ${got} गुण मिले, यानी रिश्ता चल सकता है पर कुछ बातों पर समझ चाहिए।`, `${got} of 36 points match: workable, with some understanding needed.`]
        : [`36 में से ${got} गुण मिले${serious > 0 ? ` और ${serious} बड़ी बात पर ध्यान चाहिए` : ''}।`, `${got} of 36 points match${serious > 0 ? `, with ${serious} major point(s) to check` : ''}.`],
    NONE,
    tone === 'care'
      ? ['जल्दी हाँ या ना न करें; पूरी कुंडली मिलवाकर और मिलकर फ़ैसला लें।', 'Do not rush; match full charts and meet before deciding.']
      : ['एक-दूसरे से मिलकर, बात करके फ़ैसला लें; अंक सिर्फ़ इशारा हैं।', 'Meet and talk before deciding; the score is only a hint.']
  );
  return report;
}

/* ---------------------------------------------------------------------------
 * योग और दोष
 * ------------------------------------------------------------------------- */

const effectOf = (known: { effect: Pair; states?: Record<string, Pair> }, keys: string[] = []): Pair => {
  const found = keys.map((k) => known.states?.[k]).filter((x): x is Pair => Boolean(x));
  return found.length ? [found.map((x) => x[0]).join(' '), found.map((x) => x[1]).join(' ')] : known.effect;
};

/** योग का असर src/data/rules/yogas.json से आते हैं */
export function attachYogaPlain(
  report: KundaliYogasReport, everyday: (id: string) => { effect: Pair; states?: Record<string, Pair> } | undefined = () => undefined
): KundaliYogasReport {
  for (const y of report.yogas) {
    const known = everyday(y.id);
    if (!y.present) {
      y.plain = make(
        'mixed',
        [`‘${y.nameHi}’ आपकी कुंडली में नहीं बन रहा।`, `‘${y.nameHi}’ is not formed in your chart.`],
        NONE,
        NONE
      );
      continue;
    }
    if (!known) {
      y.plain = autoPlain(y);
      continue;
    }
    // हर्ष, सरल, विमल अपने आप में पूरे शुभ योग हैं; "आंशिक" सिर्फ़ राजयोग के लिए है
    const half = y.grade === 'partial' && y.id !== 'vipareeta-rajayoga';
    const tone: PlainTone = y.nature === 'neutralized' || half ? 'mixed' : y.nature === 'auspicious' ? 'good' : 'care';
    y.plain = make(
      tone,
      tone === 'good'
        ? ['यह आपकी कुंडली की एक अच्छी बात है।', 'This is a good point in your chart.']
        : half
          ? ['यह योग बना है, पर पूरा नहीं, इसलिए असर कम मानें।', 'This forms only in part, so expect a smaller effect.']
        : tone === 'mixed'
          ? ['यह कमज़ोरी बनी तो है, पर दूसरी अच्छी बातों ने इसका असर घटा दिया है।', 'This weakness exists, but other good factors have reduced it.']
          : ['यह एक ऐसी बात है जिस पर थोड़ा ध्यान रखना है, डरना नहीं।', 'This needs some attention, not fear.'],
      effectOf(known, y.plainKeys),
      NONE
    );
  }
  return report;
}

const DOSH_PLAIN: Record<KundaliDoshItem['id'], { topic: Pair; effect: Pair; action: Pair }> = {
  mangal: {
    topic: ['शादीशुदा जीवन', 'married life'],
    effect: ['पाराशर इसे शादीशुदा जीवन के लिए सावधानी वाली स्थिति मानते हैं।', 'Parashara treats this as a position that needs care in married life.'],
    action: ['शादी से पहले दोनों की कुंडली देखें; दोनों में यह योग हो तो असर नहीं माना जाता।', 'Check both charts before marriage; if both have it, it is not counted.'],
  },
  'kaal-sarp': {
    topic: ['काम में रुकावट और बेचैनी', 'delays and restlessness'],
    effect: ['मेहनत का फल देर से मिलता लग सकता है।', 'Results of hard work may seem to arrive late.'],
    action: ['एक समय में एक लक्ष्य रखें और बीच में न छोड़ें।', 'Keep one goal at a time and do not quit midway.'],
  },
  pitra: {
    topic: ['परिवार, पिता और बड़ों से रिश्ता', 'family, father and elders'],
    effect: ['घर की ज़िम्मेदारियाँ या बड़ों से मतभेद भारी लग सकते हैं।', 'Family duties or differences with elders may feel heavy.'],
    action: ['बड़ों से बात करें और उनकी याद में किसी ज़रूरतमंद की मदद करें।', 'Talk to elders and help someone in need in their memory.'],
  },
  grahan: {
    topic: ['आत्मविश्वास और मन की साफ़ सोच', 'confidence and clear thinking'],
    effect: ['कभी-कभी खुद पर शक या उलझन हो सकती है।', 'You may sometimes doubt yourself or feel confused.'],
    action: ['बड़े फ़ैसले लिखकर, सोचकर और किसी से पूछकर लें।', 'Write down, think over and discuss big decisions.'],
  },
  'guru-chandal': {
    topic: ['सही सलाह पहचानना', 'recognising good advice'],
    effect: ['ग़लत सलाह या शॉर्टकट से नुकसान हो सकता है।', 'Bad advice or shortcuts may cost you.'],
    action: ['सलाह दो भरोसेमंद लोगों से जाँचकर ही मानें।', 'Verify advice with two trusted people.'],
  },
  'sade-sati': {
    topic: ['ज़िम्मेदारी और धैर्य की परीक्षा', 'a test of patience and responsibility'],
    effect: ['काम ज़्यादा और नतीजा धीमा लग सकता है; यह दौर हमेशा नहीं रहता।', 'Work may feel heavy and results slow; this phase does end.'],
    action: NONE,
  },
};

export function attachDoshPlain(report: KundaliDoshReport): KundaliDoshReport {
  for (const d of report.items) {
    const t: { topic: Pair; effect: Pair; action: Pair } | undefined = DOSH_PLAIN[d.id];
    if (!t) {
      d.plain = autoPlain(d);
      continue;
    }
    if (!d.present) {
      d.plain = make(
        'good',
        ['यह दोष आपकी कुंडली में नहीं है।', 'This dosha is not in your chart.'],
        [`‘${t.topic[0]}’ को लेकर इसकी वजह से चिंता की ज़रूरत नहीं।`, `No need to worry about ${t.topic[1]} because of it.`],
        ['इसका कोई उपाय कराने की ज़रूरत नहीं।', 'No remedy is needed for it.']
      );
      continue;
    }
    const level: Pair =
      d.severityScore >= 3 ? ['असर ज़्यादा है', 'strong'] : d.severityScore === 2 ? ['असर मध्यम है', 'moderate'] : ['असर हल्का है', 'mild'];
    d.plain = make(
      d.severityScore >= 2 ? 'care' : 'mixed',
      [`यह ‘${t.topic[0]}’ से जुड़ी बात है और ${level[0]}।`, `This is about ${t.topic[1]}, and its effect is ${level[1]}.`],
      d.bookEffect ?? t.effect,
      t.action
    );
  }
  return report;
}

export function attachPitraPlain(report: PitraDoshAnalysisReport): PitraDoshAnalysisReport {
  const n = report.triggeredChecks.length;
  report.plain = !report.hasPitraDosh
    ? make(
        'good',
        ['पूर्वजों से जुड़ी कोई बड़ी रुकावट आपकी कुंडली में नहीं दिखती।', 'No major ancestral obstacle shows in your chart.'],
        ['इस वजह से काम या परिवार में परेशानी मानने की ज़रूरत नहीं।', 'No need to blame work or family trouble on this.'],
        ['बड़ों का सम्मान बनाए रखें, अलग उपाय ज़रूरी नहीं।', 'Keep respecting elders; no special remedy is needed.']
      )
    : make(
        report.intensity === 'mild' ? 'mixed' : 'care',
        [
          `कुंडली में ${n} संकेत मिले हैं, असर ${report.intensity === 'high' ? 'ज़्यादा' : report.intensity === 'moderate' ? 'मध्यम' : 'हल्का'} है।`,
          `${n} sign(s) found; the effect is ${report.intensity === 'high' ? 'strong' : report.intensity}.`,
        ],
        ['परिवार की ज़िम्मेदारी या पिता-बड़ों से रिश्ते में खिंचाव महसूस हो सकता है।', 'Family duties or ties with father and elders may feel strained.'],
        ['बड़ों की सेवा करें और अमावस्या पर किसी ज़रूरतमंद को भोजन दें; महँगी पूजा ज़रूरी नहीं।', 'Care for elders and feed someone in need on the new-moon day; costly rituals are not required.']
      );
  return report;
}

/* ---------------------------------------------------------------------------
 * जीवन की घटनाएँ, साल का फल, प्रश्न
 * ------------------------------------------------------------------------- */

const EVENT_TOPIC: Record<TurningPointCategory, Pair> = {
  career: ['काम-धंधे', 'career'],
  marriage: ['शादी और रिश्तों', 'marriage and relationships'],
  wealth: ['पैसे', 'money'],
  'turning-point': ['ज़िंदगी की दिशा', 'life direction'],
  'health-shift': ['सेहत और दिनचर्या', 'health and routine'],
  spiritual: ['मन की शांति और आस्था', 'inner peace and faith'],
};
const EVENT_ACTION: Record<TurningPointCategory, Pair> = {
  career: ['अपना हुनर और ज़रूरी कागज़ पहले से तैयार रखें।', 'Keep your skills and papers ready in advance.'],
  marriage: ['जल्दबाज़ी न करें, परिवार और साथी से खुलकर बात करें।', 'Do not rush; talk openly with family and partner.'],
  wealth: ['बचत बढ़ाएँ और बिना समझे पैसा न लगाएँ।', 'Raise savings and never invest blindly.'],
  'turning-point': ['बड़ा बदलाव सोच-समझकर, एक-एक कदम में करें।', 'Make big changes step by step.'],
  'health-shift': ['समय पर जाँच कराएँ और डॉक्टर की सलाह मानें।', 'Get regular check-ups and follow your doctor.'],
  spiritual: ['रोज़ कुछ समय खुद के लिए निकालें।', 'Keep some daily time for yourself.'],
};

export function attachLifeEventsPlain(report: LifeEventsPredictionReport): LifeEventsPredictionReport {
  for (const tp of report.turningPoints) {
    const t = topicOf(EVENT_TOPIC, tp.category, tp.categoryLabelHi);
    const big = tp.intensity === 'high';
    tp.plain = make(
      tp.category === 'health-shift' ? 'care' : tp.status === 'active' ? 'good' : 'mixed',
      tp.status === 'past'
        ? [`${tp.startAge} से ${tp.endAge} साल की उम्र में ${t[0]} में ${big ? 'बड़ा' : 'कुछ'} बदलाव का समय था।`, `Ages ${tp.startAge}–${tp.endAge} were a time of ${big ? 'big' : 'some'} change in ${t[1]}.`]
        : tp.status === 'active'
          ? [`अभी ${t[0]} में ${big ? 'बड़े' : 'कुछ'} बदलाव का समय चल रहा है।`, `Right now is a time of ${big ? 'big' : 'some'} change in ${t[1]}.`]
          : [`${tp.startAge} साल की उम्र के आसपास ${t[0]} में ${big ? 'बड़ा' : 'कुछ'} बदलाव आ सकता है।`, `Around age ${tp.startAge}, ${big ? 'big' : 'some'} change may come in ${t[1]}.`],
      tp.status === 'past'
        ? ['उस समय जो हुआ, उसका असर आज के फ़ैसलों में दिख सकता है।', 'What happened then may still shape your choices.']
        : ['यह पक्की घटना नहीं, तैयारी का इशारा है।', 'This is a cue to prepare, not a fixed event.'],
      tp.status === 'past' ? ['उस दौर से मिली सीख को आगे काम में लाएँ।', 'Use the lesson from that phase.'] : topicOf(EVENT_ACTION, tp.category, 'पहले से थोड़ी तैयारी रखें।', 'Prepare a little in advance.')
    );
  }

  const h = pct(report.spouseProfile.harmonyIndexPct);
  const ht = toneFromScore(h);
  report.spouseProfile.plain = make(
    ht,
    [`शादीशुदा जीवन में तालमेल का अंदाज़ा ${h}% है।`, `Estimated harmony in married life is ${h}%.`],
    ht === 'good'
      ? ['साथी से सहयोग और अपनापन मिलने के अच्छे संकेत हैं।', 'Good signs of support and warmth from your partner.']
      : ht === 'mixed'
        ? ['रिश्ता ठीक चलेगा, पर दोनों को थोड़ा झुकना होगा।', 'The bond works if both adjust a little.']
        : ['रिश्ते में समय, धैर्य और साफ़ बातचीत ज़्यादा चाहिए।', 'The bond needs more time, patience and clear talk.'],
    ['रोज़ थोड़ा समय बिना मोबाइल के साथ बिताएँ।', 'Spend some phone-free time together daily.']
  );

  for (const y of report.sensitiveYogas) {
    const clear = y.level === 'clear';
    const topic: Pair =
      y.id === 'divorce-separation'
        ? ['रिश्ते में खिंचाव', 'strain in the relationship']
        : y.id === 'maraka-longevity'
          ? ['सेहत का ध्यान', 'taking care of health']
          : ['भरोसा और वफ़ादारी', 'trust and loyalty'];
    y.plain = clear
      ? make(
          'good',
          [`‘${topic[0]}’ को लेकर कोई चिंता वाली बात नहीं दिखती।`, `Nothing worrying shows about ${topic[1]}.`],
          ['यह हिस्सा आपकी कुंडली में सामान्य है।', 'This part of your chart is normal.'],
          ['जैसा चल रहा है, वैसा ध्यान रखते रहें।', 'Carry on with ordinary care.']
        )
      : make(
          y.level === 'mild' ? 'mixed' : 'care',
          [`‘${topic[0]}’ पर ${y.level === 'mild' ? 'थोड़ा' : 'ज़्यादा'} ध्यान देने का इशारा है।`, `A cue to pay ${y.level === 'mild' ? 'a little' : 'more'} attention to ${topic[1]}.`],
          ['यह भविष्यवाणी नहीं है; आपके व्यवहार से नतीजा बदलता है।', 'This is not a prediction; your behaviour changes the outcome.'],
          y.id === 'maraka-longevity'
            ? ['नियमित जाँच कराएँ और कोई तकलीफ़ हो तो डॉक्टर को दिखाएँ।', 'Have regular check-ups and see a doctor about any problem.']
            : ['मन की बात छिपाएँ नहीं, साथी से समय पर बात करें।', 'Do not hide concerns; talk to your partner in time.']
        );
  }
  return report;
}

export function attachVarshaphalPlain(report: VarshaphalReport): VarshaphalReport {
  const s = pct(report.yearlyRatingScore);
  const tone = toneFromScore(s);
  report.plain = make(
    tone,
    [
      `यह साल आपके लिए ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'मिला-जुला' : 'सँभलकर चलने वाला'} है।`,
      `This year looks ${tone === 'good' ? 'good' : tone === 'mixed' ? 'mixed' : 'like one for caution'} for you.`,
    ],
    [munthaFal(report.muntha.houseInVarsha).hi, munthaFal(report.muntha.houseInVarsha).en],
    NONE
  );
  return report;
}

/** विषय और नतीजे के हिसाब से सिर्फ़ जवाब; असर और सलाह का श्लोक नहीं है */
const PRASHNA_TEXT: Record<PrashnaReading['topic']['id'], Record<PrashnaReading['verdictLevel'], Pair>> = {
  career: {
    'strong-yes': ['नौकरी या काम की बात बनने के अच्छे आसार हैं।', 'Your job or work matter looks likely to succeed.'],
    'yes-effort': ['नौकरी या काम बनेगा, पर मेहनत दिखानी पड़ेगी।', 'The job or work can happen, but you must show effort.'],
    delayed: ['नौकरी या काम में देर लग सकती है, रास्ता बंद नहीं है।', 'The job or work may take time, but the door is open.'],
    wait: ['अभी नौकरी बदलने या नया काम पकड़ने का समय नहीं दिखता।', 'This does not look like the time to change jobs or take on new work.'],
  },
  wealth: {
    'strong-yes': ['पैसे के मामले में जवाब अच्छा है, फ़ायदे के आसार हैं।', 'The answer on money is good; a gain looks likely.'],
    'yes-effort': ['पैसा आएगा, पर भाग-दौड़ के बाद।', 'Money can come, but after some running around.'],
    delayed: ['पैसा मिलने में देर हो सकती है।', 'Money may come late.'],
    wait: ['अभी पैसा लगाने या उधार देने का समय नहीं दिखता।', 'This does not look like the time to invest or lend.'],
  },
  marriage: {
    'strong-yes': ['शादी या रिश्ते की बात आगे बढ़ने के अच्छे आसार हैं।', 'The marriage or relationship looks likely to move ahead.'],
    'yes-effort': ['रिश्ता बनेगा, पर बातचीत से।', 'The relationship can work, through talking.'],
    delayed: ['रिश्ते की बात बन सकती है, पर समय लेकर।', 'The relationship can work out, but slowly.'],
    wait: ['अभी शादी या रिश्ते का पक्का फ़ैसला न करें।', 'Do not take a final decision on marriage or a relationship now.'],
  },
  travel: {
    'strong-yes': ['यात्रा या जगह बदलने का जवाब ‘हाँ’ है।', 'The answer on travel or moving is yes.'],
    'yes-effort': ['यात्रा होगी, पर तैयारी करनी पड़ेगी।', 'The trip can happen, with preparation.'],
    delayed: ['यात्रा टल सकती है या तारीख बदल सकती है।', 'The trip may be postponed or its date may change.'],
    wait: ['अभी यात्रा या जगह बदलना टालना अच्छा रहेगा।', 'It is better to put off travel or moving for now.'],
  },
  health: {
    'strong-yes': ['सेहत के लिए जवाब अच्छा है, सुधार के आसार हैं।', 'The answer on health is good; improvement looks likely.'],
    'yes-effort': ['सेहत सुधरेगी, पर अपना ध्यान रखना होगा।', 'Health can improve if you take care of yourself.'],
    delayed: ['सेहत में सुधार धीरे-धीरे होगा।', 'Health may improve slowly.'],
    wait: ['अभी सेहत पर ज़्यादा ध्यान देने की ज़रूरत है।', 'Health needs more attention right now.'],
  },
  general: {
    'strong-yes': ['मन में जो सोचा है, उसके पूरे होने के अच्छे आसार हैं।', 'What you have in mind looks likely to happen.'],
    'yes-effort': ['सोचा हुआ काम बनेगा, पर कोशिश से।', 'What you have in mind can happen, with effort.'],
    delayed: ['सोचा हुआ काम हो सकता है, पर देर से।', 'What you have in mind can happen, but later.'],
    wait: ['अभी जवाब ‘रुकिए’ है।', 'For now the answer is wait.'],
  },
};
const PRASHNA_TONE: Record<PrashnaReading['verdictLevel'], PlainTone> = {
  'strong-yes': 'good',
  'yes-effort': 'good',
  delayed: 'mixed',
  wait: 'care',
};

export function attachPrashnaPlain(r: PrashnaReading): PrashnaReading {
  const known: Pair | undefined = PRASHNA_TEXT[r.topic.id]?.[r.verdictLevel];
  r.plain = known ? make(PRASHNA_TONE[r.verdictLevel], known, NONE, r.topic.id === 'health' ? ['तकलीफ़ हो तो डॉक्टर को दिखाएँ; इस जवाब पर इलाज न रोकें।', 'If you are unwell, see a doctor; never stop treatment because of this.'] : NONE) : autoPlain(r);
  return r;
}

/* ---------------------------------------------------------------------------
 * सही समय
 * ------------------------------------------------------------------------- */

export function attachTimingPlain(r: TimingEvaluationResult): TimingEvaluationResult {
  const s = pct(r.overallScore);
  const best = r.bestTimeSlotsToday[0];
  const good = r.verdict === 'favorable';
  const mixed = r.verdict === 'moderate';
  r.plain = make(
    good ? 'good' : mixed ? 'mixed' : 'care',
    good
      ? [`इस काम के लिए समय अच्छा है (100 में ${s})।`, `The time is good for this (${s}/100).`]
      : mixed
        ? [`समय ठीक-ठाक है (100 में ${s}); काम हो सकता है, पर तैयारी के साथ।`, `The time is average (${s}/100): possible, with preparation.`]
        : [`अभी इस काम के लिए समय कमज़ोर है (100 में ${s})।`, `The time is weak for this right now (${s}/100).`],
    good
      ? ['लोगों का साथ और काम में आसानी मिलने के आसार हैं।', 'Support and ease are likely.']
      : mixed
        ? ['काम बनेगा, पर एक-दो चक्कर ज़्यादा लग सकते हैं।', 'It can work, with an extra round or two.']
        : ['जल्दबाज़ी की तो पैसे या समय का नुकसान हो सकता है।', 'Rushing may cost money or time.'],
    good
      ? best
        ? [`मुमकिन हो तो ${best.timeRange} के बीच शुरू करें।`, `If possible, start between ${best.timeRange}.`]
        : ['ज़रूरी बात आज ही आगे बढ़ाएँ।', 'Move the important part forward now.']
      : mixed
        ? ['कागज़, कीमत और शर्तें जाँचकर ही हाँ करें।', 'Say yes only after checking papers, price and terms.']
        : ['अभी जानकारी जुटाएँ, पक्का फ़ैसला बाद में लें।', 'Gather information now and decide later.']
  );
  return r;
}

const EVENT_NAME: Record<MuhuratEventCategoryId, Pair> = {
  vivah: ['शादी', 'a wedding'],
  'griha-pravesh': ['नए घर में जाने', 'moving into a new home'],
  'vahan-sampatti': ['गाड़ी या ज़मीन-मकान लेने', 'buying a vehicle or property'],
  'vyapar-arambh': ['नया काम-धंधा शुरू करने', 'starting a business'],
  'namakaran-mundan': ['नामकरण या मुंडन', 'a naming or mundan ceremony'],
  'bhoomi-pujan': ['मकान की नींव रखने', 'laying a foundation'],
};

export function plainMuhuratEntry(e: MuhuratDateEntry): PlainReading {
  const n = topicOf(EVENT_NAME, e.category, 'इस काम', 'this event');
  const top = e.quality === 'ati-shubh';
  return make(
    'good',
    [`यह दिन ${n[0]} के लिए ${top ? 'बहुत अच्छा' : 'अच्छा'} है।`, `This is a ${top ? 'very good' : 'good'} day for ${n[1]}.`],
    [`सबसे अच्छा समय ${e.primaryWindowRangeHi} है।`, `The best time is ${e.primaryWindowRangeHi}.`],
    [`${e.rahuKaalRangeHi} के बीच मुख्य काम शुरू न करें।`, `Do not start the main event during ${e.rahuKaalRangeHi}.`]
  );
}

export function attachRankedMuhuratPlain(list: RankedPersonalMuhurat[]): RankedPersonalMuhurat[] {
  for (const r of list) {
    const total = r.participantDetails.length;
    const ok = r.participantDetails.filter((p) => p.combinedShubh).length;
    const n = topicOf(EVENT_NAME, r.entry.category, 'इस काम', 'this event');
    r.plain = make(
      r.allAligned ? 'good' : r.hasAnySanyam ? 'care' : 'mixed',
      r.allAligned
        ? [`यह दिन ${n[0]} के लिए ${total > 1 ? 'सबके' : 'आपके'} लिए अच्छा है।`, `This day suits ${total > 1 ? 'everyone' : 'you'} for ${n[1]}.`]
        : [`दिन ${n[0]} के लिए अच्छा है, पर ${total} में से ${ok} के लिए ही पूरी तरह सही बैठता है।`, `The day is good for ${n[1]}, but fully suits only ${ok} of ${total}.`],
      [`${total} में से ${ok} के लिए चन्द्र और तारा, दोनों में से कोई मना नहीं करता।`, `Neither Moon nor star rules the day out for ${ok} of ${total}.`],
      r.allAligned
        ? [`${r.entry.primaryWindowRangeHi} के बीच शुरू करें।`, `Start between ${r.entry.primaryWindowRangeHi}.`]
        : ['हो सके तो सूची में इससे ऊपर वाला दिन चुनें।', 'If possible, choose a day higher in the list.']
    );
  }
  return list;
}

export function attachPlannedMuhuratPlain(list: PlannedMuhuratOption[]): PlannedMuhuratOption[] {
  for (const o of list) {
    // अच्छा: काम का दिन, शुद्ध लग्न और चन्द्र-तारा सब ठीक; कमज़ोर: दिन भी नहीं और चन्द्र-तारा में से एक भी नहीं
    const bala = Number(o.chandrabalaFavorable) + Number(o.tarabalaFavorable);
    const allowed = o.dayFits && o.lagnaPure;
    const tone = allowed && bala === 2 ? 'good' : allowed || bala === 2 ? 'mixed' : 'care';
    o.plain = make(
      tone,
      tone === 'good'
        ? ['इस काम के लिए यह समय आपके लिए अच्छा है।', 'This is a good time for you to do this.']
        : tone === 'mixed'
          ? ['यह समय चल जाएगा, पर सबसे अच्छा नहीं है।', 'This time will do, but it is not the best.']
          : ['यह समय कमज़ोर है, मजबूरी हो तभी चुनें।', 'A weak time; choose it only if you must.'],
      bala === 2
        ? ['चन्द्र और तारा, दोनों आपके साथ हैं।', 'Both the Moon and the star are with you.']
        : bala === 1
          ? [`${o.chandrabalaFavorable ? 'चन्द्र' : 'तारा'} साथ है, ${o.chandrabalaFavorable ? 'तारा' : 'चन्द्र'} नहीं।`, `The ${o.chandrabalaFavorable ? 'Moon' : 'star'} is with you, the ${o.chandrabalaFavorable ? 'star' : 'Moon'} is not.`]
          : ['चन्द्र और तारा, दोनों साथ नहीं हैं।', 'Neither the Moon nor the star is with you.'],
      [`${o.dayLabelHi}, ${o.timeRangeFormatted} के बीच शुरू करें।`, `Start on ${o.dayLabelEn}, ${o.timeRangeFormatted}.`]
    );
  }
  return list;
}

/* ---------------------------------------------------------------------------
 * ग्रहों की चाल
 * ------------------------------------------------------------------------- */

export function attachIngressPlain(data: PlanetaryIngressTimelineData): PlanetaryIngressTimelineData {
  for (const ev of data.ingresses) {
    ev.plain = ev.natalMoonHouse
      ? readTransit(ev.planetKey, ev.natalMoonHouse, ev.planetNameHi, ev.planetNameEn)
      : make('mixed', [`${ev.planetNameHi} अपनी राशि बदल रहा है।`, `${ev.planetNameEn} is changing its sign.`], NONE, NONE);
  }
  return data;
}

export function attachGrahanPlain(list: EvaluatedGrahanEvent[]): EvaluatedGrahanEvent[] {
  for (const g of list) {
    if (g.daysUntil < 0) {
      g.plain = make('mixed', ['यह ग्रहण बीत चुका है।', 'This eclipse is already over.'], NONE, NONE);
      continue;
    }
    // पीयूषधारा 4.6: जो ग्रहण दिखे नहीं, उसका दोष नहीं
    if (!g.sutakApplicable) {
      g.plain = make('mixed', ['यह ग्रहण आपके चुने हुए शहर में नहीं दिखेगा या बस हल्की छाया है।', 'This eclipse is not visible in your city, or is only a faint shadow.'], ['जो ग्रहण न दिखे, उसका न सूतक है, न शुभ-अशुभ फल।', 'An eclipse you cannot see has no sutak and no good or bad result.'], NONE);
      continue;
    }
    const r = grahanFal(g.natalHouseFromMoon);
    const care = g.personalTone === 'sanyam';
    const sun: Pair = g.kind === 'surya' ? ['सूरज को नंगी आँख से न देखें। ', 'Never look at the Sun with bare eyes. '] : NONE;
    g.plain = make(
      g.personalTone === 'shubh' ? 'good' : g.personalTone === 'madhyam' ? 'mixed' : 'care',
      [`यह ग्रहण आपकी चन्द्र राशि से ${g.natalHouseFromMoon}वें स्थान में है।`, `This eclipse falls in place ${g.natalHouseFromMoon} from your Moon sign.`],
      [r.hi, r.en],
      [
        `${sun[0]}${care ? 'दोष की शान्ति के लिए जप और शक्ति के अनुसार दान बताया गया है। ' : ''}बीमार हों तो सूतक में भी खाना और दवा न रोकें।`,
        `${sun[1]}${care ? 'The text advises prayer and giving what you can. ' : ''}If you are ill, do not stop food or medicine for sutak.`,
      ]
    );
  }
  return list;
}

export function attachVakriPlain(list: VakriRetrogradeWindow[]): VakriRetrogradeWindow[] {
  for (const w of list) {
    const r = gocharAny(w.planetKey, w.natalHouseFromMoon);
    w.plain = make(
      r.tone,
      w.isCurrentlyActive
        ? [`${w.planetNameHi} अभी उल्टी चाल में है, आपकी चन्द्र राशि से ${w.natalHouseFromMoon}वें घर में।`, `${w.planetNameEn} is retrograde now, in house ${w.natalHouseFromMoon} from your Moon sign.`]
        : [`${pct(w.daysUntilStart)} दिन बाद ${w.planetNameHi} उल्टी चाल शुरू करेगा, आपकी चन्द्र राशि से ${w.natalHouseFromMoon}वें घर में।`, `${w.planetNameEn} turns retrograde in ${pct(w.daysUntilStart)} days, in house ${w.natalHouseFromMoon} from your Moon sign.`],
      [`इस घर में रहने का फल: ${r.hi}`, `Result of its transit in this house: ${r.en}`],
      NONE
    );
  }
  return list;
}

export function attachTransitMapPlain(data: CosmicTransitMapData): CosmicTransitMapData {
  for (const ev of data.ingresses) ev.plain = readTransit(ev.planetKey, ev.moonHouse, ev.planetNameHi, ev.planetNameEn);
  for (const tr of data.natalTriggers) {
    tr.plain = make('mixed', [`इस दिन ${tr.planetNameHi} आपके जन्म के ${tr.targetNameHi} के पास से गुज़रेगा।`, `On this day ${tr.planetNameEn} passes close to your birth ${tr.targetNameEn}.`], NONE, NONE);
  }
  return data;
}

export function attachGocharImpactPlain<T extends GocharImpactEvaluation>(ev: T, key: PlanetKey, house: number): T {
  ev.plain = readTransit(key, house, ev.planetTitleHi.replace(' गोचर', ''), cap(key));
  return ev;
}

/* ---------------------------------------------------------------------------
 * दशा
 * ------------------------------------------------------------------------- */

export function attachDashaAlertPlain(a: AntardashaTransitionAlertInfo | null): AntardashaTransitionAlertInfo | null {
  if (!a) return a;
  const now = FORCE[a.currentAntar.key];
  const next = FORCE[a.incomingAntar.key];
  const d = Math.max(0, pct(a.daysUntil));
  a.plain = make(
    'mixed',
    [`${d} दिन बाद आपकी ज़िंदगी का ${a.isMahadashaShiftAlso ? 'एक बड़ा' : 'नया छोटा'} दौर शुरू होगा।`, `In ${d} days a ${a.isMahadashaShiftAlso ? 'major' : 'new smaller'} phase of life begins.`],
    [`अब तक ज़ोर ‘${now[0]}’ पर था, आगे ‘${next[0]}’ पर रहेगा।`, `The focus moves from ${now[1]} to ${next[1]}.`],
    NONE
  );
  return a;
}

/** fal: अन्तर्दशा का फल और महादशा की पंक्ति, src/data/rules/dasha.json से; कुंडली न हो तो नहीं */
export function attachDashaAnalysisPlain(r: ComprehensiveDashaAnalysis, fal?: { tone: PlainTone; hi: string; en: string }): ComprehensiveDashaAnalysis {
  const tier = r.guidance.harmonyTier;
  r.plain = make(
    fal?.tone ?? (tier === 'sensitive' ? 'care' : tier === 'balanced' ? 'mixed' : 'good'),
    [`अभी ${r.mahaPlanet.nameHi} का बड़ा दौर और उसमें ${r.antarPlanet.nameHi} का छोटा दौर चल रहा है।`, `You are in the ${r.antarPlanet.nameEn} sub-period of the ${r.mahaPlanet.nameEn} period.`],
    fal ? [fal.hi, fal.en] : NONE,
    NONE
  );
  return r;
}

type DashaRow = AntardashaTimelineItem | PratyantardashaTimelineItem;

function readDashaRow(p: DashaRow): PlainReading {
  const f = FORCE[p.planet.key];
  const a = area(p.natalHouse);
  const tone: PlainTone = p.tone === 'auspicious' ? 'good' : p.tone === 'sensitive' ? 'care' : 'mixed';
  return make(
    tone,
    p.status === 'completed'
      ? [`यह बीता हुआ समय ‘${f[0]}’ का था।`, `This past period was about ${f[1]}.`]
      : p.status === 'active'
        ? [`अभी का समय ‘${f[0]}’ का है।`, `The current period is about ${f[1]}.`]
        : [`आने वाला यह समय ‘${f[0]}’ का होगा।`, `This coming period will be about ${f[1]}.`],
    tone === 'good'
      ? [`‘${a[0]}’ में अच्छे नतीजे के आसार हैं।`, `Good results are likely in ${a[1]}.`]
      : tone === 'care'
        ? [`‘${a[0]}’ में सँभलकर चलना ठीक रहेगा।`, `Go carefully in ${a[1]}.`]
        : [`‘${a[0]}’ में बदलाव या मिला-जुला असर दिख सकता है।`, `Expect change or mixed results in ${a[1]}.`],
    NONE
  );
}

function readDashaShift(t: DashaTransitionAnalysis): PlainReading {
  const from = FORCE[t.fromPlanet.key];
  const to = FORCE[t.toPlanet.key];
  return make(
    t.severity === 'smooth' ? 'good' : t.severity === 'pivotal' ? 'mixed' : 'care',
    [`ज़ोर ‘${from[0]}’ से हटकर ‘${to[0]}’ पर आ रहा है।`, `The focus is moving from ${from[1]} to ${to[1]}.`],
    t.severity === 'smooth'
      ? ['बदलाव आराम से होगा, बड़ी हलचल नहीं दिखती।', 'The change should be smooth.']
      : t.severity === 'pivotal'
        ? ['काम या सोच की दिशा साफ़ बदल सकती है।', 'Your work or thinking may clearly change direction.']
        : ['इन दिनों मन अस्थिर या काम अटका लग सकता है।', 'You may feel unsettled or stuck in these days.'],
    NONE
  );
}

export function attachDashaRowsPlain<T extends DashaRow>(rows: T[]): T[] {
  for (const p of rows) {
    p.plain = readDashaRow(p);
    if (p.transitionFromPrev) p.transitionFromPrev.plain = readDashaShift(p.transitionFromPrev);
  }
  return rows;
}

export function attachTransitOverlayPlain(o: DashaTransitOverlayData): DashaTransitOverlayData {
  const hits = o.planets.filter((p) => p.occupiesMahaHouse || p.occupiesAntarHouse || p.aspectsMahaHouse || p.aspectsAntarHouse);
  const helpful = hits.filter((p) => p.role === 'benefic').length;
  const heavy = hits.filter((p) => p.role === 'malefic').length;
  const tone: PlainTone = heavy > helpful ? 'care' : helpful > heavy ? 'good' : 'mixed';
  const a = o.antarNatalHouse ? area(o.antarNatalHouse) : null;
  o.plain = make(
    tone,
    [`आपके चल रहे दौर पर आज ${helpful} मददगार और ${heavy} दबाव वाले ग्रहों का असर है।`, `${helpful} helpful and ${heavy} pressing planets affect your current phase today.`],
    tone === 'good'
      ? [`${a ? `‘${a[0]}’ में ` : ''}सहारा मिलने के आसार हैं।`, `Support is likely${a ? ` in ${a[1]}` : ''}.`]
      : tone === 'care'
        ? [`${a ? `‘${a[0]}’ में ` : ''}थोड़ा दबाव लग सकता है।`, `Some pressure is likely${a ? ` in ${a[1]}` : ''}.`]
        : ['असर बराबर का है, न बहुत अच्छा न बुरा।', 'The effect is evenly balanced.'],
    NONE
  );
  return o;
}

/* ---------------------------------------------------------------------------
 * पंचांग और आज का दिन
 * ------------------------------------------------------------------------- */

const LIMB_TOPIC: Record<PanchangLimbDetail['key'], Pair> = {
  tithi: ['चाँद के हिसाब से आज का दिन', 'today by the Moon’s calendar'],
  vara: ['आज का वार', 'today’s weekday'],
  nakshatra: ['चाँद आज जिस तारा-समूह में है', 'the star group the Moon is in today'],
  yoga: ['सूरज और चाँद का आज का मेल', 'how the Sun and Moon combine today'],
  karana: ['दिन का यह आधा हिस्सा', 'this half of the lunar day'],
};

export function attachPanchangPlain(p: PanchangData): PanchangData {
  for (const l of p.limbs) {
    const t = topicOf(LIMB_TOPIC, l.key, l.labelHi);
    const tone = toneFromQuality(l.quality);
    l.plain = make(
      tone,
      [`यह ${t[0]} बताता है; आज यह ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'सामान्य' : 'कमज़ोर'} है।`, `This shows ${t[1]}; today it is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'average' : 'weak'}.`],
      tone === 'good' ? ['शुभ काम के लिए ठीक है।', 'Suited to auspicious work.'] : tone === 'care' ? ['शुभ काम इसमें शुरू न करें।', 'Do not begin auspicious work in it.'] : NONE,
      NONE
    );
  }
  return p;
}

export function attachMomentPlain(m: MomentInspection): MomentInspection {
  const tone = toneFromQuality(m.overallQuality);
  const clash = m.activeShubh.length > 0 && m.activeAshubh.length > 0;
  m.plain = make(
    tone,
    clash
      ? ['इस समय अच्छे और टालने वाले, दोनों असर एक साथ हैं।', 'Good and not-so-good influences overlap at this time.']
      : tone === 'good'
        ? ['यह समय अच्छा है।', 'This is a good time.']
        : tone === 'mixed'
          ? ['यह समय सामान्य है।', 'This is an ordinary time.']
          : ['यह समय नए काम के लिए अच्छा नहीं माना जाता।', 'This time is not considered good for new work.'],
    m.activeAshubh.length > 0
      ? ['शुभ काम इस समय शुरू न करें; रोज़ के काम कर सकते हैं।', 'Do not begin auspicious work now; everyday work is fine.']
      : tone === 'good'
        ? ['शुभ काम शुरू करने के लिए ठीक है।', 'Suited to beginning auspicious work.']
        : NONE,
    NONE
  );
  return m;
}

export function attachGhatiPlain(s: VedicGhatiClockState): VedicGhatiClockState {
  for (const m of s.allMuhurats) {
    const tone = toneFromQuality(m.quality);
    m.plain = make(
      tone,
      [`यह करीब 48 मिनट का हिस्सा ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'सामान्य' : 'कमज़ोर'} है।`, `This roughly 48-minute slot is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'average' : 'weak'}.`],
      tone === 'care' ? ['शुभ काम इसमें शुरू न करें।', 'Do not begin auspicious work in it.'] : NONE,
      NONE
    );
  }
  for (const slot of [s.activeMuhurat, s.nextMuhurat]) {
    const src = slot && s.allMuhurats.find((m) => m.index === slot.index);
    if (slot && src) slot.plain = src.plain;
  }
  return s;
}

export function attachMonthlyTrendPlain(t: MonthlyCosmicTrendSummary): MonthlyCosmicTrendSummary {
  const total = Math.max(1, t.days.length);
  const good = t.hasNatalMoon ? t.favorableChandrabalaCount : t.auspiciousDaysCount;
  const tone = toneFromScore((good / total) * 100, 55, 35);
  const next = t.days.find((d) => d.dayIndex >= t.selectedDayIndex && (t.hasNatalMoon ? d.isChandrabalaFavorable : d.tithiQuality !== 'ashubh'));
  t.plain = make(
    tone,
    [`इन ${total} दिनों में ${good} दिन ${t.hasNatalMoon ? 'आपके मन और काम के लिए' : 'सबके लिए'} अच्छे हैं।`, `${good} of these ${total} days are good ${t.hasNatalMoon ? 'for your mind and work' : 'in general'}.`],
    tone === 'good'
      ? ['ज़्यादातर दिन हल्के और काम वाले रहेंगे।', 'Most days should feel light and productive.']
      : ['अच्छे और थके हुए दिन बारी-बारी से आएँगे।', 'Good and tiring days will alternate.'],
    next
      ? [`ज़रूरी काम के लिए अगला अच्छा दिन ${next.dateLabelHi} है।`, `The next good day for important work is ${next.dateLabelEn}.`]
      : ['ज़रूरी काम चार्ट के अच्छे दिनों पर रखें।', 'Put important work on the good days in the chart.']
  );
  return t;
}

export function attachAlignmentPlain(s: CosmicAlignmentSummary): CosmicAlignmentSummary {
  const m = s.moonFocus;
  const known = m.isChandrabalaFavorable !== undefined;
  const good = m.isChandrabalaFavorable === true;
  const a = m.chandrabalaHouse ? area(m.chandrabalaHouse) : null;
  s.plain = make(
    !known ? 'mixed' : good ? 'good' : 'care',
    !known
      ? ['आज का यह हाल सबके लिए सामान्य है; अपना देखने के लिए जन्म विवरण डालें।', 'This is general for everyone; add birth details for your own.']
      : good
        ? ['आज मन आपका साथ देगा।', 'Your mind is on your side today.']
        : ['आज मन थोड़ा भारी या बिखरा रह सकता है।', 'Your mind may feel heavy or scattered today.'],
    a ? [`दिन का ध्यान ‘${a[0]}’ पर ज़्यादा रहेगा।`, `The day leans toward ${a[1]}.`] : [m.headlineHi, m.headlineEn],
    [m.actionableTipHi, m.actionableTipEn]
  );
  return s;
}

/* ---------------------------------------------------------------------------
 * ग्रहों की ताकत, चार्ट और व्यवहार
 * ------------------------------------------------------------------------- */

function readStrength(key: PlanetKey, tone: PlainTone): PlainReading {
  const f = FORCE[key];
  return make(
    tone,
    tone === 'good'
      ? [`‘${f[0]}’ आपकी मज़बूत बात है।`, `${f[1]} is one of your strong points.`]
      : tone === 'mixed'
        ? [`‘${f[0]}’ ठीक-ठाक है, न बहुत मज़बूत न कमज़ोर।`, `${f[1]} is average for you.`]
        : [`‘${f[0]}’ में आपको ज़्यादा मेहनत करनी पड़ सकती है।`, `${f[1]} may need extra effort from you.`],
    tone === 'good'
      ? ['इससे जुड़े काम आपको दूसरों से आसान लगेंगे।', 'Related work will feel easier to you than to others.']
      : tone === 'mixed'
        ? ['अभ्यास से यह आसानी से बेहतर होता है।', 'It improves easily with practice.']
        : ['इससे जुड़े काम में देर या झिझक हो सकती है।', 'You may face delay or hesitation in related work.'],
    NONE
  );
}

export function attachShadbalaPlain(r: ShadbalaReport): ShadbalaReport {
  for (const p of r.rankedList) {
    p.plain = readStrength(p.key, p.strengthRatio >= 1.1 ? 'good' : p.strengthRatio >= 0.9 ? 'mixed' : 'care');
  }
  for (const p of Object.values(r.planets)) p.plain ??= r.rankedList.find((x) => x.key === p.key)?.plain;
  return r;
}

export function attachGrahaPowerPlain(r: KundaliGrahaPowerReport): KundaliGrahaPowerReport {
  for (const p of r.planetProfiles) {
    p.plain = readStrength(p.planet.key, p.strengthTier === 'diluted' ? 'care' : p.strengthTier === 'moderate' ? 'mixed' : 'good');
  }
  for (const h of r.multiPlanetHouses) {
    const a = area(h.houseNumber);
    const lead = FORCE[h.dominantProfile.planet.key];
    const tone: PlainTone = h.netHarmony === 'harmonious' ? 'good' : h.netHarmony === 'tense' ? 'care' : 'mixed';
    h.plain = make(
      tone,
      [`‘${a[0]}’ पर एक साथ ${h.occupants.length} ग्रहों का असर है, सबसे ज़्यादा ज़ोर ‘${lead[0]}’ का है।`, `${h.occupants.length} planets act on your ${a[1]} together; ${lead[1]} leads.`],
      tone === 'good'
        ? ['ये एक-दूसरे की मदद करते हैं, इसलिए इस हिस्से में सहारा मिलता है।', 'They help each other, so this area is supported.']
        : tone === 'care'
          ? ['ये आपस में खींचतान करते हैं, इसलिए यहाँ मन में दुविधा रह सकती है।', 'They pull against each other, so you may feel torn here.']
          : ['कभी मदद, कभी उलझन, दोनों दिखेंगे।', 'You will see both help and confusion here.'],
      NONE
    );
  }
  const s = r.strongestPlanet.planet.key;
  const w = r.weakestPlanet.planet.key;
  r.plain = make(
    toneFromScore(r.overallChartPower, 65, 45),
    [`आपकी सबसे बड़ी ताकत ‘${FORCE[s][0]}’ है।`, `Your biggest strength is ${FORCE[s][1]}.`],
    [`सबसे ज़्यादा मेहनत ‘${FORCE[w][0]}’ में लगेगी।`, `${FORCE[w][1]} needs the most work.`],
    NONE
  );
  return r;
}

export function attachCouplePlain(r: CouplePowerDominanceReport): CouplePowerDominanceReport {
  const e = pct(r.energyMatchPct);
  const risk = r.overpoweringRiskLevel;
  const lead = r.overallLeader === 'person1' ? r.person1Name : r.overallLeader === 'person2' ? r.person2Name : null;
  r.plain = make(
    risk === 'elevated' ? 'care' : toneFromScore(e),
    lead
      ? [`घर के फ़ैसलों में ${lead} की बात ज़्यादा चल सकती है।`, `${lead} may have more say in decisions at home.`]
      : ['दोनों की बात बराबर चलेगी।', 'Both will have an equal say.'],
    [
      `तालमेल ${e}% है; ${risk === 'elevated' ? 'एक के हावी होने से दूसरे को दबा हुआ लग सकता है।' : risk === 'moderate' ? 'कभी-कभी एक को लग सकता है कि उसकी नहीं सुनी गई।' : 'किसी के दबने का डर कम है।'}`,
      `Harmony is ${e}%; ${risk === 'elevated' ? 'one may feel overpowered.' : risk === 'moderate' ? 'one may sometimes feel unheard.' : 'little risk of either feeling overpowered.'}`,
    ],
    lead
      ? ['पैसे और परिवार के बड़े फ़ैसले दोनों की हाँ से ही लें।', 'Take big money and family decisions only when both agree.']
      : ['ज़िम्मेदारियाँ साफ़-साफ़ बाँट लें।', 'Divide responsibilities clearly.']
  );
  return r;
}

export function attachJaiminiPlain(r: JaiminiProfileReport): JaiminiProfileReport {
  const soul = r.atmakaraka.planetKey;
  const work = r.amatyakaraka.planetKey;
  const love = r.darakaraka.planetKey;
  r.plain = make(
    'mixed',
    [`आपका आत्मकारक ${r.atmakaraka.planetNameHi} है: सबसे ज़्यादा अंश वाला और कारकों में मुखिया।`, `Your Atmakaraka is ${cap(soul)}: the planet with the most degrees and chief among the karakas.`],
    [`मन्त्री का स्थान ${r.amatyakaraka.planetNameHi} का और जीवनसाथी का कारक ${r.darakaraka.planetNameHi} है।`, `${cap(work)} holds the minister’s place and ${cap(love)} signifies the spouse.`],
    NONE
  );
  return r;
}

const VARGA_TOPIC: Record<VargaChartId, Pair> = {
  D1: ['पूरी ज़िंदगी', 'life as a whole'],
  D2: ['पैसा और बचत', 'money and savings'],
  D3: ['भाई-बहन और हिम्मत', 'siblings and courage'],
  D4: ['घर और ज़मीन-जायदाद', 'home and property'],
  D7: ['बच्चे', 'children'],
  D9: ['शादी और भीतर की ताकत', 'marriage and inner strength'],
  D10: ['नौकरी और कारोबार', 'job and business'],
  D12: ['माता-पिता', 'parents'],
  D16: ['गाड़ी और आराम', 'vehicles and comforts'],
  D20: ['पूजा और साधना', 'worship and practice'],
  D24: ['पढ़ाई', 'education'],
  D27: ['ताकत और कमज़ोरी', 'strengths and weaknesses'],
  D40: ['अच्छे-बुरे फल', 'good and bad effects'],
  D45: ['स्वभाव और चरित्र', 'character'],
  D30: ['मुश्किलें और उनसे बचाव', 'difficulties and protection'],
  D60: ['पुराने संस्कार और गहरी आदतें', 'deep habits and past impressions'],
  chalit: ['ग्रह असल में किस हिस्से में असर देते हैं', 'which area planets really affect'],
};

export function attachVargaPlain(c: ComputedVargaChart): ComputedVargaChart {
  const t = topicOf(VARGA_TOPIC, c.meta.id, c.meta.domainHi);
  const strong = c.placements.filter((p) => p.dignity === 'exalted' || p.dignity === 'own');
  const weak = c.placements.filter((p) => p.dignity === 'debilitated');
  const tone: PlainTone = strong.length > weak.length ? 'good' : weak.length > strong.length ? 'care' : 'mixed';
  c.plain = make(
    tone,
    [`यह चार्ट ‘${t[0]}’ के बारे में है; इसमें ${strong.length} ग्रह मज़बूत और ${weak.length} कमज़ोर हैं।`, `This chart is about ${t[1]}: ${strong.length} planets are strong and ${weak.length} weak.`],
    ['उच्च और अपनी राशि का ग्रह पूरा फल देता है, नीच का सबसे कम।', 'A planet in its exaltation or own sign gives full results; a debilitated one gives the least.'],
    NONE
  );
  return c;
}

const SECTION_TOPIC: Record<KundaliDeepSectionId, Pair> = {
  overview: ['आपकी पूरी कुंडली', 'your overall chart'],
  'lagna-main': ['आपका स्वभाव और सेहत', 'your nature and health'],
  'rashi-chakra': ['आपका मन और सोच', 'your mind and thinking'],
  'graha-sthiti': ['ग्रहों की ताकत', 'the strength of your planets'],
  ashtakavarga: ['ज़िंदगी के मज़बूत और कमज़ोर हिस्से', 'the strong and weak areas of life'],
  'remedies-dashboard': ['आपके लिए उपाय', 'your remedies'],
  'kundali-yogas': ['कुंडली की ख़ास अच्छी-बुरी बातें', 'the special good and bad points'],
  'dosh-analysis': ['कुंडली की रुकावटें', 'the obstacles in your chart'],
  'graha-nakshatra-remedies': ['ग्रहों के उपाय', 'planet remedies'],
  'dosh-remedies': ['रुकावटें कम करने के उपाय', 'ways to reduce obstacles'],
  'gochar-timeline': ['आने वाले समय में ग्रहों का असर', 'upcoming planetary effects'],
  'vimshottari-dasha': ['ज़िंदगी का चल रहा दौर', 'your current life phase'],
  'kundali-milan': ['रिश्ते का मेल', 'relationship match'],
  'panchang-compatibility': ['दिन और आपका तालमेल', 'how the day suits you'],
};

export function attachSectionPlain(s: SectionDeepAnalysis): SectionDeepAnalysis {
  const t = topicOf(SECTION_TOPIC, s.sectionId, s.titleHi);
  const tone: PlainTone = s.verdictTone === 'positive' ? 'good' : s.verdictTone === 'caution' ? 'care' : 'mixed';
  const remedy = s.homeRemediesHi[0];
  s.plain = make(
    tone,
    [
      `‘${t[0]}’ का हाल ${tone === 'good' ? 'अच्छा है' : tone === 'mixed' ? 'मिला-जुला है' : 'थोड़ा ध्यान माँगता है'}।`,
      `${t[1]}: ${tone === 'good' ? 'good' : tone === 'mixed' ? 'mixed' : 'needs some attention'}.`,
    ],
    tone === 'good'
      ? ['इस मामले में आपको कम रुकावट और ज़्यादा सहारा मिलता है।', 'You get more support and fewer obstacles here.']
      : tone === 'mixed'
        ? ['कुछ बातें आसानी से बनेंगी, कुछ में समय लगेगा।', 'Some things come easily, others take time.']
        : ['यहाँ जल्दबाज़ी से परेशानी बढ़ सकती है, धैर्य से घटेगी।', 'Haste adds trouble here; patience reduces it.'],
    remedy ? [`घर पर इतना करें: ${remedy.stepHi}`, `At home: ${remedy.stepHi}`] : ['रोज़ की अच्छी आदतें बनाए रखें।', 'Keep up good daily habits.']
  );
  return s;
}

export function attachPulsePlain(p: DailyBehaviourPulse): DailyBehaviourPulse {
  const s = pct(p.harmonyScore);
  const tone = toneFromScore(s, 75, 60);
  const a = area(p.chandraHouseFromNatal);
  p.plain = make(
    tone,
    [`आज मन का हाल ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'ठीक-ठाक' : 'थोड़ा कमज़ोर'} है (100 में ${s})।`, `Your mood today is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'fair' : 'a little low'} (${s}/100).`],
    [`सोच बार-बार ‘${a[0]}’ की तरफ़ जा सकती है।`, `Your thoughts may keep going to ${a[1]}.`],
    [p.doActionHi, p.doActionEn]
  );
  return p;
}

const NATURE: Record<string, { m: Pair; e: Pair; a: Pair }> = {
  अग्नि: {
    m: ['आप जल्दी फ़ैसला लेने वाले और जोश वाले इंसान हैं।', 'You are quick to decide and full of drive.'],
    e: ['काम झट से शुरू करते हैं, पर गुस्सा भी जल्दी आ सकता है।', 'You start fast, but may also get angry fast.'],
    a: ['जवाब देने से पहले दस तक गिनें।', 'Count to ten before replying.'],
  },
  पृथ्वी: {
    m: ['आप भरोसेमंद और टिककर काम करने वाले इंसान हैं।', 'You are dependable and steady.'],
    e: ['काम पूरा करते हैं, पर बदलाव से हिचक सकते हैं।', 'You finish things, but may resist change.'],
    a: ['महीने में एक नई चीज़ आज़माएँ।', 'Try one new thing each month.'],
  },
  वायु: {
    m: ['आप सोचने-बोलने वाले और मिलनसार इंसान हैं।', 'You are thoughtful, talkative and social.'],
    e: ['विचार बहुत आते हैं, पर ध्यान बँट सकता है।', 'Ideas come easily, but focus may scatter.'],
    a: ['एक समय में एक ही काम करें।', 'Do one thing at a time.'],
  },
  जल: {
    m: ['आप भावुक और दूसरों को समझने वाले इंसान हैं।', 'You are emotional and understand others well.'],
    e: ['लोग आप पर भरोसा करते हैं, पर बात दिल पर लग सकती है।', 'People trust you, but you may take things to heart.'],
    a: ['थकान हो तो थोड़ा समय अकेले, शांति से बिताएँ।', 'When tired, take some quiet time alone.'],
  },
};

export function attachNaturePlain(p: NatalBehaviourProfile): NatalBehaviourProfile {
  const key = Object.keys(NATURE).find((k) => p.tattvaHi.includes(k)) ?? 'पृथ्वी';
  const n = NATURE[key];
  p.plain = make('good', n.m, n.e, n.a);
  return p;
}

/* ---------------------------------------------------------------------------
 * हाथ, अंगूठा, चेहरा
 * ------------------------------------------------------------------------- */

const LINE_TOPIC: Record<HandLineReading['key'], Pair> = {
  life: ['ऊर्जा और सेहत की आदतें', 'energy and health habits'],
  head: ['सोचने और फ़ैसले लेने की क्षमता', 'thinking and deciding'],
  heart: ['प्यार और रिश्ते', 'love and relationships'],
  fate: ['काम और करियर', 'work and career'],
  sun: ['नाम और पहचान', 'name and recognition'],
};

export function plainHandReading(r: HandPhotoAnalysisResponse): PlainReading {
  if (!r.isValidHand) {
    return make(
      'care',
      ['फ़ोटो में हथेली साफ़ नहीं दिखी।', 'The palm is not clear in the photo.'],
      ['इस फ़ोटो से निकला नतीजा भरोसे लायक नहीं है।', 'A result from this photo is not reliable.'],
      ['अच्छी रोशनी में खुली हथेली की नई फ़ोटो लें।', 'Take a new photo of your open palm in good light.']
    );
  }
  const sorted = [...r.majorLines].sort((a, b) => b.strength - a.strength);
  const top = sorted[0];
  const low = sorted[sorted.length - 1];
  if (!top || !low) {
    return make('mixed', ['हाथ की रेखाएँ सामान्य हैं।', 'Your palm lines are ordinary.'], ['कोई बहुत अलग बात नहीं दिखी।', 'Nothing unusual was seen.'], ['इसे मनोरंजन और सोच-विचार के लिए देखें।', 'Treat this as food for thought.']);
  }
  return make(
    toneFromScore(sorted.reduce((s, l) => s + l.strength, 0) / sorted.length, 72, 55),
    [`आपके हाथ में सबसे मज़बूत रेखा ‘${topicOf(LINE_TOPIC, top.key, top.nameHi, top.nameEn)[0]}’ वाली है।`, `The strongest line on your palm is about ${topicOf(LINE_TOPIC, top.key, top.nameHi, top.nameEn)[1]}.`],
    [`सबसे हल्की रेखा ‘${topicOf(LINE_TOPIC, low.key, low.nameHi, low.nameEn)[0]}’ वाली है, इसलिए वहाँ ज़्यादा ध्यान चाहिए।`, `The faintest is about ${topicOf(LINE_TOPIC, low.key, low.nameHi, low.nameEn)[1]}, so give that more care.`],
    NONE
  );
}

export function attachHandPlain(r: HandPhotoAnalysisResponse): HandPhotoAnalysisResponse {
  r.plain = plainHandReading(r);
  return r;
}

export function plainThumbReading(r: AngoothaAnalysisResult): PlainReading {
  if (!r.isValidThumb) {
    return make(
      'care',
      ['फ़ोटो में अंगूठा साफ़ नहीं दिखा।', 'The thumb is not clear in the photo.'],
      ['इस फ़ोटो से निकला नतीजा भरोसे लायक नहीं है।', 'A result from this photo is not reliable.'],
      ['अच्छी रोशनी में पास से नई फ़ोटो लें।', 'Take a new close photo in good light.']
    );
  }
  const gap = r.willpowerPct - r.logicPct;
  const sure = r.patternConfidence >= 60;
  return make(
    sure ? 'good' : 'mixed',
    gap > 5
      ? ['आपमें ठान लेने की ताकत सोच-विचार से ज़्यादा है।', 'Your determination is stronger than your habit of weighing things.']
      : gap < -5
        ? ['आप करने से पहले बहुत सोचते हैं।', 'You think a lot before acting.']
        : ['आपमें ठान लेने और सोचने, दोनों का अच्छा संतुलन है।', 'Your determination and thinking are well balanced.'],
    gap > 5
      ? ['काम पूरा करते हैं, पर कभी ज़िद भी हो सकती है।', 'You finish things, but can be stubborn.']
      : gap < -5
        ? ['ग़लती कम होती है, पर मौका छूट सकता है।', 'You make fewer mistakes but may miss chances.']
        : ['फ़ैसले आम तौर पर संभलकर और समय पर होते हैं।', 'Your decisions are usually careful and timely.'],
    !sure
      ? ['पहचान पक्की नहीं है, एक और साफ़ फ़ोटो से जाँच लें।', 'The match is not certain; check with another clear photo.']
      : NONE
  );
}

export function attachThumbPlain(r: AngoothaAnalysisResult): AngoothaAnalysisResult {
  r.plain = plainThumbReading(r);
  return r;
}

export function plainFaceReading(r: SamudrikaPhotoAnalysisResult): PlainReading {
  if (!r.isValidSubject) {
    return make(
      'care',
      ['फ़ोटो में चेहरा या शरीर साफ़ नहीं दिखा।', 'The face or body is not clear in the photo.'],
      ['इस फ़ोटो से निकला नतीजा भरोसे लायक नहीं है।', 'A result from this photo is not reliable.'],
      ['सीधे कैमरे की तरफ़ देखकर, अच्छी रोशनी में नई फ़ोटो लें।', 'Face the camera in good light and retake it.']
    );
  }
  if (!r.facial.faceDetected) {
    return make(
      'mixed',
      ['फ़ोटो से सिर्फ़ खड़े होने का ढंग समझ आया, चेहरा नहीं।', 'Only the posture could be read, not the face.'],
      [`खड़े होने का ढंग 100 में ${pct(r.body.postureScore)} है।`, `Posture scores ${pct(r.body.postureScore)}/100.`],
      ['कंधे सीधे रखकर बैठें और चेहरे की अलग फ़ोटो भी लें।', 'Sit with straight shoulders and take a separate face photo.']
    );
  }
  const b = r.facial.triBhag;
  const top = ([[b.upperThirdPct, ['माथा', 'forehead']], [b.middleThirdPct, ['बीच का हिस्सा', 'middle part']], [b.lowerThirdPct, ['नीचे का हिस्सा', 'lower part']]] as [number, Pair][]).sort((x, y) => y[0] - x[0])[0];
  return make(
    toneFromScore(r.overallHarmonyScore),
    [`चेहरे के तीन हिस्सों में ‘${top[1][0]}’ सबसे बड़ा है (${pct(top[0])}%)।`, `Of the three parts of your face, the ${top[1][1]} is the largest (${pct(top[0])}%).`],
    ['यह पुरानी मान्यता पर आधारित अंदाज़ा है, आपकी सुंदरता या काबिलियत का नंबर नहीं।', 'This is a traditional guess, not a score of beauty or ability.'],
    ['इसे अपने बारे में सोचने का इशारा मानें, फ़ैसले का आधार नहीं।', 'Use it to reflect, not to decide.']
  );
}

export function attachFacePlain(r: SamudrikaPhotoAnalysisResult): SamudrikaPhotoAnalysisResult {
  r.plain = plainFaceReading(r);
  return r;
}

/* ---------------------------------------------------------------------------
 * अंक विद्या और नाड़ी
 * ------------------------------------------------------------------------- */

/** कीरो, Book of Numbers, अंक 1 से 9 के अध्याय */
const NUMBER_TRAIT: Record<number, Pair> = {
  1: ['नया रचने और आगे रहने', 'creating and leading'],
  2: ['नरमी और कल्पना', 'gentleness and imagination'],
  3: ['ऊँचा लक्ष्य और अनुशासन', 'ambition and discipline'],
  4: ['अलग सोच और सुधार', 'an opposite view and reform'],
  5: ['तेज़ सोच और जल्दी फ़ैसले', 'quick thought and quick decisions'],
  6: ['आकर्षण और स्नेह', 'charm and affection'],
  7: ['अपनी स्वतंत्र सोच', 'independent thought'],
  8: ['गहराई और मज़बूत स्वभाव', 'depth and a strong nature'],
  9: ['जुझारूपन और हिम्मत', 'fighting spirit and courage'],
};
const trait = (n: number): Pair => NUMBER_TRAIT[n > 9 ? ((n - 1) % 9) + 1 : n] ?? NUMBER_TRAIT[1];

export function attachNamePlain(r: DetailedNameAnalysis): DetailedNameAnalysis {
  const t = trait(r.singleNumber);
  const c = pct(r.compatibilityScore);
  const tone = toneFromScore(c);
  r.plain = make(
    tone,
    [`नाम का अंक ${r.singleNumber} है; कीरो इसे ‘${t[0]}’ से जोड़ते हैं।`, `The name number is ${r.singleNumber}; Cheiro links it with ${t[1]}.`],
    [
      `जन्म के अंक से इसका मेल ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'बीच का' : 'कम'} है।`,
      `Its match with your birth number is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'medium' : 'low'}.`,
    ],
    tone === 'care'
      ? ['नाम बदलना ज़रूरी नहीं; चाहें तो स्पेलिंग के विकल्प नीचे आज़माकर देखें।', 'No need to change your name; try spelling options below if you like.']
      : NONE
  );
  return r;
}

export function attachLoShuPlain(r: LoShuGridResult): LoShuGridResult {
  const full = r.planes.filter((p) => p.status === 'complete').length;
  const missing = r.missingNumbers.slice(0, 3);
  r.plain = make(
    full >= 2 ? 'good' : full === 1 ? 'mixed' : 'care',
    [`आपकी जन्मतिथि में ${9 - r.missingNumbers.length} अंक मौजूद हैं और ${r.missingNumbers.length} नहीं हैं।`, `Your birth date has ${9 - r.missingNumbers.length} of the 9 digits; ${r.missingNumbers.length} are missing.`],
    missing.length
      ? [`जो अंक नहीं हैं वे बताते हैं कि ‘${missing.map((n) => trait(n)[0]).join('’, ‘')}’ सीखनी पड़ेगी।`, `The missing ones point to what you must learn: ${missing.map((n) => trait(n)[1]).join(', ')}.`]
      : ['सभी गुण मौजूद हैं, यह अच्छा संतुलन है।', 'All qualities are present: a good balance.'],
    missing.length ? [`शुरुआत ‘${trait(missing[0])[0]}’ से करें, रोज़ थोड़ा अभ्यास।`, `Begin with ${trait(missing[0])[1]}, a little daily.`] : ['इसी संतुलन को बनाए रखें।', 'Keep this balance.']
  );
  return r;
}

export function attachCyclePlain(r: PersonalCycleReport): PersonalCycleReport {
  const y = trait(r.personalYear);
  const m = trait(r.personalMonth);
  r.plain = make(
    'mixed',
    [`यह साल आपके लिए ‘${y[0]}’ का है।`, `This year is about ${y[1]} for you.`],
    [`इस महीने ज़ोर ‘${m[0]}’ पर रहेगा।`, `This month leans toward ${m[1]}.`],
    r.personalYear === 1
      ? ['नौ साल का नया चक्र शुरू है, नई शुरुआत करें।', 'A new nine-year cycle begins; start afresh.']
      : r.personalYear === 9
        ? ['पुराने अधूरे काम समेटें, नया अगले साल शुरू करें।', 'Wrap up old work; start new things next year.']
        : ['इसी विषय से जुड़ा एक लक्ष्य चुनकर पूरा करें।', 'Pick one goal on this theme and finish it.']
  );
  return r;
}

export function attachVibrationPlain(r: VibrationCheckResult): VibrationCheckResult {
  const tone: PlainTone = r.compatibility === 'caution' ? 'care' : r.compatibility === 'neutral' ? 'mixed' : 'good';
  r.plain = make(
    tone,
    [`यह अंक आपके जन्म के अंक से ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'ठीक-ठाक' : 'कम'} मिलता है।`, `This number is ${tone === 'good' ? 'a good' : tone === 'mixed' ? 'a fair' : 'a weak'} match for your birth number.`],
    ['कीरो घर का नंबर वही चुनने को कहते हैं जो जन्म और नाम के अंक से मिले।', 'Cheiro advises a house number that agrees with your birth and name numbers.'],
    NONE
  );
  return r;
}

export function attachNadiPlain(r: NandiNadiReport): NandiNadiReport {
  for (const k of r.kandams) {
    const a = area(k.kandamNumber);
    k.plain = make('mixed', [`यह हिस्सा आपके ‘${a[0]}’ के बारे में है।`, `This house is about your ${a[1]}.`], [k.predictionHi, k.predictionEn], NONE);
  }
  return r;
}

/* ---------------------------------------------------------------------------
 * सभी पद्धतियों का मिला-जुला नतीजा
 * ------------------------------------------------------------------------- */

const DECISION_TOPIC: Record<ConsensusDecisionId, Pair> = {
  'career-switch': ['नौकरी या काम बदलना', 'changing job or work'],
  'property-vehicle': ['घर, ज़मीन या गाड़ी लेना', 'buying a home, land or vehicle'],
  'legal-contract': ['करार या कानूनी काम', 'contracts or legal work'],
  'marriage-partnership': ['शादी या साझेदारी', 'marriage or partnership'],
  'medical-wellness': ['सेहत से जुड़ा कदम', 'a health-related step'],
  'foreign-travel': ['विदेश या लंबी यात्रा', 'foreign or long travel'],
};

export function attachConsensusPlain(list: GrandConsensusDecisionResult[]): GrandConsensusDecisionResult[] {
  for (const d of list) {
    const t = topicOf(DECISION_TOPIC, d.id, d.titleHi, d.titleEn);
    const go = d.verdictTier === 'strong_go';
    const mid = d.verdictTier === 'proceed_with_care';
    d.plain = make(
      go ? 'good' : mid ? 'mixed' : 'care',
      go
        ? [`‘${t[0]}’ के लिए अभी ‘हाँ’ है।`, `It is a yes for ${t[1]} now.`]
        : mid
          ? [`‘${t[0]}’ कर सकते हैं, पर सँभलकर।`, `You can go for ${t[1]}, carefully.`]
          : [`‘${t[0]}’ के लिए अभी रुकना बेहतर है।`, `It is better to wait on ${t[1]}.`],
      [`${d.totalEngines} तरीकों से जाँचा: ${d.agreeCount} ने हाँ, ${d.mixedCount} ने ठीक-ठाक और ${d.cautionCount} ने सावधानी कहा।`, `Checked ${d.totalEngines} ways: ${d.agreeCount} yes, ${d.mixedCount} average, ${d.cautionCount} caution.`],
      d.id === 'medical-wellness'
        ? ['इलाज का फ़ैसला डॉक्टर की सलाह से ही लें, इसे देखकर टालें नहीं।', 'Decide treatment only with your doctor; never delay because of this.']
        : go
          ? ['कागज़ और पैसे का हिसाब जाँचकर आगे बढ़ें।', 'Check papers and money, then go ahead.']
          : mid
            ? ['पहले छोटा कदम उठाएँ, नतीजा देखकर बड़ा।', 'Take a small step first, then a bigger one.']
            : ['तब तक तैयारी और बचत करें।', 'Prepare and save until then.']
    );
  }
  return list;
}

export function attachDiscrepancyPlain(r: DiscrepancyResolverReport): DiscrepancyResolverReport {
  const c = pct(r.coherenceScore);
  const tone = toneFromScore(c);
  r.plain = make(
    tone,
    [`अलग-अलग तरीकों के नतीजे ${c}% एक जैसे हैं।`, `Results from different methods agree ${c}%.`],
    tone === 'good'
      ? ['इसलिए इस समय के नतीजे पर ज़्यादा भरोसा कर सकते हैं।', 'So you can rely on this result more.']
      : ['कुछ तरीके हाँ और कुछ ना कह रहे हैं, इसलिए मन में दुविधा हो सकती है।', 'Some say yes and some no, so you may feel unsure.'],
    tone === 'good' ? ['जो तय किया है, उस पर चलें।', 'Go with what you decided.'] : ['लंबे समय वाले नतीजे को पहले मानें और फ़ैसला थोड़ा टालें।', 'Trust the long-term result first and wait a little.']
  );
  for (const card of r.resolutions) {
    const g = pct(card.gapPoints);
    const calm = card.severity === 'harmony';
    card.plain = make(
      calm ? 'good' : card.severity === 'tension' ? 'mixed' : 'care',
      calm
        ? ['यहाँ दोनों तरीके लगभग एक ही बात कह रहे हैं।', 'Both methods say nearly the same thing here.']
        : [`यहाँ दोनों तरीकों में ${g} अंक का फ़र्क है।`, `The two methods differ by ${g} points here.`],
      calm ? ['इस नतीजे पर भरोसा किया जा सकता है।', 'You can trust this result.'] : ['एक लंबे समय की बात करता है, दूसरा अभी की।', 'One speaks of the long term, the other of now.'],
      [card.bridgeRemedyHi, card.bridgeRemedyEn]
    );
  }
  return r;
}

export function attachConvergencePlain(list: TripleConvergenceMonth[]): TripleConvergenceMonth[] {
  for (const m of list) {
    const tier = m.convergenceTier;
    const tone: PlainTone = tier === 'dual_caution' ? 'care' : tier === 'balanced' ? 'mixed' : 'good';
    m.plain = make(
      tone,
      [
        `${m.labelHi} आपके लिए ${tier === 'triple_golden' ? 'बहुत अच्छा' : tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'सामान्य' : 'सँभलकर चलने वाला'} महीना है।`,
        `${m.labelEn} looks ${tier === 'triple_golden' ? 'very good' : tone === 'good' ? 'good' : tone === 'mixed' ? 'average' : 'like a month for caution'}.`,
      ],
      [`3 में से ${m.alignedPositiveCount} तरीके इस महीने को अच्छा बता रहे हैं।`, `${m.alignedPositiveCount} of 3 methods call this month good.`],
      tone === 'good'
        ? ['बड़ा काम या ज़रूरी मुलाक़ात इसी महीने रखें।', 'Plan big work or key meetings this month.']
        : tone === 'mixed'
          ? ['चल रहे काम पूरे करें।', 'Finish the work in hand.']
          : ['बड़ा खर्च और नई शुरुआत अगले अच्छे महीने तक टालें।', 'Put off big spending and new starts to a better month.']
    );
  }
  return list;
}

export function attachKarmicPlain(r: KarmicAuditReport): KarmicAuditReport {
  const from = area(r.ketuHouse);
  const to = area(r.rahuHouse);
  r.plain = make(
    r.activeRinCount === 0 ? 'good' : r.activeRinCount <= 2 ? 'mixed' : 'care',
    [`पुरानी आदतों या अधूरी ज़िम्मेदारियों के ${r.totalRinCount} में से ${r.activeRinCount} संकेत आपकी कुंडली में हैं।`, `${r.activeRinCount} of ${r.totalRinCount} signs of old habits or unfinished duties appear in your chart.`],
    [`मन पुराने ढंग से ‘${from[0]}’ में लौटता है, जबकि आगे बढ़ने का रास्ता ‘${to[0]}’ में है।`, `You fall back on ${from[1]}, while growth lies in ${to[1]}.`],
    r.activeRinCount === 0 ? ['नई दिशा में बेझिझक कदम बढ़ाएँ।', 'Move in the new direction freely.'] : ['एक पुरानी अधूरी बात चुनें और इस महीने पूरी करें।', 'Pick one unfinished matter and close it this month.']
  );
  return r;
}

export function attachTriClockPlain(r: LiveTriClockPilotReport): LiveTriClockPilotReport {
  for (const s of [r.currentEntry, r.nextPeakEntry, ...r.slots]) {
    if (!s) continue;
    const tone: PlainTone = s.verdictTier === 'triple_green' ? 'good' : s.verdictTier === 'steady' ? 'mixed' : 'care';
    s.plain = make(
      tone,
      [
        tone === 'good' ? 'यह समय आपके लिए बहुत अच्छा है।' : tone === 'mixed' ? 'यह समय सामान्य है।' : 'यह समय आराम का है, नई शुरुआत का नहीं।',
        tone === 'good' ? 'This is a very good time for you.' : tone === 'mixed' ? 'This is an ordinary time.' : 'This is a time to rest, not to start.',
      ],
      tone === 'good' ? ['बात मनवाना और काम शुरू करना आसान रहेगा।', 'Persuading and starting will be easier.'] : tone === 'mixed' ? ['रोज़ का काम ठीक चलेगा।', 'Routine work will go fine.'] : ['ज़ोर लगाने पर थकान ज़्यादा, नतीजा कम मिल सकता है।', 'Pushing may tire you with little result.'],
      tone === 'care' ? [s.avoidHi, s.avoidEn] : [s.bestUseHi, s.bestUseEn]
    );
  }
  return r;
}

export function attachCrisisPlain(list: CrisisResolutionReport[]): CrisisResolutionReport[] {
  for (const c of list) {
    const safe = c.priorityLevel === 'protected';
    const mid = c.priorityLevel === 'moderate';
    const s = pct(c.resilienceScore);
    const first = c.remedies[0];
    c.plain = make(
      safe ? 'good' : mid ? 'mixed' : 'care',
      safe
        ? [`इस परेशानी से आप काफ़ी बचे हुए हैं (बचाव ${s}%)।`, `You are fairly protected from this problem (${s}%).`]
        : mid
          ? [`यह परेशानी कभी-कभी आ सकती है (बचाव ${s}%)।`, `This problem may come up at times (protection ${s}%).`]
          : [`इस हिस्से पर अभी ध्यान देना ज़रूरी है (बचाव ${s}%)।`, `This area needs attention now (protection ${s}%).`],
      safe ? ['छोटी दिक्कत जल्दी निकल जाएगी।', 'Small troubles pass quickly.'] : mid ? ['आदत ठीक रही तो बात बढ़ेगी नहीं।', 'With good habits it will not grow.'] : ['अनदेखी करने पर यही बात बार-बार सामने आ सकती है।', 'If ignored, it may keep coming back.'],
      c.id === 'health-sluggish' || c.id === 'mental-anxiety'
        ? ['तकलीफ़ बनी रहे तो डॉक्टर से मिलें; उपाय इलाज की जगह नहीं लेते।', 'If it persists, see a doctor; remedies do not replace treatment.']
        : first
          ? [first.actionHi, first.actionEn]
          : ['एक छोटी अच्छी आदत आज से शुरू करें।', 'Start one small good habit today.']
    );
  }
  return list;
}

/* ---------------------------------------------------------------------------
 * सपने और वास्तु
 * ------------------------------------------------------------------------- */

export function plainDreamSymbol(s: DreamSymbolMeta): PlainReading {
  const tone: PlainTone = s.auspiciousLean === 'shubh' ? 'good' : s.auspiciousLean === 'caution' ? 'care' : 'mixed';
  return make(
    tone,
    tone === 'good'
      ? ['परंपरा में यह सपना अच्छा माना जाता है।', 'Tradition considers this dream good.']
      : tone === 'care'
        ? ['यह सपना सावधान रहने का इशारा माना जाता है, बुरी घटना का नहीं।', 'This dream is taken as a cue for care, not a bad event.']
        : ['यह सपना मन में चल रही बात दिखाता है।', 'This dream reflects what is on your mind.'],
    ['सपना अक्सर दिन भर की सोच और चिंता से आता है।', 'Dreams often come from the day’s thoughts and worries.'],
    NONE
  );
}

export function plainVastuSector(s: VastuSectorInfo): PlainReading {
  return make(
    'mixed',
    [`इस दिशा के लिए ये कमरे या काम बताए गए हैं: ${s.idealUsesHi.slice(0, 2).join(', ')}।`, `Rooms or uses named for this direction: ${s.idealUsesEn.slice(0, 2).join(', ')}.`],
    NONE,
    NONE
  );
}

/* ---------------------------------------------------------------------------
 * आज के अंक और परिवार
 * ------------------------------------------------------------------------- */

/** आज का निजी स्कोर: सबसे मज़बूत और सबसे कमज़ोर हिस्से से मतलब बनता है। */
// सीमाएँ वही जो सर्व-शास्त्र निर्णय में हैं (66/54 पूरे दिन की, 68 हर हिस्से की), ताकि दोनों मोड एक ही बात कहें
export function plainDayScore(input: {
  overall: number;
  parts: { id: 'manobal' | 'karmabal' | 'arthabal' | 'arogyabal'; score: number }[];
}): PlainReading {
  const names: Record<string, Pair> = {
    manobal: ['मन', 'mood'],
    karmabal: ['काम', 'work'],
    arthabal: ['पैसा', 'money'],
    arogyabal: ['शरीर की ताकत', 'physical energy'],
  };
  const tips: Record<string, Pair> = {
    manobal: ['भावुक होकर कोई बड़ा फ़ैसला न लें।', 'Do not take a big decision while emotional.'],
    karmabal: ['आज का सिर्फ़ एक ज़रूरी काम तय करके पूरा करें।', 'Pick one important task and finish it.'],
    arthabal: ['आज बड़ा खर्च या निवेश न करें।', 'Avoid big spending or investing today.'],
    arogyabal: ['पानी पिएँ, हल्का खाएँ और समय पर सोएँ।', 'Drink water, eat light and sleep on time.'],
  };
  const sorted = [...input.parts].sort((a, b) => b.score - a.score);
  const top = sorted[0];
  const low = sorted[sorted.length - 1];
  const tone = toneFromScore(input.overall, 66, 54);
  return make(
    tone,
    [`आज का दिन आपके लिए ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'ठीक-ठाक' : 'थोड़ा धीमा'} है।`, `Today looks ${tone === 'good' ? 'good' : tone === 'mixed' ? 'fair' : 'a little slow'} for you.`],
    [`सबसे अच्छा ‘${names[top.id][0]}’ रहेगा, सबसे कम ज़ोर ‘${names[low.id][0]}’ में है।`, `Your ${names[top.id][1]} is strongest today; ${names[low.id][1]} is weakest.`],
    low.score >= 68 ? ['सोचा हुआ काम आज आगे बढ़ाएँ।', 'Go ahead today with what you planned.'] : tips[low.id]
  );
}

/** आज का सबके लिए शुभता स्कोर (काम, यात्रा, पैसा, शांति)। */
export function plainReadiness(s: { overall: number; work: number; travel: number; finance: number; peace: number }): PlainReading {
  const rows: [number, Pair][] = [
    [s.work, ['काम', 'work']],
    [s.travel, ['यात्रा', 'travel']],
    [s.finance, ['पैसे के मामले', 'money matters']],
    [s.peace, ['पूजा और आराम', 'prayer and rest']],
  ];
  rows.sort((a, b) => b[0] - a[0]);
  const best = rows[0][1];
  const least = rows[rows.length - 1][1];
  const tone = toneFromScore(s.overall, 78, 62);
  return make(
    tone,
    [`पंचांग के हिसाब से आज का दिन सबके लिए ${tone === 'good' ? 'बहुत अच्छा' : tone === 'mixed' ? 'अच्छा' : 'सँभलकर चलने वाला'} है।`, `By the calendar, today is, for everyone, ${tone === 'good' ? 'very good' : tone === 'mixed' ? 'good' : 'a day for care'}.`],
    [`आज ‘${best[0]}’ के लिए दिन सबसे अच्छा और ‘${least[0]}’ के लिए सबसे कम अच्छा है।`, `Best for ${best[1]}, least good for ${least[1]}.`],
    tone === 'care' ? ['ज़रूरी काम ही करें, नई शुरुआत बाद में।', 'Do only what is necessary; start new things later.'] : ['ज़रूरी काम नीचे बताए अच्छे समय पर रखें।', 'Place important work in the good time shown below.']
  );
}

/** परिवार के एक सदस्य का आज का हाल। */
export function plainFamilyDay(input: { starQuality: string; moonQuality: string; saturnActive: boolean }): PlainReading {
  const weak = [input.starQuality, input.moonQuality].filter((q) => q === 'sanyam').length;
  const good = [input.starQuality, input.moonQuality].filter((q) => q === 'shubh').length;
  const tone: PlainTone = weak > 0 ? 'care' : good === 2 ? 'good' : 'mixed';
  return make(
    tone,
    [`इनके लिए आज का दिन ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'सामान्य' : 'थोड़ा कमज़ोर'} है।`, `Today is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'average' : 'a little weak'} for them.`],
    input.saturnActive
      ? ['इन दिनों ज़िम्मेदारियाँ और थकान ज़्यादा लग सकती है; यह दौर हमेशा नहीं रहता।', 'Duties and tiredness may feel heavier these days; this phase ends.']
      : ['कोई लंबा भारी दौर नहीं चल रहा।', 'No long heavy phase is running.'],
    tone === 'care' ? ['आज इनसे बहस न करें, थोड़ा साथ दें।', 'Avoid arguments with them today; be supportive.'] : ['ज़रूरी काम या बात आज की जा सकती है।', 'Important work or talks can happen today.']
  );
}

/* ---------------------------------------------------------------------------
 * शेयर, PDF और बाकी पन्नों के लिए
 * ------------------------------------------------------------------------- */

const clock = (minutes: number): string => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** पूरे दिन का एक मतलब: पाँचों अंगों की गिनती और दिन के समय से। */
export function plainPanchangDay(p: PanchangData): PlainReading {
  const total = p.limbs.length;
  const good = p.limbs.filter((l) => l.quality === 'ati-shubh' || l.quality === 'shubh').length;
  const weak = p.limbs.filter((l) => l.quality === 'ashubh').length;
  const tone: PlainTone = weak >= 2 ? 'care' : good >= 3 ? 'good' : 'mixed';
  const abhijit = p.shubhMuhurats.find((m) => m.id === 'abhijit');
  const best = abhijit && cleanPart(abhijit, p.ashubhKaals.filter((k) => k.quality === 'ashubh'));
  const avoid = p.ashubhKaals.find((k) => k.id === 'rahu-kaal');
  return make(
    tone,
    [`आज का दिन कुल मिलाकर ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'सामान्य' : 'सँभलकर चलने वाला'} है।`, `Overall today is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'average' : 'a day for care'}.`],
    [`पंचांग की ${total} में से ${good} बातें अच्छी हैं${weak > 0 ? ` और ${weak} कमज़ोर` : ''}।`, `${good} of ${total} Panchang factors are good${weak > 0 ? ` and ${weak} weak` : ''}.`],
    [
      `${best ? `ज़रूरी काम ${clock(best.startMinutes)} से ${clock(best.endMinutes)} के बीच करें। ` : ''}${avoid ? `${clock(avoid.startMinutes)} से ${clock(avoid.endMinutes)} तक नया काम शुरू न करें।` : ''}`,
      `${best ? `Do important work between ${clock(best.startMinutes)} and ${clock(best.endMinutes)}. ` : ''}${avoid ? `Do not start new work from ${clock(avoid.startMinutes)} to ${clock(avoid.endMinutes)}.` : ''}`,
    ]
  );
}

export function attachRashifalPlain(r: ComputedDailyRashifal): ComputedDailyRashifal {
  const a = area(r.gocharHouse);
  const tone: PlainTone = r.forecast.toneLevel === 'sanyam' ? 'care' : 'good';
  r.plain = make(
    tone,
    [`${r.rashiMeta.nameHi} राशि के लिए आज का दिन ${r.forecast.toneLevel === 'uttam' ? 'बहुत अच्छा' : tone === 'good' ? 'अच्छा' : 'धीमा'} है।`, `Today is ${r.forecast.toneLevel === 'uttam' ? 'very good' : tone === 'good' ? 'good' : 'slow'} for ${r.rashiMeta.nameEn}.`],
    [`मन का ध्यान ‘${a[0]}’ पर ज़्यादा रहेगा।`, `Your mind will lean toward ${a[1]}.`],
    tone === 'good' ? ['अपना सबसे ज़रूरी काम आज आगे बढ़ाएँ।', 'Move your most important task forward today.'] : ['बड़े फ़ैसले और बहस टालें, रोज़ का काम निपटाएँ।', 'Avoid big decisions and arguments; finish routine work.']
  );
  return r;
}

export function plainFestival(ev: UpcomingVedicEvent): PlainReading {
  const when: Pair =
    ev.daysAhead <= 0 ? ['आज है', 'is today'] : ev.daysAhead === 1 ? ['कल है', 'is tomorrow'] : [`${ev.daysAhead} दिन बाद है`, `is in ${ev.daysAhead} days`];
  const fast = ev.category === 'vrata';
  return make(
    'good',
    [`${ev.titleHi} ${when[0]}।`, `${ev.titleHi} ${when[1]}.`],
    fast
      ? ['इस दिन बहुत लोग व्रत रखते हैं और पूजा करते हैं।', 'Many people fast and pray on this day.']
      : ['लोग इस दिन पूजा करते हैं और परिवार के साथ समय बिताते हैं।', 'People pray and spend time with family on this day.'],
    fast
      ? ['सेहत ठीक न हो तो व्रत न रखें, सिर्फ़ प्रार्थना भी काफ़ी है।', 'If you are unwell, skip the fast; a prayer is enough.']
      : ['घर में दीप जलाएँ और किसी ज़रूरतमंद की मदद करें।', 'Light a lamp at home and help someone in need.']
  );
}

/** कोई रत्न इस कुंडली के लिए कैसा है: रत्न चुनने वाले इंजन के नतीजे से। */
export function plainGemstone(
  key: PlanetKey,
  slots: readonly { planetKey: PlanetKey; tone: 'benefic' | 'avoid' }[]
): PlainReading {
  const hit = slots.find((s) => s.planetKey === key);
  const f = FORCE[key];
  if (hit?.tone === 'avoid') {
    return make(
      'care',
      ['यह रत्न आपकी कुंडली के लिए ठीक नहीं माना जाता।', 'This stone is not considered right for your chart.'],
      [`यह ‘${f[0]}’ से जुड़ा है और आपके लिए रुकावट बढ़ा सकता है, ऐसा माना जाता है।`, `It relates to ${f[1]} and is believed to add obstacles for you.`],
      ['जानकार से पूछे बिना न पहनें।', 'Do not wear it without asking an expert.']
    );
  }
  if (hit) {
    return make(
      'good',
      ['यह रत्न आपकी कुंडली से मेल खाता है।', 'This stone matches your chart.'],
      [`माना जाता है कि यह ‘${f[0]}’ को सहारा देता है।`, `It is believed to support ${f[1]}.`],
      ['पहनना ज़रूरी नहीं। महँगा रत्न लेने से पहले जानकार से पूछें; कर्ज़ लेकर न खरीदें।', 'Wearing it is optional. Ask an expert before buying, and never borrow for it.']
    );
  }
  return make(
    'mixed',
    ['यह रत्न आपकी कुंडली की पहली पसंद नहीं है।', 'This stone is not a first choice for your chart.'],
    ['इसे न पहनने से कोई नुकसान नहीं है।', 'You lose nothing by not wearing it.'],
    NONE
  );
}

export function plainRudraksha(key: PlanetKey): PlainReading {
  const f = FORCE[key];
  return make(
    'mixed',
    [`यह रुद्राक्ष ‘${f[0]}’ से जोड़ा जाता है।`, `This rudraksha is linked with ${f[1]}.`],
    ['इसे आस्था के लिए पहना जाता है; यह दवा या इलाज नहीं है।', 'It is worn for faith; it is not a medicine or treatment.'],
    ['पहनना हो तो साधारण वाला लें, महँगे दाम पर न खरीदें।', 'If you want one, a simple bead is enough; do not overpay.']
  );
}

export function plainMantra(deityHi: string): PlainReading {
  return make(
    'good',
    [`यह ${deityHi} को याद करने की छोटी प्रार्थना है।`, `This is a short prayer to ${deityHi}.`],
    ['धीरे-धीरे बोलने से मन शांत होता है और ध्यान एक जगह टिकता है।', 'Said slowly, it calms the mind and steadies attention.'],
    ['सुबह या सोने से पहले 11 बार बोलें; ग़लती हो जाए तो चिंता न करें।', 'Say it 11 times in the morning or before bed; do not worry about mistakes.']
  );
}

const SKY_TOPIC: Record<string, { m: Pair; e: Pair; a: Pair }> = {
  solstice: {
    m: ['सूरज साल में छह महीने उत्तर और छह महीने दक्षिण की तरफ़ खिसकता दिखता है।', 'The Sun appears to move north for six months and south for six.'],
    e: ['इसी से दिन लंबे-छोटे होते हैं और मौसम बदलते हैं।', 'This makes days longer or shorter and changes the seasons.'],
    a: ['एक ही जगह से हर हफ़्ते सूर्योदय देखें, जगह बदलती दिखेगी।', 'Watch sunrise weekly from one spot and see it shift.'],
  },
  equinox: {
    m: ['साल में दो बार दिन और रात लगभग बराबर होते हैं।', 'Twice a year day and night are almost equal.'],
    e: ['इसके बाद मौसम साफ़ बदलने लगता है।', 'After this the season clearly changes.'],
    a: ['मार्च और सितंबर में सूर्योदय-सूर्यास्त का समय मिलाकर देखें।', 'Compare sunrise and sunset times in March and September.'],
  },
  eclipse: {
    m: ['ग्रहण धरती या चाँद की परछाईं पड़ने से होता है।', 'An eclipse happens when Earth’s or the Moon’s shadow falls.'],
    e: ['यह प्राकृतिक घटना है, इससे डरने की ज़रूरत नहीं।', 'It is a natural event and nothing to fear.'],
    a: ['सूरज का ग्रहण सिर्फ़ ख़ास चश्मे से देखें।', 'Watch a solar eclipse only with proper eclipse glasses.'],
  },
  ayanamsa: {
    m: ['धरती बहुत धीरे डोलती है, इसलिए तारों की जगह सदियों में थोड़ी खिसकती है।', 'Earth wobbles very slowly, so star positions shift over centuries.'],
    e: ['इसी वजह से भारतीय और पश्चिमी राशि अलग हो सकती है।', 'That is why Indian and Western signs can differ.'],
    a: ['अपनी राशि देखते समय जान लें कि कौन-सी पद्धति है।', 'Check which system is used when you read your sign.'],
  },
};

export function plainSkyFact(topic: string): PlainReading {
  const t = SKY_TOPIC[topic] ?? SKY_TOPIC.solstice;
  return make('good', t.m, t.e, t.a);
}

export function plainDream(
  symbols: readonly DreamSymbolMeta[]
): PlainReading {
  const lead = symbols.find((s) => s.auspiciousLean === 'caution') ?? symbols[0];
  if (lead) return plainDreamSymbol(lead);
  return make(
    'mixed',
    ['यह सपना मन में चल रही बात दिखाता है।', 'This dream reflects what is on your mind.'],
    ['इससे कोई पक्की घटना नहीं बताई जा सकती।', 'It cannot foretell a definite event.'],
    ['सपना लिख लें और दिन की चिंता किसी अपने से बाँटें।', 'Write it down and share your worry with someone close.']
  );
}

/** शेयर मैसेज में जोड़ने वाली पंक्तियाँ। */
export function plainShareLines(r: PlainReading | null | undefined, isEn = false): string[] {
  if (!r) return [];
  const rows: [string, string][] = isEn
    ? [['', r.meaningEn], ['Effect: ', r.effectEn], ['What to do: ', r.actionEn]]
    : [['', r.meaningHi], ['असर: ', r.effectHi], ['क्या करें: ', r.actionHi]];
  return ['', isEn ? 'In simple words:' : 'आसान भाषा में:', ...rows.filter(([, t]) => t).map(([k, t]) => k + t)];
}
