/**
 * नियम डेटा में, गणित कोड में।
 * ----------------------------------------------------------------------------
 * ग्रह कहाँ हैं, यह vedicKundali.ts निकालता है। किस स्थिति का क्या फल है, यह src/data/rules/*.json में है।
 * यह इंजन हर कुंडली पर सारे नियम चलाता है। नया नियम जोड़ने के लिए सिर्फ़ JSON में एक खंड जोड़ें।
 */
import yogaRules from '../data/rules/yogas.json';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from './jyotishCore';
import { SOURCE_LEVEL_LABEL, type ShastraSource } from './shastraSources';
import type { DignityLevel, KundaliData, PlanetKey } from './vedicKundali';

/** `who` में से कोई (any), सब (all), कोई नहीं (none) या कम से कम इतने (संख्या) `from` से गिने इन भावों में, या इस दर्जे में */
export type PlanetCondition = { who: PlanetKey[]; need: 'any' | 'all' | 'none' | number } & (
  | { from: 'lagna' | PlanetKey; in: number[] }
  | { dignity: DignityLevel[] }
);
/** `or`: इनमें से एक काफ़ी */
export type RuleCondition = PlanetCondition | { or: PlanetCondition[] };

/** yes: बना; partial: आंशिक; cancelled: भंग; no: नहीं बना। जो न लिखा हो उसकी जगह yes चलता है */
export type RuleText = { yes: string } & Partial<Record<'partial' | 'cancelled' | 'maha' | 'dainya' | 'no', string>>;

export interface ShastraRule {
  id: string;
  nameHi: string;
  nameEn: string;
  categoryHi?: string;
  /** किसी बड़े योग का हिस्सा */
  partOf?: string;
  /** सब शर्तें सच हों तभी नियम लागू */
  when?: RuleCondition[];
  /** शर्त पेचीदा है, इसलिए गणना kundaliYogas.ts में; यहाँ सिर्फ़ मतलब और स्रोत */
  inCode?: true;
  /** इनमें से एक भी सच हो तो योग भंग */
  cancelIfAny?: RuleCondition[];
  textHi: RuleText;
  guidanceHi?: RuleText;
  /** आसान भाषा: [हिंदी, अंग्रेज़ी] */
  plain?: { effect: [string, string]; action: [string, string]; /** हालत या योग के हिस्से के हिसाब से असर */ states?: Record<string, [string, string]> };
  source: ShastraSource;
}

export interface RuleResult {
  rule: ShastraRule;
  status: 'active' | 'cancelled';
  /** जिन ग्रहों से योग बना */
  planets: PlanetKey[];
  /** टेक्निकल कारण, शर्तों से अपने आप बना */
  technicalHi: string;
  technicalEn: string;
}

const PLANETS = Object.keys(PLANET_NAMES_EN);
const DIGNITIES = ['exalted', 'own', 'friend', 'neutral', 'enemy', 'debilitated'];

/** JSON की टाइपिंग गलती चुपचाप गलत फल न दे: गलत नियम यहीं पकड़ा जाता है */
export function checkRules(rules: unknown): ShastraRule[] {
  const fail = (id: unknown, why: string): never => {
    throw new Error(`Rule ${String(id)}: ${why}`);
  };
  if (!Array.isArray(rules)) return fail('-', 'the file must hold a list');
  const seen = new Set<string>();
  for (const r of rules) {
    const id = r?.id;
    if (typeof id !== 'string' || !id) fail(id, 'id is missing');
    if (seen.has(id)) fail(id, 'id is used twice');
    seen.add(id);
    const known = ['id', 'nameHi', 'nameEn', 'categoryHi', 'partOf', 'inCode', 'when', 'cancelIfAny', 'textHi', 'guidanceHi', 'plain', 'source'];
    for (const k of Object.keys(r)) if (!known.includes(k)) fail(id, `unknown field "${k}"`);
    for (const k of ['nameHi', 'nameEn']) if (typeof r[k] !== 'string' || !r[k]) fail(id, `${k} is missing`);
    if (!r.source?.hi || !r.source?.en || !(r.source.level in SOURCE_LEVEL_LABEL)) fail(id, 'source is missing or wrong');
    if (!r.textHi?.yes) fail(id, 'textHi.yes is missing');
    if (r.partOf ? !rules.some((x) => x.id === r.partOf) : !r.categoryHi || !r.guidanceHi?.yes || !r.plain) fail(id, 'categoryHi, guidanceHi, plain or partOf is missing');
    for (const p of r.plain ? [r.plain.effect, r.plain.action, ...Object.values(r.plain.states ?? {})] : []) if (!Array.isArray(p) || p.length !== 2 || !p.every(Boolean)) fail(id, 'plain needs Hindi and English');
    if (r.inCode ? r.when !== undefined : !Array.isArray(r.when) || !r.when.length) fail(id, 'use either when or inCode');
    if (r.cancelIfAny !== undefined && !Array.isArray(r.cancelIfAny)) fail(id, 'cancelIfAny must be a list');
    const flat = [...(r.when ?? []), ...(r.cancelIfAny ?? [])].flatMap((c) => ('or' in c ? c.or : [c]));
    for (const c of flat) {
      if (!Array.isArray(c.who) || !c.who.length || !c.who.every((p: string) => PLANETS.includes(p))) fail(id, 'wrong planet in who');
      if (!['any', 'all', 'none'].includes(c.need) && !(Number.isInteger(c.need) && c.need >= 1 && c.need <= c.who.length)) fail(id, 'need must be any, all, none or a number');
      const extra = Object.keys(c).filter((k) => !['who', 'need', 'from', 'in', 'dignity'].includes(k));
      if (extra.length) fail(id, `unknown field "${extra[0]}"`);
      if ('dignity' in c === 'from' in c) fail(id, 'use either from/in or dignity');
      if ('from' in c) {
        if (c.from !== 'lagna' && !PLANETS.includes(c.from)) fail(id, 'wrong from');
        if (!Array.isArray(c.in) || !c.in.length || !c.in.every((h: number) => Number.isInteger(h) && h >= 1 && h <= 12)) fail(id, 'houses must be 1 to 12');
      } else if (!Array.isArray(c.dignity) || !c.dignity.length || !c.dignity.every((d: string) => DIGNITIES.includes(d))) fail(id, 'wrong dignity');
    }
  }
  return rules as ShastraRule[];
}

