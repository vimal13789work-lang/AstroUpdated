/**
 * बीती घटनाओं से जन्म समय की परख।
 *
 * दिए गए समय के आसपास हर 2 मिनट का समय आज़माकर देखते हैं: घटना के दिन चल रही दशा और गुरु-शनि का गोचर,
 * उस घटना वाले भाव से कितना जुड़ता है। साथ में यही जाँच बेतरतीब तारीख़ों पर भी होती है,
 * ताकि पता रहे कि मेल सच में ख़ास है या यूँ ही किसी भी तारीख़ पर मिल जाता।
 */
import type { CityLocation } from '../data/indianCities';
import { RASHI_LORD_KEY } from './jyotishCore';
import { calculateVedicKundali, type KundaliData, type PlanetKey } from './vedicKundali';

export type LifeEventType = 'marriage' | 'job' | 'job-loss' | 'child' | 'home' | 'study' | 'abroad' | 'health';

export interface LifeEvent {
  id: string;
  type: LifeEventType;
  /** YYYY-MM या YYYY-MM-DD */
  when: string;
}

interface EventRule {
  hi: string;
  en: string;
  houses: number[]; // पहला सबसे ज़रूरी
  karakas: PlanetKey[];
  varga: 4 | 7 | 9 | 10;
  vargaHouse: number;
}

export const LIFE_EVENT_RULES: Record<LifeEventType, EventRule> = {
  marriage: { hi: 'शादी', en: 'Marriage', houses: [7, 2, 11], karakas: ['venus', 'jupiter'], varga: 9, vargaHouse: 7 },
  job: { hi: 'नौकरी या तरक्की मिली', en: 'Got a job or promotion', houses: [10, 6, 11], karakas: ['sun', 'saturn', 'mercury'], varga: 10, vargaHouse: 10 },
  'job-loss': { hi: 'नौकरी या काम छूटा', en: 'Lost a job or work', houses: [8, 12, 5], karakas: ['saturn', 'rahu'], varga: 10, vargaHouse: 8 },
  child: { hi: 'बच्चे का जन्म', en: 'Birth of a child', houses: [5, 9, 11], karakas: ['jupiter'], varga: 7, vargaHouse: 5 },
  home: { hi: 'घर, ज़मीन या गाड़ी ली', en: 'Bought a home, land or vehicle', houses: [4, 11, 2], karakas: ['mars', 'venus'], varga: 4, vargaHouse: 4 },
  study: { hi: 'बड़ी परीक्षा या डिग्री', en: 'Big exam or degree', houses: [5, 4, 9], karakas: ['mercury', 'jupiter'], varga: 9, vargaHouse: 5 },
  abroad: { hi: 'विदेश या दूर शहर गए', en: 'Moved abroad or far away', houses: [12, 9, 3], karakas: ['rahu', 'moon'], varga: 9, vargaHouse: 12 },
  health: { hi: 'बड़ी बीमारी या ऑपरेशन', en: 'Serious illness or surgery', houses: [8, 6, 12], karakas: ['mars', 'saturn', 'ketu'], varga: 9, vargaHouse: 8 },
};

export const MIN_EVENTS = 3;
const RANGE = 60;
const STEP = 2;
const DAY = 86_400_000;

export interface TimeMatch {
  offsetMinutes: number;
  score: number;
}
export interface BirthTimeResult {
  /** हर आज़माए समय का मेल, 0..100 (आपस में तुलना के लिए) */
  curve: TimeMatch[];
  /** सबसे अच्छे मेल वाला टुकड़ा, दिए गए समय से मिनट में */
  best: { from: number; to: number; center: number };
  givenScore: number;
  /** बेतरतीब तारीख़ों में से कितने प्रतिशत इतना या इससे अच्छा मेल देती हैं */
  luckPct: number;
  trust: 'good' | 'fair' | 'weak';
}

const ORDER: PlanetKey[] = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'];
const YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17];

