import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';

import { INDIAN_CITIES } from '../src/data/indianCities';
import {
  getTrueLahiriAyanamsa,
  getMoonApparentTropical,
  getRahuApparentTropicalLon,
  getSunApparentTropical,
  calculatePlacidusSiderealCusps,
} from '../src/lib/highPrecisionEphemeris';
import {
  calculateFastPlanetPositions,
  calculateVedicKundali,
  calculateKundaliDoshas,
  evaluateManglikExceptions,
  evaluateManglikFromPlanets,
} from '../src/lib/vedicKundali';
import { toJulianDayUTC, angularDistance, computeUnifiedShastraConsensus } from '../src/lib/jyotishCore';
import { calculateJaiminiProfile } from '../src/lib/jaiminiSutramEngine';
import { calculateKPAstrology } from '../src/lib/kpAstrologyEngine';
import { calculateFullShadbala } from '../src/lib/advancedParashariEngine';
import { calculateAshtakavarga, getKakshaTransitStatus } from '../src/lib/ashtakavarga';
import { calculateVarshaphal } from '../src/lib/varshaphalAndPrashna';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateAyurJyotish } from '../src/lib/ayurJyotishEngine';
import { calculateLocalSkyDome } from '../src/lib/skyDomeAstronomy';
import { computeChouganDestinyCross } from '../src/lib/bhavishyaDeepEngines';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { generateOfflineAcharyaQa } from '../src/lib/offlineClientEngine';
import {
  VARGA_CHART_LIST,
  computeSripatiBhavaCusps,
  computeVargaChart,
} from '../src/lib/vargaAndChalit';
import { generateLifeEventsPrediction } from '../src/lib/lifeEventsPrediction';
import { calculateAshtakootaMilan } from '../src/lib/ashtakootaMilan';
import { buildPanchapakshiSchedule } from '../src/lib/panchapakshi';
import {
  applyGrayWorldWhiteBalance,
  buildPalmRidgeFieldFromRgba,
  calibrateSkinChromaModel,
  computeThumbPixelMetricsFromRgba,
  isAdaptiveSkinPixel,
  tracePalmarCreasePath,
} from '../src/lib/cvCalibration';
import { buildMultiPageA4Pdf } from '../src/lib/kundaliReportExporter';
import { refineTimelineWithAudioBuffer } from '../src/lib/bhaktiAudioEngine';
import { evaluateAllShastrasForTimeSpan } from '../src/lib/allShastraTimeSpanEngine';
import {
  getPlanetPlainGuide,
  getAshtakavargaHouseGuide,
  getDashaDailyAdvice,
  getYogaOrDoshaDailyNote,
  getGunaMilanDailyGuide,
} from '../src/lib/plainLanguageGuidance';
import { createApiApp } from '../server/app';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const LONDON = {
  id: 'london',
  nameHi: 'लंदन',
  nameEn: 'London',
  stateHi: 'UK',
  lat: 51.5074,
  lon: -0.1278,
  tzOffset: 0,
};

test('1. High-precision ephemeris: historical/future range, Ayanamsa systems, True vs Mean node, and latitude-aware Placidus cusps', () => {
  const jdJ2000 = 2451545.0; // 2000-01-01 12:00 TT
  const sunJ2000 = getSunApparentTropical(jdJ2000);
  // J2000 Sun tropical longitude is ~280.46 deg (Capricorn ~10.46 deg)
  assert.ok(sunJ2000.lon > 279 && sunJ2000.lon < 282, `Unexpected J2000 sun lon: ${sunJ2000.lon}`);

  const moonJ2000 = getMoonApparentTropical(jdJ2000);
  assert.ok(Number.isFinite(moonJ2000.lon) && moonJ2000.lon >= 0 && moonJ2000.lon < 360);

  // Historical year 1875 & future year 2150 should compute distinct valid charts (no clamping to 1900..2100)
  const k1875 = calculateVedicKundali({
    name: 'Historical',
    birthDateStr: '1875-06-15',
    birthTimeStr: '08:15:30',
    city: DELHI,
  });
  const k2150 = calculateVedicKundali({
    name: 'Future',
    birthDateStr: '2150-06-15',
    birthTimeStr: '08:15:30',
    city: DELHI,
  });
  assert.ok(Math.abs(k2150.ayanamsa - k1875.ayanamsa) > 3.5, 'Precession delta expected > 3.5 deg over 275 years');

  // True node vs Mean node should diverge cleanly and track nutation/perturbation
  const rahuMean = getRahuApparentTropicalLon(jdJ2000, 'mean');
  const rahuTrue = getRahuApparentTropicalLon(jdJ2000, 'true');
  assert.ok(Number.isFinite(rahuMean) && Number.isFinite(rahuTrue));
  assert.ok(angularDistance(rahuMean, rahuTrue) <= 2.2);

  // Multi-Ayanamsa systems preserve classical ordering: Fagan > Lahiri > KP > Raman
  const lahiri = getTrueLahiriAyanamsa(jdJ2000, 'lahiri');
  const kpAyan = getTrueLahiriAyanamsa(jdJ2000, 'kp');
  const raman = getTrueLahiriAyanamsa(jdJ2000, 'raman');
  const fagan = getTrueLahiriAyanamsa(jdJ2000, 'fagan_bradley');
  assert.ok(fagan > lahiri && lahiri > kpAyan && kpAyan > raman);
  assert.ok(lahiri > 23.8 && lahiri < 24.0);

  // Placidus cusps at high latitude (London 51.5N) exhibit non-uniform house spans (unlike 30° Equal House)
  const jdMorning = toJulianDayUTC(1995, 3, 21, 5.5);
  const cuspsHighLat = calculatePlacidusSiderealCusps(jdMorning, LONDON.lat, LONDON.lon, lahiri);
  assert.equal(cuspsHighLat.cusps.length, 12);
  const span1 = (cuspsHighLat.cusps[1] - cuspsHighLat.cusps[0] + 360) % 360;
  const span4 = (cuspsHighLat.cusps[4] - cuspsHighLat.cusps[3] + 360) % 360;
  assert.ok(Math.abs(span1 - span4) > 3.0, `Expected unequal Placidus house spans at 51.5N, got ${span1} vs ${span4}`);
});

