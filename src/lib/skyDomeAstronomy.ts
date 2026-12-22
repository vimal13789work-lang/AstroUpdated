import { cityAtLocal } from './cityTime';
import * as Astronomy from 'astronomy-engine';
import { CityLocation } from '../data/indianCities';
import {
  type OuterOrInnerPlanet,
  getHighPrecisionAscendantTropicalLon,
  getIAU2000BNutation,
  getMoonApparentTropical,
  getPlanetApparentTropicalCoords,
  getRahuApparentTropicalLon,
  getSunApparentTropical,
  getTrueLahiriAyanamsa,
} from './highPrecisionEphemeris';
import {
  NAKSHATRA_NAMES_HI,
  NINE_GRAHAS,
  PLANET_NAMES_HI,
  PLANET_SYMBOLS,
  type PlanetKey,
  RASHI_NAMES_HI,
  jdToDate,
  mod360,
  signedAngleDiff,
  toJulianDayUTC,
} from './jyotishCore';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function sinD(d: number): number {
  return Math.sin(d * DEG2RAD);
}

function cosD(d: number): number {
  return Math.cos(d * DEG2RAD);
}

/**
 * Full ecliptic (lambda, beta) -> Equatorial (RA, Dec) -> Horizon (Alt, Az) with
 * Bennett atmospheric refraction via Astronomy.Horizon.
 */
function eclipticBetaToHorizontal(
  lambdaTropDeg: number,
  betaDeg: number,
  trueObliquityDeg: number,
  time: Astronomy.AstroTime,
  observer: Astronomy.Observer
): { altitudeDeg: number; azimuthDeg: number } {
  const sinLambda = sinD(lambdaTropDeg);
  const cosLambda = cosD(lambdaTropDeg);
  const sinBeta = sinD(betaDeg);
  const cosBeta = cosD(betaDeg);
  const sinEps = sinD(trueObliquityDeg);
  const cosEps = cosD(trueObliquityDeg);

  const sinDec = sinBeta * cosEps + cosBeta * sinEps * sinLambda;
  const decDeg = Math.asin(Math.max(-1, Math.min(1, sinDec))) * RAD2DEG;

  const yEq = sinLambda * cosEps - Math.tan(betaDeg * DEG2RAD) * sinEps;
  const raDeg = mod360(Math.atan2(yEq, cosLambda) * RAD2DEG);
  const raHours = raDeg / 15;

  const hor = Astronomy.Horizon(time, observer, raHours, decDeg, 'normal');
  return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}

export function getCompassDirectionLabel(
  azDeg: number,
  isEn: boolean
): string {
  const dirsHi = ['उ.', 'ई.', 'पू.', 'आ.', 'द.', 'नै.', 'प.', 'वा.'];
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(mod360(azDeg) / 45) % 8;
  return isEn ? dirsEn[idx] : dirsHi[idx];
}

export interface SkyDomeBody {
  key: PlanetKey;
  nameHi: string;
  symbol: string;
  rashiNameHi: string;
  nakshatraNameHi: string;
  siderealLon: number;
  altitudeDeg: number;
  azimuthDeg: number;
  isAboveHorizon: boolean;
  isRetrograde: boolean;
}

export interface SkyDomeNakshatraMarker {
  index: number;
  nameHi: string;
  altitudeDeg: number;
  azimuthDeg: number;
  isAboveHorizon: boolean;
}

export interface SkyDomeSnapshot {
  localSiderealTimeFormatted: string;
  risingLagnaRashiHi: string;
  risingNakshatraHi: string;
  culminatingNakshatraHi: string;
  bodies: SkyDomeBody[];
  nakshatras: SkyDomeNakshatraMarker[];
  eclipticAboveHorizonArc: { altitudeDeg: number; azimuthDeg: number }[];
  isDaylightSun: boolean;
}

