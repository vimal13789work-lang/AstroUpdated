/** My Universe का गणित: असली तारे, फ़ोन की नज़र और पर्दे पर जगह। दिशाएँ: पूर्व x, उत्तर y, ऊपर z */
import * as Astronomy from 'astronomy-engine';
import bright from '../data/brightStars.json';
import nakStars from '../data/nakshatraStars.json';
import type { CityLocation } from '../data/indianCities';
import type { V3, View } from './pointSky';
import type { PlanetKey } from './vedicKundali';

const D = Math.PI / 180;
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const equatorial = (raDeg: number, decDeg: number): V3 => [Math.cos(decDeg * D) * Math.cos(raDeg * D), Math.cos(decDeg * D) * Math.sin(raDeg * D), Math.sin(decDeg * D)];

/** चमक के क्रम में: x, y, z (J2000), चमक, रंग 0 नीला से 4 नारंगी */
export const STARS: Float32Array = (() => {
  const raw = bright.stars;
  const out = new Float32Array((raw.length / 4) * 5);
  for (let i = 0, j = 0; i < raw.length; i += 4, j += 5) {
    const v = equatorial(raw[i] / 100, raw[i + 1] / 100);
    const bv = raw[i + 3] / 10;
    out.set([v[0], v[1], v[2], raw[i + 2] / 10, bv < 0 ? 0 : bv < 0.4 ? 1 : bv < 0.9 ? 2 : bv < 1.3 ? 3 : 4], j);
  }
  return out;
})();
export const NAK_STARS: V3[][] = (nakStars as number[][][]).map((list) => list.map(([ra, de]) => equatorial(ra, de)));

/** J2000 से आसमान तक: पंक्तियाँ पूर्व, उत्तर, ऊपर */
export type SkyMatrix = readonly [V3, V3, V3];
export function starsToSky(ms: number, lat: number, lon: number): SkyMatrix {
  const { rot: m } = Astronomy.Rotation_EQJ_HOR(Astronomy.MakeTime(new Date(ms)), new Astronomy.Observer(lat, lon, 0));
  return [[-m[0][1], -m[1][1], -m[2][1]], [m[0][0], m[1][0], m[2][0]], [m[0][2], m[1][2], m[2][2]]];
}
export const turnBy = (m: SkyMatrix, v: V3): V3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

/** पर्दा: गोल प्रक्षेप (stereographic), ताकि पूरा गोला भी बिना टूटे दिखे */
/** mid = बीच का बिंदु ऊँचाई में कहाँ (0.5 ठीक बीच) */
export interface Lens { view: View; w: number; h: number; fov: number; mid?: number }
export const lensScale = (l: Lens): number => Math.min(l.w, l.h) / 2 / Math.tan((Math.min(300, l.fov) / 4) * D);
/** [x, y, गहराई]; गहराई -1 = ठीक पीछे */
export function place(l: Lens, k: number, p: V3): [number, number, number] {
  const depth = dot(p, l.view.look);
  const q = k / Math.max(1e-4, 1 + depth);
  return [l.w / 2 + dot(p, l.view.right) * q, l.h * (l.mid ?? 0.5) - dot(p, l.view.up) * q, depth];
}
/** पर्दे के बिंदु से आसमान की दिशा; place का उलटा */
export function pick(l: Lens, x: number, y: number): V3 {
  const k = lensScale(l);
  const [a, b] = [(x - l.w / 2) / k, (l.h * (l.mid ?? 0.5) - y) / k];
  const s = 1 + a * a + b * b;
  const { right, up, look } = l.view;
  const [r, u, d] = [(2 * a) / s, (2 * b) / s, (2 - s) / s];
  return [right[0] * r + up[0] * u + look[0] * d, right[1] * r + up[1] * u + look[1] * d, right[2] * r + up[2] * u + look[2] * d];
}

/** उत्तर से घुमाव ठीक करना */
export function yawView(v: View, deg: number): View {
  if (!deg) return v;
  const [s, c] = [Math.sin(deg * D), Math.cos(deg * D)];
  const t = (p: V3): V3 => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2]];
  return { right: t(v.right), up: t(v.up), look: t(v.look) };
}
/** हाथ के कंपन को नरम करना; दूरी (अंश) भी लौटाता है ताकि रुकने पर बैटरी न लगे */
export function easeView(from: View, to: View, k: number): { view: View; gap: number } {
  const gap = Math.acos(Math.min(1, dot(from.look, to.look))) / D + Math.acos(Math.min(1, dot(from.up, to.up))) / D;
  if (gap < 0.02 || k >= 1) return { view: to, gap: 0 };
  const mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  // ठीक उलटी दिशाओं के बीच मिलाने पर बीच में शून्य आता है; तब सीधे पहुँचें
  if (dot(from.look, to.look) < -0.98) return { view: to, gap: 0 };
  const look = norm(mix(from.look, to.look));
  const right = norm(cross(look, mix(from.up, to.up)));
  return { view: { look, right, up: cross(right, look) }, gap };
}

const BODY: Partial<Record<PlanetKey, Astronomy.Body>> = { sun: Astronomy.Body.Sun, moon: Astronomy.Body.Moon, mars: Astronomy.Body.Mars, mercury: Astronomy.Body.Mercury, jupiter: Astronomy.Body.Jupiter, venus: Astronomy.Body.Venus, saturn: Astronomy.Body.Saturn };
/** अगला उगना और डूबना; छाया ग्रहों का नहीं */
export function riseAndSet(key: PlanetKey, ms: number, city: CityLocation): { rise: number | null; set: number | null } | null {
  const body = BODY[key];
  if (!body) return null;
  const at = (dir: 1 | -1) => Astronomy.SearchRiseSet(body, new Astronomy.Observer(city.lat, city.lon, 0), dir, new Date(ms), 2)?.date.getTime() ?? null;
  return { rise: at(1), set: at(-1) };
}
