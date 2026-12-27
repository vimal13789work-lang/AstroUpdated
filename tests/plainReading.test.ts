import { isHidden } from '../src/data/unverifiedFeatures';
import test from 'node:test';
import assert from 'node:assert/strict';

import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateVedicKundali, calculateKundaliDoshas } from '../src/lib/vedicKundali';
import { calculateVedicPanchang, inspectMomentOfDay, calculateChandraGochar } from '../src/lib/vedicPanchang';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { analyzePitraDosh } from '../src/lib/pitraDoshAnalysis';
import { calculateAshtakootaMilan } from '../src/lib/ashtakootaMilan';
import { calculateNakshatraQuickMilan } from '../src/lib/nakshatraQuickMilan';
import { generateLifeEventsPrediction } from '../src/lib/lifeEventsPrediction';
import { calculateVarshaphal } from '../src/lib/varshaphalAndPrashna';
import { evaluateKundaliGocharTiming } from '../src/lib/kundaliTimingEngine';
import { computeUpcomingPlanetaryIngresses } from '../src/lib/planetaryIngress';
import { evaluateGrahanCatalog, scanVakriRetrogradeWindows } from '../src/lib/grahanAndVakri';
import { buildFullAntardashaTimeline } from '../src/lib/dashaTransitionEngine';
import { buildCosmicAlignmentSummary } from '../src/lib/cosmicAlignment';
import { calculateFullShadbala } from '../src/lib/advancedParashariEngine';
import { calculateJaiminiProfile as jaiminiSuite } from '../src/lib/kundaliDeepSuiteEngine';
import { calculateJaiminiProfile } from '../src/lib/jaiminiSutramEngine';
import { calculateCouplePowerDominanceReport, calculateKundaliGrahaPowerReport } from '../src/lib/grahaPowerAndDominance';
import { computeNatalBehaviourProfile, calculateDailyBehaviourPulse } from '../src/lib/vedicBehaviour';
import { planBestUpcomingMuhurats } from '../src/lib/muhuratPlanner';
import { VARGA_CHART_LIST, computeVargaChart } from '../src/lib/vargaAndChalit';
import { buildKundaliSectionDeepAnalysis, type KundaliDeepSectionId } from '../src/lib/kundaliDeepAnalysis';
import {
  analyzeHastarekha,
  buildNandiNadiReport,
  calculateDetailedNameAnalysis,
  calculateGanitiyaNumerology,
  calculateLoShuGrid,
  calculatePersonalCycle,
  checkVibrationCompatibility,
  getRecommendedPalmSelection,
} from '../src/lib/bhavishyaVidyaEngine';
import {
  auditKarmicDebtsAndSoulContract,
  buildEightCrisisResolutions,
  buildLiveTriClockPilot,
  buildTripleConvergence12MonthTimeline,
  evaluateGrandConsensusDecisions,
  resolveMultiOracleDiscrepancies,
} from '../src/lib/bhavishyaMultiReportEngine';
import { calculateKPAstrology } from '../src/lib/kpAstrologyEngine';
import { calculateAyurJyotish } from '../src/lib/ayurJyotishEngine';
import { buildLalKitabDeepSuite } from '../src/lib/lalKitabDeepEngine';
import { buildPanchapakshiSchedule } from '../src/lib/panchapakshi';
import { computeDailyRealTimeSync } from '../src/lib/bhavishyaDeepEngines';
import { calculateVedicGhatiClock } from '../src/lib/vedicGhatiClock';
import { DREAM_SYMBOLS } from '../src/lib/swapnaShastra';
import { VASTU_SECTORS } from '../src/lib/vastuShastra';
import { buildComprehensiveDashaAnalysis } from '../src/lib/vedicDashaPsychology';
import { evaluateAntardashaTransitionAlert } from '../src/lib/antardashaTransitionAlert';
import { buildDashaTransitOverlay } from '../src/lib/dashaForecastRemedies';
import { buildMonthlyCosmicTrend } from '../src/lib/monthlyCosmicTrend';
import { buildCosmicTransitMapData } from '../src/lib/cosmicTransitMap';
import { findMultiPersonMuhurats } from '../src/lib/multiPersonMuhurat';
import { buildMonthlyMuhuratSearchData } from '../src/lib/vedicMuhuratCalendar';
import {
  attachMilanPlain,
  attachTimingPlain,
  attachVarshaphalPlain,
  plainDreamSymbol,
  plainVastuSector,
  type PlainReading,
} from '../src/lib/plainReading';

import { collectKundaliPlainItems } from '../src/lib/plainReport';
import { computeDailyRashifal } from '../src/lib/dailyRashifal';
import {
  buildOfflineAstronomyFact,
  buildOfflineKundaliReading,
  buildOfflinePanchangWisdom,
  buildOfflineVedicInsight,
  buildOfflineVedicMantra,
} from '../src/lib/offlineContentGenerators';
import { generateOfflineAcharyaQa } from '../src/lib/offlineClientEngine';
import { analyzeLagnaFunctionalNature } from '../src/lib/advancedParashariEngine';
import { buildLagnaGemstoneAndRudrakshaSummary } from '../src/lib/kundaliFullPdfExtraPages';
import { buildDailyPanchangShareText } from '../src/lib/panchangShareFormatter';
import { plainDream, plainGemstone, plainPanchangDay, plainRudraksha } from '../src/lib/plainReading';
import { readAiPlain } from '../server/app';

