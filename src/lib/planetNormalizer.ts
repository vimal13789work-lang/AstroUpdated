/**
 * Shared Planetary Strength & House-Shift Normalizer + Time-Sensitivity Confidence Band
 *
 * Ensures Parashari Yogas, Remedies, Dasha×Gochar×Ashtakavarga, KP, and Shastra Hub
 * all consume the same normalized Chalit house occupancy, Shadbala threshold ratio,
 * combustion intensity, Graha Yuddha winner/loser, and Ashtakavarga Kaksha readiness.
 */

import {
  type AshtakavargaPlanetKey,
  type AshtakavargaReport,
  calculateAshtakavarga,
} from './ashtakavarga';
import {
  type ShadbalaReport,
  calculateFullShadbala,
} from './advancedParashariEngine';
import { getPlanetApparentTropicalCoords, type OuterOrInnerPlanet } from './highPrecisionEphemeris';
import {
  NINE_GRAHAS,
  type PlanetKey,
  type PlanetNormalizedContext,
  type TimeSensitivityBand,
  type TimeSensitivityBoundaryFlag,
  angularDistance,
  clampScore,
  mod360,
} from './jyotishCore';
import { computeSripatiBhavaCusps, getBhavaChalitHouse } from './vargaAndChalit';
import type { KundaliData } from './vedicKundali';

const TARA_GRAHAS: readonly OuterOrInnerPlanet[] = [
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
];

const COMBUST_ORB_DEG: Partial<Record<PlanetKey, { direct: number; retro: number }>> = {
  moon: { direct: 12, retro: 12 },
  mars: { direct: 17, retro: 17 },
  mercury: { direct: 14, retro: 12 },
  jupiter: { direct: 11, retro: 11 },
  venus: { direct: 10, retro: 8 },
  saturn: { direct: 15, retro: 15 },
};

const normalizedMapCache = new Map<string, Record<PlanetKey, PlanetNormalizedContext>>();
const timeBandCache = new Map<string, TimeSensitivityBand>();

function cacheKeyForKundali(kundali: KundaliData): string {
  return `${kundali.julianDayUTC ?? `${kundali.birthDateStr}T${kundali.birthTimeStr}`}_${kundali.lagnaLon.toFixed(4)}_${kundali.ayanamsa.toFixed(4)}`;
}

function setBoundedCache<T>(map: Map<string, T>, key: string, value: T): void {
  if (map.size >= 24) {
    const first = map.keys().next().value;
    if (first !== undefined) map.delete(first);
  }
  map.set(key, value);
}

/**
 * Compute consistent normalized astrological truth for all 9 planets.
 */
