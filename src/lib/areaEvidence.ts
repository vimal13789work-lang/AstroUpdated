/**
 * हर हिस्से (नौकरी, शादी, सेहत…) के अपने सबूत
 * ----------------------------------------------------------------------------
 * भाव का स्वामी, भाव में बैठे और उसे देखने वाले ग्रह, और उसी भाव के हिसाब से दशा व गोचर।
 * नियम आम पाराशरी परंपरा के हैं; अंक और वज़न हमारे चुने हुए हैं।
 */
import type { AshtakavargaReport } from './ashtakavarga';
import type { AreaSpec, VerdictEvidence } from './combinedVerdict';
import type { calculateKundaliGrahaPowerReport } from './grahaPowerAndDominance';
import { RASHI_LORD_KEY } from './jyotishCore';
import type { PlainTone } from './plainReading';
import { clamp01, gradeOf, softValue } from './softGrade';
import type { KundaliData, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';

type Power = ReturnType<typeof calculateKundaliGrahaPowerReport>;

const EN: Record<string, string> = {
  sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu',
};
const SPECIAL_ASPECT: Partial<Record<PlanetKey, number[]>> = { mars: [4, 8], jupiter: [5, 9], saturn: [3, 10] };
const UPACHAYA = [3, 6, 10, 11];

const planet = (k: KundaliData, key: PlanetKey) => k.planets.find((p) => p.key === key);
const strength = (power: Power, key: PlanetKey) => power.planetProfiles.find((p) => p.planet.key === key)?.effectivePower ?? 50;
const lordOf = (k: KundaliData, house: number) => RASHI_LORD_KEY[(k.lagnaRashiIndex + house - 1) % 12] as PlanetKey;
const housesOwned = (k: KundaliData, key: PlanetKey) => Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => lordOf(k, h) === key);
/** a से गिनने पर b कौन सा भाव है (1..12) */
const count = (a: number, b: number) => ((b - a + 12) % 12) + 1;
const aspects = (key: PlanetKey, from: number, to: number) => {
  if (key === 'rahu' || key === 'ketu') return false;
  const n = count(from, to);
  return n === 7 || Boolean(SPECIAL_ASPECT[key]?.includes(n));
};
const avg = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;

/** स्वामी जिस भाव में बैठा है उसका असर */
const PLACE: Record<number, number> = { 1: 0.9, 2: 0.75, 3: 0.5, 4: 0.85, 5: 0.95, 6: 0.3, 7: 0.8, 8: 0.15, 9: 1, 10: 0.95, 11: 0.9, 12: 0.2 };

export function areaLord(spec: AreaSpec, k: KundaliData, power: Power): VerdictEvidence {
  const rows = spec.houses.map((h) => {
    const key = lordOf(k, h);
    const p = planet(k, key)!;
    const s = strength(power, key);
    // अपने ही भाव में या उसे देखता हुआ स्वामी उस भाव की रक्षा करता है
    const guards = p.house === h || aspects(key, p.house, h) ? 0.12 : 0;
    return { h, p, s, own: p.house === h, v: clamp01(0.5 * softValue(s, 62, 42) + 0.5 * PLACE[p.house] + guards) };
  });
  return {
    id: 'lord', labelHi: 'इस हिस्से का मालिक ग्रह', labelEn: 'The planet that rules this area',
    technicalHi: rows.map((r) => `भाव ${r.h} का स्वामी ${r.p.nameHi} ${r.own ? 'अपने ही भाव में' : `भाव ${r.p.house} में`}, बल ${Math.round(r.s)}%`).join('; '),
    technicalEn: rows.map((r) => `House ${r.h} lord ${EN[r.p.key]} in ${r.own ? 'its own house' : `house ${r.p.house}`}, strength ${Math.round(r.s)}%`).join('; '),
    ...gradeOf(avg(rows.map((r) => r.v))), weight: 2,
  };
}

/** ग्रह स्वभाव से शुभ (+) या पाप (−); बढ़ता चन्द्र शुभ, घटता चन्द्र हल्का */
function nature(k: KundaliData, key: PlanetKey, house: number): number {
  if (key === 'jupiter' || key === 'venus') return 1;
  if (key === 'mercury') return 0.6;
  if (key === 'moon') {
    const gap = ((planet(k, 'moon')?.siderealLon ?? 0) - (planet(k, 'sun')?.siderealLon ?? 0) + 360) % 360;
    return gap < 180 ? 0.7 : 0.1;
  }
  // उपचय भाव (3, 6, 10, 11) में पाप ग्रह भी काम बनाते हैं
  if (UPACHAYA.includes(house)) return 0.5;
  return key === 'sun' ? -0.5 : -0.9;
}

export function areaHouse(spec: AreaSpec, k: KundaliData): VerdictEvidence {
  const values: number[] = [];
  const hi: string[] = [];
  const en: string[] = [];
  for (const h of spec.houses) {
    const inside = k.planets.filter((p) => p.house === h);
    const seeing = k.planets.filter((p) => p.house !== h && aspects(p.key, p.house, h));
    const lord = lordOf(k, h);
    const pull = (key: PlanetKey) => (key === lord ? Math.max(0.6, nature(k, key, h)) : nature(k, key, h));
    const sum = inside.reduce((a, p) => a + pull(p.key), 0) + 0.6 * seeing.reduce((a, p) => a + pull(p.key), 0);
    values.push(clamp01(0.55 + 0.2 * sum, 0.1));
    const names = (list: typeof inside, f: (p: (typeof inside)[number]) => string) => list.map(f).join(', ');
    hi.push(`भाव ${h} में ${inside.length ? names(inside, (p) => p.nameHi) : 'कोई ग्रह नहीं'}${seeing.length ? `, दृष्टि ${names(seeing, (p) => p.nameHi)} की` : ''}`);
    en.push(`House ${h}: ${inside.length ? names(inside, (p) => EN[p.key]) : 'empty'}${seeing.length ? `, aspected by ${names(seeing, (p) => EN[p.key])}` : ''}`);
  }
  return {
    id: 'house', labelHi: 'इस हिस्से पर असर डालने वाले ग्रह', labelEn: 'Planets acting on this area',
    technicalHi: hi.join('; '), technicalEn: en.join('; '), ...gradeOf(avg(values)), weight: 1,
  };
}

