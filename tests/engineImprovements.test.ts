import assert from 'node:assert/strict';
import test from 'node:test';
import { INDIAN_CITIES } from '../src/data/indianCities';
import {
  getEphemerisRangeStatus,
  getPanchangRuleset,
  getSelectedAyanamsaSystem,
  getTopocentricMoonEnabled,
  setCustomAyanamsaOffsetDeg,
  setPanchangRuleset,
  setSelectedAyanamsaSystem,
  setTopocentricMoonEnabled,
  toJulianDayUTC,
} from '../src/lib/jyotishCore';
import {
  calculateHighPrecisionSunTimes,
  getMoonApparentTropical,
  getTrueLahiriAyanamsa,
} from '../src/lib/highPrecisionEphemeris';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { computeUpcomingVratParanaList } from '../src/lib/vratParanaCalculator';
import { calculateVedicKundali, calculateKundaliDoshas } from '../src/lib/vedicKundali';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';
import { buildNormalizedPlanetMap, evaluateTimeSensitivityBand } from '../src/lib/planetNormalizer';
import { calculateKPAstrology, calculateLiveKPRulingPlanets, evaluateKPHorarySeed, getExactKPSubLords, hinduWeekday, type KPQuestion } from '../src/lib/kpAstrologyEngine';
import {
  buildShastraConflictNarrative,
  getCalibratedShastraWeight,
  getPendingAccuracyFeedback,
  markAccuracyFeedbackSynced,
  recordShastraCalibrationFeedback,
  resetShastraCalibration,
} from '../src/lib/shastraCalibration';
import {
  clearOfflineQaContext,
  generateOfflineAcharyaQa,
} from '../src/lib/offlineClientEngine';
import { evaluatePreScanImageQuality } from '../src/lib/cvCalibration';
import { averagePalmPhotoAnalyses } from '../src/lib/handPhotoEngine';
import { averageAngoothaResults } from '../src/lib/angoothaPhotoEngine';
import { averageSamudrikaResults } from '../src/lib/samudrikaPhotoEngine';
import {
  clearOfflineCache,
  getOfflineCacheStats,
  readOfflineEntry,
  writeOfflineEntry,
} from '../src/lib/offlineCache';
import {
  buildIngressCacheKey,
  clearIngressSweepCache,
  computeUpcomingPlanetaryIngresses,
} from '../src/lib/planetaryIngress';
import { buildMultiPageA4PdfBytes } from '../src/lib/kundaliReportExporter';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const SHIMLA = INDIAN_CITIES.find((c) => c.id === 'shimla') ?? DELHI;