export function buildNormalizedPlanetMap(
  kundali: KundaliData,
  options?: {
    shadbala?: ShadbalaReport;
    ashtakavarga?: AshtakavargaReport;
  }
): Record<PlanetKey, PlanetNormalizedContext> {
  const key = cacheKeyForKundali(kundali);
  const cached = !options?.shadbala && !options?.ashtakavarga ? normalizedMapCache.get(key) : undefined;
  if (cached) return cached;

  const shadbala = options?.shadbala ?? calculateFullShadbala(kundali);
  const ashtakavarga = options?.ashtakavarga ?? calculateAshtakavarga(kundali);
  const sripatiCusps = computeSripatiBhavaCusps(kundali);

  const planetByKey = new Map(kundali.planets.map((p) => [p.key, p]));
  const sunLon = planetByKey.get('sun')?.siderealLon ?? 0;

  // Detect classical Graha Yuddha (Planetary War within 1.0 deg among Tara Grahas)
  const warWinnerMap = new Map<PlanetKey, { winner: boolean; opponent: PlanetKey }>();
  const coordCache = new Map<OuterOrInnerPlanet, { lon: number; lat: number }>();

  for (let i = 0; i < TARA_GRAHAS.length; i++) {
    for (let j = i + 1; j < TARA_GRAHAS.length; j++) {
      const pAKey = TARA_GRAHAS[i];
      const pBKey = TARA_GRAHAS[j];
      const pA = planetByKey.get(pAKey);
      const pB = planetByKey.get(pBKey);
      if (!pA || !pB) continue;

      const dist = angularDistance(pA.siderealLon, pB.siderealLon);
      if (dist <= 1.0) {
        let aWins = Boolean(pA.grahaYuddhaWinner);
        if (typeof kundali.julianDayUTC === 'number') {
          if (!coordCache.has(pAKey)) {
            coordCache.set(pAKey, getPlanetApparentTropicalCoords(pAKey, kundali.julianDayUTC));
          }
          if (!coordCache.has(pBKey)) {
            coordCache.set(pBKey, getPlanetApparentTropicalCoords(pBKey, kundali.julianDayUTC));
          }
          const latA = coordCache.get(pAKey)?.lat ?? 0;
          const latB = coordCache.get(pBKey)?.lat ?? 0;
          aWins = latA >= latB;
        }
        warWinnerMap.set(pAKey, { winner: aWins, opponent: pBKey });
        warWinnerMap.set(pBKey, { winner: !aWins, opponent: pAKey });
      }
    }
  }

  const out = {} as Record<PlanetKey, PlanetNormalizedContext>;

  for (const gKey of NINE_GRAHAS) {
    const p = planetByKey.get(gKey);
    if (!p) {
      out[gKey] = {
        key: gKey,
        d1House: 1,
        chalitHouse: 1,
        shiftedByChalit: false,
        effectiveHouse: 1,
        shadbalaRatio: 1,
        meetsShadbalaThreshold: true,
        isCombust: false,
        combustionPct: 0,
        inGrahaYuddha: false,
        grahaYuddhaWinner: false,
        grahaYuddhaOpponent: null,
        bavBindusInSign: null,
        savBindusInSign: 28,
        kakshaHasBindu: null,
        effectiveStrengthScore: 60,
      };
      continue;
    }

    const chalitHouse = getBhavaChalitHouse(p.siderealLon, kundali.lagnaLon, sripatiCusps);
    const shiftedByChalit = chalitHouse !== p.house;
    const effectiveHouse = chalitHouse;

    const isSeven = gKey !== 'rahu' && gKey !== 'ketu';
    const sbRow = isSeven ? shadbala.planets[gKey] : null;
    const shadbalaRatio = sbRow ? Number(sbRow.strengthRatio.toFixed(2)) : 1.0;
    const meetsShadbalaThreshold = sbRow ? sbRow.isShadbalaStrong : true;

    // Combustion intensity (0..100%)
    let combustionPct = 0;
    const orbRule = COMBUST_ORB_DEG[gKey];
    if (orbRule) {
      const sunGap = angularDistance(p.siderealLon, sunLon);
      const maxOrb = p.isRetrograde ? orbRule.retro : orbRule.direct;
      if (sunGap <= 0.25) {
        // Cazimi / Surya-samyoga core: solar boost offsets most combustion penalty
        combustionPct = 15;
      } else if (sunGap <= maxOrb) {
        combustionPct = clampScore(((maxOrb - sunGap) / maxOrb) * 100, 10, 100);
      }
    }
    const isCombust = Boolean(p.isCombust || combustionPct >= 30);

    const war = warWinnerMap.get(gKey);
    const inGrahaYuddha = Boolean(war || p.inGrahaYuddha);
    const grahaYuddhaWinner = war ? war.winner : Boolean(p.grahaYuddhaWinner);
    const grahaYuddhaOpponent = war ? war.opponent : null;

    // Ashtakavarga BAV, SAV & Kaksha Bindu in the planet's sign
    let bavBindusInSign: number | null = null;
    let kakshaHasBindu: boolean | null = null;
    if (isSeven) {
      const bavRow = ashtakavarga.planetRows.find(
        (r) => r.key === (gKey as AshtakavargaPlanetKey)
      );
      if (bavRow) {
        bavBindusInSign = bavRow.bindusByRashi[p.rashiIndex] ?? null;
        const kakshaIdx = Math.min(7, Math.max(0, Math.floor(p.degreeInRashi / 3.75)));
        kakshaHasBindu = bavRow.kakshaPrastarakaByRashi[p.rashiIndex]?.[kakshaIdx] ?? null;
      }
    }
    const houseSav =
      ashtakavarga.houses.find((h) => h.rashiIndex === p.rashiIndex)?.savBindus ?? 28;

    // Unified normalized strength score (0..100)
    let strength = 56;
    if (p.dignity === 'exalted') strength += 18;
    else if (p.dignity === 'own') strength += 13;
    else if (p.dignity === 'friend') strength += 6;
    else if (p.dignity === 'enemy') strength -= 9;
    else if (p.dignity === 'debilitated') strength -= p.hasNeechaBhanga ? 4 : 18;

    if (p.isVargottama) strength += 7;
    if (p.isPushkaraNavamsha) strength += 5;

    if (isSeven) {
      strength += Math.max(-14, Math.min(14, (shadbalaRatio - 1) * 32));
    }
    if (isCombust) {
      strength -= Math.round(combustionPct * 0.16);
    }
    if (inGrahaYuddha) {
      strength += grahaYuddhaWinner ? 6 : -10;
    }
    if (bavBindusInSign !== null) {
      strength += (bavBindusInSign - 4) * 3.5;
    }
    if (kakshaHasBindu === true) strength += 4;
    else if (kakshaHasBindu === false) strength -= 2;

    if ([1, 4, 5, 7, 9, 10].includes(effectiveHouse)) strength += 5;
    else if ([6, 8, 12].includes(effectiveHouse)) strength -= 6;

    out[gKey] = {
      key: gKey,
      d1House: p.house,
      chalitHouse,
      shiftedByChalit,
      effectiveHouse,
      shadbalaRatio,
      meetsShadbalaThreshold,
      isCombust,
      combustionPct,
      inGrahaYuddha,
      grahaYuddhaWinner,
      grahaYuddhaOpponent,
      bavBindusInSign,
      savBindusInSign: houseSav,
      kakshaHasBindu,
      effectiveStrengthScore: clampScore(strength, 15, 98),
    };
  }

  if (!options?.shadbala && !options?.ashtakavarga) {
    setBoundedCache(normalizedMapCache, key, out);
  }
  return out;
}

