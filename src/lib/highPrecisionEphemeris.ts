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
  type AyanamsaSystem,
  type LunarNodeMode,
  getCustomAyanamsaOffsetDeg,
  getPanchangRuleset,
  getSelectedAyanamsaSystem,
  getSelectedNodeMode,
  getTopocentricMoonEnabled,
  jdToDate,
  mod360,
} from './jyotishCore';
import {
  isHighPrecisionEngineActive,
  sweCalculateMoonRiseSet,
  sweCalculateSunTimes,
  sweGetAscendantTropicalLon,
  sweGetHeliocentricPosition,
  sweGetLahiriAyanamsa,
  sweGetMoonTropical,
  sweGetMoonTropicalTopocentric,
  sweGetNutation,
  sweGetPlacidusCuspsTropical,
  sweGetPlanetTropicalCoords,
  sweGetPlanetTropicalLon,
  sweGetRahuTropicalLon,
  sweGetSunTropical,
} from './swissEphManager';

export interface TopocentricObserverInput {
  lat: number;
  lon: number;
  elevationMeters?: number;
}

export { jdToDate };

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
 * Compute sidereal Ayanamsa for the configured or specified system.
 * J2000 reference offsets relative to Mean True Lahiri (Chitrapaksha):
 *  - lahiri: 23°51'25.5" (Swiss Ephemeris SE_SIDM_LAHIRI)
 *  - true_citra: ~23°50'30" (-0°00'56" from Lahiri, fixed Spica 180°00')
 *  - pushya_paksha: ~22°43'24" (-1°07'48" from Lahiri, Delta Cancri 106°00'; Swiss Ephemeris SE_SIDM_TRUE_PUSHYA)
 *  - kp (Krishnamurti): ~23°45'08" (-0°05'49" from Lahiri)
 *  - raman: ~22°24'38" (-1°26'47" from Lahiri)
 *  - fagan_bradley: ~24°44'15" (+0°53'00" from Lahiri)
 *  - custom: Lahiri + getCustomAyanamsaOffsetDeg()
 */
