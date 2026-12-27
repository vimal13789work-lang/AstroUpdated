/** आसमान की घटनाएँ: उगना-डूबना, आज रात क्या दिखेगा, ग्रह का रास्ता, चाँद की कला, बृहस्पति के चाँद और ग्रहण। सब astronomy-engine (MIT) से, फ़ोन पर ही। */
import * as Astronomy from 'astronomy-engine';
import type { CityLocation } from '../data/indianCities';
import type { V3 } from './pointSky';
import type { PlanetKey } from './vedicKundali';

const D = Math.PI / 180;
const MIN = 60000;
export const BODY: Partial<Record<PlanetKey, Astronomy.Body>> = { sun: Astronomy.Body.Sun, moon: Astronomy.Body.Moon, mars: Astronomy.Body.Mars, mercury: Astronomy.Body.Mercury, jupiter: Astronomy.Body.Jupiter, venus: Astronomy.Body.Venus, saturn: Astronomy.Body.Saturn };
/** रात में खुली आँख से दिखने वाले */
export const NIGHT_BODIES: PlanetKey[] = ['moon', 'venus', 'jupiter', 'mars', 'saturn', 'mercury'];
const seat = (city: CityLocation) => new Astronomy.Observer(city.lat, city.lon, 0);

export function altAz(key: PlanetKey, ms: number, city: CityLocation): { alt: number; az: number } {
  const o = seat(city);
  const t = Astronomy.MakeTime(new Date(ms));
  const e = Astronomy.Equator(BODY[key]!, t, o, true, true);
  const h = Astronomy.Horizon(t, o, e.ra, e.dec);
  return { alt: h.altitude, az: h.azimuth };
}
/** अगला उगना और डूबना; छाया ग्रहों का नहीं */
export function riseAndSet(key: PlanetKey, ms: number, city: CityLocation): { rise: number | null; set: number | null } | null {
  const body = BODY[key];
  if (!body) return null;
  const at = (dir: 1 | -1) => Astronomy.SearchRiseSet(body, seat(city), dir, new Date(ms), 2)?.date.getTime() ?? null;
  return { rise: at(1), set: at(-1) };
}
/** अभी रात है तो बाकी रात, दिन है तो आने वाली रात (सूरज क्षितिज से 6° नीचे) */
export function nightOf(ms: number, city: CityLocation): { from: number; to: number } | null {
  const find = (dir: 1 | -1, t: number) => Astronomy.SearchAltitude(Astronomy.Body.Sun, seat(city), dir, new Date(t), 1.2, -6)?.date.getTime() ?? null;
  const from = altAz('sun', ms, city).alt < -6 ? ms : find(-1, ms);
  const to = from === null ? null : find(1, from);
  return from === null || to === null ? null : { from, to };
}
export interface Tonight { key: PlanetKey; from: number; to: number; best: number; alt: number; az: number; /** पूरी रात के शुरू या अंत तक */ early: boolean; late: boolean }
/** चमक के क्रम में; क्षितिज के बहुत पास या सूरज की रोशनी में छिपे ग्रह नहीं आते */
export function tonight(ms: number, city: CityLocation): Tonight[] {
  const night = nightOf(ms, city);
  if (!night) return [];
  const step = 15 * MIN;
  return NIGHT_BODIES.flatMap((key) => {
    const seen: { t: number; alt: number; az: number }[] = [];
    const least = key === 'venus' || key === 'mercury' ? 6 : 10;
    for (let t = night.from; t <= night.to; t += step) {
      const p = altAz(key, t, city);
      if (p.alt >= least) seen.push({ t, ...p });
    }
    if (seen.length < 2) return [];
    // पतला चाँद नहीं दिखता
    if (key === 'moon' && moonPhase(seen[0].t).lit < 0.02) return [];
    const best = seen.reduce((a, b) => (b.alt > a.alt ? b : a));
    return [{ key, from: seen[0].t, to: seen.at(-1)!.t, best: best.t, alt: best.alt, az: best.az, early: seen[0].t - night.from < step, late: night.to - seen.at(-1)!.t < step, mag: Astronomy.Illumination(BODY[key]!, new Date(best.t)).mag }];
  }).sort((a, b) => a.mag - b.mag).map(({ mag: _, ...r }) => r);
}

