/**
 * मिला-जुला नतीजा
 * ----------------------------------------------------------------------------
 * ज़िंदगी के हर बड़े हिस्से के लिए अलग-अलग इंजनों के नतीजे जोड़कर एक नतीजा:
 * टेक्निकल सबूत (evidence) और आसान मतलब (plain), दोनों साथ। कोई भी इंजन
 * बदलेगा तो यहाँ का अंक, नतीजा और मतलब अपने-आप बदलेगा।
 */
import type { AshtakavargaReport } from './ashtakavarga';
import type { KundaliData, KundaliDoshReport, PlanetKey } from './vedicKundali';
import { areaDasha, areaHouse, areaLord, areaTransit } from './areaEvidence';
import { clamp01, softValue } from './softGrade';
import type { KundaliYogasReport } from './kundaliYogas';
import type { VimshottariResult } from './vimshottariDasha';
import type { VargaChartId } from './vargaAndChalit';
import type { PlainReading, PlainTone } from './plainReading';
import { shastraEvidence, shastraReports } from './shastraHub';
import { buildBodyChart, type BodyChartReport } from './bodyChartEngine';
import type { BodyScans } from './bodyScans';
import { buildComprehensiveDashaAnalysis } from './vedicDashaPsychology';
import { computeVargaChart } from './vargaAndChalit';
import { evaluateTimeSensitivityBand } from './planetNormalizer';
import {
  buildShastraConflictNarrative,
  getCalibratedShastraWeight,
  type ShastraConflictNarrative,
} from './shastraCalibration';

export type LifeAreaId = 'work' | 'money' | 'marriage' | 'home' | 'health' | 'mind';

export interface VerdictEvidence {
  id: string;
  /** किस जाँच से आया, आम शब्दों में */
  labelHi: string;
  labelEn: string;
  /** उसी जाँच का टेक्निकल नतीजा */
  technicalHi: string;
  technicalEn: string;
  tone: PlainTone;
  /** 0..1 का बारीक अंक; न हो तो शब्द वाला मोटा अंक लगता है */
  value?: number;
  weight: number;
}

export interface LifeAreaVerdict {
  id: LifeAreaId;
  titleHi: string;
  titleEn: string;
  score: number;
  tone: PlainTone;
  evidence: VerdictEvidence[];
  plain: PlainReading;
  conflictNarrative?: ShastraConflictNarrative;
}

export interface CombinedVerdict {
  score: number;
  tone: PlainTone;
  best: LifeAreaVerdict;
  weakest: LifeAreaVerdict;
  areas: LifeAreaVerdict[];
  /** हाथ, अंगूठे और चेहरे का कुंडली से मेल और शरीर के संकेत */
  body: BodyChartReport;
  plain: PlainReading;
  conflictNarrative?: ShastraConflictNarrative;
  timeConfidenceLevel?: 'high' | 'moderate' | 'low';
}

export interface AreaSpec {
  id: LifeAreaId;
  titleHi: string;
  titleEn: string;
  houses: number[];
  planets: PlanetKey[];
  varga: VargaChartId | null;
  /** KP में इस विषय को बनाने और रोकने वाले भाव */
  kp: readonly [readonly number[], readonly number[]];
  yogas: string[];
  doshas: string[];
  todo: Record<PlainTone, readonly [string, string]>;
}

