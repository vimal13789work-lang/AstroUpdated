/**
 * ताजिक नियम (ताजिकनीलकण्ठी, संज्ञातन्त्र)। अध्याय और श्लोक डॉ. रामचन्द्र पाठक के संस्करण से।
 * यहाँ सिर्फ़ गणित है; फल के वाक्य src/data/rules/varshaphal.json में हैं।
 * जहाँ उस पुस्तक की हिंदी टीका या छपी तालिका मूल श्लोक से नहीं मिलती, वहाँ श्लोक माना गया है।
 */
import { RASHI_LORD_KEY, angularDistance, mod360 } from './jyotishCore';
import type { KundaliData } from './vedicKundali';

export type Seven = 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';
export const SEVEN: readonly Seven[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

export interface TajikaChart {
  lagna: number;
  lon: Record<Seven, number>;
  /** रोज़ की गति, अंश में */
  speed: Record<Seven, number>;
}

const MEAN_SPEED: Record<Seven, number> = { moon: 13.18, mercury: 1.38, venus: 1.2, sun: 0.986, mars: 0.524, jupiter: 0.083, saturn: 0.034 };

export function tajikaChart(k: KundaliData): TajikaChart {
  const lon = {} as Record<Seven, number>;
  const speed = {} as Record<Seven, number>;
  for (const key of SEVEN) {
    const p = k.planets.find((x) => x.key === key)!;
    lon[key] = p.siderealLon;
    speed[key] = Math.abs(p.dailyMotionDeg ?? MEAN_SPEED[key]);
  }
  return { lagna: k.lagnaLon, lon, speed };
}

const sign = (lon: number) => Math.floor(mod360(lon) / 30) % 12;
const lordOf = (s: number) => RASHI_LORD_KEY[((s % 12) + 12) % 12] as Seven;
/** a से गिनकर b किस स्थान में (1-12) */
export const placeFrom = (a: number, b: number) => ((sign(b) - sign(a) + 12) % 12) + 1;

/** सूर्य क्षितिज से ऊपर हो तो दिन: असली उदय-अस्त से, घड़ी के 6 बजे से नहीं */
export const isDayEntry = (c: TajikaChart): boolean => mod360(c.lagna - c.lon.sun) < 180;

/** दीप्तांश (दृष्टिफल 13) */
export const DEEPTAMSHA: Record<Seven, number> = { sun: 15, moon: 12, mars: 8, mercury: 7, jupiter: 9, venus: 7, saturn: 9 };

/* ------------------------------------------------------------ पंचवर्गी बल */

/** हद्दा (ग्रहाध्याय 33-38): हर राशि के पाँच टुकड़े। सिंह की छपी तालिका में 9 है; श्लोक ("भूत") में 5, और जोड़ 30 उसी से बनता है */
const H = (s: string): [Seven, number][] =>
  s.split(' ').map((x) => [({ s: 'saturn', j: 'jupiter', m: 'mars', v: 'venus', b: 'mercury' } as const)[x[0] as 's'], Number(x.slice(1))]);
export const HADDA: [Seven, number][][] = [
  H('j6 v6 b8 m5 s5'), H('v8 b6 j8 s5 m3'), H('b6 v6 j5 m7 s6'), H('m7 v6 b6 j7 s4'),
  H('j6 v5 s7 b6 m6'), H('b7 v10 j4 m7 s2'), H('s6 b8 j7 v7 m2'), H('m7 v4 b8 j5 s6'),
  H('j12 v5 b4 m5 s4'), H('b7 j7 v8 s4 m4'), H('v7 b6 j7 m5 s5'), H('v12 j4 b3 m9 s2'),
];
export function haddaLord(lon: number): Seven {
  let d = mod360(lon) % 30;
  for (const [p, n] of HADDA[sign(lon)]) {
    if (d < n) return p;
    d -= n;
  }
  return HADDA[sign(lon)][4][0];
}

/** ताजिक द्रेष्काण (30): वार-क्रम में, पहला मंगल से, दूसरा सूर्य से, तीसरा शुक्र से */
const WEEK: Seven[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
export const tajikaDrekkanaLord = (lon: number): Seven => WEEK[([2, 0, 5][Math.floor((mod360(lon) % 30) / 10)] + sign(lon)) % 7];

const navamshaLord = (lon: number): Seven => lordOf(Math.floor(mod360(lon) / (10 / 3)) % 12);

/** 3, 5, 9, 11 में मित्र; 1, 4, 7, 10 में शत्रु; 2, 6, 8, 12 में सम। जातक की मैत्री से अलग (दृष्टिफल 13) */
export function tajikaRelation(c: TajikaChart, a: Seven, b: Seven): 'self' | 'friend' | 'neutral' | 'enemy' {
  if (a === b) return 'self';
  const n = placeFrom(c.lon[a], c.lon[b]);
  return [3, 5, 9, 11].includes(n) ? 'friend' : [1, 4, 7, 10].includes(n) ? 'enemy' : 'neutral';
}
const SHARE = { self: 1, friend: 0.75, neutral: 0.5, enemy: 0.25 } as const;

/** परम नीच (31) */
const NEECHA: Record<Seven, number> = { sun: 190, moon: 213, mars: 118, mercury: 345, jupiter: 275, venus: 177, saturn: 20 };

export interface PanchaVargiya { griha: number; uchcha: number; hadda: number; drekkana: number; navamsha: number; /** 20 में से */ total: number }

/** घर 30, उच्च 20, हद्दा 15, द्रेष्काण 10, नवांश 5; जोड़ का चौथाई = 20 में से बल (39-40) */
export function panchaVargiya(c: TajikaChart, p: Seven): PanchaVargiya {
  const x = c.lon[p];
  const part = (lord: Seven, full: number) => full * SHARE[tajikaRelation(c, p, lord)];
  const griha = part(lordOf(sign(x)), 30);
  const uchcha = angularDistance(x, NEECHA[p]) / 9;
  const hadda = part(haddaLord(x), 15);
  const drekkana = part(tajikaDrekkanaLord(x), 10);
  const navamsha = part(navamshaLord(x), 5);
  return { griha, uchcha, hadda, drekkana, navamsha, total: (griha + uchcha + hadda + drekkana + navamsha) / 4 };
}

export type Strength = 'strong' | 'middle' | 'weak';
/** 10 से ऊपर बली, 5 से 10 मध्य, 5 से कम हीन (40 की टीका) */
export const strengthOf = (total: number): Strength => (total > 10 ? 'strong' : total >= 5 ? 'middle' : 'weak');

/* ---------------------------------------------------------------- दृष्टि */

const DHRUVA = [60, 0, 40, 15, 45, 0, 60, 0, 45, 15, 10, 0, 60];
/** दृष्टि की कला, 0-60 (दृष्टिफल 11-12)। 2, 6, 8, 12 में दृष्टि मानी ही नहीं जाती (13) */
export function drishtiKala(from: number, to: number): number {
  if ([2, 6, 8, 12].includes(placeFrom(from, to))) return 0;
  const d = mod360(to - from);
  const i = Math.floor(d / 30);
  return DHRUVA[i] + ((DHRUVA[i + 1] - DHRUVA[i]) * (d % 30)) / 30;
}

/* --------------------------------------------------------------- वर्षेश */

/** त्रिराशिपति (60)। कर्क दिन में: श्लोक और तालिका शुक्र, हिंदी टीका में छपा शनि भूल है */
const TRIRASHI_DAY: Seven[] = ['sun', 'venus', 'saturn', 'venus', 'jupiter', 'moon', 'mercury', 'mars', 'saturn', 'mars', 'jupiter', 'moon'];
const TRIRASHI_NIGHT: Seven[] = ['jupiter', 'moon', 'mercury', 'mars', 'sun', 'venus', 'saturn', 'venus', 'saturn', 'mars', 'jupiter', 'moon'];
export const trirashiLord = (lagna: number, day: boolean): Seven => (day ? TRIRASHI_DAY : TRIRASHI_NIGHT)[sign(lagna)];

export type YearRole = 'natal-lagna' | 'year-lagna' | 'muntha' | 'trirashi' | 'day-night';
export interface YearCandidate { role: YearRole; planet: Seven; strength: number; seesLagna: boolean }

export function yearLord(c: TajikaChart, natalLagnaSign: number, munthaSign: number): { planet: Seven; roles: YearRole[]; why: 'strongest' | 'aspect' | 'muntha' | 'none-sees'; candidates: YearCandidate[] } {
  const day = isDayEntry(c);
  const list: [YearRole, Seven][] = [
    ['natal-lagna', lordOf(natalLagnaSign)],
    ['year-lagna', lordOf(sign(c.lagna))],
    ['muntha', lordOf(munthaSign)],
    ['trirashi', trirashiLord(c.lagna, day)],
    ['day-night', lordOf(sign(day ? c.lon.sun : c.lon.moon))],
  ];
  const candidates = list.map(([role, planet]): YearCandidate => ({
    role, planet, strength: panchaVargiya(c, planet).total, seesLagna: ![2, 6, 8, 12].includes(placeFrom(c.lon[planet], c.lagna)),
  }));
  const done = (planet: Seven, why: 'strongest' | 'aspect' | 'muntha' | 'none-sees') => ({ planet, why, candidates, roles: candidates.filter((x) => x.planet === planet).map((x) => x.role) });
  const top = (l: YearCandidate[]) => {
    const max = Math.max(...l.map((x) => x.strength));
    return l.filter((x) => max - x.strength < 0.01);
  };
  // सब निर्बल हों तो मुन्थेश (64)
  if (candidates.every((x) => strengthOf(x.strength) === 'weak')) return done(lordOf(munthaSign), 'muntha');
  const seeing = candidates.filter((x) => x.seesLagna);
  // कोई भी लग्न को न देखे तो सबसे बली (64)
  if (!seeing.length) return done(top(candidates)[0].planet, 'none-sees');
  const best = top(seeing);
  if (new Set(best.map((x) => x.planet)).size === 1) return done(best[0].planet, 'strongest');
  // बल बराबर हो तो जिसकी लग्न पर दृष्टि ज़्यादा; वह भी बराबर हो तो मुन्थेश (63-64)
  const look = best.map((x) => ({ planet: x.planet, k: drishtiKala(c.lon[x.planet], c.lagna) })).sort((a, b) => b.k - a.k);
  return look[0].planet === look[1].planet || look[0].k - look[1].k > 0.01 ? done(look[0].planet, 'aspect') : done(lordOf(munthaSign), 'muntha');
}

/* ----------------------------------------------------------------- योग */

export type PairYoga = 'purna' | 'itthashala' | 'ishrafa' | 'none';

/** इत्थशाल और ईसराफ (षोडशयोग 18-20, 24)। सीमा तेज़ ग्रह के अपने दीप्तांश से */
export function pairYoga(c: TajikaChart, a: Seven, b: Seven): PairYoga {
  if (a === b) return 'none';
  const [fast, slow] = c.speed[a] >= c.speed[b] ? [a, b] : [b, a];
  const f = mod360(c.lon[fast]);
  const s = mod360(c.lon[slow]);
  const orb = DEEPTAMSHA[fast];
  // राशि के आख़िरी अंश में तेज़ ग्रह, अगली राशि में मन्द ग्रह (19)
  if (placeFrom(f, s) === 2 && f % 30 >= 29 && mod360(s - f) <= orb) return 'itthashala';
  if ([2, 6, 8, 12].includes(placeFrom(f, s))) return 'none';
  const gap = (s % 30) - (f % 30);
  if (Math.abs(gap) <= 0.5 / 60) return 'purna';
  if (gap > 0 && gap <= orb) return 'itthashala';
  if (gap <= -1 && -gap <= orb) return 'ishrafa';
  return 'none';
}
const joins = (y: PairYoga) => y === 'purna' || y === 'itthashala';

export type WorkYogaId = 'same' | 'purna' | 'itthashala' | 'manau' | 'nakta' | 'yamaya' | 'ishrafa' | 'none';
export interface WorkYoga { id: WorkYogaId; kamboola: boolean; via?: Seven; /** ईसराफ पाप ग्रह से हो तभी हानि (24) */ harm?: boolean }

/** लग्नेश और कार्येश के बीच काम बनेगा या नहीं */
export function workYoga(c: TajikaChart, lagnesh: Seven, karyesh: Seven): WorkYoga {
  if (lagnesh === karyesh) return { id: 'same', kamboola: false };
  const pair = pairYoga(c, lagnesh, karyesh);
  const others = SEVEN.filter((p) => p !== lagnesh && p !== karyesh);
  if (joins(pair)) {
    // मणऊ (31): मंगल या शनि 1, 4, 7 की दृष्टि से तेज़ ग्रह का तेज हर लें
    const fast = c.speed[lagnesh] >= c.speed[karyesh] ? lagnesh : karyesh;
    const thief = (['mars', 'saturn'] as const).find(
      (m) => others.includes(m) && [1, 4, 7].includes(placeFrom(c.lon[m], c.lon[fast])) && Math.abs((c.lon[m] % 30) - (c.lon[fast] % 30)) <= DEEPTAMSHA[fast]
    );
    if (thief) return { id: 'manau', kamboola: false, via: thief };
    // कम्बूल (36): चन्द्र भी इनमें से किसी से इत्थशाल करे
    const kamboola = others.includes('moon') && (joins(pairYoga(c, 'moon', lagnesh)) || joins(pairYoga(c, 'moon', karyesh)));
    return { id: pair as 'purna' | 'itthashala', kamboola };
  }
  if (pair === 'ishrafa') {
    const harm = ([lagnesh, karyesh] as Seven[]).some((p) => p === 'sun' || p === 'mars' || p === 'saturn');
    return { id: 'ishrafa', kamboola: false, harm };
  }
  // आपस में दृष्टि न हो तो बीच का ग्रह जोड़ सकता है: तेज़ हो तो नक्त (25), मन्द हो तो यमया (28)
  if ([2, 6, 8, 12].includes(placeFrom(c.lon[lagnesh], c.lon[karyesh]))) {
    const link = others.filter((p) => joins(pairYoga(c, p, lagnesh)) || joins(pairYoga(c, p, karyesh)));
    const quick = link.find((p) => {
      if (c.speed[p] <= Math.max(c.speed[lagnesh], c.speed[karyesh])) return false;
      const y = [pairYoga(c, p, lagnesh), pairYoga(c, p, karyesh)];
      return y.some(joins) && y.includes('ishrafa'); // एक से तेज ले चुका, दूसरे को दे रहा
    });
    if (quick) return { id: 'nakta', kamboola: false, via: quick };
    const slow = link.find((p) => c.speed[p] < Math.min(c.speed[lagnesh], c.speed[karyesh]) && joins(pairYoga(c, p, lagnesh)) && joins(pairYoga(c, p, karyesh)));
    if (slow) return { id: 'yamaya', kamboola: false, via: slow };
  }
  return { id: 'none', kamboola: false };
}

/** इक्कबाल: सब ग्रह 1,4,7,10,2,5,8,11 में; इन्दुवार: सब 3,6,9,12 में (17) */
export function wholeChartYoga(c: TajikaChart): 'ikkabala' | 'induvara' | null {
  const away = SEVEN.filter((p) => placeFrom(c.lagna, c.lon[p]) % 3 === 0).length;
  return away === 0 ? 'ikkabala' : away === SEVEN.length ? 'induvara' : null;
}

/* ----------------------------------------------------------------- दशा */

export interface PatyamshaPart { who: Seven | 'lagna'; share: number }
/** पात्यायिनी दशा (1-4): राशि छोड़कर अंश चढ़ते क्रम में; हर एक का हिस्सा = पिछले से अंतर */
export function patyayini(c: TajikaChart): PatyamshaPart[] {
  const rows: { who: Seven | 'lagna'; deg: number; power: number; speed: number }[] = [
    ...SEVEN.map((p) => ({ who: p, deg: mod360(c.lon[p]) % 30, power: panchaVargiya(c, p).total, speed: c.speed[p] })),
    { who: 'lagna' as const, deg: mod360(c.lagna) % 30, power: panchaVargiya(c, lordOf(sign(c.lagna))).total, speed: 0 },
  ].sort((a, b) => a.deg - b.deg || b.power - a.power || a.speed - b.speed);
  const max = rows[rows.length - 1].deg || 1;
  return rows.map((r, i) => ({ who: r.who, share: (r.deg - (i ? rows[i - 1].deg : 0)) / max }));
}

/* ----------------------------------------------------------------- सहम */

export type SahamaId =
  | 'punya' | 'vidya' | 'yashas' | 'artha' | 'putra' | 'vivaha' | 'roga' | 'karya-siddhi' | 'mitra' | 'mahatmya' | 'asha' | 'samarthya' | 'bhratri' | 'gaurava'
  | 'raja' | 'mata' | 'karma' | 'shastra' | 'bandhu' | 'deshantara' | 'anya-karma' | 'vanik' | 'shraddha' | 'priti' | 'vyapara' | 'upaya' | 'guruta' | 'jalapatha' | 'kanya' | 'ashva'
  | 'jivita' | 'manmatha' | 'kshama' | 'prasava' | 'bandaka' | 'jadya'
  | 'kali' | 'santapa' | 'paradara' | 'paniyapata' | 'ripu' | 'daridra' | 'bandhana' | 'mrityu';
/** कठिन विषय वाले सहम: सिर्फ़ जगह और स्वामी दिखते हैं, अलग बंद सूची में, डराने वाले फल के बिना */
export const HARD_SAHAMAS: ReadonlySet<SahamaId> = new Set<SahamaId>(['kali', 'santapa', 'paradara', 'paniyapata', 'ripu', 'daridra', 'bandhana', 'mrityu']);
/** बली होने पर जिनका विषय बढ़ना अच्छा नहीं (सहमाध्याय, महीधर: दारिद्र्य, मृत्यु, मान्द्य, कलह उल्टे); बाकी ऐप ने इसी भाव से जोड़े */
const REVERSED: ReadonlySet<SahamaId> = new Set<SahamaId>(['roga', 'jadya', ...HARD_SAHAMAS]);
export interface Sahama { id: SahamaId; lon: number; lord: Seven; tone: 'good' | 'mixed' | 'care' }

/**
 * सहमाध्याय 5-24। गुरु = विद्या, बल और देह = यश, अम्बु = माता, शौर्य = माहात्म्य, तात = राज: सूत्र एक ही हैं।
 * नाम 50 हैं; जिनका सूत्र एक ही है वे एक पंक्ति में हैं। सूत्र महीधर की टीका (पृ. 80-86) से मिलाए। क - ख + ग; ग अगर ख से क के बीच न हो तो एक राशि और */
export function sahamas(c: TajikaChart): Sahama[] {
  const day = isDayEntry(c);
  const make = (a: number, b: number, add: number) => mod360(a - b + add + (mod360(add - b) <= mod360(a - b) ? 0 : 30));
  const flip = (a: number, b: number, add = c.lagna) => (day ? make(a, b, add) : make(b, a, add));
  const { sun, moon, mars, mercury, jupiter, venus, saturn } = c.lon;
  const punya = flip(moon, sun);
  const vidya = flip(sun, moon);
  const lagnesh = lordOf(sign(c.lagna));
  const second = mod360(c.lagna + 30);
  const ninth = mod360(c.lagna + 240);
  const all: [SahamaId, number][] = [
    ['punya', punya],
    ['vidya', vidya],
    ['yashas', flip(jupiter, punya)],
    ['artha', make(second, c.lon[lordOf(sign(second))], c.lagna)],
    ['putra', make(jupiter, moon, c.lagna)],
    ['vivaha', make(venus, saturn, c.lagna)],
    ['roga', make(c.lagna, moon, c.lagna)],
    ['karya-siddhi', day ? make(saturn, sun, c.lon[lordOf(sign(sun))]) : make(saturn, moon, c.lon[lordOf(sign(moon))])],
    ['mitra', flip(vidya, punya, venus)], // 7
    ['mahatmya', flip(punya, mars)], // 8
    ['asha', flip(saturn, venus)], // 8
    ['samarthya', lagnesh === 'mars' ? make(jupiter, mars, c.lagna) : flip(mars, c.lon[lagnesh])], // 9
    ['bhratri', make(jupiter, saturn, c.lagna)], // 9
    ['gaurava', day ? make(jupiter, moon, sun) : make(jupiter, sun, moon)], // 10
    ['raja', flip(saturn, sun)], // 10
    ['mata', flip(moon, venus)], // 11
    ['karma', flip(mars, mercury)], // 12
    ['shastra', flip(jupiter, saturn, mercury)], // 13
    ['bandhu', make(mercury, moon, c.lagna)], // 14
    ['deshantara', make(ninth, c.lon[lordOf(sign(ninth))], c.lagna)], // 15
    ['anya-karma', flip(moon, saturn)], // 16
    ['vanik', make(moon, mercury, c.lagna)], // 16
    ['shraddha', make(venus, mars, c.lagna)], // 19
    ['priti', make(vidya, punya, c.lagna)], // 19
    ['vyapara', make(mars, mercury, c.lagna)], // 20
    ['upaya', flip(saturn, jupiter)], // 21
    ['guruta', day ? make(10, sun, c.lagna) : make(33, moon, c.lagna)], // 22
    ['jalapatha', flip(105, saturn)], // 23
    ['kanya', make(venus, moon, c.lagna)], // 24
    ['ashva', flip(punya, sun, mod360(c.lagna + 300))], // 24
    ['jivita', flip(saturn, jupiter)], // 11
    // 12: चन्द्र से लग्नेश घटाओ; चन्द्र ही लग्नेश हो तो दिन-रात सूर्य से
    ['manmatha', lagnesh === 'moon' ? make(sun, moon, c.lagna) : flip(moon, c.lon[lagnesh])],
    ['kali', flip(jupiter, mars)], // 13
    ['kshama', flip(jupiter, mars)], // 13
    ['bandaka', flip(moon, mercury)], // 14
    ['mrityu', make(mod360(c.lagna + 210), moon, saturn)], // 14
    ['paradara', make(venus, sun, c.lagna)], // 16
    ['prasava', flip(jupiter, mercury)], // 18
    ['santapa', make(saturn, moon, mod360(c.lagna + 150))], // 18
    ['jadya', flip(mars, saturn, mercury)], // 19
    ['paniyapata', flip(saturn, moon)], // 20
    ['ripu', flip(mars, saturn)], // 21
    ['daridra', flip(punya, mercury, mercury)], // 22
    ['bandhana', flip(punya, saturn)], // 23
  ];
  return all.map(([id, lon]) => {
    const lord = lordOf(sign(lon));
    // स्वामी या शुभ ग्रह देखें और स्वामी बली हो तो फल बढ़ता है (28); अष्टमेश या पाप ग्रह पास से देखें तो घटता है (29)
    const sees = (p: Seven) => ![2, 6, 8, 12].includes(placeFrom(c.lon[p], lon));
    const help = [lord, 'moon', 'mercury', 'jupiter', 'venus'].some((p) => sees(p as Seven));
    const eighth = lordOf(sign(c.lagna) + 7);
    const harm = [...new Set<Seven>([eighth, 'sun', 'mars', 'saturn'])].some(
      (p) => p !== lord && sees(p) && Math.abs((c.lon[p] % 30) - (lon % 30)) <= DEEPTAMSHA[p]
    );
    const power = strengthOf(panchaVargiya(c, lord).total);
    const up = !help || power === 'weak' ? 'care' : power === 'strong' && !harm ? 'good' : 'mixed';
    // रोग सहम का बली होना रोग को बढ़ाता है, इसलिए उलटा (62)
    return { id, lon, lord, tone: REVERSED.has(id) ? (up === 'good' ? 'care' : up === 'care' ? 'good' : 'mixed') : up };
  });
}

/* ------------------------------------------------------- हर्ष बल और मास */

const HARSHA_HOUSE: Record<Seven, number> = { sun: 9, moon: 3, mars: 6, mercury: 1, jupiter: 11, venus: 5, saturn: 12 };
const EXALT: Record<Seven, number> = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
const MALE: readonly Seven[] = ['sun', 'mars', 'jupiter'];

/** षोडशयोगाध्याय 76: चार हर्ष स्थान, हर एक के 5, कुल 20। ताजिक में बुध और शनि भी स्त्री ग्रह हैं */
export function harshaBala(c: TajikaChart, p: Seven): number {
  const house = placeFrom(c.lagna, c.lon[p]);
  const male = MALE.includes(p);
  const femaleSide = [1, 2, 3, 7, 8, 9].includes(house);
  const own = lordOf(sign(c.lon[p])) === p || sign(c.lon[p]) === EXALT[p];
  return 5 * [house === HARSHA_HOUSE[p], own, male !== femaleSide, male === isDayEntry(c)].filter(Boolean).length;
}

export type MonthRole = 'day-lagna' | 'month-lagna' | 'muntha' | 'natal-lagna' | 'trirashi' | 'day-night' | 'year-lagna';
type Officer = { planet: Seven; roles: MonthRole[]; strength: number; seesLagna: boolean };
/** अधिकारियों में सबसे बली जो लग्न को देखता हो; कोई न देखे तो सबसे बली (यह हद ग्रंथ में नहीं, ऐप की) */
function pickOfficer(c: TajikaChart, list: [MonthRole, Seven][]): Officer {
  const all = list.map(([, planet]) => ({ planet, strength: panchaVargiya(c, planet).total, seesLagna: ![2, 6, 8, 12].includes(placeFrom(c.lon[planet], c.lagna)) }));
  const seeing = all.filter((x) => x.seesLagna);
  const best = [...(seeing.length ? seeing : all)].sort((a, b) => b.strength - a.strength)[0];
  return { ...best, roles: list.filter(([, p]) => p === best.planet).map(([r]) => r) };
}
function sharedOfficers(c: TajikaChart, natalLagnaSign: number, munthaLon: number): [MonthRole, Seven][] {
  const day = isDayEntry(c);
  return [
    ['muntha', lordOf(sign(munthaLon))],
    ['natal-lagna', lordOf(natalLagnaSign)],
    ['trirashi', trirashiLord(c.lagna, day)],
    ['day-night', lordOf(sign(day ? c.lon.sun : c.lon.moon))],
  ];
}
/** मासदिनफलाध्याय 3-5: मासेश के छह अधिकारी */
export const monthLord = (c: TajikaChart, natalLagnaSign: number, yearLagnaSign: number, munthaLon: number): Officer =>
  pickOfficer(c, [['month-lagna', lordOf(sign(c.lagna))], ...sharedOfficers(c, natalLagnaSign, munthaLon), ['year-lagna', lordOf(yearLagnaSign)]]);
/** मासदिनफलाध्याय 17: दिनेश के सात अधिकारी */
export const dayLord = (c: TajikaChart, natalLagnaSign: number, yearLagnaSign: number, monthLagnaSign: number, munthaLon: number): Officer =>
  pickOfficer(c, [['day-lagna', lordOf(sign(c.lagna))], ...sharedOfficers(c, natalLagnaSign, munthaLon), ['month-lagna', lordOf(monthLagnaSign)], ['year-lagna', lordOf(yearLagnaSign)]]);

/**
 * मासदिनफलाध्याय 18-19: शुभ ग्रह चन्द्र या लग्न से 1, 4, 5, 7, 9, 10, 11 में और पाप 3, 6, 11 में: सुख;
 * दिनेश, मासेश, वर्षेश, मुन्थेश चारों केन्द्र, त्रिकोण या 11 में: सुख; चारों पाप ग्रह के साथ 6, 8, 12 में: सावधानी।
 */
export function dayTone(c: TajikaChart, lords: readonly Seven[]): 'good' | 'mixed' | 'care' {
  const place = (p: Seven) => placeFrom(c.lagna, c.lon[p]);
  const goodPlaces = [1, 4, 5, 7, 9, 10, 11];
  const bad: readonly Seven[] = ['sun', 'mars', 'saturn'];
  const fits = (from: number) =>
    (['mercury', 'jupiter', 'venus'] as const).every((p) => goodPlaces.includes(placeFrom(from, c.lon[p]))) && bad.every((p) => [3, 6, 11].includes(placeFrom(from, c.lon[p])));
  if (fits(c.lagna) || fits(c.lon.moon) || lords.every((p) => goodPlaces.includes(place(p)))) return 'good';
  const withBad = (p: Seven) => bad.some((b) => b !== p && sign(c.lon[b]) === sign(c.lon[p]));
  return lords.every((p) => [6, 8, 12].includes(place(p)) && withBad(p)) ? 'care' : 'mixed';
}
