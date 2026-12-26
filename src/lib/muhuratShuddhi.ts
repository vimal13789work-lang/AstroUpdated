/**
 * मुहूर्त की शुद्धि: गुरु-शुक्र अस्त, भद्रा और दूसरे अशुभ काल, तथा लग्न शुद्धि।
 * ----------------------------------------------------------------------------
 * लग्न के नियम मुहूर्त चिन्तामणि की परंपरा से (विवाह, गृहप्रवेश, वास्तु, संस्कार और नक्षत्र प्रकरण)।
 * अस्त के अंश सूर्य से: गुरु 11, शुक्र 10 (वक्री 8)।
 */
import {
  getHighPrecisionAscendantTropicalLon,
  getPlanetApparentTropicalLon,
  getSunApparentTropical,
  getTrueLahiriAyanamsa,
} from './highPrecisionEphemeris';
import { RASHI_LORD_KEY, RASHI_NAMES_HI, angularDistance, mod360, signedAngleDiff } from './jyotishCore';
import { getPlanetSiderealLongitudesAtTimestamp, type PlanetKey } from './vedicKundali';
import type { PanchangData } from './vedicPanchang';
import type { MuhuratEventCategoryId } from './vedicMuhuratCalendar';

const MIN = 60000;
const STEP = 4; // मिनट; लग्न 4 मिनट में लगभग 1 अंश चलता है
/** इससे छोटा शुद्ध समय काम का नहीं (आधा मुहूर्त) */
const SHORTEST = 24;

/** कौन से काम गुरु-शुक्र के अस्त में वर्जित हैं */
const STOPPED_BY_ASTA = new Set<MuhuratEventCategoryId>(['vivah', 'griha-pravesh', 'namakaran-mundan', 'bhoomi-pujan']);
export const blockedByAsta = (category: MuhuratEventCategoryId): boolean => STOPPED_BY_ASTA.has(category);

/** उस दिन की दोपहर में गुरु या शुक्र अस्त है या नहीं */
export function astaOn(p: PanchangData): { guru: boolean; shukra: boolean } {
  const jd = momentMs(p, 720) / 86400000 + 2440587.5;
  const sun = getSunApparentTropical(jd).lon;
  const venus = getPlanetApparentTropicalLon('venus', jd);
  const venusRetro = signedAngleDiff(getPlanetApparentTropicalLon('venus', jd + 0.5), venus) < 0;
  return {
    guru: angularDistance(getPlanetApparentTropicalLon('jupiter', jd), sun) <= 11,
    shukra: angularDistance(venus, sun) <= (venusRetro ? 8 : 10),
  };
}

export function momentMs(p: PanchangData, minute: number): number {
  return Date.UTC(p.date.getFullYear(), p.date.getMonth(), p.date.getDate()) - p.city.tzOffset * 3600000 + minute * MIN;
}

type Houses = Record<PlanetKey, number>;
const MALEFIC: readonly PlanetKey[] = ['sun', 'mars', 'saturn', 'rahu', 'ketu'];
const ALL: readonly PlanetKey[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];

/** सात दिन वाले प्लानर के काम भी इन्हीं नियमों से जाँचे जाते हैं */
export type LagnaWork = MuhuratEventCategoryId | 'yatra' | 'vidya' | 'medical' | 'puja';
/** यात्रा का लग्न यात्री की कुंडली से भी देखा जाता है */
export interface NatalRef { rashi: number; lagna: number }

/**
 * लग्न शुद्ध है या नहीं। null = अशुद्ध; 1 = शुद्ध; 2 = शुद्ध और उत्तम।
 * `lagna` 0 = मेष .. 11 = मीन, `h` = हर ग्रह लग्न से किस भाव में, `navamsa` = लग्न का नवांश।
 */
