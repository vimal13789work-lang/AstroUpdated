/**
 * थीम इंजन: कुंडली के शुभ ग्रहों के रंगों से पूरी साइट के रंग बनाता है।
 *
 * शुभ ग्रह = लग्नेश (1), पंचमेश (5), भाग्येश (9) और योगकारक। चल रही महादशा का ग्रह (जो उम्र के साथ बदलता है)
 * इनमें से हो तो वही मुख्य रंग देता है, नहीं तो लग्नेश। 6, 8, 12 भाव के स्वामी तभी आते हैं जब वे ऊपर वालों में भी हों।
 * उम्र से रंगों की चमक तय होती है: 30 से कम में खिले हुए, 60 के बाद हल्के और शांत।
 */
import type { AccentPaletteId } from './uxEnhancements';
import type { KundaliData, PlanetKey } from './vedicKundali';
import { findLook, lookVars, paint } from '../themes/looks';
import { RASHI_LORD_KEY, analyzeLagnaFunctionalNature } from './advancedParashariEngine';

type Pair = readonly [hi: string, en: string];
/** h = रंग का कोण, c = गहराई (oklch) */
interface Tone {
  h: number;
  c: number;
}
interface PlanetColor extends Tone {
  planet: Pair;
  color: Pair;
}

export const PLANET_THEME: Record<PlanetKey, PlanetColor> = {
  sun: { h: 50, c: 0.165, planet: ['सूर्य', 'Sun'], color: ['केसरिया', 'saffron'] },
  moon: { h: 235, c: 0.05, planet: ['चंद्र', 'Moon'], color: ['मोती जैसा सफ़ेद', 'pearl white'] },
  mars: { h: 27, c: 0.19, planet: ['मंगल', 'Mars'], color: ['लाल', 'red'] },
  mercury: { h: 155, c: 0.14, planet: ['बुध', 'Mercury'], color: ['हरा', 'green'] },
  jupiter: { h: 82, c: 0.15, planet: ['गुरु', 'Jupiter'], color: ['पीला', 'yellow'] },
  venus: { h: 355, c: 0.13, planet: ['शुक्र', 'Venus'], color: ['गुलाबी', 'pink'] },
  saturn: { h: 268, c: 0.15, planet: ['शनि', 'Saturn'], color: ['गहरा नीला', 'deep blue'] },
  rahu: { h: 250, c: 0.05, planet: ['राहु', 'Rahu'], color: ['स्लेटी नीला', 'slate blue'] },
  ketu: { h: 125, c: 0.06, planet: ['केतु', 'Ketu'], color: ['धूसर हरा', 'sage'] },
};

export interface KundaliTheme {
  planets: PlanetKey[];
  /** रंग लगाने का क्रम: बटन, पन्ना, बाकी */
  tones: PlanetKey[];
  swatches: string[];
  /** 30 से कम 1.1, 60 के बाद 0.75, बीच में 1 */
  vividness: number;
  reasonHi: string;
  reasonEn: string;
}

export function ageOn(birthDateStr: string, today: Date): number {
  const [y, m, d] = birthDateStr.split('-').map(Number);
  const age = today.getFullYear() - y;
  return today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d) ? age - 1 : age;
}

const swatch = (t: Tone, k: number) => `oklch(0.62 ${(t.c * k).toFixed(3)} ${t.h})`;

