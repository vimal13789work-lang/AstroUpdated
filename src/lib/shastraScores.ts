/**
 * जैमिनी, केपी, नंदी नाड़ी, वास्तु और हथेली के अंक, हर एक अपने ही शास्त्र के नियम से।
 * सबका कच्चा अंक 0..100 है; एक पैमाने पर `calibrateScore` लाता है।
 */
import { RASHI_LORD_KEY, RASHI_NAMES_EN, RASHI_NAMES_HI } from './jyotishCore';
import type { KundaliData, PlanetKey } from './vedicKundali';
import { getExactKPSubLords, kpShift, type KPAnalysisReport } from './kpAstrologyEngine';
import { calculateJaiminiCharaDasha, type JaiminiReport } from './jaiminiSutramEngine';
import { placed } from './threeSigns';
import type { PalmSelection } from './bhavishyaVidyaEngine';

const clamp = (v: number) => Math.max(5, Math.min(98, v));
const signOf = (k: KundaliData, key: PlanetKey) => k.planets.find((p) => p.key === key)?.rashiIndex ?? 0;
const from = (a: number, b: number) => ((b - a + 12) % 12) + 1;

/* ---------------------------------------------------------------- जैमिनी */

/** राशि दृष्टि: चर राशि बगल वाली छोड़ सब स्थिर को, स्थिर बगल वाली छोड़ सब चर को, द्विस्वभाव बाकी द्विस्वभाव को देखती है */
export function rashiSees(a: number, b: number): boolean {
  if (a === b) return false;
  const kind = a % 3;
  if (kind === 2) return b % 3 === 2;
  if (kind === 0) return b % 3 === 1 && b !== (a + 1) % 12;
  return b % 3 === 0 && b !== (a + 11) % 12;
}

/** के. एन. राव की रीति: इन राशियों की अन्तर्दशा आगे की ओर, बाकी की पीछे की ओर; अपनी राशि सबसे आख़िर में */
const FORWARD = new Set([0, 4, 5, 6, 10, 11]);

export interface CharaNow { main: number; sub: number }
export function charaDashaAt(kundali: KundaliData, at: Date): CharaNow {
  const [h, m] = kundali.birthTimeStr.split(':').map(Number);
  const [y, mo, d] = kundali.birthDateStr.split('-').map(Number);
  let age = (at.getTime() - new Date(y, mo - 1, d, h, m).getTime()) / (365.2425 * 86_400_000);
  const list = calculateJaiminiCharaDasha(kundali, age);
  // पहला चक्र पूरा होने पर दूसरे चक्र में हर राशि को 12 में से बचे साल मिलते हैं
  const spans = [...list.map((p) => [p.rashiIndex, p.years]), ...list.map((p) => [p.rashiIndex, 12 - p.years])];
  let i = 0;
  age = Math.max(0, age);
  while (i < spans.length - 1 && age >= spans[i][1]) age -= spans[i++][1];
  const [main, years] = spans[i];
  const n = Math.min(11, Math.floor((age / Math.max(0.01, years)) * 12));
  const step = FORWARD.has(main) ? 1 : -1;
  return { main, sub: (((main + step * (n + 1)) % 12) + 12) % 12 };
}

const SOFT: Partial<Record<PlanetKey, number>> = { jupiter: 1, venus: 0.8, mercury: 0.6, moon: 0.5, sun: -0.3, ketu: -0.3, mars: -0.6, saturn: -0.7, rahu: -0.8 };

/** एक राशि की दशा कैसी रहेगी */
function signValue(kundali: KundaliData, jaimini: JaiminiReport, sign: number): number {
  let v = 0;
  const karaka = (i: number) => jaimini.charaKarakas[i]?.planetKey;
  for (const p of kundali.planets) {
    const here = p.rashiIndex === sign;
    if (!here && !rashiSees(p.rashiIndex, sign)) continue;
    const w = here ? 1 : 0.6;
    v += w * (SOFT[p.key] ?? 0) * 7;
    // आत्मकारक और अमात्यकारक राशि को जगाते हैं, ज्ञातिकारक अड़चन लाता है
    if (p.key === karaka(0)) v += w * 6;
    if (p.key === karaka(1)) v += w * 5;
    if (p.key === karaka(5)) v -= w * 6;
  }
  // दशा राशि से 3 और 6 में पाप ग्रह बल देते हैं; 8 और 12 में रुकावट
  for (const p of kundali.planets) {
    const h = from(sign, p.rashiIndex);
    const soft = SOFT[p.key] ?? 0;
    if ((h === 3 || h === 6) && soft < 0) v += 3;
    if ((h === 8 || h === 12) && soft < 0) v -= 3;
    if ([4, 5, 7, 9, 10].includes(h) && soft > 0) v += 2 * soft;
  }
  const lord = RASHI_LORD_KEY[sign];
  v += (placed(lord, signOf(kundali, lord)) - 62) * 0.25;
  // लग्न और आरूढ़ लग्न से जगह: 11वाँ लाभ, 12वाँ खर्च
  const house = from(kundali.lagnaRashiIndex, sign);
  v += [0, 3, 2, 1, 2, 4, -3, 2, -5, 5, 5, 5, -5][house];
  const al = jaimini.arudhaPadas[0]?.rashiIndex;
  if (al !== undefined) {
    const x = from(al, sign);
    if (x === 11) v += 6;
    if (x === 12) v -= 5;
    if ([1, 5, 9, 10].includes(x)) v += 2;
  }
  return v;
}

