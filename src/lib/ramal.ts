/**
 * रमल: रमलनवरत्न (परमसुख उपाध्याय, महीधर शर्मा की टीका)
 *  - आठ पाँसे, दो छड़ों में चार-चार (1.8, 1.11-12); प्रस्तार की विधि (1.12-15)
 *  - सोलह शकलों के रूप (1.17-21), किस्म (1.22), शुभ-अशुभ (1.23-27), तत्व (1.28-31)
 *  - घरों के विषय (4.2-12); उत्तर सवाल के घर, 14वें और 15वें से (5.7-17); रोग (5.74-75)
 */
import figures from '../data/rules/ramal.json';

export type RamalRow = 1 | 2; // 1 = बिंदु, 2 = रेखा
export type RamalFigure = readonly [RamalRow, RamalRow, RamalRow, RamalRow];
/** हर पाँसे के ऊपर दो पंक्तियाँ दिखती हैं; पंक्ति में एक या दो बिंदु */
export type RamalDie = readonly [RamalRow, RamalRow];
export type RamalKind = 'kharij' | 'dakhil' | 'sabit' | 'munqalib';
export type RamalQuality = 'good' | 'middle' | 'bad';
export interface RamalShakl { rows: string; hi: string; en: string; kind: RamalKind; quality: RamalQuality; element: 'fire' | 'air' | 'water' | 'earth' }

const KIND_OF = (r: string): RamalKind => (r[0] === '1' ? (r[3] === '2' ? 'kharij' : 'munqalib') : r[3] === '1' ? 'dakhil' : 'sabit');
export function checkRamal(list: RamalShakl[]): Map<string, RamalShakl> {
  const map = new Map(list.map((s) => [s.rows, s]));
  const ok = list.length === 16 && map.size === 16 && list.every((s) => /^[12]{4}$/.test(s.rows) && s.hi && s.en && s.kind === KIND_OF(s.rows) && ['good', 'middle', 'bad'].includes(s.quality));
  if (!ok) throw new Error('ramal.json is wrong');
  return map;
}
const SHAKLS = checkRamal(figures as RamalShakl[]);
export const shaklOf = (f: RamalFigure): RamalShakl => SHAKLS.get(f.join(''))!;

export const RAMAL_HOUSES: readonly (readonly [string, string])[] = [
  ['शरीर, आयु, बल', 'Body, life, strength'], ['धन, आजीविका', 'Money, livelihood'], ['भाई-बहन, मित्र, पास की यात्रा', 'Siblings, friends, short trips'],
  ['घर, ज़मीन, माता-पिता', 'Home, land, parents'], ['संतान, बुद्धि, समाचार', 'Children, intellect, news'], ['रोग, ऋण, विरोधी', 'Illness, debt, rivals'],
  ['विवाह, व्यापार, खोई वस्तु', 'Marriage, trade, lost things'], ['शोक, भय, गया धन', 'Sorrow, fear, lost money'], ['भाग्य, धर्म, यात्रा', 'Fortune, dharma, travel'],
  ['राजकाज, पद, सेवा', 'Government, position, service'], ['इच्छा, मित्र, भाग्योदय', 'Wishes, friends, rise of fortune'], ['बंधन, खर्च, विरोधी', 'Confinement, expense, rivals'],
  ['पूछने वाले का साक्षी', 'Witness of the asker'], ['मुकुर (दर्पण)', 'The mirror'], ['न्यायाधीश', 'The judge'], ['परिणाम', 'The outcome'],
];

/** आगम: कुछ पाना; निर्गम: कुछ जाना या छोड़ना; स्थिर: कुछ टिकना */
export type RamalAim = 'gain' | 'leave' | 'stay';
export type RamalTopic = 'general' | 'career' | 'wealth' | 'marriage' | 'property' | 'health' | 'travel';
export const RAMAL_TOPIC: Record<RamalTopic, { house: number; aim: RamalAim }> = {
  general: { house: 11, aim: 'gain' }, career: { house: 10, aim: 'gain' }, wealth: { house: 2, aim: 'gain' }, marriage: { house: 7, aim: 'gain' },
  property: { house: 4, aim: 'gain' }, health: { house: 6, aim: 'leave' }, travel: { house: 9, aim: 'leave' },
};

/** असली फेंक: 16 पंक्तियाँ, हर एक बराबर संभावना से बिंदु या रेखा */
export function throwRamalDice(): RamalDie[] {
  const b = crypto.getRandomValues(new Uint8Array(16));
  const row = (i: number): RamalRow => ((b[i] & 1) === 1 ? 1 : 2);
  return Array.from({ length: 8 }, (_, i) => [row(i * 2), row(i * 2 + 1)] as const);
}