test('2. Jaimini Sutram: 12 Arudha Padas, 1st/7th exception check, and full Chara Dasha periods', () => {
  const kundali = calculateVedicKundali({
    name: 'Test Native',
    birthDateStr: '1992-08-14',
    birthTimeStr: '14:22:00',
    city: DELHI,
  });
  const jaimini = calculateJaiminiProfile(kundali);

  assert.equal(jaimini.charaKarakas.length, 7);
  assert.equal(jaimini.arudhaPadas.length, 12);

  // Jaimini Arudha Pada 1st/7th exception invariant: AL must NEVER fall in the 1st or 7th sign from Lagna!
  const al = jaimini.arudhaPadas[0];
  assert.ok(typeof al.rashiIndex === 'number');
  const distFromLagna = ((al.rashiIndex! - kundali.lagnaRashiIndex + 12) % 12) + 1;
  assert.notEqual(distFromLagna, 1, 'AL must not coincide with 1st house by Jaimini 1st/7th exception');
  assert.notEqual(distFromLagna, 7, 'AL must not fall in 7th house by Jaimini 1st/7th exception');

  // Full 12 Chara Dasha periods totaling plausible Vedic lifespan (~65-115 yrs)
  assert.ok(jaimini.charaDasha && jaimini.charaDasha.length === 12);
  const totalCharaYears = jaimini.charaDasha.reduce((acc, c) => acc + c.years, 0);
  assert.ok(totalCharaYears >= 40 && totalCharaYears <= 132, `Unexpected total Chara years: ${totalCharaYears}`);
  assert.ok(jaimini.activeCharaDasha !== undefined);
});

test('3. KP Astrology: 12 Placidus cusps, Vimshottari sub-lords & significators', () => {
  const kundali = calculateVedicKundali({
    name: 'KP Check',
    birthDateStr: '1996-11-05',
    birthTimeStr: '06:40:00',
    city: LONDON,
  });
  const kp = calculateKPAstrology(kundali);
  assert.equal(kp.cusps.length, 12);
  kp.cusps.forEach((c, idx) => {
    assert.equal(c.houseNumber, idx + 1);
    assert.ok(c.cuspDegree >= 0 && c.cuspDegree < 360);
    assert.ok(c.subLord && c.subSubLord);
  });
  assert.ok(kp.confidenceScore >= 0 && kp.confidenceScore <= 100);
});

test('4. Shadbala & Ashtakavarga: Sankranti Abda/Masa lords, waxing Moon, and 337 SAV bindus invariant', () => {
  const kundaliFullMoon = calculateVedicKundali({
    name: 'Purnima',
    birthDateStr: '2024-05-23', // Purnima
    birthTimeStr: '18:30:00',
    city: DELHI,
  });
  const kundaliNewMoon = calculateVedicKundali({
    name: 'Amavasya',
    birthDateStr: '2024-05-08', // Amavasya
    birthTimeStr: '08:30:00',
    city: DELHI,
  });

  const sbFull = calculateFullShadbala(kundaliFullMoon);
  const sbNew = calculateFullShadbala(kundaliNewMoon);

  // Full Moon should have higher Paksha Bala & overall Moon Shadbala than New Moon
  assert.ok(sbFull.planets.moon.kalaBala > sbNew.planets.moon.kalaBala);
  Object.values(sbFull.planets).forEach((p) => {
    assert.ok(Number.isFinite(p.totalVirupas) && p.totalVirupas > 50, `Invalid Shadbala for ${p.key}`);
    assert.ok(Number.isFinite(p.drikBala));
  });

  // Parashari Ashtakavarga invariant: Total SAV across 12 houses === 337
  const av = calculateAshtakavarga(kundaliFullMoon);
  assert.equal(av.totalSavBindus, 337);
  const sumHouses = av.houses.reduce((s, h) => s + h.savBindus, 0);
  assert.equal(sumHouses, 337);
});

