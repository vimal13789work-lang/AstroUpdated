/** एक तस्वीर: काला आसमान, असली तारे, नक्षत्र, राशि पट्टी, ग्रह, ज़मीन और जाली */
import type { V3 } from '../../lib/pointSky';
import { dirWord, skyVector } from '../../lib/pointSky';
import { NAK_STARS, STARS, dot, equatorial, lensScale, place, turnBy, type Lens, type SkyMatrix } from '../../lib/universe';
import type { PlanetKey } from '../../lib/vedicKundali';
import { PLANET_COLOR } from '../sky/planetLook';
import { NAK_SYMBOLS } from './symbols';
import type { Power, Trace, WhatId } from './layers';
import { GROUPS, RISHI, THINGS, thing } from './things';

export type LayerId = 'grid' | 'naks' | 'ground' | 'light' | 'names' | 'red' | 'mark' | 'auto' | 'me' | 'house' | 'panch' | 'lines' | 'stars' | 'year' | 'planets' | 'rashi';
export type Layers = Record<LayerId, boolean>;
export type Pick = { kind: 'planet'; key: PlanetKey } | { kind: 'nak'; i: number } | { kind: 'rashi'; i: number } | { kind: 'thing'; id: string };
export interface SkyBody { key: PlanetKey; name: string; v: V3; lon: number; lat: number }
export interface Scene {
  m: SkyMatrix;
  /** निरयण भोगांश, अक्षांश से आसमान */
  ecl: (lon: number, lat: number) => V3;
  bodies: SkyBody[];
  sunAlt: number;
  /** यूरेनस और नेपच्यून */
  far: { id: string; v: V3 }[];
  nakNames: readonly string[];
  rashiNames: readonly string[];
  birthNak: number | null;
  isEn: boolean;
  num: (s: string) => string;
}
export interface Mark { /** पास-पास के कई ग्रह, एक निशान में */ group?: Pick[]; pick: Pick; x: number; y: number; r: number }

const D = Math.PI / 180;
const FONT = '"Anek Devanagari Variable", "Anek Devanagari", system-ui, sans-serif';
const TINT = ['#B9CEFF', '#E6EDFF', '#FFFBF2', '#FFE3B4', '#FFC891'];
const PATHS = typeof Path2D === 'undefined' ? [] : NAK_SYMBOLS.map((s) => new Path2D(s.d));

/** चमक की बूँद एक बार बनती है, फिर सिर्फ़ चिपकती है */
const glows = new Map<string, HTMLCanvasElement>();
function glow(color: string): HTMLCanvasElement {
  let c = glows.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, color);
    g.addColorStop(0.25, `${color}66`);
    g.addColorStop(1, `${color}00`);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    glows.set(color, c);
  }
  return c;
}

/** किनारी वाले अक्षर हर फ़्रेम में बनाना महँगा है, इसलिए एक बार बनाकर रखे जाते हैं */
const labels = new Map<string, { c: HTMLCanvasElement; w: number }>();
export const forgetLabels = () => labels.clear();
function label(t: string, size: number, color: string, weight: number, dpr: number): { c: HTMLCanvasElement; w: number } {
  const id = `${t}|${size}|${color}|${weight}|${dpr}`;
  let hit = labels.get(id);
  if (!hit) {
    if (labels.size > 400) labels.clear();
    const c = document.createElement('canvas');
    const x = c.getContext('2d')!;
    const font = `${weight} ${size}px ${FONT}`;
    x.font = font;
    const w = x.measureText(t).width;
    c.width = Math.ceil((w + 8) * dpr);
    c.height = Math.ceil(size * 1.95 * dpr);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.font = font;
    x.lineWidth = 4;
    x.lineJoin = 'round';
    x.strokeStyle = 'rgba(4,7,20,.85)';
    x.strokeText(t, 4, size * 1.3);
    x.fillStyle = color;
    x.fillText(t, 4, size * 1.3);
    hit = { c, w };
    labels.set(id, hit);
  }
  return hit;
}

/** आकाशगंगा: असली तल पर नरम बादल, केंद्र की ओर घनी और गरम */
const MILKY: { v: V3; r: number; a: number; warm: boolean }[] = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = equatorial(192.86, 27.13);
  const c = equatorial(266.4, -28.94);
  const q: V3 = [n[1] * c[2] - n[2] * c[1], n[2] * c[0] - n[0] * c[2], n[0] * c[1] - n[1] * c[0]];
  return Array.from({ length: 210 }, () => {
    const l = rnd() * Math.PI * 2;
    const b = (rnd() + rnd() + rnd() - 1.5) * 0.17;
    const near = (1 + Math.cos(l)) / 2;
    const [cl, sl, cb, sb] = [Math.cos(l), Math.sin(l), Math.cos(b), Math.sin(b)];
    return { v: [0, 1, 2].map((i) => cb * (cl * c[i] + sl * q[i]) + sb * n[i]) as unknown as V3, r: 0.13 + rnd() * 0.14, a: 0.05 + 0.08 * near, warm: near > 0.8 && rnd() > 0.45 };
  });
})();

/** अपना बनाया क्षितिज: टीले, पेड़ और तीन मंदिर; हर आधे अंश पर ऊँचाई */
export const SKYLINE: Float32Array = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = Array.from({ length: 44 }, () => [rnd() * 360, 1.6 + rnd() * 3.6, 1.4 + rnd() * 2.6]);
  const out = new Float32Array(1440);
  for (let i = 0; i < 1440; i++) {
    const a = i / 4;
    let h = 0.9 + 0.5 * Math.sin(a * D * 5) + 0.3 * Math.sin(a * D * 13 + 1);
    const gap = (t: number) => Math.abs(((a - t + 540) % 360) - 180);
    for (const [t, w, e] of trees) if (gap(t) < w) h = Math.max(h, 0.8 + e * Math.sqrt(1 - (gap(t) / w) ** 2) + 0.18 * Math.sin(i * 2.3) + 0.12 * Math.sin(i * 5.1));
    for (const [t, e] of [[104, 6.5], [256, 6], [24, 6]]) {
      const d = gap(t);
      if (d < 2.2) h = Math.max(h, d < 0.13 ? e + 1.4 : (e - 1) * (1 - (d / 2.2) ** 1.5) + 1.2);
      else if (d < 4.2) h = Math.max(h, 2.2);
    }
    out[i] = h;
  }
  return out;
})();
export const skylineAt = (az: number): number => SKYLINE[Math.round((((az % 360) + 360) % 360) * 4) % 1440];