function withMockStorage(fn: (store: Map<string, string>) => void): void {
  const prev = (globalThis as { localStorage?: unknown }).localStorage;
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => void store.clear(),
  };
  try {
    fn(store);
  } finally {
    if (prev !== undefined) {
      (globalThis as { localStorage?: unknown }).localStorage = prev;
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
}

test('Track A: Extended ayanamsa systems, topocentric Moon parallax, and DE431 range guard', () => {
  const prevSys = getSelectedAyanamsaSystem();
  const prevTopo = getTopocentricMoonEnabled();
  try {
    const jd = toJulianDayUTC(2026, 6, 15, 6.5);
    setSelectedAyanamsaSystem('lahiri');
    const lahiri = getTrueLahiriAyanamsa(jd);
    setSelectedAyanamsaSystem('true_citra');
    const trueCitra = getTrueLahiriAyanamsa(jd);
    setSelectedAyanamsaSystem('pushya_paksha');
    const pushya = getTrueLahiriAyanamsa(jd);
    setSelectedAyanamsaSystem('custom');
    setCustomAyanamsaOffsetDeg(0.5);
    const customVal = getTrueLahiriAyanamsa(jd);

    assert.ok(Math.abs(lahiri - trueCitra) > 0.001, 'true_citra differs from Lahiri');
    assert.ok(Math.abs(lahiri - pushya) > 0.5, 'pushya_paksha offset distinct from Lahiri');
    assert.ok(Math.abs(customVal - (lahiri + 0.5)) < 1e-6, 'custom offset adds cleanly');

    setTopocentricMoonEnabled(false);
    const geoMoon = getMoonApparentTropical(jd, { lat: DELHI.lat, lon: DELHI.lon });
    setTopocentricMoonEnabled(true);
    const topoMoon = getMoonApparentTropical(jd, { lat: DELHI.lat, lon: DELHI.lon });
    assert.notEqual(geoMoon.lon, topoMoon.lon, 'topocentric parallax adjusts Moon position');
    assert.ok(Math.abs(geoMoon.lon - topoMoon.lon) < 1.5, 'lunar parallax within ~1 degree');

    const inRange = getEphemerisRangeStatus(2026, true);
    const early = getEphemerisRangeStatus(1750, true);
    assert.equal(inRange.inDe431Range, true);
    assert.equal(early.inDe431Range, false);
    assert.ok(Boolean(early.warningEn));
  } finally {
    setSelectedAyanamsaSystem(prevSys);
    setTopocentricMoonEnabled(prevTopo);
    setCustomAyanamsaOffsetDeg(0);
  }
});

test('Track B: Regional Panchang rulesets (Amanta vs Purnimanta, Ekadashi school, mountain dip)', () => {
  const prev = getPanchangRuleset();
  try {
    // 2026-05-06 is Krishna Paksha in May — Purnimanta vs Amanta differ during Krishna Paksha
    const d = new Date(2026, 4, 6, 12, 0, 0);
    setPanchangRuleset({ monthSystem: 'purnimanta', ekadashiSchool: 'smarta', elevationMeters: 0 });
    const pPurn = calculateVedicPanchang(d, SHIMLA);
    const sunSea = calculateHighPrecisionSunTimes(2026, 5, 6, SHIMLA.lat, SHIMLA.lon, SHIMLA.tzOffset, 0);

    setPanchangRuleset({ monthSystem: 'amanta', ekadashiSchool: 'vaishnava', elevationMeters: 2200 });
    const pAman = calculateVedicPanchang(d, SHIMLA);
    const sunPeak = calculateHighPrecisionSunTimes(2026, 5, 6, SHIMLA.lat, SHIMLA.lon, SHIMLA.tzOffset, 2200);

    assert.notEqual(
      pPurn.primaryMonthHi,
      pAman.primaryMonthHi,
      'Krishna Paksha flips primary lunar month between Purnimanta and Amanta'
    );
    assert.equal(pAman.monthSystemUsed, 'amanta');
    assert.equal(pAman.elevationMeters, 2200);
    assert.ok(sunPeak.sunriseMin <= sunSea.sunriseMin, 'mountain elevation dip produces earlier or equal sunrise');
    assert.ok(pAman.limbs.some((l) => l.key === 'tithi' && l.nextNameHi !== null));

    const paranaList = computeUpcomingVratParanaList(d, SHIMLA, 45);
    const ekadashiItem = paranaList.find((item) => item.kind === 'ekadashi');
    assert.ok(ekadashiItem, 'upcoming Ekadashi Parana entry computed');
    assert.equal(ekadashiItem.ekadashiSchoolApplied, 'vaishnava');
  } finally {
    setPanchangRuleset(prev);
  }
});

test('Track C: Shared planet normalizer, time-sensitivity band, and live KP Ruling Planets', () => {
  const chart = calculateVedicKundali({
    name: 'Test',
    birthDateStr: '1990-05-14',
    birthTimeStr: '06:20',
    city: DELHI,
  });
  const norm = buildNormalizedPlanetMap(chart);
  for (const k of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const) {
    assert.ok(norm[k].chalitHouse >= 1 && norm[k].chalitHouse <= 12);
    assert.ok(norm[k].shadbalaRatio > 0);
    assert.ok(norm[k].effectiveStrengthScore >= 0 && norm[k].effectiveStrengthScore <= 100);
  }

  const band = evaluateTimeSensitivityBand(chart);
  assert.ok(['high', 'moderate', 'low'].includes(band.confidenceLevel));
  assert.ok(band.confidenceScore >= 0 && band.confidenceScore <= 100);

  // Force Lagna within 0.08 deg of a sign boundary to trigger boundary flag
  const boundaryChart = {
    ...chart,
    lagnaLon: 29.92,
    lagnaDegreeInRashi: 29.92,
  };
  const sensitiveBand = evaluateTimeSensitivityBand(boundaryChart);
  assert.equal(sensitiveBand.isSensitive, true);
  assert.ok(sensitiveBand.flags.length >= 1);

  const liveRp = calculateLiveKPRulingPlanets(new Date(2026, 5, 15, 10, 30), DELHI, chart);
  assert.ok(liveRp.rulingPlanets.lagnaNakshatraLord);
  assert.ok(liveRp.rulingPlanets.dayLord);
  assert.ok(liveRp.alignmentPct >= 0 && liveRp.alignmentPct <= 100);
});

test('Track D: Shastra weight calibration, conflict narrative, and intent-based Acharya QA', () => {
  withMockStorage(() => {
    resetShastraCalibration();
    for (let i = 0; i < 4; i++) {
      recordShastraCalibrationFeedback({
        systemId: 'kp',
        domain: 'career',
        matchedReality: true,
        profileId: 'p1',
      });
    }
    assert.equal(getPendingAccuracyFeedback().length, 4);
    const syncedIds = getPendingAccuracyFeedback().map((x) => x.id);
    markAccuracyFeedbackSynced(syncedIds);
    assert.equal(getPendingAccuracyFeedback().length, 0);

    const steady = getCalibratedShastraWeight('kp', 1.0, { timeConfidenceLevel: 'high' });
    const dampened = getCalibratedShastraWeight('kp', 1.0, { timeConfidenceLevel: 'low' });
    assert.equal(steady, 1, 'feedback is only a record and never changes a rule');
    assert.ok(dampened < steady, 'low time confidence dampens time-sensitive system');

    const conflict = buildShastraConflictNarrative([
      { id: 'dasha', labelHi: 'दशा', labelEn: 'Dasha', score0to100: 84, horizon: 'long' },
      { id: 'gochar', labelHi: 'गोचर', labelEn: 'Transit', score0to100: 38, horizon: 'short' },
    ]);
    assert.equal(conflict.hasConflict, true);
    assert.equal(conflict.spreadPts, 46);
    assert.ok(conflict.summaryEn.length > 20 && conflict.summaryHi.length > 20);

    // Intent-based Acharya Q&A with Hinglish & follow-up session memory
    const chart = calculateVedicKundali({ name: 'QA', birthDateStr: '1992-08-15', birthTimeStr: '08:15', city: DELHI });
    const dasha = calculateVimshottariDasha(
      { birthDateStr: '1992-08-15', birthTimeStr: '08:15', cityId: DELHI.id, cityNameHi: DELHI.nameHi, tzOffset: DELHI.tzOffset, isDefault: false },
      new Date(2026, 6, 1)
    );
    const yogasReport = analyzeKundaliYogas(chart);
    const doshReport = calculateKundaliDoshas(chart);
    const ashtakavargaReport = calculateAshtakavarga(chart);
    const panchang = calculateVedicPanchang(new Date(2026, 6, 1), DELHI);

    clearOfflineQaContext('session-test');
    const a1 = generateOfflineAcharyaQa({
      question: 'meri naukri aur promotion 2027 me kaisa rahega?',
      kundali: chart,
      dasha,
      yogasReport,
      doshReport,
      ashtakavargaReport,
      panchang,
      sessionKey: 'session-test',
    });
    assert.equal(a1.detectedIntent, 'career');
    assert.ok(a1.detectedTimeframeLabel);
    assert.ok(a1.directAnswerHi.length > 25);

    const a2 = generateOfflineAcharyaQa({
      question: 'iske liye upay kya kare?',
      kundali: chart,
      dasha,
      yogasReport,
      doshReport,
      ashtakavargaReport,
      panchang,
      sessionKey: 'session-test',
    });
    assert.equal(a2.detectedIntent, 'remedy');
    assert.equal(a2.usedConversationMemory, true);
  });
});

test('Track E: Pre-scan image quality gate, multi-frame averaging, and compact offlineCache', () => {
  // Construct uniform dark vs sharp checkerboard RGBA buffers
  const w = 32;
  const h = 32;
  const darkBuf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    darkBuf[i * 4] = 8;
    darkBuf[i * 4 + 1] = 8;
    darkBuf[i * 4 + 2] = 8;
    darkBuf[i * 4 + 3] = 255;
  }
  const darkGate = evaluatePreScanImageQuality(darkBuf, w, h, 'palm');
  assert.equal(darkGate.passed, false);
  assert.ok(darkGate.darkShadowRatio > 0.7);
  assert.ok(darkGate.issuesEn.length > 0 && darkGate.issuesHi.length > 0);

  const sharpBuf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const v = (x + y) % 2 === 0 ? 185 : 95;
      sharpBuf[idx] = v;
      sharpBuf[idx + 1] = v - 15;
      sharpBuf[idx + 2] = v - 25;
      sharpBuf[idx + 3] = 255;
    }
  }
  const sharpGate = evaluatePreScanImageQuality(sharpBuf, w, h, 'palm');
  assert.ok(sharpGate.qualityScore > darkGate.qualityScore);
  assert.equal(sharpGate.passed, true);

  // Multi-frame averaging
  const palmA = {
    isValidHand: true,
    imageQualityScore: 70,
    qualityNote: 'ok',
    detectedSide: 'right' as const,
    tiltCorrectedDeg: 2,
    handShapeSummary: 'earth',
    headline: 'A',
    overallSummary: 'S',
    majorLines: [{ key: 'life' as const, nameHi: 'जीवन', nameEn: 'Life', appearance: 'deep', strength: 60, interpretation: 'ok' }],
    mounts: [],
    specialMarks: [],
    secondaryInsights: {
      mercuryLineStrength: 60,
      travelLinesStrength: 50,
      relationshipLinesStrength: 70,
      moneyTriangle: { present: false, strength: 40, label: 'M', detail: 'D' },
      secondaryNotes: [],
      phalanxSummary: '',
      thumbSummary: '',
    },
    goodHighlights: [],
    watchOuts: [],
    practicalRemedies: [],
    kundaliCorrelation: '',
    lineMappings: {} as never,
    disclaimer: '',
  };
  const palmB = {
    ...palmA,
    imageQualityScore: 86,
    majorLines: [{ ...palmA.majorLines[0], strength: 80 }],
  };
  const palmAvg = averagePalmPhotoAnalyses([palmA, palmB]);
  assert.equal(palmAvg.multiFrameCount, 2);
  assert.equal(palmAvg.majorLines[0].strength, 70);

  const thumbAvg = averageAngoothaResults([
    { imageQualityScore: 60, yavaScore: 50, ridgeDensityScore: 70, patternConfidence: 60, coreDeltaRidgeCount: 10, willpowerPct: 50, logicPct: 50, isValidThumb: true } as never,
    { imageQualityScore: 80, yavaScore: 70, ridgeDensityScore: 90, patternConfidence: 80, coreDeltaRidgeCount: 14, willpowerPct: 60, logicPct: 40, isValidThumb: true } as never,
  ]);
  assert.equal(thumbAvg.multiFrameCount, 2);
  assert.equal(thumbAvg.yavaScore, 60);

  const faceAvg = averageSamudrikaResults([
    { imageQualityScore: 70, overallHarmonyScore: 64, facial: { symmetryScore: 68, goldenRatioScore: 70, triBhag: { balanceScore: 66 } }, body: { postureScore: 72 }, isValidSubject: true } as never,
    { imageQualityScore: 82, overallHarmonyScore: 76, facial: { symmetryScore: 80, goldenRatioScore: 82, triBhag: { balanceScore: 74 } }, body: { postureScore: 84 }, isValidSubject: true } as never,
  ]);
  assert.equal(faceAvg.multiFrameCount, 2);
  assert.equal(faceAvg.overallHarmonyScore, 70);

  withMockStorage(() => {
    clearOfflineCache();
    writeOfflineEntry('panchang_wisdom', 'test-day', { title: 'Shubh', ok: true }, 'local');
    const hit = readOfflineEntry<{ title: string }>('panchang_wisdom', 'test-day');
    assert.equal(hit?.data.title, 'Shubh');
    assert.equal(getOfflineCacheStats().totalItems, 1);
  });
});