export function jaiminiNow(kundali: KundaliData, jaimini: JaiminiReport, at: Date) {
  const now = charaDashaAt(kundali, at);
  const raw = 60 + signValue(kundali, jaimini, now.main) * 0.6 + signValue(kundali, jaimini, now.sub) * 0.4;
  return {
    ...now,
    score: Math.round(clamp(raw)),
    labelHi: `${RASHI_NAMES_HI[now.main]}–${RASHI_NAMES_HI[now.sub]}`,
    labelEn: `${RASHI_NAMES_EN[now.main]}–${RASHI_NAMES_EN[now.sub]}`,
  };
}

/* -------------------------------------------------------------------- केपी */

/** [अच्छे भाव, रोकने वाले भाव] */
export const KP_GENERAL: readonly [number[], number[]] = [[1, 2, 3, 6, 9, 10, 11], [8, 12]];
export const KP_CAREER: readonly [number[], number[]] = [[2, 6, 10, 11], [5, 8, 9, 12]];

/** ग्रह जिन भावों का कार्येश है, बल के क्रम से (A 4, B 3, C 2, D 1); -1..1 */
export function kpPromise(kp: KPAnalysisReport, key: PlanetKey, [good, bad]: readonly [number[], number[]]): number {
  const s = kp.significators[key];
  let yes = 0;
  let no = 0;
  ([[s.levelAHouses, 4], [s.levelBHouses, 3], [s.levelCHouses, 2], [s.levelDHouses, 1]] as const).forEach(([houses, w]) =>
    houses.forEach((h) => {
      if (good.includes(h)) yes += w;
      else if (bad.includes(h)) no += w * 1.6;
    })
  );
  return (yes - no) / Math.max(4, yes + no);
}

/**
 * केपी में फल तब मिलता है जब चल रही दशा के ग्रह अच्छे भावों के कार्येश हों, उनके उप-स्वामी मना न करें,
 * और गोचर का चन्द्र भी वैसे ही ग्रहों के नक्षत्र और उप में हो।
 */
export function kpNow(
  kundali: KundaliData, kp: KPAnalysisReport, lords: PlanetKey[], sky: KundaliData, houses: readonly [number[], number[]] = KP_GENERAL
): number {
  const shift = kpShift(kundali);
  const lonOf = (k: KundaliData, key: PlanetKey) => (k.planets.find((p) => p.key === key)?.siderealLon ?? 0) + kpShift(k);
  const w = [0.45, 0.33, 0.22];
  let dasha = 0;
  lords.slice(0, 3).forEach((key, i) => {
    const natal = kundali.planets.find((p) => p.key === key);
    if (!natal) return;
    const sub = getExactKPSubLords(natal.siderealLon + shift).subLord;
    // ग्रह का फल उसका अपना, स्वीकृति उप-स्वामी की
    dasha += w[i] * (kpPromise(kp, key, houses) * 0.6 + kpPromise(kp, sub, houses) * 0.4);
  });
  const moon = getExactKPSubLords(lonOf(sky, 'moon'));
  const sun = getExactKPSubLords(lonOf(sky, 'sun'));
  const transit = kpPromise(kp, moon.nakshatraLord, houses) * 0.45 + kpPromise(kp, moon.subLord, houses) * 0.35 + kpPromise(kp, sun.nakshatraLord, houses) * 0.2;
  return Math.round(clamp(50 + dasha * 26 + transit * 16));
}

/* -------------------------------------------------------------- नंदी नाड़ी */

