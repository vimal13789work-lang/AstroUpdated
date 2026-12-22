/**
 * मिला-जुला नतीजा
 * ----------------------------------------------------------------------------
 * ज़िंदगी के हर बड़े हिस्से के लिए अलग-अलग इंजनों के नतीजे जोड़कर एक नतीजा:
 * टेक्निकल सबूत (evidence) और आसान मतलब (plain), दोनों साथ। कोई भी इंजन
 * बदलेगा तो यहाँ का अंक, नतीजा और मतलब अपने-आप बदलेगा।
 */
import type { AshtakavargaReport } from './ashtakavarga';
import type { KundaliData, KundaliDoshReport, PlanetKey } from './vedicKundali';
import type { KundaliYogasReport } from './kundaliYogas';
import type { VimshottariResult } from './vimshottariDasha';
import type { VargaChartId } from './vargaAndChalit';
import type { PlainReading, PlainTone } from './plainReading';
import { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import { buildFullAntardashaTimeline } from './dashaTransitionEngine';
import { buildBodyChart, type BodyChartReport } from './bodyChartEngine';
import type { BodyScans } from './bodyScans';
import { calculateGanitiyaNumerology, buildNandiNadiReport } from './bhavishyaVidyaEngine';
import { calculateKPAstrology } from './kpAstrologyEngine';
import { buildLalKitabDeepSuite } from './lalKitabDeepEngine';
import { buildComprehensiveDashaAnalysis } from './vedicDashaPsychology';
import { computeVargaChart } from './vargaAndChalit';
import { calculateVarshaphal } from './varshaphalAndPrashna';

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
}

interface AreaSpec {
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
const toneOf = (score: number): PlainTone => (score >= 68 ? 'good' : score >= 48 ? 'mixed' : 'care');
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

type LineKey = 'life' | 'head' | 'heart' | 'fate' | 'sun';
const PALM_LINES: Partial<Record<LifeAreaId, LineKey>> = { work: 'fate', money: 'sun', marriage: 'heart', health: 'life', mind: 'head' };

/** असली स्कैन से मिले सबूत। स्कैन न हो तो कुछ नहीं गिना जाता; अनुमान को सबूत नहीं मानते। */
function scanEvidence(area: LifeAreaId, scans: BodyScans): VerdictEvidence[] {
  const out: VerdictEvidence[] = [];
  const line = scans.palm?.majorLines.find((l) => l.key === PALM_LINES[area]);
  if (line) {
    out.push({
      id: 'palm', labelHi: 'हस्तरेखा (आपका स्कैन)', labelEn: 'Palm (your scan)',
      technicalHi: `${line.nameHi} ${Math.round(line.strength)}%`, technicalEn: `${line.nameEn} ${Math.round(line.strength)}%`,
      tone: line.strength >= 72 ? 'good' : line.strength >= 55 ? 'mixed' : 'care', weight: 0.75,
    });
  }
  const t = scans.thumb;
  if (t && area === 'mind') {
    out.push({
      id: 'thumb', labelHi: 'अंगूठा शास्त्र (आपका स्कैन)', labelEn: 'Thumb (your scan)',
      technicalHi: `इच्छाशक्ति ${Math.round(t.willpowerPct)}%, विवेक ${Math.round(t.logicPct)}%`,
      technicalEn: `Will ${Math.round(t.willpowerPct)}%, logic ${Math.round(t.logicPct)}%`,
      tone: Math.abs(t.willpowerPct - t.logicPct) <= 5 ? 'good' : 'mixed', weight: 0.75,
    });
  }
  if (t && area === 'money') {
    out.push({
      id: 'thumb', labelHi: 'अंगूठा शास्त्र (आपका स्कैन)', labelEn: 'Thumb (your scan)',
      technicalHi: `यव चिह्न ${Math.round(t.yavaScore)}%`, technicalEn: `Yava mark ${Math.round(t.yavaScore)}%`,
      tone: t.yavaStatus === 'clear' ? 'good' : 'mixed', weight: 0.75,
    });
  }
  const f = scans.face;
  if (f?.facial.faceDetected && area === 'work') {
    const b = f.facial.triBhag;
    out.push({
      id: 'face', labelHi: 'सामुद्रिक (आपका स्कैन)', labelEn: 'Face reading (your scan)',
      technicalHi: `मुख का मध्य भाग ${Math.round(b.middleThirdPct)}%`, technicalEn: `Middle third ${Math.round(b.middleThirdPct)}%`,
      tone: b.middleThirdPct >= Math.max(b.upperThirdPct, b.lowerThirdPct) ? 'good' : 'mixed', weight: 0.5,
    });
  }
  if (f?.body.poseDetected && area === 'health') {
    const p = Math.round(f.body.postureScore);
    out.push({
      id: 'posture', labelHi: 'खड़े होने का ढंग (आपका स्कैन)', labelEn: 'Posture (your scan)',
      technicalHi: `मुद्रा ${p}%`, technicalEn: `Posture ${p}%`,
      tone: p >= 70 ? 'good' : p >= 50 ? 'mixed' : 'care', weight: 0.5,
    });
  }
  return out;
}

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
  const power = calculateKundaliGrahaPowerReport(kundali);
  const year = calculateVarshaphal(kundali, date.getFullYear(), kundali.city, date);
  const phase = buildFullAntardashaTimeline({ kundali, maha: dasha.activeMahadasha, referenceDate: date }).find((r) => r.status === 'active');
  const natalMoon = kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? kundali.lagnaRashiIndex;
  const fromMoon = (key: PlanetKey) =>
    (((transitKundali.planets.find((p) => p.key === key)?.rashiIndex ?? natalMoon) - natalMoon + 12) % 12) + 1;
  const guru = fromMoon('jupiter');
  const shani = fromMoon('saturn');
  const guruOk = [2, 5, 7, 9, 11].includes(guru);
  const shaniOk = [3, 6, 11].includes(shani);