test('Track F: Ingress sweep LRU caching & off-thread PDF byte assembly output', () => {
  clearIngressSweepCache();
  const anchorDate = new Date(2026, 6, 1, 12, 0, 0);
  const opts = { anchorDate, horizonDays: 30 as const, natalMoonRashiIndex: 3, natalLagnaRashiIndex: 0 };
  const key = buildIngressCacheKey(opts);
  assert.ok(key.includes('h30'));
  const first = computeUpcomingPlanetaryIngresses(opts);
  const second = computeUpcomingPlanetaryIngresses(opts);
  assert.equal(first, second, 'second sweep returns memoized reference cleanly');

  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
  const pctUpdates: number[] = [];
  const pdfBytes = buildMultiPageA4PdfBytes(
    [{ jpegBytes: fakeJpeg, width: 100, height: 140 }],
    { title: 'Test AstroPI Dossier' },
    (pct) => pctUpdates.push(pct)
  );
  const header = new TextDecoder().decode(pdfBytes.slice(0, 8));
  const tail = new TextDecoder().decode(pdfBytes.slice(-8));
  assert.ok(header.startsWith('%PDF-1.4'));
  assert.ok(tail.includes('%%EOF'));
  assert.equal(pctUpdates[pctUpdates.length - 1], 100);
});

