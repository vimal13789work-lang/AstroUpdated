/**
 * सरल मोड का एक ही सवाल: अभी शुरू करें या रुकें?
 *
 * नियम वही जो मुहूर्त प्लानर का है (मुहूर्त चिन्तामणि; देखें vedicPanchang.ts और muhuratPlanner.ts):
 * शुभ मुहूर्त का जो हिस्सा वर्जित समय में पड़े वह शुभ नहीं गिना जाता; शुभ काम बाकी हिस्से में रखें।
 * गुलिक जैसे "सामान्य" समय किसी मुहूर्त को नहीं काटते।
 */
import type { CityLocation } from '../data/indianCities';
import { calculateVedicPanchang, type PanchangData } from './vedicPanchang';

export interface Span {
  start: number;
  end: number;
}
export interface DayAnswer {
  /** वर्जित समय, आपस में मिले हुए, क्रम से */
  bad: Span[];
  /** साफ़ शुभ समय, क्रम से */
  good: Span[];
  /** दिन का सबसे अच्छा साफ़ समय */
  best: Span | null;
}

/** पूजा के समय (ब्रह्म मुहूर्त, सन्ध्या, निशीथ) नया काम शुरू करने के समय नहीं हैं */
const PUJA_ONLY = new Set(['brahma', 'pratah-sandhya', 'sayahna-sandhya', 'nishita']);
/** इससे छोटा टुकड़ा काम का नहीं */
const SHORTEST = 10;

export function mergeSpans(list: readonly Span[]): Span[] {
  const out: Span[] = [];
  for (const s of [...list].sort((a, b) => a.start - b.start)) {
    const last = out[out.length - 1];
    if (last && s.start <= last.end) last.end = Math.max(last.end, s.end);
    else if (s.end > s.start) out.push({ start: s.start, end: s.end });
  }
  return out;
}

export function subtractSpans(span: Span, cuts: readonly Span[]): Span[] {
  let parts: Span[] = [{ ...span }];
  for (const c of cuts)
    parts = parts.flatMap((p) =>
      c.end <= p.start || c.start >= p.end
        ? [p]
        : [
            { start: p.start, end: Math.min(p.end, c.start) },
            { start: Math.max(p.start, c.end), end: p.end },
          ].filter((x) => x.end > x.start),
    );
  return parts;
}

export function dayAnswer(p: PanchangData): DayAnswer {
  const bad = mergeSpans(
    p.ashubhKaals.filter((k) => k.quality !== 'samanya').map((k) => ({ start: Math.round(k.startMinutes), end: Math.round(k.endMinutes) })),
  );
  const parts = p.shubhMuhurats
    .filter((m) => !PUJA_ONLY.has(m.id) && m.quality !== 'samanya')
    .flatMap((m) =>
      subtractSpans({ start: Math.round(m.startMinutes), end: Math.round(m.endMinutes) }, bad)
        .filter((s) => s.end - s.start >= SHORTEST)
        .map((s) => ({ ...s, top: m.quality === 'ati-shubh' })),
    );
  const best = [...parts].sort((a, b) => Number(b.top) - Number(a.top) || b.end - b.start - (a.end - a.start) || a.start - b.start)[0];
  return { bad, good: mergeSpans(parts), best: best ? { start: best.start, end: best.end } : null };
}

export interface NowAnswer {
  state: 'go' | 'stop' | 'plain';
  /** यह हाल कब तक */
  until: number | null;
}

export function nowAnswer(day: DayAnswer, now: number): NowAnswer {
  const at = (list: Span[]) => list.find((s) => now >= s.start && now < s.end);
  const bad = at(day.bad);
  if (bad) return { state: 'stop', until: bad.end };
  const good = at(day.good);
  if (good) return { state: 'go', until: good.end };
  const next = day.bad.find((s) => s.start > now);
  return { state: 'plain', until: next ? next.start : null };
}

/** सूर्योदय से पहले का समय पिछले दिन के पंचांग का है; तब मिनट 1440 से आगे गिने जाते हैं */
export function vedicDayAt(moment: Date, city: CityLocation): { panchang: PanchangData; minute: number } {
  const minute = moment.getHours() * 60 + moment.getMinutes();
  const noon = (offset: number) => new Date(moment.getFullYear(), moment.getMonth(), moment.getDate() + offset, 12);
  const today = calculateVedicPanchang(noon(0), city);
  if (minute >= today.sunriseMinutes) return { panchang: today, minute };
  return { panchang: calculateVedicPanchang(noon(-1), city), minute: minute + 1440 };
}

/** अगला साफ़ शुभ समय, आज से सात दिन के भीतर */
export function nextGood(moment: Date, city: CityLocation): { date: Date; offset: number; span: Span } | null {
  const minute = moment.getHours() * 60 + moment.getMinutes();
  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(moment.getFullYear(), moment.getMonth(), moment.getDate() + offset, 12);
    const span = dayAnswer(calculateVedicPanchang(date, city)).good.find((s) => offset > 0 || s.end > minute);
    if (span) return { date, offset, span };
  }
  return null;
}

/** 8:05, 12:23 (बिना सुबह-शाम के) */
export function clock(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, '0')}`;
}

/** रात 8:05 या 8:05 PM */
export function clockWord(min: number, isEn: boolean): string {
  const h = Math.floor((((Math.round(min) % 1440) + 1440) % 1440) / 60);
  if (isEn) return `${clock(min)} ${h < 12 ? 'AM' : 'PM'}`;
  const part = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात';
  return `${part} ${clock(min)}`;
}