  // समय वाली जाँचें हर हिस्से पर एक जैसी लगती हैं
  const timing: VerdictEvidence[] = [
    {
      id: 'year', labelHi: 'यह साल', labelEn: 'This year',
      technicalHi: `वर्षफल ${Math.round(year.yearlyRatingScore)}/100, मुंथा भाव ${year.muntha.houseInVarsha}`,
      technicalEn: `Varshaphal ${Math.round(year.yearlyRatingScore)}/100, Muntha in house ${year.muntha.houseInVarsha}`,
      tone: year.plain?.tone ?? 'mixed', weight: 1,
    },
    {
      id: 'transit', labelHi: 'गुरु और शनि की अभी की चाल', labelEn: 'Jupiter and Saturn right now',
      technicalHi: `चन्द्र से गुरु भाव ${guru}, शनि भाव ${shani}`,
      technicalEn: `From Moon: Jupiter house ${guru}, Saturn house ${shani}`,
      tone: guruOk && shaniOk ? 'good' : guruOk || shaniOk ? 'mixed' : 'care', weight: 1,
    },
  ];
  if (phase) {
    timing.unshift({
      id: 'dasha', labelHi: 'अभी चल रहा दौर', labelEn: 'Your current phase',
      technicalHi: `${phase.mahaPlanet.nameHi} महादशा में ${phase.planet.nameHi} अन्तर्दशा (${phase.toneLabelHi})`,
      technicalEn: `${phase.planet.nameHi} Antardasha in ${phase.mahaPlanet.nameHi} Mahadasha (${phase.toneLabelEn})`,
      tone: buildComprehensiveDashaAnalysis(dasha, kundali).plain?.tone ?? 'mixed', weight: 1.5,
    });
  }

  const ank = calculateGanitiyaNumerology(kundali.birthDateStr, kundali.name, date.getFullYear());
  const lal = buildLalKitabDeepSuite(kundali, ashtakavargaReport, date);
  const kp = calculateKPAstrology(kundali, date);
  const nadi = buildNandiNadiReport(kundali);
  const shared: VerdictEvidence[] = [
    ...timing,
    {
      id: 'numerology', labelHi: 'अंक ज्योतिष', labelEn: 'Numerology',
      technicalHi: `मूलांक ${ank.mulank}, भाग्यांक ${ank.bhagyank}, मेल ${ank.harmonyScore}%`,
      technicalEn: `Driver ${ank.mulank}, destiny ${ank.bhagyank}, harmony ${ank.harmonyScore}%`,
      tone: ank.harmonyScore >= 78 ? 'good' : ank.harmonyScore > 60 ? 'mixed' : 'care', weight: 0.5,
    },
    {
      id: 'lal-kitab', labelHi: 'लाल किताब', labelEn: 'Lal Kitab',
      technicalHi: `नेक अंक ${Math.round(lal.nekScorePct)}%`, technicalEn: `Nek score ${Math.round(lal.nekScorePct)}%`,
      tone: lal.nekScorePct >= 65 ? 'good' : lal.nekScorePct >= 45 ? 'mixed' : 'care', weight: 0.5,
    },
  ];