const AREAS: AreaSpec[] = [
  {
    id: 'work', titleHi: 'नौकरी और कारोबार', titleEn: 'Job and business',
    houses: [10], planets: ['saturn', 'sun'], varga: 'D10', kp: [[2, 6, 10, 11], [5, 8, 9, 12]],
    yogas: ['dharma-karmadhipati', 'pancha-mahapurusha', 'budh-aditya'], doshas: [],
    todo: {
      good: ['नई ज़िम्मेदारी या बेहतर मौके के लिए अभी कोशिश करें।', 'Go for a new role or better opportunity now.'],
      mixed: ['अभी की नौकरी सँभालकर रखें और साथ में एक नया हुनर सीखें।', 'Keep your current job and learn one new skill.'],
      care: ['बिना दूसरी नौकरी पक्की किए इस्तीफ़ा न दें।', 'Do not resign before the next job is confirmed.'],
    },
  },
  {
    id: 'money', titleHi: 'पैसा और बचत', titleEn: 'Money and savings',
    houses: [2, 11], planets: ['jupiter', 'venus'], varga: 'D2', kp: [[2, 6, 10, 11], [5, 8, 12]],
    yogas: ['dhana-yoga', 'chandra-mangal'], doshas: [],
    todo: {
      good: ['हर महीने की बचत थोड़ी बढ़ा दें।', 'Raise your monthly saving a little.'],
      mixed: ['खर्च लिखना शुरू करें और बचत पहले निकालें।', 'Write down expenses and save first.'],
      care: ['उधार और जोखिम वाले निवेश से दूर रहें।', 'Stay away from loans and risky investments.'],
    },
  },
  {
    id: 'marriage', titleHi: 'शादी और रिश्ते', titleEn: 'Marriage and relationships',
    houses: [7], planets: ['venus'], varga: 'D9', kp: [[2, 7, 11], [1, 6, 10, 12]],
    yogas: [], doshas: ['mangal'],
    todo: {
      good: ['रिश्ते की ज़रूरी बात आगे बढ़ाने का अच्छा समय है।', 'A good time to take relationship matters forward.'],
      mixed: ['रोज़ कुछ समय बिना मोबाइल के साथ बिताएँ।', 'Spend some phone-free time together daily.'],
      care: ['गुस्से में बात रोकें; बड़ा फ़ैसला ठंडे दिमाग से लें।', 'Pause when angry; decide with a calm mind.'],
    },
  },
  {
    id: 'home', titleHi: 'घर, माँ और ज़मीन-जायदाद', titleEn: 'Home, mother and property',
    houses: [4], planets: ['moon', 'mars'], varga: 'D4', kp: [[4, 11, 12], [3, 5, 10]],
    yogas: [], doshas: ['pitra'],
    todo: {
      good: ['घर या जायदाद की बात सोच रहे हैं तो जानकारी जुटाना शुरू करें।', 'If you are considering property, start gathering details.'],
      mixed: ['घर के लिए खर्च की सीमा पहले तय करें।', 'Fix a budget before spending on the home.'],
      care: ['जायदाद के कागज़ वकील से जँचवाए बिना पैसा न दें।', 'Do not pay for property before a lawyer checks the papers.'],
    },
  },
  {
    id: 'health', titleHi: 'सेहत की आदतें', titleEn: 'Health habits',
    houses: [1], planets: ['sun', 'mars'], varga: null, kp: [[1, 5, 11], [6, 8, 12]],
    yogas: [], doshas: [],
    todo: {
      good: ['अच्छी दिनचर्या बनी रहने दें।', 'Keep your good routine going.'],
      mixed: ['रोज़ 20 मिनट टहलें और समय पर खाना खाएँ।', 'Walk 20 minutes daily and eat on time.'],
      care: ['आराम को टालें नहीं; तकलीफ़ हो तो डॉक्टर को दिखाएँ।', 'Do not put off rest; see a doctor if something is wrong.'],
    },
  },
  {
    id: 'mind', titleHi: 'मन की शांति', titleEn: 'Peace of mind',
    houses: [5], planets: ['moon', 'mercury'], varga: null, kp: [[4, 5, 9, 11], [6, 8, 12]],
    yogas: ['gaja-kesari'], doshas: ['sade-sati', 'grahan'],
    todo: {
      good: ['मन साफ़ है, पढ़ाई या नया हुनर शुरू करें।', 'Your mind is clear; start learning something.'],
      mixed: ['सोने से एक घंटा पहले मोबाइल बंद रखें।', 'Keep the phone off for an hour before bed.'],
      care: ['मन भारी हो तो अपने किसी भरोसेमंद से बात करें।', 'If you feel low, talk to someone you trust.'],
    },
  },
];

const VALUE: Record<PlainTone, number> = { good: 1, mixed: 0.55, care: 0.15 };
export const evidenceValue = (e: Pick<VerdictEvidence, 'tone' | 'value'>) => e.value ?? VALUE[e.tone];
/**
 * बहुत सारी जाँचों का औसत हमेशा बीच में सिमट जाता है, इसलिए उसे बीच से थोड़ा फैलाते हैं।
 * 59 इसी औसत का बीच है (150 कुंडलियों पर देखा), ताकि ‘अच्छा’ और ‘ध्यान’ पहले जितने ही मिलें।
 */
const spread = (raw: number) => Math.round(Math.min(98, Math.max(5, 62 + (raw - 59) * 1.4)));
const toneOf = (score: number): PlainTone => (score >= 68 ? 'good' : score >= 48 ? 'mixed' : 'care');
/** सीमा के ठीक पास वाले अंक पर साफ़ लिखें, ताकि एक-दो अंक का फ़र्क बड़ा न लगे */
const nearHi = (score: number) =>
  score >= 66 && score < 68 ? ', ‘अच्छा’ के बिल्कुल करीब' : score >= 46 && score < 48 ? ', ‘मिला-जुला’ के बिल्कुल करीब' : '';