/**
 * Evaluate Birth-Time Sensitivity Band across D1 Lagna, D9 Navamsha, D10 Dashamsha,
 * and KP 1st/7th/10th Cusps. Warns when < 0.5 deg from a divisional or cusp edge.
 */
export function evaluateTimeSensitivityBand(
  kundali: KundaliData,
  kpCusps?: { houseNumber: number; cuspDegree: number }[]
): TimeSensitivityBand {
  const key = `${cacheKeyForKundali(kundali)}_kp${kpCusps?.length ?? 0}`;
  const cached = !kpCusps ? timeBandCache.get(key) : undefined;
  if (cached) return cached;

  const lagnaLon = mod360(kundali.lagnaLon);
  const flags: TimeSensitivityBoundaryFlag[] = [];

  // 1. D1 Rashi Lagna edge (< 0.5 deg)
  const degInSign = lagnaLon % 30;
  const d1Dist = Math.min(degInSign, 30 - degInSign);
  if (d1Dist < 0.5) {
    flags.push({
      id: 'd1-lagna',
      labelHi: `D1 लग्न संधि (${d1Dist.toFixed(2)}° दूरी)`,
      labelEn: `D1 Lagna Edge (${d1Dist.toFixed(2)}° margin)`,
      distanceDeg: Number(d1Dist.toFixed(2)),
      approxTimeWindowMin: Math.max(1, Math.round(d1Dist * 4)),
    });
  }

  // 2. D9 Navamsha Lagna edge (< 0.4 deg of 3°20' span)
  const navSpan = 30 / 9;
  const navOffset = lagnaLon % navSpan;
  const d9Dist = Math.min(navOffset, navSpan - navOffset);
  if (d9Dist < 0.4) {
    flags.push({
      id: 'd9-navamsha',
      labelHi: `D9 नवांश लग्न सीमा (${d9Dist.toFixed(2)}° दूरी)`,
      labelEn: `D9 Navamsha Edge (${d9Dist.toFixed(2)}° margin)`,
      distanceDeg: Number(d9Dist.toFixed(2)),
      approxTimeWindowMin: Math.max(1, Math.round(d9Dist * 4)),
    });
  }

  // 3. D10 Dashamsha Lagna edge (< 0.35 deg of 3°00' span)
  const d10Span = 3;
  const d10Offset = lagnaLon % d10Span;
  const d10Dist = Math.min(d10Offset, d10Span - d10Offset);
  if (d10Dist < 0.35) {
    flags.push({
      id: 'd10-dashamsha',
      labelHi: `D10 दशमांश लग्न सीमा (${d10Dist.toFixed(2)}° दूरी)`,
      labelEn: `D10 Dashamsha Edge (${d10Dist.toFixed(2)}° margin)`,
      distanceDeg: Number(d10Dist.toFixed(2)),
      approxTimeWindowMin: Math.max(1, Math.round(d10Dist * 4)),
    });
  }

  // 4. KP Cusps (1st, 7th, 10th) sign boundaries when provided (< 0.5 deg)
  if (kpCusps && kpCusps.length > 0) {
    for (const hNum of [1, 7, 10]) {
      const cusp = kpCusps.find((c) => c.houseNumber === hNum);
      if (!cusp) continue;
      const cDeg = mod360(cusp.cuspDegree) % 30;
      const cDist = Math.min(cDeg, 30 - cDeg);
      if (cDist < 0.5) {
        flags.push({
          id: `kp-cusp-${hNum}`,
          labelHi: `KP भाव-${hNum} कस्प संधि (${cDist.toFixed(2)}°)`,
          labelEn: `KP Cusp-${hNum} Edge (${cDist.toFixed(2)}°)`,
          distanceDeg: Number(cDist.toFixed(2)),
          approxTimeWindowMin: Math.max(1, Math.round(cDist * 4)),
        });
      }
    }
  }

  const penalty = flags.reduce((acc, f) => acc + (f.distanceDeg < 0.25 ? 24 : 15), 0);
  const confidenceScore = clampScore(96 - penalty, 42, 98);
  const confidenceLevel: TimeSensitivityBand['confidenceLevel'] =
    flags.length >= 2 || flags.some((f) => f.distanceDeg < 0.2)
      ? 'low'
      : flags.length === 1
        ? 'moderate'
        : 'high';
  const isSensitive = flags.length > 0;

  const minWindow = flags.length > 0 ? Math.min(...flags.map((f) => f.approxTimeWindowMin)) : 12;

  const summaryHi = isSensitive
    ? `जन्म-समय संवेदनशीलता चेतावनी: आपका लग्न/नवांश/दशमांश केवल ~${minWindow} मिनट (${flags[0].distanceDeg.toFixed(2)}°) के भीतर राशि बदलने की सीमा पर है। ३–५ मिनट का अंतर भी D9 विवाह व D10 करियर चक्र बदल सकता है — जन्म-समय शुद्धि (Rectification) से पुष्टि करें।`
    : 'जन्म-समय स्पष्टता उत्तम है: लग्न, D9 नवांश और D10 दशमांश किसी संवेदनशील संधि के निकट नहीं हैं।';

  const summaryEn = isSensitive
    ? `Birth-Time Sensitivity Notice: Key boundaries sit within ~${minWindow} min (${flags[0].distanceDeg.toFixed(2)}°). Even a 3–5 min birth-time error can flip D9 Navamsha, D10 Career, or KP Sub-Lords — verify with Birth Time Rectification.`
    : 'Birth-time margin is clear: Lagna, D9 Navamsha, and D10 Dashamsha lie well clear of sensitive sign boundaries.';

  const result: TimeSensitivityBand = {
    confidenceLevel,
    confidenceScore,
    isSensitive,
    flags,
    summaryHi,
    summaryEn,
  };

  if (!kpCusps) {
    setBoundedCache(timeBandCache, key, result);
  }
  return result;
}