import { gocharAny, grahanFal, munthaFal } from '../src/lib/bookRules';
import { plainShareLines, autoPlain, attachDoshPlain, attachYogaPlain, attachConsensusPlain, withPlain } from '../src/lib/plainReading';
import { buildCombinedVerdict } from '../src/lib/combinedVerdict';
import { loadBodyScans } from '../src/lib/bodyScans';
import { saveHandPhotoReading } from '../src/lib/handPhotoEngine';
import { buildBodyChart } from '../src/lib/bodyChartEngine';
import { getRecommendedSamudrika, getRecommendedThumbPattern } from '../src/lib/bhavishyaVidyaEngine';
import { SHASTRAS, buildShastraReadings, shastraReports } from '../src/lib/shastraHub';
import { buildReverseChart, hasReverseInput } from '../src/lib/reverseChart';
import { buildRashiPsychology } from '../src/lib/rashiPsychology';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const NOW = new Date(2026, 11, 22, 12, 0, 0);
const BIRTHS = [
  ['1990-05-14', '06:20'],
  ['1985-11-02', '23:45'],
  ['2001-08-19', '13:05'],
] as const;

/** Words an ordinary reader would not know. Quoted yoga names are allowed. */
const JARGON = /लग्न|(?<![\p{L}\p{M}])भाव(?![\p{L}\p{M}])|गोचर|अन्तर्दशा|महादशा|अष्टकवर्ग|षड्बल|बिंदु|दृष्टि|undefined|NaN|\[object/u;

function check(label: string, r: PlainReading | undefined, strict = true) {
  assert.ok(r, `${label}: plain meaning missing`);
  for (const [k, v] of Object.entries(r)) {
    if (k === 'auto') continue;
    // असर और सलाह तभी जब ग्रंथ में हो: दोनों भाषाओं में साथ खाली या साथ भरे
    const pair = k.startsWith('effect') ? [r.effectHi, r.effectEn] : k.startsWith('action') ? [r.actionHi, r.actionEn] : null;
    if (pair && pair.every((x) => x === '')) continue;
    assert.ok(typeof v === 'string' && v.trim().length > 3, `${label}.${k} is empty`);
    assert.ok(!/undefined|NaN|\[object/.test(v), `${label}.${k}: ${v}`);
  }
  if (strict) {
    const own = `${r.meaningHi} ${r.effectHi}`.replace(/‘[^’]*योग[^’]*’/g, '');
    assert.ok(!JARGON.test(own), `${label} still has jargon: ${own}`);
  }
}

test('Every engine returns its own everyday-language meaning', () => {
  const people = BIRTHS.map(([d, t], i) =>
    calculateVedicKundali({ name: `P${i + 1}`, birthDateStr: d, birthTimeStr: t, city: DELHI })
  );
  const panchang = calculateVedicPanchang(NOW, DELHI);
  const transit = calculateVedicKundali({ name: 'now', birthDateStr: '2026-12-22', birthTimeStr: '12:00', city: DELHI });

  panchang.limbs.forEach((l) => check(`limb ${l.key}`, l.plain));
  for (let m = 0; m < 1440; m += 90) check(`moment ${m}`, inspectMomentOfDay(panchang, m).plain);
  calculateVedicGhatiClock(panchang, 700).allMuhurats.forEach((m) => check('ghati', m.plain));
  assert.ok(calculateVedicGhatiClock(panchang, 700).activeMuhurat.plain);
  DREAM_SYMBOLS.forEach((s) => check(`dream ${s.id}`, plainDreamSymbol(s)));
  VASTU_SECTORS.forEach((s) => check(`vastu ${s.id}`, plainVastuSector(s)));
  buildMonthlyMuhuratSearchData(2027, 1, DELHI).allEntries.forEach((e) => check('muhurat', e.plain));

  people.forEach((k, i) => {
    const [d, t] = BIRTHS[i];
    const other = BIRTHS[(i + 1) % 3];
    const dasha = calculateVimshottariDasha({ ...k, cityId: DELHI.id, cityNameHi: DELHI.nameHi, tzOffset: DELHI.tzOffset } as never, NOW);
    const av = calculateAshtakavarga(k);
    const doshReport = calculateKundaliDoshas(k);
    const yogasReport = analyzeKundaliYogas(k);
    doshReport.items.forEach((x) => check(`dosh ${x.id}`, x.plain));
    yogasReport.yogas.forEach((x) => check(`yoga ${x.id}`, x.plain));
    check('pitra', analyzePitraDosh(k).plain);

    const milan = calculateAshtakootaMilan(
      { name: 'A', birthDateStr: d, birthTimeStr: t, city: DELHI },
      { name: 'B', birthDateStr: other[0], birthTimeStr: other[1], city: DELHI }
    );
    milan.kootas.forEach((x) => check(`koota ${x.id}`, x.plain));
    check('manglik', milan.manglikComparison.plain);
    const quick = calculateNakshatraQuickMilan({ nakshatraIndex: i * 5, pada: 1 }, { nakshatraIndex: i * 7 + 2, pada: 3 });
    check('quick milan', quick.plain);
    quick.doshas.forEach((x) => check(`guna dosha ${x.id}`, x.plain));

    const life = generateLifeEventsPrediction(k, dasha, NOW);
    life.turningPoints.forEach((x) => check(`event ${x.id}`, x.plain));
    life.sensitiveYogas.forEach((x) => check(`sensitive ${x.id}`, x.plain));
    check('spouse', life.spouseProfile.plain);
    check('varshaphal', calculateVarshaphal(k, 2026, DELHI, NOW).plain);

    for (const activityId of ['purchase_flat', 'career_growth', 'finance_risk'] as const) {
      check(
        `timing ${activityId}`,
        evaluateKundaliGocharTiming({ nativeChart: k, panchang, selectedDate: NOW, city: DELHI, activityId, horizon: 'week' }).plain
      );
    }
    computeUpcomingPlanetaryIngresses({ anchorDate: NOW, horizonDays: 180, natalMoonRashiIndex: i * 3, natalLagnaRashiIndex: k.lagnaRashiIndex })
      .ingresses.forEach((x) => check(`ingress ${x.id}`, x.plain));
    evaluateGrahanCatalog(NOW, DELHI, k).forEach((x) => check(`grahan ${x.id}`, x.plain));
    scanVakriRetrogradeWindows(NOW, DELHI, k).forEach((x) => check(`vakri ${x.id}`, x.plain));

    buildFullAntardashaTimeline({ kundali: k, maha: dasha.activeMahadasha, referenceDate: NOW }).forEach((row) => {
      check(`antar ${row.id}`, row.plain);
      row.pratyantardashas.forEach((p) => check(`pratyantar ${p.id}`, p.plain));
      if (row.transitionFromPrev) check('shift', row.transitionFromPrev.plain);
    });
    check('dasha', buildComprehensiveDashaAnalysis(dasha, k).plain);
    const alert = evaluateAntardashaTransitionAlert(dasha, new Date(dasha.activeAntardasha.endDate.getTime() - 3 * 86400000), k);
    if (alert) check('alert', alert.plain);
    check('overlay', buildDashaTransitOverlay(k, transit, dasha.activeMahadasha.planet.key, dasha.activeAntardasha.planet.key, NOW).plain);
    check('monthly', buildMonthlyCosmicTrend(NOW, DELHI, k).plain);
    const map = buildCosmicTransitMapData({ selectedDate: NOW, city: DELHI, kundali: k, anchorMode: 'lagna', ashtakavargaReport: av });
    map.ingresses.forEach((x) => check('map ingress', x.plain));
    map.natalTriggers.forEach((x) => check('map trigger', x.plain));

    check('alignment', buildCosmicAlignmentSummary(panchang, calculateChandraGochar(NOW, DELHI, 720), 720, k).plain, false);
    calculateFullShadbala(k).rankedList.forEach((x) => check(`strength ${x.key}`, x.plain));
    check('jaimini', jaiminiSuite(k).plain);
    const power = calculateKundaliGrahaPowerReport(k);
    check('power', power.plain);
    power.planetProfiles.forEach((x) => check('power planet', x.plain));
    power.multiPlanetHouses.forEach((x) => check('power house', x.plain));
    check('couple', calculateCouplePowerDominanceReport(k, people[(i + 1) % 3]).plain);
    check('nature', computeNatalBehaviourProfile(k).plain);
    check('pulse', calculateDailyBehaviourPulse(panchang, k, dasha).plain, false);
    planBestUpcomingMuhurats({ startDate: NOW, city: DELHI, kundali: k, category: 'vyapar' }).forEach((x) => check('planner', x.plain));
    VARGA_CHART_LIST.forEach((v) => check(`varga ${v.id}`, computeVargaChart(k, v.id).plain));
    findMultiPersonMuhurats({
      startDate: NOW,
      city: DELHI,
      category: 'griha-pravesh',
      horizonDays: 120,
      participants: [{ id: 'a', name: 'A', janmaNakshatraIndex: i * 4, janmaRashiIndex: i * 2 }],
    }).forEach((x) => check('ranked', x.plain));

    const sections: KundaliDeepSectionId[] = [
      'overview', 'lagna-main', 'rashi-chakra', 'graha-sthiti', 'ashtakavarga', 'remedies-dashboard', 'kundali-yogas',
      'dosh-analysis', 'graha-nakshatra-remedies', 'dosh-remedies', 'gochar-timeline', 'vimshottari-dasha', 'kundali-milan',
      'panchang-compatibility',
    ];
    sections.forEach((id) =>
      check(
        `section ${id}`,
        buildKundaliSectionDeepAnalysis(id, { kundali: k, transitKundali: transit, doshReport, yogasReport, ashtakavargaReport: av, dasha }).plain
      )
    );

    check('name', calculateDetailedNameAnalysis('Vimal', 'chaldean', 5, 7).plain);
    check('loshu', calculateLoShuGrid(d).plain);
    check('cycle', calculatePersonalCycle(d, NOW).plain);
    check('vibration', checkVibrationCompatibility('9876', 5, 7).plain);

    const numerology = calculateGanitiyaNumerology(d, 'Vimal', 2026);
    const nandiNadi = buildNandiNadiReport(k);
    nandiNadi.kandams.forEach((x) => check('kandam', x.plain));
    const kpReport = calculateKPAstrology(k, NOW);
    const ayurJyotish = calculateAyurJyotish(k);
    const lalKitabSuite = buildLalKitabDeepSuite(k, av, NOW);
    const hastarekha = analyzeHastarekha(getRecommendedPalmSelection(k));
    const swaraSync = computeDailyRealTimeSync(720, panchang);
    const pakshiSchedule = buildPanchapakshiSchedule({ panchang, janmaNakshatraIndex: i * 4, birthIsShukla: true, nowMinutes: 720 });

    evaluateGrandConsensusDecisions({
      kundali: k, dasha, ashtakavargaReport: av, kpReport, lalKitabSuite, nandiNadi, numerology, pakshiSchedule, activeNostril: 'right', swaraSync,
    }).forEach((x) => check(`consensus ${x.id}`, x.plain));
    const gap = resolveMultiOracleDiscrepancies({
      kundali: k, dasha, ashtakavargaReport: av, kpReport, lalKitabSuite, hastarekha: hastarekha as never, ayurJyotish, pakshiSchedule, swaraSync,
    });
    check('discrepancy', gap.plain);
    gap.resolutions.forEach((x) => check('resolution', x.plain));
    buildTripleConvergence12MonthTimeline({
      kundali: k, ashtakavargaReport: av, birthDateStr: d, birthTimeStr: t, birthCity: DELHI, startDate: NOW, numerology, lalKitabSuite,
    }).forEach((x) => check('month', x.plain));
    check('karmic', auditKarmicDebtsAndSoulContract({ kundali: k, lalKitabSuite, jaiminiReport: calculateJaiminiProfile(k), hastarekha: hastarekha as never }).plain);
    buildLiveTriClockPilot({ pakshiSchedule, sunriseMinutes: panchang.sunriseMinutes }).slots.forEach((x) => check('triclock', x.plain));
    buildEightCrisisResolutions({ kundali: k, ashtakavargaReport: av, lalKitabSuite, kpReport, ayurJyotish }).forEach((x) => check(`crisis ${x.id}`, x.plain));

    if (process.env.SHOW_PLAIN && i === 0) {
      console.log(JSON.stringify({
        varsha: calculateVarshaphal(k, 2026, DELHI, NOW).plain, power: power.plain, life: life.turningPoints[0].plain,
        dosh: doshReport.items.map((x) => x.plain?.meaningHi), koota: milan.kootas.map((x) => x.plain?.meaningHi),
        overlay: buildDashaTransitOverlay(k, transit, dasha.activeMahadasha.planet.key, dasha.activeAntardasha.planet.key, NOW).plain,
      }, null, 1));
    }
  });
});

test('Advice with no book behind it does not come back on open pages', () => {
  const p = setup(0);
  const own = /कसरत|शॉर्टकट|मोबाइल|दो बार जाँच|मन थोड़ा भटक|फ़िज़ूल खर्च|दस तक गिनें/;
  const year = calculateVarshaphal(p.kundali, 2026, DELHI, NOW).plain!;
  const dasha = buildComprehensiveDashaAnalysis(p.dasha, p.kundali).plain!;
  const yogas = p.yogasReport.yogas.map((y) => y.plain!);
  for (const r of [year, dasha, ...yogas]) {
    assert.equal(r.actionHi, '');
    assert.ok(!own.test(r.meaningHi + r.effectHi));
  }
  assert.ok(year.effectHi.startsWith(munthaFal(calculateVarshaphal(p.kundali, 2026, DELHI, NOW).muntha.houseInVarsha).hi));
  assert.deepEqual(plainShareLines({ ...year, effectHi: '', actionHi: '' }), ['', 'आसान भाषा में:', year.meaningHi]);
});

test('Eclipse results are from the birth sign and only when the eclipse is seen', () => {
  for (const g of evaluateGrahanCatalog(NOW, DELHI, setup(0).kundali)) {
    if (g.daysUntil < 0) continue;
    if (!g.sutakApplicable) assert.equal(g.plain!.tone, 'mixed');
    else assert.equal(g.plain!.effectHi, grahanFal(g.natalHouseFromMoon).hi);
  }
  assert.equal(gocharAny('rahu', 3).tone, 'good');
  assert.equal(gocharAny('rahu', 8).tone, 'care');
  assert.equal(gocharAny('ketu', 6).hi, gocharAny('saturn', 6).hi);
});

test('When an engine result changes, the everyday meaning changes with it', () => {
  const [d, t] = BIRTHS[0];
  const k = calculateVedicKundali({ name: 'P', birthDateStr: d, birthTimeStr: t, city: DELHI });
  const year = calculateVarshaphal(k, 2026, DELHI, NOW);
  const high = attachVarshaphalPlain({ ...year, yearlyRatingScore: 88 }).plain;
  const low = attachVarshaphalPlain({ ...year, yearlyRatingScore: 30 }).plain;
  assert.equal(high?.tone, 'good');
  assert.equal(low?.tone, 'care');
  assert.notEqual(high?.meaningHi, low?.meaningHi);

  const timing = evaluateKundaliGocharTiming({
    nativeChart: k, panchang: calculateVedicPanchang(NOW, DELHI), selectedDate: NOW, city: DELHI, activityId: 'purchase_flat', horizon: 'week',
  });
  assert.notEqual(
    attachTimingPlain({ ...timing, verdict: 'favorable' }).plain?.meaningHi,
    attachTimingPlain({ ...timing, verdict: 'cautious' }).plain?.meaningHi
  );

  const milan = calculateAshtakootaMilan(
    { name: 'A', birthDateStr: d, birthTimeStr: t, city: DELHI },
    { name: 'B', birthDateStr: BIRTHS[1][0], birthTimeStr: BIRTHS[1][1], city: DELHI }
  );
  const base = milan.kootas[7];
  const full = attachMilanPlain({ ...milan, kootas: [{ ...base, status: 'uttam', obtained: 8 }] }).kootas[0].plain;
  const none = attachMilanPlain({ ...milan, kootas: [{ ...base, status: 'dosh', obtained: 0 }] }).kootas[0].plain;
  assert.equal(full?.tone, 'good');
  assert.equal(none?.tone, 'care');
});

test('Nature reading follows the chart element instead of always falling back to earth', () => {
  const styles = new Set<string>();
  for (const day of ['01', '04', '07', '09', '12', '14', '17', '20', '23', '26']) {
    const k = calculateVedicKundali({ name: 'N', birthDateStr: `1990-05-${day}`, birthTimeStr: '06:20', city: DELHI });
    styles.add(computeNatalBehaviourProfile(k).cognitiveStyleHi);
  }
  assert.equal(styles.size, 4);
});

test('PDF, share, gemstone and AI answers carry the everyday meaning too', () => {
  const panchang = calculateVedicPanchang(NOW, DELHI);
  check('day', plainPanchangDay(panchang));
  assert.ok(buildDailyPanchangShareText(panchang, 720).includes('आसान भाषा में'));
  assert.ok(buildDailyPanchangShareText(panchang, 720, 'en').includes('In simple words'));
  for (let i = 0; i < 12; i++) check(`rashifal ${i}`, computeDailyRashifal(panchang, i).plain);
  check('wisdom', buildOfflinePanchangWisdom(panchang).plain);
  check('insight', buildOfflineVedicInsight(panchang, 'nakshatra').plain);
  check('mantra', buildOfflineVedicMantra(panchang, 'vara').plain);
  (['solstice', 'equinox', 'eclipse', 'ayanamsa'] as const).forEach((t) => check(t, buildOfflineAstronomyFact(panchang, t).plain));
  check('dream', plainDream([]));
  for (const [d, t] of BIRTHS) {
    const k = calculateVedicKundali({ name: 'P', birthDateStr: d, birthTimeStr: t, city: DELHI });
    const dasha = calculateVimshottariDasha({ ...k, cityId: DELHI.id, cityNameHi: DELHI.nameHi, tzOffset: DELHI.tzOffset } as never, NOW);
    const doshReport = calculateKundaliDoshas(k);
    const yogasReport = analyzeKundaliYogas(k);
    const items = collectKundaliPlainItems({ kundali: k, dasha, doshReport, yogasReport, date: NOW });
    assert.ok(items.length >= 3 && items.length <= 18, `items ${items.length}`);
    items.forEach((x) => check(`report ${x.id}`, x.reading));
    check('offline reading', buildOfflineKundaliReading(k).plain);
    check('qa', generateOfflineAcharyaQa({ question: 'नौकरी', kundali: k, dasha, yogasReport, doshReport, ashtakavargaReport: calculateAshtakavarga(k), panchang }).plain);
    const slots = buildLagnaGemstoneAndRudrakshaSummary(k, analyzeLagnaFunctionalNature(k));
    slots.forEach((g) => assert.equal(plainGemstone(g.planetKey, slots).tone, g.tone === 'avoid' ? 'care' : 'good'));
    check('rudraksha', plainRudraksha('sun'));
  }
});

test('AI meaning is used only when complete', () => {
  assert.equal(readAiPlain({}), undefined);
  assert.equal(readAiPlain({ plain: { tone: 'good', meaning: 'अ', effect: '', action: 'ब' } }), undefined);
  const r = readAiPlain({ plain: { tone: 'weird', meaning: ' मतलब ', effect: 'असर', action: 'करें' } });
  assert.equal(r?.tone, 'mixed');
  assert.equal(r?.meaningHi, 'मतलब');
});

const setup = (i: number) => {
  const [d, t] = BIRTHS[i];
  const kundali = calculateVedicKundali({ name: 'P', birthDateStr: d, birthTimeStr: t, city: DELHI });
  return {
    kundali,
    transitKundali: calculateVedicKundali({ name: '', birthDateStr: '2026-12-22', birthTimeStr: '12:00', city: DELHI }),
    ashtakavargaReport: calculateAshtakavarga(kundali),
    doshReport: calculateKundaliDoshas(kundali),
    yogasReport: analyzeKundaliYogas(kundali),
    dasha: calculateVimshottariDasha({ ...kundali, cityId: DELHI.id, cityNameHi: DELHI.nameHi, tzOffset: DELHI.tzOffset } as never, NOW),
    date: NOW,
  };
};

test('A brand-new kind of result gets a meaning with nothing written by hand', () => {
  const p = setup(0);
  const yoga = { ...p.yogasReport.yogas[0], id: 'some-new-yoga', nameHi: 'नया योग', nature: 'challenging' as const, present: true, plain: undefined };
  const yr = withPlain(attachYogaPlain, { ...p.yogasReport, yogas: [yoga] } as never) as typeof p.yogasReport;
  const y = yr.yogas[0].plain;
  check('new yoga', y, false);
  assert.equal(y?.tone, 'care');
  assert.ok(y?.auto?.text, 'technical text is kept so clearer wording can be fetched');
  const dosh = { ...p.doshReport.items[0], id: 'new-dosh' as never, nameHi: 'नया दोष', present: true, severity: 'high' as never, plain: undefined };
  check('new dosh', withPlain(attachDoshPlain, { ...p.doshReport, items: [dosh] } as never as typeof p.doshReport).items[0].plain, false);
  const vote = { id: 'new-decision', titleHi: 'नई दुकान खोलना', titleEn: 'Opening a shop', verdictTier: 'strong_go', totalEngines: 7, agreeCount: 5, mixedCount: 1, cautionCount: 1 };
  const [v] = withPlain(attachConsensusPlain, [vote] as never) as unknown as { plain: PlainReading }[];
  assert.ok(v.plain.meaningHi.includes('नई दुकान खोलना'));
  check('any object', autoPlain({ nameHi: 'कुछ नया', score: 82, houseNumber: 10, summaryHi: 'टेक्निकल पाठ' }));
  assert.equal(autoPlain({ score: 20 }).tone, 'care');
});

test('Technical result survives even if wording fails, and list gaps are filled', () => {
  const out = withPlain(() => { throw new Error('x'); }, { nameHi: 'क', score: 75 } as { nameHi: string; score: number; plain?: PlainReading });
  assert.equal(out.score, 75);
  assert.equal(out.plain?.tone, 'good');
  const list = withPlain((o: { rows: { nameHi: string; plain?: PlainReading }[] }) => { o.rows[0].plain = autoPlain(o.rows[0]); }, { rows: [{ nameHi: 'क' }, { nameHi: 'ख' }] as { nameHi: string; plain?: PlainReading }[] });
  assert.ok(list.rows[1].plain);
});

test('Combined verdict joins the engines and moves when any of them moves', () => {
  for (const i of [0, 1, 2]) {
    const v = buildCombinedVerdict(setup(i));
    check('combined', v.plain);
    assert.equal(v.areas.length, 6);
    v.areas.forEach((a) => {
      check(`area ${a.id}`, a.plain);
      assert.ok(a.evidence.length >= 5);
      assert.ok(a.score >= 0 && a.score <= 100);
    });
    if (process.env.SHOW_PLAIN) console.log(v.score, v.areas.map((a) => `${a.id}:${a.score}`).join(' '), v.plain.effectHi);
  }
  const p = setup(0);
  const lift = (n: number) => ({ ...p.ashtakavargaReport, houses: p.ashtakavargaReport.houses.map((h) => ({ ...h, savBindus: n })) });
  const strong = buildCombinedVerdict({ ...p, ashtakavargaReport: lift(38) });
  const weak = buildCombinedVerdict({ ...p, ashtakavargaReport: lift(18) });
  assert.ok(strong.score > weak.score);
  const base = (v: typeof strong) => v.areas[0].evidence.find((e) => e.id === 'base')!;
  assert.equal(base(strong).tone, 'good');
  assert.equal(base(weak).tone, 'care');
  assert.ok(strong.areas[0].score > weak.areas[0].score);
});

test('Rashi psychology differs from chart to chart', () => {
  const r = [0, 1, 2].map((i) => buildRashiPsychology(setup(i).kundali));
  r.forEach((x) => check('rashi psychology', x.plain));
  assert.equal(new Set(r.map((x) => x.traits.map((t) => t.score).join())).size, 3);
});

test('PDF summary agrees with the screen and never repeats a line', () => {
  for (const i of [0, 1, 2]) {
    const p = setup(i);
    const items = collectKundaliPlainItems(p);
    const screen = buildCombinedVerdict(p);
    // मिला-जुला अंक छिपा हो तो PDF में भी नहीं
    assert.equal(items.find((x) => x.id === 'combined')?.reading.meaningHi, isHidden('all-shastra') ? undefined : screen.plain.meaningHi);
    if (isHidden('all-shastra')) assert.ok(!items.some((x) => x.id.startsWith('area-')));
    else screen.areas.forEach((a) => assert.deepEqual(items.find((x) => x.id === `area-${a.id}`)?.reading, a.plain));
    const whole = items.map((x) => `${x.titleHi}|${x.reading.meaningHi}|${x.reading.effectHi}`);
    assert.equal(new Set(whole).size, whole.length, 'same result shown twice');
  }
});

test('A real palm or thumb scan is a separate opinion of one person, and a guess is never shown', () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  try {
    const line = (key: string, strength: number) => ({ key, nameHi: key, nameEn: key, appearance: '', strength, interpretation: '' });
    const all = ['life', 'head', 'heart', 'fate', 'sun', 'thumb', 'fingers'];
    const palm = (s: number, clear = all) => ({ isValidHand: true, majorLines: ['life', 'head', 'heart', 'fate', 'sun'].map((k) => line(k, s)), lineMappings: {}, samples: [{ clear }, { clear }] });
    const base = { createdAt: '', handNote: 'auto', languageMode: 'hi', thumbnailDataUrl: '' };
    store.set('surya_panchang_active_family_id_v1', 'a');
    store.set('surya_panchang_family_profiles_v1', JSON.stringify([{ id: 'a', relationHi: 'स्वयं' }, { id: 'b' }]));
    // पुराने स्कैन पर मालिक का नाम नहीं था
    store.set('astropi_hand_photo_readings_v1', JSON.stringify([{ ...base, id: 'old', analysis: palm(60) }]));
    assert.ok(loadBodyScans('a').palm);
    assert.equal(loadBodyScans('b').palm, undefined);
    saveHandPhotoReading({ ...base, id: 'new-b', profileId: 'b', analysis: palm(30) } as never);
    assert.equal(loadBodyScans('a').palm?.majorLines[0].strength, 60);
    assert.equal(loadBodyScans('b').palm?.majorLines[0].strength, 30);

    // अधूरी फ़ोटो से नतीजा नहीं बनता, सिर्फ़ बताया जाता है कि बाकी है
    saveHandPhotoReading({ ...base, id: 'half-c', profileId: 'c', analysis: palm(50, all.slice(1)) } as never);
    assert.equal(loadBodyScans('c').palm, undefined);
    assert.equal(loadBodyScans('c').partial?.palm, true);

    const p = setup(0);
    const none = buildCombinedVerdict(p);
    assert.ok(none.areas.every((a) => a.evidence.every((e) => !['palm', 'thumb', 'face'].includes(e.id))));
    const strong = buildCombinedVerdict({ ...p, bodyScans: { palm: palm(92) as never } });
    const weak = buildCombinedVerdict({ ...p, bodyScans: { palm: palm(30) as never } });
    // स्कैन की राय दिखती है और हाथ के साथ बदलती है, पर नतीजा कुंडली से ही रहता है
    assert.equal(strong.score, none.score);
    assert.equal(weak.score, none.score);
    const said = (v: typeof none) => JSON.stringify(v.areas.map((a) => a.evidence.find((e) => e.id === 'palm')));
    assert.notEqual(said(strong), said(weak));
    assert.ok(strong.areas.every((a) => a.evidence.filter((e) => e.id === 'palm').every((e) => e.opinion)));
    const thumb = buildCombinedVerdict({ ...p, bodyScans: { thumb: { primaryPattern: 'chakra', willpowerPct: 51, logicPct: 49, yavaScore: 80, yavaStatus: 'clear' } as never } });
    assert.ok(thumb.areas.find((a) => a.id === 'mind')?.evidence.some((e) => e.id === 'thumb'));
    assert.ok(thumb.areas.find((a) => a.id === 'money')?.evidence.some((e) => e.id === 'thumb'));
  } finally {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

test('Body and chart: reason, guess without a photo, match with one, and hints that never diagnose', () => {
  const levels = new Set<string>();
  const seen = new Set<string>();
  for (let i = 0; i < 24; i++) {
    const kundali = calculateVedicKundali({ name: 'P', birthDateStr: `${1970 + i}-0${(i % 9) + 1}-1${i % 10}`, birthTimeStr: `${String(i).padStart(2, '0')}:20`, city: DELHI });
    const r = buildBodyChart(kundali);
    assert.equal(r.matchPct, null);
    check('body', r.plain);
    r.groups.forEach((g) => {
      assert.equal(g.matchPct, null);
      check(`body ${g.id}`, g.plain);
      g.traits.forEach((t) => {
        assert.ok(t.technicalHi.length > 5 && !/undefined|NaN/.test(t.technicalHi + t.expectedHi), t.id);
        assert.equal(t.match, undefined);
      });
    });
    r.signals.forEach((s) => {
      levels.add(s.level);
      check(`signal ${s.id}`, s.plain);
      if (s.level !== 'none') assert.match(s.plain.meaningHi + s.plain.effectHi, /हो सकता है.*पहचान नहीं/);
    });
    seen.add(JSON.stringify(r.groups.map((g) => g.traits.map((t) => t.expectedHi))));

    const lines = ['life', 'head', 'heart', 'fate', 'sun'].map((key) => ({ key, strength: 70, nameHi: key, nameEn: key }));
    const face = getRecommendedSamudrika(kundali);
    const same = buildBodyChart(kundali, {
      palm: { majorLines: lines, mounts: [], lineMappings: getRecommendedPalmSelection(kundali) } as never,
      thumb: { primaryPattern: getRecommendedThumbPattern(kundali), willpowerPct: 50, logicPct: 50, yavaStatus: 'clear' } as never,
      face: { facial: { faceDetected: true }, recommendedSelection: face } as never,
    });
    assert.equal(same.groups[2].matchPct, 100, 'a face equal to the chart guess is a full match');
    assert.ok((same.groups[0].matchPct ?? 0) >= 80);
    same.groups.forEach((g) => check(`matched ${g.id}`, g.plain));
    const other = buildBodyChart(kundali, {
      face: { facial: { faceDetected: true }, recommendedSelection: { ...face, faceShape: face.faceShape === 'square' ? 'round' : 'square', foreheadLines: face.foreheadLines === '3-clear' ? 'broad-smooth' : '3-clear' } } as never,
    });
    assert.ok((other.groups[2].matchPct ?? 100) < 100);
    assert.equal(other.groups[0].matchPct, null, 'an unscanned hand gets no percentage');
  }
  assert.equal(levels.size, 3, 'hints vary with the chart');
  assert.ok(seen.size > 18, 'charts give different bodies');
});

test('All 22 shastras come from one hub, follow the kundali, and feed the combined result', () => {
  assert.equal(SHASTRAS.length, 22);
  assert.equal(new Set(SHASTRAS.map((s) => s.id)).size, 22);
  const extra = { panchang: calculateVedicPanchang(NOW, DELHI), nowMinutes: 600 };
  const partner = { name: 'Q', birthDateStr: '1992-11-02', birthTimeStr: '21:10', cityId: 'delhi' };
  const lists = [0, 1, 2].map((i) => buildShastraReadings({ ...setup(i), ...extra, partner }));
  lists.forEach((l) => l.forEach((r) => {
    check(`shastra ${r.id}`, r.plain);
    assert.ok(!/undefined|NaN/.test(r.technicalHi + r.technicalEn), r.id);
  }));
  // जन्म विवरण बदले तो साँस (जो सिर्फ़ समय से चलती है) छोड़कर हर शास्त्र बदले
  SHASTRAS.forEach((s, k) => {
    const seen = new Set(lists.map((l) => l[k].technicalHi + l[k].plain.meaningHi)).size;
    // हाथ, अंगूठा और चेहरा फ़ोटो से पढ़े जाते हैं; कुंडली से मेल का कोई ग्रंथ नहीं
    if (['prana', 'palm', 'thumb', 'face'].includes(s.id)) assert.equal(seen, 1, s.id);
    else assert.ok(seen > 1, `${s.id} does not follow the kundali`);
  });
  const p = setup(0);
  const r = shastraReports(p.kundali, p.ashtakavargaReport, p.date);
  assert.equal(shastraReports(p.kundali, p.ashtakavargaReport, p.date), r, 'one result shared by every screen');
  // हर गिने गए शास्त्र का सबूत मिले-जुले नतीजे में हो
  const ids = new Set(buildCombinedVerdict(p).areas.flatMap((a) => a.evidence.map((e) => e.id)));
  ['year', 'kp', 'numerology', 'lal-kitab', 'jaimini', 'ayur'].forEach((id) => assert.ok(ids.has(id), id));
});

test('Photos without birth details give a labelled guess about planets, never a chart', () => {
  const mounts = (v: string) => ['jupiter', 'saturn', 'sun', 'mercury', 'venus', 'moon'].map((key) => ({ key, prominence: v }));
  const lines = [{ key: 'sun', strength: 85 }];
  const good = { palm: { mounts: mounts('high'), majorLines: lines, lineMappings: { heartLine: 'curved-up', headLine: 'straight', fateLine: 'clear-saturn', lifeLine: 'forked', signs: [] } } } as never;
  const poor = { palm: { mounts: mounts('flat'), majorLines: [{ key: 'sun', strength: 42 }], lineMappings: { heartLine: 'straight-deep', headLine: 'sloping', fateLine: 'broken-shift', lifeLine: 'deep-long', signs: [] } } } as never;
  const a = buildReverseChart(good);
  const b = buildReverseChart(poor);
  assert.equal(a.planets.find((p) => p.key === 'saturn')?.level, 'strong');
  assert.equal(b.planets.find((p) => p.key === 'saturn')?.level, 'weak');
  assert.ok(a.unknownHi.includes('मंगल'), 'a planet with no sign is left out, not invented');
  const thumb = { thumb: { willpowerPct: 60, logicPct: 40, yavaStatus: 'clear' } } as never;
  assert.equal(buildReverseChart(thumb).planets.find((p) => p.key === 'mars')?.level, 'strong');
  const zodiac = buildReverseChart({}, 1990);
  assert.match(zodiac.disclaimerHi, /केवल एक अंदाज़ा.*चीनी ज्योतिष.*ज़रूरी नहीं कि सही हो/);
  assert.equal(zodiac.planets.length, 1);
  assert.equal(hasReverseInput({}), false);
  [a, b, zodiac].forEach((r) => {
    check('reverse', r.plain);
    r.planets.forEach((p) => {
      check(`reverse ${p.key}`, p.plain);
      assert.match(p.plain.meaningHi, /हो सकता है/);
    });
  });
});
