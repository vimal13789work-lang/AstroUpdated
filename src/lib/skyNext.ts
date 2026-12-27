/** आगे क्या होगा: राशि और नक्षत्र बदलना, वक्री, पास आते ग्रह, उल्का वर्षा, चतुर्थी का चाँद। सब astronomy-engine से, फ़ोन पर ही; कोई फल नहीं। */
import * as Astronomy from 'astronomy-engine';
import type { CityLocation } from '../data/indianCities';
import { getTrueLahiriAyanamsa } from './highPrecisionEphemeris';
import { altAz, BODY, moonPhase, nightOf, riseAndSet } from './skyEvents';
import type { PlanetKey } from './vedicKundali';

const DAY = 86400000;
const MIN = 60000;
const mod = (x: number) => ((x % 360) + 360) % 360;
/** -180 से 180 */
export const turn = (x: number) => mod(x + 180) - 180;

/** निरयण भोगांश और अक्षांश, पृथ्वी के केंद्र से; छाया ग्रहों का नहीं */
export function skyPos(body: Astronomy.Body, ms: number): { lon: number; lat: number } {
  const e = Astronomy.Ecliptic(Astronomy.GeoVector(body, new Date(ms), true));
  return { lon: mod(e.elon - getTrueLahiriAyanamsa(ms / DAY + 2440587.5)), lat: e.elat };
}
export const lonOf = (key: PlanetKey, ms: number): number => skyPos(BODY[key]!, ms).lon;

/** f का चिह्न बदलने का पल, a और b के बीच */
function cross(f: (t: number) => number, a: number, b: number): number {
  const up = f(b) > 0;
  while (b - a > 20000) {
    const m = (a + b) / 2;
    if (f(m) > 0 === up) b = m; else a = m;
  }
  return b;
}

export interface Change { at: number; from: number; to: number }
/** अगली बार size अंश का खाना कब बदलेगा (30 राशि, 360/27 नक्षत्र); वक्री होकर पीछे जाना भी गिना जाता है */
export function nextChange(key: PlanetKey, ms: number, size: number, days: number): Change | null {
  const n = Math.round(360 / size);
  const at = (t: number) => Math.floor(lonOf(key, t) / size) % n;
  const step = key === 'moon' ? DAY / 8 : DAY / 2;
  const from = at(ms);
  for (let t = ms; t < ms + days * DAY; t += step) {
    const to = at(t + step);
    if (to === from) continue;
    const edge = (((to - from + n) % n) === 1 ? to : from) * size;
    return { at: cross((q) => turn(lonOf(key, q) - edge), t, t + step), from, to };
  }
  return null;
}

/** सूरज अपने जन्म वाले अंश पर कब लौटेगा */
export function sunReturn(lon: number, ms: number): number {
  for (let t = ms; ; t += 5 * DAY) {
    const [a, b] = [turn(lonOf('sun', t) - lon), turn(lonOf('sun', t + 5 * DAY) - lon)];
    if (a <= 0 && b > 0 && b - a < 20) return cross((q) => turn(lonOf('sun', q) - lon), t, t + 5 * DAY);
  }
}

export const WANDERERS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const;
export interface Loop { key: PlanetKey; from: number; to: number }
/** उल्टी चाल की अगली अवधि; अभी चल रही हो तो वही */
export function retroOf(key: PlanetKey, ms: number): Loop | null {
  const speed = (t: number) => turn(lonOf(key, t + DAY / 4) - lonOf(key, t - DAY / 4));
  const step = 4 * DAY;
  let from: number | null = null;
  let t = ms;
  if (speed(ms) < 0) {
    while (speed(t) < 0) t -= step;
    from = cross((q) => -speed(q), t, t + step);
    t = ms;
  }
  for (const end = ms + 800 * DAY; t < end; t += step) {
    const [a, b] = [speed(t), speed(t + step)];
    if (from === null && a >= 0 && b < 0) from = cross((q) => -speed(q), t, t + step);
    else if (from !== null && a < 0 && b >= 0) return { key, from, to: cross(speed, t, t + step) };
  }
  return null;
}
/** बीते और आने वाले दिनों की जगह, लकीर खींचने के लिए */
export function trail(key: PlanetKey, from: number, to: number, step = DAY): { t: number; lon: number; lat: number; back: boolean }[] {
  const body = BODY[key];
  if (!body) return [];
  const out: { t: number; lon: number; lat: number; back: boolean }[] = [];
  for (let t = from; t <= to + 1; t += step) {
    const p = skyPos(body, t);
    const last = out.at(-1);
    out.push({ t, ...p, back: !!last && turn(p.lon - last.lon) < 0 });
  }
  return out;
}

