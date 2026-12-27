/** आसमान में मेरी कुंडली: जन्म के ग्रह, दशा, साढ़ेसाती की दूरी, आज का चंद्रबल और ताराबल। फल सिर्फ़ उन्हीं नियमों से जो ऐप में स्रोत के साथ पहले से हैं। */
import type { CityLocation } from '../data/indianCities';
import { moonStrength, skyFromLongitudes, taraStrength, type BalaQuality } from './muhuratRules';
import { lonOf, nextChange, turn } from './skyNext';
import { combustOrb, type PlanetKey } from './vedicKundali';
import { calculateVimshottariDasha } from './vimshottariDasha';

export interface Natal { lons: Record<PlanetKey, number>; lagna: number; moonRashi: number; nak: number }
export interface Person { id: string; name: string; birthDateStr: string; birthTimeStr: string; city: CityLocation; ms: number }

/** क्षितिज के पूर्व में उगता राशि अंश; ecl = राशि चक्र से आसमान */
export function risingLon(ecl: (lon: number, lat: number) => readonly [number, number, number]): number {
  const [a, b] = [ecl(0, 0), ecl(90, 0)];
  const lon = (Math.atan2(-a[2], b[2]) * 180) / Math.PI;
  // दो बिंदुओं में से पूरब वाला
  const east = ecl(lon, 0)[0] > 0 ? lon : lon + 180;
  return ((east % 360) + 360) % 360;
}

export function dashaNow(p: Person, ms: number): { maha: PlanetKey; antar: PlanetKey; until: number } {
  const d = calculateVimshottariDasha({ birthDateStr: p.birthDateStr, birthTimeStr: p.birthTimeStr, cityId: p.city.id, cityNameHi: p.city.nameHi, tzOffset: p.city.tzOffset, isDefault: false }, new Date(ms));
  return { maha: d.activeMahadasha.planet.key as PlanetKey, antar: d.activeAntardasha.planet.key as PlanetKey, until: d.activeAntardasha.endDate.getTime() };
}

export interface SadeSati { /** चंद्र राशि से शनि का भाव */ house: number; on: boolean; part: 0 | 1 | 2 | 3; /** चंद्र राशि के बीच से शनि, अंश */ away: number; /** चल रही हो तो शनि यह राशि कब छोड़ेगा; नहीं तो 12वीं राशि में कब आएगा */ change: number | null }
export function sadeSati(moonRashi: number, saturn: number, ms: number): SadeSati {
  const house = ((Math.floor(saturn / 30) - moonRashi + 12) % 12) + 1;
  const part = ({ 12: 1, 1: 2, 2: 3 } as Record<number, 1 | 2 | 3>)[house] ?? 0;
  let change: number | null = null;
  let t = ms;
  for (let i = 0; i < 40; i++) {
    const c = nextChange('saturn', t, 30, 1200);
    if (!c) break;
    if (part || c.to === (moonRashi + 11) % 12) { change = c.at; break; }
    t = c.at + 86400000;
  }
  return { house, on: part > 0, part, away: turn(saturn - (moonRashi * 30 + 15)), change };
}

export interface DayStrength { moon: BalaQuality; house: number; tara: BalaQuality; star: number }
export function dayStrength(n: Pick<Natal, 'moonRashi' | 'nak'>, lons: Record<PlanetKey, number>): DayStrength {
  const m = moonStrength(n.moonRashi, skyFromLongitudes(lons));
  const t = taraStrength(n.nak, lons.moon);
  return { moon: m.quality, house: m.house, tara: t.quality, star: t.number };
}

export interface Hit { now: PlanetKey; natal: PlanetKey; gap: number }
/** आज का ग्रह जन्म के किसी ग्रह के 2° के अंदर */
export function hits(natal: Record<PlanetKey, number>, lons: Record<PlanetKey, number>, near = 2): Hit[] {
  const keys = Object.keys(lons) as PlanetKey[];
  return keys.flatMap((now) => keys.map((k) => ({ now, natal: k, gap: Math.abs(turn(lons[now] - natal[k])) }))).filter((h) => h.gap <= near).sort((a, b) => a.gap - b.gap);
}

/** सूरज की चमक में छिपा: सूर्य सिद्धान्त की दूरी के अंदर */
export function combust(key: PlanetKey, lons: Record<PlanetKey, number>, ms: number): { gap: number; orb: number } | null {
  if (key === 'sun' || key === 'rahu' || key === 'ketu') return null;
  const orb = combustOrb(key, key !== 'moon' && turn(lonOf(key, ms + 21600000) - lonOf(key, ms - 21600000)) < 0);
  const gap = Math.abs(turn(lons[key] - lons.sun));
  return gap <= orb ? { gap, orb } : null;
}