/** जन्म चन्द्र से किसी दिन की महादशा, अन्तर्दशा, प्रत्यन्तर के स्वामी */
export function dashaLordsAt(moonLon: number, birthMs: number, atMs: number): [PlanetKey, PlanetKey, PlanetKey] {
  const pos = (((moonLon % 360) + 360) % 360) / (360 / 27);
  let i = Math.floor(pos) % 9;
  const year = 365.2425 * DAY;
  let left = atMs - birthMs + (pos % 1) * YEARS[i] * year;
  left %= 120 * year;
  if (left < 0) left += 120 * year;
  while (left >= YEARS[i] * year) {
    left -= YEARS[i] * year;
    i = (i + 1) % 9;
  }
  const sub = (parent: number, first: number, rest: number): [number, number, number] => {
    let j = first;
    let r = rest;
    for (;;) {
      const len = (parent * YEARS[j]) / 120;
      if (r < len) return [j, r, len];
      r -= len;
      j = (j + 1) % 9;
    }
  };
  const [ad, r2, l2] = sub(YEARS[i] * year, i, left);
  const [pd] = sub(l2, ad, r2);
  return [ORDER[i], ORDER[ad], ORDER[pd]];
}

const sign = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30) % 12;
function vargaSign(lon: number, n: 4 | 7 | 9 | 10): number {
  const s = sign(lon);
  const part = Math.floor((((lon % 30) + 30) % 30) / (30 / n));
  if (n === 4) return (s + part * 3) % 12;
  if (n === 7) return ((s % 2 === 0 ? s : s + 6) + part) % 12;
  if (n === 9) return Math.floor((((lon % 360) + 360) % 360) / (30 / 9)) % 12;
  return ((s % 2 === 0 ? s : s + 8) + part) % 12;
}

const LOOKS: Partial<Record<PlanetKey, number[]>> = { mars: [4, 7, 8], jupiter: [5, 7, 9], saturn: [3, 7, 10] };
/** ग्रह इस राशि में बैठा है या उसे देखता है */
const touches = (key: PlanetKey, from: number, to: number) => {
  const d = ((to - from + 12) % 12) + 1;
  return d === 1 ? 1 : (LOOKS[key] ?? [7]).includes(d) ? 0.45 : 0;
};

interface Candidate {
  offset: number;
  birthMs: number;
  lagna: number;
  moon: number;
  lon: Record<string, number>;
}

