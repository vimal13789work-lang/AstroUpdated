/**
 * प्रश्न का जवाब: नीलकण्ठ का प्रश्नतन्त्र, भावप्रश्नाध्याय (ताजिकनीलकण्ठी, डॉ. रामचन्द्र पाठक का संस्करण)।
 *
 * मुख्य नियम (3-4, 10-13): लग्नेश और कार्येश एक-दूसरे को देखें, या लग्नेश काम के भाव को और कार्येश लग्न को देखे, तो काम बनता है;
 * चन्द्र भी दोनों को देखे तो पूरी सिद्धि। कार्येश न लग्न को देखे न लग्नेश को, तो काम की हानि।
 * दृष्टि ताजिक की है: 2, 6, 8, 12 में दृष्टि नहीं (दृष्टिफल 13)।
 *
 * ऐप ने जो जोड़ा: एक साथ कई नियम मिलें तो शुभ नियम एक सीढ़ी ऊपर और विरोधी नियम एक सीढ़ी नीचे ले जाता है।
 * श्लोक 5-8 (चौथाई, आधा, तीन चौथाई सिद्धि) नहीं लगाए: मूल, संस्कृत टीका और हिंदी टीका तीनों अलग माप देते हैं।
 */
import { RASHI_LORD_KEY } from './jyotishCore';
import { panchaVargiya, placeFrom, strengthOf, tajikaChart, workYoga, pairYoga, type Seven, type TajikaChart } from './tajika';
import type { KundaliData } from './vedicKundali';

export type PrashnaLevel = 'strong-yes' | 'yes-effort' | 'delayed' | 'wait';
export type PrashnaTopicKey = 'career' | 'marriage' | 'wealth' | 'travel' | 'health' | 'general';
type Line = readonly [string, string];

export interface PrashnaRuling {
  level: PrashnaLevel;
  /** मुख्य नियम, श्लोक सहित */
  main: Line;
  /** बाकी मिले हुए नियम */
  lines: Line[];
  /** श्लोक 10-11: सिर्फ़ जल्दी या देर; दिनों की गिनती ग्रंथ में नहीं */
  speed: Line | null;
}

const LEVELS: PrashnaLevel[] = ['wait', 'delayed', 'yes-effort', 'strong-yes'];
const CRUEL: readonly Seven[] = ['sun', 'mars', 'saturn'];
const KENDRA = [1, 4, 7, 10];
const V = (n: string): Line => [`(प्रश्नतन्त्र ${n})`, `(Prashna Tantra ${n})`];
const line = (hi: string, en: string, verse: string): Line => [`${hi} ${V(verse)[0]}`, `${en} ${V(verse)[1]}`];
const joins = (y: string) => y === 'purna' || y === 'itthashala';