export function buildKundaliTheme(kundali: KundaliData, mahadashaLord: PlanetKey, today: Date): KundaliTheme {
  const lordOf = (house: number): PlanetKey => RASHI_LORD_KEY[(kundali.lagnaRashiIndex + house - 1) % 12];
  const lagnesh = lordOf(1);
  const good = [...new Set<PlanetKey>([lagnesh, ...analyzeLagnaFunctionalNature(kundali).yogakarakaKeys, lordOf(9), lordOf(5)])];
  const lead = good.includes(mahadashaLord) ? mahadashaLord : lagnesh;
  const planets = [lead, ...good.filter((p) => p !== lead)].slice(0, 3);
  const age = ageOn(kundali.birthDateStr, today);
  const vividness = age < 30 ? 1.1 : age >= 60 ? 0.75 : 1;

  // चंद्र का रंग सफ़ेद है: वह बटन पर नहीं, पन्ने पर लगता है
  const accent = planets.find((p) => p !== 'moon') ?? planets[0];
  const page = planets.includes('moon') ? 'moon' : (planets.find((p) => p !== accent) ?? accent);
  const tones = [accent, page, planets.find((p) => p !== accent && p !== page) ?? accent];

  const list = (lang: 0 | 1) => planets.map((p) => `${PLANET_THEME[p].planet[lang]} (${PLANET_THEME[p].color[lang]})`).join(', ');
  const byDasha = lead === mahadashaLord;
  return {
    planets,
    tones,
    swatches: planets.map((p) => swatch(PLANET_THEME[p], vividness)),
    vividness,
    reasonHi: `आपकी कुंडली के शुभ ग्रह: ${list(0)}। सबसे आगे ${PLANET_THEME[lead].planet[0]}, क्योंकि ${byDasha ? 'अभी उसी की महादशा चल रही है' : 'वह आपके लग्न का स्वामी है'}। बटन ${PLANET_THEME[accent].color[0]}, पन्ने पर हल्का-सा ${PLANET_THEME[page].color[0]}।`,
    reasonEn: `Good planets in your chart: ${list(1)}. ${PLANET_THEME[lead].planet[1]} comes first because ${byDasha ? 'its Mahadasha is running now' : 'it rules your ascendant'}. Buttons are ${PLANET_THEME[accent].color[1]}, the page has a hint of ${PLANET_THEME[page].color[1]}.`,
  };
}

/* ------------------------------ रंग से पूरी थीम ------------------------------ */

/** [चमक, गहराई का हिस्सा]; 700 और उससे गहरे पर सफ़ेद अक्षर साफ़ पढ़े जाते हैं */
const SCALE: [step: number, l: number, c: number][] = [
  [50, 0.98, 0.12], [100, 0.95, 0.28], [200, 0.905, 0.5], [300, 0.85, 0.72], [400, 0.78, 0.92], [500, 0.69, 1],
  [600, 0.57, 1], [700, 0.49, 0.92], [800, 0.42, 0.8], [900, 0.36, 0.65], [950, 0.26, 0.45],
];

const css = (l: number, c: number, h: number) => `oklch(${l} ${c.toFixed(4)} ${h})`;

