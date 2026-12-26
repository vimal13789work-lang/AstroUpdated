/** 3D राशि चक्र की ज्यामिति: ऊपर (उत्तर) से देखने पर भोगांश घड़ी की उलटी दिशा में बढ़ता है */
import type { V3 } from './pointSky';
import type { ToEcliptic } from './phoneToEcliptic';
import type { PlanetKey } from './vedicKundali';

const D = Math.PI / 180;
export const DIAL = { cx: 195, cy: 186, tilt: 0.95, rim: 167, outer: 137, inner: 104 } as const;
/** 27 नक्षत्र, हर एक 13°20′; राशियों की तरह इनकी जगह भी स्थिर है */
export const NAK_SPAN = 360 / 27;
export const nakshatraAt = (lon: number): { index: number; pada: number } => {
  const at = (((lon % 360) + 360) % 360) / NAK_SPAN;
  return { index: Math.floor(at) % 27, pada: Math.floor((at % 1) * 4) + 1 };
};
/** छोटे नाम, पंचांग वाले; पूरा नाम छूने पर */
export const NAK_SHORT_HI = ['अश्वि', 'भरणी', 'कृत्ति', 'रोहि', 'मृग', 'आर्द्रा', 'पुन', 'पुष्य', 'आश्ले', 'मघा', 'पूफा', 'उफा', 'हस्त', 'चित्रा', 'स्वाति', 'विशा', 'अनु', 'ज्ये', 'मूल', 'पूषा', 'उषा', 'श्रवण', 'धनि', 'शत', 'पूभा', 'उभा', 'रेवती'] as const;
export const NAK_SHORT_EN = ['Ashw', 'Bhar', 'Krit', 'Rohi', 'Mrig', 'Ardr', 'Puna', 'Push', 'Ashl', 'Magh', 'PPha', 'UPha', 'Hast', 'Chit', 'Swat', 'Vish', 'Anur', 'Jyes', 'Mula', 'PAsh', 'UAsh', 'Shra', 'Dhan', 'Shat', 'PBha', 'UBha', 'Reva'] as const;
/** front = वह भोगांश जो सबसे आगे (नीचे) है */
export function dialPoint(lon: number, radius: number, front: number): [number, number] {
  const a = (90 - (lon - front)) * D;
  return [DIAL.cx + radius * Math.cos(a), DIAL.cy + radius * DIAL.tilt * Math.sin(a)];
}
/** ग्रह हमेशा अपने असली अंश पर; पास के ग्रह सिर्फ़ अंदर-बाहर के घेरे से अलग होते हैं */
export function seatPlanets(planets: readonly { key: PlanetKey; lon: number }[]): Record<PlanetKey, number> {
  const out = {} as Record<PlanetKey, number>;
  const xy = (lon: number, r: number) => [r * Math.cos(lon * D), r * Math.sin(lon * D)];
  for (let round = 0; round < 4; round++)
    for (const p of [...planets].sort((a, b) => a.lon - b.lon)) {
      const others = planets.filter((q) => q.key !== p.key && out[q.key]).map((q) => xy(q.lon, out[q.key]));
      let best = { cost: Infinity, r: 86 };
      for (const [i, r] of [86, 79, 72, 65, 57, 49, 41, 33].entries()) {
        const [x, y] = xy(p.lon, r);
        const cost = others.reduce((s, [u, v]) => s + Math.max(0, 30 - Math.hypot(u - x, v - y)) ** 2, 0) + i * 2;
        if (cost < best.cost) best = { cost, r };
      }
      out[p.key] = best.r;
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