/** उगने से डूबने तक का रास्ता, हर 20 मिनट; ms वाले दिन का */
export function dayPath(key: PlanetKey, ms: number, city: CityLocation): { t: number; v: V3 }[] {
  if (!BODY[key]) return [];
  const now = altAz(key, ms, city).alt > 0;
  const start = Astronomy.SearchRiseSet(BODY[key]!, seat(city), 1, new Date(ms), now ? -1.2 : 1.2)?.date.getTime();
  const end = start === undefined ? undefined : Astronomy.SearchRiseSet(BODY[key]!, seat(city), -1, new Date(start + MIN), 1.2)?.date.getTime();
  if (start === undefined || end === undefined) return [];
  const times = [start];
  for (let t = Math.ceil(start / (20 * MIN)) * 20 * MIN; t < end; t += 20 * MIN) times.push(t);
  times.push(end);
  return times.map((t) => {
    const { alt, az } = altAz(key, t, city);
    return { t, v: [Math.sin(az * D) * Math.cos(alt * D), Math.cos(az * D) * Math.cos(alt * D), Math.sin(alt * D)] as V3 };
  });
}

export interface Phase { /** 0 अमावस्या, 180 पूर्णिमा */ angle: number; lit: number; waxing: boolean; full: number; dark: number }
export function moonPhase(ms: number): Phase {
  const d = new Date(ms);
  const angle = Astronomy.MoonPhase(d);
  const next = (a: number) => Astronomy.SearchMoonPhase(a, d, 32)!.date.getTime();
  return { angle, lit: Astronomy.Illumination(Astronomy.Body.Moon, d).phase_fraction, waxing: angle < 180, full: next(180), dark: next(0) };
}

const AU = Astronomy.KM_PER_AU;
export interface Near { /** किलोमीटर */ far: number; lit: number; ring: number; moons: { id: 'io' | 'europa' | 'ganymede' | 'callisto'; x: number; y: number; hidden: boolean }[] }
/** दूरबीन वाली बातें: दूरी, चमका हिस्सा, शनि के छल्ले का झुकाव, बृहस्पति के चार चाँद (बृहस्पति की त्रिज्या में; x पश्चिम की ओर, y उत्तर) */
export function closeFacts(key: PlanetKey, ms: number): Near | null {
  const body = BODY[key];
  if (!body || key === 'sun') return null;
  const t = Astronomy.MakeTime(new Date(ms));
  const g = Astronomy.GeoVector(body, t, true);
  const dist = g.Length();
  const ill = Astronomy.Illumination(body, t);
  const out: Near = { far: dist * AU, lit: ill.phase_fraction, ring: ill.ring_tilt ?? 0, moons: [] };
  if (key !== 'jupiter') return out;
  const e: V3 = [g.x / dist, g.y / dist, g.z / dist];
  const flat = Math.hypot(e[0], e[1]);
  const east: V3 = [-e[1] / flat, e[0] / flat, 0];
  const north: V3 = [-e[2] * east[1], e[2] * east[0], e[0] * east[1] - e[1] * east[0]];
  // बृहस्पति से रोशनी जब चली थी, चाँद तब की जगह पर दिखते हैं
  const m = Astronomy.JupiterMoons(t.AddDays(-dist / Astronomy.C_AUDAY));
  for (const id of ['io', 'europa', 'ganymede', 'callisto'] as const) {
    const q: V3 = [m[id].x, m[id].y, m[id].z];
    const by = (a: V3) => ((q[0] * a[0] + q[1] * a[1] + q[2] * a[2]) * AU) / 71492;
    const [x, y, deep] = [-by(east), by(north), by(e)];
    out.moons.push({ id, x, y, hidden: deep > 0 && Math.hypot(x, y) < 1 });
  }
  return out;
}

