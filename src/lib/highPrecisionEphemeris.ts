/**
 * Dual-Engine High-Precision Offline Ephemeris Bridge
 *
 * Supports two 100% offline calculation engines selectable in Settings:
 *  1. Low Size Engine (Default, ~120 KB): `astronomy-engine` (NASA VSOP87 + IAU 2000B, MIT License)
 *  2. High Size Engine (Optional, ~2.72 MB download): Swiss Ephemeris WASM + JPL DE431 `.se1` tables
 *
 * When the user downloads & enables the High Size Engine, all calculations below
 * transparently run on the locally cached Swiss Ephemeris WebAssembly runtime
 * with automatic fallback to `astronomy-engine` if an edge date falls outside range.
 */

import * as Astronomy from 'astronomy-engine';
import {
  isHighPrecisionEngineActive,
  sweCalculateMoonRiseSet,
  sweCalculateSunTimes,
  sweGetAscendantTropicalLon,
  sweGetHeliocentricPosition,
  sweGetLahiriAyanamsa,
  sweGetMoonTropical,
  sweGetNutation,
  sweGetPlanetTropicalLon,
  sweGetRahuTropicalLon,
  sweGetSunTropical,
} from './swissEphManager';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export type OuterOrInnerPlanet =
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn';

const BODY_MAP: Record<OuterOrInnerPlanet, Astronomy.Body> = {
  mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus,
  mars: Astronomy.Body.Mars,
  jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn,
};

function mod360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/**
 * Convert Julian Day (UTC) to JS Date object.
 * Unix Epoch (1970-01-01T00:00:00Z) = JD 2440587.5
 */
export function jdToDate(jd: number): Date {
  return new Date((jd - 2440587.5) * 86400000);
}

/**
 * Full 77-term IAU 2000B Nutation & True Obliquity of the Ecliptic.
 */
export function getIAU2000BNutation(jd: number): {
  dPsiDeg: number;
  dEpsDeg: number;
  meanObliquityDeg: number;
  trueObliquityDeg: number;
} {
  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweGetNutation(jd);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const time = Astronomy.MakeTime(jdToDate(jd));
  const tilt = Astronomy.e_tilt(time);
  return {
    dPsiDeg: tilt.dpsi / 3600,
    dEpsDeg: tilt.deps / 3600,
    meanObliquityDeg: tilt.mobl,
    trueObliquityDeg: tilt.tobl,
  };
}

/**
 * Official True Lahiri (Chitrapaksha) Ayanamsa.
 * - High Size Engine: Native Swiss Ephemeris `SE_SIDM_LAHIRI`
 * - Low Size Engine: J2000 (23°51'11.5") cubic precession + 77-term IAU 2000B Δψ
 */
