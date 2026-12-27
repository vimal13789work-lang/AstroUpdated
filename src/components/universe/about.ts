/** कार्ड की दो अतिरिक्त पंक्तियाँ। कारक फलदीपिका 2.1-7 से, नक्षत्र के काम वसिष्ठ से (limbWorks), बाकी सीधा खगोल विज्ञान। */
import { gocharAny, janmaNakshatraFal, type RuleTone } from '../../lib/bookRules';
import { taraStrength } from '../../lib/muhuratRules';
import { nakshatraGroup, nakshatraWork } from '../../lib/limbWorks';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_LORD_KEY } from '../../lib/jyotishCore';
import { NAKSHATRA_CATALOG } from '../../lib/nakshatraQuickMilan';
import { getPlanetPlainGuide } from '../../lib/plainLanguageGuidance';
import type { PlanetKey } from '../../lib/vedicKundali';

const SKY: Record<PlanetKey, [string, string]> = {
  sun: ['हमारा तारा, लगभग 15 करोड़ किमी दूर। हर राशि में करीब एक महीना रहता है।', 'Our star, about 150 million km away. It spends about a month in each sign.'],
  moon: ['पृथ्वी का अकेला चाँद। पूरा राशि चक्र लगभग 27 दिन में घूम लेता है।', 'Earth’s only moon. It goes round the whole zodiac in about 27 days.'],
  mars: ['मिट्टी की जंग से लाल दिखता है। एक राशि में लगभग डेढ़ महीना रहता है।', 'Rust in its soil makes it red. It spends about six weeks in a sign.'],
  mercury: ['सबसे छोटा और सूरज के सबसे पास। भोर या सूर्यास्त के आसपास ही दिखता है।', 'The smallest planet and the closest to the Sun. Seen only near dawn or dusk.'],
  jupiter: ['सबसे बड़ा ग्रह। एक राशि में लगभग एक साल रहता है।', 'The largest planet. It spends about a year in each sign.'],
  venus: ['सबसे चमकीला ग्रह, इसे भोर का तारा या साँझ का तारा भी कहते हैं।', 'The brightest planet, also called the morning or evening star.'],
  saturn: ['छल्लों वाला ग्रह। एक राशि में लगभग ढाई साल रहता है।', 'The ringed planet. It spends about two and a half years in each sign.'],
  rahu: ['कोई ठोस ग्रह नहीं। यहाँ चाँद का रास्ता सूरज के रास्ते को काटकर उत्तर जाता है।', 'Not a solid planet. Here the Moon’s path crosses the Sun’s path going north.'],
  ketu: ['कोई ठोस ग्रह नहीं। यहाँ चाँद का रास्ता सूरज के रास्ते को काटकर दक्षिण जाता है।', 'Not a solid planet. Here the Moon’s path crosses the Sun’s path going south.'],
};
export const planetSky = (k: PlanetKey, isEn: boolean) => SKY[k][isEn ? 1 : 0];
/** राहु-केतु फलदीपिका की कारक सूची में नहीं हैं */
export function planetMeans(k: PlanetKey, isEn: boolean): string | null {
  if (k === 'rahu' || k === 'ketu') return null;
  const g = getPlanetPlainGuide(k);
  return (isEn ? g.plainMeaningEn : g.plainMeaningHi).split(': ')[1].replace(/[।.]$/, '');
}
const WORK_EN: Record<string, string> = {
  dhruva: 'Lasting work: sowing, building, entering a home, gardens.',
  chara: 'Vehicles, travel, gardens, jewellery and mantra.',
  ugra: 'Harsh work. For auspicious work, check that work’s own rule.',
  mishra: 'Fire rites and ordinary work.',
  kshipra: 'Trade, medicine, study, jewellery, crafts and arts.',
  tikshna: 'Training animals and harsh work. For auspicious work, check that work’s own rule.',
  mridu: 'Auspicious work, songs, clothes, jewellery, home and friends.',
};
export const nakFacts = (i: number, isEn: boolean) => {
  const n = NAKSHATRA_CATALOG[i];
  return { lord: isEn ? n.lordEn : n.lordHi, deity: isEn ? n.deityEn : n.deityHi, work: isEn ? WORK_EN[nakshatraGroup(i)] : nakshatraWork(i) };
};
export const rashiLord = (i: number, isEn: boolean) => (isEn ? PLANET_NAMES_EN : PLANET_NAMES_HI)[RASHI_LORD_KEY[i]];