  const areas = AREAS.map((spec): LifeAreaVerdict => {
    const evidence: VerdictEvidence[] = [];
    const sav = spec.houses.map((h) => ashtakavargaReport.houses[h - 1]?.savBindus ?? 28);
    const avg = sav.reduce((a, b) => a + b, 0) / sav.length;
    evidence.push({
      id: 'base', labelHi: 'जन्म से मिली ताकत', labelEn: 'Strength from birth',
      technicalHi: `भाव ${spec.houses.join(', ')} में सर्वाष्टकवर्ग ${sav.join(', ')} बिंदु`,
      technicalEn: `House ${spec.houses.join(', ')} SAV ${sav.join(', ')}`,
      tone: avg >= 30 ? 'good' : avg >= 26 ? 'mixed' : 'care', weight: 2,
    });
    const planets = power.planetProfiles.filter((p) => spec.planets.includes(p.planet.key));
    if (planets.length) {
      const mean = planets.reduce((a, p) => a + p.effectivePower, 0) / planets.length;
      evidence.push({
        id: 'planet', labelHi: 'इस विषय के मुख्य ग्रह', labelEn: 'Main planets for this topic',
        technicalHi: planets.map((p) => `${p.planet.nameHi} बल ${Math.round(p.effectivePower)}%`).join(', '),
        technicalEn: planets.map((p) => `${p.planet.nameHi} ${Math.round(p.effectivePower)}%`).join(', '),
        tone: mean >= 62 ? 'good' : mean >= 42 ? 'mixed' : 'care', weight: 1.5,
      });
    }
    if (spec.varga) {
      const v = computeVargaChart(kundali, spec.varga);
      evidence.push({
        id: 'chart', labelHi: 'इसी विषय का खास चार्ट', labelEn: 'The special chart for this topic',
        technicalHi: `${v.meta.titleHi}: ${v.insightHeadlineHi}`, technicalEn: `${spec.varga} chart`,
        tone: v.plain?.tone ?? 'mixed', weight: 1.5,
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
    const cusp = kp.cusps[spec.houses[0] - 1];
    if (cusp) {
      const linked = kp.significators[cusp.subLord].primaryHouses;
      const yes = linked.filter((h) => spec.kp[0].includes(h)).length;
      const no = linked.filter((h) => spec.kp[1].includes(h)).length;
      evidence.push({
        id: 'kp', labelHi: 'केपी पद्धति', labelEn: 'KP system',
        technicalHi: `भाव ${spec.houses[0]} का उप-स्वामी ${cusp.subLordHi}, भाव ${linked.join(', ')} से जुड़ा`,
        technicalEn: `House ${spec.houses[0]} sub-lord ${cusp.subLordHi}, linked to houses ${linked.join(', ')}`,
        tone: yes > no ? 'good' : yes === no ? 'mixed' : 'care', weight: 1,
      });
    }
    const leaves = nadi.kandams.filter((k) => spec.houses.includes(k.kandamNumber));
    if (leaves.length) {
      const pct = Math.round(leaves.reduce((a, k) => a + k.strengthPct, 0) / leaves.length);
      evidence.push({
        id: 'nadi', labelHi: 'नंदी नाड़ी', labelEn: 'Nandi Nadi',
        technicalHi: `कांडम ${spec.houses.join(', ')}: ${pct}%`, technicalEn: `Kandam ${spec.houses.join(', ')}: ${pct}%`,
        tone: pct >= 76 ? 'good' : pct >= 60 ? 'mixed' : 'care', weight: 0.5,
      });
    }
    evidence.push(...scanEvidence(spec.id, scans), ...shared);

    const total = evidence.reduce((a, e) => a + e.weight, 0);
    const score = Math.round((evidence.reduce((a, e) => a + e.weight * VALUE[e.tone], 0) / total) * 100);
    const tone = toneOf(score);
    const good = evidence.filter((e) => e.tone === 'good');
    const weak = evidence.filter((e) => e.tone === 'care').sort((a, b) => b.weight - a.weight);
    const plain: PlainReading = {
      tone,
      meaningHi: `सब जाँचें मिलाकर ‘${spec.titleHi}’ का हाल ${tone === 'good' ? 'अच्छा है' : tone === 'mixed' ? 'मिला-जुला है' : 'थोड़ा ध्यान माँगता है'} (100 में ${score})।`,
      meaningEn: `All checks together, ${spec.titleEn.toLowerCase()} looks ${tone === 'good' ? 'good' : tone === 'mixed' ? 'mixed' : 'like it needs care'} (${score}/100).`,
      effectHi: `${evidence.length} में से ${good.length} जाँचें अच्छी निकलीं${weak.length ? `, ${weak.length} कमज़ोर। सबसे कमज़ोर: ${weak[0].labelHi}` : ' और कोई कमज़ोर नहीं'}।`,
      effectEn: `${good.length} of ${evidence.length} checks are good${weak.length ? ` and ${weak.length} weak. Weakest: ${weak[0].labelEn.toLowerCase()}` : ', none weak'}.`,
      actionHi: spec.todo[tone][0],
      actionEn: spec.todo[tone][1],
    };
    return { id: spec.id, titleHi: spec.titleHi, titleEn: spec.titleEn, score, tone, evidence, plain };
  });

  const ranked = [...areas].sort((a, b) => b.score - a.score);
  const best = ranked[0];
  const weakest = ranked[ranked.length - 1];
  const score = Math.round(areas.reduce((a, x) => a + x.score, 0) / areas.length);
  const tone = toneOf(score);
  return {
    score,
    tone,
    best,
    weakest,
    areas,
    body: buildBodyChart(kundali, scans),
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