export interface Meet { a: PlanetKey; b: PlanetKey; at: number; gap: number; /** सूरज से इतना दूर कि दिखे */ seen: boolean }
/** दो ग्रह 3° से कम दूर (चाँद के साथ 5°), सबसे पास वाले पल पर */
export function meetings(ms: number, days: number): Meet[] {
  const out: Meet[] = [];
  const keys: PlanetKey[] = ['moon', ...WANDERERS];
  const vec = (k: PlanetKey, t: number) => Astronomy.GeoVector(BODY[k]!, new Date(t), true);
  const gapAt = (a: PlanetKey, b: PlanetKey, t: number) => Astronomy.AngleBetween(vec(a, t), vec(b, t));
  const add = (a: PlanetKey, b: PlanetKey, t0: number, step: number, max: number) => {
    let [lo, hi] = [t0 - step, t0 + step];
    while (hi - lo > 5 * MIN) {
      const [p, q] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
      if (gapAt(a, b, p) < gapAt(a, b, q)) hi = q; else lo = p;
    }
    const at = (lo + hi) / 2;
    const gap = gapAt(a, b, at);
    if (gap > max || at < ms) return;
    const sun = Math.min(gapAt(a, 'sun', at), gapAt(b, 'sun', at));
    out.push({ a, b, at, gap, seen: sun > 14 });
  };
  const run = (list: PlanetKey[], step: number, span: number, max: number, pairs: (i: number, j: number) => boolean) => {
    const n = Math.ceil((span * DAY) / step) + 2;
    const rows = Array.from({ length: n }, (_, i) => list.map((k) => vec(k, ms + (i - 1) * step)));
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        if (!pairs(i, j)) continue;
        const g = rows.map((r) => Astronomy.AngleBetween(r[i], r[j]));
        for (let k = 1; k < n - 1; k++) if (g[k] <= g[k - 1] && g[k] < g[k + 1] && g[k] < max + 4) add(list[i], list[j], ms + (k - 1) * step, step, max);
      }
  };
  run(keys.slice(1), DAY, days, 3, () => true);
  // चाँद हर महीने सबसे मिलता है, इसलिए सिर्फ़ अगले 45 दिन और चमकीले ग्रह
  run(['moon', 'venus', 'jupiter', 'mars', 'saturn'], DAY / 6, Math.min(days, 45), 5, (i) => i === 0);
  return out.sort((x, y) => x.at - y.at);
}

/** उल्का वर्षा: IMO Meteor Shower Calendar 2027, तालिका 5। peak = सूरज का भोगांश (J2000), rate = सबसे अच्छे आसमान में घंटे की गिनती */
export const SHOWERS = [
  { id: 'qua', hi: 'क्वाड्रेंटिड', en: 'Quadrantids', peak: 283.15, ra: 230, de: 49, rate: 80 },
  { id: 'lyr', hi: 'लाइरिड', en: 'Lyrids', peak: 32.32, ra: 271, de: 34, rate: 18 },
  { id: 'eta', hi: 'ईटा एक्वेरिड', en: 'Eta Aquariids', peak: 45.5, ra: 338, de: -1, rate: 50 },
  { id: 'sda', hi: 'डेल्टा एक्वेरिड', en: 'Delta Aquariids', peak: 128, ra: 340, de: -16, rate: 25 },
  { id: 'per', hi: 'पर्सीड', en: 'Perseids', peak: 140, ra: 48, de: 58, rate: 110 },
  { id: 'ori', hi: 'ओरायनिड', en: 'Orionids', peak: 208, ra: 95, de: 16, rate: 20 },
  { id: 'leo', hi: 'लियोनिड', en: 'Leonids', peak: 235.27, ra: 152, de: 22, rate: 15 },
  { id: 'gem', hi: 'जेमिनिड', en: 'Geminids', peak: 262.2, ra: 112, de: 33, rate: 150 },
  { id: 'urs', hi: 'उर्सिड', en: 'Ursids', peak: 270.7, ra: 217, de: 76, rate: 10 },
] as const;
export interface Shower { i: number; peak: number; /** आपके शहर से देखने का सबसे अच्छा पल */ best: number; alt: number; az: number; /** 0..1; चाँद ऊपर हो तब उसका चमका हिस्सा */ moon: number }
export function nextShowers(ms: number, city: CityLocation): Shower[] {
  const o = new Astronomy.Observer(city.lat, city.lon, 0);
  return SHOWERS.flatMap((s, i) => {
    // J2000 से उस साल तक विषुव का खिसकना
    const year = 2000 + (ms / DAY + 2440587.5 - 2451545) / 365.25;
    const hit = Astronomy.SearchSunLongitude(mod(s.peak + 0.01397 * (year - 2000)), new Date(ms - DAY), 368)?.date.getTime();
    if (!hit) return [];
    // चरम के सबसे पास वाली रात
    const nights = [hit - 1.1 * DAY, hit - 0.1 * DAY].flatMap((t) => nightOf(t, city) ?? []);
    const far = (n: { from: number; to: number }) => (hit < n.from ? n.from - hit : hit > n.to ? hit - n.to : 0);
    const night = nights.sort((a, b) => far(a) - far(b))[0];
    if (!night || night.to < ms) return [];
    const star = (t: number) => {
      const q = Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(new Date(t)), Astronomy.VectorFromSphere(new Astronomy.Spherical(s.de, s.ra, 1), new Date(t)));
      const e = Astronomy.EquatorFromVector(q);
      return Astronomy.Horizon(new Date(t), o, e.ra, e.dec);
    };
    let best = { t: night.from, alt: -90, az: 0 };
    for (let t = Math.max(ms, night.from); t <= night.to; t += 15 * MIN) { const h = star(t); if (h.altitude > best.alt) best = { t, alt: h.altitude, az: h.azimuth }; }
    if (best.alt < 5) return [];
    return [{ i, peak: hit, best: best.t, alt: best.alt, az: best.az, moon: altAz('moon', best.t, city).alt > 0 ? moonPhase(best.t).lit : 0 }];
  }).sort((a, b) => a.best - b.best);
}

