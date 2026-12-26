/** साल की कहानी के कार्ड: एक ही चित्र स्क्रीन पर और शेयर में। हर चित्र असली गिनती से बनता है। */
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import type { RuleTone } from '../../lib/bookRules';
import type { PlanetKey } from '../../lib/vedicKundali';
import { spanWord, type Part, type YearCard } from '../../lib/yearStory';
import { SIGN } from '../gold/art';

export const CARD_W = 1080;
export const CARD_H = 1920;
const FONT = "'Anek Devanagari Variable', 'Noto Sans Devanagari', sans-serif";
const GROUND: Record<YearCard['id'], [string, string]> = {
  cover: ['#1B1036', '#07040F'], theme: ['#0B2B2C', '#030D0F'], lord: ['#3A1408', '#100401'], phase: ['#141B45', '#050713'], big: ['#0E2A1B', '#030C07'], months: ['#33102E', '#0D030B'],
};
const TONE: Record<RuleTone, string> = { good: '#5FE0A0', mixed: '#F0CE7A', care: '#FF8FA3' };
export const TONE_WORD: Record<RuleTone, readonly [string, string]> = { good: ['अच्छा', 'Good'], mixed: ['मिला-जुला', 'Mixed'], care: ['संभलकर', 'Careful'] };
const PLANET_COLOR: Record<PlanetKey, string> = { sun: '#FFB347', moon: '#E9EEF7', mars: '#FF6B57', mercury: '#6FD38A', jupiter: '#FFD36B', venus: '#FFC4E1', saturn: '#8FA8FF', rahu: '#A9A3B8', ketu: '#C49A78' };
const GLYPH: Record<PlanetKey, readonly [string, string]> = { sun: ['सू', 'Su'], moon: ['चं', 'Mo'], mars: ['मं', 'Ma'], mercury: ['बु', 'Me'], jupiter: ['गु', 'Ju'], venus: ['शु', 'Ve'], saturn: ['श', 'Sa'], rahu: ['रा', 'Ra'], ketu: ['के', 'Ke'] };
const TAU = Math.PI * 2;

type C = CanvasRenderingContext2D;
const font = (c: C, size: number, weight = 600) => {
  c.font = `${weight} ${size}px ${FONT}`;
};
function goldInk(c: C, x: number, y: number, w: number, h: number): CanvasGradient {
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#FFF3CC');
  g.addColorStop(0.5, '#D9B96C');
  g.addColorStop(1, '#A9843F');
  return g;
}
export function wrap(c: Pick<C, 'measureText'>, text: string, width: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > width) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}
/** दी गई जगह में सबसे बड़ा अक्षर जो पूरा आए */
function block(c: C, text: string, x: number, y: number, width: number, maxLines: number, size: number, color: string | CanvasGradient, weight = 600, lead = 1.38): number {
  let s = size;
  let lines: string[];
  for (;;) {
    font(c, s, weight);
    lines = wrap(c, text, width);
    if ((lines.length <= maxLines && lines.every((l) => c.measureText(l).width <= width)) || s <= 30) break;
    s -= 2;
  }
  c.fillStyle = color;
  lines.forEach((l, i) => c.fillText(l, x, y + (i + 0.8) * s * lead));
  return y + lines.length * s * lead;
}