test('KP day lord changes at local sunrise, not midnight', () => {
  // कृष्णमूर्ति का अपना उदाहरण (KP रीडर 1): 1-1-1966, सुबह 3 बजे, 30 उत्तर 80 पूर्व; सूर्योदय से पहले, इसलिए शुक्रवार
  assert.equal(hinduWeekday(Date.UTC(1965, 11, 31, 21, 30), { lat: 30, lon: 80, tzOffset: 5.5 }), 5);
  assert.equal(hinduWeekday(Date.UTC(1966, 0, 1, 2, 30), { lat: 30, lon: 80, tzOffset: 5.5 }), 6);
  const at = (h: number) => calculateLiveKPRulingPlanets(new Date(Date.UTC(2026, 5, 14, 24 + h - 6, 30)), DELHI).rulingPlanets.dayLord.key;
  assert.equal(at(3), 'sun');
  assert.equal(at(10), 'moon');
  const born = (t: string) => calculateKPAstrology(calculateVedicKundali({ name: 'x', city: DELHI, birthDateStr: '1990-05-15', birthTimeStr: t })).rulingPlanets.dayLord.key;
  assert.equal(born('03:00'), 'moon');
  assert.equal(born('08:15'), 'mars');
});

test('KP horary reproduces the printed example: number 145, 23-7-1970, 22:31, 22N54 88E25 (KP Reader 3, pp. 368-370)', () => {
  const city = { ...DELHI, lat: 22 + 54 / 60, lon: 88 + 25 / 60 };
  const r = evaluateKPHorarySeed(145, city, new Date(Date.UTC(1970, 6, 23, 17, 1)), 'career');
  assert.ok(Math.abs(r.horaryLon - (180 + 29 + 26 / 60 + 40 / 3600)) < 0.001);
  // किताब की तालिका: ग्रह, नक्षत्र स्वामी, उप स्वामी
  const table = { sun: 'saturn mercury', moon: 'saturn rahu', mars: 'saturn venus', mercury: 'mercury rahu', jupiter: 'mars venus', venus: 'venus rahu', saturn: 'sun moon', rahu: 'rahu saturn', ketu: 'ketu saturn' };
  for (const [k, want] of Object.entries(table)) {
    const s = getExactKPSubLords(r.planetLon[k as 'sun']);
    assert.equal(`${s.nakshatraLord} ${s.subLord}`, want, k);
  }
  const xi = getExactKPSubLords(r.cusps[10]);
  assert.equal(`${xi.nakshatraLord} ${xi.subLord}`, 'sun mercury');
  assert.deepEqual([...r.rulingPlanets].sort(), ['jupiter', 'mercury', 'saturn']);
  assert.equal(r.judged.find((j) => j.house === 11)!.answer, 'yes');
  assert.equal(r.answer, 'yes');
});

test('KP horary: cusps start at the number and stay in order; every question can give every answer', () => {
  const qs: KPQuestion[] = ['general', 'career', 'wealth', 'marriage', 'property', 'health', 'travel'];
  for (const [qi, q] of qs.entries()) {
    const seen = new Set<string>();
    for (let n = 1; n <= 249; n += 4) {
      const r = evaluateKPHorarySeed(n, DELHI, new Date(Date.UTC(2026, n % 12, 1 + (n % 27), (n + qi) % 24)), q);
      seen.add(r.answer);
      let turn = 0;
      for (let i = 0; i < 12; i++) turn += (r.cusps[(i + 1) % 12] - r.cusps[i] + 360) % 360;
      assert.ok(Math.abs(turn - 360) < 0.01, `${n}: ${turn}`);
    }
    assert.equal(seen.size, 3, q);
  }
});