export const YOGA_RULES: ShastraRule[] = checkRules(yogaRules);

interface Held { ok: boolean; hit: PlanetKey[]; hi: string; en: string }

function holds(c: RuleCondition, k: KundaliData): Held {
  if ('or' in c) {
    const yes = c.or.map((x) => holds(x, k)).filter((x) => x.ok);
    return { ok: yes.length > 0, hit: [...new Set(yes.flatMap((x) => x.hit))], hi: yes.map((x) => x.hi).join('; '), en: yes.map((x) => x.en).join('; ') };
  }
  const at = (key: PlanetKey) => k.planets.find((p) => p.key === key)!;
  const house = (key: PlanetKey) =>
    !('from' in c) || c.from === 'lagna' ? at(key).house : ((at(key).rashiIndex - at(c.from).rashiIndex + 12) % 12) + 1;
  const hit = c.who.filter((key) => ('from' in c ? c.in.includes(house(key)) : c.dignity.includes(at(key).dignity)));
  const ok = c.need === 'any' ? hit.length > 0 : c.need === 'all' ? hit.length === c.who.length : c.need === 'none' ? hit.length === 0 : hit.length >= c.need;
  const fromHi = 'from' in c && c.from !== 'lagna' ? PLANET_NAMES_HI[c.from] : 'लग्न';
  const fromEn = 'from' in c && c.from !== 'lagna' ? PLANET_NAMES_EN[c.from] : 'Lagna';
  if (c.need === 'none')
    return {
      ok,
      hit,
      hi: 'from' in c ? `${fromHi} से भाव ${c.in.join(', ')} में ${c.who.map((x) => PLANET_NAMES_HI[x]).join(', ')} में से कोई नहीं` : '',
      en: 'from' in c ? `none of ${c.who.map((x) => PLANET_NAMES_EN[x]).join(', ')} in house ${c.in.join(', ')} from ${fromEn}` : '',
    };
  return {
    ok,
    hit,
    hi: hit.map((x) => ('from' in c ? `${PLANET_NAMES_HI[x]} ${fromHi} से भाव ${house(x)} में` : `${PLANET_NAMES_HI[x]} ${at(x).dignityLabelHi}`)).join(', '),
    en: hit.map((x) => ('from' in c ? `${PLANET_NAMES_EN[x]} in house ${house(x)} from ${fromEn}` : `${PLANET_NAMES_EN[x]} ${at(x).dignity}`)).join(', '),
  };
}

/** जो नियम इस कुंडली पर लागू हैं, कारण सहित */
export function runRules(k: KundaliData, rules: ShastraRule[] = YOGA_RULES): RuleResult[] {
  return rules.flatMap((rule): RuleResult[] => {
    if (!rule.when) return [];
    const when = rule.when.map((c) => holds(c, k));
    if (!when.every((c) => c.ok)) return [];
    const cancel = (rule.cancelIfAny ?? []).map((c) => holds(c, k)).filter((c) => c.ok);
    const text = (lang: 'hi' | 'en') =>
      [...when.map((c) => c[lang]), ...(cancel.length ? [`${lang === 'hi' ? 'भंग' : 'cancelled'}: ${cancel.map((c) => c[lang]).join('; ')}`] : [])]
        .filter(Boolean).join(' · ');
    return [{ rule, status: cancel.length ? 'cancelled' : 'active', planets: [...new Set(when.flatMap((c) => c.hit))], technicalHi: text('hi'), technicalEn: text('en') }];
  });
}
