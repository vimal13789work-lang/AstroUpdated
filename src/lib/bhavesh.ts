/**
 * भावेश फल: किस भाव का स्वामी किस भाव में है (बृहत् पाराशर होरा शास्त्र, अध्याय 24)
 *  - फल src/data/rules/bhavesh.json में, ऐप के अपने नरम शब्दों में; `verse` से श्लोक मिलता है
 *  - श्लोक 145-148: बल से पूरा, आधा या चौथाई फल; दो भावों के स्वामी के उल्टे फल कटते हैं
 */
import rows from '../data/rules/bhavesh.json';
import type { RuleTone } from './bookRules';
import { RASHI_LORD_KEY } from './jyotishCore';
import { buildNormalizedPlanetMap } from './planetNormalizer';
import type { KundaliData, PlanetKey } from './vedicKundali';

interface Part { hi: string; en: string; gives: string[]; lacks: string[] }
export interface BhaveshRow extends Part {
  lord: number;
  house: number;
  verse: number;
  /** मानसागरी (अध्याय 2, भावेश फल) से मिलान: same मुख्य बात एक, opposite उल्टी (तब `views` में दोनों मत दिखते हैं, गिनती में नहीं आते), खाली तो वहाँ दूसरा विषय */
  mansagari?: 'same' | 'opposite';
  /** ग्रंथ उल्टे हों तो नाम के साथ दोनों मत; तीसरा पाठ: लोमश संहिता, भावफलाध्याय */
  views?: { hi: string; en: string };
  benefic?: Part & { softens?: boolean };
  malefic?: Part;
}

export const TOPICS: Record<string, readonly [string, string]> = {
  children: ['संतान', 'children'], courage: ['हिम्मत', 'courage'], faith: ['धर्म', 'faith'], fame: ['मान', 'honour'], family: ['परिवार', 'family'],
  father: ['पिता', 'father'], fortune: ['भाग्य', 'fortune'], health: ['सेहत', 'health'], home: ['घर', 'home'], learning: ['विद्या', 'learning'],
  mother: ['माता', 'mother'], peace: ['सुख', 'happiness'], rivals: ['विरोधी', 'rivals'], siblings: ['भाई-बहन', 'siblings'], spouse: ['जीवनसाथी', 'partner'],
  wealth: ['धन', 'money'], work: ['काम', 'work'],
};

const okPart = (p: Part) => Boolean(p.hi && p.en) && [...p.gives, ...p.lacks].every((t) => t in TOPICS);
/** अधूरी या गलत पंक्ति पर बिल्ड रुक जाए */
export function checkBhavesh(data: unknown): BhaveshRow[] {
  const list = data as BhaveshRow[];
  if (list.length !== 144) throw new Error('bhavesh.json: 144 rows are needed');
  list.forEach((r, i) => {
    const ok = r.lord === Math.floor(i / 12) + 1 && r.house === (i % 12) + 1 && r.verse === i + 1 && okPart(r) && [r.benefic, r.malefic].every((p) => !p || okPart(p)) && (r.mansagari === 'opposite') === Boolean(r.views?.hi && r.views.en);
    if (!ok) throw new Error(`bhavesh.json: row ${i + 1}`);
  });
  return list;
}
const ROWS = checkBhavesh(rows);
export const bhaveshRow = (lord: number, house: number): BhaveshRow => ROWS[(lord - 1) * 12 + house - 1];

export type FalShare = 'full' | 'half' | 'quarter';
/** 145-148; सीमाएँ (षड्बल 100% और 80%) ऐप की अपनी */
export const falShare = (shadbalaRatio: number): FalShare => (shadbalaRatio >= 1 ? 'full' : shadbalaRatio >= 0.8 ? 'half' : 'quarter');

