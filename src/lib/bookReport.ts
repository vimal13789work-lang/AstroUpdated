/**
 * प्रिंट और PDF के लिए ग्रह, भाव, नक्षत्र और दशा का फल, सिर्फ़ किताब से।
 * "आचार्य सारांश" और "जीवन के विषय" मंज़ूर न हों तो रिपोर्ट में उनकी जगह यही आता है।
 */
import { isHidden } from '../data/unverifiedFeatures';
import { bhaveshFal } from './bhavesh';
import { janmaNakshatraFal, type RuleTone } from './bookRules';
import { dashaFal } from './dashaFal';
import { BOOK_NAME, grahaBhavaFal, yutiFal } from './grahaBhava';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from './jyotishCore';
import type { KundaliData, PlanetKey } from './vedicKundali';

export const BOOK_REPORT = isHidden('acharya-desk');
export const HIDE_LIFE_TOPICS = isHidden('life-topics');

export interface BookCell { key: string; title: string; tone: RuleTone | null; text: string; source: string }
export const TONE_LABEL: Record<RuleTone, readonly [string, string]> = { good: ['अच्छा', 'Good'], mixed: ['मिला-जुला', 'Mixed'], care: ['सावधानी', 'Careful'] };

export const toneWord = (tone: RuleTone, isEn: boolean): string => TONE_LABEL[tone][isEn ? 1 : 0];

const AREA: readonly (readonly [string, string])[] = [
  ['शरीर, स्वभाव', 'body, nature'], ['धन, परिवार', 'money, family'], ['हिम्मत, भाई-बहन', 'courage, siblings'], ['माता, घर', 'mother, home'],
  ['संतान, विद्या', 'children, learning'], ['रोग, विरोधी', 'illness, rivals'], ['विवाह', 'marriage'], ['आयु, रुकावट', 'longevity, obstacles'],
  ['भाग्य, धर्म', 'fortune, dharma'], ['काम, पद', 'work, position'], ['लाभ', 'gains'], ['खर्च, विदेश', 'expenses, abroad'],
];
const name = (p: PlanetKey, isEn: boolean) => (isEn ? PLANET_NAMES_EN : PLANET_NAMES_HI)[p];

export function planetCells(k: KundaliData, isEn: boolean): BookCell[] {
  const l = isEn ? 1 : 0;
  return grahaBhavaFal(k).map((r) => ({
    key: r.planet,
    title: isEn ? `${name(r.planet, true)}, house ${r.house}` : `${name(r.planet, false)}, भाव ${r.house}`,
    tone: r.row ? r.tone : null,
    text: r.row ? (isEn ? r.en : r.hi) : isEn ? 'The texts disagree here, so no result is shown.' : 'यहाँ ग्रंथों के मत अलग हैं, इसलिए फल नहीं दिखाया।',
    source: r.row ? r.row.books.map((b) => BOOK_NAME[b][l] + (b === 'PD' ? ` 8.${r.row!.verse}` : b === 'SV' ? ` 30.${r.row!.svVerse}` : '')).join(', ') : '',
  }));
}

export function houseCells(k: KundaliData, isEn: boolean): BookCell[] {
  return bhaveshFal(k).map((r) => ({
    key: String(r.lord),
    title: isEn ? `House ${r.lord}: ${AREA[r.lord - 1][1]}` : `भाव ${r.lord}: ${AREA[r.lord - 1][0]}`,
    tone: r.mansagari === 'opposite' ? null : r.tone,
    text: isEn ? r.en : r.hi,
    source: isEn
      ? `Lord ${name(r.planet, true)} in house ${r.house} · Parashara 24.${r.verse}${r.mansagari === 'same' ? ', Manasagari' : ''}`
      : `स्वामी ${name(r.planet, false)}, भाव ${r.house} में · पाराशर 24.${r.verse}${r.mansagari === 'same' ? ', मानसागरी' : ''}`,
  }));
}

export function yutiCells(k: KundaliData, isEn: boolean): BookCell[] {
  const l = isEn ? 1 : 0;
  return yutiFal(k).map((y) => ({
    key: y.pair.join('-'),
    title: y.pair.map((p) => name(p, isEn)).join(isEn ? ' and ' : ' और '),
    tone: y.tone,
    text: isEn ? y.en : y.hi,
    source: `${BOOK_NAME.BJ[l]} 14.${y.bj}, ${BOOK_NAME.PD[l]} 18.${y.pd}`,
  }));
}

export function nakshatraCell(k: KundaliData, isEn: boolean): BookCell {
  const moon = k.planets.find((p) => p.key === 'moon')!;
  const r = janmaNakshatraFal(moon.nakshatraIndex);
  return {
    key: 'nakshatra',
    title: isEn ? `Birth star: ${k.avakahada.janmaNakshatraHi}, pada ${k.avakahada.janmaPada}` : `जन्म नक्षत्र: ${k.avakahada.janmaNakshatraHi}, चरण ${k.avakahada.janmaPada}`,
    tone: null,
    text: isEn ? r.en : r.hi,
    source: isEn ? `Brihat Samhita, part 2, 54.${r.verse}` : `बृहत्संहिता, भाग 2, 54.${r.verse}`,
  };
}

/** दशा तालिका का "मुख्य विषय": इस कुंडली में ग्रह बली है या कमज़ोर, उसी हिसाब से */
export function dashaLine(k: KundaliData, planet: PlanetKey, isEn: boolean): string {
  return dashaFal(k, planet).lines.map(({ line }) => (isEn ? line.en : line.hi)).join(' ');
}