/** 1..30; 16 से कृष्ण पक्ष */
export const tithiAt = (ms: number): number => Math.floor(Astronomy.MoonPhase(new Date(ms)) / 12) + 1;

/** उस दिन का चंद्रोदय, दिशा के साथ (सूर्यास्त के आसपास या बाद में) */
export function moonriseOn(noon: number, city: CityLocation): { at: number; az: number } | null {
  const at = riseAndSet('moon', noon, city)?.rise;
  return at && at - noon < 20 * 3600000 ? { at, az: altAz('moon', at, city).az } : null;
}

export interface Next { id: string; at: number; key: PlanetKey; kind: 'rise' | 'set' | 'nak' | 'sign' | 'full' | 'dark'; from?: number; to?: number }
/** ms के बाद की घटनाएँ, समय के क्रम में */
export function nextEvents(ms: number, city: CityLocation): Next[] {
  const t0 = ms + MIN;
  const out: Next[] = [];
  for (const key of ['sun', 'moon'] as const) {
    const r = riseAndSet(key, t0, city);
    if (r?.rise) out.push({ id: `${key}-rise`, at: r.rise, key, kind: 'rise' });
    if (r?.set) out.push({ id: `${key}-set`, at: r.set, key, kind: 'set' });
  }
  const nak = nextChange('moon', t0, 360 / 27, 3);
  if (nak) out.push({ id: 'nak', at: nak.at, key: 'moon', kind: 'nak', from: nak.from, to: nak.to });
  for (const [key, days] of [['moon', 4], ['sun', 33], ['mercury', 120], ['venus', 130], ['mars', 260], ['jupiter', 420]] as [PlanetKey, number][]) {
    const c = nextChange(key, t0, 30, days);
    if (c) out.push({ id: `${key}-sign`, at: c.at, key, kind: 'sign', from: c.from, to: c.to });
  }
  const phase = moonPhase(t0);
  out.push({ id: 'full', at: phase.full, key: 'moon', kind: 'full' }, { id: 'dark', at: phase.dark, key: 'moon', kind: 'dark' });
  return out.sort((a, b) => a.at - b.at);
}

/** सूरज के तीन रास्ते: सबसे लंबा दिन, बराबर दिन-रात, सबसे छोटा दिन */
export function sunYear(ms: number): { id: 'long' | 'equal' | 'short'; at: number }[] {
  const s = Astronomy.Seasons(new Date(ms).getUTCFullYear());
  return [{ id: 'long', at: s.jun_solstice.date.getTime() }, { id: 'equal', at: s.mar_equinox.date.getTime() }, { id: 'short', at: s.dec_solstice.date.getTime() }];
}