const ASPECTS: Partial<Record<PlanetKey, number[]>> = { mars: [4, 7, 8], jupiter: [5, 7, 9], saturn: [3, 7, 10] };
/** शुभ: गुरु, शुक्र, बढ़ता चन्द्र, पाप ग्रह से अलग बुध (3.11) */
function isBenefic(k: KundaliData, key: PlanetKey): boolean {
  const at = (q: PlanetKey) => k.planets.find((p) => p.key === q)!;
  if (key === 'jupiter' || key === 'venus') return true;
  if (key === 'moon') return (at('moon').siderealLon - at('sun').siderealLon + 360) % 360 < 180;
  if (key === 'mercury') return !(['sun', 'mars', 'saturn', 'rahu', 'ketu'] as const).some((q) => at(q).rashiIndex === at('mercury').rashiIndex);
  return false;
}
/** साथ बैठे या देखने वाले ग्रह: केवल शुभ, केवल पाप, दोनों या कोई नहीं */
export function linkOf(k: KundaliData, key: PlanetKey): 'benefic' | 'malefic' | 'both' | 'none' {
  const me = k.planets.find((p) => p.key === key)!;
  const linked = k.planets.filter((p) => {
    if (p.key === key) return false;
    if (p.rashiIndex === me.rashiIndex) return true;
    if (p.key === 'rahu' || p.key === 'ketu') return false;
    return (ASPECTS[p.key] ?? [7]).includes(((me.rashiIndex - p.rashiIndex + 12) % 12) + 1);
  });
  const good = linked.some((p) => isBenefic(k, p.key));
  const bad = linked.some((p) => !isBenefic(k, p.key));
  return good && bad ? 'both' : good ? 'benefic' : bad ? 'malefic' : 'none';
}

export interface BhaveshFal {
  lord: number;
  planet: PlanetKey;
  house: number;
  verse: number;
  mansagari?: 'same' | 'opposite';
  hi: string;
  en: string;
  gives: string[];
  lacks: string[];
  /** दूसरे भाव के उल्टे फल से कटी बातें */
  cancelled: string[];
  tone: RuleTone;
  share: FalShare;
}
export const toneOf = (gives: string[], lacks: string[]): RuleTone => (lacks.length === 0 && gives.length ? 'good' : gives.length === 0 && lacks.length ? 'care' : 'mixed');

/** जन्म लग्न से बारहों भावेश */
export function bhaveshFal(k: KundaliData): BhaveshFal[] {
  const strength = buildNormalizedPlanetMap(k);
  const all = Array.from({ length: 12 }, (_, i) => {
    const lord = i + 1;
    const planet = RASHI_LORD_KEY[(k.lagnaRashiIndex + i) % 12] as PlanetKey;
    const house = ((k.planets.find((p) => p.key === planet)!.rashiIndex - k.lagnaRashiIndex + 12) % 12) + 1;
    const row = bhaveshRow(lord, house);
    if (row.mansagari === 'opposite')
      return { lord, planet, house, verse: row.verse, mansagari: row.mansagari, hi: row.views!.hi, en: row.views!.en, gives: [] as string[], lacks: [] as string[], share: falShare(strength[planet].shadbalaRatio) };
    const link = linkOf(k, planet);
    const extra = link === 'benefic' ? row.benefic : link === 'malefic' ? row.malefic : undefined;
    const softens = link === 'benefic' && row.benefic?.softens;
    return {
      lord, planet, house, verse: row.verse, mansagari: row.mansagari,
      hi: extra ? `${row.hi} ${extra.hi}` : row.hi, en: extra ? `${row.en} ${extra.en}` : row.en,
      gives: [...row.gives, ...(extra?.gives ?? [])], lacks: softens ? [] : [...row.lacks, ...(extra?.lacks ?? [])],
      share: falShare(strength[planet].shadbalaRatio),
    };
  });
  return all.map((r) => {
    const twin = all.find((x) => x.planet === r.planet && x.lord !== r.lord);
    const cancelled = twin ? [...r.gives.filter((t) => twin.lacks.includes(t)), ...r.lacks.filter((t) => twin.gives.includes(t))] : [];
    const keep = (t: string) => !cancelled.includes(t);
    return { ...r, cancelled, tone: toneOf(r.gives.filter(keep), r.lacks.filter(keep)) };
  });
}
