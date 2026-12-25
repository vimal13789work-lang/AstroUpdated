/**
 * भाव में ग्रह का फल। नियम: वही फल दिखे जो कम से कम दो ग्रंथों में मिले।
 * जहाँ ग्रंथ टकराते हैं वह पंक्ति डेटा में नहीं है; वह src/data/rules/pending.json में लिखी है।
 * PD फलदीपिका 8, BJ बृहज्जातक 20, JP जातक पारिजात 8, CC चमत्कारचिन्तामणि, SV सारावली 30, BP बृहत् पाराशर होरा शास्त्र
 */
import rows from '../data/rules/grahaBhava.json';
import yutiRows from '../data/rules/yuti.json';
import type { RuleTone } from './bookRules';
import { buildNormalizedPlanetMap } from './planetNormalizer';
import type { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';

export type BookCode = 'PD' | 'BJ' | 'JP' | 'CC' | 'SV' | 'BP' | 'HS' | 'SC';
export const BOOK_NAME: Record<BookCode, readonly [string, string]> = {
  PD: ['फलदीपिका', 'Phaladeepika'], BJ: ['बृहज्जातक', 'Brihat Jataka'], JP: ['जातक पारिजात', 'Jataka Parijata'], CC: ['चमत्कारचिन्तामणि', 'Chamatkara Chintamani'],
  SV: ['सारावली', 'Saravali'], BP: ['बृहत् पाराशर', 'Brihat Parashara'], HS: ['होरासार', 'Hora Sara'], SC: ['सर्वार्थ चिन्तामणि', 'Sarvartha Chintamani'],
};
interface Line { hi: string; en: string }
export interface GrahaBhavaRow extends Line {
  planet: PlanetKey;
  house: number;
  /** फलदीपिका, अध्याय 8 का श्लोक */
  verse: number;
  /** सारावली, अध्याय 30 का श्लोक */
  svVerse?: number;
  tone: RuleTone;
  books: BookCode[];
  when?: { good: Line; care: Line };
}

export function checkGrahaBhava(data: unknown): Map<string, GrahaBhavaRow> {
  const map = new Map<string, GrahaBhavaRow>();
  for (const r of data as GrahaBhavaRow[]) {
    const id = `${r.planet}-${r.house}`;
    const ok = r.hi && r.en && r.house >= 1 && r.house <= 12 && ['good', 'mixed', 'care'].includes(r.tone) && new Set(r.books).size >= 2 && r.books.every((b) => b in BOOK_NAME);
    if (!ok || map.has(id)) throw new Error(`grahaBhava.json: ${id}`);
    map.set(id, r);
  }
  return map;
}
const ROWS = checkGrahaBhava(rows);
export const grahaBhavaRow = (planet: PlanetKey, house: number): GrahaBhavaRow | null => ROWS.get(`${planet}-${house}`) ?? null;

/** बृहज्जातक 20.11: अच्छा फल उच्च में पूरा, स्वराशि में आधा, मित्र में चौथाई, शत्रु में उससे कम, नीच या अस्त में नहीं; अशुभ फल इसका उल्टा */
export type Share = 'full' | 'half' | 'quarter' | 'little' | 'none' | 'three-quarter' | null;
export function shareOf(p: Pick<KundaliPlanetPosition, 'key' | 'dignity'>, combust: boolean, tone: RuleTone): Share {
  if (tone === 'mixed' || p.key === 'rahu' || p.key === 'ketu') return null;
  const good = tone === 'good';
  if (p.dignity === 'debilitated' || combust) return good ? 'none' : 'full';
  if (p.dignity === 'exalted') return good ? 'full' : 'none';
  if (p.dignity === 'own') return good ? 'half' : 'quarter';
  if (p.dignity === 'friend') return good ? 'quarter' : 'half';
  if (p.dignity === 'enemy') return good ? 'little' : 'three-quarter';
  return null; // सम राशि: श्लोक में नहीं
}

export interface GrahaBhavaFal { planet: PlanetKey; house: number; row: GrahaBhavaRow | null; hi: string; en: string; tone: RuleTone; share: Share }

export function grahaBhavaFal(k: KundaliData): GrahaBhavaFal[] {
  const norm = buildNormalizedPlanetMap(k);
  const at = (key: PlanetKey) => k.planets.find((p) => p.key === key)!;
  return (['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const).map((key) => {
    const p = at(key);
    const house = ((p.rashiIndex - k.lagnaRashiIndex + 12) % 12) + 1;
    const row = grahaBhavaRow(key, house);
    if (!row) return { planet: key, house, row, hi: '', en: '', tone: 'mixed', share: null };
    let line: Line = row;
    let tone = row.tone;
    if (row.when) {
      const good =
        key === 'moon'
          ? (p.siderealLon - at('sun').siderealLon + 360) % 360 < 180 || [0, 1, 3].includes(p.rashiIndex)
          : p.dignity === 'exalted' || p.dignity === 'own';
      line = good ? row.when.good : row.when.care;
      tone = good ? 'good' : 'care';
    }
    // `when` वाली पंक्ति में राशि का असर पहले ही आ चुका है
    return { planet: key, house, row, hi: line.hi, en: line.en, tone, share: row.when ? null : shareOf(p, norm[key].isCombust, tone) };
  });
}

/** एक राशि में दो ग्रह: बृहज्जातक 14 और फलदीपिका 18, दोनों में एक जैसा। चन्द्र-शनि का श्लोक माता के चरित्र पर है, इसलिए नहीं लिया */
export interface YutiRow extends Line { pair: PlanetKey[]; bj: number; pd: number; tone: RuleTone }
export const YUTI = yutiRows as YutiRow[];
const SEVEN_KEYS: readonly string[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
if (YUTI.length !== 20 || new Set(YUTI.map((y) => y.pair.join('-'))).size !== 20 || !YUTI.every((y) => y.hi && y.en && y.pair.length === 2 && y.pair.every((p) => SEVEN_KEYS.includes(p)))) throw new Error('yuti.json is wrong');
/** दो से ज़्यादा ग्रह हों तो हर जोड़ी का फल मिलाकर पढ़ें (फलदीपिका 18.5) */
export const yutiFal = (k: KundaliData): YutiRow[] => {
  const sign = (key: PlanetKey) => k.planets.find((p) => p.key === key)!.rashiIndex;
  return YUTI.filter(({ pair: [a, b] }) => sign(a) === sign(b));
};