/** एक रेखा: सूरज का रास्ता, ग्रह की चाल, तिथि का कोण */
export interface Way { pts: V3[]; color: string; w: number; dash?: number[]; /** ज़मीन के ऊपर भी दिखे */ over?: boolean; /** छूने पर इसी का मतलब */ what?: WhatId; layer?: LayerId; text?: { v: V3; t: string }[] }
export interface Mine {
  /** जन्म के ग्रह, खोखले गोले */
  natal: { key: PlanetKey; name: string; lon: number }[];
  /** अभी उगता अंश और उसका नाम */
  lagna: { lon: number; name: string } | null;
  /** भाव 1 की राशि और नाम; null = भाव न दिखें */
  houses: { first: number; name: (n: number) => string } | null;
  /** चल रही दशा वाले ग्रह: ग्रह और छोटा नाम */
  rings: { key: PlanetKey; text: string; color: string; layer: 'me' | 'panch' }[];
  hits: { now: PlanetKey; natal: PlanetKey }[];
  /** राशि चक्र पर रंगीन टुकड़े (चंद्रबल-ताराबल, संक्रांति) */
  arcs: { from: number; to: number; color: string }[];
  /** सूरज की चमक में छिपे: फीके */
  hidden: PlanetKey[];
  ways: Way[];
  /** उल्का का केंद्र (J2000) */
  radiant: V3 | null;
}
export interface DrawOptions { /** परत का गाढ़ापन 0..1 */ power?: Power; /** अभी चालू हुई परत पल भर अकेली चमके */ only?: LayerId | null; /** बड़े चित्र, कम नाम */ kids?: boolean; /** छूने लायक रेखाएँ यहाँ लौटती हैं */ trace?: Trace[]; mine?: Mine; /** 0 शहर, 1 कस्बा, 2 गाँव */ dark?: 0 | 1 | 2; /** बड़े अक्षर */ big?: boolean; /** टिमटिमाने वाले तारे यहाँ लौटते हैं */ spark?: { x: number; y: number; r: number; c: string }[]; lens: Lens; dpr: number; scene: Scene; layers: Layers; picked: Pick | null; looks: number[]; dome: boolean; black: boolean; /** ऊपर जिसका नाम लिखा है: उसी पर तीर और रोशनी */ front?: Pick | null; /** धीमे फ़ोन पर हल्का चित्र */ light?: boolean; /** पीछे कैमरा है: पृष्ठभूमि खाली छोड़ें */ clear?: boolean; /** चुने ग्रह का उगने से डूबने तक का रास्ता */ path?: { v: V3; text: string }[]; /** क्विज़: यही नक्षत्र चमके, कोई नाम नहीं */ ask?: Pick | null; /** जहाँ बटन हैं, वहाँ नाम न लिखें */ avoid?: [number, number, number, number][] }