export function calculateLocalSkyDome(
  date: Date,
  minuteOfDay: number,
  city: CityLocation
): SkyDomeSnapshot {
  const safeMin = Math.max(0, Math.min(1439, Math.round(minuteOfDay)));
  const hh = Math.floor(safeMin / 60);
  const mm = safeMin % 60;
  const utcHours =
    hh + mm / 60 - cityAtLocal(city, date.getFullYear(), date.getMonth() + 1, date.getDate(), safeMin).tzOffset;
  const jd = toJulianDayUTC(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    utcHours
  );

  const astroDate = jdToDate(jd);
  const astroTime = Astronomy.MakeTime(astroDate);
  const observer = new Astronomy.Observer(city.lat, city.lon, 0);

  const ayanamsa = getTrueLahiriAyanamsa(jd);
  const { trueObliquityDeg } = getIAU2000BNutation(jd);

  // Accurate Greenwich Apparent Sidereal Time -> Local Sidereal Time
  const gmstHours = Astronomy.SiderealTime(astroTime);
  const lstHoursTotal = ((gmstHours + city.lon / 15) % 24 + 24) % 24;
  const lstH = Math.floor(lstHoursTotal);
  const lstM = Math.floor((lstHoursTotal - lstH) * 60);
  const localSiderealTimeFormatted = `${String(lstH).padStart(2, '0')}h ${String(
    lstM
  ).padStart(2, '0')}m`;

  const ascTrop = getHighPrecisionAscendantTropicalLon(jd, city.lat, city.lon);
  const ascSid = mod360(ascTrop - ayanamsa);
  const lagnaRashiIdx = Math.floor(ascSid / 30) % 12;
  const lagnaNakIdx = Math.floor(ascSid / (360 / 27)) % 27;

  const dt = 0.05; // ~1.2 hour central finite difference for motion check
  const sunNow = getSunApparentTropical(jd);
  const moonNow = getMoonApparentTropical(jd);
  const rahuLonNow = getRahuApparentTropicalLon(jd);
  const ketuLonNow = mod360(rahuLonNow + 180);

  const bodies: SkyDomeBody[] = NINE_GRAHAS.map((key) => {
    let tropLon = 0;
    let betaDeg = 0;
    let isRetrograde = false;

    if (key === 'sun') {
      tropLon = sunNow.lon;
      betaDeg = sunNow.lat;
    } else if (key === 'moon') {
      tropLon = moonNow.lon;
      betaDeg = moonNow.lat;
    } else if (key === 'rahu') {
      tropLon = rahuLonNow;
      betaDeg = 0;
      const rPlus = getRahuApparentTropicalLon(jd + dt);
      const rMinus = getRahuApparentTropicalLon(jd - dt);
      isRetrograde = signedAngleDiff(rPlus, rMinus) < 0;
    } else if (key === 'ketu') {
      tropLon = ketuLonNow;
      betaDeg = 0;
      isRetrograde = true;
    } else {
      const pKey = key as OuterOrInnerPlanet;
      const coords = getPlanetApparentTropicalCoords(pKey, jd);
      tropLon = coords.lon;
      betaDeg = coords.lat;
      const lonNext = getPlanetApparentTropicalCoords(pKey, jd + dt).lon;
      const lonPrev = getPlanetApparentTropicalCoords(pKey, jd - dt).lon;
      let delta = lonNext - lonPrev;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      isRetrograde = delta < 0;
    }

    const siderealLon = mod360(tropLon - ayanamsa);
    const rashiIdx = Math.floor(siderealLon / 30) % 12;
    const nakIdx = Math.floor(siderealLon / (360 / 27)) % 27;
    const hz = eclipticBetaToHorizontal(tropLon, betaDeg, trueObliquityDeg, astroTime, observer);

    return {
      key,
      nameHi: PLANET_NAMES_HI[key],
      symbol: PLANET_SYMBOLS[key],
      rashiNameHi: RASHI_NAMES_HI[rashiIdx],
      nakshatraNameHi: NAKSHATRA_NAMES_HI[nakIdx],
      siderealLon,
      altitudeDeg: hz.altitudeDeg,
      azimuthDeg: hz.azimuthDeg,
      isAboveHorizon: hz.altitudeDeg >= 0,
      isRetrograde,
    };
  });

  const nakSpan = 360 / 27;
  const nakshatras: SkyDomeNakshatraMarker[] = NAKSHATRA_NAMES_HI.map((nameHi, i) => {
    const sidMid = (i + 0.5) * nakSpan;
    const tropMid = mod360(sidMid + ayanamsa);
    const hz = eclipticBetaToHorizontal(tropMid, 0, trueObliquityDeg, astroTime, observer);
    return {
      index: i,
      nameHi,
      altitudeDeg: hz.altitudeDeg,
      azimuthDeg: hz.azimuthDeg,
      isAboveHorizon: hz.altitudeDeg >= 0,
    };
  });

  const culminating = [...nakshatras].sort((a, b) => b.altitudeDeg - a.altitudeDeg)[0];

  const eclipticAboveHorizonArc: { altitudeDeg: number; azimuthDeg: number }[] = [];
  for (let lon = 0; lon < 360; lon += 5) {
    const hz = eclipticBetaToHorizontal(lon, 0, trueObliquityDeg, astroTime, observer);
    if (hz.altitudeDeg >= 0) {
      eclipticAboveHorizonArc.push(hz);
    }
  }

  const sunBody = bodies.find((b) => b.key === 'sun');

  return {
    localSiderealTimeFormatted,
    risingLagnaRashiHi: RASHI_NAMES_HI[lagnaRashiIdx] ?? 'मेष',
    risingNakshatraHi: NAKSHATRA_NAMES_HI[lagnaNakIdx] ?? 'अश्विनी',
    culminatingNakshatraHi: culminating?.nameHi ?? 'अश्विनी',
    bodies,
    nakshatras,
    eclipticAboveHorizonArc,
    isDaylightSun: Boolean(sunBody && sunBody.altitudeDeg > -1),
  };
}
