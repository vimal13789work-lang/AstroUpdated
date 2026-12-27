/** किसी भी पल और शहर का आसमान, draw.ts के लिए */
import * as Astronomy from 'astronomy-engine';
import type { CityLocation } from '../../data/indianCities';
import { cityAtUtc } from '../../lib/cityTime';
import { getTrueLahiriAyanamsa } from '../../lib/highPrecisionEphemeris';
import { NAKSHATRA_NAMES_EN, NAKSHATRA_NAMES_HI, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { lonLat, skyToEcliptic } from '../../lib/phoneToEcliptic';
import { skyVector, type V3 } from '../../lib/pointSky';
import { eclipticToSky } from '../../lib/skyDial';
import { calculateLocalSkyDome } from '../../lib/skyDomeAstronomy';
import { starsToSky } from '../../lib/universe';
import type { PlanetKey } from '../../lib/vedicKundali';
import type { Scene } from './draw';

export type FullScene = Scene & { to: (v: V3) => V3; alts: Record<PlanetKey, { alt: number; az: number; rashi: number }> };
export function makeScene(ms: number, city: CityLocation, birthNak: number | null, isEn: boolean, num: (s: string) => string): FullScene {
  const l = new Date(ms + cityAtUtc(city, ms).tzOffset * 3600000);
  const dome = calculateLocalSkyDome(new Date(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), 12), l.getUTCHours() * 60 + l.getUTCMinutes(), city);
  const to = skyToEcliptic(ms, city.lat, city.lon, getTrueLahiriAyanamsa(ms / 86400000 + 2440587.5));
  const bodies = dome.bodies.map((b) => {
    const v = skyVector(b.azimuthDeg, b.altitudeDeg);
    return { key: b.key, name: isEn ? PLANET_NAMES_EN[b.key] : PLANET_NAMES_HI[b.key], v, lon: b.siderealLon, lat: lonLat(to(v)).lat };
  });
  return {
    far: ([['uranus', Astronomy.Body.Uranus], ['neptune', Astronomy.Body.Neptune]] as const).map(([id, body]) => {
      const t = new Date(ms);
      const o = new Astronomy.Observer(city.lat, city.lon, 0);
      const e = Astronomy.Equator(body, t, o, true, true);
      const q = Astronomy.Horizon(t, o, e.ra, e.dec);
      return { id, v: skyVector(q.azimuth, q.altitude) };
    }),
    m: starsToSky(ms, city.lat, city.lon),
    ecl: eclipticToSky(to), to, bodies,
    sunAlt: dome.bodies.find((b) => b.key === 'sun')!.altitudeDeg,
    alts: Object.fromEntries(dome.bodies.map((b) => [b.key, { alt: b.altitudeDeg, az: b.azimuthDeg, rashi: Math.floor(b.siderealLon / 30) % 12 }])) as FullScene['alts'],
    nakNames: isEn ? NAKSHATRA_NAMES_EN : NAKSHATRA_NAMES_HI,
    rashiNames: isEn ? RASHI_NAMES_EN.map((n) => n.split(' ')[0]) : RASHI_NAMES_HI,
    birthNak, isEn, num,
  };
}
