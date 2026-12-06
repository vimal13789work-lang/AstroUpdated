import { CityLocation } from '../data/indianCities';
import {
  NAKSHATRA_NAMES_HI,
  PlanetKey,
  RASHI_NAMES_HI,
  calculateVedicKundali,
} from './vedicKundali';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function mod360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

function sinD(d: number): number {
  return Math.sin(d * DEG2RAD);
}

function cosD(d: number): number {
  return Math.cos(d * DEG2RAD);
}

function toJulianDayUTC(
  year: number,
  month: number,
  day: number,
  utcHours: number
): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    utcHours / 24 +
    B -
    1524.5
  );
}

function eclipticToHorizontal(
  lambdaTropDeg: number,
  obliquityDeg: number,
  lstDeg: number,
  latDeg: number
): { altitudeDeg: number; azimuthDeg: number } {
  const sinDec = sinD(obliquityDeg) * sinD(lambdaTropDeg);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const yEq = cosD(obliquityDeg) * sinD(lambdaTropDeg);
  const xEq = cosD(lambdaTropDeg);
  const raDeg = mod360(Math.atan2(yEq, xEq) * RAD2DEG);

  const haDeg = lstDeg - raDeg;
  const sinAlt =
    sinD(latDeg) * Math.sin(decRad) +
    cosD(latDeg) * Math.cos(decRad) * cosD(haDeg);
  const altitudeDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD2DEG;

  const yAz = -sinD(haDeg) * Math.cos(decRad);
  const xAz =
    cosD(latDeg) * Math.sin(decRad) -
    sinD(latDeg) * Math.cos(decRad) * cosD(haDeg);
  const azimuthDeg = mod360(Math.atan2(yAz, xAz) * RAD2DEG);

  return { altitudeDeg, azimuthDeg };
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
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(date.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  const instantKundali = calculateVedicKundali({
    name: 'Sky',
    birthDateStr: dateStr,
    birthTimeStr: timeStr,
    city,
    referenceDate: date,
  });

  const utcHours = hh + mm / 60 - city.tzOffset;
  const jd = toJulianDayUTC(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
    utcHours
  );
  const T = (jd - 2451545.0) / 36525.0;
  const obliquity = 23.439291 - 0.0130042 * T;
  const gmst = mod360(
    280.46061837 +
      360.98564736629 * (jd - 2451545.0) +
      0.000387933 * T * T -
      (T * T * T) / 38710000
  );
  const lstDeg = mod360(gmst + city.lon);

  const lstHoursTotal = (lstDeg / 15 + 24) % 24;
  const lstH = Math.floor(lstHoursTotal);
  const lstM = Math.floor((lstHoursTotal - lstH) * 60);
  const localSiderealTimeFormatted = `${String(lstH).padStart(2, '0')}h ${String(
    lstM
  ).padStart(2, '0')}m`;

  const ayanamsa = instantKundali.ayanamsa;

  const bodies: SkyDomeBody[] = instantKundali.planets.map((p) => {
    const trop = mod360(p.siderealLon + ayanamsa);
    const hz = eclipticToHorizontal(trop, obliquity, lstDeg, city.lat);
    return {
      key: p.key,
      nameHi: p.nameHi,
      symbol: p.symbol,
      rashiNameHi: p.rashiNameHi,
      nakshatraNameHi: p.nakshatraNameHi,
      siderealLon: p.siderealLon,
      altitudeDeg: hz.altitudeDeg,
      azimuthDeg: hz.azimuthDeg,
      isAboveHorizon: hz.altitudeDeg >= 0,
      isRetrograde: p.isRetrograde,
    };
  });

  const nakSpan = 360 / 27;
  const nakshatras: SkyDomeNakshatraMarker[] = NAKSHATRA_NAMES_HI.map((nameHi, i) => {
    const sidMid = (i + 0.5) * nakSpan;
    const tropMid = mod360(sidMid + ayanamsa);
    const hz = eclipticToHorizontal(tropMid, obliquity, lstDeg, city.lat);
    return {
      index: i,
      nameHi,
      altitudeDeg: hz.altitudeDeg,
      azimuthDeg: hz.azimuthDeg,
      isAboveHorizon: hz.altitudeDeg >= 0,
    };
  });

  const culminating = [...nakshatras].sort(
    (a, b) => b.altitudeDeg - a.altitudeDeg
  )[0];

  const eclipticAboveHorizonArc: { altitudeDeg: number; azimuthDeg: number }[] = [];
  for (let lon = 0; lon < 360; lon += 5) {
    const hz = eclipticToHorizontal(lon, obliquity, lstDeg, city.lat);
    if (hz.altitudeDeg >= 0) {
      eclipticAboveHorizonArc.push(hz);
    }
  }

  const sunBody = bodies.find((b) => b.key === 'sun');

  return {
    localSiderealTimeFormatted,
    risingLagnaRashiHi:
      RASHI_NAMES_HI[instantKundali.lagnaRashiIndex] ?? instantKundali.lagnaRashiNameHi,
    risingNakshatraHi: instantKundali.lagnaNakshatraHi,
    culminatingNakshatraHi: culminating?.nameHi ?? 'अश्विनी',
    bodies,
    nakshatras,
    eclipticAboveHorizonArc,
    isDaylightSun: Boolean(sunBody && sunBody.altitudeDeg > -1),
  };
}