test('5. Varshaphal TZ invariance & Solar Return precision', () => {
  const natalTokyoLike = {
    id: 'tokyo',
    nameHi: 'टोक्यो',
    nameEn: 'Tokyo',
    stateHi: 'JP',
    lat: 35.6762,
    lon: 139.6503,
    tzOffset: 9.0,
  };
  const natal = calculateVedicKundali({
    name: 'Varsha',
    birthDateStr: '1990-04-14',
    birthTimeStr: '09:30:00',
    city: natalTokyoLike,
  });
  const varsha = calculateVarshaphal(natal, 2026, natalTokyoLike, new Date('2026-06-01T12:00:00Z'));

  const natalSunLon = natal.planets.find((p) => p.key === 'sun')!.siderealLon;
  const varshaSunLon = varsha.varshaKundali.planets.find((p) => p.key === 'sun')!.siderealLon;
  const diff = angularDistance(natalSunLon, varshaSunLon);
  assert.ok(diff < 0.01, `Solar Return precision expected < 0.01 deg, got ${diff}`);
  assert.equal(varsha.muddaDashas.length, 9);
});

test('6. Vedic Panchang: Adhik Maas (Aug 2023), Samvat Chaitra Pratipada rollover, and dynamic Amrit Kaal', () => {
  // Aug 1, 2023 fell inside Adhik Shravana Shukla Purnima
  const adhikDay = calculateVedicPanchang(new Date(2023, 7, 1, 12, 0), DELHI);
  assert.ok(
    adhikDay.amantaMonthHi.includes('अधिक'),
    `Expected Adhik Maas on 2023-08-01, got ${adhikDay.amantaMonthHi}`
  );

  // Vikram Samvat rollover on Chaitra Shukla Pratipada (2024: Apr 8 = Amavasya old Samvat 2080, Apr 9 = Chaitra Shukla 1 = 2081)
  const beforeRollover = calculateVedicPanchang(new Date(2024, 3, 8, 12, 0), DELHI);
  const afterRollover = calculateVedicPanchang(new Date(2024, 3, 10, 12, 0), DELHI);
  assert.equal(afterRollover.vikramSamvat - beforeRollover.vikramSamvat, 1);

  // Amrit Kaal window should sit within plausible Vedic day minutes and reflect dynamic Nakshatra span
  const amritMuhurat = afterRollover.shubhMuhurats.find((m) => m.id === 'amrit-kaal');
  assert.ok(amritMuhurat, 'Amrit Kaal Muhurat missing');
  const dur = amritMuhurat!.endMinutes - amritMuhurat!.startMinutes;
  assert.ok(dur >= 45 && dur <= 130, `Amrit Kaal duration ${dur}m out of expected range`);
});

test('7. Ayur-Jyotish, Local SkyDome Refraction & Chougan Bhavesh Resolution + Shastra Consensus', () => {
  const kA = calculateVedicKundali({
    name: 'Fire Chart',
    birthDateStr: '1988-04-15',
    birthTimeStr: '12:00:00',
    city: DELHI,
  });
  const kB = calculateVedicKundali({
    name: 'Water Chart',
    birthDateStr: '1994-11-20',
    birthTimeStr: '01:00:00',
    city: DELHI,
  });

  const ayurA = calculateAyurJyotish(kA);
  const ayurB = calculateAyurJyotish(kB);
  assert.equal(ayurA.vataScore + ayurA.pittaScore + ayurA.kaphaScore, 100);
  assert.equal(ayurB.vataScore + ayurB.pittaScore + ayurB.kaphaScore, 100);
  assert.ok(
    ayurA.vataScore !== ayurB.vataScore || ayurA.pittaScore !== ayurB.pittaScore,
    'Distinct charts must yield distinct Tridosha scores'
  );

  // SkyDome horizon check around noon Delhi (Sun above horizon, positive altitude)
  const sky = calculateLocalSkyDome(new Date(2025, 4, 15), 12 * 60, DELHI);
  const sunBody = sky.bodies.find((b) => b.key === 'sun')!;
  assert.ok(sunBody.altitudeDeg > 40 && sunBody.isAboveHorizon);
  assert.equal(sky.nakshatras.length, 27);

  // Chougan resolves true Bhavesh lords (1st/10th/9th/12th)
  const chougan = computeChouganDestinyCross(kA);
  assert.equal(chougan.corners.length, 4);
  chougan.corners.forEach((c) => {
    assert.ok(c.score >= 38 && c.score <= 96);
    assert.ok(c.rulerEn.length > 0 && c.rulerHi.length > 0);
  });

  // Unified multi-shastra consensus scoring
  const consensusHighAgreement = computeUnifiedShastraConsensus([
    { id: 'a', label: 'A', score: 78, weight: 1 },
    { id: 'b', label: 'B', score: 82, weight: 1 },
    { id: 'c', label: 'C', score: 80, weight: 1 },
    { id: 'd', label: 'D', score: 76, weight: 1 },
  ]);
  const consensusSplit = computeUnifiedShastraConsensus([
    { id: 'a', label: 'A', score: 35, weight: 1 },
    { id: 'b', label: 'B', score: 92, weight: 1 },
    { id: 'c', label: 'C', score: 40, weight: 1 },
    { id: 'd', label: 'D', score: 88, weight: 1 },
  ]);
  assert.ok(consensusHighAgreement.agreementPct > consensusSplit.agreementPct);
});

