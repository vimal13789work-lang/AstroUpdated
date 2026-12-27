import { appNow } from './cityTime';
import { plainDream, type PlainReading } from './plainReading';
import { buildComprehensiveDashaAnalysis } from './vedicDashaPsychology';
import { KundaliData, KundaliDoshReport } from './vedicKundali';
import { VimshottariResult } from './vimshottariDasha';
import { KundaliYogasReport } from './kundaliYogas';
import { AshtakavargaReport } from './ashtakavarga';
import { PanchangData } from './vedicPanchang';
import {
  DREAM_PRAHARA_META,
  DREAM_SYMBOLS,
  SwapnaAiInterpretation,
  SwapnaJournalEntry,
} from './swapnaShastra';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  RASHI_LORD_KEY,
  SevenGrahaKey,
} from './advancedParashariEngine';
import { calculateKPAstrology } from './kpAstrologyEngine';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from './jyotishCore';

export type OfflineQaIntent =
  | 'career'
  | 'finance'
  | 'relationship'
  | 'education'
  | 'property'
  | 'travel'
  | 'health'
  | 'remedy'
  | 'muhurat'
  | 'spiritual'
  | 'general';

export interface JyotishQaStructuredAnswer {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  directAnswerHi: string;
  chartFactorsHi: string[];
  timingGuidanceHi: string;
  practicalUpayaHi: string[];
  followUpSuggestionsHi: string[];
  detectedIntent?: OfflineQaIntent;
  mappedHouses?: number[];
  detectedTimeframeLabel?: string;
  resolvedDashaInTimeframe?: string;
  usedConversationMemory?: boolean;
}

export interface OfflineAcharyaQaParams {
  question: string;
  kundali: KundaliData;
  dasha: VimshottariResult;
  yogasReport: KundaliYogasReport;
  doshReport: KundaliDoshReport;
  ashtakavargaReport: AshtakavargaReport;
  panchang?: PanchangData;
  isEn?: boolean;
  sessionKey?: string;
  referenceDate?: Date;
}

interface OfflineQaMemoryEntry {
  lastIntent: OfflineQaIntent;
  lastHouses: number[];
  lastTimeframeLabel?: string;
  lastTargetDateIso?: string;
  lastQuery: string;
  updatedAt: number;
}

const QA_MEMORY_PREFIX = 'astropi_qa_ctx_v1_';
const inMemoryQaContext = new Map<string, OfflineQaMemoryEntry>();

const INTENT_HOUSE_MAP: Record<OfflineQaIntent, number[]> = {
  career: [10, 6, 11, 2],
  finance: [2, 11, 9, 5],
  relationship: [7, 2, 5, 11],
  education: [5, 4, 9],
  property: [4, 11, 2],
  travel: [9, 12, 3],
  health: [1, 6, 8],
  remedy: [1, 9, 12],
  muhurat: [1, 9, 11],
  spiritual: [9, 12, 5],
  general: [1, 9, 10],
};

const INTENT_SYNONYMS: Array<{ intent: OfflineQaIntent; terms: string[] }> = [
  {
    intent: 'career',
    terms: [
      'career', 'job', 'business', 'work', 'promotion', 'profession', 'office', 'boss', 'startup',
      'switch', 'interview', 'salary hike', 'naukri', 'kaam', 'kaamkaaj', 'dhandha', 'vyapar',
      'vyavasay', 'karobar', 'rozi', 'rozgar', 'padonnati', 'tarakki', 'transfer',
      'नौकरी', 'करियर', 'व्यापार', 'व्यवसाय', 'कर्म', 'पदोन्नति', 'काम', 'कारोबार', 'प्रमोशन', 'इंटरव्यू',
    ],
  },
  {
    intent: 'finance',
    terms: [
      'money', 'finance', 'financial', 'financially', 'wealth', 'invest', 'investment', 'salary',
      'income', 'profit', 'loss', 'debt', 'loan', 'savings', 'rich', 'paisa', 'paise', 'rupya',
      'dhan', 'karz', 'udhaar', 'udhar', 'kamai', 'munafa', 'bachat', 'nivesh', 'sampatti',
      'धन', 'पैसा', 'पैसे', 'आर्थिक', 'निवेश', 'बचत', 'लाभ', 'आय', 'कर्ज', 'कमाई', 'रुपया',
    ],
  },
  {
    intent: 'relationship',
    terms: [
      'marriage', 'marry', 'wife', 'husband', 'partner', 'love', 'spouse', 'relationship', 'divorce',
      'wedding', 'engaged', 'shaadi', 'shadi', 'byah', 'byaah', 'vivah', 'biwi', 'patni', 'pati',
      'rishta', 'pyaar', 'pyar', 'mohabbat', 'parivar', 'family', 'dampatya',
      'विवाह', 'शादी', 'पत्नी', 'पति', 'संबंध', 'दांपत्य', 'प्रेम', 'रिश्ता', 'परिवार',
    ],
  },
  {
    intent: 'education',
    terms: [
      'education', 'study', 'studies', 'exam', 'exams', 'college', 'degree', 'school', 'learn',
      'student', 'scholarship', 'rank', 'result', 'padhai', 'pariksha', 'imtehan', 'vidya', 'shiksha',
      'विद्या', 'शिक्षा', 'परीक्षा', 'पढ़ाई', 'अध्ययन', 'उत्तीर्ण', 'डिग्री', 'कॉलेज',
    ],
  },
  {
    intent: 'property',
    terms: [
      'property', 'house', 'home', 'land', 'vastu', 'vehicle', 'car', 'flat', 'real estate',
      'plot', 'apartment', 'makaan', 'makan', 'ghar', 'zameen', 'jameen', 'gaadi', 'gadi', 'vahan',
      'घर', 'मकान', 'भूमि', 'संपत्ति', 'वाहन', 'वास्तु', 'गाड़ी', 'ज़मीन', 'फ्लैट',
    ],
  },
  {
    intent: 'travel',
    terms: [
      'foreign', 'travel', 'abroad', 'visa', 'relocat', 'relocate', 'migrate', 'overseas', 'pr',
      'passport', 'settlement', 'videsh', 'bidesh', 'yatra', 'pravas', 'bahar',
      'विदेश', 'यात्रा', 'प्रवास', 'वीजा', 'वीज़ा', 'बाहर',
    ],
  },
  {
    intent: 'health',
    terms: [
      'health', 'disease', 'stress', 'mental', 'illness', 'sleep', 'anxiety', 'doctor', 'energy',
      'stamina', 'sehat', 'tabiyat', 'bimari', 'beemari', 'neend', 'chinta', 'tanav', 'rog',
      'स्वास्थ्य', 'रोग', 'तनाव', 'मानसिक', 'आरोग्य', 'नींद', 'सेहत', 'बीमारी', 'चिंता',
    ],
  },
  {
    intent: 'remedy',
    terms: [
      'remedy', 'remedies', 'mantra', 'upaya', 'upaay', 'gem', 'gemstone', 'donation', 'lal kitab',
      'upay', 'totka', 'puja', 'pooja', 'ratna', 'daan', 'shanti', 'dosha', 'dosh',
      'उपाय', 'मंत्र', 'रत्न', 'दान', 'लाल किताब', 'शांति', 'पूजा', 'टोटका', 'दोष',
    ],
  },
  {
    intent: 'muhurat',
    terms: [
      'when', 'timing', 'muhurat', 'mahurat', 'dasha', 'transit', 'gochar', 'date', 'auspicious',
      'kab', 'samay', 'shubh', 'waqt', 'mahina', 'saal', 'varsh',
      'कब', 'समय', 'मुहूर्त', 'दशा', 'गोचर', 'वर्ष', 'शुभ', 'महीना', 'साल',
    ],
  },
  {
    intent: 'spiritual',
    terms: [
      'spiritual', 'meditation', 'bhakti', 'god', 'temple', 'karma', 'moksha', 'peace', 'dhyan',
      'sadhana', 'isht', 'bhagwan', 'aadhyaatm',
      'ध्यान', 'साधना', 'भक्ति', 'आध्यात्मिक', 'मोक्ष', 'शांति', 'इष्ट', 'ईश्वर',
    ],
  },
];

