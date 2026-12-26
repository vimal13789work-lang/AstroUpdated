import { isHidden } from '../data/unverifiedFeatures';
/**
 * सारे शास्त्रों का एक साझा इंजन
 * ----------------------------------------------------------------------------
 * हर शास्त्र यहाँ एक बार दर्ज है: कुंडली से उसका नतीजा (`read`) और, अगर वह जन्म या
 * असली फ़ोटो पर टिका है, तो ‘सब मिलाकर नतीजा’ के लिए उसका सबूत (`evidence`)।
 * पेज, मिला-जुला नतीजा, PDF और यह सूची सब यहीं से पढ़ते हैं। नया शास्त्र सिर्फ़ इस
 * सूची में जोड़ना है; वह हर जगह अपने-आप आ जाएगा।
 */
import type { AreaSpec, VerdictEvidence } from './combinedVerdict';
import type { AshtakavargaReport } from './ashtakavarga';
import type { BodyScans } from './bodyScans';
import type { KundaliData, KundaliDoshReport, PlanetKey } from './vedicKundali';
import type { KundaliYogasReport } from './kundaliYogas';
import type { PanchangData } from './vedicPanchang';
import type { PlainReading, PlainTone } from './plainReading';
import { gradeOf, softValue, type Grade } from './softGrade';
import type { VimshottariResult } from './vimshottariDasha';
import { plainPanchangDay } from './plainReading';
import { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import { calculateVarshaphal } from './varshaphalAndPrashna';
import { calculateChineseAstrology, calculateGanitiyaNumerology, buildNandiNadiReport } from './bhavishyaVidyaEngine';
import { calculateKPAstrology, getExactKPSubLords } from './kpAstrologyEngine';
import { buildLalKitabDeepSuite } from './lalKitabDeepEngine';
import { calculateJaiminiProfile, type JaiminiKarakaItem } from './kundaliDeepSuiteEngine';
import { calculateAyurJyotish } from './ayurJyotishEngine';
import { buildBodyChart } from './bodyChartEngine';
import { computeTarabalaAndChandrabala } from './dailyTimingIntelligence';
import { buildPanchapakshiSchedule } from './panchapakshi';
import { computeDailyRealTimeSync } from './bhavishyaDeepEngines';
import { VASTU_SECTORS, doorDirectionsForMoon } from './vastuShastra';
import { calculateAshtakootaMilan } from './ashtakootaMilan';
import { INDIAN_CITIES } from '../data/indianCities';

export interface ShastraContext {
  kundali: KundaliData;
  transitKundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  dasha: VimshottariResult;
  date: Date;
  bodyScans?: BodyScans;
  panchang?: PanchangData;
  nowMinutes?: number;
  partner?: { name: string; birthDateStr: string; birthTimeStr: string; cityId: string } | null;
}

/** जन्म कुंडली और तारीख से बनने वाली रिपोर्टें; एक कुंडली के लिए एक ही बार बनती हैं। */
function makeReports(kundali: KundaliData, av: AshtakavargaReport, date: Date) {
  const lazy = <T,>(make: () => T) => {
    let made: { v: T } | null = null;
    return () => (made ??= { v: make() }).v;
  };
  return {
    power: lazy(() => calculateKundaliGrahaPowerReport(kundali)),
    year: lazy(() => calculateVarshaphal(kundali, date.getFullYear(), kundali.city, date)),
    numerology: lazy(() => calculateGanitiyaNumerology(kundali.birthDateStr, kundali.name, date.getFullYear())),
    lalKitab: lazy(() => buildLalKitabDeepSuite(kundali, av, date)),
    kp: lazy(() => calculateKPAstrology(kundali, date)),
    nadi: lazy(() => buildNandiNadiReport(kundali)),
    jaimini: lazy(() => calculateJaiminiProfile(kundali)),
    ayur: lazy(() => calculateAyurJyotish(kundali)),
    chinese: lazy(() => calculateChineseAstrology(kundali.birthDateStr)),
  };
}
export type ShastraReports = ReturnType<typeof makeReports>;

const cache = new WeakMap<KundaliData, Map<number, ShastraReports>>();
export function shastraReports(kundali: KundaliData, av: AshtakavargaReport, date: Date): ShastraReports {
  let byDate = cache.get(kundali);
  if (!byDate) cache.set(kundali, (byDate = new Map()));
  let r = byDate.get(date.getTime());
  if (!r) {
    if (byDate.size > 12) byDate.clear();
    byDate.set(date.getTime(), (r = makeReports(kundali, av, date)));
  }
  return r;
}

export type ShastraBasis = 'birth' | 'photo' | 'time' | 'question' | 'partner';

export interface ShastraReading {
  id: string;
  nameHi: string;
  nameEn: string;
  basis: ShastraBasis;
  /** ‘सब मिलाकर नतीजा’ में गिना गया या नहीं */
  counted: boolean;
  path: string;
  technicalHi: string;
  technicalEn: string;
  plain: PlainReading;
}

type Out = Pick<ShastraReading, 'technicalHi' | 'technicalEn' | 'plain'>;
interface ShastraDef {
  id: string;
  nameHi: string;
  nameEn: string;
  basis: ShastraBasis;
  path: string;
  read: (c: ShastraContext, r: ShastraReports) => Out;
  evidence?: (area: AreaSpec, c: ShastraContext, r: ShastraReports) => VerdictEvidence[];
}

const say = (tone: PlainTone, hi: readonly [string, string, string], en: readonly [string, string, string]): PlainReading => ({
  tone, meaningHi: hi[0], effectHi: hi[1], actionHi: hi[2], meaningEn: en[0], effectEn: en[1], actionEn: en[2],
});
const pct = (n: number) => Math.round(n);
const band = (v: number, good: number, mid: number): PlainTone => (v >= good ? 'good' : v >= mid ? 'mixed' : 'care');
/** वही सीमाएँ, पर अंक धीरे-धीरे बदलता है: सीमा के आसपास ज़रा से फ़र्क से नतीजा नहीं उछलता */
const soft = (v: number, good: number, mid: number): Grade => ({ tone: band(v, good, mid), value: softValue(v, good, mid) });
/** ऐप का बनाया अंक छिपा हो तो सिर्फ़ शब्द */
const WORDS = isHidden('own-scores');
const doshaOrder = (a: { vataScore: number; pittaScore: number; kaphaScore: number }, isEn: boolean): string => {
  const list = ([['वात', 'Vata', a.vataScore], ['पित्त', 'Pitta', a.pittaScore], ['कफ', 'Kapha', a.kaphaScore]] as const).map((x) => ({ name: x[isEn ? 1 : 0], v: x[2] })).sort((x, y) => y.v - x.v);
  return WORDS ? (isEn ? `Most to least: ${list.map((x) => x.name).join(', ')}` : `ज़्यादा से कम: ${list.map((x) => x.name).join(', ')}`) : list.map((x) => `${x.name} ${x.v}%`).join(', ');
};
const strengthOf = (r: ShastraReports, k: PlanetKey) => pct(r.power().planetProfiles.find((p) => p.planet.key === k)?.effectivePower ?? 50);

/** सवाल या पत्ते-पासे पर चलने वाले शास्त्र: उनका जवाब नहीं बदलते, कुंडली का हाल साथ रखते हैं। */
const asked = (what: readonly [string, string], c: ShastraContext): Out => ({
  technicalHi: `साथ में पढ़ें: लग्न ${c.kundali.lagnaRashiNameHi}, चन्द्र राशि ${c.kundali.avakahada.janmaRashiHi}, ${c.dasha.activeMahadasha.planet.nameHi} महादशा में ${c.dasha.activeAntardasha.planet.nameHi} अन्तर्दशा`,
  technicalEn: `Read with: Lagna ${c.kundali.lagnaRashiNameHi}, Moon sign ${c.kundali.avakahada.janmaRashiHi}, ${c.dasha.activeAntardasha.planet.nameHi} in ${c.dasha.activeMahadasha.planet.nameHi} dasha`,
  plain: say('mixed',
    [`यह ${what[0]} पर जवाब देता है, जन्म तारीख पर नहीं।`, 'इसलिए इसका अंक कुल नतीजे में नहीं जुड़ता, पर पेज पर आपकी कुंडली का हाल साथ दिखता है।', 'जवाब को कुंडली के हाल के साथ मिलाकर पढ़ें।'],
    [`This answers ${what[1]}, not your birth date.`, 'So it is not added to the total, but your chart’s state is shown beside it.', 'Read the answer together with your chart.']),
});

const bodyDef = (id: 'palm' | 'thumb' | 'face', nameHi: string, nameEn: string, path: string, evidence: ShastraDef['evidence']): ShastraDef => ({
  id, nameHi, nameEn, basis: 'photo', path, evidence,
  read: (c) => {
    const g = buildBodyChart(c.kundali, c.bodyScans).groups.find((x) => x.id === id)!;
    const t = g.traits[0];
    return {
      technicalHi: `${t.partHi}: ${t.technicalHi}${g.matchPct === null ? '' : `; कुंडली से मेल ${g.matchPct}%`}`,
      technicalEn: `${t.partEn}: ${t.technicalEn}${g.matchPct === null ? '' : `; chart match ${g.matchPct}%`}`,
      plain: g.plain,
    };
  },
});

const ev = (id: string, label: readonly [string, string], technical: readonly [string, string], grade: PlainTone | Grade, weight: number): VerdictEvidence => ({
  id, labelHi: label[0], labelEn: label[1], technicalHi: technical[0], technicalEn: technical[1], weight,
  ...(typeof grade === 'string' ? { tone: grade } : grade),
});
const PALM_LINE: Partial<Record<string, string>> = { work: 'fate', money: 'sun', marriage: 'heart', health: 'life', mind: 'head' };
const JAIMINI_ROLE: Partial<Record<string, JaiminiKarakaItem['code']>> = { work: 'AmK', marriage: 'DK', home: 'MK', mind: 'AK' };

export const SHASTRAS: ShastraDef[] = [
  {
    id: 'kundali', nameHi: 'कुंडली ज्योतिष', nameEn: 'Kundali Jyotish', basis: 'birth', path: '/kundali',
    read: (c, r) => ({
      technicalHi: `लग्न ${c.kundali.lagnaRashiNameHi}, चन्द्र राशि ${c.kundali.avakahada.janmaRashiHi}, ${c.dasha.activeMahadasha.planet.nameHi} महादशा में ${c.dasha.activeAntardasha.planet.nameHi}`,
      technicalEn: `Lagna ${c.kundali.lagnaRashiNameHi}, Moon sign ${c.kundali.avakahada.janmaRashiHi}, ${c.dasha.activeAntardasha.planet.nameHi} in ${c.dasha.activeMahadasha.planet.nameHi}`,
      plain: r.power().plain ?? say('mixed', ['कुंडली तैयार है।', 'नतीजे इसी से बनते हैं।', 'कुंडली पेज देखें।'], ['Your chart is ready.', 'All results come from it.', 'Open the chart page.']),
    }),
    // भाव, ग्रह, चार्ट, योग-दोष, दशा और गोचर के सबूत combinedVerdict.ts में बनते हैं
    evidence: () => [],
  },
  {
    id: 'varshaphal', nameHi: 'वर्षफल', nameEn: 'Varshaphal', basis: 'birth', path: '/kundali/varshaphal',
    read: (_c, r) => {
      const y = r.year();
      return { technicalHi: `${y.yearlyRatingLabelHi}, वर्षेश ${y.varshesh.planetNameHi}, मुंथा भाव ${y.muntha.houseInVarsha}`, technicalEn: `${y.yearlyRatingLabelEn}, Muntha in house ${y.muntha.houseInVarsha}`, plain: y.plain! };
    },
    evidence: (_a, _c, r) => {
      const y = r.year();
      return [ev('year', ['यह साल', 'This year'], [`${y.yearlyRatingLabelHi}, वर्षेश ${y.varshesh.planetNameHi}, मुंथा भाव ${y.muntha.houseInVarsha}`, `${y.yearlyRatingLabelEn}, Muntha in house ${y.muntha.houseInVarsha}`], soft(y.yearlyRatingScore, 70, 50), 1)];
    },
  },
  {
    id: 'kp', nameHi: 'नक्षत्र व केपी', nameEn: 'Nakshatra and KP', basis: 'birth', path: '/bhavishya/nakshatra-kp',
    read: (c, r) => {
      const cusp = r.kp().cusps[9];
      return {
        technicalHi: `जन्म नक्षत्र ${c.kundali.avakahada.janmaNakshatraHi}; भाव 10 का उप-स्वामी ${cusp.subLordHi}`,
        technicalEn: `Birth star ${c.kundali.avakahada.janmaNakshatraHi}; house 10 sub-lord ${cusp.subLordHi}`,
        plain: say('mixed', ['यह तरीका बताता है कि कोई काम बनेगा या अटकेगा।', 'नौकरी, पैसा, शादी और घर, हर हिस्से में इसका अलग असर गिना गया है।', 'जिस हिस्से में यह ‘कमज़ोर’ हो, वहाँ जल्दी न करें।'],
          ['This method shows whether a matter is likely to work out.', 'Its effect is counted separately for each area of life.', 'Do not rush where it is weak.']),
      };
    },
    evidence: (area, _c, r) => {
      const kp = r.kp();
      const cusp = kp.cusps[area.houses[0] - 1];
      if (!cusp) return [];
      const linked = kp.significators[cusp.subLord].primaryHouses;
      const fit = (key: typeof cusp.subLord) => {
        const houses = kp.significators[key].primaryHouses;
        const yes = houses.filter((h) => area.kp[0].includes(h)).length;
        const no = houses.filter((h) => area.kp[1].includes(h)).length;
        return (yes - no) / Math.max(2, yes + no);
      };
      // जन्म समय में 5-6 मिनट का फ़र्क आम है और उतने में उप-स्वामी बदल जाता है,
      // इसलिए आसपास के उप-स्वामी भी दूरी के हिसाब से गिने जाते हैं (1 अंश ≈ 4 मिनट)
      let near = 0;
      let total = 0;
      for (let d = -2; d <= 2.001; d += 0.25) {
        const w = 2.25 - Math.abs(d);
        near += w * fit(getExactKPSubLords((cusp.cuspDegree + d + 360) % 360).subLord);
        total += w;
      }
      return [ev('kp', ['केपी पद्धति', 'KP system'], [`भाव ${area.houses[0]} का उप-स्वामी ${cusp.subLordHi}, भाव ${linked.join(', ')} से जुड़ा`, `House ${area.houses[0]} sub-lord ${cusp.subLordHi}, linked to houses ${linked.join(', ')}`], gradeOf(0.55 + 0.4 * (near / total)), 1)];
    },
  },
  {
    id: 'nadi', nameHi: 'नंदी नाड़ी', nameEn: 'Nandi Nadi', basis: 'birth', path: '/bhavishya/nandi-nadi',
    read: (_c, r) => {
      const n = r.nadi();
      const k = [...n.kandams].sort((a, b) => b.strengthPct - a.strengthPct)[0];
      return { technicalHi: `${n.keyCombinations[0].pairHi}; ${n.keyCombinations[1].pairHi}`, technicalEn: `${n.keyCombinations[0].pairEn}; ${n.keyCombinations[1].pairEn}`, plain: k.plain! };
    },
    // भाव वाले प्रतिशत ऐप के अपने हैं, इसलिए मिले-जुले नतीजे में सबूत नहीं बनते
  },
  {
    id: 'numerology', nameHi: 'अंक विद्या', nameEn: 'Numerology', basis: 'birth', path: '/bhavishya/ganitiya-ank',
    read: (_c, r) => {
      const a = r.numerology();
      const tone = band(a.harmonyScore, 78, 61);
      return {
        technicalHi: `मूलांक ${a.mulank}, भाग्यांक ${a.bhagyank}, नामांक ${a.nameNumber}${WORDS ? '' : `, मेल ${a.harmonyScore}%`}`,
        technicalEn: `Driver ${a.mulank}, destiny ${a.bhagyank}, name ${a.nameNumber}${WORDS ? '' : `, harmony ${a.harmonyScore}%`}`,
        plain: say(tone,
          [`आपकी जन्म तारीख और नाम के अंक आपस में ${tone === 'good' ? 'अच्छे मिलते हैं' : tone === 'mixed' ? 'ठीक-ठाक मिलते हैं' : 'कम मिलते हैं'}।`, tone === 'care' ? 'एक काम में दो मन रह सकते हैं और फ़ैसले में देर लग सकती है।' : 'जो ठानते हैं, उसमें स्वभाव भी साथ देता है।', tone === 'care' ? 'एक समय में एक ही लक्ष्य रखें।' : 'ज़रूरी काम अपने अच्छे अंक वाली तारीख पर रखें।'],
          [`Your birth and name numbers ${tone === 'good' ? 'match well' : tone === 'mixed' ? 'match fairly' : 'match little'}.`, tone === 'care' ? 'You may feel pulled two ways and decide slowly.' : 'Your nature supports what you decide.', tone === 'care' ? 'Keep one goal at a time.' : 'Use dates of your good number for key work.']),
      };
    },
    evidence: (_a, _c, r) => {
      const a = r.numerology();
      return [ev('numerology', ['अंक ज्योतिष', 'Numerology'], [`मूलांक ${a.mulank}, भाग्यांक ${a.bhagyank}, मेल ${a.harmonyScore}%`, `Driver ${a.mulank}, destiny ${a.bhagyank}, harmony ${a.harmonyScore}%`], soft(a.harmonyScore, 78, 61), 0.5)];
    },
  },
  {
    id: 'lal-kitab', nameHi: 'लाल किताब', nameEn: 'Lal Kitab', basis: 'birth', path: '/kundali/lal-kitab',
    read: (_c, r) => {
      const p = pct(r.lalKitab().nekScorePct);
      const tone = band(p, 65, 45);
      return {
        technicalHi: `नेक ग्रह ${r.lalKitab().nekCount}, सावधानी वाले ${r.lalKitab().badCount}, चालू उम्र ${r.lalKitab().runningAge}`, technicalEn: `Good planets ${r.lalKitab().nekCount}, careful ${r.lalKitab().badCount}, running age ${r.lalKitab().runningAge}`,
        plain: say(tone, [`इस किताब के हिसाब से आपके ग्रह ${tone === 'good' ? 'ज़्यादातर साथ दे रहे हैं' : tone === 'mixed' ? 'आधे साथ और आधे बीच के हैं' : 'अभी ज़्यादा मेहनत माँग रहे हैं'}।`, 'इसका असर हर साल उम्र के साथ बदलता है।', 'इसके पेज पर दिए सस्ते और सादे उपाय में से एक चुनकर नियम से करें।'],
          [`By this system your planets are ${tone === 'good' ? 'mostly helpful' : tone === 'mixed' ? 'half helpful' : 'asking for more effort now'}.`, 'Its effect changes each year with age.', 'Pick one simple low-cost remedy from its page and keep at it.']),
      };
    },
    evidence: (_a, _c, r) => {
      const p = pct(r.lalKitab().nekScorePct);
      return [ev('lal-kitab', ['लाल किताब', 'Lal Kitab'], [`नेक अंक ${p}%`, `Nek score ${p}%`], soft(p, 65, 45), 0.5)];
    },
  },
  {
    id: 'jaimini', nameHi: 'जैमिनी', nameEn: 'Jaimini', basis: 'birth', path: '/kundali',
    read: (_c, r) => {
      const j = r.jaimini();
      return { technicalHi: `आत्मकारक ${j.atmakaraka.planetNameHi}, अमात्यकारक ${j.amatyakaraka.planetNameHi}, दारकारक ${j.darakaraka.planetNameHi}`, technicalEn: `Atmakaraka ${j.atmakaraka.planetNameHi}, Amatyakaraka ${j.amatyakaraka.planetNameHi}, Darakaraka ${j.darakaraka.planetNameHi}`, plain: j.plain! };
    },
    evidence: (area, _c, r) => {
      const k = r.jaimini().karakas.find((x) => x.code === JAIMINI_ROLE[area.id]);
      if (!k) return [];
      const s = strengthOf(r, k.planetKey);
      return [ev('jaimini', ['जैमिनी', 'Jaimini'], [`${k.titleHi} ${k.planetNameHi}, बल ${s}%`, `${k.titleEn} ${k.planetNameHi}, strength ${s}%`], soft(s, 62, 42), 0.5)];
    },
  },
  {
    id: 'ayur', nameHi: 'आयुर्ज्योतिष', nameEn: 'Ayur Jyotish', basis: 'birth', path: '/bhavishya',
    read: (_c, r) => {
      const a = r.ayur();
      const top = Math.max(a.vataScore, a.pittaScore, a.kaphaScore);
      return {
        technicalHi: doshaOrder(a, false), technicalEn: doshaOrder(a, true),
        plain: say(top <= 45 ? 'good' : 'mixed', [`आपके शरीर का स्वभाव ‘${a.dominantDoshaHi.split(' (')[0]}’ की तरफ़ माना जाता है।`, top <= 45 ? 'तीनों तत्व काफ़ी बराबर हैं।' : 'एक तत्व ज़्यादा है, इसलिए खाने और नींद का ध्यान ज़्यादा काम आएगा।', 'समय पर खाएँ और सोएँ; तकलीफ़ हो तो डॉक्टर को दिखाएँ।'],
          ['Your body type leans to one of the three classic types.', top <= 45 ? 'The three are fairly even.' : 'One is stronger, so regular food and sleep help more.', 'Eat and sleep on time; see a doctor if unwell.']),
      };
    },
    evidence: (area, _c, r) => {
      if (area.id !== 'health') return [];
      const a = r.ayur();
      const top = Math.max(a.vataScore, a.pittaScore, a.kaphaScore);
      return [ev('ayur', ['आयुर्ज्योतिष', 'Ayur Jyotish'], [`वात ${a.vataScore}%, पित्त ${a.pittaScore}%, कफ ${a.kaphaScore}%`, `Vata ${a.vataScore}%, Pitta ${a.pittaScore}%, Kapha ${a.kaphaScore}%`], { tone: top <= 45 ? 'good' : 'mixed', value: Math.min(0.95, Math.max(0.4, 0.775 - (top - 45) * 0.02)) }, 0.5)];
    },
  },
  bodyDef('palm', 'हस्तरेखा', 'Palmistry', '/bhavishya/hastarekha', (area, c) => {
    const line = c.bodyScans?.palm?.majorLines.find((l) => l.key === PALM_LINE[area.id]);
    return line ? [ev('palm', ['हस्तरेखा (आपका स्कैन)', 'Palm (your scan)'], [`${line.nameHi} ${pct(line.strength)}%`, `${line.nameEn} ${pct(line.strength)}%`], soft(line.strength, 72, 55), 0.75)] : [];
  }),
  bodyDef('thumb', 'अंगूठा शास्त्र', 'Thumb Shastra', '/bhavishya/angootha', (area, c) => {
    const t = c.bodyScans?.thumb;
    if (!t) return [];
    const label = ['अंगूठा शास्त्र (आपका स्कैन)', 'Thumb (your scan)'] as const;
    if (area.id === 'mind') return [ev('thumb', label, [`इच्छाशक्ति ${pct(t.willpowerPct)}%, विवेक ${pct(t.logicPct)}%`, `Will ${pct(t.willpowerPct)}%, logic ${pct(t.logicPct)}%`], Math.abs(t.willpowerPct - t.logicPct) <= 5 ? 'good' : 'mixed', 0.75)];
    if (area.id === 'money') return [ev('thumb', label, [`यव चिह्न ${pct(t.yavaScore)}%`, `Yava mark ${pct(t.yavaScore)}%`], t.yavaStatus === 'clear' ? 'good' : 'mixed', 0.75)];
    return [];
  }),
  bodyDef('face', 'सामुद्रिक शास्त्र', 'Samudrika Shastra', '/bhavishya/samudrika', (area, c) => {
    const f = c.bodyScans?.face;
    if (f?.facial.faceDetected && area.id === 'work') {
      const b = f.facial.triBhag;
      return [ev('face', ['सामुद्रिक (आपका स्कैन)', 'Face reading (your scan)'], [`मुख का मध्य भाग ${pct(b.middleThirdPct)}%`, `Middle third ${pct(b.middleThirdPct)}%`], b.middleThirdPct >= Math.max(b.upperThirdPct, b.lowerThirdPct) ? 'good' : 'mixed', 0.5)];
    }
    if (f?.body.poseDetected && area.id === 'health') {
      const p = pct(f.body.postureScore);
      return [ev('posture', ['खड़े होने का ढंग (आपका स्कैन)', 'Posture (your scan)'], [`मुद्रा ${p}%`, `Posture ${p}%`], soft(p, 70, 50), 0.5)];
    }
    return [];
  }),
  {
    id: 'chinese', nameHi: 'चीनी ज्योतिष', nameEn: 'Chinese Zodiac', basis: 'birth', path: '/bhavishya/chinese',
    read: (_c, r) => {
      const z = r.chinese();
      return {
        technicalHi: `${z.yearElement.hi} ${z.animal.nameHi}, वर्ष ${z.year}`, technicalEn: `${z.yearElement.en} ${z.animal.nameEn}, year ${z.year}`,
        plain: say('mixed', [`आपके जन्म साल का जानवर ‘${z.animal.nameHi}’ है।`, 'यह पूरे साल में जन्मे सब लोगों का एक ही होता है, इसलिए कुल अंक में नहीं जोड़ा जाता।', 'इसे स्वभाव समझने के लिए पढ़ें।'],
          [`Your birth-year animal is the ${z.animal.nameEn}.`, 'Everyone born that year shares it, so it is not added to the total.', 'Read it to understand temperament.']),
      };
    },
  },
  {
    id: 'vastu', nameHi: 'वास्तु', nameEn: 'Vastu', basis: 'birth', path: '/mann/vastu',
    read: (c) => {
      const moon = c.kundali.planets.find((p) => p.key === 'moon');
      const doors = doorDirectionsForMoon(moon?.rashiIndex ?? c.kundali.lagnaRashiIndex).map((id) => VASTU_SECTORS.find((x) => x.id === id)!);
      const hi = doors.map((d) => d.nameHi).join(' या ');
      const en = doors.map((d) => d.nameEn).join(' or ');
      return {
        technicalHi: `चन्द्र राशि ${c.kundali.avakahada.janmaRashiHi} से मुख्य द्वार: ${hi}`, technicalEn: `Main door from Moon sign ${c.kundali.avakahada.janmaRashiHi}: ${en}`,
        plain: say('mixed', [`वास्तु ग्रंथों में आपकी चन्द्र राशि के लिए मुख्य दरवाज़ा ‘${hi}’ में अच्छा माना गया है।`, 'यह नया घर चुनते या बनाते समय काम की बात है।', 'सोते समय सिर पूर्व या दक्षिण रखें; घर में तोड़-फोड़ की ज़रूरत नहीं।'],
          [`The Vastu texts favour a main door to the ${en} for your Moon sign.`, 'This helps when choosing or building a home.', 'Sleep with your head to the east or south; no demolition is needed.']),
      };
    },
  },
  {
    id: 'pakshi', nameHi: 'पंच पक्षी', nameEn: 'Panch Pakshi', basis: 'time', path: '/bhavishya/panch-pakshi',
    read: (c) => {
      const moon = c.kundali.planets.find((p) => p.key === 'moon')!;
      const sun = c.kundali.planets.find((p) => p.key === 'sun')!;
      if (!c.panchang) return asked(['दिन के समय', 'the time of day'], c);
      const s = buildPanchapakshiSchedule({ panchang: c.panchang, janmaNakshatraIndex: moon.nakshatraIndex, birthIsShukla: (moon.siderealLon - sun.siderealLon + 360) % 360 < 180, nowMinutes: c.nowMinutes ?? 720 });
      const a = s.currentSlot.activity;
      const tone = band(a.strengthPct, 70, 45);
      return {
        technicalHi: `जन्म पक्षी ${s.userBird.nameHi}; अभी ${a.nameHi} (${a.strengthPct}%), ${s.currentSlot.timeRangeLabel}`, technicalEn: `Birth bird ${s.userBird.nameEn}; now ${a.nameEn} (${a.strengthPct}%), ${s.currentSlot.timeRangeLabel}`,
        plain: say(tone, [`इस समय आपका ज़ोर ${tone === 'good' ? 'अच्छा' : tone === 'mixed' ? 'बीच का' : 'कम'} है।`, 'यह दिन में कई बार बदलता है, इसलिए कुल अंक में नहीं जोड़ा जाता।', tone === 'care' ? 'ज़रूरी बात अगले समय तक टाल दें।' : 'ज़रूरी बात अभी कर सकते हैं।'],
          [`Your energy now is ${tone === 'good' ? 'good' : tone === 'mixed' ? 'medium' : 'low'}.`, 'It changes several times a day, so it is not in the total.', tone === 'care' ? 'Leave key talks for the next period.' : 'You can do important work now.']),
      };
    },
  },
  {
    id: 'panchang', nameHi: 'पंचांग और मुहूर्त', nameEn: 'Panchang and Muhurat', basis: 'time', path: '/panchang',
    read: (c) => {
      if (!c.panchang) return asked(['चुने हुए दिन', 'the chosen day'], c);
      const { tarabala, chandrabala } = computeTarabalaAndChandrabala(c.kundali, c.panchang);
      const day = plainPanchangDay(c.panchang);
      const ok = [tarabala.tone, chandrabala.tone].filter((t) => t === 'good').length;
      const mine: PlainTone = ok === 2 ? 'good' : [tarabala.tone, chandrabala.tone].includes('caution') ? 'care' : 'mixed';
      const limbs = c.panchang.limbs.slice(0, 3).map((l) => l.nameHi).join(', ');
      return {
        technicalHi: `${limbs}; आपके जन्म नक्षत्र ${c.kundali.avakahada.janmaNakshatraHi} से ${tarabala.taraNameHi}, जन्म राशि से चन्द्र भाव ${chandrabala.houseFromMoon}`,
        technicalEn: `${limbs}; from your birth star ${c.kundali.avakahada.janmaNakshatraHi}: ${tarabala.taraNameEn}, Moon in house ${chandrabala.houseFromMoon}`,
        plain: { ...day, tone: mine,
          effectHi: `आपके जन्म नक्षत्र से देखें तो आज का दिन आपके लिए ${mine === 'good' ? 'अच्छा' : mine === 'mixed' ? 'ठीक-ठाक' : 'सँभलकर चलने वाला'} है।`,
          effectEn: `From your birth star, today is ${mine === 'good' ? 'good' : mine === 'mixed' ? 'fair' : 'a day for care'} for you.` },
      };
    },
  },
  {
    id: 'prana', nameHi: 'प्राण विद्या', nameEn: 'Prana Vidya', basis: 'time', path: '/bhavishya/prana',
    read: (c) => {
      if (!c.panchang) return asked(['साँस और समय', 'breath and time'], c);
      const s = computeDailyRealTimeSync(c.nowMinutes ?? 720, c.panchang);
      return {
        technicalHi: `${s.activeSwaraHi}, ${s.timeFormatted}`, technicalEn: `${s.activeSwaraEn}, ${s.timeFormatted}`,
        plain: say('mixed', ['शिव स्वरोदय के अनुसार साँस हर घंटे बदलती है; सूर्योदय का स्वर तिथि से तय होता है।', 'यह उसी क्रम का अंदाज़ा है; असल में कौन-सी नाक से साँस चल रही है, खुद देख लें।', 'ज़रूरी काम से पहले दो मिनट धीमी साँस लें।'],
          ['Shiva Swarodaya says the breath changes every hour, starting at sunrise from a side set by the tithi.', 'This is that order, an estimate; check your own breath.', 'Breathe slowly for two minutes before key work.']),
      };
    },
  },
  {
    id: 'milan', nameHi: 'कुंडली मिलान', nameEn: 'Kundali Milan', basis: 'partner', path: '/kundali/compatibility',
    read: (c) => {
      const p = c.partner;
      if (!p)
        return {
          technicalHi: 'अभी कोई साथी नहीं चुना गया', technicalEn: 'No partner chosen yet',
          plain: say('mixed', ['मिलान के लिए दो कुंडलियाँ चाहिए।', 'साथी चुनते ही गुण और तालमेल यहाँ भी दिखेगा।', 'कुंडली पेज पर ‘साथी चुनें’ से साथी जोड़ें।'], ['A match needs two charts.', 'Choose a partner and the result appears here too.', 'Pick a partner on the kundali page.']),
        };
      const city = INDIAN_CITIES.find((x) => x.id === p.cityId) ?? c.kundali.city;
      const m = calculateAshtakootaMilan(
        { name: c.kundali.name, birthDateStr: c.kundali.birthDateStr, birthTimeStr: c.kundali.birthTimeStr, city: c.kundali.city },
        { name: p.name, birthDateStr: p.birthDateStr, birthTimeStr: p.birthTimeStr, city }
      );
      const tone = band(m.totalObtained, 24, 18);
      return {
        technicalHi: `${p.name || 'साथी'} के साथ ${m.totalObtained}/36 गुण`, technicalEn: `${m.totalObtained}/36 points with ${p.name || 'partner'}`,
        plain: say(tone, [`आप दोनों के 36 में से ${m.totalObtained} गुण मिलते हैं।`, tone === 'good' ? 'तालमेल के अच्छे संकेत हैं।' : tone === 'mixed' ? 'तालमेल ठीक है, कुछ बातों पर समझ बनानी होगी।' : 'कुछ बातों में सोच अलग हो सकती है।', 'गुण एक इशारा हैं; खुलकर बात करना सबसे ज़रूरी है।'],
          [`You two match on ${m.totalObtained} of 36 points.`, tone === 'good' ? 'Good signs of harmony.' : tone === 'mixed' ? 'Fair harmony; some points need understanding.' : 'You may think differently on some things.', 'Points are only a hint; open talk matters most.']),
      };
    },
  },
  { id: 'prashna', nameHi: 'प्रश्न कुंडली', nameEn: 'Prashna Kundali', basis: 'question', path: '/kundali/varshaphal', read: (c) => asked(['सवाल पूछने के समय', 'the moment you ask'], c) },
  { id: 'tarot', nameHi: 'टैरो', nameEn: 'Tarot', basis: 'question', path: '/bhavishya/tarot', read: (c) => asked(['आपके सवाल और निकले पत्तों', 'your question and drawn cards'], c) },
  { id: 'ramal', nameHi: 'रमल व राम शलाका', nameEn: 'Ramal and Ram Shalaka', basis: 'question', path: '/bhavishya/ramal-shalaka', read: (c) => asked(['आपके सवाल और पासों', 'your question and dice'], c) },
  { id: 'guhya', nameHi: 'गुह्य विद्या', nameEn: 'Guhya Vidya', basis: 'question', path: '/bhavishya/guhya', read: (c) => asked(['साधना और नियम', 'practice and discipline'], c) },
  {
    id: 'swapna', nameHi: 'स्वप्न शास्त्र', nameEn: 'Swapna Shastra', basis: 'question', path: '/mann/swapna',
    read: (c, r) => {
      const moon = c.kundali.planets.find((p) => p.key === 'moon')!;
      const s = strengthOf(r, 'moon');
      const twelfth = c.kundali.planets.filter((p) => p.house === 12).map((p) => p.nameHi);
      const tone = band(s, 62, 42);
      return {
        technicalHi: `चन्द्र भाव ${moon.house} (${moon.rashiNameHi}) में${WORDS ? '' : `, बल ${s}%`}; भाव 12 में ${twelfth.join(', ') || 'कोई ग्रह नहीं'}`,
        technicalEn: `Moon in house ${moon.house} (${moon.rashiNameHi})${WORDS ? '' : `, strength ${s}%`}; house 12: ${twelfth.join(', ') || 'empty'}`,
        plain: say(tone, [`सपनों का ग्रह चन्द्र माना जाता है, और आपका चन्द्र ${tone === 'good' ? 'मज़बूत' : tone === 'mixed' ? 'बीच का' : 'कमज़ोर'} है।`, tone === 'good' ? 'सपने साफ़ याद रह सकते हैं।' : 'सपनों में दिन की चिंता ज़्यादा दिख सकती है।', 'सपना लिखकर उसका मतलब पेज पर देखें; उससे डरें नहीं।'],
          [`The Moon rules dreams, and yours is ${tone === 'good' ? 'strong' : tone === 'mixed' ? 'medium' : 'weak'}.`, tone === 'good' ? 'You may remember dreams clearly.' : 'Daily worries may show up in dreams.', 'Note the dream and read its meaning; do not fear it.']),
      };
    },
  },
];

/** ‘सब मिलाकर नतीजा’ के लिए इस हिस्से के सारे शास्त्रों के सबूत। */
export function shastraEvidence(area: AreaSpec, c: ShastraContext, r: ShastraReports): VerdictEvidence[] {
  return SHASTRAS.flatMap((s) => s.evidence?.(area, c, r) ?? []);
}

/** सारे शास्त्र, एक ही कुंडली से, एक साथ। */
export function buildShastraReadings(c: ShastraContext): ShastraReading[] {
  const r = shastraReports(c.kundali, c.ashtakavargaReport, c.date);
  return SHASTRAS.map((s) => ({
    id: s.id, nameHi: s.nameHi, nameEn: s.nameEn, basis: s.basis, path: s.path,
    counted: Boolean(s.evidence) && (s.basis !== 'photo' || Boolean(c.bodyScans?.[s.id as 'palm' | 'thumb' | 'face'])),
    ...s.read(c, r),
  }));
}