const WORD: Record<PlainTone, readonly [string, string]> = {
  good: ['अच्छा', 'good'],
  mixed: ['मिला-जुला', 'mixed'],
  care: ['सँभलकर चलने वाला', 'one for caution'],
};

const OVERALL_TODO: Record<PlainTone, readonly [string, string]> = {
  good: ['जो बड़ा काम सोच रखा है उसकी शुरुआत करें, कमज़ोर हिस्से पर साथ-साथ ध्यान दें।', 'Start the big thing you planned, and keep an eye on the weak area.'],
  mixed: ['मज़बूत हिस्से के काम आगे बढ़ाएँ, कमज़ोर हिस्से के बड़े फ़ैसले सोचकर लें।', 'Push ahead in the strong area; think twice on big decisions in the weak one.'],
  care: ['अभी बड़े बदलाव टालें और रोज़ के काम ठीक से पूरे करें।', 'Postpone big changes and do daily work well.'],
};

export function buildCombinedVerdict(params: {
  kundali: KundaliData;
  transitKundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  dasha: VimshottariResult;
  date: Date;
  /** हथेली, अंगूठे और चेहरे के असली स्कैन */
  bodyScans?: BodyScans;
}): CombinedVerdict {
  const scans = params.bodyScans ?? {};
  const { kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, date } = params;
  const reports = shastraReports(kundali, ashtakavargaReport, date);
  const power = reports.power();
  const timeSensitivity = evaluateTimeSensitivityBand(kundali);
  const scanQualityScores = [
    scans.palm?.qualityScore,
    scans.thumb?.qualityScore,
    scans.face?.qualityScore,
  ].filter((q): q is number => typeof q === 'number');
  const avgScanQuality =
    scanQualityScores.length > 0
      ? scanQualityScores.reduce((a, b) => a + b, 0) / scanQualityScores.length
      : undefined;
  // चल रही दशा का आम असर वही इंजन बताता है जो दशा वाले पेज पर है; हर हिस्से का अपना असर areaDasha जोड़ता है
  const dashaTone = buildComprehensiveDashaAnalysis(dasha, kundali).plain?.tone ?? 'mixed';
  const vargaBalance = (v: ReturnType<typeof computeVargaChart>) =>
    v.placements.reduce((n, p) => n + (p.dignity === 'exalted' || p.dignity === 'own' ? 1 : p.dignity === 'debilitated' ? -1 : 0), 0);

  const areas = AREAS.map((spec): LifeAreaVerdict => {
    const evidence: VerdictEvidence[] = [];
    const sav = spec.houses.map((h) => ashtakavargaReport.houses[h - 1]?.savBindus ?? 28);
    const avg = sav.reduce((a, b) => a + b, 0) / sav.length;
    evidence.push({
      id: 'base', labelHi: 'जन्म से मिली ताकत', labelEn: 'Strength from birth',
      technicalHi: `भाव ${spec.houses.join(', ')} में सर्वाष्टकवर्ग ${sav.join(', ')} बिंदु`,
      technicalEn: `House ${spec.houses.join(', ')} SAV ${sav.join(', ')}`,
      tone: avg >= 30 ? 'good' : avg >= 26 ? 'mixed' : 'care', value: softValue(avg, 30, 26), weight: 2,
    });
    evidence.push(areaLord(spec, kundali, power), areaHouse(spec, kundali));
    const planets = power.planetProfiles.filter((p) => spec.planets.includes(p.planet.key));
    if (planets.length) {
      const mean = planets.reduce((a, p) => a + p.effectivePower, 0) / planets.length;
      evidence.push({
        id: 'planet', labelHi: 'इस विषय के मुख्य ग्रह', labelEn: 'Main planets for this topic',
        technicalHi: planets.map((p) => `${p.planet.nameHi} बल ${Math.round(p.effectivePower)}%`).join(', '),
        technicalEn: planets.map((p) => `${p.planet.nameHi} ${Math.round(p.effectivePower)}%`).join(', '),
        tone: mean >= 62 ? 'good' : mean >= 42 ? 'mixed' : 'care', value: softValue(mean, 62, 42), weight: 1.5,
      });
    }
    if (spec.varga) {
      const v = computeVargaChart(kundali, spec.varga);
      evidence.push({
        id: 'chart', labelHi: 'इसी विषय का खास चार्ट', labelEn: 'The special chart for this topic',
        technicalHi: `${v.meta.titleHi}: ${v.insightHeadlineHi}`, technicalEn: `${spec.varga} chart`,
        tone: v.plain?.tone ?? 'mixed', value: clamp01(0.55 + 0.12 * vargaBalance(v), 0.15), weight: 1.5,
      });
    }
    for (const y of yogasReport.activeAuspicious.filter((x) => spec.yogas.includes(x.id))) {
      evidence.push({ id: y.id, labelHi: 'कुंडली की खास अच्छी बात', labelEn: 'A special good point', technicalHi: y.nameHi, technicalEn: y.nameHi, tone: 'good', weight: 1 });
    }
    for (const d of doshReport.items.filter((x) => x.present && spec.doshas.includes(x.id))) {
      evidence.push({
        id: d.id, labelHi: 'ध्यान रखने वाली बात', labelEn: 'A point to watch',
        technicalHi: `${d.nameHi} (${d.severityLabelHi})`, technicalEn: `${d.nameHi} (${d.severityLabelHi})`,
        tone: d.severityScore >= 2 ? 'care' : 'mixed', weight: 1,
      });
    }
    evidence.push(...shastraEvidence(spec, { ...params, bodyScans: scans }, reports), areaDasha(spec, kundali, power, dasha, dashaTone), areaTransit(spec, kundali, transitKundali, ashtakavargaReport));

    const calibratedWeights = evidence.map((e) =>
      getCalibratedShastraWeight(e.id, e.weight, {
        timeConfidenceLevel: timeSensitivity.confidenceLevel,
        scanQualityScore: avgScanQuality,
      })
    );
    const total = calibratedWeights.reduce((a, w) => a + w, 0) || 1;
    const score = spread(
      (evidence.reduce((a, e, idx) => a + calibratedWeights[idx] * evidenceValue(e), 0) / total) *
        100
    );
    const tone = toneOf(score);
    const good = evidence.filter((e) => e.tone === 'good');
    const weak = evidence.filter((e) => e.tone === 'care').sort((a, b) => b.weight - a.weight);
    const areaConflict = buildShastraConflictNarrative(
      evidence.map((e) => ({
        id: e.id,
        labelHi: e.labelHi,
        labelEn: e.labelEn,
        score0to100: Math.round(evidenceValue(e) * 100),
      }))
    );
    const plain: PlainReading = {
      tone,
      meaningHi: `सब जाँचें मिलाकर ‘${spec.titleHi}’ का हाल ${tone === 'good' ? 'अच्छा है' : tone === 'mixed' ? 'मिला-जुला है' : 'थोड़ा ध्यान माँगता है'} (100 में ${score}${nearHi(score)})।`,
      meaningEn: `All checks together, ${spec.titleEn.toLowerCase()} looks ${tone === 'good' ? 'good' : tone === 'mixed' ? 'mixed' : 'like it needs care'} (${score}/100).`,
      effectHi: `${evidence.length} में से ${good.length} जाँचें अच्छी निकलीं${weak.length ? `, ${weak.length} कमज़ोर। सबसे कमज़ोर: ${weak[0].labelHi}` : ' और कोई कमज़ोर नहीं'}।`,
      effectEn: `${good.length} of ${evidence.length} checks are good${weak.length ? ` and ${weak.length} weak. Weakest: ${weak[0].labelEn.toLowerCase()}` : ', none weak'}.`,
      actionHi: spec.todo[tone][0],
      actionEn: spec.todo[tone][1],
    };
    return {
      id: spec.id,
      titleHi: spec.titleHi,
      titleEn: spec.titleEn,
      score,
      tone,
      evidence,
      plain,
      conflictNarrative: areaConflict,
    };
  });

  const ranked = [...areas].sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const weakest = ranked[ranked.length - 1];
  const score = Math.round(areas.reduce((a, x) => a + x.score, 0) / areas.length);
  const tone = toneOf(score);
  const overallConflict = buildShastraConflictNarrative(
    areas.map((a) => ({
      id: a.id,
      labelHi: a.titleHi,
      labelEn: a.titleEn,
      score0to100: a.score,
    }))
  );
  return {
    score,
    tone,
    best,
    weakest,
    areas,
    body: buildBodyChart(kundali, scans),
    conflictNarrative: overallConflict,
    timeConfidenceLevel: timeSensitivity.confidenceLevel,
    plain: {
      tone,
      meaningHi: `सब कुछ मिलाकर आपका अभी का समय ${WORD[tone][0]} है (100 में ${score})।`,
      meaningEn: `Everything together, your current time is ${WORD[tone][1]} (${score}/100).`,
      effectHi: `सबसे अच्छा हाल ‘${best.titleHi}’ का है और सबसे ज़्यादा ध्यान ‘${weakest.titleHi}’ को चाहिए।`,
      effectEn: `${best.titleEn} is doing best; ${weakest.titleEn.toLowerCase()} needs the most attention.`,
      actionHi: OVERALL_TODO[tone][0],
      actionEn: OVERALL_TODO[tone][1],
    },
  };
}
