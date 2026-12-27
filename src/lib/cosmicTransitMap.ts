import { cityAtLocal, appNow } from './cityTime';
import { attachTransitMapPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import {
  AshtakavargaPlanetKey,
  AshtakavargaReport,
  HouseStrengthTier,
  calculateAshtakavarga,
} from './ashtakavarga';
import {
  DignityLevel,
  KundaliData,
  PlanetKey,
  RASHI_NAMES_HI,
  getPlanetDignityInRashi,
  getPlanetMetaSummary,
  getPlanetSiderealLongitudesAtTimestamp,
} from './vedicKundali';
import { HOUSE_THEMES } from './vedicDashaPsychology';
import { HINDI_MONTHS_GREGORIAN } from './vedicPanchang';

export type TransitHouseAnchor = 'lagna' | 'moon';
export type TransitWindowMode = 'forward30' | 'centered30';

export interface CosmicTransitDaySnapshot {
  dayIndex: number; // 0..29
  date: Date;
  dateKey: string;
  shortLabelEn: string;
  shortLabelHi: string;
  isToday: boolean;
  isSelectedDate: boolean;
}

export interface NatalTriggerMatch {
  type: 'yuti' | 'lagna-drishti' | 'moon-drishti';
  targetPlanetKey?: PlanetKey;
  targetNameHi: string;
  targetNameEn: string;
  orbDeg?: number;
}

export interface PlanetTransitPoint {
  dayIndex: number;
  planetKey: PlanetKey;
  siderealLon: number; // 0..360
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  rashiNameEn: string;
  rashiShortEn: string;
  degreeInRashi: number; // 0..30
  degreeFormatted: string;
  house: number; // 1..12
  houseProgress: number; // continuous 1.0 .. 12.9999
  isRetrograde: boolean;
  dignity: DignityLevel;
  dignityLabelHi: string;
  isIngress: boolean;
  prevHouse: number | null;
  savBindus: number;
  savTier: HouseStrengthTier;
  bavBindus: number | null; // 0..8 for 7 physical planets
  natalTriggers: NatalTriggerMatch[];
}

export interface HouseIngressEvent {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  planetKey: PlanetKey;
  planetNameHi: string;
  planetNameEn: string;
  symbol: string;
  color: string;
  dayIndex: number;
  date: Date;
  shortLabelEn: string;
  shortLabelHi: string;
  fromHouse: number;
  toHouse: number;
  /** जन्म चन्द्र से; गोचर का फल इसी से */
  moonHouse: number;
  rashiNameHi: string;
  rashiNameEn: string;
  savBindus: number;
  savTier: HouseStrengthTier;
}

export interface NatalTriggerEvent {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  planetKey: PlanetKey;
  planetNameHi: string;
  planetNameEn: string;
  symbol: string;
  color: string;
  dayIndex: number;
  shortLabelEn: string;
  shortLabelHi: string;
  house: number;
  targetPlanetKey: PlanetKey;
  targetNameHi: string;
  targetNameEn: string;
  orbDeg: number;
}

export interface PlanetOrbitTrack {
  planetKey: PlanetKey;
  nameHi: string;
  nameEn: string;
  shortHi: string;
  symbol: string;
  color: string;
  speedTier: 'fast' | 'inner' | 'outer';
  orbitalOrder: number;
  natalHouse: number;
  points: PlanetTransitPoint[];
  startHouse: number;
  endHouse: number;
  angularTravelDeg: number;
  housesVisited: number[];
  ingressCount: number;
}

export interface HouseLaneMeta {
  houseNumber: number; // 1..12
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  rashiNameEn: string;
  rashiShortEn: string;
  themeTitleHi: string;
  themeTitleEn: string;
  domainHi: string;
  domainEn: string;
  savBindus: number;
  savTier: HouseStrengthTier;
}

export interface CosmicTransitMapData {
  anchorMode: TransitHouseAnchor;
  anchorRashiIndex: number;
  anchorLabelHi: string;
  anchorLabelEn: string;
  windowMode: TransitWindowMode;
  startDate: Date;
  endDate: Date;
  rangeLabelHi: string;
  rangeLabelEn: string;
  days: CosmicTransitDaySnapshot[];
  houses: HouseLaneMeta[];
  tracks: PlanetOrbitTrack[];
  ingresses: HouseIngressEvent[];
  natalTriggers: NatalTriggerEvent[];
  selectedDayIndex: number;
}

export const PLANET_ORDER: PlanetKey[] = [
  'moon',
  'mercury',
  'venus',
  'sun',
  'mars',
  'jupiter',
  'saturn',
  'rahu',
  'ketu',
];

const PLANET_DISPLAY_SPEC: Record<
  PlanetKey,
  {
    nameEn: string;
    color: string;
    speedTier: 'fast' | 'inner' | 'outer';
    orbitalOrder: number;
  }
> = {
  moon: {
    nameEn: 'Moon',
    color: '#0284c7',
    speedTier: 'fast',
    orbitalOrder: 0,
  },
  mercury: {
    nameEn: 'Mercury',
    color: '#059669',
    speedTier: 'inner',
    orbitalOrder: 1,
  },
  venus: {
    nameEn: 'Venus',
    color: '#db2777',
    speedTier: 'inner',
    orbitalOrder: 2,
  },
  sun: {
    nameEn: 'Sun',
    color: '#d97706',
    speedTier: 'inner',
    orbitalOrder: 3,
  },
  mars: {
    nameEn: 'Mars',
    color: '#dc2626',
    speedTier: 'inner',
    orbitalOrder: 4,
  },
  jupiter: {
    nameEn: 'Jupiter',
    color: '#ca8a04',
    speedTier: 'outer',
    orbitalOrder: 5,
  },
  saturn: {
    nameEn: 'Saturn',
    color: '#4f46e5',
    speedTier: 'outer',
    orbitalOrder: 6,
  },
  rahu: {
    nameEn: 'Rahu',
    color: '#7c3aed',
    speedTier: 'outer',
    orbitalOrder: 7,
  },
  ketu: {
    nameEn: 'Ketu',
    color: '#64748b',
    speedTier: 'outer',
    orbitalOrder: 8,
  },
};

const PARASHARI_ASPECT_HOUSES: Record<PlanetKey, number[]> = {
  sun: [7],
  moon: [7],
  mercury: [7],
  venus: [7],
  mars: [4, 7, 8],
  jupiter: [5, 7, 9],
  saturn: [3, 7, 10],
  rahu: [5, 7, 9],
  ketu: [5, 7, 9],
};

const ASHTAKAVARGA_KEY_SET = new Set<string>([
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
]);

const RASHI_NAMES_EN = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

const RASHI_SHORT_EN = [
  'Ari',
  'Tau',
  'Gem',
  'Can',
  'Leo',
  'Vir',
  'Lib',
  'Sco',
  'Sag',
  'Cap',
  'Aqu',
  'Pis',
];

const MONTHS_SHORT_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function normalizeSignedDelta(deg: number): number {
  let d = ((deg % 360) + 360) % 360;
  if (d >= 180) d -= 360;
  return d;
}

function formatDegMin(deg: number): string {
  const whole = Math.floor(deg);
  const mins = Math.floor((deg - whole) * 60);
  return `${whole}°${String(mins).padStart(2, '0')}'`;
}

function getLocalNoonUtcMs(date: Date, tzOffsetHours: number): number {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  return Date.UTC(y, m, d, 12, 0, 0, 0) - tzOffsetHours * 3600000;
}

function buildCosmicTransitMapDataCore(params: {
  selectedDate: Date;
  kundali: KundaliData;
  city: CityLocation;
  anchorMode: TransitHouseAnchor;
  windowMode?: TransitWindowMode;
  dayCount?: number;
  ashtakavargaReport?: AshtakavargaReport;
}): CosmicTransitMapData {
  const {
    selectedDate,
    kundali,
    city,
    anchorMode,
    windowMode = 'forward30',
    dayCount = 30,
  } = params;

  const avReport = params.ashtakavargaReport ?? calculateAshtakavarga(kundali);
  const savByRashi = new Map<number, (typeof avReport.houses)[number]>();
  for (const h of avReport.houses) {
    savByRashi.set(h.rashiIndex, h);
  }

  const natalMoon = kundali.planets.find((p) => p.key === 'moon');
  const natalMoonRashiIdx = natalMoon?.rashiIndex ?? 0;
  const anchorRashiIndex =
    anchorMode === 'moon' && natalMoon
      ? natalMoon.rashiIndex
      : kundali.lagnaRashiIndex;

  const anchorRashiHi = RASHI_NAMES_HI[anchorRashiIndex] ?? '';
  const anchorRashiEn = RASHI_NAMES_EN[anchorRashiIndex] ?? '';

  const anchorLabelHi =
    anchorMode === 'moon'
      ? `चन्द्र लग्न (${anchorRashiHi})`
      : `जन्म लग्न (${anchorRashiHi})`;
  const anchorLabelEn =
    anchorMode === 'moon'
      ? `Moon Lagna (${anchorRashiEn})`
      : `Birth Lagna (${anchorRashiEn})`;

  const todayKey = toDateKey(appNow());
  const selectedKey = toDateKey(selectedDate);
  const startOffset = windowMode === 'centered30' ? -Math.floor(dayCount / 2) : 0;

  const days: CosmicTransitDaySnapshot[] = [];
  const rawLonsPerDay: Record<PlanetKey, number>[] = [];
  const prevLonsPerDay: Record<PlanetKey, number>[] = [];

  for (let i = 0; i < dayCount; i++) {
    const d = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate() + startOffset + i,
      12,
      0,
      0,
      0
    );
    const utcMs = getLocalNoonUtcMs(d, cityAtLocal(city, d.getFullYear(), d.getMonth() + 1, d.getDate()).tzOffset);
    const dk = toDateKey(d);
    const m0 = d.getMonth();
    const dom = d.getDate();

    days.push({
      dayIndex: i,
      date: d,
      dateKey: dk,
      shortLabelEn: `${dom} ${MONTHS_SHORT_EN[m0]}`,
      shortLabelHi: `${dom} ${HINDI_MONTHS_GREGORIAN[m0].slice(0, 3)}`,
      isToday: dk === todayKey,
      isSelectedDate: dk === selectedKey,
    });

    rawLonsPerDay.push(getPlanetSiderealLongitudesAtTimestamp(utcMs));
    prevLonsPerDay.push(getPlanetSiderealLongitudesAtTimestamp(utcMs - 86400000));
  }

  const houses: HouseLaneMeta[] = [];
  for (let h = 1; h <= 12; h++) {
    const rIdx = (anchorRashiIndex + h - 1) % 12;
    const theme = HOUSE_THEMES[h];
    const sav = savByRashi.get(rIdx);
    houses.push({
      houseNumber: h,
      rashiIndex: rIdx,
      rashiNameHi: RASHI_NAMES_HI[rIdx],
      rashiNameEn: RASHI_NAMES_EN[rIdx],
      rashiShortEn: RASHI_SHORT_EN[rIdx],
      themeTitleHi: theme?.nameHi ?? `भाव ${h}`,
      themeTitleEn: theme?.nameEn ?? `House ${h}`,
      domainHi: theme?.domainHi ?? '',
      domainEn: theme?.domainEn ?? '',
      savBindus: sav?.savBindus ?? 28,
      savTier: sav?.tier ?? 'balanced',
    });
  }

  const tracks: PlanetOrbitTrack[] = [];
  const ingresses: HouseIngressEvent[] = [];
  const natalTriggers: NatalTriggerEvent[] = [];

  for (const key of PLANET_ORDER) {
    const meta = getPlanetMetaSummary(key);
    const spec = PLANET_DISPLAY_SPEC[key];
    const natalPlanet = kundali.planets.find((p) => p.key === key);
    const natalHouse = natalPlanet
      ? ((natalPlanet.rashiIndex - anchorRashiIndex + 12) % 12) + 1
      : 1;

    const points: PlanetTransitPoint[] = [];
    const visitedSet = new Set<number>();
    let angularTravelDeg = 0;
    let ingressCount = 0;

    for (let i = 0; i < dayCount; i++) {
      const lon = rawLonsPerDay[i][key];
      const prev24hLon = prevLonsPerDay[i][key];
      const dailyDelta = normalizeSignedDelta(lon - prev24hLon);
      const isRetrograde = key === 'rahu' || key === 'ketu' ? true : dailyDelta < -0.002;

      if (i > 0) {
        const stepDelta = normalizeSignedDelta(lon - rawLonsPerDay[i - 1][key]);
        angularTravelDeg += stepDelta;
      }

      const rashiIndex = Math.floor(lon / 30) % 12;
      const degreeInRashi = lon - Math.floor(lon / 30) * 30;
      const house = ((rashiIndex - anchorRashiIndex + 12) % 12) + 1;
      const houseProgress = house + degreeInRashi / 30;
      const { dignity, dignityLabelHi } = getPlanetDignityInRashi(key, rashiIndex);

      const savHouse = savByRashi.get(rashiIndex);
      const savBindus = savHouse?.savBindus ?? 28;
      const savTier: HouseStrengthTier = savHouse?.tier ?? 'balanced';
      const bavBindus = ASHTAKAVARGA_KEY_SET.has(key)
        ? (savHouse?.planetScores.find(
            (ps) => ps.key === (key as AshtakavargaPlanetKey)
          )?.bindus ?? null)
        : null;

      // Evaluate Natal Conjunctions (<= 3.5 deg) & Parashari Drishti onto Natal Lagna / Moon
      const triggersHere: NatalTriggerMatch[] = [];
      for (const np of kundali.planets) {
        const orb = Math.abs(normalizeSignedDelta(lon - np.siderealLon));
        if (orb <= 3.5) {
          const tSpec = PLANET_DISPLAY_SPEC[np.key];
          triggersHere.push({
            type: 'yuti',
            targetPlanetKey: np.key,
            targetNameHi: np.nameHi,
            targetNameEn: tSpec.nameEn,
            orbDeg: Number(orb.toFixed(1)),
          });

          // Record closest approach day or daily trigger
          natalTriggers.push({
            id: `yuti-${key}-${np.key}-${days[i].dateKey}`,
            planetKey: key,
            planetNameHi: meta.nameHi,
            planetNameEn: spec.nameEn,
            symbol: meta.symbol,
            color: spec.color,
            dayIndex: i,
            shortLabelEn: days[i].shortLabelEn,
            shortLabelHi: days[i].shortLabelHi,
            house,
            targetPlanetKey: np.key,
            targetNameHi: np.nameHi,
            targetNameEn: tSpec.nameEn,
            orbDeg: Number(orb.toFixed(1)),
          });
        }
      }

      const aspects = PARASHARI_ASPECT_HOUSES[key] ?? [7];
      for (const aspHouse of aspects) {
        const aspectedRashi = (rashiIndex + aspHouse - 1) % 12;
        if (aspectedRashi === kundali.lagnaRashiIndex) {
          triggersHere.push({
            type: 'lagna-drishti',
            targetNameHi: 'जन्म लग्न दृष्टि',
            targetNameEn: `${aspHouse}th Drishti on Lagna`,
          });
        }
        if (aspectedRashi === natalMoonRashiIdx) {
          triggersHere.push({
            type: 'moon-drishti',
            targetNameHi: 'जन्म चन्द्र दृष्टि',
            targetNameEn: `${aspHouse}th Drishti on Natal Moon`,
          });
        }
      }

      const prevHouse = i > 0 ? points[i - 1].house : null;
      const isIngress = prevHouse !== null && prevHouse !== house;

      visitedSet.add(house);

      if (isIngress && prevHouse !== null) {
        ingressCount++;
        ingresses.push({
          id: `${key}-${days[i].dateKey}-${house}`,
          planetKey: key,
          planetNameHi: meta.nameHi,
          planetNameEn: spec.nameEn,
          symbol: meta.symbol,
          color: spec.color,
          dayIndex: i,
          date: days[i].date,
          shortLabelEn: days[i].shortLabelEn,
          shortLabelHi: days[i].shortLabelHi,
          fromHouse: prevHouse,
          toHouse: house,
          moonHouse: ((rashiIndex - natalMoonRashiIdx + 12) % 12) + 1,
          rashiNameHi: RASHI_NAMES_HI[rashiIndex],
          rashiNameEn: RASHI_NAMES_EN[rashiIndex],
          savBindus,
          savTier,
        });
      }

      points.push({
        dayIndex: i,
        planetKey: key,
        siderealLon: lon,
        rashiIndex,
        rashiNameHi: RASHI_NAMES_HI[rashiIndex],
        rashiNameEn: RASHI_NAMES_EN[rashiIndex],
        rashiShortEn: RASHI_SHORT_EN[rashiIndex],
        degreeInRashi,
        degreeFormatted: formatDegMin(degreeInRashi),
        house,
        houseProgress,
        isRetrograde,
        dignity,
        dignityLabelHi,
        isIngress,
        prevHouse,
        savBindus,
        savTier,
        bavBindus,
        natalTriggers: triggersHere,
      });
    }

    tracks.push({
      planetKey: key,
      nameHi: meta.nameHi,
      nameEn: spec.nameEn,
      shortHi: meta.shortHi,
      symbol: meta.symbol,
      color: spec.color,
      speedTier: spec.speedTier,
      orbitalOrder: spec.orbitalOrder,
      natalHouse,
      points,
      startHouse: points[0]?.house ?? 1,
      endHouse: points[points.length - 1]?.house ?? 1,
      angularTravelDeg: Number(angularTravelDeg.toFixed(1)),
      housesVisited: Array.from(visitedSet),
      ingressCount,
    });
  }

  ingresses.sort((a, b) => a.dayIndex - b.dayIndex);

  // Deduplicate slow-moving planetary conjunction triggers by picking the tightest orb day per (transit, natal) pair
  const bestTriggerByPair = new Map<string, NatalTriggerEvent>();
  for (const ev of natalTriggers) {
    const pairKey = `${ev.planetKey}-${ev.targetPlanetKey}`;
    const existing = bestTriggerByPair.get(pairKey);
    if (!existing || ev.orbDeg < existing.orbDeg) {
      bestTriggerByPair.set(pairKey, ev);
    }
  }
  const dedupedTriggers = Array.from(bestTriggerByPair.values()).sort(
    (a, b) => a.dayIndex - b.dayIndex
  );

  const selectedDayIndex = Math.max(
    0,
    days.findIndex((d) => d.isSelectedDate)
  );

  const startDay = days[0];
  const endDay = days[days.length - 1];

  return {
    anchorMode,
    anchorRashiIndex,
    anchorLabelHi,
    anchorLabelEn,
    windowMode,
    startDate: startDay.date,
    endDate: endDay.date,
    rangeLabelHi: `${startDay.shortLabelHi} – ${endDay.shortLabelHi}`,
    rangeLabelEn: `${startDay.shortLabelEn} – ${endDay.shortLabelEn}`,
    days,
    houses,
    tracks,
    ingresses,
    natalTriggers: dedupedTriggers,
    selectedDayIndex,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildCosmicTransitMapData(
  ...args: Parameters<typeof buildCosmicTransitMapDataCore>
): ReturnType<typeof buildCosmicTransitMapDataCore> {
  return withPlain(attachTransitMapPlain, buildCosmicTransitMapDataCore(...args));
}
