/** साल की कहानी: सारे नतीजे उन्हीं इंजनों से जो वर्षफल, दशा और गोचर के पन्नों पर हैं; यहाँ सिर्फ़ चुने और छोटे किए गए। */
import type { CityLocation } from '../data/indianCities';
import { gocharFal, type RuleTone } from './bookRules';
import { antarFal } from './dashaFal';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from './jyotishCore';
import { computeUpcomingPlanetaryIngresses } from './planetaryIngress';
import { daySkyKundali } from './daySky';
import { calculateVarshaphal } from './varshaphalAndPrashna';
import type { KundaliData, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';

export interface Part { from: number; to: number; tone: RuleTone; hi: string; en: string; textHi: string; textEn: string }
export type YearCard =
  | { id: 'cover'; name: string; rashi: number; planets: { key: PlanetKey; lon: number }[]; tone: RuleTone; startsHi: string; startsEn: string }
  | { id: 'theme'; house: number; tone: RuleTone; textHi: string; textEn: string }
  | { id: 'lord'; planet: PlanetKey; strength: number; textHi: string; textEn: string }
  | { id: 'phase'; parts: Part[] }
  | { id: 'big'; rows: { planet: 'jupiter' | 'saturn'; parts: Part[] }[] }
  | { id: 'months'; strong: Part[] };
export interface YearStory { year: number; cards: YearCard[] }

/** नवंबर से अगला साल, नहीं तो यही */
export const storyYear = (now: Date): number => now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0);

const MONTH_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** साल का हिस्सा 0..1 से तारीख */
export function dayOf(year: number, part: number): { day: number; month: number } {
  const d = new Date(year, 0, 1 + Math.min(364, Math.round(part * 365)));
  return { day: d.getDate(), month: d.getMonth() };
}
export function spanWord(year: number, from: number, to: number, isEn: boolean): string {
  const w = (p: number, end: boolean) => {
    const { day, month } = dayOf(year, end ? Math.max(0, p - 1 / 365) : p);
    return isEn ? `${day} ${MONTH_EN[month]}` : `${day} ${MONTH_HI[month]}`;
  };
  if (from <= 0.004 && to >= 0.996) return isEn ? 'All year' : 'पूरा साल';
  if (from <= 0.004) return isEn ? `Until ${w(to, true)}` : `${w(to, true)} तक`;
  if (to >= 0.996) return isEn ? `From ${w(from, false)}` : `${w(from, false)} से`;
  return isEn ? `${w(from, false)} to ${w(to, true)}` : `${w(from, false)} से ${w(to, true)}`;
}

export function buildYearStory(kundali: KundaliData, dasha: VimshottariResult, birthCity: CityLocation, city: CityLocation, year: number): YearStory {
  const start = Date.UTC(year, 0, 1) - city.tzOffset * 3600000;
  const end = Date.UTC(year + 1, 0, 1) - city.tzOffset * 3600000;
  const part = (ms: number) => Math.min(1, Math.max(0, (ms - start) / (end - start)));
  // दशा की तारीखें शहर की घड़ी में हैं, इसलिए साल की हद भी उसी घड़ी से
  const [jan1, nextJan1] = [new Date(year, 0, 1), new Date(year + 1, 0, 1)];
  const partOfYear = (d: Date) => Math.min(1, Math.max(0, (d.getTime() - jan1.getTime()) / (nextJan1.getTime() - jan1.getTime())));
  const moon = kundali.planets.find((p) => p.key === 'moon')!.rashiIndex;
  const now = calculateVarshaphal(kundali, year, birthCity);
  const [bm, bd] = kundali.birthDateStr.split('-').slice(1).map(Number);

  const phases: Part[] = dasha.mahadashas.flatMap((m) =>
    m.antardashas.filter((a) => a.endDate > jan1 && a.startDate < nextJan1).map((a) => {
      const [mk, ak] = [m.planet.key as PlanetKey, a.planet.key as PlanetKey];
      const f = antarFal(mk, ak);
      return {
        from: partOfYear(a.startDate), to: partOfYear(a.endDate), tone: f?.tone ?? 'mixed',
        hi: `${PLANET_NAMES_HI[mk]} में ${PLANET_NAMES_HI[ak]}`, en: `${PLANET_NAMES_EN[ak]} in ${PLANET_NAMES_EN[mk]}`,
        textHi: f?.hi ?? 'इस दौर पर ग्रंथ एकमत नहीं हैं।', textEn: f?.en ?? 'The texts do not agree on this phase.',
      } satisfies Part;
    }),
  );

  const jan = new Date(year, 0, 1, 12);
  const sky = daySkyKundali(jan, city);
  const moves = computeUpcomingPlanetaryIngresses({ anchorDate: new Date(year, 0, 1), horizonDays: 365 }).ingresses;
  const track = (planet: 'jupiter' | 'saturn' | 'sun'): Part[] => {
    const parts: Part[] = [];
    const add = (rashi: number, from: number, to: number) => {
      const house = ((rashi - moon + 12) % 12) + 1;
      const f = gocharFal(planet, house);
      parts.push({ from, to, tone: f.tone, hi: RASHI_NAMES_HI[rashi], en: RASHI_NAMES_EN[rashi], textHi: f.hi, textEn: f.en });
    };
    let rashi = sky.planets.find((p) => p.key === planet)!.rashiIndex;
    let from = 0;
    for (const e of moves.filter((x) => x.planetKey === planet && x.ingressTimestampMs > start && x.ingressTimestampMs < end).sort((a, b) => a.ingressTimestampMs - b.ingressTimestampMs)) {
      add(rashi, from, part(e.ingressTimestampMs));
      rashi = e.toRashiIndex;
      from = part(e.ingressTimestampMs);
    }
    add(rashi, from, 1);
    return parts;
  };
  const big = (['jupiter', 'saturn'] as const).map((planet) => ({ planet, parts: track(planet) }));

  const strong = track('sun').filter((p) => p.tone === 'good');

  return {
    year,
    cards: [
      { id: 'cover', name: kundali.name, rashi: moon, planets: kundali.planets.map((p) => ({ key: p.key, lon: p.siderealLon })), tone: now.yearTone, startsHi: `${bd} ${MONTH_HI[bm - 1]}`, startsEn: `${bd} ${MONTH_EN[bm - 1]}` },
      { id: 'theme', house: now.muntha.houseInVarsha, tone: now.muntha.quality === 'caution' ? 'care' : 'good', textHi: now.muntha.interpretationHi.replace(/^मुंथा भाव \d+ में: /, ''), textEn: now.muntha.interpretationEn.replace(/^Muntha in house \d+: /, '') },
      { id: 'lord', planet: now.varshesh.planetKey, strength: now.varshesh.strength, textHi: now.varshesh.interpretationHi, textEn: now.varshesh.interpretationEn },
      { id: 'phase', parts: phases },
      { id: 'big', rows: big },
      { id: 'months', strong },
    ],
  };
}