function classifyOfflineQaIntent(question: string): {
  primaryIntent: OfflineQaIntent;
  matchedIntents: OfflineQaIntent[];
} {
  const qNorm = question.toLowerCase();
  const scores: Array<{ intent: OfflineQaIntent; score: number }> = [];

  for (const bucket of INTENT_SYNONYMS) {
    let hitScore = 0;
    for (const term of bucket.terms) {
      if (qNorm.includes(term)) {
        // Multi-word or Devanagari exact terms get slightly higher specificity
        hitScore += term.includes(' ') || /[^\x00-\x7f]/.test(term) ? 2 : 1;
      }
    }
    if (hitScore > 0) {
      scores.push({ intent: bucket.intent, score: hitScore });
    }
  }

  if (scores.length === 0) {
    return { primaryIntent: 'general', matchedIntents: [] };
  }

  scores.sort((a, b) => b.score - a.score);
  // If user asked e.g. "when will I get a job" (`muhurat` + `career`), prioritize topic intent over pure `muhurat`
  const topicFirst = scores.find((s) => s.intent !== 'muhurat' && s.intent !== 'remedy');
  const primaryIntent = topicFirst ? topicFirst.intent : scores[0].intent;
  return {
    primaryIntent,
    matchedIntents: scores.map((s) => s.intent),
  };
}

interface ExtractedTimeframe {
  found: boolean;
  labelEn: string;
  labelHi: string;
  targetDate: Date;
  kind: 'today' | 'week' | 'months' | 'year' | 'next-transition';
}

function extractOfflineQaTimeframe(question: string, now: Date): ExtractedTimeframe | null {
  const qLower = question.toLowerCase();

  // 1. Explicit year e.g. 2025..2045
  const yearMatch = qLower.match(/\b(20[2-4][0-9])\b/);
  if (yearMatch) {
    const yr = Number(yearMatch[1]);
    return {
      found: true,
      labelEn: `Year ${yr}`,
      labelHi: `वर्ष ${yr}`,
      targetDate: new Date(yr, 6, 1, 12, 0, 0),
      kind: 'year',
    };
  }

  // 2. "next N months" / "अगले N महीने" / "agle N mahine"
  const monthsMatch =
    qLower.match(/(?:next|in|coming|अगले|आने वाले|agle)\s+(\d{1,2})\s*(?:months?|mahine|maah|महीने|माह)/i) ||
    qLower.match(/(\d{1,2})\s*(?:months?|mahine|महीने)/i);
  if (monthsMatch) {
    const count = Math.max(1, Math.min(36, Number(monthsMatch[1]) || 3));
    const mid = new Date(now.getTime());
    mid.setMonth(mid.getMonth() + Math.max(1, Math.round(count / 2)));
    return {
      found: true,
      labelEn: `Next ${count} month${count > 1 ? 's' : ''}`,
      labelHi: `अगले ${count} माह`,
      targetDate: mid,
      kind: 'months',
    };
  }

  if (/(next month|अगले महीने|अगले माह|agle mahine|agla mahina)/i.test(qLower)) {
    const d = new Date(now.getTime());
    d.setMonth(d.getMonth() + 1);
    return {
      found: true,
      labelEn: 'Next month',
      labelHi: 'अगला महीना',
      targetDate: d,
      kind: 'months',
    };
  }

  if (/(next year|agle saal|agla saal|अगले साल|अगले वर्ष)/i.test(qLower)) {
    const d = new Date(now.getFullYear() + 1, 5, 15, 12, 0, 0);
    return {
      found: true,
      labelEn: `Next year (${now.getFullYear() + 1})`,
      labelHi: `अगला वर्ष (${now.getFullYear() + 1})`,
      targetDate: d,
      kind: 'year',
    };
  }

  if (/(this week|is hafte|इस सप्ताह|इस हफ्ते)/i.test(qLower)) {
    const d = new Date(now.getTime() + 3 * 86_400_000);
    return {
      found: true,
      labelEn: 'This week',
      labelHi: 'इस सप्ताह',
      targetDate: d,
      kind: 'week',
    };
  }

  if (/(today|aaj|आज|अभी|abhi)/i.test(qLower)) {
    return {
      found: true,
      labelEn: 'Today',
      labelHi: 'आज',
      targetDate: now,
      kind: 'today',
    };
  }

  if (/(when|kab|कब)/i.test(qLower)) {
    return {
      found: true,
      labelEn: 'Upcoming 12–24 months window',
      labelHi: 'आगामी १२–२४ माह की अवधि',
      targetDate: new Date(now.getTime() + 180 * 86_400_000),
      kind: 'next-transition',
    };
  }

  return null;
}

function resolveDashaAtDate(
  dasha: VimshottariResult,
  targetDate: Date
): {
  mahaHi: string;
  mahaKey: string;
  antarHi: string;
  antarKey: string;
  endStrHi: string;
  startStrHi: string;
  nextAntarHi?: string;
  nextAntarStartHi?: string;
} {
  const tMs = targetDate.getTime();
  const maha =
    dasha.mahadashas.find(
      (m) => tMs >= m.startDate.getTime() && tMs <= m.endDate.getTime()
    ) ?? dasha.activeMahadasha;

  const antarIdx = maha.antardashas.findIndex(
    (a) => tMs >= a.startDate.getTime() && tMs <= a.endDate.getTime()
  );
  const antar = antarIdx >= 0 ? maha.antardashas[antarIdx] : dasha.activeAntardasha;
  const nextAntar =
    antarIdx >= 0 && antarIdx + 1 < maha.antardashas.length
      ? maha.antardashas[antarIdx + 1]
      : undefined;

  return {
    mahaHi: maha.planet.nameHi,
    mahaKey: maha.planet.key,
    antarHi: antar.planet.nameHi,
    antarKey: antar.planet.key,
    startStrHi: antar.startStrHi,
    endStrHi: antar.endStrHi,
    nextAntarHi: nextAntar?.planet.nameHi,
    nextAntarStartHi: nextAntar?.startStrHi,
  };
}