/** पहली छड़ के पाँसे 1-4 ऊपर की दो पंक्तियाँ देते हैं, दूसरी छड़ के 5-8 नीचे की दो */
export const mothersFromDice = (d: readonly RamalDie[]): RamalFigure[] => [0, 1, 2, 3].map((i) => [d[i][0], d[i][1], d[i + 4][0], d[i + 4][1]] as const);

const add = (a: RamalFigure, b: RamalFigure) => a.map((x, i) => (x === b[i] ? 2 : 1)) as unknown as RamalFigure;

export function ramalChart(m: readonly RamalFigure[]): RamalFigure[] {
  const f: RamalFigure[] = [...m];
  for (const r of [0, 1, 2, 3]) f.push([m[0][r], m[1][r], m[2][r], m[3][r]]);
  for (const i of [0, 2, 4, 6, 8, 10, 12]) f.push(add(f[i], f[i + 1]));
  f.push(add(f[14], f[0]));
  return f;
}

export type RamalAnswer = 'yes' | 'effort' | 'delay' | 'mixed' | 'no' | 'unclear';

/** 5.8-15: किस किस्म की शकल किस तरह के सवाल में क्या कहती है */
export function ramalJudge(aim: RamalAim, kind: RamalKind, quality: RamalQuality): RamalAnswer {
  if (aim === 'gain') {
    if (kind === 'dakhil') return quality === 'bad' ? 'effort' : 'yes';
    // अशुभ साबित: मूल श्लोक "पापे न सिद्धिः", टीका "सिद्धि होती है"
    if (kind === 'sabit') return quality === 'good' ? 'delay' : quality === 'middle' ? 'mixed' : 'unclear';
    return 'no';
  }
  if (aim === 'leave') {
    if (kind === 'kharij') return quality === 'bad' ? 'effort' : 'yes';
    if (kind === 'munqalib') return 'delay';
    return kind === 'dakhil' && quality !== 'bad' ? 'effort' : 'no';
  }
  if (kind === 'sabit' || kind === 'dakhil') return quality === 'bad' ? 'effort' : quality === 'middle' ? 'mixed' : 'yes';
  return 'no';
}

/** 5.74-75: रोग के घर में शुभ ख़ारिज या मुन्क़लिब हो तो रोग जल्दी जाता है, अशुभ हो तो देर से; दाख़िल और साबित रोग बढ़ाते हैं */
const judgeIllness = (kind: RamalKind, quality: RamalQuality): RamalAnswer =>
  kind === 'dakhil' || kind === 'sabit' ? 'no' : quality === 'bad' ? 'delay' : 'yes';

export interface RamalReading { chart: RamalFigure[]; house: number; aim: RamalAim; answer: RamalAnswer; decider: RamalShakl; agree: boolean }

/** सवाल का घर, 14 और 15 एक किस्म के हों तो वही; वरना सवाल के घर और 14वें के योग से (5.16) */
export function ramalReading(dice: readonly RamalDie[], topic: RamalTopic): RamalReading {
  const chart = ramalChart(mothersFromDice(dice));
  const { house, aim } = RAMAL_TOPIC[topic];
  const three = [chart[house - 1], chart[13], chart[14]].map(shaklOf);
  const agree = three.every((s) => s.kind === three[0].kind && s.quality === three[0].quality);
  const decider = topic === 'health' || agree ? three[0] : shaklOf(add(chart[house - 1], chart[13]));
  return { chart, house, aim, decider, agree, answer: topic === 'health' ? judgeIllness(decider.kind, decider.quality) : ramalJudge(aim, decider.kind, decider.quality) };
}

export const RAMAL_ANSWER_TEXT: Record<RamalAnswer, readonly [string, string]> = {
  yes: ['हाँ, काम आसानी से बनता है', 'Yes, it comes about easily'], effort: ['मेहनत के बाद बनता है', 'It comes about after hard work'], delay: ['बनता है, पर देर से', 'It comes about, but late'],
  mixed: ['बीच का फल', 'A middling result'], no: ['अभी बनने का संकेत नहीं', 'No sign of it for now'], unclear: ['उत्तर साफ़ नहीं', 'No clear answer'],
};
export const RAMAL_KIND_TEXT: Record<RamalKind, readonly [string, string]> = { kharij: ['ख़ारिज (जाना)', 'Kharij (going out)'], dakhil: ['दाख़िल (आना)', 'Dakhil (coming in)'], sabit: ['साबित (टिकना)', 'Sabit (staying)'], munqalib: ['मुन्क़लिब (बदलना)', 'Munqalib (changing)'] };
export const RAMAL_QUALITY_TEXT: Record<RamalQuality, readonly [string, string]> = { good: ['शुभ', 'good'], middle: ['मध्यम', 'middling'], bad: ['अशुभ', 'difficult'] };
