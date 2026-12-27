/**
 * "अभी का समय" पढ़ने का एक ही रास्ता। दशा और गोचर का नतीजा दिखाने वाला हर पन्ना यहीं से लेता है,
 * ताकि एक ही कुंडली पर दो पन्ने अलग बात न कहें (tests/agreement.test.ts यही जाँचता है)।
 */
import { gocharAny, gocharFrom, type GocharToday, type RuleTone } from './bookRules';
import { antarFal, antarRelation, dashaFal, type AntarRule, type DashaFal } from './dashaFal';
import type { KundaliData, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';

export interface DashaReading {
  maha: PlanetKey;
  antar: PlanetKey;
  mahaFal: DashaFal;
  antarFal: AntarRule | null;
  relation: ReturnType<typeof antarRelation>;
  /** अन्तर्दशा का रुख; ग्रंथ एकमत न हों तो मिला-जुला */
  tone: RuleTone;
}
export function readDasha(kundali: KundaliData, dasha: VimshottariResult): DashaReading {
  const maha = dasha.activeMahadasha.planet.key as PlanetKey;
  const antar = dasha.activeAntardasha.planet.key as PlanetKey;
  const sub = antarFal(maha, antar);
  return { maha, antar, mahaFal: dashaFal(kundali, maha), antarFal: sub, relation: antarRelation(kundali, maha, antar), tone: sub?.tone ?? 'mixed' };
}

/** जन्म की चन्द्र राशि से सातों ग्रहों का गोचर */
export const readGochar = (moonRashi: number, sky: KundaliData): GocharToday[] => gocharFrom(moonRashi, sky);
/** जन्म चन्द्र से इस भाव में ग्रह का गोचर अच्छा है? वही तालिका जिससे फल का वाक्य आता है */
export const gocharIsGood = (planet: PlanetKey, house: number): boolean => gocharAny(planet, house).tone === 'good';