/** मुख्य, दूसरे और तीसरे रंग से CSS के सारे रंग। शुभ/अशुभ/सावधानी के हरे, लाल, पीले रंग नहीं बदलते। */
function themeVars(tones: Tone[], k: number, dark: boolean, highContrast: boolean): Record<string, string> {
  const main = { h: tones[0].h, c: tones[0].c * k };
  const second = tones[1] ?? tones[0];
  const third = tones[2] ?? second;
  // मोती जैसे हल्के रंग में भी झलक दिखे, और गहरे रंग में पन्ना रंगीन न हो जाए
  const tint = (t: Tone, amount: number) => Math.min(0.03, Math.max(0.008, t.c * amount * k));
  const vars: Record<string, string> = {};
  for (const [step, l, c] of SCALE) vars[`--color-theme-${step}`] = css(l, main.c * c, main.h);
  Object.assign(vars, {
    '--color-light-primary': css(0.47, main.c * 0.95, main.h),
    '--color-light-primary-container': css(0.94, main.c * 0.3, main.h),
    '--color-light-on-primary-container': css(0.28, main.c * 0.6, main.h),
    '--color-light-secondary': css(0.47, second.c * k * 0.9, second.h),
    '--color-dark-primary': css(0.8, main.c * 0.8, main.h),
    '--color-dark-on-primary': css(0.2, main.c * 0.3, main.h),
    '--color-dark-primary-container': css(0.36, main.c * 0.6, main.h),
    '--color-dark-secondary': css(0.8, second.c * k * 0.7, second.h),
    // नई स्क्रीनों के रंग: गहरी पट्टी (ink), चमकीला साथी (sun), पन्ने की झलक (tint)
    '--app-ink': css(0.245, Math.min(main.c * 0.55, 0.085), main.h),
    '--app-ink-soft': css(dark ? 0.37 : 0.36, Math.min(main.c * 0.62, 0.1), main.h),
    '--app-solid': dark ? css(0.92, main.c * 0.2, main.h) : css(0.245, Math.min(main.c * 0.55, 0.085), main.h),
    '--app-solid-fg': dark ? css(0.2, Math.min(main.c * 0.4, 0.06), main.h) : '#FFFFFF',
    '--app-text': dark ? '#FFFFFF' : css(0.2, Math.min(main.c * 0.35, 0.05), main.h),
    '--app-dim': dark ? css(0.85, tint(main, 0.3), main.h) : css(0.4, Math.min(main.c * 0.35, 0.05), main.h),
    '--app-line': dark ? css(0.42, tint(main, 0.3), main.h) : css(0.85, tint(main, 0.2), main.h),
    '--app-sun': css(0.86, Math.min(second.c * k * 0.9, 0.14), second.h),
    '--app-sun-fg': css(0.2, Math.min(main.c * 0.35, 0.05), main.h),
    '--app-page': dark ? css(0.14, tint(main, 0.18), main.h) : css(0.972, tint(main, 0.07), main.h),
    '--app-canvas': dark ? css(0.14, tint(main, 0.18), main.h) : css(0.972, tint(main, 0.07), main.h),
    '--app-tint': dark ? css(0.29, tint(main, 0.28), main.h) : css(0.955, tint(main, 0.11), main.h),
    '--app-card': dark ? css(0.21, tint(main, 0.22), main.h) : '#FFFFFF',
    '--ui-primary': dark ? css(0.8, main.c * 0.8, main.h) : css(0.47, main.c * 0.95, main.h),
    '--ui-primary-foreground': dark ? css(0.2, main.c * 0.3, main.h) : '#FFFFFF',
    '--ui-ring': css(dark ? 0.8 : 0.6, main.c, main.h),
    '--ui-background': dark ? css(0.17, tint(second, 0.2), second.h) : css(0.982, tint(second, 0.09), second.h),
    '--ui-card': dark ? css(0.215, tint(second, 0.22), second.h) : '#FFFFFF',
    '--ui-popover': dark ? css(0.225, tint(second, 0.22), second.h) : '#FFFFFF',
    '--ui-secondary': dark ? css(0.29, tint(third, 0.22), third.h) : css(0.955, tint(third, 0.18), third.h),
    '--ui-secondary-foreground': dark ? '#F8F5FF' : css(0.36, third.c * k * 0.7, third.h),
    '--ui-muted': dark ? css(0.255, tint(second, 0.2), second.h) : css(0.955, tint(second, 0.15), second.h),
  });
  if (!highContrast) {
    vars['--ui-border'] = dark ? css(0.42, tint(second, 0.25), second.h) : css(0.85, tint(second, 0.24), second.h);
    vars['--ui-input'] = dark ? css(0.55, tint(second, 0.25), second.h) : css(0.68, tint(second, 0.28), second.h);
  }
  return vars;
}

