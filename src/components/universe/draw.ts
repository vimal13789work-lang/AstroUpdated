/** एक तस्वीर: काला आसमान, असली तारे, नक्षत्र, राशि पट्टी, ग्रह, ज़मीन और जाली */
import type { V3 } from '../../lib/pointSky';
import { dirWord, skyVector } from '../../lib/pointSky';
import { NAK_STARS, STARS, dot, equatorial, lensScale, place, turnBy, type Lens, type SkyMatrix } from '../../lib/universe';
import type { PlanetKey } from '../../lib/vedicKundali';
import { PLANET_COLOR } from '../sky/planetLook';
import { NAK_SYMBOLS } from './symbols';

export type LayerId = 'grid' | 'naks' | 'ground' | 'light' | 'names' | 'red' | 'mark' | 'auto';
export type Layers = Record<LayerId, boolean>;
export type Pick = { kind: 'planet'; key: PlanetKey } | { kind: 'nak'; i: number } | { kind: 'rashi'; i: number };
export interface SkyBody { key: PlanetKey; name: string; v: V3; lon: number; lat: number }
export interface Scene {
  m: SkyMatrix;
  /** निरयण भोगांश, अक्षांश से आसमान */
  ecl: (lon: number, lat: number) => V3;
  bodies: SkyBody[];
  sunAlt: number;
  nakNames: readonly string[];
  rashiNames: readonly string[];
  birthNak: number | null;
  isEn: boolean;
  num: (s: string) => string;
}
export interface Mark { pick: Pick; x: number; y: number; r: number }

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

export interface DrawOptions { lens: Lens; dpr: number; scene: Scene; layers: Layers; picked: Pick | null; looks: number[]; dome: boolean; black: boolean; /** ऊपर जिसका नाम लिखा है: उसी पर तीर और रोशनी */ front?: Pick | null; /** धीमे फ़ोन पर हल्का चित्र */ light?: boolean; /** पीछे कैमरा है: पृष्ठभूमि खाली छोड़ें */ clear?: boolean; /** चुने ग्रह का उगने से डूबने तक का रास्ता */ path?: { v: V3; text: string }[]; /** क्विज़: यही नक्षत्र चमके, कोई नाम नहीं */ ask?: number | null; /** जहाँ बटन हैं, वहाँ नाम न लिखें */ avoid?: [number, number, number, number][] }

