/**
 * चल रही महादशा का फल (फलदीपिका 19-20, बृहत् पाराशर होरा शास्त्र 47-48)
 *  - ग्रह नीच, शत्रु राशि, अस्त या 6, 8, 12 में हो तो कमज़ोर फल, वरना अच्छा (फलदीपिका 20.14; पाराशर 47.5-6)
 *  - 2, 3, 6, 7, 8, 11, 12 के स्वामी बली हों तो दोनों ग्रंथ टकराते हैं; वहाँ फल नहीं, यही बात लिखी जाती है
 */
import data from '../data/rules/dasha.json';
import type { RuleTone } from './bookRules';
import type { BookCode } from './grahaBhava';
import { RASHI_LORD_KEY } from './jyotishCore';
import { buildNormalizedPlanetMap } from './planetNormalizer';
import type { KundaliData, PlanetKey } from './vedicKundali';

export interface DashaLine { hi: string; en: string; books: BookCode[]; also?: Partial<Record<BookCode, string>> }
interface PlanetRule { good: DashaLine; weak: DashaLine; pd: string; bp: string }
interface LordRule { good: DashaLine | null; weak: DashaLine; pdGood: string; pdWeak: string; bp: string }
export interface AntarRule { tone: RuleTone; hi: string; en: string; sv?: string; jp?: string; hs?: string; pd?: string }
export const DASHA_RULES = data as unknown as { planets: Record<PlanetKey, PlanetRule>; lords: Record<string, LordRule>; antar: Record<string, AntarRule> };

const okLine = (l: DashaLine | null) => l === null || Boolean(l.hi && l.en && l.books.length + Object.keys(l.also ?? {}).length >= 2);
if (
  Object.keys(DASHA_RULES.planets).length !== 9 || Object.keys(DASHA_RULES.lords).length !== 12 ||
  !Object.values(DASHA_RULES.planets).every((p) => p.good && p.weak && okLine(p.good) && okLine(p.weak)) ||
  !Object.values(DASHA_RULES.lords).every((p) => p.weak && okLine(p.good) && okLine(p.weak)) ||
  !Object.values(DASHA_RULES.antar).every((a) => a.hi && a.en && [a.sv, a.jp, a.hs, a.pd].filter(Boolean).length >= 2 && ['good', 'mixed', 'care'].includes(a.tone))
) throw new Error('dasha.json is wrong');

export type DashaState = 'good' | 'mixed' | 'weak';
const houseOf = (k: KundaliData, key: PlanetKey) => ((k.planets.find((p) => p.key === key)!.rashiIndex - k.lagnaRashiIndex + 12) % 12) + 1;

/** केतु तभी अच्छा: भाव 3 या 11 (पाराशर 47.72-77, सर्वार्थ चिन्तामणि 16.34, 16.42) या गुरु-शुक्र साथ हों या देखें (16.45; जातक पारिजात 18.155) */
function ketuHelped(k: KundaliData): boolean {
  const house = houseOf(k, 'ketu');
  const from = (p: PlanetKey) => (house - houseOf(k, p) + 12) % 12;
  return house === 3 || house === 11 || [0, 6].includes(from('venus')) || [0, 4, 6, 8].includes(from('jupiter'));
}

/** अच्छी जगह या कमज़ोर; उच्च या स्वराशि का ग्रह बुरे भाव में हो तो मिला-जुला */
export function dashaState(k: KundaliData, key: PlanetKey): DashaState {
  const p = k.planets.find((x) => x.key === key)!;
  const house = houseOf(k, key);
  if (key === 'ketu') return [2, 8, 12].includes(house) || !ketuHelped(k) ? 'weak' : 'good';
  // राहु: 8, 12 खराब (दोनों ग्रंथ); छठे पर मत अलग
  if (key === 'rahu') return house === 8 || house === 12 ? 'weak' : house === 6 ? 'mixed' : 'good';
  const waning = key === 'moon' && (p.siderealLon - k.planets.find((x) => x.key === 'sun')!.siderealLon + 360) % 360 >= 240;
  const bad = [6, 8, 12].includes(house) || p.dignity === 'debilitated' || p.dignity === 'enemy' || buildNormalizedPlanetMap(k)[key].isCombust || waning;
  const strong = p.dignity === 'exalted' || p.dignity === 'own';
  return !bad ? 'good' : strong ? 'mixed' : 'weak';
}

export interface DashaFal {
  planet: PlanetKey;
  house: number;
  state: DashaState;
  lines: { line: DashaLine; ref: { pd: string; bp: string } }[];
  /** जिन भावों पर दोनों ग्रंथ टकराते हैं */
  disputed: number[];
  /** केतु केंद्र, त्रिकोण या छठे में: पाराशर अच्छा कहते हैं, बाकी ग्रंथ कठिन */
  ketuDisputed: boolean;
  houses: { house: number; lines: { line: DashaLine; ref: { pd: string; bp: string } }[] }[];
}

export function dashaFal(k: KundaliData, key: PlanetKey): DashaFal {
  const state = dashaState(k, key);
  const wantGood = state !== 'weak';
  const wantWeak = state !== 'good';
  const p = DASHA_RULES.planets[key];
  const owned = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => RASHI_LORD_KEY[(k.lagnaRashiIndex + h - 1) % 12] === key);
  const ref = { pd: p.pd, bp: p.bp };
  return {
    planet: key,
    house: houseOf(k, key),
    state,
    lines: [...(wantGood ? [{ line: p.good, ref }] : []), ...(wantWeak ? [{ line: p.weak, ref }] : [])],
    ketuDisputed: key === 'ketu' && state === 'weak' && ![2, 8, 12].includes(houseOf(k, key)),
    disputed: wantGood ? owned.filter((h) => !DASHA_RULES.lords[h].good) : [],
    houses: owned
      .map((h) => {
        const r = DASHA_RULES.lords[h];
        return {
          house: h,
          lines: [
            ...(wantGood && r.good ? [{ line: r.good, ref: { pd: r.pdGood, bp: r.bp } }] : []),
            ...(wantWeak ? [{ line: r.weak, ref: { pd: r.pdWeak, bp: r.bp } }] : []),
          ],
        };
      })
      .filter((h) => h.lines.length > 0),
  };
}

/** फलदीपिका 20.29: अन्तर्दशा स्वामी महादशा स्वामी से 6, 8, 12 में हो तो तनाव; बाकी जगह अच्छा */
export function antarRelation(k: KundaliData, maha: PlanetKey, antar: PlanetKey): { count: number; good: boolean } | null {
  if (maha === antar) return null;
  const count = ((houseOf(k, antar) - houseOf(k, maha) + 12) % 12) + 1;
  return { count, good: ![6, 8, 12].includes(count) };
}

/**
 * अन्तर्दशा का फल, जहाँ कम से कम दो ग्रंथ सहमत हों (81 में से 79 जोड़ियाँ):
 * सारावली 42.12-53, जातक पारिजात 18.63-167, फलदीपिका 21.3-83, होरासार 18.9-56। शनि-शनि और गुरु-केतु पर टकराव है, वे डेटा में नहीं हैं।
 */
export const antarFal = (maha: PlanetKey, antar: PlanetKey): AntarRule | null => DASHA_RULES.antar[`${maha}-${antar}`] ?? null;
