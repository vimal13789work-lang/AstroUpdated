/** 3D राशि चक्र की ज्यामिति: ऊपर (उत्तर) से देखने पर भोगांश घड़ी की उलटी दिशा में बढ़ता है */
import type { V3 } from './pointSky';
import type { ToEcliptic } from './phoneToEcliptic';
import type { PlanetKey } from './vedicKundali';

const D = Math.PI / 180;
export const DIAL = { cx: 195, cy: 160, tilt: 0.84, outer: 184, inner: 140 } as const;
/** front = वह भोगांश जो सबसे आगे (नीचे) है */
export function dialPoint(lon: number, radius: number, front: number): [number, number] {
  const a = (90 - (lon - front)) * D;
  return [DIAL.cx + radius * Math.cos(a), DIAL.cy + radius * DIAL.tilt * Math.sin(a)];
}
/** पास के ग्रह एक-दूसरे पर न चढ़ें: घेरा बदले, ज़रूरत हो तो अपनी ही राशि के अंदर थोड़ा सरके */
export function seatPlanets(planets: readonly { key: PlanetKey; lon: number }[]): Record<PlanetKey, { lon: number; radius: number }> {
  const out = {} as Record<PlanetKey, { lon: number; radius: number }>;
  const xy = (lon: number, radius: number) => [radius * Math.cos(lon * D), radius * Math.sin(lon * D)];
  // पहले एक-एक करके बैठाएँ, फिर भीड़ वाली राशि में तीन बार और सँवारें
  for (let round = 0; round < 4; round++)
    for (const p of [...planets].sort((a, b) => a.lon - b.lon)) {
      const start = Math.floor(p.lon / 30) * 30;
      const others = planets.filter((q) => q.key !== p.key && out[q.key]).map((q) => xy(out[q.key].lon, out[q.key].radius));
      let best = { cost: Infinity, lon: p.lon, radius: 106 };
      for (const [ri, radius] of [106, 75, 46].entries())
        for (const shift of [0, 4, -4, 8, -8, 13, -13, 18, -18, 23, -23]) {
          const lon = p.lon + shift;
          if (shift !== 0 && (lon < start + 3 || lon > start + 27)) continue;
          const [x, y] = xy(lon, radius);
          const cost = others.reduce((s, [u, v]) => s + Math.max(0, 36 - Math.hypot(u - x, v - y)) ** 2 * 0.3, 0) + Math.abs(shift) * 0.5 + ri * 3;
          if (cost < best.cost) best = { cost, lon, radius };
        }
      out[p.key] = { lon: best.lon, radius: best.radius };
    }
  return out;
}
/** नाम कहाँ लिखें: ऊपर, दाएँ, बाएँ या नीचे, जहाँ सबसे कम टकराए */
export interface Ball { id: string; x: number; y: number; r: number; w: number }
export function placeNames(balls: readonly Ball[], taken: readonly [number, number, number, number][] = []): Record<string, [number, number]> {
  const boxes: [number, number, number, number][] = [...taken];
  const over = (a: [number, number, number, number], b: [number, number, number, number]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const out: Record<string, [number, number]> = {};
  for (const b of balls) {
    let best = { cost: Infinity, x: b.x, y: b.y, box: [0, 0, 0, 0] as [number, number, number, number] };
    const side = b.r + 5 + b.w / 2;
    for (const [i, [x, y]] of ([[b.x, b.y - b.r - 5], [b.x + side, b.y + 5], [b.x - side, b.y + 5], [b.x, b.y + b.r + 16]] as [number, number][]).entries()) {
      const box: [number, number, number, number] = [x - b.w / 2, y - 13, x + b.w / 2, y + 3];
      const cost = i * 6 + boxes.reduce((s, o) => s + over(box, o), 0) + balls.reduce((s, o) => s + (o === b ? 0 : over(box, [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r])), 0);
      if (cost < best.cost) best = { cost, x, y, box };
    }
    boxes.push(best.box);
    out[b.id] = [best.x, best.y];
  }
  return out;
}
/** skyToEcliptic का उलटा: निरयण भोगांश और अक्षांश से असली आसमान की दिशा */
export function eclipticToSky(to: ToEcliptic): (lon: number, lat: number) => V3 {
  const [e, n, u] = [to([1, 0, 0]), to([0, 1, 0]), to([0, 0, 1])];
  return (lon, lat) => {
    const p: V3 = [Math.cos(lon * D) * Math.cos(lat * D), Math.sin(lon * D) * Math.cos(lat * D), Math.sin(lat * D)];
    const dot = (a: V3) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
    return [dot(e), dot(n), dot(u)];
  };
}
export const heightWord = (alt: number, isEn: boolean): string => {
  const i = alt < 10 ? 0 : alt < 35 ? 1 : alt < 65 ? 2 : 3;
  return [['ज़मीन से ज़रा ऊपर', 'just above the ground'], ['थोड़ी ऊँचाई पर', 'fairly low'], ['काफ़ी ऊपर', 'high up'], ['लगभग सिर के ऊपर', 'almost overhead']][i][isEn ? 1 : 0];
};