function buildContextKey(params: OfflineAcharyaQaParams): string {
  if (params.sessionKey?.trim()) return params.sessionKey.trim();
  return `${params.kundali.lagnaRashiIndex}_${params.kundali.avakahada.janmaNakshatraHi}`;
}

function loadQaContext(key: string): OfflineQaMemoryEntry | null {
  const inMem = inMemoryQaContext.get(key);
  if (inMem) return inMem;
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(`${QA_MEMORY_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineQaMemoryEntry;
    if (parsed && typeof parsed.lastIntent === 'string') {
      inMemoryQaContext.set(key, parsed);
      return parsed;
    }
  } catch {
    // ignore storage read error
  }
  return null;
}

function saveQaContext(key: string, entry: OfflineQaMemoryEntry): void {
  inMemoryQaContext.set(key, entry);
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(`${QA_MEMORY_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // ignore storage quota errors
  }
}

export function clearOfflineQaContext(sessionKey?: string): void {
  if (sessionKey) {
    inMemoryQaContext.delete(sessionKey);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(`${QA_MEMORY_PREFIX}${sessionKey}`);
      }
    } catch {
      // ignore
    }
    return;
  }
  inMemoryQaContext.clear();
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(QA_MEMORY_PREFIX)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // ignore
  }
}

function getDashamshaRashiIndex(siderealLon: number): number {
  const norm = ((siderealLon % 360) + 360) % 360;
  const rashiIdx = Math.floor(norm / 30) % 12;
  const degInSign = norm - rashiIdx * 30;
  const part = Math.min(9, Math.floor(degInSign / 3)); // 0..9
  const startSign = rashiIdx % 2 === 0 ? rashiIdx : (rashiIdx + 8) % 12;
  return (startSign + part) % 12;
}

/**
 * Deterministic Parashari + KP + D9/D10 client-side Acharya consultation engine.
 * Features bilingual/Hinglish Intent + House-Mapper, explicit timeframe-to-Dasha resolution,
 * and bounded follow-up conversation memory.
 */
