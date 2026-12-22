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

test('When an engine result changes, the everyday meaning changes with it', () => {
  const [d, t] = BIRTHS[0];
  const k = calculateVedicKundali({ name: 'P', birthDateStr: d, birthTimeStr: t, city: DELHI });
  const year = calculateVarshaphal(k, 2026, DELHI, NOW);
  const high = attachVarshaphalPlain({ ...year, yearlyRatingScore: 88 }).plain;
  const low = attachVarshaphalPlain({ ...year, yearlyRatingScore: 30 }).plain;
  assert.equal(high?.tone, 'good');
  assert.equal(low?.tone, 'care');
  assert.notEqual(high?.meaningHi, low?.meaningHi);
  assert.notEqual(high?.actionHi, low?.actionHi);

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
    assert.ok(items.length >= 7 && items.length <= 15, `items ${items.length}`);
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