test('8. Client CV Pure Calibration: Gray-World WB, adaptive skin tone, crease breaks/forks & thumb chirality', () => {
  const w = 120;
  const h = 120;
  const palmRgba = new Uint8ClampedArray(w * h * 4);

  // Fill amber-shifted warm background + warm skin square palm with dark crease lines
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      // Skin region [20..100, 20..100] with synthetic amber cast (+25 R, -15 B)
      const inPalm = x >= 20 && x <= 100 && y >= 20 && y <= 100;
      let r = inPalm ? 185 : 220;
      let g = inPalm ? 128 : 205;
      let b = inPalm ? 92 : 175;

      // Synthetic dark continuous upper crease y=42 across palm x=28..92, with intentional break around x=58..63 & small branch fork
      const onUpperCrease =
        y >= 41 && y <= 43 && x >= 28 && x <= 92 && !(x >= 58 && x <= 63);
      const onForkBranch = x >= 72 && x <= 84 && Math.abs(y - (42 - (x - 72) * 0.45)) <= 1.2;
      if (onUpperCrease || onForkBranch) {
        r = 95;
        g = 62;
        b = 45;
      }

      palmRgba[o] = r;
      palmRgba[o + 1] = g;
      palmRgba[o + 2] = b;
      palmRgba[o + 3] = 255;
    }
  }

  const balanced = applyGrayWorldWhiteBalance(palmRgba, w, h);
  const skinModel = calibrateSkinChromaModel(balanced, w, h, [{ x: 0.5, y: 0.5 }]);
  assert.ok(isAdaptiveSkinPixel(balanced[(60 * w + 60) * 4], balanced[(60 * w + 60) * 4 + 1], balanced[(60 * w + 60) * 4 + 2], skinModel));

  const field = buildPalmRidgeFieldFromRgba(palmRgba, w, h, [{ x: 0.5, y: 0.5 }]);
  const trace = tracePalmarCreasePath(
    field,
    { x: 28 / w, y: 42 / h },
    { x: 60 / w, y: 42 / h },
    { x: 92 / w, y: 42 / h },
    4
  );
  assert.ok(trace.meanMag > 4, `Expected strong ridge magnitude, got ${trace.meanMag}`);
  assert.ok(trace.breakCount >= 1, `Expected break detected across gap, got ${trace.breakCount}`);
  assert.ok(trace.forkRatio > 0, `Expected secondary fork branch detected, got ${trace.forkRatio}`);

  // Chirality test on synthetic thumb mask shifted toward bottom-right vs bottom-left
  const makeThumbTest = (leanRight: boolean) => {
    const buf = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4;
        const centerBottomX = y >= h * 0.62 ? (leanRight ? 84 : 36) : 60;
        const dx = Math.abs(x - centerBottomX);
        const inside = dx < 20 && y >= 15 && y <= 114;
        const ridge = inside && Math.sin((x + y) * 0.6) > 0;
        buf[o] = inside ? (ridge ? 120 : 195) : 30;
        buf[o + 1] = inside ? (ridge ? 85 : 148) : 30;
        buf[o + 2] = inside ? (ridge ? 70 : 120) : 30;
        buf[o + 3] = 255;
      }
    }
    return computeThumbPixelMetricsFromRgba(buf, w, h, 'photo', 'auto');
  };

  const rightMetrics = makeThumbTest(true);
  const leftMetrics = makeThumbTest(false);
  assert.notEqual(rightMetrics.inferredSide, leftMetrics.inferredSide);
  assert.equal(rightMetrics.inferredSide, 'left');
  assert.equal(leftMetrics.inferredSide, 'right');
});