function generateOfflineAcharyaQaCore(
  params: OfflineAcharyaQaParams
): JyotishQaStructuredAnswer {
  const {
    question,
    kundali,
    dasha,
    yogasReport,
    ashtakavargaReport,
    isEn = false,
  } = params;

  const now = params.referenceDate ?? appNow();
  const ctxKey = buildContextKey(params);
  const prevCtx = loadQaContext(ctxKey);

  const { primaryIntent: rawIntent, matchedIntents } = classifyOfflineQaIntent(question);
  const extractedTimeframe = extractOfflineQaTimeframe(question, now);

  // Determine whether follow-up memory should bridge intent or timeframe
  const isFollowUpTrigger =
    /(what about|how about|and for|aur|iska|is par|same|that|more detail|aur vistar|batao|bataiye|उपाय|और|इसके बारे|क्या रहेगा|कब तक)/i.test(
      question
    );

  let effectiveIntent: OfflineQaIntent = rawIntent;
  let usedConversationMemory = false;

  if (
    prevCtx &&
    Date.now() - prevCtx.updatedAt < 4 * 3_600_000 &&
    ((rawIntent === 'general' && (extractedTimeframe !== null || isFollowUpTrigger)) ||
      (rawIntent === 'remedy' && prevCtx.lastIntent !== 'general' && prevCtx.lastIntent !== 'remedy'))
  ) {
    if (rawIntent === 'general') {
      effectiveIntent = prevCtx.lastIntent;
      usedConversationMemory = true;
    } else if (rawIntent === 'remedy') {
      usedConversationMemory = true;
    }
  }

  let effectiveTimeframe = extractedTimeframe;
  if (
    !effectiveTimeframe &&
    prevCtx?.lastTargetDateIso &&
    prevCtx.lastTimeframeLabel &&
    rawIntent !== 'general' &&
    isFollowUpTrigger
  ) {
    const restoredDate = new Date(prevCtx.lastTargetDateIso);
    if (!Number.isNaN(restoredDate.getTime())) {
      effectiveTimeframe = {
        found: true,
        labelEn: prevCtx.lastTimeframeLabel,
        labelHi: prevCtx.lastTimeframeLabel,
        targetDate: restoredDate,
        kind: 'months',
      };
      usedConversationMemory = true;
    }
  }

  const mappedHouses = Array.from(
    new Set([
      ...INTENT_HOUSE_MAP[effectiveIntent],
      ...(rawIntent === 'remedy' && prevCtx && usedConversationMemory ? prevCtx.lastHouses : []),
    ])
  ).slice(0, 4);

  const md = dasha.activeMahadasha;
  const ad = dasha.activeAntardasha;
  const resolvedPeriod = effectiveTimeframe
    ? resolveDashaAtDate(dasha, effectiveTimeframe.targetDate)
    : {
        mahaHi: md.planet.nameHi,
        mahaKey: md.planet.key,
        antarHi: ad.planet.nameHi,
        antarKey: ad.planet.key,
        startStrHi: ad.startStrHi,
        endStrHi: ad.endStrHi,
        nextAntarHi: undefined,
        nextAntarStartHi: undefined,
      };

  const resolvedDashaLabel = `${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} (${resolvedPeriod.startStrHi} – ${resolvedPeriod.endStrHi})`;
  const detectedTimeframeLabel = effectiveTimeframe
    ? isEn
      ? effectiveTimeframe.labelEn
      : effectiveTimeframe.labelHi
    : undefined;

  saveQaContext(ctxKey, {
    lastIntent: effectiveIntent === 'remedy' && prevCtx ? prevCtx.lastIntent : effectiveIntent,
    lastHouses: mappedHouses,
    lastTimeframeLabel: detectedTimeframeLabel ?? prevCtx?.lastTimeframeLabel,
    lastTargetDateIso: effectiveTimeframe
      ? effectiveTimeframe.targetDate.toISOString()
      : prevCtx?.lastTargetDateIso,
    lastQuery: question,
    updatedAt: Date.now(),
  });

  const lagna = kundali.lagnaRashiNameHi;
  const lagnaLord = kundali.avakahada.lagnaLordHi;
  const moonRashi = kundali.avakahada.janmaRashiHi;
  const nakshatra = kundali.avakahada.janmaNakshatraHi;

  const activeYogas = yogasReport.activeAuspicious.map((y) => y.nameHi);
  const activeYogasStr =
    activeYogas.length > 0 ? activeYogas.slice(0, 3).join(', ') : 'प्राकृतिक सामंजस्य';

  const house2 = kundali.houses[1]; // Dhana
  const house4 = kundali.houses[3]; // Property / Griha / Vahan
  const house5 = kundali.houses[4]; // Education / Wisdom / Santan
  const house7 = kundali.houses[6]; // Marriage / Partnership
  const house9 = kundali.houses[8]; // Higher Studies / Bhagya / Long Travel
  const house10 = kundali.houses[9]; // Karma / Profession
  const house11 = kundali.houses[10]; // Labha
  const house12 = kundali.houses[11]; // Foreign / Liberation / Expenditure

  const sav2 = ashtakavargaReport.houses[1]?.savBindus ?? 28;
  const sav4 = ashtakavargaReport.houses[3]?.savBindus ?? 28;
  const sav5 = ashtakavargaReport.houses[4]?.savBindus ?? 28;
  const sav7 = ashtakavargaReport.houses[6]?.savBindus ?? 28;
  const sav9 = ashtakavargaReport.houses[8]?.savBindus ?? 28;
  const sav10 = ashtakavargaReport.houses[9]?.savBindus ?? 28;
  const sav11 = ashtakavargaReport.houses[10]?.savBindus ?? 28;
  const sav12 = ashtakavargaReport.houses[11]?.savBindus ?? 28;

  const topHousesStr = ashtakavargaReport.topThreeHouses
    .slice(0, 3)
    .map((h) => (isEn ? `H${h.houseNumber}(${h.savBindus}b)` : `भाव ${h.houseNumber} (${h.savBindus} बिंदु)`))
    .join(', ');

  // Parashari Shadbala + Functional Nature + KP Placidus Sub-Lords + D9/D10 snapshot
  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const kpReport = calculateKPAstrology(kundali);

  const strongestSb = shadbala.strongestPlanet;
  const weakestSb = shadbala.weakestPlanet;
  const vargottamaPlanets = kundali.planets.filter((p) => p.isVargottama);
  const pushkaraPlanets = kundali.planets.filter((p) => p.isPushkaraNavamsha);
  const gandantaPlanets = kundali.planets.filter((p) => p.isGandanta);

  const lord10Key = RASHI_LORD_KEY[house10.rashiIndex] as SevenGrahaKey;
  const lord2Key = RASHI_LORD_KEY[house2.rashiIndex] as SevenGrahaKey;
  const lord4Key = RASHI_LORD_KEY[house4.rashiIndex] as SevenGrahaKey;
  const lord5Key = RASHI_LORD_KEY[house5.rashiIndex] as SevenGrahaKey;
  const lord7Key = RASHI_LORD_KEY[house7.rashiIndex] as SevenGrahaKey;
  const lord9Key = RASHI_LORD_KEY[house9.rashiIndex] as SevenGrahaKey;
  const lord12Key = RASHI_LORD_KEY[house12.rashiIndex] as SevenGrahaKey;

  const lord10Sb = shadbala.planets[lord10Key];
  const lord2Sb = shadbala.planets[lord2Key];
  const lord4Sb = shadbala.planets[lord4Key];
  const lord5Sb = shadbala.planets[lord5Key];
  const lord7Sb = shadbala.planets[lord7Key];
  const lord9Sb = shadbala.planets[lord9Key];
  const lord12Sb = shadbala.planets[lord12Key];

  const sunPos = kundali.planets.find((p) => p.key === 'sun');
  const lord10Pos = kundali.planets.find((p) => p.key === lord10Key);
  const d10LagnaIdx = getDashamshaRashiIndex(kundali.lagnaLon);
  const d10Lord10Idx = lord10Pos ? getDashamshaRashiIndex(lord10Pos.siderealLon) : d10LagnaIdx;
  const d10SunIdx = sunPos ? getDashamshaRashiIndex(sunPos.siderealLon) : d10LagnaIdx;

  const kpCusp = (houseNum: number) => kpReport.cusps[houseNum - 1];
  const kpCuspSummary = (houseNum: number) => {
    const c = kpCusp(houseNum);
    const sig = c ? kpReport.significators[c.subLord] : undefined;
    return {
      cusp: c,
      subLordHi: c?.subLordHi ?? '-',
      subLordKey: c?.subLord ?? 'sun',
      houses: sig?.primaryHouses ?? [],
    };
  };

  const mdFunc = functional.profiles[resolvedPeriod.mahaKey as keyof typeof functional.profiles];
  const adFunc = functional.profiles[resolvedPeriod.antarKey as keyof typeof functional.profiles];
  const yogakarakaNamesEn = functional.yogakarakaKeys
    .map((k) => shadbala.planets[k]?.nameEn || k)
    .join(', ');

  const kp10 = kpCuspSummary(10);
  const kp2 = kpCuspSummary(2);
  const kp7 = kpCuspSummary(7);
  const kp5 = kpCuspSummary(5);
  const kp4 = kpCuspSummary(4);
  const kp12 = kpCuspSummary(12);

  const isCareer = effectiveIntent === 'career' || matchedIntents.includes('career');
  const isFinance = effectiveIntent === 'finance';
  const isRelationship = effectiveIntent === 'relationship';
  const isEducation = effectiveIntent === 'education';
  const isProperty = effectiveIntent === 'property';
  const isTravel = effectiveIntent === 'travel';
  const isHealth = effectiveIntent === 'health';
  const isRemedy = effectiveIntent === 'remedy' || rawIntent === 'remedy';
  const isTiming = effectiveIntent === 'muhurat' || Boolean(effectiveTimeframe);
  const isSpiritual = effectiveIntent === 'spiritual';

  if (isEn) {
    let directAnswer = '';
    const timeframePrefix = effectiveTimeframe
      ? `[Timeframe: ${effectiveTimeframe.labelEn} -> ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} Dasha (${resolvedPeriod.startStrHi}–${resolvedPeriod.endStrHi})] `
      : '';
    const chartFactors: string[] = [
      `Intent & Houses: ${effectiveIntent.toUpperCase()} -> H[${mappedHouses.join(', ')}]${usedConversationMemory ? ' (continued from previous context)' : ''}`,
      `Ascendant: ${lagna} (Lord: ${lagnaLord}) · Moon: ${moonRashi} (${nakshatra})`,
      `Evaluated Dasha: ${resolvedPeriod.mahaHi} MD (${mdFunc?.roleLabelEn || 'Active'}) / ${resolvedPeriod.antarHi} AD (${adFunc?.roleLabelEn || 'Sub-lord'}) through ${resolvedPeriod.endStrHi}`,
      `6-Fold Shadbala Peak: ${strongestSb.nameEn} (${strongestSb.totalRupas} Rupas, ${Math.round(strongestSb.strengthRatio * 100)}% BPHS min) · Needs support: ${weakestSb.nameEn} (${weakestSb.totalRupas}R)`,
      `Functional Map: ${yogakarakaNamesEn ? `Yogakaraka ${yogakarakaNamesEn} · ` : ''}Badhakesh H${functional.badhakaHouse}: ${functional.badhakeshNameEn} · Top SAV: ${topHousesStr}`,
      `D9 & KP Verdict: ${{ yes: 'KP supports it', mixed: 'KP is mixed', no: 'KP shows obstacles' }[kpReport.answer]}`,
    ];
    if (vargottamaPlanets.length > 0 || pushkaraPlanets.length > 0) {
      chartFactors.push(
        `Special Dignities: ${vargottamaPlanets.length ? `Vargottama (${vargottamaPlanets.map((p) => p.nameHi).join(', ')})` : ''}${vargottamaPlanets.length && pushkaraPlanets.length ? ' · ' : ''}${pushkaraPlanets.length ? `Pushkara Navamsha (${pushkaraPlanets.map((p) => p.nameHi).join(', ')})` : ''}`
      );
    }

    if (isRemedy && usedConversationMemory && prevCtx?.lastIntent && prevCtx.lastIntent !== 'remedy') {
      directAnswer = `${timeframePrefix}Focused remedies for your previous topic (${prevCtx.lastIntent}, Houses [${mappedHouses.join(', ')}]): During ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} Dasha, prioritize pacifying ${weakestSb.nameEn} (${weakestSb.totalRupas}R) and strengthening H${mappedHouses[0]} via ${ad.planet.sadhanaUpayaHi} Daytime charitable discipline and clear documentation reinforce results.`;
    } else if (isCareer && !isFinance && !isRelationship && !isProperty && !isTravel && !isHealth && !isEducation) {
      directAnswer = `${timeframePrefix}Your 10th house (${house10.rashiNameHi}, Lord: ${house10.lordHi}) holds ${sav10} SAV bindus, and its lord places in D10 Dashamsha ${RASHI_NAMES_EN[d10Lord10Idx]} (D10 Lagna: ${RASHI_NAMES_EN[d10LagnaIdx]}, Sun in ${RASHI_NAMES_EN[d10SunIdx]}) with ${lord10Sb?.totalRupas ?? '-'} Shadbala Rupas. Under KP Cuspal analysis, 10th Cusp Sub-Lord ${kp10.cusp?.subLord ?? '-'} signifies houses [${kp10.houses.join(', ')}]. In ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} Dasha, leveraging ${strongestSb.nameEn} and active yogas (${activeYogasStr}) builds durable authority.`;
      chartFactors.push(`D10 Dashamsha Lagna: ${RASHI_NAMES_EN[d10LagnaIdx]} · 10th KP Sub-Lord: ${kp10.cusp?.subLord ?? '-'} -> H[${kp10.houses.join(', ')}]`);
    } else if (isEducation) {
      directAnswer = `${timeframePrefix}For learning, exams, and intellect, your 5th house (${house5.rashiNameHi}, ${sav5} SAV, Lord ${lord5Sb?.totalRupas ?? '-'}R) and 9th house of higher study (${house9.rashiNameHi}, ${sav9} SAV) guide focus. The 5th KP Cusp Sub-Lord (${kp5.cusp?.subLord ?? '-'}) links houses [${kp5.houses.join(', ')}]. Pair consistent revision with ${resolvedPeriod.antarHi} Antardasha discipline (${adFunc?.roleLabelEn || 'sub-lord'}).`;
      chartFactors.push(`5th House: ${sav5} SAV (${lord5Sb?.totalRupas ?? '-'}R) · 9th House: ${sav9} SAV · 5th KP Sub-Lord: ${kp5.cusp?.subLord ?? '-'}`);
    } else if (isProperty) {
      directAnswer = `${timeframePrefix}Real estate, home, and vehicle comforts rest on your 4th house (${house4.rashiNameHi}, ${sav4} SAV) whose lord holds ${lord4Sb?.totalRupas ?? '-'} Shadbala Rupas. The 4th KP Cusp Sub-Lord (${kp4.cusp?.subLord ?? '-'}) activates houses [${kp4.houses.join(', ')}]. Complete clear paperwork during stable Sukra/Chandra periods.`;
      chartFactors.push(`4th House Assets: ${sav4} SAV (${lord4Sb?.totalRupas ?? '-'}R) · 4th KP Sub-Lord: ${kp4.cusp?.subLord ?? '-'} -> H[${kp4.houses.join(', ')}]`);
    } else if (isTravel) {
      directAnswer = `${timeframePrefix}Long journeys and overseas relocation reflect through the 9th (${sav9} SAV, Lord ${lord9Sb?.totalRupas ?? '-'}R) and 12th house (${house12.rashiNameHi}, ${sav12} SAV, Lord ${lord12Sb?.totalRupas ?? '-'}R). The 12th KP Cusp Sub-Lord (${kp12.cusp?.subLord ?? '-'}) connects houses [${kp12.houses.join(', ')}]. Prepare documentation meticulously before major commitments.`;
      chartFactors.push(`9th/12th Houses: ${sav9}/${sav12} SAV · 12th KP Sub-Lord: ${kp12.cusp?.subLord ?? '-'} -> H[${kp12.houses.join(', ')}]`);
    } else if (isFinance) {
      directAnswer = `${timeframePrefix}Your 2nd house (${house2.rashiNameHi}, ${sav2} SAV, 2nd lord ${lord2Sb?.totalRupas ?? '-'}R) and 11th house of gains (${sav11} SAV) govern accumulation. KP 2nd Cusp Sub-Lord (${kp2.cusp?.subLord ?? '-'}) signifies houses [${kp2.houses.join(', ')}]. With ${resolvedPeriod.antarHi} Antardasha active (${adFunc?.isBadhakesh ? 'Badhakesh caution — keep contracts conservative' : adFunc?.roleLabelEn || 'steady phase'}), favor structured compounding.`;
      chartFactors.push(`2nd KP Sub-Lord: ${kp2.cusp?.subLord ?? '-'} -> H[${kp2.houses.join(', ')}] · 11th Gains: ${sav11} SAV`);
    } else if (isRelationship) {
      const d9Ven = kundali.planets.find((p) => p.key === 'venus');
      directAnswer = `${timeframePrefix}Your 7th house (${house7.rashiNameHi}, ${sav7} SAV, Lord ${lord7Sb?.totalRupas ?? '-'}R) and D9 Navamsha Venus (house ${d9Ven?.navamshaHouse ?? '-'}) reflect relational harmony. KP 7th Cusp Sub-Lord (${kp7.cusp?.subLord ?? '-'}) links houses [${kp7.houses.join(', ')}], and Manglik check shows ${kundali.manglik.statusLabelHi}. Transparent communication nurtures mutual trust.`;
      chartFactors.push(`D9 Venus H${d9Ven?.navamshaHouse ?? '-'} · 7th KP Sub-Lord: ${kp7.cusp?.subLord ?? '-'} -> H[${kp7.houses.join(', ')}]`);
    } else if (isHealth) {
      directAnswer = `${timeframePrefix}For ${lagna} Lagna and ${moonRashi} Moon, vitality rests on Lagnesh ${lagnaLord} and your peak Shadbala graha ${strongestSb.nameEn} (${strongestSb.totalRupas}R). Protect equilibrium related to ${weakestSb.nameEn} (${weakestSb.totalRupas}R)${gandantaPlanets.length ? ` and Gandanta sensitivity (${gandantaPlanets.map((p) => p.nameHi).join(', ')})` : ''}.`;
      chartFactors.push(`Lagnesh: ${lagnaLord} · Weakest Shadbala: ${weakestSb.nameEn} (${weakestSb.totalRupas}R) · Sade Sati: ${kundali.sadeSati.statusLabelHi}`);
    } else if (isSpiritual) {
      directAnswer = `${timeframePrefix}Your 9th house of Dharma (${house9.rashiNameHi}, ${sav9} SAV) and 12th house of meditation (${house12.rashiNameHi}, ${sav12} SAV) shape spiritual depth. During ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} Dasha, morning stillness and mantra japa strengthen intuitive clarity.`;
    } else if (isRemedy || isTiming) {
      directAnswer = `${timeframePrefix}Your priority during ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} (through ${resolvedPeriod.endStrHi}${resolvedPeriod.nextAntarHi ? `, followed by ${resolvedPeriod.nextAntarHi} Antardasha from ${resolvedPeriod.nextAntarStartHi}` : ''}) is harmonizing ${resolvedPeriod.antarHi} while strengthening ${weakestSb.nameEn} (${weakestSb.totalRupas}R). Daytime Lal Kitab charity aligned with natural benefics brings steady relief.`;
    } else {
      directAnswer = `${timeframePrefix}Based on ${lagna} Lagna, ${moonRashi} Moon (${nakshatra}), D10 Dashamsha ${RASHI_NAMES_EN[d10LagnaIdx]}, and full Shadbala (strongest: ${strongestSb.nameEn} at ${strongestSb.totalRupas}R), your ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} Dasha (${adFunc?.roleLabelEn || 'active sub-period'}) favors disciplined action across your peak SAV houses (${topHousesStr}).`;
    }

    return {
      directAnswerHi: directAnswer,
      chartFactorsHi: chartFactors,
      timingGuidanceHi: `${resolvedPeriod.mahaHi} Mahadasha / ${resolvedPeriod.antarHi} Antardasha (${resolvedPeriod.startStrHi} – ${resolvedPeriod.endStrHi})${resolvedPeriod.nextAntarHi ? ` · Next shift: ${resolvedPeriod.nextAntarHi} (${resolvedPeriod.nextAntarStartHi})` : ''}.`,
      practicalUpayaHi: [
        ad.planet.sadhanaUpayaHi,
        `Daily Mantra: ${ad.planet.mantraHi}`,
        `Strengthen ${weakestSb.nameEn} (lowest Shadbala at ${weakestSb.totalRupas}/${weakestSb.requiredRupas} Rupas) through weekly sattvic discipline and service.`,
      ],
      followUpSuggestionsHi: [
        'What does my 10th Cusp KP Sub-Lord and D10 Dashamsha say about career moves?',
        'What about my prospects in 2028 or next 6 months?',
        'Give me practical remedies for that topic.',
      ],
      detectedIntent: effectiveIntent,
      mappedHouses,
      detectedTimeframeLabel,
      resolvedDashaInTimeframe: resolvedDashaLabel,
      usedConversationMemory,
    };
  }

  // Hindi-first Parashari + KP + D9/D10 response
  let directAnswer = '';
  const timeframePrefixHi = effectiveTimeframe
    ? `[समय-सीमा: ${effectiveTimeframe.labelHi} → ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} दशा (${resolvedPeriod.startStrHi}–${resolvedPeriod.endStrHi})] `
    : '';
  const chartFactors: string[] = [
    `विषय व लक्ष्य भाव: ${effectiveIntent} → भाव [${mappedHouses.join(', ')}]${usedConversationMemory ? ' (पिछले संदर्भ से जुड़ा)' : ''}`,
    `लग्न: ${lagna} (लग्नेश: ${lagnaLord}) · चन्द्र राशि: ${moonRashi} (${nakshatra})`,
    `मूल्यांकित दशा: ${resolvedPeriod.mahaHi} महादशा (${mdFunc?.roleLabelHi || 'सक्रिय'}) में ${resolvedPeriod.antarHi} अन्तर्दशा (${resolvedPeriod.endStrHi} तक)`,
    `षड्बल शिखर: ${strongestSb.nameHi} (${strongestSb.totalRupas} रूप, मानक का ${Math.round(strongestSb.strengthRatio * 100)}%) · न्यून बल: ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप)`,
    `D9/D10 व KP संकेतक: D10 लग्न ${RASHI_NAMES_HI[d10LagnaIdx]} · KP: ${{ yes: 'पक्ष में', mixed: 'मिला-जुला', no: 'रुकावट' }[kpReport.answer]} · शीर्ष SAV: ${topHousesStr}`,
  ];
  if (vargottamaPlanets.length > 0 || pushkaraPlanets.length > 0) {
    chartFactors.push(
      `विशेष सूक्ष्म बल: ${vargottamaPlanets.length ? `वर्गोत्तम (${vargottamaPlanets.map((p) => p.nameHi).join(', ')})` : ''}${vargottamaPlanets.length && pushkaraPlanets.length ? ' · ' : ''}${pushkaraPlanets.length ? `पुष्कर नवांश (${pushkaraPlanets.map((p) => p.nameHi).join(', ')})` : ''}`
    );
  }

  if (isRemedy && usedConversationMemory && prevCtx?.lastIntent && prevCtx.lastIntent !== 'remedy') {
    directAnswer = `${timeframePrefixHi}आपके पिछले विषय (${prevCtx.lastIntent}, भाव [${mappedHouses.join(', ')}]) के सटीक उपाय: चलती ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} दशा में न्यून षड्बल ग्रह ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप) को साधने हेतु ${ad.planet.sadhanaUpayaHi} दिन के समय सात्त्विक दान व स्पष्ट योजना का पालन करें।`;
  } else if (isCareer && !isFinance && !isRelationship && !isProperty && !isTravel && !isHealth && !isEducation) {
    directAnswer = `${timeframePrefixHi}दशम (कर्म) भाव ${house10.rashiNameHi} (${sav10} SAV बिंदु) के स्वामी ${house10.lordHi} हैं जिनका षड्बल ${lord10Sb?.totalRupas ?? '-'} रूप तथा D10 दशमांश में स्थान ${RASHI_NAMES_HI[d10Lord10Idx]} है (D10 लग्न: ${RASHI_NAMES_HI[d10LagnaIdx]})। KP प्रणाली में दशम भाव का उपनक्षत्र स्वामी ${kp10.subLordHi} भाव [${kp10.houses.join(', ')}] को सक्रिय करता है। ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} दशा में बली ग्रह ${strongestSb.nameHi} और योगों (${activeYogasStr}) से कर्म-क्षेत्र में ठोस प्रगति होगी।`;
    chartFactors.push(`दशमेश डी-10: ${RASHI_NAMES_HI[d10Lord10Idx]} · KP दशम सब-लॉर्ड (${kp10.subLordHi}) भाव: [${kp10.houses.join(', ')}]`);
  } else if (isEducation) {
    directAnswer = `${timeframePrefixHi}शिक्षा, परीक्षा और बुद्धि के पंचम भाव (${house5.rashiNameHi}, ${sav5} SAV, पंचमेश ${lord5Sb?.totalRupas ?? '-'} रूप) तथा उच्च विद्या के नवम भाव (${sav9} SAV) से अध्ययन बल तय होता है। पंचम कस्प का KP उपनक्षत्र स्वामी ${kp5.subLordHi} भाव [${kp5.houses.join(', ')}] से जुड़ा है। नियमित स्वाध्याय व एकाग्र अभ्यास से सफलता सुनिश्चित होगी।`;
    chartFactors.push(`पंचम/नवम SAV: ${sav5}/${sav9} · KP पंचम सब-लॉर्ड: ${kp5.subLordHi} -> [${kp5.houses.join(', ')}]`);
  } else if (isProperty) {
    directAnswer = `${timeframePrefixHi}गृह सुख, भूमि व वाहन के चतुर्थ भाव (${house4.rashiNameHi}, ${sav4} SAV, चतुर्थेश ${lord4Sb?.totalRupas ?? '-'} रूप) और चतुर्थ KP सब-लॉर्ड ${kp4.subLordHi} (भाव [${kp4.houses.join(', ')}]) संपत्ति संयोग दर्शाते हैं। कागजी जांच व शुभ मुहूर्त में निर्णय लेना लाभप्रद रहेगा।`;
    chartFactors.push(`चतुर्थ भाव: ${sav4} SAV (${lord4Sb?.totalRupas ?? '-'} रूप) · KP चतुर्थ सब-लॉर्ड: ${kp4.subLordHi}`);
  } else if (isTravel) {
    directAnswer = `${timeframePrefixHi}विदेश व दीर्घ यात्रा का विचार नवम (${sav9} SAV) और द्वादश भाव (${house12.rashiNameHi}, ${sav12} SAV, व्ययेश ${lord12Sb?.totalRupas ?? '-'} रूप) से होता है। द्वादश KP उपनक्षत्र स्वामी ${kp12.subLordHi} भाव [${kp12.houses.join(', ')}] को जोड़ता है — दस्तावेज़ व योजना पूर्व-तैयार रखें।`;
    chartFactors.push(`नवम/द्वादश SAV: ${sav9}/${sav12} · KP द्वादश सब-लॉर्ड: ${kp12.subLordHi} -> [${kp12.houses.join(', ')}]`);
  } else if (isFinance) {
    directAnswer = `${timeframePrefixHi}द्वितीय (धन) भाव ${house2.rashiNameHi} (${sav2} SAV, धनेश ${lord2Sb?.totalRupas ?? '-'} रूप) और एकादश लाभ भाव (${sav11} SAV) के साथ द्वितीय KP उपनक्षत्र स्वामी ${kp2.subLordHi} भाव [${kp2.houses.join(', ')}] को दर्शाता है। ${resolvedPeriod.antarHi} अन्तर्दशा (${adFunc?.isBadhakesh ? 'बाधकेश सावधानी — सुरक्षित पूँजी प्रबंधन रखें' : adFunc?.roleLabelHi || 'संतुलित चरण'}) में स्थिर निवेश उत्तम है।`;
    chartFactors.push(`KP द्वितीय सब-लॉर्ड (${kp2.subLordHi}): [${kp2.houses.join(', ')}] · लाभ भाव: ${sav11} SAV`);
  } else if (isRelationship) {
    const d9Ven = kundali.planets.find((p) => p.key === 'venus');
    directAnswer = `${timeframePrefixHi}सप्तम भाव ${house7.rashiNameHi} (${sav7} SAV, सप्तमेश ${lord7Sb?.totalRupas ?? '-'} रूप), D9 नवांश शुक्र (भाव ${d9Ven?.navamshaHouse ?? '-'}) एवं सप्तम KP उपनक्षत्र स्वामी ${kp7.subLordHi} ([${kp7.houses.join(', ')}]) दांपत्य तालमेल के सूचक हैं। मांगलिक स्थिति ${kundali.manglik.statusLabelHi} है; सौम्य संवाद संबंधों को प्रगाढ़ करेगा।`;
    chartFactors.push(`D9 शुक्र भाव ${d9Ven?.navamshaHouse ?? '-'} · KP सप्तम सब-लॉर्ड (${kp7.subLordHi}): [${kp7.houses.join(', ')}]`);
  } else if (isHealth) {
    directAnswer = `${timeframePrefixHi}आपकी ${lagna} लग्न (स्वामी ${lagnaLord}) और ${moonRashi} चन्द्र राशि के अनुसार सर्वाधिक षड्बल ${strongestSb.nameHi} (${strongestSb.totalRupas} रूप) के पास है, जबकि ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप) को अतिरिक्त संतुलन चाहिए।${gandantaPlanets.length ? ` गंडांत संवेदनशील ग्रह: ${gandantaPlanets.map((p) => p.nameHi).join(', ')}।` : ''} प्रातःकालीन धूप, संतुलित निद्रा व प्राणायाम सर्वोत्तम आरोग्य देंगे।`;
    chartFactors.push(`लग्नेश: ${lagnaLord} · न्यून षड्बल ग्रह: ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप) · शनि प्रभाव: ${kundali.sadeSati.statusLabelHi}`);
  } else if (isSpiritual) {
    directAnswer = `${timeframePrefixHi}धर्म (नवम भाव ${house9.rashiNameHi}, ${sav9} SAV) व ध्यान (द्वादश भाव ${house12.rashiNameHi}, ${sav12} SAV) के संयोग से ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} दशा में प्रातः ध्यान, स्वाध्याय व इष्ट-स्मरण मन को गहरी स्थिरता प्रदान करेंगे।`;
  } else if (isRemedy || isTiming) {
    directAnswer = `${timeframePrefixHi}${resolvedPeriod.mahaHi} महादशा व ${resolvedPeriod.antarHi} अन्तर्दशा (${resolvedPeriod.endStrHi} तक${resolvedPeriod.nextAntarHi ? `, इसके बाद ${resolvedPeriod.nextAntarStartHi} से ${resolvedPeriod.nextAntarHi} अन्तर्दशा` : ''}) में ${weakestSb.nameHi} (${weakestSb.totalRupas} रूप) के संतुलन तथा दिन के समय (सूर्योदय–सूर्यास्त) सात्त्विक उपाय व दशा मंत्र का नियमित अभ्यास श्रेष्ठ परिणाम देता है।`;
  } else {
    directAnswer = `${timeframePrefixHi}आपकी ${lagna} लग्न, ${moonRashi} राशि (${nakshatra}), D10 लग्न (${RASHI_NAMES_HI[d10LagnaIdx]}) व षड्बल गणना (सर्वाधिक बली: ${strongestSb.nameHi} — ${strongestSb.totalRupas} रूप) के अनुसार ${resolvedPeriod.mahaHi}–${resolvedPeriod.antarHi} दशा (${adFunc?.roleLabelHi || 'सक्रिय'}) धैर्य और विवेकपूर्ण कर्म से उच्च SAV भावों (${topHousesStr}) में प्रगति दिलाएगी।`;
  }

  return {
    directAnswerHi: directAnswer,
    chartFactorsHi: chartFactors,
    timingGuidanceHi: `${resolvedPeriod.mahaHi} महादशा / ${resolvedPeriod.antarHi} अन्तर्दशा (${resolvedPeriod.startStrHi} से ${resolvedPeriod.endStrHi})${resolvedPeriod.nextAntarHi ? ` · आगामी बदलाव: ${resolvedPeriod.nextAntarHi} (${resolvedPeriod.nextAntarStartHi})` : ''}।`,
    practicalUpayaHi: [
      ad.planet.sadhanaUpayaHi,
      `दशा शांति मंत्र: ${ad.planet.mantraHi}`,
      `न्यून षड्बल ग्रह ${weakestSb.nameHi} (${weakestSb.totalRupas}/${weakestSb.requiredRupas} रूप) के संतुलन हेतु नियमित सात्त्विक दिनचर्या, मौन ध्यान व दान अपनाएँ।`,
    ],
    followUpSuggestionsHi: [
      'मेरी कुंडली के दशम KP सब-लॉर्ड और D10 दशमांश से करियर कैसा रहेगा?',
      '2028 या अगले 6 महीने में समय कैसा रहेगा?',
      'इसी विषय के लिए सरल उपाय बताएं।',
    ],
    detectedIntent: effectiveIntent,
    mappedHouses,
    detectedTimeframeLabel,
    resolvedDashaInTimeframe: resolvedDashaLabel,
    usedConversationMemory,
  };
}