function linkScore(c: Candidate, type: LifeEventType, atMs: number, sky: { jupiter: number; saturn: number }): number {
  const rule = LIFE_EVENT_RULES[type];
  const lagnaSign = sign(c.lagna);
  const houseSign = rule.houses.map((h) => (lagnaSign + h - 1) % 12);
  const vTarget = (vargaSign(c.lagna, rule.varga) + rule.vargaHouse - 1) % 12;
  const lords = dashaLordsAt(c.moon, c.birthMs, atMs);
  let total = 0;
  lords.forEach((L, level) => {
    const at = sign(c.lon[L]);
    let v = 0;
    houseSign.forEach((h, i) => {
      const w = i === 0 ? 1 : 0.55;
      if (RASHI_LORD_KEY[h] === L) v += 1 * w;
      v += touches(L, at, h) * 0.8 * w;
    });
    if (rule.karakas.includes(L)) v += 0.5;
    if (RASHI_LORD_KEY[vTarget] === L) v += 0.7;
    if (vargaSign(c.lon[L], rule.varga) === vTarget) v += 0.5;
    total += Math.min(2.4, v) * [0.8, 1, 1][level];
  });
  const main = houseSign[0];
  const lordAt = sign(c.lon[RASHI_LORD_KEY[main]]);
  for (const [key, lon] of [['jupiter', sky.jupiter], ['saturn', sky.saturn]] as const) {
    if (touches(key, sign(lon), main) > 0) total += 0.45;
    if (touches(key, sign(lon), lordAt) > 0) total += 0.3;
  }
  return total;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function rateBirthTimes(input: { birthDateStr: string; birthTimeStr: string; city: CityLocation; events: LifeEvent[] }): BirthTimeResult | null {
  const { birthDateStr, birthTimeStr, city } = input;
  const [y, m, d] = birthDateStr.split('-').map(Number);
  const [hh, mm] = birthTimeStr.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh || 0, mm || 0);
  const events = input.events
    .map((e) => {
      const [ey, em, ed] = e.when.split('-').map(Number);
      return { type: e.type, days: ed ? [Date.UTC(ey, em - 1, ed, 6)] : [5, 15, 25].map((q) => Date.UTC(ey, em - 1, q, 6)) };
    })
    .filter((e) => Number.isFinite(e.days[0]) && e.days[0] > wall);
  if (events.length < MIN_EVENTS) return null;

  const chartAt = (ms: number): KundaliData => {
    const t = new Date(ms);
    return calculateVedicKundali({
      name: '',
      birthDateStr: `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`,
      birthTimeStr: `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`,
      city,
    });
  };
  const candidates: Candidate[] = [];
  for (let offset = -RANGE; offset <= RANGE; offset += STEP) {
    const k = chartAt(wall + offset * 60_000);
    const lon = Object.fromEntries(k.planets.map((p) => [p.key, p.siderealLon]));
    candidates.push({ offset, birthMs: wall + offset * 60_000, lagna: k.lagnaLon, moon: lon.moon, lon });
  }
  const skies = new Map<number, { jupiter: number; saturn: number }>();
  const skyAt = (ms: number) => {
    // गुरु-शनि धीमे हैं: 20 दिन के खंड पर एक गणना काफ़ी
    const key = Math.round(ms / (20 * DAY));
    let v = skies.get(key);
    if (!v) {
      const k = chartAt(key * 20 * DAY);
      v = { jupiter: k.planets.find((p) => p.key === 'jupiter')!.siderealLon, saturn: k.planets.find((p) => p.key === 'saturn')!.siderealLon };
      skies.set(key, v);
    }
    return v;
  };
  const rate = (list: { type: LifeEventType; days: number[] }[]) => {
    const raw = candidates.map(
      (c) => list.reduce((t, e) => t + e.days.reduce((s, ms) => s + linkScore(c, e.type, ms, skyAt(ms)), 0) / e.days.length, 0) / list.length
    );
    // पड़ोसी समय मिलाकर: एक अकेला ऊँचा मिनट भरोसे का नहीं
    return raw.map((_, i) => {
      const part = raw.slice(Math.max(0, i - 1), i + 2);
      return part.reduce((a, b) => a + b, 0) / part.length;
    });
  };

  const scores = rate(events);
  const top = Math.max(...scores);
  const low = Math.min(...scores);

  // वही घटनाएँ, पर जीवन की बेतरतीब तारीख़ों पर
  let seed = 9973 + events.length * 31 + m * 7 + d;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const first = Math.min(...events.map((e) => e.days[0]));
  const last = Math.max(...events.map((e) => e.days[0]));
  const from = Math.max(wall + 5 * 365 * DAY, first - 3 * 365 * DAY);
  const to = last + 3 * 365 * DAY;
  const TRIES = 60;
  let asGood = 0;
  for (let t = 0; t < TRIES; t++) {
    const fake = rate(events.map((e) => ({ type: e.type, days: [from + rnd() * (to - from)] })));
    if (Math.max(...fake) >= top) asGood++;
  }
  const luckPct = Math.round((asGood / TRIES) * 100);

  const near = low + (top - low) * 0.93;
  const peak = scores.indexOf(top);
  let a = peak;
  let b = peak;
  while (a > 0 && scores[a - 1] >= near) a--;
  while (b < scores.length - 1 && scores[b + 1] >= near) b++;
  const show = (v: number) => Math.round(top > low ? ((v - low) / (top - low)) * 100 : 50);
  return {
    curve: candidates.map((c, i) => ({ offsetMinutes: c.offset, score: show(scores[i]) })),
    best: { from: candidates[a].offset, to: candidates[b].offset, center: candidates[Math.round((a + b) / 2)].offset },
    givenScore: show(scores[candidates.findIndex((c) => c.offset === 0)]),
    luckPct,
    trust: luckPct <= 10 && events.length >= 4 ? 'good' : luckPct <= 30 ? 'fair' : 'weak',
  };
}

const KEY = 'astropi_life_events_v1';
type Stored = Record<string, LifeEvent[]>;
const read = (): Stored => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
};
export const loadLifeEvents = (profileId: string): LifeEvent[] => read()[profileId] ?? [];
export function saveLifeEvents(profileId: string, list: LifeEvent[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), [profileId]: list }));
  } catch {
    // जगह न हो तो बिना सहेजे भी जाँच चलती रहे
  }
}