export function getTrueLahiriAyanamsa(
  jd: number,
  system: AyanamsaSystem = getSelectedAyanamsaSystem()
): number {
  const customOffset = system === 'custom' ? getCustomAyanamsaOffsetDeg() : 0;
  if (isHighPrecisionEngineActive()) {
    try {
      const ayan = sweGetLahiriAyanamsa(jd, system, customOffset);
      if (ayan !== null) return ayan;
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const T = (jd - 2451545.0) / 36525.0;
  const meanLahiri =
    23.857092 +
    1.39697128 * T +
    0.0003086 * T * T -
    0.00000002 * T * T * T;
  const systemOffsetDeg =
    system === 'kp'
      ? -0.096852
      : system === 'raman'
        ? -1.446301
        : system === 'fagan_bradley'
          ? 0.883208
          : system === 'true_citra'
            ? -0.0155
            : system === 'pushya_paksha'
              ? -1.13
              : system === 'custom'
                ? customOffset
                : 0;
  const { dPsiDeg } = getIAU2000BNutation(jd);
  return meanLahiri + systemOffsetDeg + dPsiDeg;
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
 * Moon apparent true ecliptic coordinates of date (ECT),
 * optionally applying topocentric lunar parallax (~up to 1°) when enabled.
 */
export function getMoonApparentTropical(
  jd: number,
  observer?: TopocentricObserverInput
): {
  lon: number;
  lat: number;
  distAU: number;
} {
  const useTopocentric = Boolean(observer && getTopocentricMoonEnabled());
  const elevMeters = Math.max(
    0,
    observer?.elevationMeters ?? getPanchangRuleset().elevationMeters
  );

  if (isHighPrecisionEngineActive()) {
    try {
      const res =
        useTopocentric && observer
          ? sweGetMoonTropicalTopocentric(jd, observer.lat, observer.lon, elevMeters)
          : sweGetMoonTropical(jd);
      if (res) return res;
    } catch {
      // Fall back to Low Size Engine
    }
  }

  const date = jdToDate(jd);
  if (useTopocentric && observer) {
    const astroObs = new Astronomy.Observer(observer.lat, observer.lon, elevMeters);
    const time = Astronomy.MakeTime(date);
    const eq = Astronomy.Equator(Astronomy.Body.Moon, time, astroObs, true, true);
    const { trueObliquityDeg } = getIAU2000BNutation(jd);
    const raRad = eq.ra * 15 * DEG2RAD;
    const decRad = eq.dec * DEG2RAD;
    const epsRad = trueObliquityDeg * DEG2RAD;
    const lonRad = Math.atan2(
      Math.sin(raRad) * Math.cos(epsRad) + Math.tan(decRad) * Math.sin(epsRad),
      Math.cos(raRad)
    );
    const latRad = Math.asin(
      Math.max(
        -1,
        Math.min(
          1,
          Math.sin(decRad) * Math.cos(epsRad) -
            Math.cos(decRad) * Math.sin(epsRad) * Math.sin(raRad)
        )
      )
    );
    return {
      lon: mod360(lonRad * RAD2DEG),
      lat: latRad * RAD2DEG,
      distAU: eq.dist,
    };
  }

  const pos = Astronomy.EclipticGeoMoon(date);
  return {
    lon: mod360(pos.lon),
    lat: pos.lat,
    distAU: pos.dist,
  };
}

export function getPlanetApparentTropicalCoords(
  planet: OuterOrInnerPlanet,
  jd: number
): { lon: number; lat: number } {
  if (isHighPrecisionEngineActive()) {
    try {
      const coords = sweGetPlanetTropicalCoords(planet, jd);
      if (coords) return coords;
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
  return { lon: mod360(sphere.lon), lat: sphere.lat };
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
  return getPlanetApparentTropicalCoords(planet, jd).lon;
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
 * Lunar Ascending Node (Rahu) apparent tropical longitude (supports Mean or True osculating node).
 */
export function getRahuApparentTropicalLon(
  jd: number,
  nodeMode: LunarNodeMode = getSelectedNodeMode()
): number {
  if (isHighPrecisionEngineActive()) {
    try {
      const lon = sweGetRahuTropicalLon(jd, nodeMode);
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

  if (nodeMode === 'mean') {
    return mod360(meanNode + dPsiDeg);
  }

  // True osculating ascending node perturbation series (Meeus Ch. 47)
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * DEG2RAD;
  const M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T) * DEG2RAD;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * DEG2RAD;
  const F = (93.2720950 + 483202.0175233 * T - 0.0036539 * T * T) * DEG2RAD;
  const trueOffset =
    -1.4979 * Math.sin(2 * (D - F)) -
    0.1500 * Math.sin(M) -
    0.1226 * Math.sin(2 * D) +
    0.1176 * Math.sin(2 * F) -
    0.0801 * Math.sin(2 * (Mp - F));
  return mod360(meanNode + trueOffset + dPsiDeg);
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
 * Authentic 12-house Placidus Cusps (Sidereal degrees 0..360) for KP & Bhava Chalit.
 * Uses Swiss Ephemeris `swe_houses('P')` when active, and iterative Placidus
 * semi-arc spherical trigonometry on RAMC/True Obliquity in Low-Size mode.
 */
export function calculatePlacidusSiderealCusps(
  jd: number,
  lat: number,
  lon: number,
  ayanamsaDeg: number
): { cusps: number[]; ascendant: number; mc: number } {
  if (isHighPrecisionEngineActive()) {
    try {
      const sweCusps = sweGetPlacidusCuspsTropical(jd, lat, lon);
      if (sweCusps && sweCusps.cusps.length === 12) {
        return {
          cusps: sweCusps.cusps.map((c) => mod360(c - ayanamsaDeg)),
          ascendant: mod360(sweCusps.ascendant - ayanamsaDeg),
          mc: mod360(sweCusps.mc - ayanamsaDeg),
        };
      }
    } catch {
      // Fall back to trigonometric solver below
    }
  }

  const time = Astronomy.MakeTime(jdToDate(jd));
  const gastDeg = Astronomy.SiderealTime(time) * 15;
  const ramcDeg = mod360(gastDeg + lon);
  const ramcRad = ramcDeg * DEG2RAD;
  const { trueObliquityDeg } = getIAU2000BNutation(jd);
  const epsRad = trueObliquityDeg * DEG2RAD;
  const safeLat = Math.max(-65.5, Math.min(65.5, lat));
  const latRad = safeLat * DEG2RAD;

  // Tropical MC (House 10 cusp) & Ascendant (House 1 cusp)
  const mcTrop = mod360(
    Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(epsRad)) * RAD2DEG
  );
  const ascTrop = mod360(
    Math.atan2(
      Math.cos(ramcRad),
      -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad))
    ) * RAD2DEG
  );

  // Iterative Placidus semi-arc solver:
  // Diurnal East (H11 = 1/3 DSA, H12 = 2/3 DSA): RA = RAMC + f * (90 + AD)
  // Nocturnal East (H2 = 2/3 NSA from IC, H3 = 1/3 NSA from IC): RA = RAMC + 180 - f * (90 - AD)
  const iterateCusp = (isDiurnalEast: boolean, mcFraction: number): number => {
    let raDeg = isDiurnalEast
      ? mod360(ramcDeg + mcFraction * 90)
      : mod360(ramcDeg + 180 - mcFraction * 90);
    for (let i = 0; i < 16; i++) {
      const raR = raDeg * DEG2RAD;
      const lamR = Math.atan2(Math.sin(raR), Math.cos(raR) * Math.cos(epsRad));
      const sinDecl = Math.sin(epsRad) * Math.sin(lamR);
      const decl = Math.asin(Math.max(-0.9999, Math.min(0.9999, sinDecl)));
      const adArg = Math.max(-0.9999, Math.min(0.9999, Math.tan(latRad) * Math.tan(decl)));
      const adDeg = Math.asin(adArg) * RAD2DEG;
      const nextRa = isDiurnalEast
        ? mod360(ramcDeg + mcFraction * (90 + adDeg))
        : mod360(ramcDeg + 180 - mcFraction * (90 - adDeg));
      const diff = ((nextRa - raDeg + 540) % 360) - 180;
      raDeg = mod360(raDeg + diff);
      if (Math.abs(diff) < 1e-5) break;
    }
    const finalR = raDeg * DEG2RAD;
    return mod360(Math.atan2(Math.sin(finalR), Math.cos(finalR) * Math.cos(epsRad)) * RAD2DEG);
  };

  const c10 = mcTrop;
  const c11 = iterateCusp(true, 1 / 3);
  const c12 = iterateCusp(true, 2 / 3);
  const c1 = ascTrop;
  const c2 = iterateCusp(false, 2 / 3);
  const c3 = iterateCusp(false, 1 / 3);

  const tropCusps = [
    c1,
    c2,
    c3,
    mod360(c10 + 180), // H4 (IC)
    mod360(c11 + 180), // H5
    mod360(c12 + 180), // H6
    mod360(c1 + 180), // H7 (DSC)
    mod360(c2 + 180), // H8
    mod360(c3 + 180), // H9
    c10, // H10 (MC)
    c11, // H11
    c12, // H12
  ];

  return {
    cusps: tropCusps.map((c) => mod360(c - ayanamsaDeg)),
    ascendant: mod360(ascTrop - ayanamsaDeg),
    mc: mod360(mcTrop - ayanamsaDeg),
  };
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
 * Exact Sunrise, Sunset, and Solar Noon (Madhyahna) in local minutes from 00:00,
 * incorporating horizon dip compensation for elevated cities (`0.0293 * sqrt(elev_m)` deg).
 */
export function calculateHighPrecisionSunTimes(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number,
  elevationMeters: number = getPanchangRuleset().elevationMeters
): { sunriseMin: number; sunsetMin: number; solarNoonMin: number } {
  const safeElev = Number.isFinite(elevationMeters)
    ? Math.max(0, Math.min(6000, elevationMeters))
    : 0;
  const dipDeg = safeElev > 0 ? 0.0293 * Math.sqrt(safeElev) : 0;

  if (isHighPrecisionEngineActive()) {
    try {
      const res = sweCalculateSunTimes(year, month, day, lat, lon, tzOffset, safeElev);
      if (res) {
        if (dipDeg <= 0) return res;
        // Apply geometric horizon dip shift over sea-level upper-limb altitude (-50')
        const localMidnightUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffset * 3600000;
        const startDate = new Date(localMidnightUtcMs);
        const obs = new Astronomy.Observer(lat, lon, safeElev);
        const seaRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, startDate, 1.1);
        const dipRise = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, +1, startDate, 1.1, -(50 / 60) - dipDeg);
        const seaSet = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, -1, startDate, 1.1);
        const dipSet = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, -1, startDate, 1.1, -(50 / 60) - dipDeg);
        const riseShiftMin =
          seaRise && dipRise ? (dipRise.date.getTime() - seaRise.date.getTime()) / 60000 : 0;
        const setShiftMin =
          seaSet && dipSet ? (dipSet.date.getTime() - seaSet.date.getTime()) / 60000 : 0;
        return {
          sunriseMin: res.sunriseMin + riseShiftMin,
          sunsetMin: res.sunsetMin + setShiftMin,
          solarNoonMin: res.solarNoonMin,
        };
      }
    } catch {
      // Fall back to Low Size Engine
    }
  }
  const observer = new Astronomy.Observer(lat, lon, safeElev);
  const localMidnightUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffset * 3600000;
  const startDate = new Date(localMidnightUtcMs);

  const riseEvent =
    dipDeg > 0
      ? Astronomy.SearchAltitude(Astronomy.Body.Sun, observer, +1, startDate, 1.1, -(50 / 60) - dipDeg)
      : Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, startDate, 1.1);
  const setEvent =
    dipDeg > 0
      ? Astronomy.SearchAltitude(Astronomy.Body.Sun, observer, -1, startDate, 1.1, -(50 / 60) - dipDeg)
      : Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, startDate, 1.1);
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