export interface Brief { tone: RuleTone | null; /** असर */ main: string; /** सावधानी या उपाय */ care: string | null }
/** ग्रह का जातक पर असर: गोचर, जन्म राशि से (बृहत्संहिता, राहु फलदीपिका 26.24) */
export function planetBrief(k: PlanetKey, rashi: number, moonRashi: number | null, remedy: string | null, isEn: boolean): Brief {
  const eyes = k === 'sun' ? (isEn ? 'Never look straight at the Sun.' : 'सूरज को सीधे कभी न देखें।') : null;
  if (moonRashi === null) return { tone: null, main: planetMeans(k, isEn) ?? planetSky(k, isEn), care: eyes };
  const f = gocharAny(k, ((rashi - moonRashi + 12) % 12) + 1);
  const fix = f.tone !== 'good' && remedy ? (isEn ? `Remedy (Lal Kitab): ${remedy}` : `उपाय (लाल किताब): ${remedy}`) : null;
  return { tone: f.tone, main: isEn ? f.en : f.hi, care: [fix, eyes].filter(Boolean).join(isEn ? '. ' : '। ') || null };
}
const TARA: readonly (readonly [string, string])[] = [['जन्म', 'Janma'], ['संपत्', 'Sampat'], ['विपत्', 'Vipat'], ['क्षेम', 'Kshema'], ['प्रत्यरि', 'Pratyari'], ['साधक', 'Sadhaka'], ['नैधन', 'Naidhana'], ['मित्र', 'Mitra'], ['परम मित्र', 'Parama Mitra']];
/** नक्षत्र का जातक से रिश्ता: जन्म नक्षत्र से तारा (मुहूर्त चिन्तामणि 4.12-13) */
export function nakBrief(i: number, birthNak: number | null, isEn: boolean): Brief {
  if (birthNak === null || birthNak === i) return { tone: null, main: isEn ? `Born in it: ${janmaNakshatraFal(i).en}` : `इसमें जन्मे लोग: ${janmaNakshatraFal(i).hi}`, care: null };
  const quarters = [0, 1, 2, 3].map((q) => taraStrength(birthNak, ((i + (q + 0.5) / 4) * 360) / 27));
  const bad = quarters.flatMap((t, q) => (t.quality === 'sanyam' ? [q + 1] : []));
  const [hi, en] = TARA[quarters[0].number - 1];
  const main = isEn ? `Your ${en} star` : `आपके लिए ${hi} तारा`;
  if (bad.length === 4) return { tone: 'care', main, care: isEn ? 'Avoid auspicious work on days the Moon is here.' : 'जिस दिन चाँद यहाँ हो, शुभ काम टालें।' };
  if (bad.length) return { tone: 'mixed', main, care: isEn ? `Avoid auspicious work while the Moon is in quarter ${bad[0]}.` : `चाँद इसके चरण ${bad[0]} में हो, तब शुभ काम टालें।` };
  if (quarters[0].number === 1 || quarters[0].relieved) return { tone: 'mixed', main: isEn ? `${main}: neutral.` : `${main}, सामान्य।`, care: null };
  return { tone: 'good', main: isEn ? `${main}: good for auspicious work when the Moon is here.` : `${main}। चाँद यहाँ हो तो शुभ काम के लिए अच्छा।`, care: null };
}
