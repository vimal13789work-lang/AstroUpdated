/**
 * पुस्तकों के फल, डेटा से:
 *  - src/data/rules/gochar.json, janmaNakshatra.json : बृहत्संहिता (एन. चिदम्बरम अय्यर का अनुवाद, 1884), भाग 2, अध्याय 57 और 54
 *  - src/data/rules/varshaphal.json : ताजिकनीलकण्ठी, वर्षतन्त्र
 * वाक्य ऐप के अपने शब्दों में हैं; श्लोक संख्या साथ है।
 */
import moonRashiRows from '../data/rules/moonRashi.json';
import gocharRows from '../data/rules/gochar.json';
import rahuRows from '../data/rules/gocharRahu.json';
import grahanRows from '../data/rules/grahanFal.json';
import nakshatraRows from '../data/rules/janmaNakshatra.json';
import varsha from '../data/rules/varshaphal.json';
import type { ShastraSource } from './shastraSources';
import type { Seven, Strength } from './tajika';
import type { KundaliData, PlanetKey } from './vedicKundali';

export type RuleTone = 'good' | 'mixed' | 'care';
export interface BookLine { hi: string; en: string; verse: number }

export interface GocharFal extends BookLine {
  planet: Seven;
  /** जन्म चन्द्र से */
  house: number;
  tone: RuleTone;
}

const TONES: readonly string[] = ['good', 'mixed', 'care'];
const okLine = (r: { hi?: unknown; en?: unknown; verse?: unknown }) => typeof r.hi === 'string' && r.hi && typeof r.en === 'string' && r.en && Number.isInteger(r.verse);

/** अधूरी या गलत पंक्ति पर बिल्ड रुक जाए, गलत फल न दिखे */
export function checkGochar(rows: unknown): Map<string, GocharFal> {
  const map = new Map<string, GocharFal>();
  for (const r of rows as GocharFal[]) {
    const id = `${r.planet}-${r.house}`;
    if (!okLine(r) || !TONES.includes(r.tone) || map.has(id)) throw new Error(`gochar.json: ${id}`);
    map.set(id, r);
  }
  for (const p of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'])
    for (let h = 1; h <= 12; h++) if (!map.has(`${p}-${h}`)) throw new Error(`gochar.json: ${p}-${h} is missing`);
  if (map.size !== 84) throw new Error('gochar.json: unknown planet or house');
  return map;
}
const GOCHAR = checkGochar(gocharRows);
if (nakshatraRows.length !== 27 || !nakshatraRows.every(okLine)) throw new Error('janmaNakshatra.json is incomplete');
if (varsha.muntha.length !== 12 || !varsha.muntha.every((m) => okLine(m) && TONES.includes(m.tone))) throw new Error('varshaphal.json: muntha is incomplete');

export const gocharFal = (planet: Seven, house: number): GocharFal => GOCHAR.get(`${planet}-${house}`)!;
if (rahuRows.rows.length !== 12 || !rahuRows.rows.every(([t, hi, en]) => TONES.includes(t) && hi && en)) throw new Error('gocharRahu.json is incomplete');
if (grahanRows.rows.length !== 12 || !grahanRows.rows.every(([hi, en]) => hi && en)) throw new Error('grahanFal.json is incomplete');

/** राहु: फलदीपिका 26.24; केतु: शनि जैसा फल (शार्ङ्गधर, पीयूषधारा 4.5 में); बाकी सात बृहत्संहिता से */
export function gocharAny(planet: PlanetKey, house: number): { tone: RuleTone; hi: string; en: string } {
  if (planet !== 'rahu') return gocharFal(planet === 'ketu' ? 'saturn' : planet, house);
  const [tone, hi, en] = rahuRows.rows[house - 1];
  return { tone: tone as RuleTone, hi, en };
}
/** ग्रहण जन्म राशि से किस स्थान में पड़ा */
export const grahanFal = (house: number): { hi: string; en: string } => ({ hi: grahanRows.rows[house - 1][0], en: grahanRows.rows[house - 1][1] });
export const janmaNakshatraFal = (index: number): BookLine => nakshatraRows[index];
export const munthaFal = (house: number): BookLine & { tone: RuleTone } => varsha.muntha[house - 1] as BookLine & { tone: RuleTone };
export const yearLordFal = (planet: Seven, strength: Strength): BookLine => varsha.varshesh[planet][strength];

/** राशि के किस आधे में फल (48-49): सूर्य, मंगल पहले आधे; चन्द्र, शनि दूसरे आधे; बुध पूरे में। गुरु, शुक्र के लिए नियम नहीं दिया */
export function gocharHalf(planet: Seven, degree: number): 'now' | 'later' | 'passed' | null {
  if (planet === 'mercury') return 'now';
  if (planet === 'sun' || planet === 'mars') return degree < 15 ? 'now' : 'passed';
  if (planet === 'moon' || planet === 'saturn') return degree >= 15 ? 'now' : 'later';
  return null;
}

export interface GocharToday { fal: GocharFal; half: ReturnType<typeof gocharHalf> }
/** आज के सातों गोचर, धीमे ग्रह पहले क्योंकि उनका असर लंबा है */
export const gocharToday = (natal: KundaliData, sky: KundaliData): GocharToday[] =>
  gocharFrom(natal.planets.find((p) => p.key === 'moon')!.rashiIndex, sky);

/** जन्म की चन्द्र राशि (0 से 11) से */
export function gocharFrom(moon: number, sky: KundaliData): GocharToday[] {
  return (['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'] as const).map((key) => {
    const p = sky.planets.find((x) => x.key === key)!;
    return { fal: gocharFal(key, ((p.rashiIndex - moon + 12) % 12) + 1), half: gocharHalf(key, p.degreeInRashi) };
  });
}

export const BRIHAT_SAMHITA = (chapter: number, verse: number): ShastraSource => ({
  hi: `बृहत्संहिता, भाग 2, ${chapter}.${verse}`, en: `Brihat Samhita, part 2, ${chapter}.${verse}`, level: 'verse',
});
export const NILAKANTHI = (hiPart: string, enPart: string): ShastraSource => ({ hi: `ताजिकनीलकण्ठी, ${hiPart}`, en: `Tajika Neelakanthi, ${enPart}`, level: 'verse' });

if (moonRashiRows.length !== 12) throw new Error('moonRashi.json is incomplete');
/** चन्द्र राशि का स्वभाव: सिर्फ़ वे बातें जो बृहज्जातक 17 और सारावली 23 दोनों में हैं। चन्द्र, उसकी राशि और राशि का स्वामी बली हों तभी पूरा फल (बृहज्जातक 17.13) */
export function moonRashiFal(rashiIndex: number): { hi: string; en: string; sourceHi: string; sourceEn: string } {
  const [hi, en, bj, sv] = moonRashiRows[rashiIndex] as [string, string, number, number];
  return { hi, en, sourceHi: `बृहज्जातक 17.${bj}, सारावली 23.${sv}`, sourceEn: `Brihat Jataka 17.${bj}, Saravali 23.${sv}` };
}
