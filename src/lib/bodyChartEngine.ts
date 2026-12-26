import { isHidden } from '../data/unverifiedFeatures';
import { buildNormalizedPlanetMap } from './planetNormalizer';
/**
 * शरीर और कुंडली का मेल
 * ----------------------------------------------------------------------------
 * हथेली, अंगूठे और चेहरे की हर बात के लिए: कुंडली क्या बताती है, किस ग्रह की वजह से
 * (टेक्निकल), फ़ोटो में क्या दिखा, दोनों कितना मिलते हैं, और इसका आसान मतलब।
 * फ़ोटो न हो तो सिर्फ़ कुंडली का अनुमान मिलता है और मेल का प्रतिशत नहीं बनता।
 * सारी स्क्रीनें, ‘सब मिलाकर नतीजा’ और PDF यही इस्तेमाल करते हैं।
 */
import type { BodyScans } from './bodyScans';
import type { PlainReading, PlainTone } from './plainReading';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';
import { calculatePlanetaryAspects } from './vedicKundali';
import { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import {
  THUMB_PATTERNS,
  faceRulerFor,
  getRecommendedPalmSelection,
  getRecommendedSamudrika,
  getRecommendedThumbPattern,
  type PalmSelection,
  type SamudrikaSelection,
} from './bhavishyaVidyaEngine';

type Pair = readonly [string, string];
export type BodyGroupId = 'palm' | 'thumb' | 'face';
export type TraitMatch = 'yes' | 'partial' | 'no';

export interface BodyTrait {
  id: string;
  partHi: string;
  partEn: string;
  /** कुंडली के हिसाब से क्या होना चाहिए */
  expectedHi: string;
  expectedEn: string;
  /** किस ग्रह की किस स्थिति से */
  technicalHi: string;
  technicalEn: string;
  /** फ़ोटो में क्या दिखा; फ़ोटो न हो तो खाली */
  actualHi?: string;
  actualEn?: string;
  match?: TraitMatch;
}

export interface BodyGroup {
  id: BodyGroupId;
  titleHi: string;
  titleEn: string;
  scanned: boolean;
  /** 0..100; फ़ोटो न हो तो null */
  matchPct: number | null;
  traits: BodyTrait[];
  plain: PlainReading;
}

export interface BodySignal {
  id: string;
  partHi: string;
  partEn: string;
  level: 'none' | 'mild' | 'watch';
  technicalHi: string;
  technicalEn: string;
  plain: PlainReading;
}

export interface BodyChartReport {
  groups: BodyGroup[];
  matchPct: number | null;
  signals: BodySignal[];
  plain: PlainReading;
}

const NAME_EN: Record<PlanetKey, string> = {
  sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu',
};
const HARSH: PlanetKey[] = ['saturn', 'mars', 'rahu', 'ketu'];

const LIFE: Record<PalmSelection['lifeLine'], Pair> = {
  'deep-long': ['गहरी और लंबी', 'deep and long'], chained: ['ज़ंजीर जैसी', 'chained'], forked: ['आख़िर में दो शाखा वाली', 'forked at the end'],
};
const HEAD: Record<PalmSelection['headLine'], Pair> = {
  straight: ['सीधी', 'straight'], sloping: ['नीचे की ओर झुकी', 'sloping down'], 'short-sharp': ['छोटी और साफ़', 'short and sharp'],
};
const HEART: Record<PalmSelection['heartLine'], Pair> = {
  'curved-up': ['ऊपर मुड़ी हुई', 'curving up'], 'straight-deep': ['सीधी और गहरी', 'straight and deep'], branched: ['शाखाओं वाली', 'branched'],
};
const FATE: Record<PalmSelection['fateLine'], Pair> = {
  'clear-saturn': ['साफ़ और सीधी', 'clear and straight'], 'broken-shift': ['बीच में टूटी या जगह बदलती', 'broken or shifting'], subtle: ['हल्की', 'faint'],
};
const FOREHEAD: Record<SamudrikaSelection['foreheadLines'], Pair> = {
  '3-clear': ['तीन साफ़ रेखाओं वाला', 'with three clear lines'], '1-2-deep': ['एक-दो गहरी रेखाओं वाला', 'with one or two deep lines'], 'broad-smooth': ['चौड़ा और साफ़', 'broad and smooth'],
};
const SHAPE: Record<SamudrikaSelection['faceShape'], Pair> = {
  oval: ['अंडाकार', 'oval'], round: ['गोल', 'round'], square: ['चौकोर', 'square'], long: ['लंबा', 'long'],
};
const EYES: Record<SamudrikaSelection['eyes'], Pair> = {
  'large-bright': ['बड़ी और चमकदार', 'large and bright'], 'deep-calm': ['गहरी और शांत', 'deep-set and calm'], 'almond-sharp': ['बादाम जैसी, तेज़', 'almond-shaped and sharp'],
};
const NOSE: Record<SamudrikaSelection['nose'], Pair> = {
  'straight-high': ['सीधी और ऊँची', 'straight and high'], 'rounded-full': ['गोल और भरी', 'rounded and full'], 'sharp-refined': ['पतली और नुकीली', 'thin and pointed'],
};
const MOLE: Record<SamudrikaSelection['moleLocation'], Pair> = {
  'forehead-right': ['माथे के दाईं ओर', 'right side of the forehead'], 'eyebrow-center': ['भौंहों के बीच', 'between the eyebrows'], cheek: ['गाल पर', 'on the cheek'], palm: ['हथेली पर', 'on the palm'], chin: ['ठोड़ी पर', 'on the chin'], none: ['कोई खास निशान नहीं', 'no clear mark'],
};
/** आपस में मिलती-जुलती बनावट: पूरा नहीं, आधा मेल */
const NEAR: readonly (readonly [string, string])[] = [
  ['curved-up', 'branched'], ['broken-shift', 'subtle'], ['straight', 'short-sharp'], ['large-bright', 'almond-sharp'], ['oval', 'round'], ['oval', 'long'], ['straight-high', 'sharp-refined'],
];
const compare = (a: string, b: string): TraitMatch =>
  a === b ? 'yes' : NEAR.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? 'partial' : 'no';

const MOUNTS: { key: 'jupiter' | 'saturn' | 'sun' | 'mercury' | 'venus' | 'moon'; part: Pair }[] = [
  { key: 'jupiter', part: ['तर्जनी के नीचे का उभार (गुरु पर्वत)', 'Pad under the index finger (Jupiter mount)'] },
  { key: 'saturn', part: ['बीच की उँगली के नीचे का उभार (शनि पर्वत)', 'Pad under the middle finger (Saturn mount)'] },
  { key: 'sun', part: ['अनामिका के नीचे का उभार (सूर्य पर्वत)', 'Pad under the ring finger (Sun mount)'] },
  { key: 'mercury', part: ['छोटी उँगली के नीचे का उभार (बुध पर्वत)', 'Pad under the little finger (Mercury mount)'] },
  { key: 'venus', part: ['अंगूठे के नीचे का उभार (शुक्र पर्वत)', 'Pad under the thumb (Venus mount)'] },
  { key: 'moon', part: ['कलाई के पास बाहरी उभार (चन्द्र पर्वत)', 'Outer pad near the wrist (Moon mount)'] },
];
const RISE: Record<'high' | 'balanced' | 'flat', Pair> = {
  high: ['उभरा हुआ', 'raised'], balanced: ['सामान्य', 'normal'], flat: ['सपाट', 'flat'],
};
const RISE_ORDER = ['flat', 'balanced', 'high'] as const;

interface SignalSpec {
  id: string;
  part: Pair;
  planets: PlanetKey[];
  house: number;
  sign: Pair;
  habit: Pair;
}
/** परंपरा में किस ग्रह को शरीर के किस हिस्से से जोड़ा जाता है */
const SIGNALS: SignalSpec[] = [
  { id: 'eyes', part: ['आँखें', 'Eyes'], planets: ['sun', 'moon'], house: 2, sign: ['आँखों में थकान या नज़र कमज़ोर रहना', 'tired eyes or weaker sight'], habit: ['हर 20 मिनट में स्क्रीन से नज़र हटाएँ और साल में एक बार आँखें जँचवाएँ।', 'Look away from screens every 20 minutes and get a yearly eye test.'] },
  { id: 'teeth', part: ['दाँत', 'Teeth'], planets: ['mercury', 'saturn'], house: 2, sign: ['दाँत या मसूड़ों की तकलीफ़', 'tooth or gum trouble'], habit: ['रात में भी ब्रश करें और दाँतों की सालाना जाँच करवाएँ।', 'Brush at night too and have a yearly dental check.'] },
  { id: 'hair', part: ['बाल', 'Hair'], planets: ['sun', 'saturn'], house: 1, sign: ['बाल झड़ना या जल्दी पतले होना', 'hair fall or early thinning'], habit: ['खाने में दाल और हरी सब्ज़ी रखें; बाल अचानक झड़ें तो डॉक्टर को दिखाएँ।', 'Eat lentils and greens; see a doctor if hair falls suddenly.'] },
  { id: 'skin', part: ['त्वचा और चेहरे के दाग', 'Skin and marks'], planets: ['mercury', 'mars'], house: 1, sign: ['चेहरे पर दाग, मुँहासे या चोट का निशान', 'marks, pimples or a scar on the face'], habit: ['धूप से बचाव करें; दाग बढ़े या बदले तो डॉक्टर को दिखाएँ।', 'Protect skin from sun; see a doctor if a mark grows or changes.'] },
  { id: 'joints', part: ['जोड़ और हड्डियाँ', 'Joints and bones'], planets: ['saturn', 'sun'], house: 10, sign: ['जोड़ों में अकड़न या दर्द', 'stiff or aching joints'], habit: ['रोज़ हल्की कसरत करें; दर्द बना रहे तो डॉक्टर को दिखाएँ।', 'Exercise lightly every day; see a doctor if pain stays.'] },
  { id: 'sleep', part: ['नींद', 'Sleep'], planets: ['moon'], house: 12, sign: ['नींद कच्ची रहना या देर से आना', 'light or late sleep'], habit: ['सोने का एक समय रखें; हफ़्तों तक नींद न आए तो डॉक्टर से बात करें।', 'Keep one bedtime; talk to a doctor if poor sleep lasts weeks.'] },
];

export function buildBodyChart(kundali: KundaliData, scans: BodyScans = {}): BodyChartReport {
  const power = calculateKundaliGrahaPowerReport(kundali);
  const norm = buildNormalizedPlanetMap(kundali);
  const links = calculatePlanetaryAspects(kundali).aspects;
  const planet = (k: PlanetKey) => kundali.planets.find((p) => p.key === k) as KundaliPlanetPosition;
  const strength = (k: PlanetKey) => Math.round(power.planetProfiles.find((p) => p.planet.key === k)?.effectivePower ?? 50);
  const hits = (k: PlanetKey) => links.filter((l) => l.to.key === k && HARSH.includes(l.from.key));

  /** ‘मंगल भाव 4 (सिंह) में, वक्री, शत्रु राशि, बल 43%; शनि की दृष्टि’ */
  const describe = (k: PlanetKey): Pair => {
    const p = planet(k);
    const hi = [`${p.nameHi} भाव ${p.house} (${p.rashiNameHi}) में`];
    const en = [`${NAME_EN[k]} in house ${p.house} (${p.rashiNameHi})`];
    if (p.isRetrograde && k !== 'rahu' && k !== 'ketu') { hi.push('वक्री'); en.push('retrograde'); }
    if (p.isCombust) { hi.push('अस्त'); en.push('combust'); }
    if (p.dignity === 'exalted') { hi.push('उच्च'); en.push('exalted'); }
    if (p.dignity === 'debilitated') { hi.push('नीच'); en.push('debilitated'); }
    if (p.dignity === 'own') { hi.push('अपनी राशि में'); en.push('own sign'); }
    if (p.dignity === 'enemy') { hi.push('शत्रु राशि में'); en.push('enemy sign'); }
    if (!isHidden('graha-power')) { hi.push(`बल ${strength(k)}%`); en.push(`strength ${strength(k)}%`); }
    else if (k !== 'rahu' && k !== 'ketu') {
      const ok = norm[k].meetsShadbalaThreshold;
      hi.push(ok ? 'षड्बल पूरा' : 'षड्बल कम');
      en.push(ok ? 'full Shadbala' : 'low Shadbala');
    }
    const joint = hits(k).filter((l) => l.aspectHouseOffset === 1);
    const seen = hits(k).filter((l) => l.aspectHouseOffset !== 1);
    const uniq = (list: typeof seen) => [...new Set(list.map((l) => l.from.key))];
    if (joint.length) { hi.push(`साथ में ${uniq(joint).map((x) => planet(x).nameHi).join(', ')}`); en.push(`with ${uniq(joint).map((x) => NAME_EN[x]).join(', ')}`); }
    if (seen.length) { hi.push(`${uniq(seen).map((x) => planet(x).nameHi).join(', ')} की दृष्टि`); en.push(`aspected by ${uniq(seen).map((x) => NAME_EN[x]).join(', ')}`); }
    return [hi.join(', '), en.join(', ')];
  };

  const trait = (id: string, part: Pair, why: Pair, expected: Pair, actual?: Pair, match?: TraitMatch): BodyTrait => ({
    id, partHi: part[0], partEn: part[1], technicalHi: why[0], technicalEn: why[1], expectedHi: expected[0], expectedEn: expected[1],
    ...(actual && match ? { actualHi: actual[0], actualEn: actual[1], match } : {}),
  });

  // ---- हथेली
  const wantPalm = getRecommendedPalmSelection(kundali);
  const palm = scans.palm;
  const seenPalm = palm?.lineMappings;
  const sunLine = palm?.majorLines.find((l) => l.key === 'sun');
  const sunStrong = strength('sun') >= 60;
  const palmTraits: BodyTrait[] = [
    trait('heart', ['हृदय रेखा', 'Heart line'], describe('jupiter'), HEART[wantPalm.heartLine], seenPalm && HEART[seenPalm.heartLine], seenPalm && compare(wantPalm.heartLine, seenPalm.heartLine)),
    trait('head', ['मस्तिष्क रेखा', 'Head line'], describe('mercury'), HEAD[wantPalm.headLine], seenPalm && HEAD[seenPalm.headLine], seenPalm && compare(wantPalm.headLine, seenPalm.headLine)),
    trait('life', ['जीवन रेखा', 'Life line'], describe('rahu'), LIFE[wantPalm.lifeLine], seenPalm && LIFE[seenPalm.lifeLine], seenPalm && compare(wantPalm.lifeLine, seenPalm.lifeLine)),
    trait('fate', ['भाग्य रेखा', 'Fate line'], describe('saturn'), FATE[wantPalm.fateLine], seenPalm && FATE[seenPalm.fateLine], seenPalm && compare(wantPalm.fateLine, seenPalm.fateLine)),
    trait('sun', ['सूर्य रेखा', 'Sun line'], describe('sun'), sunStrong ? ['साफ़ दिखने वाली', 'clearly visible'] : ['हल्की', 'faint'],
      sunLine && (sunLine.strength >= 65 ? ['साफ़ दिखने वाली', 'clearly visible'] : ['हल्की', 'faint']),
      sunLine && ((sunLine.strength >= 65) === sunStrong ? 'yes' : Math.abs(sunLine.strength - 65) <= 8 ? 'partial' : 'no')),
    ...MOUNTS.map((m) => {
      const s = strength(m.key);
      const want = s >= 65 ? 'high' : s >= 45 ? 'balanced' : 'flat';
      const got = palm?.mounts?.find((x) => x.key === m.key)?.prominence;
      const gap = got ? Math.abs(RISE_ORDER.indexOf(got) - RISE_ORDER.indexOf(want)) : 0;
      return trait(`mount-${m.key}`, m.part, describe(m.key), RISE[want], got && RISE[got], got && (gap === 0 ? 'yes' : gap === 1 ? 'partial' : 'no'));
    }),
  ];

  // ---- अंगूठा
  const wantThumb = getRecommendedThumbPattern(kundali);
  const thumb = scans.thumb;
  const lagnaRuler = faceRulerFor(kundali, 1, true);
  const element = (['अग्नि', 'पृथ्वी', 'वायु', 'जल'] as const)[kundali.lagnaRashiIndex % 4];
  const elementEn = (['fire', 'earth', 'air', 'water'] as const)[kundali.lagnaRashiIndex % 4];
  const short = (s: string) => s.split(' (')[0];
  const will = Math.round((strength('mars') + strength('sun')) / 2);
  const logic = Math.round((strength('mercury') + strength('jupiter')) / 2);
  const lean = (gap: number): 'will' | 'logic' | 'even' => (gap > 5 ? 'will' : gap < -5 ? 'logic' : 'even');
  const LEAN: Record<'will' | 'logic' | 'even', Pair> = {
    will: ['ऊपर का हिस्सा बड़ा (इच्छाशक्ति)', 'top part longer (willpower)'], logic: ['नीचे का हिस्सा बड़ा (सोच-विचार)', 'lower part longer (reasoning)'], even: ['दोनों हिस्से बराबर', 'both parts even'],
  };
  const wantLean = lean(will - logic);
  const gotLean = thumb && lean(thumb.willpowerPct - thumb.logicPct);
  const YAVA: Record<'clear' | 'partial' | 'none', Pair> = { clear: ['साफ़', 'clear'], partial: ['अधूरा', 'partial'], none: ['नहीं', 'absent'] };
  const wantYava = strength('venus') >= 60 ? 'clear' : strength('venus') >= 42 ? 'partial' : 'none';
  const yOrder = ['none', 'partial', 'clear'];
  const thumbTraits: BodyTrait[] = [
    trait('print', ['अंगूठे की छाप', 'Thumb print'],
      [`लग्न ${kundali.lagnaRashiNameHi} (${element} तत्व); ${describe(lagnaRuler)[0]}`, `Lagna ${kundali.lagnaRashiNameHi} (${elementEn}); ${describe(lagnaRuler)[1]}`],
      [short(THUMB_PATTERNS[wantThumb].nameHi), short(THUMB_PATTERNS[wantThumb].nameEn)],
      thumb && [short(THUMB_PATTERNS[thumb.primaryPattern].nameHi), short(THUMB_PATTERNS[thumb.primaryPattern].nameEn)],
      thumb && (thumb.primaryPattern === wantThumb ? 'yes' : thumb.secondaryPattern === wantThumb ? 'partial' : 'no')),
    trait('parts', ['अंगूठे के दो हिस्से', 'Two parts of the thumb'],
      isHidden('graha-power')
        ? [`मंगल-सूर्य और बुध-गुरु के बल की तुलना`, 'Mars and Sun compared with Mercury and Jupiter']
        : [`मंगल-सूर्य का बल ${will}%, बुध-गुरु का बल ${logic}%`, `Mars and Sun ${will}%, Mercury and Jupiter ${logic}%`],
      LEAN[wantLean], gotLean && LEAN[gotLean], gotLean && (gotLean === wantLean ? 'yes' : gotLean === 'even' || wantLean === 'even' ? 'partial' : 'no')),
    trait('yava', ['जोड़ पर जौ का निशान (यव)', 'Barley mark at the joint (Yava)'], describe('venus'), YAVA[wantYava],
      thumb && YAVA[thumb.yavaStatus], thumb && (['yes', 'partial', 'no'] as const)[Math.abs(yOrder.indexOf(thumb.yavaStatus) - yOrder.indexOf(wantYava))]),
  ];

  // ---- चेहरा
  const wantFace = getRecommendedSamudrika(kundali);
  const face = scans.face?.facial.faceDetected ? scans.face.recommendedSelection : undefined;
  const faceWhy = describe(faceRulerFor(kundali, 1));
  const eyeWhy = describe(faceRulerFor(kundali, 2));
  const ruler = faceRulerFor(kundali, 1);
  /** पूरी स्थिति माथे पर एक बार; बाकी बातों में सिर्फ़ ग्रह का असर, ताकि वही लाइन न दोहरे */
  const by = (part: Pair, look: Pair): Pair => [`${planet(ruler).nameHi} के असर में ${part[0]} ${look[0]} माना जाता है`.replace(/नाक (.*) माना जाता/, 'नाक $1 मानी जाती'), `Under ${NAME_EN[ruler]}, tradition expects ${part[1]} ${look[1]}`];
  const first: Pair = [`चेहरे का मुख्य ग्रह: ${faceWhy[0]}`, `Main planet for the face: ${faceWhy[1]}`];
  const faceTraits: BodyTrait[] = [
    trait('forehead', ['माथा', 'Forehead'], first, FOREHEAD[wantFace.foreheadLines], face && FOREHEAD[face.foreheadLines], face && compare(wantFace.foreheadLines, face.foreheadLines)),
    trait('shape', ['चेहरे की बनावट', 'Face shape'], by(['चेहरा', 'a face that is'], SHAPE[wantFace.faceShape]), SHAPE[wantFace.faceShape], face && SHAPE[face.faceShape], face && compare(wantFace.faceShape, face.faceShape)),
    trait('eyes', ['आँखें', 'Eyes'], [`दूसरे भाव का मुख्य ग्रह: ${eyeWhy[0]}`, `Main planet of house 2: ${eyeWhy[1]}`], EYES[wantFace.eyes], face && EYES[face.eyes], face && compare(wantFace.eyes, face.eyes)),
    trait('nose', ['नाक', 'Nose'], by(['नाक', 'a nose that is'], NOSE[wantFace.nose]), NOSE[wantFace.nose], face && NOSE[face.nose], face && compare(wantFace.nose, face.nose)),
    trait('mole', ['तिल या निशान', 'Mole or mark'], by(['निशान', 'a mark'], MOLE[wantFace.moleLocation]), MOLE[wantFace.moleLocation],
      face && face.moleLocation !== 'none' ? MOLE[face.moleLocation] : undefined,
      face && face.moleLocation !== 'none' ? compare(wantFace.moleLocation, face.moleLocation) : undefined),
  ];

  const group = (id: BodyGroupId, title: Pair, scanned: boolean, traits: BodyTrait[]): BodyGroup => {
    const rated = traits.filter((t) => t.match);
    const matchPct = rated.length
      ? Math.round((rated.reduce((a, t) => a + (t.match === 'yes' ? 1 : t.match === 'partial' ? 0.5 : 0), 0) / rated.length) * 100)
      : null;
    const hit = rated.find((t) => t.match === 'yes');
    const miss = rated.find((t) => t.match === 'no');
    const a = traits[0];
    const b = traits[id === 'face' ? 2 : 1];
    const plain: PlainReading =
      matchPct === null
        ? {
            tone: 'mixed',
            meaningHi: `कुंडली के हिसाब से ${a.partHi} ${a.expectedHi}, ${b.partHi} ${b.expectedHi}।`,
            meaningEn: `By your chart: ${a.partEn.toLowerCase()} ${a.expectedEn}, ${b.partEn.toLowerCase()} ${b.expectedEn}.`,
            effectHi: 'असली बनावट अलग हो सकती है; उसमें कुछ ग़लत नहीं।',
            effectEn: 'The real shape may differ, and that is fine.',
            actionHi: 'साफ़ रोशनी में फ़ोटो लें, तब असली मेल का प्रतिशत दिखेगा।',
            actionEn: 'Take a photo in good light to see the real match.',
          }
        : {
            tone: matchPct >= 65 ? 'good' : 'mixed',
            meaningHi: `${title[0]} आपकी कुंडली से ${matchPct}% मेल खाता है।`,
            meaningEn: `Your ${title[1].toLowerCase()} matches your chart ${matchPct}%.`,
            effectHi: [hit && `‘${hit.partHi}’ वैसा ही है जैसा कुंडली बताती है`, miss && `‘${miss.partHi}’ अलग है: कुंडली से ${miss.expectedHi}, फ़ोटो में ${miss.actualHi}`].filter(Boolean).join('। ') + (hit || miss ? '।' : 'ज़्यादातर बातें मिलती-जुलती हैं।'),
            effectEn: [hit && `${hit.partEn} is as the chart says`, miss && `${miss.partEn} differs: chart says ${miss.expectedEn}, photo shows ${miss.actualEn}`].filter(Boolean).join('. ') + (hit || miss ? '.' : 'Most points are close.'),
            actionHi: matchPct >= 65 ? 'दोनों एक ही बात कहते हैं, इसलिए इन इशारों पर ज़्यादा ध्यान दें।' : 'जहाँ मेल न हो, वहाँ दूसरी साफ़ फ़ोटो से भी जाँच लें।',
            actionEn: matchPct >= 65 ? 'Both agree, so give these hints more attention.' : 'Where they differ, check again with another clear photo.',
          };
    return { id, titleHi: title[0], titleEn: title[1], scanned, matchPct, traits, plain };
  };

  const groups = [
    group('palm', ['आपका हाथ', 'Palm'], Boolean(palm), palmTraits),
    group('thumb', ['आपका अंगूठा', 'Thumb'], Boolean(thumb), thumbTraits),
    group('face', ['आपका चेहरा', 'Face'], Boolean(face), faceTraits),
  ];

  // ---- शरीर के संकेत: सिर्फ़ परंपरा का इशारा, बीमारी की पहचान नहीं
  const signals = SIGNALS.map((s): BodySignal => {
    const stress = (k: PlanetKey) => {
      const p = planet(k);
      const base = strength(k) < 42 ? 2 : strength(k) < 58 ? 1 : 0;
      return base + (p.dignity === 'debilitated' ? 1 : 0) + (p.isCombust ? 1 : 0) + Math.min(2, new Set(hits(k).map((l) => l.from.key)).size);
    };
    const worst = [...s.planets].sort((a, b) => stress(b) - stress(a))[0];
    const guests = kundali.planets.filter((p) => p.house === s.house && HARSH.includes(p.key) && p.key !== worst);
    const score = stress(worst) + (guests.length ? 1 : 0);
    const level: BodySignal['level'] = score >= 5 ? 'watch' : score >= 3 ? 'mild' : 'none';
    const why = describe(worst);
    const tone: PlainTone = level === 'none' ? 'good' : level === 'mild' ? 'mixed' : 'care';
    return {
      id: s.id, partHi: s.part[0], partEn: s.part[1], level,
      technicalHi: why[0] + (guests.length ? `; भाव ${s.house} में ${guests.map((g) => g.nameHi).join(', ')}` : ''),
      technicalEn: why[1] + (guests.length ? `; ${guests.map((g) => NAME_EN[g.key]).join(', ')} in house ${s.house}` : ''),
      plain: {
        tone,
        meaningHi: level === 'none' ? `‘${s.part[0]}’ को लेकर कुंडली में कोई खास इशारा नहीं है।` : `परंपरा इसे ‘${s.sign[0]}’ का इशारा मानती है; ऐसा हो सकता है।`,
        meaningEn: level === 'none' ? `The chart gives no special hint about ${s.part[1].toLowerCase()}.` : `By tradition there may be ${s.sign[1]}.`,
        effectHi: level === 'none' ? 'आम देखभाल काफ़ी है।' : `यह ${level === 'mild' ? 'हल्का' : 'थोड़ा साफ़'} इशारा है, बीमारी की पहचान नहीं।`,
        effectEn: level === 'none' ? 'Ordinary care is enough.' : `This is a ${level === 'mild' ? 'light' : 'clearer'} hint, not a diagnosis.`,
        actionHi: s.habit[0],
        actionEn: s.habit[1],
      },
    };
  });

  const rated = groups.filter((g) => g.matchPct !== null);
  const matchPct = rated.length ? Math.round(rated.reduce((a, g) => a + (g.matchPct ?? 0), 0) / rated.length) : null;
  const top = [...signals].sort((a, b) => ['watch', 'mild', 'none'].indexOf(a.level) - ['watch', 'mild', 'none'].indexOf(b.level))[0];
  return {
    groups, matchPct, signals,
    plain: {
      tone: matchPct !== null && matchPct >= 65 ? 'good' : 'mixed',
      meaningHi: matchPct === null
        ? `कुंडली के हिसाब से आपका माथा ${FOREHEAD[wantFace.foreheadLines][0]} और चेहरा ${SHAPE[wantFace.faceShape][0]} होना चाहिए।`
        : `आपका शरीर कुंडली से ${matchPct}% मेल खाता है (${rated.map((g) => `${g.titleHi.replace('आपका ', '')} ${g.matchPct}%`).join(', ')})।`,
      meaningEn: matchPct === null
        ? `By your chart, your forehead should be ${FOREHEAD[wantFace.foreheadLines][1]} and your face ${SHAPE[wantFace.faceShape][1]}.`
        : `Your body matches your chart ${matchPct}% (${rated.map((g) => `${g.titleEn.toLowerCase()} ${g.matchPct}%`).join(', ')}).`,
      effectHi: top.level === 'none' ? 'शरीर को लेकर कोई खास इशारा नहीं है।' : `सबसे ज़्यादा इशारा ‘${top.partHi}’ को लेकर है; यह बीमारी की पहचान नहीं।`,
      effectEn: top.level === 'none' ? 'No special hint about the body.' : `The main hint is about ${top.partEn.toLowerCase()}; it is not a diagnosis.`,
      actionHi: top.level === 'none' ? 'आम देखभाल और साल में एक बार जाँच काफ़ी है।' : top.plain.actionHi,
      actionEn: top.level === 'none' ? 'Ordinary care and a yearly check-up are enough.' : top.plain.actionEn,
    },
  };
}