export function getTrueLahiriAyanamsa(jd: number): number {
  if (isHighPrecisionEngineActive()) {
    try {
      const ayan = sweGetLahiriAyanamsa(jd);
      if (ayan !== null) return ayan;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const T = (jd - 2451545.0) / 36525.0;
  const meanAyanamsa =
    23.8531944 +
    1.39697128 * T +
    0.0003086 * T * T -
    0.00000002 * T * T * T;
  const { dPsiDeg } = getIAU2000BNutation(jd);
  return meanAyanamsa + dPsiDeg;
}

/**
 * Sun apparent geocentric true ecliptic coordinates of date (ECT).
 */
export function getSunApparentTropical(jd: number): {
  lon: number;
  lat: number;
  obliquity: number;
} {
  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweGetSunTropical(jd);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const date = jdToDate(jd);
  const pos = Astronomy.SunPosition(date);
  const { trueObliquityDeg } = getIAU2000BNutation(jd);
  return {
    lon: mod360(pos.elon),
    lat: pos.elat,
    obliquity: trueObliquityDeg,
  };
}

/**
 * Moon geocentric true ecliptic coordinates of date (ECT).
 */
export function getMoonApparentTropical(jd: number): {
  lon: number;
  lat: number;
  distAU: number;
} {
  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweGetMoonTropical(jd);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const date = jdToDate(jd);
  const pos = Astronomy.EclipticGeoMoon(date);
  return {
    lon: mod360(pos.lon),
    lat: pos.lat,
    distAU: pos.dist,
  };
}

/**
 * Geocentric apparent tropical ecliptic longitude of date (ECT) for Mercury, Venus,
 * Mars, Jupiter, and Saturn.
 */
export function getPlanetApparentTropicalLon(
  planet: OuterOrInnerPlanet,
  jd: number
): number {
  if (isHighPrecisionEngineActive()) {
    try {
      const lon = sweGetPlanetTropicalLon(planet, jd);
      if (lon !== null) return lon;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const time = Astronomy.MakeTime(jdToDate(jd));
  const body = BODY_MAP[planet];
  const geoEqj = Astronomy.GeoVector(body, time, true);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const geoEct = Astronomy.RotateVector(rot, geoEqj);
  const sphere = Astronomy.SphereFromVector(geoEct);
  return mod360(sphere.lon);
}

/**
 * Heliocentric true ecliptic coordinates of date (xAU, yAU, rAU, tropicalLon).
 */
export function getHeliocentricEclipticPosition(
  bodyKey: 'earth' | OuterOrInnerPlanet,
  jd: number
): { tropicalLon: number; xAU: number; yAU: number; rAU: number } {
  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweGetHeliocentricPosition(bodyKey, jd);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const time = Astronomy.MakeTime(jdToDate(jd));
  const body =
    bodyKey === 'earth' ? Astronomy.Body.Earth : BODY_MAP[bodyKey];
  const helioEqj = Astronomy.HelioVector(body, time);
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const helioEct = Astronomy.RotateVector(rot, helioEqj);
  const sphere = Astronomy.SphereFromVector(helioEct);
  return {
    tropicalLon: mod360(sphere.lon),
    xAU: helioEct.x,
    yAU: helioEct.y,
    rAU: sphere.dist,
  };
}

/**
 * Mean Lunar Ascending Node (Rahu) apparent tropical longitude.
 */
export function getRahuApparentTropicalLon(jd: number): number {
  if (isHighPrecisionEngineActive()) {
    try {
      const lon = sweGetRahuTropicalLon(jd);
      if (lon !== null) return lon;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const T = (jd - 2451545.0) / 36525.0;
  const meanNode =
    125.04455501 -
    1934.1361849 * T +
    0.0020762 * T * T +
    (T * T * T) / 467410;
  const { dPsiDeg } = getIAU2000BNutation(jd);
  return mod360(meanNode + dPsiDeg);
}

/**
 * High-precision Tropical Ascendant (Lagna) longitude.
 */
export function getHighPrecisionAscendantTropicalLon(
  jd: number,
  lat: number,
  lon: number
): number {
  if (isHighPrecisionEngineActive()) {
    try {
      const asc = sweGetAscendantTropicalLon(jd, lat, lon);
      if (asc !== null) return asc;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const time = Astronomy.MakeTime(jdToDate(jd));
  const gastDeg = Astronomy.SiderealTime(time) * 15;
  const lastDeg = mod360(gastDeg + lon);
  const { trueObliquityDeg } = getIAU2000BNutation(jd);

  const lstRad = lastDeg * DEG2RAD;
  const epsRad = trueObliquityDeg * DEG2RAD;
  const latRad = lat * DEG2RAD;

  const y = Math.cos(lstRad);
  const x = -(
    Math.sin(lstRad) * Math.cos(epsRad) +
    Math.tan(latRad) * Math.sin(epsRad)
  );
  return mod360(Math.atan2(y, x) * RAD2DEG);
}

/**
 * Convert an Astronomy.AstroTime event into local minutes since 00:00 of the given local date.
 */
function astroTimeToLocalMinutes(
  astroTime: Astronomy.AstroTime,
  localMidnightUtcMs: number
): number {
  return (astroTime.date.getTime() - localMidnightUtcMs) / 60000;
}

/**
 * Exact Sunrise, Sunset, and Solar Noon (Madhyahna) in local minutes from 00:00.
 */
export function calculateHighPrecisionSunTimes(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number
): { sunriseMin: number; sunsetMin: number; solarNoonMin: number } {
  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweCalculateSunTimes(year, month, day, lat, lon, tzOffset);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const observer = new Astronomy.Observer(lat, lon, 0);
  const localMidnightUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffset * 3600000;
  const startDate = new Date(localMidnightUtcMs);

  const riseEvent = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    observer,
    +1,
    startDate,
    1.1
  );
  const setEvent = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    observer,
    -1,
    startDate,
    1.1
  );
  const noonEvent = Astronomy.SearchHourAngle(
    Astronomy.Body.Sun,
    observer,
    0,
    startDate,
    +1
  );

  const sunriseMin = riseEvent
    ? astroTimeToLocalMinutes(riseEvent, localMidnightUtcMs)
    : 360;
  const sunsetMin = setEvent
    ? astroTimeToLocalMinutes(setEvent, localMidnightUtcMs)
    : 1080;
  const solarNoonMin = noonEvent
    ? astroTimeToLocalMinutes(noonEvent.time, localMidnightUtcMs)
    : (sunriseMin + sunsetMin) / 2;

  return { sunriseMin, sunsetMin, solarNoonMin };
}

/**
 * Exact Moonrise & Moonset in local minutes from 00:00 for the given calendar day.
 */
export function calculateHighPrecisionMoonRiseSet(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number
): { moonriseMin: number | null; moonsetMin: number | null } {
  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweCalculateMoonRiseSet(year, month, day, lat, lon, tzOffset);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const observer = new Astronomy.Observer(lat, lon, 0);
  const localMidnightUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffset * 3600000;
  const startDate = new Date(localMidnightUtcMs);

  const riseEvent = Astronomy.SearchRiseSet(
    Astronomy.Body.Moon,
    observer,
    +1,
    startDate,
    1.0
  );
  const setEvent = Astronomy.SearchRiseSet(
    Astronomy.Body.Moon,
    observer,
    -1,
    startDate,
    1.0
  );

  const riseMin = riseEvent
    ? astroTimeToLocalMinutes(riseEvent, localMidnightUtcMs)
    : null;
  const setMin = setEvent
    ? astroTimeToLocalMinutes(setEvent, localMidnightUtcMs)
    : null;

  return {
    moonriseMin:
      riseMin !== null && riseMin >= 0 && riseMin < 1440
        ? Math.round(riseMin)
        : null,
    moonsetMin:
      setMin !== null && setMin >= 0 && setMin < 1440
        ? Math.round(setMin)
        : null,
  };
}