export function drawSky(x: CanvasRenderingContext2D, o: DrawOptions): Mark[] {
  const { lens: l, scene: s, layers, picked, dome } = o;
  const k = lensScale(l);
  const { w, h } = l;
  const mine = o.mine;
  const askNak = o.ask?.kind === 'nak' ? o.ask.i : null;
  const dark = o.dark ?? 2;
  const { right: R, up: U, look: L } = l.view;
  const marks: Mark[] = [];
  /** बड़ी स्क्रीन पर अक्षर और ग्रह भी थोड़े बड़े */
  const roomy = (Math.min(w, h) > 1000 ? 1.3 : Math.min(w, h) > 640 ? 1.15 : 1) * (o.big ? 1.25 : 1);
  const fig = o.kids ? 1.6 : 1;
  const midY = h * (l.mid ?? 0.5);
  const edge = 40;
  const inside = (p: readonly number[], m = edge) => p[0] > -m && p[0] < w + m && p[1] > -m && p[1] < h + m && p[2] > -0.985;
  const at = (v: V3) => place(l, k, v);
  const day = layers.light && !o.clear ? Math.max(0, Math.min(1, (s.sunAlt + 12) / 18)) : 0;

  x.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';
  if (o.clear) x.clearRect(0, 0, w, h);
  else {
    x.fillStyle = o.black ? '#000000' : '#070A18';
    x.fillRect(0, 0, w, h);
  }
  if (day > 0) {
    // ऊपर, बीच और क्षितिज का रंग सूरज की ऊँचाई से: गहरा नीला, बैंगनी-नारंगी, फिर दिन का नीला
    const rows: [number, number[], number[], number[]][] = [[-12, [6, 9, 28], [16, 22, 58], [40, 36, 74]], [-6, [14, 24, 66], [52, 50, 108], [178, 92, 78]], [0, [38, 70, 138], [138, 128, 158], [255, 158, 88]], [8, [30, 98, 186], [96, 156, 214], [226, 206, 172]], [20, [22, 92, 188], [74, 148, 220], [160, 205, 240]]];
    const alt = Math.max(-12, Math.min(20, s.sunAlt));
    const j = Math.max(1, rows.findIndex((q) => q[0] >= alt));
    const f = (alt - rows[j - 1][0]) / (rows[j][0] - rows[j - 1][0]);
    const tint = (c: 1 | 2 | 3) => `rgb(${[0, 1, 2].map((i) => Math.round(rows[j - 1][c][i] + (rows[j][c][i] - rows[j - 1][c][i]) * f)).join(',')})`;
    x.globalAlpha = Math.min(1, day * 1.6);
    const mid = Math.asin(Math.max(-1, Math.min(1, L[2]))) / D;
    // क्षितिज पर्दे पर जहाँ है, गरम रंग वहीं
    const floor = dome ? h : Math.max(h * 0.25, Math.min(h * 2.4, midY + (mid / Math.max(20, l.fov)) * Math.min(w, h)));
    const g = x.createLinearGradient(0, floor - Math.max(h, floor), 0, floor);
    g.addColorStop(0, tint(1));
    g.addColorStop(0.62, tint(2));
    g.addColorStop(1, tint(3));
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    const sun = s.bodies.find((b) => b.key === 'sun')!.v;
    const p = at(sun);
    if (p[2] > -0.6 && s.sunAlt < 12) {
      const r2 = Math.min(w, h) * 0.9;
      const near = Math.max(0, 1 - Math.abs(s.sunAlt + 1) / 13);
      const q = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r2);
      q.addColorStop(0, `rgba(255,190,110,${0.75 * near})`);
      q.addColorStop(0.4, `rgba(255,120,80,${0.35 * near})`);
      q.addColorStop(1, 'rgba(255,110,90,0)');
      x.fillStyle = q;
      x.fillRect(0, 0, w, h);
    }
    x.globalAlpha = 1;
  }

  /* ---- आकाशगंगा और तारे ---- */
  const night = 1 - day * 0.92;
  x.globalCompositeOperation = 'lighter';
  if (!o.light && !o.clear && dark > 0) for (const b of MILKY) {
    const v = turnBy(s.m, b.v);
    if (layers.ground && v[2] < -0.1) continue;
    const p = at(v);
    const r = (b.r * k * 2) / (1 + Math.max(-0.9, p[2])) ;
    if (!inside(p, r)) continue;
    x.globalAlpha = b.a * night * (dark === 1 ? 0.4 : 1);
    x.drawImage(glow(b.warm ? '#B08A5A' : '#5E7FD0'), p[0] - r, p[1] - r, r * 2, r * 2);
  }
  const [m0, m1, m2] = s.m;
  // एक ही मैट्रिक्स: J2000 से सीधे पर्दे के अक्ष
  const row = (a: V3): V3 => [a[0] * m0[0] + a[1] * m1[0] + a[2] * m2[0], a[0] * m0[1] + a[1] * m1[1] + a[2] * m2[1], a[0] * m0[2] + a[1] * m1[2] + a[2] * m2[2]];
  const [r0, u0, l0] = [row(R), row(U), row(L)];
  const faintest = Math.min([3.4, 4.9, 6.5][dark], l.fov > 130 ? 4.7 : l.fov > 90 ? 5.3 : 6.5);
  const size = l.fov > 130 ? 0.6 : l.fov < 35 ? 1.25 : 1;
  for (let i = 0; i < STARS.length; i += 5) {
    const mag = STARS[i + 3];
    if (mag > faintest) break;
    const [a, b, c] = [STARS[i], STARS[i + 1], STARS[i + 2]];
    if (layers.ground && m2[0] * a + m2[1] * b + m2[2] * c < 0) continue;
    const depth = l0[0] * a + l0[1] * b + l0[2] * c;
    if (depth < -0.9) continue;
    const q = k / (1 + depth);
    const px = w / 2 + (r0[0] * a + r0[1] * b + r0[2] * c) * q;
    if (px < -8 || px > w + 8) continue;
    const py = midY - (u0[0] * a + u0[1] * b + u0[2] * c) * q;
    if (py < -8 || py > h + 8) continue;
    const color = TINT[STARS[i + 4]];
    const r = Math.max(0.45, (3.2 - mag * 0.5) * size * roomy);
    if (mag < 2.8) {
      x.globalAlpha = 0.55 * night;
      x.drawImage(glow(color), px - r * 4.5, py - r * 4.5, r * 9, r * 9);
      if (o.spark && day < 0.4 && o.spark.length < 90) o.spark.push({ x: px, y: py, r, c: color });
    }
    x.globalAlpha = (mag > 4.8 ? 0.5 : mag > 3.8 ? 0.75 : 1) * night;
    x.fillStyle = color;
    if (r < 0.9) x.fillRect(px - r, py - r, r * 2, r * 2);
    else { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';

  /* ---- परत का गाढ़ापन, चुनी चीज़ के अलावा बाकी हल्का, और रेखाओं की पहचान ---- */
  let mul = 1;
  let rank = 5;
  let tag: WhatId | null = null;
  const alpha = (v: number) => { x.globalAlpha = v * mul; };
  const RANK: Partial<Record<LayerId, number>> = { planets: 1, me: 2, panch: 2, rashi: 3, house: 3, naks: 4, stars: 5, year: 5, lines: 6, grid: 7 };
  const use = (id: LayerId | null, what: WhatId | null = null, on = false) => {
    mul = ((id && o.power?.[id]) ?? 1) * (o.only && o.only !== id ? 0.18 : 1) * (picked && !on ? 0.4 : 1);
    rank = on ? 0 : id ? RANK[id] ?? 5 : 1;
    tag = what;
    alpha(1);
  };
  const jobs: { f: () => boolean | void; mul: number; rank: number; d: number }[] = [];
  /** नाम बाद में लिखे जाते हैं: ज़रूरी और बीच वाले पहले */
  const later = { push: (f: () => boolean | void, p?: readonly number[]) => { jobs.push({ f, mul, rank, d: p ? Math.hypot(p[0] - w / 2, p[1] - midY) : 0 }); } };

  /** टूटे बिना रेखा: पर्दे से बहुत दूर के टुकड़े छोड़कर */
  const line = (n: number, f: (i: number) => V3) => {
    x.beginPath();
    let pen = false;
    let run: [number, number][] = [];
    const keep = () => { if (tag && o.trace && run.length) o.trace.push({ what: tag, pts: run }); run = []; };
    for (let i = 0; i <= n; i++) {
      const v = f(i);
      const p = at(v);
      if (p[2] < -0.93) { pen = false; keep(); continue; }
      if (layers.ground && v[2] < -0.02) keep(); else run.push([p[0], p[1]]);
      if (pen) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]);
      pen = true;
    }
    keep();
    x.stroke();
  };
  const spot = (what: WhatId, p: readonly number[]) => { o.trace?.push({ what, pts: [[p[0], p[1]]] }); };
  const boxes: [number, number, number, number][] = [...(o.avoid ?? [])];
  const write = (t: string, px: number, py: number, base: number, color: string, weight = 600, must = false): boolean => {
    const px2 = Math.round(base * roomy);
    const im = label(t, px2, color, weight, o.dpr);
    const half = im.w / 2 + 3;
    if (px + half < 4 || px - half > w - 4) return false;
    const cx = Math.max(half + 2, Math.min(w - half - 2, px));
    for (const [dx, dy] of [[0, 0], [0, -px2 - 3], [0, px2 + 4], [half + 26, -8], [-half - 26, -8], [0, -2 * px2 - 6], [0, 2 * px2 + 8], ...(must ? [[0, -52], [0, 58], [half + 34, -34], [-half - 34, -34], [half + 34, 40], [-half - 34, 40], [half + 60, -64], [-half - 60, -64], [half + 60, 70], [-half - 60, 70], [0, -84], [0, 92]] : [])]) {
      const b: [number, number, number, number] = [cx + dx - half, py + dy - px2, cx + dx + half, py + dy + 5];
      if (b[0] < 0 || b[2] > w || boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
      boxes.push(b);
      // दूर लिखा नाम पतली रेखा से जुड़ा रहे
      if (Math.hypot(dx, dy) > 44) { x.strokeStyle = color; x.lineWidth = 1; const a = x.globalAlpha; x.globalAlpha = a * 0.6; x.beginPath(); x.moveTo(px, py); x.lineTo(cx + dx, py + dy + (dy < 0 ? 5 : -px2)); x.stroke(); x.globalAlpha = a; }
      x.drawImage(im.c, cx + dx - im.w / 2 - 4, py + dy - px2 * 1.3, im.c.width / o.dpr, im.c.height / o.dpr);
      return true;
    }
    return false;
  };

  /* ---- ऊँचाई और दिशा की जाली ---- */
  if (layers.grid) {
    use('grid', 'grid');
    const step = l.fov > 110 ? 30 : l.fov > 35 ? 15 : 5;
    x.strokeStyle = 'rgba(214,140,92,.55)';
    x.lineWidth = 1;
    for (let alt = -90 + step; alt < 90; alt += step) line(120, (i) => skyVector(i * 3, alt));
    for (let az = 0; az < 360; az += step) line(56, (i) => skyVector(az, -84 + i * 3));
    later.push(() => {
      const mid = { az: Math.atan2(L[0], L[1]) / D, alt: Math.asin(Math.max(-1, Math.min(1, L[2]))) / D };
      const [az0, alt0] = [Math.round(mid.az / step) * step, Math.round(mid.alt / step) * step];
      for (let j = -5; j <= 5; j++) {
        const alt = alt0 + j * step;
        if (Math.abs(alt) < 90) { const p = at(skyVector(mid.az + Math.min(60, l.fov * 0.4) / Math.max(0.35, Math.cos(alt * D)), alt)); if (inside(p, 0)) write(s.num(`${alt > 0 ? '+' : ''}${alt}°`), p[0], p[1] - 3, 13, '#F0AE84', 600); }
        const p = at(skyVector(az0 + j * step, alt0));
        if (inside(p, 0) && !dome) write(s.num(`${(((az0 + j * step) % 360) + 360) % 360}°`), p[0] + 18, p[1] + 14, 13, '#F0AE84', 600);
      }
    });
  }

  const low = (v: V3) => layers.ground && v[2] < -0.01;
  const way = (q: Way) => {
    use(q.layer ?? null, q.what ?? null, !q.layer);
    x.strokeStyle = q.color;
    x.lineWidth = q.w;
    x.lineCap = 'round';
    x.setLineDash(q.dash ?? []);
    line(q.pts.length - 1, (i) => q.pts[i]);
    x.setLineDash([]);
    x.fillStyle = q.color;
    for (const { v, t } of q.text ?? []) {
      const p = at(v);
      if (!inside(p, 0) || (!q.over && low(v))) continue;
      x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill();
      later.push(() => write(t, p[0], p[1] - 9, 13, q.color, 600), p);
    }
  };
  const picking = picked?.kind === 'thing' ? picked.id : null;

  /* ---- 88 तारामंडल ---- */
  if (layers.lines || picking?.startsWith('c:')) {
    for (const g of GROUPS) {
      const on = g.id === picking;
      use('lines', 'group', on);
      if (!layers.lines && !on) continue;
      const c = turnBy(s.m, g.v);
      if (dot(c, L) < Math.cos(Math.min(170, l.fov * 0.9 + 25) * D)) continue;
      x.strokeStyle = on ? 'rgba(255,201,60,.9)' : 'rgba(120,170,235,.42)';
      x.lineWidth = on ? 2.2 : 1.1;
      for (const part of g.lines) line(part.length - 1, (i) => turnBy(s.m, part[i]));
      const p = at(c);
      if (low(c) || !inside(p, 0)) continue;
      marks.push({ pick: { kind: 'thing', id: g.id }, x: p[0], y: p[1], r: 22 });
      if ((layers.names && (g.rank < 3 || l.fov < 60) && !dome) || on) later.push(() => write(s.isEn ? g.en : g.hi, p[0], p[1] + 5, on ? 18 : 13, on ? '#FFC93C' : '#8DB6EE', on ? 800 : 500), p);
    }
  }

  /* ---- नाम वाले तारे, सप्तर्षि और ध्रुव, दूर की चीज़ें ---- */
  if (layers.stars || picking || o.ask?.kind === 'thing') {
    if (layers.stars && !dome) {
      use('stars', 'rishi');
      const seven = RISHI.map((id) => turnBy(s.m, thing(id).v!));
      x.strokeStyle = 'rgba(159,224,196,.75)';
      x.lineWidth = 1.5;
      line(7, (i) => (i === 4 ? seven[3] : i > 4 ? seven[i - 1] : seven[i]));
      line(1, (i) => seven[i ? 3 : 0]);
      // पुलह से क्रतु की सीध में ध्रुव
      x.strokeStyle = 'rgba(159,224,196,.45)';
      x.setLineDash([3, 7]);
      line(1, (i) => (i ? turnBy(s.m, thing('polaris').v!) : seven[0]));
      x.setLineDash([]);
      const c = at(seven[3]);
      if (!low(seven[3]) && inside(c, 0) && layers.names && l.fov > 45) later.push(() => write(s.isEn ? 'Saptarshi (Big Dipper)' : 'सप्तर्षि', c[0], c[1] + 26, 15, '#9FE0C4', 700));
    }
    for (const t of THINGS) {
      const v = t.v ? turnBy(s.m, t.v) : s.far.find((f) => f.id === t.id)!.v;
      const on = picking === t.id;
      use('stars', null, on);
      const asked = o.ask?.kind === 'thing' && o.ask.id === t.id;
      if ((!layers.stars && !on && !asked) || (low(v) && !on)) continue;
      const p = at(v);
      if (!inside(p, 0)) continue;
      const color = t.kind === 'far' ? '#8FE3EE' : t.kind === 'deep' ? '#D9B8FF' : t.kind === 'rishi' || t.id === 'polaris' ? '#9FE0C4' : '#DCE6FF';
      if (t.kind === 'far') { x.fillStyle = color; x.beginPath(); x.arc(p[0], p[1], 3.2 * roomy, 0, 7); x.fill(); }
      if (t.kind === 'deep') { const g = 13 * roomy; alpha(0.6); x.drawImage(glow('#C9B0F0'), p[0] - g * 1.5, p[1] - g * 0.8, g * 3, g * 1.6); alpha(1); }
      if (on || asked) { x.strokeStyle = '#FFC93C'; x.lineWidth = 2.6; x.beginPath(); x.arc(p[0], p[1], 13, 0, 7); x.stroke(); }
      if (asked) continue;
      marks.push({ pick: { kind: 'thing', id: t.id }, x: p[0], y: p[1], r: 17 });
      // उसी नाम का नक्षत्र लिखा हो तो दोबारा नहीं; सप्तर्षि के सात नाम पास आने पर
      const show = on || (layers.names && !dome && !(t.nak && layers.naks && l.fov > 40) && !(t.kind === 'rishi' && l.fov > 45) && l.fov < 105 && (t.mag < 2.2 || l.fov < 75));
      if (show) later.push(() => write(s.isEn ? t.en : t.hi, p[0], p[1] + 20, on ? 18 : 13, on ? '#FFC93C' : color, on ? 800 : 600, on), p);
    }
  }

  /* ---- राशि पट्टी और नक्षत्र ---- */
  if (layers.rashi) {
    use('rashi', 'zodiac');
    x.strokeStyle = 'rgba(255,201,60,.4)';
    x.lineWidth = 1.2;
    line(180, (i) => s.ecl(i * 2, 0));
    use('rashi', 'edge');
    x.strokeStyle = 'rgba(255,201,60,.4)';
    for (let i = 0; i < 12; i++) line(2, (j) => s.ecl(i * 30, -4 + j * 4));
    for (let i = 0; i < 12; i++) {
      const v = s.ecl(i * 30 + 15, -7);
      const p = at(v);
      if (low(v) || !inside(p, 0)) continue;
      marks.push({ pick: { kind: 'rashi', i }, x: p[0], y: p[1], r: 26 });
      if (layers.names) later.push(() => write(s.rashiNames[i], p[0], p[1] + 5, dome ? 13 : 16, '#8FE3DC', 700), p);
    }
  }
  if (layers.naks || picked?.kind === 'nak' || askNak !== null) {
    NAK_STARS.forEach((list, i) => {
      const vs = list.map((v) => turnBy(s.m, v));
      const mid: V3 = [0, 1, 2].map((j) => vs.reduce((a, v) => a + v[j], 0) / vs.length) as unknown as V3;
      if (low(mid)) return;
      const c = at(mid);
      const on = askNak === i || (picked?.kind === 'nak' && picked.i === i) || (layers.mark && !picked && o.front?.kind === 'nak' && o.front.i === i);
      const mineNow = s.birthNak === i && !o.ask;
      const wide = Math.max(0.045, ...vs.map((v) => Math.acos(Math.min(1, dot(v, mid) / Math.hypot(...mid)))));
      const px = (wide * k * 2) / (1 + Math.max(-0.8, c[2]));
      if (!inside(c, px + 30) || (!layers.naks && !on)) return;
      use('naks', null, on);
      const close = 1 - Math.min(1, Math.hypot(c[0] - w / 2, c[1] - h / 2) / (Math.min(w, h) * 0.55));
      const tint = on || mineNow ? '255,201,60' : '178,196,240';
      // चिह्न तारों के साथ ही घूमता है: उसका "ऊपर" क्रांतिवृत्त के उत्तर की ओर
      if (PATHS[i] && !(dome && !on && !mineNow)) {
        const lon = i * (360 / 27) + 6.67;
        const [a, b] = [at(s.ecl(lon, 0)), at(s.ecl(lon, 8))];
        const z = Math.max(k * 0.075, Math.min(px * 0.8, k * 0.15)) * fig;
        x.save();
        x.translate(c[0], c[1]);
        x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2);
        x.scale(z, z);
        x.lineWidth = 3.5 / z;
        x.lineCap = 'round';
        x.lineJoin = 'round';
        x.fillStyle = `rgba(${tint},${on ? 0.1 : 0.05})`;
        x.fill(PATHS[i]);
        x.strokeStyle = `rgba(${tint},${on || o.kids ? 0.65 : mineNow ? 0.5 : 0.1 + 0.3 * close})`;
        x.stroke(PATHS[i]);
        x.restore();
      }
      const pts = vs.map(at);
      // अपना नक्षत्र हमेशा चमकता है
      if (mineNow) {
        alpha(0.8);
        for (const p of pts) x.drawImage(glow('#FFC93C'), p[0] - 17, p[1] - 17, 34, 34);
        alpha(1);
      }
      x.strokeStyle = on || mineNow ? '#FFC93C' : 'rgba(255,220,140,.85)';
      x.lineWidth = on || mineNow ? 2.4 : 1.5;
      x.beginPath();
      if (pts.length === 1) x.arc(pts[0][0], pts[0][1], dome ? 6 : 10, 0, 7);
      else pts.forEach((p, j) => (j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.stroke();
      marks.push({ pick: { kind: 'nak', i }, x: c[0], y: c[1], r: Math.max(24, px * 0.7) });
      if (layers.names && (!dome || on || mineNow || l.fov < 150)) later.push(() => write(s.nakNames[i], c[0], Math.max(...pts.map((p) => p[1])) + (dome ? 18 : 28), dome ? 14 : on ? 20 : 17, on || mineNow ? '#FFC93C' : '#FFE6A8', on ? 800 : 600, on), c);
    });
  }

  /* ---- मेरा आसमान: भाव, रंगीन टुकड़े, लग्न, जन्म के ग्रह ---- */
  const band = o.ask?.kind === 'rashi' ? o.ask.i : picked?.kind === 'rashi' ? picked.i : null;
  if (band !== null) {
    use('rashi', 'zodiac', true);
    const r = band * 30;
    x.strokeStyle = 'rgba(255,201,60,.95)';
    x.lineWidth = 8;
    line(14, (i) => s.ecl(r + 1 + i * 2, 0));
  }
  if (mine) {
    use('me', 'power');
    for (const a of mine.arcs) {
      x.strokeStyle = a.color;
      x.lineWidth = 6;
      x.lineCap = 'butt';
      const n = Math.max(2, Math.ceil((a.to - a.from) / 2));
      line(n, (i) => s.ecl(a.from + ((a.to - a.from) * i) / n, 0));
    }
    if (mine.houses) {
      use('house', 'house');
      x.strokeStyle = 'rgba(190,160,255,.5)';
      x.lineWidth = 1.3;
      for (let i = 0; i < 12; i++) {
        line(8, (j) => s.ecl(i * 30, -12 + j * 3));
        const v = s.ecl(((mine.houses.first + i) % 12) * 30 + 15, 9.5);
        const p = at(v);
        if (!low(v) && inside(p, 0)) later.push(() => write(mine.houses!.name(i + 1), p[0], p[1] + 5, dome ? 12 : 15, '#CDB4FF', 700), p);
      }
    }
    for (const q of mine.ways) if (!q.over) way(q);
    use('me', 'near');
    for (const b of mine.natal) {
      const v = s.ecl(b.lon, 0);
      const p = at(v);
      if (low(v) || !inside(p, 0)) continue;
      const now = mine.hits.find((q) => q.natal === b.key && q.now !== b.key) ?? mine.hits.find((q) => q.natal === b.key);
      if (now) {
        const to = s.bodies.find((q) => q.key === now.now)!;
        x.strokeStyle = 'rgba(255,201,60,.85)';
        x.lineWidth = 2;
        line(1, (i) => (i ? to.v : v));
      }
      alpha(0.8);
      spot('natal', p);
      x.strokeStyle = '#FF9FC0';
      x.lineWidth = 1.8;
      x.beginPath(); x.arc(p[0], p[1], (dome ? 3.5 : 5) * roomy, 0, 7); x.stroke();
      alpha(1);
      if (layers.names && !dome && l.fov < 60) { const was = rank; rank = 6; later.push(() => write(b.name, p[0], p[1] + 18, 12, '#F2B4CB', 500), p); rank = was; }
    }
    if (mine.lagna) {
      use('me');
      const v = s.ecl(mine.lagna.lon, 0);
      const p = at(v);
      if (inside(p, 0)) {
        spot('lagna', p);
        later.push(() => {
          x.fillStyle = '#FF8FB1';
          x.beginPath(); x.moveTo(p[0], p[1] - 9); x.lineTo(p[0] + 8, p[1]); x.lineTo(p[0], p[1] + 9); x.lineTo(p[0] - 8, p[1]); x.closePath(); x.fill();
          write(mine.lagna!.name, p[0], p[1] - 15, dome ? 12 : 15, '#FFB3C9', 700);
        });
      }
    }
    if (mine.radiant) {
      use(null, 'meteor', true);
      const c = turnBy(s.m, mine.radiant);
      const a: V3 = Math.abs(c[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const e: V3 = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
      const m = Math.hypot(...e);
      const u: V3 = [e[0] / m, e[1] / m, e[2] / m];
      const n: V3 = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]];
      x.strokeStyle = 'rgba(200,240,255,.85)';
      x.lineWidth = 1.8;
      for (let i = 0; i < 14; i++) {
        const g = i * 2.4;
        const far = 7 + ((i * 37) % 17);
        line(3, (j) => {
          const d = (far + j * (2 + (i % 3))) * D;
          return [0, 1, 2].map((k2) => c[k2] * Math.cos(d) + (u[k2] * Math.cos(g) + n[k2] * Math.sin(g)) * Math.sin(d)) as unknown as V3;
        });
      }
    }
  }

  /* ---- चुने ग्रह की दृष्टि: किरणें और राशि के चमकते हिस्से ---- */
  const chosen = picked?.kind === 'planet' ? s.bodies.find((b) => b.key === picked.key) : undefined;
  use(null, 'looks', true);
  if (chosen)
    for (const r of o.looks) {
      x.lineCap = 'butt';
      x.strokeStyle = 'rgba(255,201,60,.95)';
      x.lineWidth = 7;
      line(14, (i) => s.ecl(r * 30 + 1 + i * 2, 0));
      const gap = ((((r * 30 + 15 - chosen.lon) % 360) + 540) % 360) - 180;
      const n = Math.max(8, Math.round(Math.abs(gap) / 3));
      const f = (i: number) => s.ecl(chosen.lon + (gap * i) / n, chosen.lat * (1 - i / n) + 16 * Math.sin((Math.PI * i) / n));
      x.lineCap = 'round';
      x.strokeStyle = 'rgba(255,201,60,.2)';
      x.lineWidth = 12;
      line(n, f);
      x.strokeStyle = 'rgba(255,220,130,.9)';
      x.lineWidth = 2.2;
      line(n, f);
    }

  /* ---- ज़मीन ---- */
  use(null, null, true);
  if (layers.ground) {
    const ring = () => {
      x.beginPath();
      for (let i = 0; i < 1440; i += o.light || dome ? 4 : 2) {
        const p = at(skyVector(i / 4, SKYLINE[i]));
        if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]);
      }
      x.closePath();
    };
    const alt = Math.asin(Math.max(-1, Math.min(1, L[2]))) / D;
    ring();
    if (!dome && !o.light) {
      for (const [lw, a] of o.light ? [] : [[34, 0.1]]) { x.strokeStyle = `rgba(120,140,200,${a})`; x.lineWidth = lw; x.stroke(); }
      ring();
    }
    // ठीक पीछे की दिशा आसमान है तो घेरा खुद ज़मीन है, नहीं तो घेरे के बाहर ज़मीन है
    const behindIsSky = -alt > skylineAt(Math.atan2(-L[0], -L[1]) / D);
    x.fillStyle = o.black ? '#050505' : '#04060C';
    if (behindIsSky) x.fill();
    else { x.rect(-10, -10, w + 20, h + 20); x.fill('evenodd'); }
  }
  for (let i = 0; i < 8; i++) {
    if (dome && (i % 2 || !layers.names)) continue;
    const p = at(skyVector(i * 45, dome ? -9 : -4));
    if (inside(p, 0)) write(dirWord(i * 45, s.isEn), p[0], p[1] + 6, i % 2 ? 15 : 19, '#FF9585', 700);
  }

  if (mine) for (const q of mine.ways) if (q.over) way(q);

  /* ---- रात का रास्ता: बिंदु और घंटे ---- */
  use(null, 'path', true);
  if (o.path?.length) {
    x.strokeStyle = '#7FD0FF';
    x.lineWidth = 2;
    x.setLineDash([2, 6]);
    x.lineCap = 'round';
    line(o.path.length - 1, (i) => o.path![i].v);
    x.setLineDash([]);
    x.fillStyle = '#7FD0FF';
    for (const { v, text } of o.path) {
      if (!text) continue;
      const p = at(v);
      if (!inside(p, 0)) continue;
      x.beginPath(); x.arc(p[0], p[1], 3.5, 0, 7); x.fill();
      later.push(() => write(text, p[0], p[1] - 9, 13, '#A9DEFF', 600));
    }
  }

  /* ---- ग्रह: ज़मीन के नीचे वाले भी, हल्के ---- */
  const seen = s.bodies.map((b) => ({ b, p: at(b.v) })).filter(({ b, p }) => inside(p, 30) && !(dome && low(b.v)) && (layers.planets || chosen?.key === b.key || (o.ask?.kind === 'planet' && o.ask.key === b.key)));
  // तीन या ज़्यादा ग्रह सटे हों तो एक गुच्छा; पास जाने या छूने पर अलग
  const heaps: (typeof seen)[] = [];
  if (!chosen && !o.ask && l.fov > 26) {
    const left = new Set(seen);
    for (const q of seen) {
      if (!left.delete(q)) continue;
      const heap = [q];
      for (let i = 0; i < heap.length; i++) for (const z of [...left]) if (Math.hypot(heap[i].p[0] - z.p[0], heap[i].p[1] - z.p[1]) < 24 * roomy) { left.delete(z); heap.push(z); }
      if (heap.length > 2) heaps.push(heap);
    }
  }
  const heaped = new Set(heaps.flat());
  for (const z of seen) {
    const { b, p } = z;
    const on = chosen?.key === b.key;
    use('planets', null, on);
    const big = (b.key === 'sun' ? 15 : b.key === 'moon' ? 12 : b.key === 'jupiter' || b.key === 'venus' ? 7.5 : 6) * (dome ? 0.7 : l.fov < 35 ? 1.25 : 1) * roomy * (o.kids ? 1.5 : 1);
    const color = b.key === 'moon' ? '#F4F6FF' : PLANET_COLOR[b.key];
    const faded = !on && !!mine?.hidden.includes(b.key);
    alpha(faded ? 0.4 : low(b.v) && !on ? 0.55 : 1);
    const halo = big * (b.key === 'sun' ? 5 : 4);
    x.drawImage(glow(color), p[0] - halo, p[1] - halo, halo * 2, halo * 2);
    if (b.key === 'rahu' || b.key === 'ketu') {
      x.setLineDash([3, 3]);
      x.strokeStyle = color;
      x.lineWidth = 2.2;
      x.beginPath(); x.arc(p[0], p[1], big + 2, 0, 7); x.stroke();
      x.setLineDash([]);
    } else if (b.key === 'moon') {
      // असली कला: चमका हिस्सा सूरज की ओर
      const sun = s.bodies.find((q) => q.key === 'sun')!.v;
      const c = Math.max(-1, Math.min(1, dot(sun, b.v)));
      const q = at([0, 1, 2].map((i) => b.v[i] + (sun[i] - c * b.v[i]) * 0.02) as unknown as V3);
      const edge2 = big * c;
      x.save();
      x.translate(p[0], p[1]);
      x.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
      x.fillStyle = '#2C3350';
      x.beginPath(); x.arc(0, 0, big, 0, 7); x.fill();
      x.fillStyle = color;
      x.beginPath();
      x.arc(0, 0, big, -Math.PI / 2, Math.PI / 2);
      x.ellipse(0, 0, Math.abs(edge2), big, 0, Math.PI / 2, -Math.PI / 2, edge2 > 0);
      x.fill();
      x.restore();
    } else {
      x.fillStyle = b.key === 'sun' ? '#FFF6DC' : color;
      x.beginPath(); x.arc(p[0], p[1], big, 0, 7); x.fill();
    }
    for (const [j, q] of (mine?.rings ?? []).filter((z) => z.key === b.key).entries()) {
      use(q.layer, null, on);
      spot(q.layer === 'me' ? 'dasha' : 'hora', [p[0] + big + 8, p[1]]);
      x.strokeStyle = q.color;
      x.lineWidth = 2;
      x.beginPath(); x.arc(p[0], p[1], big + 6 + j * 5, 0, 7); x.stroke();
      if (!dome && layers.names) later.push(() => write(q.text, p[0], p[1] + big + 21 + j * 15, 12, q.color, 700), p);
    }
    use('planets', null, on);
    if (on || (o.ask?.kind === 'planet' && o.ask.key === b.key)) { x.strokeStyle = '#FFC93C'; x.lineWidth = 3; x.beginPath(); x.arc(p[0], p[1], big + 9, 0, 7); x.stroke(); }
    alpha(1);
    boxes.push([p[0] - big, p[1] - big, p[0] + big, p[1] + big]);
    if (!heaped.has(z)) marks.push({ pick: { kind: 'planet', key: b.key }, x: p[0], y: p[1], r: 30 });
  }
  for (const h of heaps) marks.push({ pick: { kind: 'planet', key: h[0].b.key }, group: h.map((q) => ({ kind: 'planet', key: q.b.key })), x: h.reduce((a, q) => a + q.p[0], 0) / h.length, y: h.reduce((a, q) => a + q.p[1], 0) / h.length, r: 38 });
  /* ---- बीच का बिंदु और सामने वाली चीज़ तक तीर ---- */
  use(null, null, true);
  if (layers.mark && !dome && !picked) {
    const [cx, cy] = [w / 2, midY];
    const f = o.front;
    const hit = f && marks.filter((m) => m.pick.kind === f.kind && [m.pick, ...(m.group ?? [])].some((q) => JSON.stringify(q) === JSON.stringify(f))).pop();
    x.strokeStyle = 'rgba(255,255,255,.55)';
    x.lineWidth = 1.2;
    x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.stroke();
    x.fillStyle = '#FFFFFF';
    x.beginPath(); x.arc(cx, cy, 2, 0, 7); x.fill();
    if (hit) {
      const [dx, dy] = [hit.x - cx, hit.y - cy];
      const d = Math.hypot(dx, dy);
      const ringR = f.kind === 'planet' ? 19 * roomy : 16;
      x.strokeStyle = x.fillStyle = '#FFC93C';
      x.lineWidth = 1.8;
      if (f.kind === 'planet') { x.beginPath(); x.arc(hit.x, hit.y, ringR, 0, 7); x.stroke(); }
      if (d > ringR + 20) {
        const [ux, uy] = [dx / d, dy / d];
        const [ex, ey] = [hit.x - ux * (ringR + 3), hit.y - uy * (ringR + 3)];
        x.beginPath(); x.moveTo(cx + ux * 11, cy + uy * 11); x.lineTo(ex - ux * 6, ey - uy * 6); x.stroke();
        x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - ux * 11 - uy * 5.5, ey - uy * 11 + ux * 5.5); x.lineTo(ex - ux * 11 + uy * 5.5, ey - uy * 11 - ux * 5.5); x.closePath(); x.fill();
      }
    }
  }
  if (layers.names || chosen) {
    for (const h of heaps) {
      use('planets');
      const top = h.reduce((a, q) => (q.p[1] < a.p[1] ? q : a));
      write(s.num(s.isEn ? `${h.length} planets here` : `यहाँ ${h.length} ग्रह`), top.p[0], top.p[1] - 20, dome ? 14 : 18, '#FFFFFF', 800, true);
    }
    for (const z of seen) {
      const { b, p } = z;
      const on = chosen?.key === b.key;
      if (heaped.has(z) || (!layers.names && !on)) continue;
      use('planets', null, on);
      write(b.name, p[0], p[1] - (on ? 27 : b.key === 'sun' ? 23 : 17), dome ? 15 : on ? 22 : 19, on ? '#FFC93C' : '#FFFFFF', 800, true);
    }
  }
  // दूर से कम नाम, पास जाने पर ज़्यादा
  let room = o.kids ? 8 : l.fov > 100 ? 12 : l.fov > 72 ? 16 : l.fov > 45 ? 24 : 80;
  for (const j of jobs.sort((p, q) => p.rank - q.rank || p.d - q.d)) {
    if (j.rank > 2 && room <= 0) continue;
    mul = j.mul;
    alpha(1);
    if (j.f() !== false && j.rank > 2) room--;
  }
  x.globalAlpha = 1;
  return marks;
}