export function prashnaRuling(k: KundaliData, topic: PrashnaTopicKey, targetHouse: number): PrashnaRuling {
  const c: TajikaChart = { ...tajikaChart(k), lagna: k.lagnaRashiIndex * 30 + 15 };
  const lordOfHouse = (h: number) => RASHI_LORD_KEY[(k.lagnaRashiIndex + h - 1) % 12] as Seven;
  const house = (p: Seven) => placeFrom(c.lagna, c.lon[p]);
  const sees = (p: Seven, h: number) => ![2, 6, 8, 12].includes(placeFrom(c.lon[p], c.lagna + (h - 1) * 30));
  const meet = (a: Seven, b: Seven) => ![2, 6, 8, 12].includes(placeFrom(c.lon[a], c.lon[b]));
  const combust = (p: Seven) => Boolean(k.planets.find((x) => x.key === p)?.isCombust);
  const name = (p: Seven): Line => {
    const x = k.planets.find((y) => y.key === p)!;
    return [x.nameHi, p[0].toUpperCase() + p.slice(1)];
  };

  const L = lordOfHouse(1);
  if (topic === 'health') return healthRuling();

  const K = lordOfHouse(targetHouse);
  const same = L === K;
  const lines: Line[] = [];
  let step: number;
  let main: Line;
  let linked: boolean;

  if (same) {
    const a = sees(L, 1);
    const b = sees(L, targetHouse);
    linked = a && b;
    step = linked ? 2 : a || b ? 1 : 0;
    main = linked
      ? line(`आपका और इस काम का स्वामी एक ही ग्रह ${name(L)[0]} है, और वह लग्न और काम के भाव दोनों को देखता है।`, `You and this matter share one lord, ${name(L)[1]}, and it sees both the Lagna and the house of the matter.`, '2.3')
      : step
        ? line(`आपका और इस काम का स्वामी एक ही ग्रह ${name(L)[0]} है, पर वह ${a ? 'लग्न' : 'काम के भाव'} को ही देखता है।`, `You and this matter share one lord, ${name(L)[1]}, but it sees only the ${a ? 'Lagna' : 'house of the matter'}.`, '2.3')
        : line(`आपका और इस काम का स्वामी ${name(L)[0]} न लग्न को देखता है, न काम के भाव को।`, `${name(L)[1]}, lord of both you and the matter, sees neither the Lagna nor the house of the matter.`, '2.13');
  } else {
    const mutual = meet(L, K);
    const cross = sees(L, targetHouse) && sees(K, 1);
    linked = mutual || cross;
    if (linked) {
      step = 2;
      main = mutual
        ? line(`लग्नेश ${name(L)[0]} और काम का स्वामी ${name(K)[0]} एक-दूसरे को देखते हैं।`, `The Lagna lord ${name(L)[1]} and the lord of the matter ${name(K)[1]} see each other.`, '2.4')
        : line(`लग्नेश ${name(L)[0]} काम के भाव को देखता है और काम का स्वामी ${name(K)[0]} लग्न को।`, `The Lagna lord ${name(L)[1]} sees the house of the matter, and its lord ${name(K)[1]} sees the Lagna.`, '2.3');
    } else if (sees(K, 1)) {
      step = 1;
      main = line(`काम का स्वामी ${name(K)[0]} लग्न को देखता है, पर लग्नेश ${name(L)[0]} से अभी नहीं मिलता।`, `The lord of the matter ${name(K)[1]} sees the Lagna but does not yet meet the Lagna lord ${name(L)[1]}.`, '2.12');
    } else {
      step = 0;
      main = line(`काम का स्वामी ${name(K)[0]} न लग्न को देखता है, न लग्नेश ${name(L)[0]} को।`, `The lord of the matter ${name(K)[1]} sees neither the Lagna nor its lord ${name(L)[1]}.`, '2.13');
    }
  }

  const moonSees = (p: Seven) => p === 'moon' || meet('moon', p);
  if (linked && moonSees(L) && moonSees(K)) {
    step = 3;
    lines.push(line('चन्द्र भी दोनों को देखता है, इसलिए योग पूरा है।', 'The Moon sees both too, so the combination is complete.', '2.4'));
  }

  // शुभ नियम: एक सीढ़ी ऊपर
  let up = false;
  const work = same ? null : workYoga(c, L, K);
  if (work && joins(work.id)) {
    up = true;
    lines.push(line(`${name(L)[0]} और ${name(K)[0]} में इत्थशाल है।`, `${name(L)[1]} and ${name(K)[1]} form an Itthashala.`, topicVerse(topic)));
  } else if (K !== 'moon' && L !== 'moon' && ['wealth', 'marriage', 'career'].includes(topic) && joins(pairYoga(c, 'moon', K))) {
    up = true;
    lines.push(line(`चन्द्र का काम के स्वामी ${name(K)[0]} से इत्थशाल है।`, `The Moon forms an Itthashala with the lord of the matter, ${name(K)[1]}.`, topicVerse(topic)));
  }
  if (topic === 'marriage' && (house(L) === 7 || house('moon') === 7)) {
    up = true;
    lines.push(line(`${house(L) === 7 ? `लग्नेश ${name(L)[0]}` : 'चन्द्र'} सातवें भाव में है: बात चलाने से बनेगी।`, `${house(L) === 7 ? `The Lagna lord ${name(L)[1]}` : 'The Moon'} is in the 7th house: it succeeds when asked for.`, '2.77'));
  }
  if (topic === 'travel' && KENDRA.includes(house(K))) {
    up = true;
    lines.push(line(`नवें भाव का स्वामी ${name(K)[0]} केंद्र में है।`, `The lord of the 9th, ${name(K)[1]}, is in a kendra.`, '2.96'));
  }

  // विरोधी नियम: एक सीढ़ी नीचे
  let down = false;
  const warn = (hi: string, en: string, verse: string) => {
    down = true;
    lines.push(line(hi, en, verse));
  };
  const mate = CRUEL.find((m) => m !== K && placeFrom(c.lon[m], c.lon[K]) === 1);
  if (combust(K)) warn(`काम का स्वामी ${name(K)[0]} अस्त है।`, `The lord of the matter ${name(K)[1]} is combust.`, '2.9');
  else if (mate) warn(`काम का स्वामी ${name(K)[0]} पाप ग्रह ${name(mate)[0]} के साथ है।`, `The lord of the matter ${name(K)[1]} sits with the malefic ${name(mate)[1]}.`, '2.9');
  const host = RASHI_LORD_KEY[Math.floor(c.lon[L] / 30) % 12] as Seven;
  if (host !== L && [6, 8, 12].includes(house(host))) warn(`लग्नेश जिस राशि में है उसका स्वामी ${name(host)[0]} भाव ${house(host)} में है।`, `The lord of the sign holding the Lagna lord, ${name(host)[1]}, is in house ${house(host)}.`, '2.114');
  if (work?.id === 'manau') warn(`${name(L)[0]} और ${name(K)[0]} के मेल को ${name(work.via!)[0]} बीच में काटता है (मणऊ)।`, `${name(work.via!)[1]} cuts the link between ${name(L)[1]} and ${name(K)[1]} (Manau).`, topicVerse(topic));
  const cruelIn = (hs: number[]) => CRUEL.filter((m) => hs.includes(house(m)));
  if (topic === 'wealth' && cruelIn([2]).length) warn(`धन भाव में ${cruelIn([2]).map((m) => name(m)[0]).join(', ')}: लाभ दूर है।`, `${cruelIn([2]).map((m) => name(m)[1]).join(', ')} in the house of money: the gain is far off.`, '2.20');
  if (topic === 'travel' && cruelIn(KENDRA).length) warn(`केंद्र में पाप ग्रह: ${cruelIn(KENDRA).map((m) => name(m)[0]).join(', ')}।`, `Malefics in a kendra: ${cruelIn(KENDRA).map((m) => name(m)[1]).join(', ')}.`, '2.98');

  // श्लोक 13 "कार्यस्य हानिः" कहता है, इसलिए वहाँ कोई दूसरा नियम ऊपर नहीं उठाता
  step = step === 0 ? 0 : Math.max(0, Math.min(3, step + (up ? 1 : 0) - (down ? 1 : 0)));
  const speed: Line | null = !linked || step < 2 ? null
    : house(K) === 1 && (same || meet(L, K))
      ? line('काम का स्वामी लग्न में है: जल्दी।', 'The lord of the matter is in the Lagna: soon.', '2.11')
      : line('होगा, पर तुरंत नहीं।', 'It will happen, but not at once.', '2.11');
  return { level: LEVELS[step], main, lines, speed };

  function healthRuling(): PrashnaRuling {
    const S = lordOfHouse(6);
    const kind = k.lagnaRashiIndex % 3;
    const course = kind === 0
      ? line('चर लग्न: तबीयत कभी ठीक, कभी खराब।', 'Movable Lagna: health goes up and down.', '2.65')
      : kind === 2
        ? line('द्विस्वभाव लग्न: एक तकलीफ़ के बाद दूसरी आ सकती है।', 'Dual Lagna: one trouble may follow another.', '2.65')
        : line('स्थिर लग्न: जो तकलीफ़ है वही बनी रहती है।', 'Fixed Lagna: the same trouble continues.', '2.65');
    const link = ([L, 'moon'] as Seven[]).find((p) => p !== S && joins(pairYoga(c, p, S)));
    const burnt = ([L, 'moon'] as Seven[]).find((p) => combust(p));
    if (link) return { level: 'wait', main: line(`${name(link)[0]} का छठे भाव के स्वामी ${name(S)[0]} से इत्थशाल है: यह बीमारी का योग है।`, `${name(link)[1]} forms an Itthashala with ${name(S)[1]}, lord of the 6th: the sign of illness.`, '2.68'), lines: [course], speed: null };
    if (burnt) return { level: 'wait', main: line(`${name(burnt)[0]} अस्त है: यह बीमारी का योग है।`, `${name(burnt)[1]} is combust: the sign of illness.`, '2.68'), lines: [course], speed: null };
    const kind2 = (['jupiter', 'venus', 'mercury'] as Seven[]).filter((b) => b !== L);
    if (house(L) === 1 && kind2.some((b) => meet(b, L)))
      return { level: 'strong-yes', main: line(`लग्नेश ${name(L)[0]} लग्न में है और शुभ ग्रह उसे देखते हैं: शरीर की तकलीफ़ और घबराहट मिटती है।`, `The Lagna lord ${name(L)[1]} is in the Lagna, seen by benefics: bodily trouble and worry end.`, '2.17'), lines: [], speed: null };
    const best = Math.max(panchaVargiya(c, L).total, panchaVargiya(c, 'moon').total);
    const power = strengthOf(best);
    return {
      level: power === 'strong' ? 'yes-effort' : power === 'middle' ? 'delayed' : 'wait',
      main: line(
        `लग्नेश ${name(L)[0]} और चन्द्र में जो ज़्यादा बली है, उसका बल ${power === 'strong' ? 'अच्छा' : power === 'middle' ? 'मध्यम' : 'कम'} है। बीमारी का योग नहीं बनता।`,
        `The stronger of the Lagna lord ${name(L)[1]} and the Moon has ${power === 'strong' ? 'good' : power === 'middle' ? 'medium' : 'little'} strength. The sign of illness is absent.`,
        '2.14-15'
      ),
      lines: [], speed: null,
    };
  }
}

function topicVerse(t: PrashnaTopicKey): string {
  return ({ wealth: '2.19', marriage: '2.76', travel: '2.96', career: '2.109', general: '2.123', health: '2.68' } as const)[t];
}
