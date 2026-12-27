import { INDIAN_CITIES } from '../data/indianCities';
import { appInstant, appWall } from './cityTime';
import { attachIngressPlain, type PlainReading, withPlain } from './plainReading';
import {
  PLANET_VISUAL_META,
  RASHI_NAMES_EN,
  RASHI_SHORT_EN_SYMBOLS,
} from './planetVisuals';
import {
  DignityLevel,
  PlanetKey,
  RASHI_NAMES_HI,
  getPlanetDignityInRashi,
  getPlanetMetaSummary,
  getSinglePlanetSiderealLonAtTimestamp,
} from './vedicKundali';
import { idbReadRecord, idbWriteRecord } from './astropiIndexedDb';

export type TransitHorizonDays = 30 | 180 | 365 | 730;
export type TransitPlanetFilterGroup = 'all-major' | 'slow' | 'fast' | PlanetKey;

/** शहर न चुना हो (टेस्ट, सर्वर) तो भारत की घड़ी */
const INDIA_CLOCK = INDIAN_CITIES.find((c) => c.id === 'delhi')!;

export interface PlanetaryIngressEvent {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  planetKey: PlanetKey;
  planetNameHi: string;
  planetNameEn: string;
  shortHi: string;
  symbol: string;
  color: string;
  fromRashiIndex: number;
  toRashiIndex: number;
  fromRashiHi: string;
  fromRashiEn: string;
  fromSymbol: string;
  toRashiHi: string;
  toRashiEn: string;
  toSymbol: string;
  boundaryDeg: number; // 0, 30, 60, ..., 330
  ingressTimestampMs: number;
  ingressDate: Date;
  daysFromAnchor: number;
  isRetrograde: boolean;
  dignity: DignityLevel;
  dignityLabelHi: string;
  dignityLabelEn: string;
  speedCategory: 'slow' | 'medium' | 'fast';
  natalMoonHouse?: number;
  natalLagnaHouse?: number;
  summaryHi: string;
  summaryEn: string;
}

export interface PlanetTrajectorySample {
  daysFromAnchor: number;
  siderealLon: number;
  rashiIndex: number;
  isRetrograde: boolean;
}

export interface PlanetTransitTrack {
  planetKey: PlanetKey;
  planetNameHi: string;
  planetNameEn: string;
  symbol: string;
  color: string;
  orbitBand: number; // radial band on 3D timeline cylinder
  currentLon: number;
  currentRashiIndex: number;
  currentRashiHi: string;
  currentRashiEn: string;
  isCurrentlyRetrograde: boolean;
  samples: PlanetTrajectorySample[];
}

export interface PlanetaryIngressTimelineData {
  anchorDate: Date;
  horizonDays: TransitHorizonDays;
  ingresses: PlanetaryIngressEvent[];
  tracks: PlanetTransitTrack[];
  nextIngressByPlanet: Record<PlanetKey, PlanetaryIngressEvent | null>;
}

const ALL_PLANETS: PlanetKey[] = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
];

const SLOW_GIANTS: PlanetKey[] = ['jupiter', 'saturn', 'rahu', 'ketu'];
const FAST_MOVERS: PlanetKey[] = ['sun', 'moon', 'mars', 'mercury', 'venus'];

const DIGNITY_EN_LABELS: Record<DignityLevel, string> = {
  exalted: 'Exalted (Uccha)',
  own: 'Own Sign (Swarashi)',
  friend: 'Friendly Sign',
  neutral: 'Neutral Sign',
  enemy: 'Inimical Sign',
  debilitated: 'Debilitated (Neecha)',
};

const ORBIT_BAND_BY_PLANET: Record<PlanetKey, number> = {
  moon: 0.62,
  mercury: 0.72,
  venus: 0.82,
  sun: 0.92,
  mars: 1.03,
  jupiter: 1.15,
  saturn: 1.27,
  rahu: 1.38,
  ketu: 1.44,
};

