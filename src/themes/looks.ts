/** Look से CSS के सारे रंग, और अपनी बनाई थीम को छोटे कोड में रखना-खोलना */
import { LOOKS } from './index';
import { COLORS, type Tone } from './colors';
import type { Look, LookColors } from './types';

/* ------------------------------ रंग का हिसाब ------------------------------ */

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hex = (c: readonly number[]) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
export const mix = (a: string, b: string, part: number) => { const [x, y] = [rgb(a), rgb(b)]; return hex(x.map((v, i) => v + (y[i] - v) * part)); };
const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const light = (h: string) => { const [r, g, b] = rgb(h).map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** oklch का कोण और गहराई */
function hue(h: string): { h: number; c: number } {
  const [r, g, b] = rgb(h).map(linear);
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  const [A, B] = [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  return { h: Math.round((Math.atan2(B, A) * 180) / Math.PI + 360) % 360, c: Math.min(0.17, Math.hypot(A, B)) };
}
/** कोई भी रंग चुना जाए, वह काले पर पढ़ा जा सके और उस पर लिखे अक्षर भी */
export function fitAccent(color: string, raised: string): { accent: string; onAccent: string } {
  let accent = color.toUpperCase();
  for (let i = 0; i < 20 && contrast(accent, raised) < 6; i++) accent = mix(accent, '#FFFFFF', 0.1);
  return { accent, onAccent: mix(accent, '#000000', 0.9) };
}

/** oklch से hex */
function fromTone(l: number, c: number, h: number): string {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const [x, y, z] = [l + 0.3963377774 * a + 0.2158037573 * b, l - 0.1055613458 * a - 0.0638541728 * b, l - 0.0894841775 * a - 1.291485548 * b].map((v) => v ** 3);
  const out = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
  return hex(out.map((v) => { const u = Math.min(1, Math.max(0, v)); return 255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055); }));
}
/** दो रंगों से पूरी गहरी रंगत: पहला बटन और रेखाएँ, दूसरा पन्ने की झलक */
export function paletteOf([main, page]: readonly [Tone, Tone], from: LookColors): LookColors {
  const tint = (k: number) => Math.min(0.055, page.c * k);
  const raised = fromTone(0.29, tint(0.5), page.h);
  return { ...from, page: fromTone(0.155, tint(0.28), page.h), card: fromTone(0.215, tint(0.4), page.h), raised, line: fromTone(0.36, tint(0.5), page.h), text: fromTone(0.965, 0.008, page.h), dim: fromTone(0.78, Math.min(0.03, page.c * 0.25), page.h), ...fitAccent(fromTone(0.79, Math.max(0.03, main.c), main.h), raised) };
}
/** थीम पर चुना हुआ रंग लगाना; कुंडली के रंग जन्म विवरण से आते हैं, न हों तो थीम के अपने रंग */
export function paint(look: Look, kundali: readonly [Tone, Tone] | null): Look {
  const id = look.color ?? 'own';
  if (id === 'kundali') return kundali ? { ...look, colors: paletteOf(kundali, look.colors) } : look;
  if (id.startsWith('#')) return { ...look, colors: { ...look.colors, ...fitAccent(id, look.colors.raised) } };
  const set = COLORS.find((x) => x.id === id);
  return set ? { ...look, colors: set.colors ?? paletteOf(set.tones!, look.colors) } : look;
}

const STEPS: [number, number, number][] = [[50, 0.98, 0.12], [100, 0.95, 0.28], [200, 0.905, 0.5], [300, 0.85, 0.72], [400, 0.78, 0.92], [500, 0.69, 1], [600, 0.57, 1], [700, 0.49, 0.92], [800, 0.42, 0.8], [900, 0.36, 0.65], [950, 0.26, 0.45]];

export function lookVars(look: Look, highContrast: boolean): Record<string, string> {
  const c = look.colors;
  const dim = highContrast ? mix(c.dim, c.text, 0.6) : c.dim;
  const line = highContrast ? mix(c.line, c.text, 0.45) : c.line;
  const tone = hue(c.accent);
  const soft = (x: string) => mix(c.card, x, 0.17);
  const pale = (x: string) => mix(x, '#FFFFFF', 0.45);
  const high = mix(c.raised, c.text, 0.07);
  const vars: Record<string, string> = {
    '--app-ink': c.page, '--app-ink-soft': c.raised, '--app-solid': c.accent, '--app-solid-fg': c.onAccent, '--app-text': c.text, '--app-dim': dim, '--app-line': line,
    '--app-sun': c.accent, '--app-sun-fg': c.onAccent, '--app-page': c.page, '--app-canvas': c.page, '--app-tint': c.raised, '--app-card': c.card,
    '--app-go-soft': soft(c.good), '--app-go-text': pale(c.good), '--app-stop-soft': soft(c.bad), '--app-stop-text': pale(c.bad),
    '--color-go-lit': c.good, '--color-stop-lit': c.bad, '--app-bad-lit': c.bad,
    '--ui-background': c.page, '--ui-foreground': c.text, '--ui-card': c.card, '--ui-card-foreground': c.text, '--ui-popover': c.card, '--ui-popover-foreground': c.text,
    '--ui-primary': c.accent, '--ui-primary-foreground': c.onAccent, '--ui-secondary': c.raised, '--ui-secondary-foreground': c.text, '--ui-muted': c.raised, '--ui-muted-foreground': dim, '--ui-ring': c.accent,
    '--ui-border': line, '--ui-input': mix(c.line, c.text, 0.35),
    '--color-dark-primary': c.accent, '--color-dark-on-primary': c.onAccent, '--color-dark-primary-container': mix(c.card, c.accent, 0.28), '--color-dark-on-primary-container': pale(c.accent), '--color-dark-secondary': pale(c.accent),
    '--color-dark-background': c.page, '--color-dark-surface': c.page, '--color-dark-surface-dim': mix(c.page, '#000000', 0.3), '--color-dark-surface-bright': c.raised,
    '--color-dark-surface-container-lowest': mix(c.page, c.card, 0.7), '--color-dark-surface-container-low': c.card, '--color-dark-surface-container': mix(c.card, c.raised, 0.5), '--color-dark-surface-container-high': c.raised, '--color-dark-surface-container-highest': high, '--color-dark-surface-variant': c.raised,
    '--color-dark-on-surface': c.text, '--color-dark-on-background': c.text, '--color-dark-on-surface-variant': dim, '--color-dark-outline': mix(c.line, c.text, 0.4), '--color-dark-outline-variant': line,
    '--look-radius': `${look.radius}px`,
  };
  for (const [step, l, k] of STEPS) vars[`--color-theme-${step}`] = `oklch(${l} ${(tone.c * k).toFixed(4)} ${tone.h})`;
  return vars;
}

/* ------------------------------ अपनी बनाई थीम ------------------------------ */

export type MyLookId = `my-${string}`;
export interface Choices { base: (typeof LOOKS)[number]['id']; color: string; radius: number; heading: Look['heading']; space: Look['space'] }
export const RADII = [0, 8, 16] as const;
export const choicesOf = (look: Look): Choices => ({ base: LOOKS.find((l) => l.id === (look.base ?? look.id))!.id, color: look.color ?? 'own', radius: look.radius, heading: look.heading, space: look.space });

/** पूरी थीम सिर्फ़ इतने अक्षरों में: copper-rose-8-s-t या copper-E85D75-8-s-t। यही फ़ोन में सेव होता है और यही दूसरे फ़ोन पर डाला जाता है। */
export const codeOf = (c: Choices) => `${c.base}-${c.color.replace('#', '')}-${c.radius}-${c.heading === 'serif' ? 'k' : 's'}-${c.space === 'tight' ? 't' : 'n'}`;
export function readCode(raw: string): Choices | null {
  const m = /^([a-z]+)-([0-9A-F]{6}|[a-z]+)-(\d{1,2})-([ks])-([tn])$/i.exec(raw.trim());
  const base = m && LOOKS.find((l) => l.id === m[1].toLowerCase());
  if (!m || !base) return null;
  const named = m[2].toLowerCase();
  const color = named === 'own' || named === 'kundali' || COLORS.some((x) => x.id === named) ? named : /^[0-9A-F]{6}$/i.test(m[2]) ? `#${m[2].toUpperCase()}` : null;
  if (!color) return null;
  return { base: base.id, color, radius: Math.min(20, Number(m[3])), heading: m[4].toLowerCase() === 'k' ? 'serif' : 'sans', space: m[5].toLowerCase() === 't' ? 'tight' : 'normal' };
}
export function myLook(code: string): Look | null {
  const c = readCode(code);
  if (!c) return null;
  const base: Look = LOOKS.find((l) => l.id === c.base)!;
  return { ...base, id: `my-${codeOf(c)}`, base: base.id, color: c.color, radius: c.radius, heading: c.heading, space: c.space };
}
/** चुनाव से पहचान; थीम जैसी की तैसी हो तो सीधा उसका नाम */
export const idOf = (c: Choices): (typeof LOOKS)[number]['id'] | MyLookId => (codeOf(c) === codeOf(choicesOf(LOOKS.find((l) => l.id === c.base)!)) ? c.base : `my-${codeOf(c)}`);
/** चुनी हुई पहचान से थीम; पुराने रंगों के लिए null */
export const findLook = (id: string): Look | null => LOOKS.find((l) => l.id === id) ?? (id.startsWith('my-') ? myLook(id.slice(3)) : null);

const MINE_KEY = 'ui.myLooks';
export const MAX_MINE = 6;
export function loadMine(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(MINE_KEY) ?? '[]');
    return Array.isArray(list) ? [...new Set(list.filter((x): x is string => typeof x === 'string' && readCode(x) !== null))].slice(0, MAX_MINE) : [];
  } catch {
    return [];
  }
}
export function saveMine(list: string[]): void {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(list.slice(0, MAX_MINE)));
  } catch {
    // ignore
  }
}