/** दशा का ग्रह इस विषय को बनाने वाले भावों से जुड़ा है या रोकने वाले भावों से */
function dashaLordFit(spec: AreaSpec, k: KundaliData, power: Power, key: PlanetKey) {
  const p = planet(k, key)!;
  const owned = housesOwned(k, key);
  // राहु-केतु किसी राशि के स्वामी नहीं; वे अपनी राशि के मालिक का फल देते हैं
  const viaLord = owned.length ? owned : housesOwned(k, RASHI_LORD_KEY[p.rashiIndex] as PlanetKey);
  const links: [number, number][] = [[p.house, 2], ...viaLord.map((h): [number, number] => [h, owned.length ? 1 : 0.5])];
  const sum = (list: readonly number[]) => links.reduce((a, [h, w]) => a + (list.includes(h) ? w : 0), 0);
  const yes = sum(spec.kp[0]);
  const no = sum(spec.kp[1]);
  const karaka = spec.planets.includes(key) ? 0.12 : 0;
  const link = clamp01(0.55 + (0.4 * (yes - no)) / Math.max(2, yes + no) + karaka);
  return { houses: [...new Set([p.house, ...viaLord])].sort((a, b) => a - b), value: 0.65 * link + 0.35 * softValue(strength(power, key), 62, 42) };
}

const GENERAL: Record<PlainTone, number> = { good: 0.9, mixed: 0.55, care: 0.2 };

export function areaDasha(spec: AreaSpec, k: KundaliData, power: Power, dasha: VimshottariResult, general: PlainTone): VerdictEvidence {
  const maha = dasha.activeMahadasha.planet;
  const antar = dasha.activeAntardasha.planet;
  const m = dashaLordFit(spec, k, power, maha.key as PlanetKey);
  const a = dashaLordFit(spec, k, power, antar.key as PlanetKey);
  return {
    id: 'dasha', labelHi: 'अभी चल रहे दौर का इस हिस्से पर असर', labelEn: 'Your current phase, for this area',
    technicalHi: `${maha.nameHi} महादशा (भाव ${m.houses.join(', ')} से जुड़ी) में ${antar.nameHi} अन्तर्दशा (भाव ${a.houses.join(', ')} से जुड़ी)`,
    technicalEn: `${EN[antar.key]} Antardasha (houses ${a.houses.join(', ')}) in ${EN[maha.key]} Mahadasha (houses ${m.houses.join(', ')})`,
    ...gradeOf(0.75 * (0.45 * m.value + 0.55 * a.value) + 0.25 * GENERAL[general]), weight: 1.5,
  };
}

export function areaTransit(spec: AreaSpec, k: KundaliData, now: KundaliData, av: AshtakavargaReport): VerdictEvidence {
  const moon = planet(k, 'moon')?.rashiIndex ?? k.lagnaRashiIndex;
  const at = (key: PlanetKey) => planet(now, key)?.rashiIndex ?? moon;
  const read = (key: 'jupiter' | 'saturn') => {
    const rashi = at(key);
    const fromMoon = count(moon, rashi);
    const fromLagna = count(k.lagnaRashiIndex, rashi);
    const sits = spec.houses.includes(fromLagna);
    const sees = spec.houses.some((h) => aspects(key, fromLagna, h));
    const seesFromMoon = spec.houses.some((h) => fromMoon === h || aspects(key, fromMoon, h));
    const sav = av.houses[fromLagna - 1]?.savBindus ?? 28;
    return { fromMoon, fromLagna, sits, sees, seesFromMoon, support: Math.max(-0.1, Math.min(0.1, (sav - 28) * 0.015)) };
  };
  const g = read('jupiter');
  const s = read('saturn');
  const guru = 0.5 + ([2, 5, 7, 9, 11].includes(g.fromMoon) ? 0.15 : -0.1) + (g.sits || g.sees ? 0.25 : 0) + (g.seesFromMoon ? 0.1 : 0) + g.support;
  const shani = 0.5 + ([3, 6, 11].includes(s.fromMoon) ? 0.2 : -0.08) + (s.sits ? -0.18 : s.sees ? -0.1 : 0.05) + s.support;
  const touch = (r: typeof g) => (r.sits ? ['इसी भाव में', 'in this house'] : r.sees ? ['इस भाव पर दृष्टि', 'aspecting this house'] : ['इस भाव से दूर', 'not touching this house']);
  return {
    id: 'transit', labelHi: 'गुरु और शनि की अभी की चाल, इस हिस्से पर', labelEn: 'Jupiter and Saturn now, for this area',
    technicalHi: `गुरु चन्द्र से भाव ${g.fromMoon}, लग्न से ${g.fromLagna} (${touch(g)[0]}); शनि चन्द्र से भाव ${s.fromMoon}, लग्न से ${s.fromLagna} (${touch(s)[0]})`,
    technicalEn: `Jupiter ${g.fromMoon} from Moon, ${g.fromLagna} from Lagna (${touch(g)[1]}); Saturn ${s.fromMoon} from Moon, ${s.fromLagna} from Lagna (${touch(s)[1]})`,
    ...gradeOf((clamp01(guru) + clamp01(shani)) / 2), weight: 1,
  };
}