test('9. PDF Export /Info metadata, Bhakti Audio RMS timeline & Fast Observatory Transit Snapshot', async () => {
  const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pdfBlob = buildMultiPageA4Pdf(
    [{ jpegBytes: dummyJpeg, width: 1240, height: 1754 }],
    { title: 'Test Chart (Lahiri)', author: 'Jyotish Test' }
  );
  const pdfText = await pdfBlob.text();
  assert.ok(pdfText.startsWith('%PDF-1.4'));
  assert.ok(pdfText.includes('/Info 6 0 R'));
  assert.ok(pdfText.includes('/Title (Test Chart \\(Lahiri\\))'));
  assert.ok(pdfText.includes('/CreationDate (D:'));

  // Fast planet snapshot matches full Kundali longitudes while skipping heavy Yoga/SadeSati prose
  const fullK = calculateVedicKundali({
    name: 'Full',
    birthDateStr: '2026-05-01',
    birthTimeStr: '10:15:00',
    city: DELHI,
  });
  const fastK = calculateFastPlanetPositions({
    birthDateStr: '2026-05-01',
    birthTimeStr: '10:15:00',
    city: DELHI,
  });
  assert.equal(fastK.yogasAndChecks.length, 0);
  fullK.planets.forEach((p, i) => {
    assert.ok(Math.abs(p.siderealLon - fastK.planets[i].siderealLon) < 1e-6);
  });

  // Bhakti audio RMS pause refinement snaps verse boundary into real silent gap
  const sampleRate = 1000;
  const durationSec = 4;
  const pcm = new Float32Array(sampleRate * durationSec);
  for (let i = 0; i < pcm.length; i++) {
    // Verse 1: 0..1.4s loud, pause 1.4..1.8s silence, Verse 2: 1.8..4.0s loud
    const amp = i >= 1400 && i <= 1800 ? 0.001 : 0.6;
    pcm[i] = amp * Math.sin(i * 0.25);
  }
  const fakeBuffer = {
    duration: durationSec,
    sampleRate,
    getChannelData: () => pcm,
  };
  const refined = refineTimelineWithAudioBuffer(fakeBuffer, [
    'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यम्।',
    'भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥',
  ]);
  assert.equal(refined.length, 2);
  // Boundary between line 0 and line 1 should snap into [0.35, 0.45] (the 1.4s-1.8s / 4s silent window)
  assert.ok(
    refined[0].endRatio >= 0.34 && refined[0].endRatio <= 0.47,
    `Expected RMS snap inside 0.34..0.47, got ${refined[0].endRatio}`
  );
});