function ground(c: C, id: YearCard['id']) {
  const [a, b] = GROUND[id];
  const g = c.createRadialGradient(CARD_W / 2, 760, 60, CARD_W / 2, 900, 1250);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(0, 0, CARD_W, CARD_H);
  // तारे: हर कार्ड पर उसी जगह
  let seed = id.length * 7919 + id.charCodeAt(0);
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 150; i++) {
    c.fillStyle = `rgba(255,244,214,${0.12 + rnd() * 0.45})`;
    c.beginPath();
    c.arc(rnd() * CARD_W, rnd() * CARD_H, 0.8 + rnd() * 2.1, 0, TAU);
    c.fill();
  }
}
const ring = (c: C, x: number, y: number, r: number, w: number, color: string | CanvasGradient) => {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
};
function dot(c: C, key: PlanetKey, x: number, y: number, r: number, isEn: boolean) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.25, PLANET_COLOR[key]);
  g.addColorStop(1, PLANET_COLOR[key]);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = '#140B02';
  font(c, r * (isEn ? 0.9 : 0.98), 700);
  c.textAlign = 'center';
  c.fillText(GLYPH[key][isEn ? 1 : 0], x, y + r * 0.34);
}
function sign(c: C, i: number, x: number, y: number, size: number, color: string | CanvasGradient, width = 7) {
  c.save();
  c.translate(x - size / 2, y - size / 2);
  c.scale(size / 100, size / 100);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke(new Path2D(SIGN[i]));
  c.restore();
}
function tag(c: C, tone: RuleTone, y: number, isEn: boolean) {
  const word = TONE_WORD[tone][isEn ? 1 : 0];
  font(c, 46, 700);
  const w = c.measureText(word).width + 90;
  c.fillStyle = TONE[tone];
  c.beginPath();
  c.roundRect(CARD_W / 2 - w / 2, y, w, 84, 42);
  c.fill();
  c.fillStyle = '#0A0A0A';
  c.textAlign = 'center';
  c.fillText(word, CARD_W / 2, y + 58);
}
function yearBar(c: C, year: number, parts: Part[], y: number, isEn: boolean, months = true) {
  const [x, w, h] = [90, CARD_W - 180, 64];
  for (const p of parts) {
    c.fillStyle = TONE[p.tone];
    c.beginPath();
    c.roundRect(x + p.from * w + 2, y, Math.max(6, (p.to - p.from) * w - 4), h, 14);
    c.fill();
  }
  if (!months) return;
  c.fillStyle = 'rgba(255,255,255,0.8)';
  font(c, 30, 500);
  c.textAlign = 'center';
  const names = isEn ? ['Jan', 'Apr', 'Jul', 'Oct'] : ['जनवरी', 'अप्रैल', 'जुलाई', 'अक्टूबर'];
  names.forEach((n, i) => c.fillText(n, x + (i / 4 + 0.055) * w, y + h + 44));
}

/** कार्ड का पूरा पाठ, स्क्रीन रीडर और साझा करने के संदेश के लिए */
export function cardWords(card: YearCard, year: number, isEn: boolean): { title: string; lines: string[] } {
  const t = (hi: string, en: string) => (isEn ? en : hi);
  switch (card.id) {
    case 'cover':
      return { title: t(`मेरा ${year}`, `My ${year}`), lines: [card.name, isEn ? RASHI_NAMES_EN[card.rashi] : RASHI_NAMES_HI[card.rashi], TONE_WORD[card.tone][isEn ? 1 : 0]] };
    case 'theme':
      return { title: t('साल की थीम', 'The theme'), lines: [isEn ? card.textEn : card.textHi] };
    case 'lord':
      return { title: t(`साल का ग्रह: ${PLANET_NAMES_HI[card.planet]}`, `Planet of the year: ${PLANET_NAMES_EN[card.planet]}`), lines: [isEn ? card.textEn : card.textHi] };
    case 'phase':
      return { title: t('आपका दौर', 'Your phase'), lines: card.parts.map((p) => `${isEn ? p.en : p.hi}, ${spanWord(year, p.from, p.to, isEn)}: ${isEn ? p.textEn : p.textHi}`) };
    case 'big':
      return { title: t('दो बड़े ग्रह', 'Two big planets'), lines: card.rows.flatMap((r) => r.parts.map((p) => `${isEn ? PLANET_NAMES_EN[r.planet] : PLANET_NAMES_HI[r.planet]}, ${spanWord(year, p.from, p.to, isEn)}: ${isEn ? p.textEn : p.textHi}`)) };
    case 'months':
      return { title: t('सबसे अच्छे दिन', 'Your best stretches'), lines: card.strong.map((p) => `${spanWord(year, p.from, p.to, isEn)}: ${isEn ? p.textEn : p.textHi}`) };
  }
}