export function drawSky(x: CanvasRenderingContext2D, o: DrawOptions): Mark[] {
  const { lens: l, scene: s, layers, picked, dome } = o;
  const k = lensScale(l);
  const { w, h } = l;
  const { right: R, up: U, look: L } = l.view;
  const marks: Mark[] = [];
  /** बड़ी स्क्रीन पर अक्षर और ग्रह भी थोड़े बड़े */
  const roomy = Math.min(w, h) > 1000 ? 1.3 : Math.min(w, h) > 640 ? 1.15 : 1;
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
    x.globalAlpha = day;
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, s.sunAlt > 0 ? '#1C5FBE' : '#1A2A66');
    g.addColorStop(1, s.sunAlt > 0 ? '#8FC3F2' : '#C9775A');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }

  /* ---- आकाशगंगा और तारे ---- */
  const night = 1 - day * 0.92;
  x.globalCompositeOperation = 'lighter';
  if (!o.light && !o.clear) for (const b of MILKY) {
    const v = turnBy(s.m, b.v);
    if (layers.ground && v[2] < -0.1) continue;
    const p = at(v);
    const r = (b.r * k * 2) / (1 + Math.max(-0.9, p[2])) ;
    if (!inside(p, r)) continue;
    x.globalAlpha = b.a * night;
    x.drawImage(glow(b.warm ? '#B08A5A' : '#5E7FD0'), p[0] - r, p[1] - r, r * 2, r * 2);
  }
  const [m0, m1, m2] = s.m;
  // एक ही मैट्रिक्स: J2000 से सीधे पर्दे के अक्ष
  const row = (a: V3): V3 => [a[0] * m0[0] + a[1] * m1[0] + a[2] * m2[0], a[0] * m0[1] + a[1] * m1[1] + a[2] * m2[1], a[0] * m0[2] + a[1] * m1[2] + a[2] * m2[2]];
  const [r0, u0, l0] = [row(R), row(U), row(L)];
  const faintest = l.fov > 130 ? 4.7 : l.fov > 90 ? 5.3 : 6.5;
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
    }
    x.globalAlpha = (mag > 4.8 ? 0.5 : mag > 3.8 ? 0.75 : 1) * night;
    x.fillStyle = color;
    if (r < 0.9) x.fillRect(px - r, py - r, r * 2, r * 2);
    else { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1;
  x.globalCompositeOperation = 'source-over';

  /** टूटे बिना रेखा: पर्दे से बहुत दूर के टुकड़े छोड़कर */
  const line = (n: number, f: (i: number) => V3) => {
    x.beginPath();
    let pen = false;
    for (let i = 0; i <= n; i++) {
      const p = at(f(i));
      if (p[2] < -0.93) { pen = false; continue; }
      if (pen) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]);
      pen = true;
    }
    x.stroke();
  };
  const boxes: [number, number, number, number][] = [...(o.avoid ?? [])];
  const write = (t: string, px: number, py: number, base: number, color: string, weight = 600, must = false) => {
    const px2 = Math.round(base * roomy);
    const tag = label(t, px2, color, weight, o.dpr);
    const half = tag.w / 2 + 3;
    if (px + half < 4 || px - half > w - 4) return;
    const cx = Math.max(half + 2, Math.min(w - half - 2, px));
    for (const [dx, dy] of [[0, 0], [0, -px2 - 3], [0, px2 + 4], [half + 26, -8], [-half - 26, -8], [0, -2 * px2 - 6], [0, 2 * px2 + 8]]) {
      const b: [number, number, number, number] = [cx + dx - half, py + dy - px2, cx + dx + half, py + dy + 5];
      if (b[0] < 0 || b[2] > w || boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue;
      boxes.push(b);
      x.drawImage(tag.c, cx + dx - tag.w / 2 - 4, py + dy - px2 * 1.3, tag.c.width / o.dpr, tag.c.height / o.dpr);
      return;
    }
    if (must) x.drawImage(tag.c, cx - tag.w / 2 - 4, py - px2 * 1.3, tag.c.width / o.dpr, tag.c.height / o.dpr);
  };
  const later: (() => void)[] = [];

  /* ---- ऊँचाई और दिशा की जाली ---- */
  if (layers.grid) {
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

  /* ---- राशि पट्टी और नक्षत्र ---- */
  const low = (v: V3) => layers.ground && v[2] < -0.01;
  if (layers.naks) {
    x.strokeStyle = 'rgba(255,201,60,.4)';
    x.lineWidth = 1.2;
    line(180, (i) => s.ecl(i * 2, 0));
    for (let i = 0; i < 12; i++) line(2, (j) => s.ecl(i * 30, -4 + j * 4));
    for (let i = 0; i < 12; i++) {
      const v = s.ecl(i * 30 + 15, -7);
      const p = at(v);
      if (low(v) || !inside(p, 0)) continue;
      marks.push({ pick: { kind: 'rashi', i }, x: p[0], y: p[1], r: 26 });
      if (layers.names) later.push(() => write(s.rashiNames[i], p[0], p[1] + 5, dome ? 13 : 16, '#8FE3DC', 700));
    }
    NAK_STARS.forEach((list, i) => {
      const vs = list.map((v) => turnBy(s.m, v));
      const mid: V3 = [0, 1, 2].map((j) => vs.reduce((a, v) => a + v[j], 0) / vs.length) as unknown as V3;
      if (low(mid)) return;
      const c = at(mid);
      const on = o.ask === i || (picked?.kind === 'nak' && picked.i === i) || (layers.mark && !picked && o.front?.kind === 'nak' && o.front.i === i);
      const mineNow = s.birthNak === i && (o.ask ?? null) === null;
      const wide = Math.max(0.045, ...vs.map((v) => Math.acos(Math.min(1, dot(v, mid) / Math.hypot(...mid)))));
      const px = (wide * k * 2) / (1 + Math.max(-0.8, c[2]));
      if (!inside(c, px + 30)) return;
      const close = 1 - Math.min(1, Math.hypot(c[0] - w / 2, c[1] - h / 2) / (Math.min(w, h) * 0.55));
      const tint = on || mineNow ? '255,201,60' : '178,196,240';
      // चिह्न तारों के साथ ही घूमता है: उसका "ऊपर" क्रांतिवृत्त के उत्तर की ओर
      if (PATHS[i] && !(dome && !on && !mineNow)) {
        const lon = i * (360 / 27) + 6.67;
        const [a, b] = [at(s.ecl(lon, 0)), at(s.ecl(lon, 8))];
        const z = Math.max(k * 0.075, Math.min(px * 0.8, k * 0.15));
        x.save();
        x.translate(c[0], c[1]);
        x.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2);
        x.scale(z, z);
        x.lineWidth = 3.5 / z;
        x.lineCap = 'round';
        x.lineJoin = 'round';
        x.fillStyle = `rgba(${tint},${on ? 0.1 : 0.05})`;
        x.fill(PATHS[i]);
        x.strokeStyle = `rgba(${tint},${on ? 0.6 : mineNow ? 0.5 : 0.1 + 0.3 * close})`;
        x.stroke(PATHS[i]);
        x.restore();
      }
      const pts = vs.map(at);
      // अपना नक्षत्र हमेशा चमकता है
      if (mineNow) {
        x.globalAlpha = 0.8;
        for (const p of pts) x.drawImage(glow('#FFC93C'), p[0] - 17, p[1] - 17, 34, 34);
        x.globalAlpha = 1;
      }
      x.strokeStyle = on || mineNow ? '#FFC93C' : 'rgba(255,220,140,.85)';
      x.lineWidth = on || mineNow ? 2.4 : 1.5;
      x.beginPath();
      if (pts.length === 1) x.arc(pts[0][0], pts[0][1], dome ? 6 : 10, 0, 7);
      else pts.forEach((p, j) => (j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
      x.stroke();
      marks.push({ pick: { kind: 'nak', i }, x: c[0], y: c[1], r: Math.max(24, px * 0.7) });
      if (layers.names && (!dome || on || mineNow || l.fov < 150)) later.push(() => write(s.nakNames[i], c[0], Math.max(...pts.map((p) => p[1])) + (dome ? 18 : 28), dome ? 14 : on ? 20 : 17, on || mineNow ? '#FFC93C' : '#FFE6A8', on ? 800 : 600, on));
    });
  }

  /* ---- चुने ग्रह की दृष्टि: किरणें और राशि के चमकते हिस्से ---- */
  const chosen = picked?.kind === 'planet' ? s.bodies.find((b) => b.key === picked.key) : undefined;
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
    if (dome && i % 2) continue;
    const p = at(skyVector(i * 45, dome ? -9 : -4));
    if (inside(p, 0)) write(dirWord(i * 45, s.isEn), p[0], p[1] + 6, i % 2 ? 15 : 19, '#FF9585', 700, true);
  }

  /* ---- रात का रास्ता: बिंदु और घंटे ---- */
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
  const seen = s.bodies.map((b) => ({ b, p: at(b.v) })).filter(({ b, p }) => inside(p, 30) && !(dome && low(b.v)));
  for (const { b, p } of seen) {
    const on = chosen?.key === b.key;
    const big = (b.key === 'sun' ? 15 : b.key === 'moon' ? 12 : b.key === 'jupiter' || b.key === 'venus' ? 7.5 : 6) * (dome ? 0.7 : l.fov < 35 ? 1.25 : 1) * roomy;
    const color = b.key === 'moon' ? '#F4F6FF' : PLANET_COLOR[b.key];
    x.globalAlpha = low(b.v) && !on ? 0.55 : 1;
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
    if (on) { x.strokeStyle = '#FFC93C'; x.lineWidth = 3; x.beginPath(); x.arc(p[0], p[1], big + 9, 0, 7); x.stroke(); }
    x.globalAlpha = 1;
    boxes.push([p[0] - big, p[1] - big, p[0] + big, p[1] + big]);
    marks.push({ pick: { kind: 'planet', key: b.key }, x: p[0], y: p[1], r: 30 });
  }
  /* ---- बीच का बिंदु और सामने वाली चीज़ तक तीर ---- */
  if (layers.mark && !dome && !picked) {
    const [cx, cy] = [w / 2, midY];
    const f = o.front;
    const hit = f && marks.filter((m) => m.pick.kind === f.kind && (f.kind === 'planet' ? m.pick.kind === 'planet' && m.pick.key === f.key : m.pick.kind !== 'planet' && m.pick.i === (f as { i: number }).i)).pop();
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
  if (layers.names || chosen) for (const { b, p } of seen) if (layers.names || chosen?.key === b.key) write(b.name, p[0], p[1] - (chosen?.key === b.key ? 27 : b.key === 'sun' ? 23 : 17), dome ? 15 : chosen?.key === b.key ? 22 : 19, chosen?.key === b.key ? '#FFC93C' : '#FFFFFF', 800, true);
  for (const f of later) f();
  return marks;
}
