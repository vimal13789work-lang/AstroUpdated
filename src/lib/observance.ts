import { tithiAtMs } from './vedicPanchang';

/**
 * काल-निर्णय: पर्व उस दिन मनता है जिस दिन उसकी तिथि उसके अपने समय में रहे।
 * (दीपावली प्रदोष में, जन्माष्टमी व शिवरात्रि आधी रात, राम नवमी मध्याह्न, दशहरा अपराह्न, करवा चौथ चन्द्रोदय।)
 */
export type Kaal =
  | 'udaya' // सूर्योदय
  | 'udaya3' // सूर्योदय के बाद कम से कम तीन मुहूर्त
  | 'arunodaya' // सूर्योदय से पहले के 96 मिनट
  | 'purvahna' // सूर्योदय से दोपहर
  | 'madhyahna' // दिन का तीसरा पाँचवाँ हिस्सा
  | 'aparahna' // दिन का चौथा पाँचवाँ हिस्सा
  | 'sunset'
  | 'pradosh' // सूर्यास्त के बाद 144 मिनट
  | 'moonrise'
  | 'nishita'; // आधी रात के आसपास 48 मिनट

/** काल-निर्णय के लिए एक दिन की ज़रूरी बातें (सब UTC ms) */
export interface ObservanceDay {
  /** उस दिन की स्थानीय आधी रात */
  midnightMs: number;
  sunrise: number;
  sunset: number;
  nextSunrise: number;
  /** स्थानीय आधी रात से मिनट; उस दिन चन्द्रोदय न हो तो null */
  moonriseMinutes: number | null;
}

export interface TithiSpan {
  tithi: number;
  start: number;
  end: number;
}

export const MIN = 60000;

/** [from, to] में आने वाली सारी तिथियाँ, शुरू और अंत के सही समय के साथ */
export function buildTithiSpans(from: number, to: number): TithiSpan[] {
  const spans: TithiSpan[] = [];
  const edge = (lo: number, hi: number, inside: number) => {
    // lo में `inside` तिथि है, hi में नहीं
    let a = lo;
    let b = hi;
    while (Math.abs(b - a) > MIN / 4) {
      const mid = (a + b) / 2;
      if (tithiAtMs(mid) === inside) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  };
  const step = 4 * 3600000;
  let t = tithiAtMs(from);
  let probe = from;
  while (tithiAtMs(probe - step) === t) probe -= step;
  let start = edge(probe, probe - step, t);
  let cursor = from;
  while (start < to) {
    let next = cursor;
    while (tithiAtMs(next + step) === t) next += step;
    const end = edge(next, next + step, t);
    spans.push({ tithi: t, start, end });
    t = (t % 30) + 1;
    start = end;
    cursor = end + MIN;
  }
  return spans;
}

export function kaalWindow(kaal: Kaal, d: ObservanceDay): [number, number] {
  const day = d.sunset - d.sunrise;
  switch (kaal) {
    case 'udaya3':
    case 'udaya':
      return [d.sunrise, d.sunrise + 1];
    case 'arunodaya':
      return [d.sunrise - 96 * MIN, d.sunrise];
    case 'purvahna':
      return [d.sunrise, d.sunrise + day / 2];
    case 'madhyahna':
      return [d.sunrise + day * 0.4, d.sunrise + day * 0.6];
    case 'aparahna':
      return [d.sunrise + day * 0.6, d.sunrise + day * 0.8];
    case 'sunset':
      return [d.sunset, d.sunset + 1];
    case 'pradosh':
      return [d.sunset, d.sunset + 144 * MIN];
    case 'moonrise': {
      const m = d.moonriseMinutes;
      const at = m === null || m === undefined ? d.sunset + 150 * MIN : d.midnightMs + m * MIN;
      return [at, at + 1];
    }
    case 'nishita': {
      const mid = (d.sunset + d.nextSunrise) / 2;
      return [mid - 24 * MIN, mid + 24 * MIN];
    }
  }
}

/** तिथि का यह दौर किस दिन (days का index) मनेगा */
export function observedDay(span: TithiSpan, kaal: Kaal, days: ObservanceDay[]): number {
  let best = -1;
  let bestCover = 0;
  let startsOn = -1;
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    if (d.sunrise > span.end + 2 * 86400000) break;
    if (span.start >= d.sunrise && span.start < d.nextSunrise) startsOn = i;
    const [a, b] = kaalWindow(kaal, d);
    const cover = Math.max(0, Math.min(b, span.end) - Math.max(a, span.start)) / (b - a);
    if (cover > bestCover + 0.001) {
      best = i;
      bestCover = cover;
    }
  }
  if (best >= 0 && kaal === 'udaya3' && best > 0 && span.end < days[best].sunrise + 144 * MIN) return best - 1;
  // क्षय तिथि या काल न छुए: जिस सूर्योदय पर तिथि हो, नहीं तो जिस दिन वह शुरू हो
  if (best >= 0) return best;
  const atSunrise = days.findIndex((d) => d.sunrise >= span.start && d.sunrise < span.end);
  return atSunrise >= 0 ? atSunrise : startsOn;
}


export type LunarObservance =
  | 'ekadashi' | 'pradosh' | 'vinayaka' | 'sankashti' | 'shivaratri' | 'purnima' | 'amavasya';

/** हर व्रत का अपना काल: प्रदोष शाम, शिवरात्रि आधी रात, संकष्टी चन्द्रोदय, विनायक दोपहर, बाकी सूर्योदय */
export const OBSERVANCE_RULE: Record<number, readonly [LunarObservance, Kaal]> = {
  4: ['vinayaka', 'madhyahna'],
  11: ['ekadashi', 'udaya'],
  13: ['pradosh', 'pradosh'],
  15: ['purnima', 'udaya'],
  19: ['sankashti', 'moonrise'],
  26: ['ekadashi', 'udaya'],
  28: ['pradosh', 'pradosh'],
  29: ['shivaratri', 'nishita'],
  30: ['amavasya', 'udaya'],
};

/**
 * लगातार दिनों की सूची के लिए: किस दिन कौन सा व्रत। त्योहार सूची, दैनिक पंचांग, सूचना और
 * महीने का कैलेंडर, सब यही नियम लेते हैं, इसलिए तारीख हर जगह एक ही आती है।
 */
export function lunarObservances(days: ObservanceDay[]): Map<number, LunarObservance[]> {
  const out = new Map<number, LunarObservance[]>();
  if (days.length === 0) return out;
  for (const span of buildTithiSpans(days[0].sunrise, days[days.length - 1].nextSunrise)) {
    const rule = OBSERVANCE_RULE[span.tithi];
    if (!rule) continue;
    const at = observedDay(span, rule[1], days);
    if (at < 0) continue;
    const list = out.get(at) ?? [];
    if (!list.includes(rule[0])) list.push(rule[0]);
    out.set(at, list);
  }
  return out;
}