/**
 * Deterministic classical Swapna Shastra interpretation engine.
 * Synthesizes dream symbols, prahara timing, and planetary indicators 100% offline.
 */
function generateOfflineSwapnaInterpretationCore(params: {
  entry: SwapnaJournalEntry;
  kundali: KundaliData;
  isEn?: boolean;
}): SwapnaAiInterpretation {
  const { entry, kundali, isEn = false } = params;

  const praharaMeta = DREAM_PRAHARA_META.find((p) => p.id === entry.prahara);
  const symbols = entry.symbolIds
    .map((id) => DREAM_SYMBOLS.find((s) => s.id === id))
    .filter(Boolean);

  const primarySymbol = symbols[0];
  const symbolNames = symbols
    .map((s) => (isEn ? s!.labelEn : s!.labelHi))
    .join(', ');

  const hasAuspicious = symbols.some((s) => s!.auspiciousLean === 'shubh');
  const hasCaution = symbols.some((s) => s!.auspiciousLean === 'caution');

  if (isEn) {
    const headline = hasAuspicious
      ? `Auspicious Vedic Guidance: ${primarySymbol?.labelEn || 'Symbolic Vision'}`
      : hasCaution
      ? `Reflective Wisdom: ${primarySymbol?.labelEn || 'Inner Contemplation'}`
      : `Subconscious Resonance: ${primarySymbol?.labelEn || 'Dream Perception'}`;

    const classicalLens = `${praharaMeta?.nameEn || 'Night Watch'} (${praharaMeta?.classicalManifestEn || 'Classical Indicator'}). In Parashari and Agni Purana Swapna Shastra, ${
      primarySymbol
        ? `the symbol of ${primarySymbol.labelEn} (${primarySymbol.classicalMeaningEn})`
        : 'this dream pattern'
    } reflects ${praharaMeta?.reliabilityNoteEn || 'inner discernment'}.`;

    const dashaMoonLink = `With natal Moon in ${kundali.avakahada.janmaRashiHi} (${kundali.avakahada.janmaNakshatraHi}) and Lagna ${kundali.lagnaRashiNameHi}, this dream surfaced during ${entry.tithiHi} tithi. It channels emotional clearing and intuitive alignment.`;

    const psychologicalReflection = primarySymbol
      ? primarySymbol.behaviourCueEn
      : 'Take time to note down lingering subconscious thoughts without judgment; clarity emerges from peaceful observation.';

    const gentleAction = hasCaution
      ? 'Chant the Gayatri Mantra or Maha Mrityunjaya 11 times and offer water to the Sun at dawn for clarity and mental grounding.'
      : 'Offer a moment of silent gratitude and proceed with your day in balanced confidence.';

    return {
      headline,
      classicalLens,
      dashaMoonLink,
      psychologicalReflection,
      gentleAction,
    };
  }

  // Hindi-first classical analysis
  const headline = hasAuspicious
    ? `शुभ वैदिक संकेत: ${primarySymbol?.labelHi || 'प्रतीकात्मक दर्शन'}`
    : hasCaution
    ? `सावधानी व आत्म-निरीक्षण: ${primarySymbol?.labelHi || 'आंतरिक विचार'}`
    : `अवचेतन संस्कार विवेचन: ${primarySymbol?.labelHi || 'स्वप्न दर्शन'}`;

  const classicalLens = `${praharaMeta?.nameHi || 'रात्रि प्रहर'} (${praharaMeta?.classicalManifestHi || 'शास्त्रीय फल'})। अग्नि पुराण एवं स्वप्न शास्त्र के अनुसार ${
    primarySymbol
      ? `“${primarySymbol.labelHi}” का दर्शन (${primarySymbol.classicalMeaningHi})`
      : 'यह स्वप्न'
  } ${praharaMeta?.reliabilityNoteHi || 'मन के भावों को संतुलित करता है'}।${
    symbols.length > 1 ? ` जुड़े प्रतीक: ${symbolNames}।` : ''
  }`;

  const dashaMoonLink = `आपकी जन्म कुंडली में ${kundali.lagnaRashiNameHi} लग्न एवं ${kundali.avakahada.janmaRashiHi} चन्द्र राशि (${kundali.avakahada.janmaNakshatraHi} नक्षत्र) के प्रभाव तथा आज की ${entry.tithiHi} तिथि में अवचेतन मन की यह अभिव्यक्ति मानसिक शुद्धिकरण और दिशा-संकेत का सूचक है।`;

  const psychologicalReflection = primarySymbol
    ? primarySymbol.behaviourCueHi
    : 'दिन भर की आपाधापी से अलग होकर अपने अंतर्मन की प्राथमिकताओं को समझें और मन में चल रहे द्वंद्व को शांत करें।';

  const gentleAction = hasCaution
    ? 'प्रातः स्नान के उपरांत सूर्य नारायण को तांबे के लोटे से जल अर्पित करें और 11 बार ॐ नमः शिवाय अथवा गायत्री मंत्र का शांत जप करें।'
    : 'प्रातःकाल शांत चित्त से अपने इष्टदेव का स्मरण करें और शुभ संकल्प के साथ दिन के कर्तव्यों का प्रारंभ करें।';

  return {
    headline,
    classicalLens,
    dashaMoonLink,
    psychologicalReflection,
    gentleAction,
  };
}

/* आम भाषा की परत */
export function generateOfflineAcharyaQa(params: OfflineAcharyaQaParams): JyotishQaStructuredAnswer {
  return {
    ...generateOfflineAcharyaQaCore(params),
    plain: buildComprehensiveDashaAnalysis(params.dasha, params.kundali).plain,
  };
}

export function generateOfflineSwapnaInterpretation(
  params: Parameters<typeof generateOfflineSwapnaInterpretationCore>[0]
): SwapnaAiInterpretation {
  const symbols = DREAM_SYMBOLS.filter((s) => params.entry.symbolIds.includes(s.id));
  return { ...generateOfflineSwapnaInterpretationCore(params), plain: plainDream(symbols) };
}