export interface Eclipse { kind: 'sun' | 'moon'; type: 'partial' | 'annular' | 'total'; start: number; peak: number; end: number; /** 0..1 कितना ढकेगा */ cover: number; upAt: { start: boolean; peak: boolean; end: boolean } }
/** आपके शहर से दिखने वाले अगले ग्रहण; उपच्छाया वाले चंद्र ग्रहण नहीं, वे आँख से पता नहीं चलते */
export function nextEclipses(ms: number, city: CityLocation, count = 3): Eclipse[] {
  const o = seat(city);
  const out: Eclipse[] = [];
  const up = (key: PlanetKey, t: number) => altAz(key, t, city).alt > 0;
  const limit = ms + 12 * 365.25 * 86400000;
  let s = Astronomy.SearchLocalSolarEclipse(new Date(ms), o);
  for (let n = 0; n < count && s.peak.time.date.getTime() < limit; n++) {
    const [start, peak, end] = [s.partial_begin, s.peak, s.partial_end].map((e) => e.time.date.getTime());
    out.push({ kind: 'sun', type: s.kind as Eclipse['type'], start, peak, end, cover: s.obscuration, upAt: { start: up('sun', start), peak: up('sun', peak), end: up('sun', end) } });
    s = Astronomy.NextLocalSolarEclipse(s.peak.time, o);
  }
  let l = Astronomy.SearchLunarEclipse(new Date(ms));
  for (let n = 0; n < count && l.peak.date.getTime() < limit; l = Astronomy.NextLunarEclipse(l.peak)) {
    if (l.kind === Astronomy.EclipseKind.Penumbral) continue;
    const peak = l.peak.date.getTime();
    const [start, end] = [peak - l.sd_partial * MIN, peak + l.sd_partial * MIN];
    const upAt = { start: up('moon', start), peak: up('moon', peak), end: up('moon', end) };
    if (!upAt.start && !upAt.peak && !upAt.end) continue;
    out.push({ kind: 'moon', type: l.kind as Eclipse['type'], start, peak, end, cover: l.obscuration, upAt });
    n++;
  }
  return out.sort((a, b) => a.peak - b.peak).slice(0, count);
}
/** ग्रहण का एक पल, अंशों में। सूर्य ग्रहण: सूरज बीच में, चाँद x, y पर। चंद्र ग्रहण: पृथ्वी की छाया बीच में, चाँद x, y पर। x दाईं ओर, y ऊपर */
export function eclipseAt(kind: 'sun' | 'moon', ms: number, city: CityLocation): { x: number; y: number; moon: number; sun: number; umbra: number; penumbra: number } {
  const t = Astronomy.MakeTime(new Date(ms));
  const size = (km: number, far: number) => Math.asin(km / (far * AU)) / D;
  if (kind === 'sun') {
    const [s, m] = [Astronomy.Body.Sun, Astronomy.Body.Moon].map((b) => Astronomy.Equator(b, t, seat(city), true, true));
    const dx = ((((m.ra - s.ra) * 15 + 540) % 360) - 180) * Math.cos(s.dec * D);
    return { x: -dx, y: m.dec - s.dec, moon: size(1737.4, m.dist), sun: size(695700, s.dist), umbra: 0, penumbra: 0 };
  }
  const g = Astronomy.EquatorFromVector(Astronomy.GeoVector(Astronomy.Body.Moon, t, true));
  const s = Astronomy.EquatorFromVector(Astronomy.GeoVector(Astronomy.Body.Sun, t, true));
  const [pm, ps, ss] = [size(6378.1, g.dist), size(6378.1, s.dist), size(695700, s.dist)];
  const dx = ((((g.ra - s.ra - 12) * 15 + 900) % 360) - 180) * Math.cos(g.dec * D);
  // वायुमंडल से छाया लगभग 2% बड़ी
  return { x: -dx, y: g.dec + s.dec, moon: size(1737.4, g.dist), sun: ss, umbra: 1.02 * (pm + ps - ss), penumbra: 1.02 * (pm + ps + ss) };
}
/** सूचना: जिस रात ग्रह अँधेरे में उगे, उससे 10 मिनट पहले; पहले से ऊपर हो तो अँधेरा होते ही */
export function planetCalls(key: PlanetKey, ms: number, city: CityLocation, days: number): { at: number; kind: 'rise' | 'up'; az: number }[] {
  const out: { at: number; kind: 'rise' | 'up'; az: number }[] = [];
  let t = ms;
  for (let i = 0; i < days; i++) {
    const night = nightOf(t, city);
    if (!night) break;
    const first = altAz(key, night.from, city);
    // चल रही रात का शुरू निकल चुका है
    if (first.alt > 10) { if (night.from > ms) out.push({ at: night.from, kind: 'up', az: first.az }); }
    else {
      const rise = riseAndSet(key, night.from, city)?.rise;
      if (rise && rise < night.to - 30 * MIN && rise - 10 * MIN > ms) out.push({ at: rise - 10 * MIN, kind: 'rise', az: altAz(key, rise, city).az });
    }
    t = night.to + 60 * MIN;
  }
  return out;
}