test('10. Offline Acharya QA Multi-Intent + KP + D9/D10 & Express API Rate-Limit Headers', async () => {
  const kundali = calculateVedicKundali({
    name: 'QA User',
    birthDateStr: '1993-02-18',
    birthTimeStr: '07:45:00',
    city: DELHI,
  });
  const dasha = calculateVimshottariDasha(
    {
      birthDateStr: kundali.birthDateStr,
      birthTimeStr: kundali.birthTimeStr,
      cityId: kundali.city.id,
      cityNameHi: kundali.city.nameHi,
      tzOffset: kundali.city.tzOffset,
      isDefault: false,
    },
    new Date('2026-06-01T12:00:00Z')
  );
  const yogasReport = analyzeKundaliYogas(kundali);
  const doshReport = calculateKundaliDoshas(kundali);
  const ashtakavargaReport = calculateAshtakavarga(kundali);

  const eduAnswer = generateOfflineAcharyaQa({
    question: 'How are my higher education exams looking this year?',
    kundali,
    dasha,
    yogasReport,
    doshReport,
    ashtakavargaReport,
    isEn: true,
  });
  assert.ok(eduAnswer.directAnswerHi.includes('5th'));
  assert.ok(eduAnswer.chartFactorsHi.some((f) => f.includes('KP')));

  const propertyAnswerHi = generateOfflineAcharyaQa({
    question: 'नया घर और भूमि संपत्ति कब खरीदें?',
    kundali,
    dasha,
    yogasReport,
    doshReport,
    ashtakavargaReport,
    isEn: false,
  });
  assert.ok(propertyAnswerHi.directAnswerHi.includes('चतुर्थ'));
  assert.ok(propertyAnswerHi.directAnswerHi.includes('KP'));

  // Express API smoke test: rate-limit headers, health route, and validated 400 rejection
  const app = createApiApp({ diskCache: false });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const addr = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean };
    assert.equal(healthJson.ok, true);

    const badQaRes = await fetch(`${baseUrl}/api/jyotish-qa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'hi' }),
    });
    assert.equal(badQaRes.status, 400);
    assert.equal(badQaRes.headers.get('x-ratelimit-limit'), '40');
    assert.ok(badQaRes.headers.get('x-ratelimit-remaining'), 'Missing X-RateLimit-Remaining header');
    assert.ok(badQaRes.headers.get('x-ratelimit-reset'), 'Missing X-RateLimit-Reset header');
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
});

test('11. Shodashvarga D3..D60, Sripati Bhava Chalit, Ashtakavarga Shodhana & Kaksha, and Manglik Bhanga', () => {
  const londonKundali = calculateVedicKundali({
    name: 'London High-Lat',
    birthDateStr: '1991-03-21',
    birthTimeStr: '05:45:00',
    city: LONDON,
  });

  assert.ok(typeof londonKundali.julianDayUTC === 'number');
  assert.ok(typeof londonKundali.mcLon === 'number');

  // Verify every BPHS division shown in VARGA_CHART_LIST & D60 Shashtiamsha Devata details
  const expectedIds = ['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60', 'chalit'];
  assert.equal(VARGA_CHART_LIST.length, expectedIds.length);
  for (const id of expectedIds) {
    assert.ok(VARGA_CHART_LIST.some((v) => v.id === id), `Missing varga chart ${id}`);
  }

  const d60 = computeVargaChart(londonKundali, 'D60');
  assert.equal(d60.placements.length, 9);
  for (const pl of d60.placements) {
    assert.ok(pl.shashtiamshaNameHi && pl.shashtiamshaNameHi.length > 0);
    assert.equal(typeof pl.shashtiamshaBenefic, 'boolean');
  }

  for (const id of ['D3', 'D4', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45'] as const) {
    const chart = computeVargaChart(londonKundali, id);
    assert.equal(chart.houses.length, 12);
    assert.equal(chart.placements.length, 9);
  }

  // Sripati Bhava Chalit at 51.5N should yield unequal house spans summing to ~360°
  const sripati = computeSripatiBhavaCusps(londonKundali);
  assert.equal(sripati.length, 12);
  const spans = sripati.map((c) => c.spanDeg);
  const totalSpan = spans.reduce((s, x) => s + x, 0);
  assert.ok(Math.abs(totalSpan - 360) < 0.5, `Expected ~360 total Sripati span, got ${totalSpan}`);
  assert.ok(Math.max(...spans) - Math.min(...spans) > 2.0, 'Expected unequal Sripati house spans at 51.5N');

  const chalitChart = computeVargaChart(londonKundali, 'chalit');
  assert.equal(chalitChart.sripatiCusps?.length, 12);

  // Ashtakavarga Trikona/Ekadhipatya Shodhana, Shodhya Pinda & Kaksha transit check
  const av = calculateAshtakavarga(londonKundali);
  assert.equal(av.totalSavBindus, 337);
  assert.ok((av.totalShodhyaPinda ?? 0) > 0);
  for (const row of av.planetRows) {
    assert.equal(row.bindusByRashi?.length, 12);
    assert.equal(row.afterTrikonaByRashi?.length, 12);
    assert.equal(row.afterEkadhipatyaByRashi?.length, 12);
    assert.equal(row.kakshaPrastarakaByRashi?.length, 12);
    row.afterTrikonaByRashi!.forEach((val, idx) => {
      assert.ok(val >= 0 && val <= row.bindusByRashi![idx]);
    });
    row.afterEkadhipatyaByRashi!.forEach((val, idx) => {
      assert.ok(val >= 0 && val <= row.afterTrikonaByRashi![idx]);
    });
    assert.ok((row.shodhyaPinda ?? 0) >= 0);
  }
  const saturnKaksha = getKakshaTransitStatus(av, 'saturn', 46.5); // Taurus 16.5° -> Mars/Jupiter region
  assert.ok(saturnKaksha.kakshaIndex >= 0 && saturnKaksha.kakshaIndex <= 7);
  assert.equal(typeof saturnKaksha.hasBindu, 'boolean');

  // Manglik Bhanga check: evaluateManglikExceptions + Leo/Capricorn cancellation test
  const realManglikEval = evaluateManglikExceptions(londonKundali);
  assert.equal(typeof realManglikEval.isCancelled, 'boolean');

  const syntheticBhangaPlanets = londonKundali.planets.map((p) => {
    if (p.key === 'mars') {
      return { ...p, house: 7, rashiIndex: 9, rashiNameHi: 'मकर', dignity: 'exalted' as const };
    }
    return p;
  });
  const bhangaEval = evaluateManglikFromPlanets(syntheticBhangaPlanets);
  assert.equal(bhangaEval.isLagnaManglik, true);
  assert.equal(bhangaEval.isCancelled, true);
  assert.ok(bhangaEval.cancellationReasonsHi.length >= 1);
});

test('12. Vimshottari Level-4 Sookshma, Historical Year Range, Upapada Marriage, Ashtakoota Extended & Panchapakshi Sub-Slots', () => {
  // 1875 historical birth year + seconds precision
  const k1875 = calculateVedicKundali({
    name: 'Historical Native',
    birthDateStr: '1875-06-15',
    birthTimeStr: '00:05:45',
    city: DELHI,
  });
  const dasha1875 = calculateVimshottariDasha(
    {
      birthDateStr: '1875-06-15',
      birthTimeStr: '00:05:45',
      cityId: DELHI.id,
      cityNameHi: DELHI.nameHi,
      tzOffset: DELHI.tzOffset,
      isDefault: false,
    },
    new Date('1910-08-15T12:00:00Z')
  );
  assert.ok(dasha1875.birthBalanceBreakdown);
  assert.ok(dasha1875.activeSookshmaDasha);
  assert.ok(dasha1875.activeSookshmaDashas && dasha1875.activeSookshmaDashas.length === 9);
  assert.ok(
    dasha1875.activeSookshmaDasha!.startDate.getTime() >= dasha1875.activePratyantardasha.startDate.getTime() &&
      dasha1875.activeSookshmaDasha!.endDate.getTime() <= dasha1875.activePratyantardasha.endDate.getTime()
  );

  // Life Events engine preserves 1875 year & computes Upapada + D9 7th Lord
  const events1875 = generateLifeEventsPrediction(k1875, dasha1875, new Date('1910-08-15T12:00:00Z'));
  assert.equal(events1875.birthYear, 1875);
  assert.ok(events1875.spouseProfile.upapadaRashiHi && events1875.spouseProfile.upapadaRashiHi.length > 0);
  assert.ok(events1875.spouseProfile.d9SeventhLordHi && events1875.spouseProfile.d9SeventhLordHi.length > 0);

  // Ashtakoota Milan extended checks (Rajju, Vedha, Mahendra, Stree-Deergha) + D9 synastry
  const milan = calculateAshtakootaMilan(
    { name: 'Var', birthDateStr: '1993-04-12', birthTimeStr: '09:15:00', city: DELHI },
    { name: 'Vadhu', birthDateStr: '1995-09-21', birthTimeStr: '16:40:00', city: DELHI },
    new Date('2026-06-01T12:00:00Z')
  );
  assert.equal(milan.extendedChecks?.length, 4);
  assert.ok(milan.d9SynastrySummary && milan.d9SynastrySummary.scorePct >= 42 && milan.d9SynastrySummary.scorePct <= 98);

  // Panchapakshi 5 sub-slots (~28m Apahara) per Yama + Swarodaya Bird Friendship
  const panchang = calculateVedicPanchang(new Date(2026, 5, 1, 10, 0), DELHI);
  const pakshi = buildPanchapakshiSchedule({
    panchang,
    janmaNakshatraIndex: 4,
    birthIsShukla: true,
    nowMinutes: panchang.sunriseMinutes + 95,
  });
  assert.equal(pakshi.slots.length, 10);
  assert.ok(pakshi.currentSubSlot);
  for (const slot of pakshi.slots) {
    assert.equal(slot.subSlots?.length, 5);
    assert.ok(['mitra', 'sama', 'shatru'].includes(slot.birdRelation!));
    assert.ok(slot.directionHi && slot.directionHi.length > 0);
    assert.ok(Math.abs(slot.subSlots![0].startMinutes - slot.startMinutes) < 1e-6);
    assert.ok(Math.abs(slot.subSlots![4].endMinutes - slot.endMinutes) < 1e-6);
  }
});

test('Best time is never rated below the whole span, and matches the top of the graph', () => {
  const kundali = calculateVedicKundali({ name: 'Span', birthDateStr: '1990-05-15', birthTimeStr: '08:15:00', city: DELHI });
  const ashtakavargaReport = calculateAshtakavarga(kundali);
  const profile = { name: 'Span', birthDateStr: '1990-05-15', birthTimeStr: '08:15:00' };
  for (let day = 0; day < 7; day++) {
    for (const hours of [3, 17.5, 168, 720]) {
      const start = new Date(2026, 11, 24 + day, 6);
      const r = evaluateAllShastrasForTimeSpan({
        startDateTime: start,
        endDateTime: new Date(start.getTime() + hours * 3_600_000),
        kundali,
        ashtakavargaReport,
        profile,
        birthCity: DELHI,
        currentCity: DELHI,
        languageMode: 'hi',
      });
      assert.ok(r.peakWindow.score >= r.overallScore, `peak ${r.peakWindow.score} < overall ${r.overallScore}`);
      assert.ok(r.cautionWindow.score <= r.overallScore);
      // सबसे अच्छा समय लगातार एक घंटे का औसत है, ग्राफ़ का अकेला बिंदु उससे ज़रा ऊपर हो सकता है
      assert.ok(Math.max(...r.checkpoints.map((c) => c.score)) - r.peakWindow.score <= 8);
    }
  }
});

test('13. All-Shastra Time-Span plain-language verdict fields & plainLanguageGuidance helpers', () => {
  const kundali = calculateVedicKundali({
    name: 'Plain Guide Test',
    birthDateStr: '1991-07-19',
    birthTimeStr: '11:20:00',
    city: DELHI,
  });
  const av = calculateAshtakavarga(kundali);

  const report = evaluateAllShastrasForTimeSpan({
    startDateTime: new Date('2026-06-15T06:00:00Z'),
    endDateTime: new Date('2026-06-22T18:00:00Z'),
    kundali,
    ashtakavargaReport: av,
    profile: {
      name: kundali.name,
      birthDateStr: kundali.birthDateStr,
      birthTimeStr: kundali.birthTimeStr,
    },
    birthCity: DELHI,
    currentCity: DELHI,
    languageMode: 'en',
  });

  assert.ok(report.laymanVerdictSummaryHi.trim().length > 10);
  assert.ok(report.laymanVerdictSummaryEn.trim().length > 10);
  assert.ok(report.dailyRoutineStepsHi.length >= 3);
  assert.ok(report.dailyRoutineStepsEn.length >= 3);
  assert.equal(report.shastras.length, 14);

  for (const s of report.shastras) {
    assert.ok(s.plainLanguageHi.trim().length > 5, `Missing plainLanguageHi on ${s.id}`);
    assert.ok(s.plainLanguageEn.trim().length > 5, `Missing plainLanguageEn on ${s.id}`);
    assert.ok(s.dailyLifeActionHi.trim().length > 5, `Missing dailyLifeActionHi on ${s.id}`);
    assert.ok(s.dailyLifeActionEn.trim().length > 5, `Missing dailyLifeActionEn on ${s.id}`);
  }

  for (const cp of report.checkpoints) {
    assert.ok(cp.plainLanguageNoteHi.trim().length > 5);
    assert.ok(cp.plainLanguageNoteEn.trim().length > 5);
    assert.ok(cp.practicalStepHi.trim().length > 5);
    assert.ok(cp.practicalStepEn.trim().length > 5);
  }

  for (const dom of report.domains) {
    assert.ok(dom.plainMeaningHi.trim().length > 5, `Missing plainMeaningHi on ${dom.id}`);
    assert.ok(dom.plainMeaningEn.trim().length > 5, `Missing plainMeaningEn on ${dom.id}`);
    assert.ok(dom.practicalStepHi.trim().length > 5, `Missing practicalStepHi on ${dom.id}`);
    assert.ok(dom.practicalStepEn.trim().length > 5, `Missing practicalStepEn on ${dom.id}`);
  }

  const planets = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const;
  for (const pk of planets) {
    const pGuide = getPlanetPlainGuide(pk);
    const dGuide = getDashaDailyAdvice(pk);
    assert.ok(pGuide.plainMeaningHi.length > 10 && pGuide.plainMeaningEn.length > 10);
    assert.ok(pGuide.dailyLifeStepHi.length > 10 && pGuide.dailyLifeStepEn.length > 10);
    assert.ok(dGuide.plainMeaningHi.length > 10 && dGuide.dailyLifeStepEn.length > 10);
  }

  for (const [house, sav, bavMode, bav] of [
    [1, 34, false, 4],
    [7, 27, false, 4],
    [12, 22, false, 4],
    [10, 29, true, 6],
    [8, 25, true, 2],
  ] as const) {
    const hGuide = getAshtakavargaHouseGuide(house, sav, bavMode, bav);
    assert.ok(hGuide.plainMeaningHi.length > 10 && hGuide.plainMeaningEn.length > 10);
    assert.ok(hGuide.dailyLifeStepHi.length > 10 && hGuide.dailyLifeStepEn.length > 10);
  }

  const yogaGuide = getYogaOrDoshaDailyNote(false, 'गजकेसरी योग');
  const doshaGuide = getYogaOrDoshaDailyNote(true, 'मंगल दोष');
  assert.ok(yogaGuide.plainMeaningHi.includes('गजकेसरी') && yogaGuide.dailyLifeStepEn.length > 10);
  assert.ok(doshaGuide.plainMeaningHi.includes('मंगल') && doshaGuide.dailyLifeStepHi.length > 10);

  for (const [pts, compat] of [
    [29, true],
    [21, true],
    [14, false],
  ] as const) {
    const milanGuide = getGunaMilanDailyGuide(pts, compat);
    assert.ok(milanGuide.plainMeaningHi.length > 10 && milanGuide.plainMeaningEn.length > 10);
    assert.ok(milanGuide.dailyLifeStepHi.length > 10 && milanGuide.dailyLifeStepEn.length > 10);
  }
});