export function lagnaPurity(category: LagnaWork, lagna: number, h: Houses, navamsa?: number, natal?: NatalRef): 1 | 2 | null {
  const any = (keys: readonly PlanetKey[], ...houses: number[]) => keys.some((k) => houses.includes(h[k]));
  const guard = any(['jupiter', 'venus'], 1, 4, 5, 9, 10);
  if (category === 'vivah') {
    const lord = RASHI_LORD_KEY[lagna] as PlanetKey;
    // सप्तम खाली; लग्न में चन्द्र या पाप नहीं; चन्द्र 6-8 में नहीं; अष्टम में मंगल या लग्नेश नहीं
    if (any(ALL, 7) || any(['moon', ...MALEFIC], 1) || any(['moon'], 6, 8) || any(['mars', lord], 8)) return null;
    // चन्द्र सूर्य, मंगल, शनि या शुक्र के साथ न हो, न दो पाप ग्रहों के बीच (बृहत्संहिता, भाग 2, 53.2)
    if ((['sun', 'mars', 'saturn', 'venus'] as const).some((k) => h[k] === h.moon)) return null;
    const beside = (step: number) => MALEFIC.some((k) => h[k] === ((h.moon - 1 + step + 12) % 12) + 1);
    if (beside(1) && beside(-1)) return null;
    // लग्नभंग के बाकी योग; केंद्र-त्रिकोण का गुरु या शुक्र इन्हें काटता है
    const lesser =
      h.saturn === 12 || h.mars === 10 || h.venus === 3 || any(['venus', lord], 6) || any(['mercury', 'jupiter', 'venus'], 8);
    if (lesser && !guard) return null;
    return !lesser && [2, 5, 6, 8].includes(lagna) ? 2 : 1; // मिथुन, कन्या, तुला, धनु
  }
  if (category === 'griha-pravesh') {
    // स्थिर या द्विस्वभाव लग्न, चतुर्थ और अष्टम खाली
    if (lagna % 3 === 0 || any(ALL, 4, 8)) return null;
    return lagna % 3 === 1 && guard ? 2 : 1;
  }
  if (category === 'bhoomi-pujan') {
    if (lagna % 3 === 0 || any(ALL, 8) || any(MALEFIC, 1)) return null;
    return guard ? 2 : 1;
  }
  if (category === 'namakaran-mundan') {
    if (any(ALL, 8) || any(MALEFIC, 1)) return null;
    return guard ? 2 : 1;
  }
  const GOOD = ['mercury', 'jupiter', 'venus'] as const;
  if (category === 'yatra') {
    // मुहूर्त चिन्तामणि 11.43-45: कुम्भ और मीन लग्न या नवांश नहीं; जन्म राशि या जन्म लग्न से आठवीं राशि नहीं
    if (lagna >= 10 || (navamsa !== undefined && navamsa >= 10)) return null;
    if (natal && [natal.rashi, natal.lagna].some((r) => (lagna - r + 12) % 12 === 7)) return null;
    // लग्नेश 6, 7, 8, 12 में नहीं; लग्न में चन्द्र या पाप ग्रह नहीं, शुभ ग्रह उत्तम (वहीं की टीका में गुरु और बादरायण)
    if (any([RASHI_LORD_KEY[lagna] as PlanetKey], 6, 7, 8, 12) || any(['moon', ...MALEFIC], 1)) return null;
    return any(GOOD, 1) ? 2 : 1;
  }
  // 5.38 की टीका: आठवें में कोई ग्रह नहीं; केंद्र-त्रिकोण में शुभ ग्रह उत्तम
  if (category === 'vidya') return any(ALL, 8) ? null : any(GOOD, 1, 4, 5, 7, 9, 10) ? 2 : 1;
  // 2.15: सातवाँ, आठवाँ और बारहवाँ खाली
  if (category === 'medical') return any(ALL, 7, 8, 12) ? null : 1;
  // 2.34: लग्न में गुरु उत्तम; मनाही कोई नहीं लिखी
  if (category === 'puja') return any(['jupiter'], 1) ? 2 : 1;
  // व्यापार और वाहन: 8 और 12 में पाप ग्रह नहीं; व्यापार में कुम्भ लग्न नहीं
  if (any(MALEFIC, 8, 12) || (category === 'vyapar-arambh' && lagna === 10)) return null;
  return any(['mercury', 'jupiter', 'venus', 'moon'], 2, 10, 11) ? 2 : 1;
}

export interface PureWindow {
  startMinutes: number;
  endMinutes: number;
  lagnaHi: string;
  best: boolean;
}

/** [from, to] के भीतर वे सारे टुकड़े जो हर अशुभ काल से बाहर हैं और जिनका लग्न शुद्ध है */
export function pureLagnaWindows(
  p: PanchangData,
  category: LagnaWork,
  from: number,
  to: number,
  natal?: NatalRef
): PureWindow[] {
  const bad = p.ashubhKaals.filter((k) => k.quality === 'ashubh');
  const jdOf = (m: number) => momentMs(p, m) / 86400000 + 2440587.5;
  const ayanamsa = getTrueLahiriAyanamsa(jdOf(720));
  const out: PureWindow[] = [];
  let open: { start: number; end: number; lagna: number; best: boolean } | null = null;
  const close = () => {
    if (open && open.end - open.start >= SHORTEST) {
      out.push({ startMinutes: open.start, endMinutes: open.end, lagnaHi: RASHI_NAMES_HI[open.lagna], best: open.best });
    }
    open = null;
  };
  let sky = { from: -Infinity, lon: null as Record<PlanetKey, number> | null };
  for (let m = Math.ceil(from); m + STEP <= to; m += STEP) {
    if (bad.some((k) => m < k.endMinutes && m + STEP > k.startMinutes)) {
      close();
      continue;
    }
    // चन्द्र भी 1 घंटे में आधा अंश ही चलता है
    if (!sky.lon || m - sky.from >= 60) sky = { from: m, lon: getPlanetSiderealLongitudesAtTimestamp(momentMs(p, m)) };
    const lagnaLon = mod360(getHighPrecisionAscendantTropicalLon(jdOf(m), p.city.lat, p.city.lon) - ayanamsa);
    const lagna = Math.floor(lagnaLon / 30) % 12;
    const h = {} as Houses;
    for (const k of ALL) h[k] = ((Math.floor(sky.lon![k] / 30) - lagna + 12) % 12) + 1;
    const pure = lagnaPurity(category, lagna, h, Math.floor(lagnaLon / (10 / 3)) % 12, natal);
    const now = open as { start: number; end: number; lagna: number; best: boolean } | null;
    if (!pure) close();
    else if (now && now.lagna === lagna && now.best === (pure === 2)) now.end = m + STEP;
    else {
      close();
      open = { start: m, end: m + STEP, lagna, best: pure === 2 };
    }
  }
  close();
  return out;
}