const STEP_DAYS_BY_PLANET: Record<PlanetKey, number> = {
  moon: 0.25, // 6h (Moon moves ~3.3 deg/step)
  mercury: 0.75,
  venus: 1.0,
  sun: 1.0,
  mars: 1.25,
  jupiter: 3.0,
  saturn: 4.0,
  rahu: 4.0,
  ketu: 4.0,
};

const MS_PER_DAY = 86400000;

function getRashiFromLon(lon: number): number {
  const norm = ((lon % 360) + 360) % 360;
  return Math.floor(norm / 30) % 12;
}

function signedLonDiff(nextLon: number, prevLon: number): number {
  let d = nextLon - prevLon;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

function getBoundaryAngle(fromRashi: number, toRashi: number, isRetrograde: boolean): number {
  if (!isRetrograde) {
    return toRashi * 30;
  }
  return fromRashi * 30;
}

function getSpeedCategory(key: PlanetKey): 'slow' | 'medium' | 'fast' {
  if (SLOW_GIANTS.includes(key)) return 'slow';
  if (key === 'moon' || key === 'mercury' || key === 'venus') return 'fast';
  return 'medium';
}

function getHouseRelative(rashiIndex: number, referenceRashiIndex?: number): number | undefined {
  if (referenceRashiIndex === undefined) return undefined;
  return ((rashiIndex - referenceRashiIndex + 12) % 12) + 1;
}

function buildIngressSummary(params: {
  planetNameHi: string;
  planetNameEn: string;
  fromHi: string;
  toHi: string;
  fromEn: string;
  toEn: string;
  isRetrograde: boolean;
  dignity: DignityLevel;
  natalMoonHouse?: number;
}): { hi: string; en: string } {
  const {
    planetNameHi,
    planetNameEn,
    fromHi,
    toHi,
    fromEn,
    toEn,
    isRetrograde,
    dignity,
    natalMoonHouse,
  } = params;

  const motionHi = isRetrograde ? 'वक्री चाल से प्रवेश' : 'मार्गी प्रवेश';
  const motionEn = isRetrograde ? 'Retrograde ingress' : 'Direct ingress';

  const dignityHintHi =
    dignity === 'exalted'
      ? ' — अपनी उच्च राशि में विशेष शुभ बल'
      : dignity === 'own'
        ? ' — स्वराशि में स्थिर और प्रबल प्रभाव'
        : dignity === 'debilitated'
          ? ' — नीच राशि में संयम व धैर्य अपेक्षित'
          : '';

  const dignityHintEn =
    dignity === 'exalted'
      ? ' — enters Exaltation sign with heightened auspicious strength'
      : dignity === 'own'
        ? ' — enters Own Sign with grounded authority'
        : dignity === 'debilitated'
          ? ' — enters Debilitation sign favoring patience and reflection'
          : '';

  const houseHi =
    natalMoonHouse !== undefined
      ? ` (जन्म चन्द्र से ${natalMoonHouse}वें भाव में)`
      : '';
  const houseEn =
    natalMoonHouse !== undefined
      ? ` (House ${natalMoonHouse} from Natal Moon)`
      : '';

  return {
    hi: `${planetNameHi} ${fromHi} से ${toHi} राशि में ${motionHi}${houseHi}${dignityHintHi}।`,
    en: `${planetNameEn} shifts from ${fromEn} to ${toEn} (${motionEn})${houseEn}${dignityHintEn}.`,
  };
}

export function planetMatchesFilter(
  key: PlanetKey,
  filter: TransitPlanetFilterGroup
): boolean {
  if (filter === 'all-major') {
    // Exclude rapid 2.25-day Moon cycle from All Major multi-month clutter unless Horizon is 30d
    return key !== 'moon';
  }
  if (filter === 'slow') return SLOW_GIANTS.includes(key);
  if (filter === 'fast') return FAST_MOVERS.includes(key);
  return key === filter;
}

function computeUpcomingPlanetaryIngressesCore(options: {
  anchorDate: Date;
  horizonDays: TransitHorizonDays;
  natalMoonRashiIndex?: number;
  natalLagnaRashiIndex?: number;
}): PlanetaryIngressTimelineData {
  const { anchorDate, horizonDays, natalMoonRashiIndex, natalLagnaRashiIndex } = options;
  const anchorMs = appInstant(anchorDate, INDIA_CLOCK);
  const ingresses: PlanetaryIngressEvent[] = [];
  const tracks: PlanetTransitTrack[] = [];

  const nextIngressByPlanet: Record<PlanetKey, PlanetaryIngressEvent | null> = {
    sun: null,
    moon: null,
    mars: null,
    mercury: null,
    jupiter: null,
    venus: null,
    saturn: null,
    rahu: null,
    ketu: null,
  };

  for (const key of ALL_PLANETS) {
    const meta = getPlanetMetaSummary(key);
    const visual = PLANET_VISUAL_META[key];
    const stepDays = STEP_DAYS_BY_PLANET[key];

    // Always scan at least 730 days for Slow Giants when computing "Next Ingress per Planet"
    const nextScanDays = Math.max(horizonDays, SLOW_GIANTS.includes(key) ? 900 : 120);
    const trackSampleCount = horizonDays <= 30 ? 60 : horizonDays <= 180 ? 72 : 90;
    const trackStepDays = horizonDays / trackSampleCount;

    const currentLon = getSinglePlanetSiderealLonAtTimestamp(key, anchorMs);
    const currentRashiIndex = getRashiFromLon(currentLon);
    const lonPlus = getSinglePlanetSiderealLonAtTimestamp(key, anchorMs + 0.5 * MS_PER_DAY);
    const lonMinus = getSinglePlanetSiderealLonAtTimestamp(key, anchorMs - 0.5 * MS_PER_DAY);
    const isCurrentlyRetrograde = signedLonDiff(lonPlus, lonMinus) < 0;

    // Build smooth 3D trajectory track within active horizonDays
    const samples: PlanetTrajectorySample[] = [];
    for (let s = 0; s <= trackSampleCount; s++) {
      const d = s * trackStepDays;
      const tMs = anchorMs + d * MS_PER_DAY;
      const lon = getSinglePlanetSiderealLonAtTimestamp(key, tMs);
      const lonNext = getSinglePlanetSiderealLonAtTimestamp(key, tMs + 0.5 * MS_PER_DAY);
      const lonPrev = getSinglePlanetSiderealLonAtTimestamp(key, tMs - 0.5 * MS_PER_DAY);
      samples.push({
        daysFromAnchor: d,
        siderealLon: lon,
        rashiIndex: getRashiFromLon(lon),
        isRetrograde: signedLonDiff(lonNext, lonPrev) < 0,
      });
    }

    tracks.push({
      planetKey: key,
      planetNameHi: meta.nameHi,
      planetNameEn: visual.nameEn,
      symbol: meta.symbol,
      color: visual.color,
      orbitBand: ORBIT_BAND_BY_PLANET[key],
      currentLon,
      currentRashiIndex,
      currentRashiHi: RASHI_NAMES_HI[currentRashiIndex] ?? '',
      currentRashiEn: RASHI_NAMES_EN[currentRashiIndex] ?? '',
      isCurrentlyRetrograde,
      samples,
    });

    // Scan for Rashi crossings (up to nextScanDays so nextIngressByPlanet stays populated,
    // while only pushing events <= horizonDays into the active timeline list;
    // for Moon, limit to 45 days so we don't allocate hundreds of Moon ingresses)
    const maxScanDays = key === 'moon' ? Math.min(horizonDays, 45) : nextScanDays;
    let prevDay = 0;
    let prevRashi = currentRashiIndex;

    while (prevDay < maxScanDays) {
      const nextDay = Math.min(maxScanDays, prevDay + stepDays);
      const nextMs = anchorMs + nextDay * MS_PER_DAY;
      const nextLon = getSinglePlanetSiderealLonAtTimestamp(key, nextMs);
      const nextRashi = getRashiFromLon(nextLon);

      if (nextRashi !== prevRashi) {
        // Binary search to pin crossing down to ~minutes
        let lo = anchorMs + prevDay * MS_PER_DAY;
        let hi = nextMs;
        const loRashi = prevRashi;
        for (let iter = 0; iter < 11; iter++) {
          const mid = 0.5 * (lo + hi);
          const midRashi = getRashiFromLon(getSinglePlanetSiderealLonAtTimestamp(key, mid));
          if (midRashi === loRashi) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
        const exactMs = Math.round(hi);
        const daysFromAnchor = (exactMs - anchorMs) / MS_PER_DAY;
        const isRetrograde =
          key === 'rahu' ||
          key === 'ketu' ||
          (prevRashi + 11) % 12 === nextRashi;

        const { dignity, dignityLabelHi } = getPlanetDignityInRashi(key, nextRashi);
        const fromHi = RASHI_NAMES_HI[prevRashi] ?? '';
        const toHi = RASHI_NAMES_HI[nextRashi] ?? '';
        const fromEn = RASHI_NAMES_EN[prevRashi] ?? '';
        const toEn = RASHI_NAMES_EN[nextRashi] ?? '';
        const natalMoonHouse = getHouseRelative(nextRashi, natalMoonRashiIndex);
        const natalLagnaHouse = getHouseRelative(nextRashi, natalLagnaRashiIndex);
        const summary = buildIngressSummary({
          planetNameHi: meta.nameHi,
          planetNameEn: visual.nameEn,
          fromHi,
          toHi,
          fromEn,
          toEn,
          isRetrograde,
          dignity,
          natalMoonHouse,
        });

        const ev: PlanetaryIngressEvent = {
          id: `${key}-${prevRashi}-${nextRashi}-${Math.round(exactMs / 60000)}`,
          planetKey: key,
          planetNameHi: meta.nameHi,
          planetNameEn: visual.nameEn,
          shortHi: meta.shortHi,
          symbol: meta.symbol,
          color: visual.color,
          fromRashiIndex: prevRashi,
          toRashiIndex: nextRashi,
          fromRashiHi: fromHi,
          fromRashiEn: fromEn,
          fromSymbol: RASHI_SHORT_EN_SYMBOLS[prevRashi]?.sym ?? '',
          toRashiHi: toHi,
          toRashiEn: toEn,
          toSymbol: RASHI_SHORT_EN_SYMBOLS[nextRashi]?.sym ?? '',
          boundaryDeg: getBoundaryAngle(prevRashi, nextRashi, isRetrograde),
          ingressTimestampMs: exactMs,
          ingressDate: appWall(exactMs, INDIA_CLOCK),
          daysFromAnchor,
          isRetrograde,
          dignity,
          dignityLabelHi,
          dignityLabelEn: DIGNITY_EN_LABELS[dignity],
          speedCategory: getSpeedCategory(key),
          natalMoonHouse,
          natalLagnaHouse,
          summaryHi: summary.hi,
          summaryEn: summary.en,
        };

        if (!nextIngressByPlanet[key]) {
          nextIngressByPlanet[key] = ev;
        }
        if (daysFromAnchor <= horizonDays) {
          ingresses.push(ev);
        } else if (nextIngressByPlanet[key]) {
          // Already found the next upcoming ingress beyond horizonDays; can stop scanning
          break;
        }
      }

      prevDay = nextDay;
      prevRashi = nextRashi;
    }
  }

  ingresses.sort((a, b) => a.ingressTimestampMs - b.ingressTimestampMs);

  return {
    anchorDate,
    horizonDays,
    ingresses,
    tracks,
    nextIngressByPlanet,
  };
}

const INGRESS_CACHE_MAX = 16;
const INGRESS_SWEEP_CACHE = new Map<string, PlanetaryIngressTimelineData>();

export interface IngressSweepCacheOptions {
  anchorDate: Date;
  horizonDays: TransitHorizonDays;
  natalMoonRashiIndex?: number;
  natalLagnaRashiIndex?: number;
}

export function buildIngressCacheKey(options: IngressSweepCacheOptions): string {
  const d = options.anchorDate;
  const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}`;
  return `${dateKey}|h${options.horizonDays}|m${options.natalMoonRashiIndex ?? 'x'}|l${options.natalLagnaRashiIndex ?? 'x'}`;
}

function hydrateDatesOnSweep(raw: PlanetaryIngressTimelineData): PlanetaryIngressTimelineData {
  const anchorDate = raw.anchorDate instanceof Date ? raw.anchorDate : new Date(raw.anchorDate);
  const ingresses = raw.ingresses.map((ev) => ({
    ...ev,
    ingressDate: ev.ingressDate instanceof Date ? ev.ingressDate : appWall(ev.ingressTimestampMs, INDIA_CLOCK),
  }));
  const nextIngressByPlanet = { ...raw.nextIngressByPlanet };
  for (const k of ALL_PLANETS) {
    const ev = nextIngressByPlanet[k];
    if (ev) {
      nextIngressByPlanet[k] = {
        ...ev,
        ingressDate: ev.ingressDate instanceof Date ? ev.ingressDate : appWall(ev.ingressTimestampMs, INDIA_CLOCK),
      };
    }
  }
  return {
    ...raw,
    anchorDate,
    ingresses,
    nextIngressByPlanet,
  };
}

function putInMemoryIngressCache(key: string, data: PlanetaryIngressTimelineData): void {
  if (INGRESS_SWEEP_CACHE.has(key)) {
    INGRESS_SWEEP_CACHE.delete(key);
  }
  INGRESS_SWEEP_CACHE.set(key, data);
  while (INGRESS_SWEEP_CACHE.size > INGRESS_CACHE_MAX) {
    const oldest = INGRESS_SWEEP_CACHE.keys().next().value;
    if (!oldest) break;
    INGRESS_SWEEP_CACHE.delete(oldest);
  }
}

export async function hydrateIngressSweepFromIdb(
  options: IngressSweepCacheOptions
): Promise<PlanetaryIngressTimelineData | null> {
  const key = buildIngressCacheKey(options);
  const mem = INGRESS_SWEEP_CACHE.get(key);
  if (mem) return mem;
  const cached = await idbReadRecord<PlanetaryIngressTimelineData>('helix_sweeps', key);
  if (!cached || !Array.isArray(cached.tracks) || !Array.isArray(cached.ingresses)) {
    return null;
  }
  const hydrated = hydrateDatesOnSweep(cached);
  putInMemoryIngressCache(key, hydrated);
  return hydrated;
}

export function clearIngressSweepCache(): void {
  INGRESS_SWEEP_CACHE.clear();
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function computeUpcomingPlanetaryIngresses(
  ...args: Parameters<typeof computeUpcomingPlanetaryIngressesCore>
): ReturnType<typeof computeUpcomingPlanetaryIngressesCore> {
  const opts = args[0];
  const key = buildIngressCacheKey(opts);
  const cached = INGRESS_SWEEP_CACHE.get(key);
  if (cached) {
    // Refresh LRU order
    INGRESS_SWEEP_CACHE.delete(key);
    INGRESS_SWEEP_CACHE.set(key, cached);
    return cached;
  }
  const computed = withPlain(
    attachIngressPlain,
    computeUpcomingPlanetaryIngressesCore(...args)
  );
  putInMemoryIngressCache(key, computed);
  if (typeof indexedDB !== 'undefined') {
    void idbWriteRecord('helix_sweeps', key, computed).catch(() => {});
  }
  return computed;
}