export function drawYearCard(canvas: HTMLCanvasElement, card: YearCard, year: number, isEn: boolean, digits: (v: string | number) => string): void {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const c = canvas.getContext('2d')!;
  const t = (hi: string, en: string) => (isEn ? en : hi);
  const mid = CARD_W / 2;
  ground(c, card.id);
  const gold = goldInk(c, 100, 300, 880, 900);
  const words = cardWords(card, year, isEn);
  c.textAlign = 'center';

  if (card.id === 'cover') {
    // राशि चक्र: ग्रह वहीं जहाँ जन्म के समय थे
    const [cx, cy] = [mid, 900];
    for (const [r, w] of [[430, 4], [330, 2], [250, 2]] as const) ring(c, cx, cy, r, w, gold);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 330, cy + Math.sin(a) * 330);
      c.lineTo(cx + Math.cos(a) * 430, cy + Math.sin(a) * 430);
      c.lineWidth = 2;
      c.stroke();
      const m = a + TAU / 24;
      sign(c, i, cx + Math.cos(m) * 380, cy + Math.sin(m) * 380, 62, i === card.rashi ? '#FFF7DC' : '#A58A4E', i === card.rashi ? 11 : 6);
    }
    const seen: number[] = [];
    for (const p of [...card.planets].sort((a, b) => a.lon - b.lon)) {
      const near = seen.filter((l) => Math.min(Math.abs(l - p.lon), 360 - Math.abs(l - p.lon)) < 13).length;
      seen.push(p.lon);
      const a = (p.lon / 360) * TAU - Math.PI / 2;
      const r = 290 - (near % 3) * 62;
      dot(c, p.key, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 29, isEn);
    }
    block(c, t('मेरा साल', 'My year'), mid, 150, 900, 1, 60, 'rgba(255,255,255,0.92)', 500);
    c.fillStyle = goldInk(c, 300, 200, 480, 200);
    font(c, 230, 800);
    c.fillText(digits(year), mid, 415);
    block(c, card.name, mid, 1365, 900, 1, 92, '#FFFFFF', 700);
    block(c, isEn ? `${RASHI_NAMES_EN[card.rashi]} Moon sign` : `${RASHI_NAMES_HI[card.rashi]} राशि`, mid, 1495, 900, 1, 54, 'rgba(255,255,255,0.9)', 500);
    tag(c, card.tone, 1590, isEn);
  } else {
    block(c, words.title, mid, 150, 920, 1, 82, gold, 700);
  }

  if (card.id === 'theme') {
    const [cx, cy, r] = [mid, 660, 300];
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * TAU - Math.PI / 2 - TAU / 24;
      const on = i + 1 === card.house;
      c.beginPath();
      c.arc(cx, cy, on ? r + 34 : r, a0 + 0.02, a0 + TAU / 12 - 0.02);
      c.arc(cx, cy, 150, a0 + TAU / 12 - 0.03, a0 + 0.03, true);
      c.closePath();
      c.fillStyle = on ? TONE[card.tone] : 'rgba(255,255,255,0.09)';
      c.fill();
      const m = a0 + TAU / 24;
      c.fillStyle = on ? '#07110C' : 'rgba(255,255,255,0.75)';
      font(c, on ? 74 : 44, on ? 800 : 500);
      c.fillText(digits(i + 1), cx + Math.cos(m) * 228, cy + Math.sin(m) * 228 + (on ? 26 : 16));
    }
    c.fillStyle = gold;
    font(c, 44, 600);
    c.fillText(t('मुंथा', 'Muntha'), cx, cy + 14);
    tag(c, card.tone, 1060, isEn);
    block(c, words.lines[0], mid, 1190, 900, 7, 64, '#FFFFFF');
  }
  if (card.id === 'lord') {
    const [cx, cy] = [mid, 690];
    const share = Math.min(1, card.strength / 20);
    const glow = c.createRadialGradient(cx, cy, 120, cx, cy, 460);
    glow.addColorStop(0, `${PLANET_COLOR[card.planet]}66`);
    glow.addColorStop(1, `${PLANET_COLOR[card.planet]}00`);
    c.fillStyle = glow;
    c.fillRect(0, 200, CARD_W, 1000);
    dot(c, card.planet, cx, cy, 190, isEn);
    // 20 में से जितना बल, उतनी किरणें चमकती हैं
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU - Math.PI / 2;
      c.strokeStyle = i / 40 < share ? '#FFE9B0' : 'rgba(255,255,255,0.16)';
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 262, cy + Math.sin(a) * 262);
      c.lineTo(cx + Math.cos(a) * (i % 2 ? 312 : 345), cy + Math.sin(a) * (i % 2 ? 312 : 345));
      c.stroke();
    }
    c.textAlign = 'center';
    block(c, digits(t(`बल 20 में से ${Math.round(card.strength)}`, `Strength ${Math.round(card.strength)} of 20`)), mid, 1080, 900, 1, 48, 'rgba(255,255,255,0.9)', 500);
    block(c, words.lines[0], mid, 1200, 900, 6, 72, '#FFFFFF', 700);
  }
  if (card.id === 'phase') {
    yearBar(c, year, card.parts, 380, isEn);
    let y = 580;
    const n = Math.max(1, card.parts.length);
    const room = Math.min(520, 1110 / n);
    c.textAlign = 'left';
    for (const p of card.parts.slice(0, 5)) {
      c.fillStyle = TONE[p.tone];
      c.beginPath();
      c.roundRect(90, y + 12, 12, room - 60, 6);
      c.fill();
      const big = n <= 2;
      let at = block(c, isEn ? p.en : p.hi, 140, y, 850, 1, big ? 80 : 56, gold, 700, 1.3);
      at = block(c, digits(spanWord(year, p.from, p.to, isEn)), 140, at, 850, 1, big ? 48 : 38, 'rgba(255,255,255,0.88)', 500, 1.3);
      block(c, isEn ? p.textEn : p.textHi, 140, at + 8, 850, n <= 3 ? 3 : 2, big ? 62 : 44, '#FFFFFF');
      y += room;
    }
    c.textAlign = 'center';
  }
  if (card.id === 'big') {
    const rows = card.rows.map((r) => ({ ...r, notes: r.parts.reduce<{ p: Part; spans: string[] }[]>((all, p) => {
      const same = all.find((x) => x.p.textHi === p.textHi);
      if (same) same.spans.push(spanWord(year, p.from, p.to, isEn));
      else all.push({ p, spans: [spanWord(year, p.from, p.to, isEn)] });
      return all;
    }, []) }));
    let y = 330;
    for (const r of rows) {
      dot(c, r.planet, 140, y + 50, 48, isEn);
      c.textAlign = 'left';
      block(c, isEn ? PLANET_NAMES_EN[r.planet] : PLANET_NAMES_HI[r.planet], 215, y, 700, 1, 66, gold, 700);
      yearBar(c, year, r.parts, y + 120, isEn);
      c.textAlign = 'left';
      let at = y + 258;
      for (const { p, spans } of r.notes.slice(0, 3)) {
        c.fillStyle = TONE[p.tone];
        c.beginPath();
        c.arc(108, at + 28, 13, 0, TAU);
        c.fill();
        const next = block(c, isEn ? p.textEn : p.textHi, 145, at, 860, 2, 46, '#FFFFFF', 600, 1.28);
        at = block(c, digits(spans.join(isEn ? ', and ' : ', फिर ')), 145, next, 860, 1, 34, 'rgba(255,255,255,0.8)', 500, 1.3) + 16;
      }
      y += 700;
    }
    c.textAlign = 'center';
  }
  if (card.id === 'months') {
    const [cx, cy] = [mid, 650];
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU - Math.PI / 2;
      const share = card.strong.reduce((n, p) => n + Math.max(0, Math.min((i + 1) / 12, p.to) - Math.max(i / 12, p.from)), 0) * 12;
      c.save();
      c.translate(cx, cy);
      c.rotate(a + Math.PI / 2);
      c.beginPath();
      c.moveTo(0, -110);
      c.bezierCurveTo(-92, -190, -66, -300, 0, -335);
      c.bezierCurveTo(66, -300, 92, -190, 0, -110);
      c.fillStyle = share > 0.35 ? TONE.good : 'rgba(255,255,255,0.1)';
      c.globalAlpha = share > 0.35 ? 0.45 + share * 0.55 : 1;
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = '#C9A55A';
      c.lineWidth = 3;
      c.stroke();
      c.restore();
      const names = isEn ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];
      c.fillStyle = share > 0.35 ? '#06130C' : 'rgba(255,255,255,0.82)';
      font(c, 38, 700);
      c.fillText(names[i], cx + Math.cos(a) * 235, cy + Math.sin(a) * 235 + 14);
    }
    dot(c, 'sun', cx, cy, 78, isEn);
    let y = 1080;
    c.textAlign = 'left';
    for (const p of card.strong.slice(0, 5)) {
      const room = 640 / Math.max(3, card.strong.length);
      const at = block(c, digits(spanWord(year, p.from, p.to, isEn)), 90, y, 900, 1, 50, gold, 700, 1.25);
      block(c, isEn ? p.textEn : p.textHi, 90, at, 900, card.strong.length > 3 ? 1 : 2, 44, '#FFFFFF', 500, 1.25);
      y += room;
    }
    c.textAlign = 'center';
  }
  c.fillStyle = 'rgba(255,255,255,0.78)';
  font(c, 34, 500);
  c.textAlign = 'center';
  c.fillText(card.id === 'theme' || card.id === 'lord' ? '' : t('पारंपरिक ज्योतिष से', 'From traditional astrology'), mid, 1775);
  c.fillText('astro.privacy360.online', mid, 1835);
}

export async function loadCardFont(): Promise<void> {
  try {
    await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px 'Anek Devanagari Variable'`, 'मेरा साल 2027 Year')));
  } catch {
    // फ़ॉन्ट न मिले तो फ़ोन का अपना
  }
}
