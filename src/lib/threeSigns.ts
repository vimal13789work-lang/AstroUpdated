/**
 * पक्की बात कब कहें: दशा, गोचर और वर्ग कुंडली तीनों एक ही ओर इशारा करें, तभी।
 */
import { RASHI_LORD_KEY } from './jyotishCore';
import type { KundaliData, PlanetKey } from './vedicKundali';
import { NATURAL_ENEMIES, NATURAL_FRIENDS } from './grahaMaitri';

export type Vote = 1 | 0 | -1;
export interface ThreeSigns {
  dasha: Vote;
  gochar: Vote;
  varga: Vote;
  level: 'sure' | 'leaning' | 'unsure';
  /** तीनों मिलकर किस ओर */
  side: Vote;
  lineHi: string;
  lineEn: string;
}

const EXALTED: Partial<Record<PlanetKey, number>> = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6, rahu: 1, ketu: 7 };

/** नवांश (D9) और दशमांश (D10) की राशि */
const navamsha = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / (30 / 9)) % 12;
const dashamsha = (lon: number) => {
  const sign = Math.floor(lon / 30) % 12;
  const part = Math.floor((lon % 30) / 3);
  return (sign % 2 === 0 ? sign + part : sign + 8 + part) % 12;
};

/** ग्रह किसी राशि में कितना मज़बूत है (0..100) */
export function placed(key: PlanetKey, sign: number): number {
  const ex = EXALTED[key];
  if (ex === sign) return 92;
  if (ex !== undefined && (ex + 6) % 12 === sign) return 34;
  const lord = RASHI_LORD_KEY[sign];
  if (lord === key) return 84;
  if (key === 'rahu' || key === 'ketu') return 60;
  if (NATURAL_FRIENDS[key].includes(lord)) return 71;
  return NATURAL_ENEMIES[key].includes(lord) ? 47 : 60;
}

/** चल रही दशा के स्वामी वर्ग कुंडलियों में कितने मज़बूत हैं (0..100) */
export function vargaStrength(kundali: KundaliData, lords: PlanetKey[]): number {
  const weights = [0.5, 0.35, 0.15];
  let sum = 0;
  let w = 0;
  lords.slice(0, 3).forEach((key, i) => {
    const p = kundali.planets.find((x) => x.key === key);
    if (!p) return;
    sum += weights[i] * (placed(key, navamsha(p.siderealLon)) * 0.6 + placed(key, dashamsha(p.siderealLon)) * 0.4);
    w += weights[i];
  });
  return w > 0 ? Math.round(sum / w) : 60;
}

export const vote = (score: number, good: number, bad: number): Vote => (score >= good ? 1 : score <= bad ? -1 : 0);

/** योगिनी दशा और कच्चा जन्म समय: ये नतीजे की ओर नहीं बदलते, सिर्फ़ भरोसा घटा-बढ़ा सकते हैं */
export interface Doubts { yogini?: { vote: Vote; hi: string; en: string }; timeUnsure?: boolean }

export function readThreeSigns(dasha: Vote, gochar: Vote, varga: Vote, doubts: Doubts = {}): ThreeSigns {
  const all = [dasha, gochar, varga];
  const good = all.filter((v) => v === 1).length;
  const bad = all.filter((v) => v === -1).length;
  const side: Vote = good > bad ? 1 : bad > good ? -1 : 0;
  const three: ThreeSigns['level'] = good === 3 || bad === 3 || (good + bad === 0) ? 'sure' : good > 0 && bad > 0 ? 'unsure' : 'leaning';
  const { yogini, timeUnsure } = doubts;
  // पक्की बात तभी, जब योगिनी दशा भी उलटी न बोले और जन्म समय पर शक न हो
  const against = yogini !== undefined && side !== 0 && yogini.vote === -side;
  const level: ThreeSigns['level'] = three === 'sure' && (against || timeUnsure) ? 'leaning' : three;
  const word = (v: Vote, en: boolean) => (en ? (v > 0 ? 'good' : v < 0 ? 'weak' : 'average') : v > 0 ? 'अच्छी' : v < 0 ? 'कमज़ोर' : 'सामान्य');
  const yHi = !yogini || side === 0 ? '' : against ? ` योगिनी दशा (${yogini.hi}) इससे अलग कहती है।` : yogini.vote === side ? ` योगिनी दशा (${yogini.hi}) भी यही कहती है।` : '';
  const yEn = !yogini || side === 0 ? '' : against ? ` Yogini dasha (${yogini.en}) says otherwise.` : yogini.vote === side ? ` Yogini dasha (${yogini.en}) agrees.` : '';
  const matched = three === 'sure';
  const detailHi = `दशा ${word(dasha, false)}, गोचर ${word(gochar, false).replace('अच्छी', 'अच्छा')}, वर्ग कुंडली ${word(varga, false)}`;
  const detailEn = `dasha ${word(dasha, true)}, transits ${word(gochar, true)}, divisional charts ${word(varga, true)}`;
  return {
    dasha,
    gochar,
    varga,
    level,
    side,
    lineHi: (level === 'sure'
        ? `भरोसा ज़्यादा: तीनों संकेत एक जैसे हैं (${detailHi})।`
        : level === 'leaning'
          ? `भरोसा ठीक-ठाक: ${matched ? 'तीनों संकेत मिलते हैं, फिर भी पक्का नहीं कह सकते' : 'तीनों संकेत पूरे एक जैसे नहीं'} (${detailHi})।`
          : `पक्की बात नहीं: संकेत आपस में अलग हैं (${detailHi})।`) + yHi,
    lineEn: (level === 'sure'
        ? `High confidence: all three signs match (${detailEn}).`
        : level === 'leaning'
          ? `Fair confidence: ${matched ? 'the three signs match, but it is not certain' : 'the three signs do not fully match'} (${detailEn}).`
          : `Not certain: the signs disagree (${detailEn}).`) + yEn,
  };
}