/** नाड़ी में राशियों का जोड़: साथ या त्रिकोण सबसे मज़बूत, फिर 2-12, फिर सामने */
const nadiLink = (a: number, b: number) => ({ 1: 1, 5: 0.9, 9: 0.9, 2: 0.55, 12: 0.45, 7: 0.6 })[from(a, b)] ?? 0;

/** जोड़ी का फल: गुरु = जीव, शनि = कर्म, शुक्र = धन और साथी */
const NADI_PAIRS: [PlanetKey, PlanetKey, number][] = [
  ['jupiter', 'saturn', 9], ['jupiter', 'venus', 6], ['jupiter', 'mercury', 6], ['jupiter', 'sun', 6], ['jupiter', 'moon', 5],
  ['saturn', 'venus', 7], ['saturn', 'mercury', 6], ['saturn', 'sun', -4], ['saturn', 'mars', -7], ['saturn', 'moon', -4],
  ['saturn', 'ketu', -6], ['saturn', 'rahu', -3], ['jupiter', 'rahu', -5], ['jupiter', 'ketu', -2], ['jupiter', 'mars', 3], ['venus', 'mars', -2],
];
/** गोचर: चलता गुरु या शनि जन्म के कारक ग्रहों को छुए तब फल का समय आता है */
const NADI_TRANSIT: [PlanetKey, PlanetKey, number][] = [
  ['jupiter', 'jupiter', 5], ['jupiter', 'saturn', 8], ['jupiter', 'venus', 6], ['jupiter', 'sun', 4], ['jupiter', 'moon', 4], ['jupiter', 'mercury', 4],
  ['saturn', 'jupiter', 3], ['saturn', 'saturn', -2], ['saturn', 'venus', 2], ['saturn', 'sun', -6], ['saturn', 'moon', -6], ['saturn', 'mars', -6],
  ['rahu', 'jupiter', -4], ['rahu', 'moon', -4], ['ketu', 'saturn', -5], ['ketu', 'venus', -4],
];
export function nadiNow(kundali: KundaliData, sky: KundaliData): number {
  const birth = NADI_PAIRS.reduce((t, [a, b, v]) => t + v * nadiLink(signOf(kundali, a), signOf(kundali, b)), 0);
  const now = NADI_TRANSIT.reduce((t, [a, b, v]) => t + v * nadiLink(signOf(sky, a), signOf(kundali, b)), 0);
  return Math.round(clamp(58 + birth * 0.8 + now * 1.2));
}

/* ------------------------------------------------------------------ वास्तु */

/** लग्न की दिशा कितनी मज़बूत है, और अवधि में कितने हिस्से में वही दिशा-शूल है (0..1) */
export function vastuNow(kundali: KundaliData, directionBalance: number, shoolShare: number): number {
  const lord = RASHI_LORD_KEY[kundali.lagnaRashiIndex];
  return Math.round(clamp(directionBalance * 0.6 + placed(lord, signOf(kundali, lord)) * 0.4 - shoolShare * 16));
}

/* ------------------------------------------------------------------ हथेली */

const LINE_MEANING = {
  lifeLine: { 'deep-long': 82, forked: 66, chained: 44 },
  headLine: { straight: 74, sloping: 68, 'short-sharp': 56 },
  heartLine: { 'curved-up': 76, branched: 66, 'straight-deep': 56 },
  fateLine: { 'clear-saturn': 82, 'broken-shift': 50, subtle: 54 },
} as const;
const SIGN_MEANING: Record<PalmSelection['signs'][number], number> = { chakra: 5, trishul: 5, fish: 5, star: 3, cross: -5, island: -7 };

/** अंक रेखा के मतलब से; रेखा कितनी गहरी है उससे सिर्फ़ थोड़ा फ़र्क, क्योंकि गहराई रोशनी से भी बदलती है */
export function palmMeaning(sel: PalmSelection, lines: { strength: number }[] = []): number {
  const base = LINE_MEANING.lifeLine[sel.lifeLine] * 0.28 + LINE_MEANING.headLine[sel.headLine] * 0.24 + LINE_MEANING.heartLine[sel.heartLine] * 0.22 + LINE_MEANING.fateLine[sel.fateLine] * 0.26;
  const marks = [...new Set(sel.signs)].reduce((t, s) => t + SIGN_MEANING[s], 0);
  const depth = lines.length ? lines.reduce((t, l) => t + l.strength, 0) / lines.length - 80 : 0;
  return Math.round(clamp(base + Math.max(-9, Math.min(9, marks)) + Math.max(-4, Math.min(4, depth * 0.3))));
}