/** स्वर्ण रात: हमेशा गहरी; रंगों के साथ रूप भी अलग है (index.css में html[data-look="gold"], और components/gold) */
function goldVars(highContrast: boolean): Record<string, string> {
  const vars: Record<string, string> = { ...GOLD };
  for (const [step, l, c] of SCALE) vars[`--color-theme-${step}`] = css(l, 0.085 * c, 88);
  if (!highContrast) Object.assign(vars, { '--ui-border': '#3D392F', '--ui-input': '#7A725E' });
  return vars;
}
const GOLD: Record<string, string> = {
  '--app-ink': '#111112',
  '--app-ink-soft': '#2B2822',
  '--app-solid': '#E8D49A',
  '--app-solid-fg': '#1A1508',
  '--app-text': '#F8F5EC',
  '--app-dim': '#C2BCAD',
  '--app-line': '#3D392F',
  '--app-sun': '#E8D49A',
  '--app-sun-fg': '#1A1508',
  '--app-page': '#0B0B0C',
  '--app-canvas': '#0B0B0C',
  '--app-tint': '#262420',
  '--app-card': '#19191A',
  '--app-go-soft': '#12301F',
  '--app-go-text': '#B9F0D0',
  '--app-stop-soft': '#3A1518',
  '--app-stop-text': '#FFC9CC',
  '--ui-background': '#0B0B0C',
  '--ui-foreground': '#F8F5EC',
  '--ui-card': '#19191A',
  '--ui-card-foreground': '#F8F5EC',
  '--ui-popover': '#1D1D1E',
  '--ui-popover-foreground': '#F8F5EC',
  '--ui-primary': '#E8D49A',
  '--ui-primary-foreground': '#1A1508',
  '--ui-secondary': '#2B2822',
  '--ui-secondary-foreground': '#F8F5EC',
  '--ui-muted': '#232220',
  '--ui-muted-foreground': '#C2BCAD',
  '--ui-ring': '#E8D49A',
  '--color-dark-primary': '#E8D49A',
  '--color-dark-on-primary': '#1A1508',
  '--color-dark-primary-container': '#4A3C18',
  '--color-dark-on-primary-container': '#FBEFC8',
  '--color-dark-secondary': '#D9B66A',
  '--color-dark-background': '#0B0B0C',
  '--color-dark-surface': '#0B0B0C',
  '--color-dark-surface-dim': '#080808',
  '--color-dark-surface-bright': '#242322',
  '--color-dark-surface-container-lowest': '#161617',
  '--color-dark-surface-container-low': '#19191A',
  '--color-dark-surface-container': '#1E1E1F',
  '--color-dark-surface-container-high': '#272624',
  '--color-dark-surface-container-highest': '#312F2B',
  '--color-dark-surface-variant': '#262420',
  '--color-dark-on-surface': '#F8F5EC',
  '--color-dark-on-background': '#F8F5EC',
  '--color-dark-on-surface-variant': '#C2BCAD',
  '--color-dark-outline': '#8D8674',
  '--color-dark-outline-variant': '#3D392F',
};

/** हाथ से चुने रंग; 'classic' में साइट के मूल रंग */
const MANUAL: Partial<Record<AccentPaletteId, Tone[]>> = {
  rose: [{ h: 0, c: 0.17 }, { h: 315, c: 0.12 }],
  saffron: [{ h: 45, c: 0.17 }, { h: 78, c: 0.15 }],
  emerald: [{ h: 160, c: 0.13 }, { h: 118, c: 0.15 }],
  ocean: [{ h: 215, c: 0.12 }, { h: 50, c: 0.1 }],
  indigo: [{ h: 292, c: 0.17 }, { h: 355, c: 0.1 }],
};

/** कुंडली के दो रंग: बटन का और पन्ने का */
export const chartTones = (t: KundaliTheme): readonly [Tone, Tone] => [t.tones[0], t.tones[1]].map((p) => ({ h: PLANET_THEME[p].h, c: PLANET_THEME[p].c * t.vividness })) as [Tone, Tone];

export function resolveThemeVars(input: {
  auto: KundaliTheme | null;
  /** कुंडली के रंग, src/themes की थीम में रंग = kundali हो तब */
  chart?: KundaliTheme | null;
  palette: AccentPaletteId;
  dark: boolean;
  highContrast: boolean;
}): Record<string, string> {
  if (input.auto) return themeVars(input.auto.tones.map((p) => PLANET_THEME[p]), input.auto.vividness, input.dark, input.highContrast);
  if (input.palette === 'classic') return {};
  if (input.palette === 'gold') return goldVars(input.highContrast);
  const look = findLook(input.palette);
  if (look) return lookVars(paint(look, input.chart ? chartTones(input.chart) : null), input.highContrast);
  const tones = MANUAL[input.palette];
  return tones ? themeVars(tones, 1, input.dark, input.highContrast) : {};
}
