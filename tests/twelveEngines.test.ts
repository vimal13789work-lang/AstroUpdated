/** जिन इंजनों का अपना टेस्ट नहीं था: क्या जवाब कुंडली से मेल खाता है, पूरा है और टूटे शब्द तो नहीं */
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { isHidden } from '../src/data/unverifiedFeatures';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { scanUpcomingAstroAlerts, formatDaysCountdownHi, type AstroAlertScanOptions } from '../src/lib/astroAlerts';
import { buildAstrologerChartContext, buildStarterPromptsForLens } from '../src/lib/astrologerChatContext';
import { calculateAyurJyotish } from '../src/lib/ayurJyotishEngine';
import { calculateGanitiyaNumerology } from '../src/lib/bhavishyaVidyaEngine';
import {
  buildUnified43DayRemedyPlan, evaluateTwoPersonCompatibilitySynthesis, evaluateUnifiedPrashnaQuestion, loadDecisionJournal, loadRemedyTrackerState,
  loadSavedPastMilestones, runHistoricalBacktestVerification, saveDecisionJournal, savePastMilestones, saveRemedyTrackerState,
} from '../src/lib/bhavishyaAdvancedSuiteEngine';
import { buildDailyRitualsPlan } from '../src/lib/dailyRituals';
import { buildUnifiedLifeForecastReport } from '../src/lib/dashaGocharAshtakavargaEngine';
import { analyzePastLifeEvent, build12MonthOpportunityRoadmap, buildDailyMorningBriefAndWeekdayPlan, buildLifeTopicExplorer, buildSixtySecondStorySlides } from '../src/lib/engagementInsightsEngine';
import {
  DOSHA_HOME_REMEDY_LIBRARY, GRAHA_BEHAVIOUR_REMEDY_LIBRARY, NAKSHATRA_ENV_AND_PRECAUTIONS, NAKSHATRA_REMEDY_LIBRARY, buildGrahaNakshatraRemedyReport, isGandmoolNakshatra,
} from '../src/lib/grahaNakshatraRemedies';
import { JANAM_PATRIKA_SECTION_META, buildJanamPatrikaFilename, buildJanamPatrikaPdfBlob, downloadCompleteJanamPatrikaPdf, renderJanamPatrikaPages } from '../src/lib/janamPatrikaPdfExporter';
import { calculateKPAstrology } from '../src/lib/kpAstrologyEngine';
import { downloadKundaliStrengthPdf } from '../src/lib/kundaliStrengthPdfExporter';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { buildLalKitabAndEasternReport } from '../src/lib/lalKitabAnalysis';
import { buildLalKitabDeepSuite } from '../src/lib/lalKitabDeepEngine';
import { lkHouseResult } from '../src/lib/lalKitabRules';
import { buildMasterAstrologerConsultation } from '../src/lib/masterAstrologerReading';
import { calculateKundaliDoshas, calculateVedicKundali } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';
import { fakeBrowser } from './probes/fakeBrowser';

const DELHI = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const NOW = new Date(2026, 11, 27, 12);
const BIRTHS = [['1995-08-15', '07:30'], ['1962-02-04', '23:50'], ['1988-11-30', '04:05'], ['2004-02-29', '12:00'], ['1976-06-21', '18:20']] as const;
const person = ([birthDateStr, birthTimeStr]: readonly [string, string]) => {
  const kundali = calculateVedicKundali({ name: 'आरव Test', birthDateStr, birthTimeStr, city: DELHI });
  return {
    birthDateStr, birthTimeStr, birthCity: DELHI, kundali,
    transitKundali: calculateVedicKundali({ name: '', birthDateStr: '2026-12-27', birthTimeStr: '12:00', city: DELHI }),
    ashtakavargaReport: calculateAshtakavarga(kundali),
    doshReport: calculateKundaliDoshas(kundali),
    yogasReport: analyzeKundaliYogas(kundali),
    dasha: calculateVimshottariDasha({ birthDateStr, birthTimeStr, cityId: DELHI.id, cityNameHi: DELHI.nameHi, tzOffset: DELHI.tzOffset, isDefault: false } as never, NOW),
    selectedDate: NOW,
  };
};
const PEOPLE = BIRTHS.map(person);

const BROKEN = /undefined|NaN|\[object|Infinity|\$\{/;
/** हर जगह के शब्द: कहीं "undefined", "NaN" या खाली छेद न दिखे */
const clean = (v: unknown, at: string, seen = new Set<unknown>()): void => {
  if (typeof v === 'string') assert.ok(!BROKEN.test(v), `${at}: ${v.slice(0, 160)}`);
  else if (typeof v === 'number') assert.ok(Number.isFinite(v), at);
  else if (v instanceof Date) assert.ok(!Number.isNaN(v.getTime()), at);
  else if (v && typeof v === 'object' && !seen.has(v)) {
    seen.add(v);
    for (const [k, x] of Object.entries(v)) clean(x, `${at}.${k}`, seen);
  }
};
const store = new Map<string, string>();
const withStore = (job: () => void) => {
  const g = globalThis as { localStorage?: unknown };
  const before = g.localStorage;
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  try { job(); } finally { g.localStorage = before; store.clear(); }
};

test('Master reading: nine planets and twelve houses, each where the chart puts it', () => {
  for (const p of PEOPLE) {
    const r = buildMasterAstrologerConsultation(p);
    clean(r, 'master');
    assert.equal(r.planets.length, 9);
    assert.equal(r.houses.length, 12);
    for (const m of r.planets) {
      assert.equal(m.house, p.kundali.planets.find((x) => x.key === m.key)!.house);
    }
    assert.equal(r.highAlertCount + r.moderateAlertCount <= r.precautions.length, true);
  }
});

test('Life forecast: scores stay in range, savings houses come from the bindu table', () => {
  for (const p of PEOPLE) {
    const r = buildUnifiedLifeForecastReport(p);
    clean(r, 'forecast');
    assert.ok(r.overallScore >= 0 && r.overallScore <= 100);
    assert.equal(r.pillars.length, 3);
    assert.equal(r.incomeSavH11, p.ashtakavargaReport.houses[10].savBindus);
    assert.equal(r.expenseSavH12, p.ashtakavargaReport.houses[11].savBindus);
    assert.equal(r.planetRows.length >= 7, true);
    assert.ok(r.doubleTransitHouses.every((h) => h >= 1 && h <= 12));
    assert.ok(r.activeDashaTriadHi.includes(p.dasha.activeMahadasha.planet.nameHi));
  }
});

test('Life topics, months, morning lines, story and a past event all come from the same chart', () => {
  for (const p of PEOPLE) {
    const topics = buildLifeTopicExplorer(p);
    clean(topics, 'topics');
    assert.deepEqual(topics.map((t) => t.id).sort(), ['career', 'foreign', 'health', 'marriage', 'money', 'property']);
    assert.ok(topics.every((t) => t.score >= 0 && t.score <= 100 && t.plainAnswerHi && t.plainAnswerEn));

    const months = build12MonthOpportunityRoadmap({ ...p, startDate: NOW });
    clean(months, 'months');
    assert.equal(new Set(months.map((m) => m.isoMonth)).size, 12);
    assert.equal(months[0].isoMonth, '2026-12');

    const { brief, weekdayPlan } = buildDailyMorningBriefAndWeekdayPlan(p);
    clean([brief, weekdayPlan], 'brief');
    assert.equal(weekdayPlan.length, 7);
    assert.equal(brief.weekdayIndex, 0, '27 December 2026 is a Sunday');

    const slides = buildSixtySecondStorySlides({ ...p, topics, consultation: buildMasterAstrologerConsultation(p) });
    clean(slides, 'slides');
    assert.deepEqual(slides.map((s) => s.stepNumber), slides.map((_, i) => i + 1));

    // जन्म के दिन की घटना: उस समय चन्द्र राशि से शनि वहीं जहाँ जन्म कुंडली में
    const at = analyzePastLifeEvent({ ...p, milestone: { id: 'm', dateStr: p.birthDateStr, category: 'career', title: 'x' } as never });
    clean(at, 'past');
    const of = (k: string) => p.kundali.planets.find((x) => x.key === k)!.rashiIndex;
    assert.equal(at.saturnHouseFromMoon, ((of('saturn') - of('moon') + 12) % 12) + 1);
    assert.equal(at.sadeSatiWasActive, [12, 1, 2].includes(at.saturnHouseFromMoon));
  }
});

test('Remedy library is complete and each planet lands in exactly one strength group', () => {
  assert.equal(Object.keys(GRAHA_BEHAVIOUR_REMEDY_LIBRARY).length, 9);
  assert.equal(NAKSHATRA_REMEDY_LIBRARY.length, 27);
  assert.equal(Object.keys(NAKSHATRA_ENV_AND_PRECAUTIONS).length, 27);
  // अश्विनी, आश्लेषा, मघा, ज्येष्ठा, मूल, रेवती
  assert.deepEqual(Array.from({ length: 27 }, (_, i) => i).filter(isGandmoolNakshatra), [0, 8, 9, 17, 18, 26]);
  for (const p of PEOPLE) {
    const r = buildGrahaNakshatraRemedyReport(p.kundali, p.ashtakavargaReport, p.doshReport);
    clean(r, 'remedies');
    assert.equal(r.lowPowerPlanets.length + r.moderatePlanets.length + r.strongPlanets.length, 9);
    const moon = p.kundali.planets.find((x) => x.key === 'moon')!;
    assert.equal(r.janmaNakshatra, NAKSHATRA_REMEDY_LIBRARY[moon.nakshatraIndex]);
    assert.equal(r.doshaGuides.length, p.doshReport.items.length);
    for (const d of p.doshReport.items) assert.ok(DOSHA_HOME_REMEDY_LIBRARY[d.id], `no guide for ${d.id}`);
  }
});

test('Lal Kitab report: with the app’s own words off, only the book’s remedies are left', () => {
  for (const p of PEOPLE) {
    const own = buildLalKitabAndEasternReport(p.kundali, p.ashtakavargaReport, p.birthDateStr, true);
    const book = buildLalKitabAndEasternReport(p.kundali, p.ashtakavargaReport, p.birthDateStr, false);
    clean([own, book], 'lk');
    for (const r of [own, book]) {
      assert.equal(r.planets.length, 9);
      assert.equal(r.birthChartHouses.length, 12);
      assert.equal(r.activeRinCount, r.rins.filter((x) => x.present).length);
    }
    for (const e of book.planets) {
      const verse = lkHouseResult(e.planet.key, e.planet.house).remedyHi;
      assert.deepEqual(e.lalKitabHomeRemediesHi, verse ? [verse] : []);
      assert.equal(e.behaviourTendencyHi, '');
    }
  }
});

test('Prashna answer follows KP, the past check and the 43-day plan stay whole', () => {
  const p = PEOPLE[0];
  const slot = { activity: { strengthPct: 60, nameHi: 'भोजन', nameEn: 'Eating' } };
  const pakshi = { currentSlot: slot, userBird: { nameHi: 'मोर', nameEn: 'Peacock' } } as never;
  for (const seed of [1, 57, 128, 249]) {
    const q = evaluateUnifiedPrashnaQuestion({ question: ' नौकरी? ', topic: 'career' as never, seedNumber: seed, kundali: p.kundali, pakshiSchedule: pakshi, askedAt: new Date(Date.UTC(2026, 11, 27, 6)), city: DELHI });
    clean(q, 'prashna');
    assert.equal(q.question, 'नौकरी?');
    assert.equal(q.seedNumber, seed);
    assert.equal(q.verdictTier, { yes: 'yes', mixed: 'conditional', no: 'wait' }[q.kpHorary.answer]);
  }
  const back = runHistoricalBacktestVerification({ ...p, milestones: [{ id: 'a', dateStr: '2015-06-10', category: 'career', title: 'x' }] as never });
  clean(back, 'back');
  assert.equal(back.reports.length, 1);
  assert.equal(runHistoricalBacktestVerification({ ...p, milestones: [] }).overallCalibrationScore, 0);

  const two = evaluateTwoPersonCompatibilitySynthesis({
    personAName: 'A', kundaliA: p.kundali, dashaA: p.dasha, ashtakavargaA: p.ashtakavargaReport, numerologyA: calculateGanitiyaNumerology(p.birthDateStr, 'A', 2026),
    personB: { name: 'B', birthDateStr: '1997-04-22', birthTimeStr: '10:15', cityId: 'jaipur' }, referenceDate: NOW,
  });
  clean(two, 'two');
  assert.equal(two.dimensions.length, 4);

  const plan = buildUnified43DayRemedyPlan({ dasha: p.dasha, lalKitabSuite: buildLalKitabDeepSuite(p.kundali, p.ashtakavargaReport, NOW), crises: [], ayurJyotish: calculateAyurJyotish(p.kundali) });
  clean(plan, 'plan');
  assert.equal(plan.items.filter((i) => i.isLalKitabDaytime).length, 1, 'only one Lal Kitab remedy at a time');
  assert.ok(calculateKPAstrology(p.kundali, NOW));
});

test('Saved events, remedy days and decisions come back as saved, and a spoiled file does no harm', () => {
  withStore(() => {
    const m = [{ id: 'a', dateStr: '2015-06-10', category: 'career', title: 'x' }] as never;
    savePastMilestones(m);
    assert.deepEqual(loadSavedPastMilestones(), m);
    const t = { daysCompleted: { x: 4 }, lastCheckedDate: { x: '2026-12-27' } };
    saveRemedyTrackerState(t);
    assert.deepEqual(loadRemedyTrackerState(), t);
    saveDecisionJournal([]);
    assert.deepEqual(loadDecisionJournal(), []);
    for (const k of [...store.keys()]) store.set(k, '{broken');
    assert.deepEqual(loadSavedPastMilestones(), []);
    assert.deepEqual(loadRemedyTrackerState(), { daysCompleted: {}, lastCheckedDate: {} });
    assert.deepEqual(loadDecisionJournal(), []);
  });
});

test('Daily rituals sit at the right time of that day, all month', () => {
  for (let i = 0; i < 30; i++) {
    const panchang = calculateVedicPanchang(new Date(2026, 5, 1 + i, 12), DELHI);
    const { guide, rituals } = buildDailyRitualsPlan(panchang);
    clean([guide, rituals], `rituals ${i}`);
    assert.equal(rituals.length, 5);
    const at = (id: string) => rituals.find((r) => r.id === id)!;
    assert.ok(rituals.every((r) => r.endMinutes > r.startMinutes && r.stepsHi.length > 0));
    assert.ok(at('brahma-dhyana').endMinutes <= panchang.sunriseMinutes);
    assert.equal(at('surya-arghya').startMinutes, panchang.sunriseMinutes);
    assert.ok(at('sandhya-deepdan').startMinutes <= panchang.sunsetMinutes && at('sandhya-deepdan').endMinutes >= panchang.sunsetMinutes);
  }
});

test('Alerts: the planet really changes sign on that date, and the list is in order', () => {
  const p = PEOPLE[0];
  const options: AstroAlertScanOptions = { kundali: p.kundali, dasha: p.dasha, city: DELHI, referenceDate: NOW, includeGochar: true, gocharScope: 'all', gocharRefMode: 'moon', includeDasha: true, dashaDepth: 'all', leadDays: 15 };
  const r = scanUpcomingAstroAlerts(options);
  clean(r, 'alerts');
  assert.ok(r.gocharAlerts.length >= 5 && r.dashaAlerts.length >= 1);
  assert.deepEqual(r.allUpcoming.map((a) => a.daysUntil), r.allUpcoming.map((a) => a.daysUntil).sort((a, b) => a - b));
  assert.ok(r.imminentAlerts.every((a) => a.daysUntil >= 0 && a.daysUntil <= 15));
  const rashi = (d: Date, key: string) => {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return calculateVedicKundali({ name: '', birthDateStr: k, birthTimeStr: '00:00', city: DELHI }).planets.find((x) => x.key === key)!.rashiIndex;
  };
  for (const a of r.gocharAlerts) {
    const d = a.eventDate;
    const day = (n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    assert.notEqual(rashi(day(-1), a.planetKey), rashi(day(2), a.planetKey), `${a.planetKey} ${d.toDateString()}`);
  }
  const none = scanUpcomingAstroAlerts({ ...options, includeGochar: false, includeDasha: false });
  assert.equal(none.allUpcoming.length, 0);
  assert.ok(none.nextGocharPreview, 'the preview still works');
  assert.deepEqual([0, 1, 12, 60, 730].map(formatDaysCountdownHi), ['आज परिवर्तन', 'कल (1 दिन शेष)', '12 दिन शेष', 'लगभग 2 माह शेष', '2 वर्ष शेष']);
});

test('Chat context tells the helper the same chart the person sees', () => {
  for (const p of PEOPLE) {
    const c = buildAstrologerChartContext({ ...p, panchang: calculateVedicPanchang(NOW, DELHI) });
    clean(c, 'chat');
    assert.ok(c.birthSummary.includes(p.birthDateStr) && c.birthSummary.includes(p.birthTimeStr));
    assert.ok(c.lagnaMoonSummary.includes(p.kundali.lagnaRashiNameHi));
    for (const x of p.kundali.planets) assert.ok(c.planetsSummary.toLowerCase().includes(`${x.key}: h${x.house} `), x.key);
    for (const lens of ['general', 'career', 'marriage', 'health', 'dasha', 'remedies', 'lalkitab'] as const) {
      const prompts = buildStarterPromptsForLens(p.kundali, p.dasha, lens);
      clean(prompts, lens);
      assert.ok(prompts.length >= 2 && prompts.every((q) => q.promptHi && q.promptEn));
    }
  }
});

test('Both PDFs: every chosen page is drawn, no broken words, and the file opens as a PDF', async () => {
  const b = fakeBrowser();
  try {
    const p = PEOPLE[0];
    const words = () => b.canvases.flatMap((c) => c.words);
    const pages = await renderJanamPatrikaPages({ kundali: p.kundali, chartStyle: 'north' as never, selectedDate: NOW });
    const wanted = JANAM_PATRIKA_SECTION_META.filter((m) => !(m.key === 'remedies' && isHidden('home-remedies')));
    assert.deepEqual(pages.map((x) => x.key), wanted.map((m) => m.key));
    for (const page of pages) assert.ok((page.canvas as unknown as { words: string[] }).words.length > 10, page.key);
    clean(words(), 'patrika');
    assert.equal((await buildJanamPatrikaPdfBlob(pages).text()).slice(0, 5), '%PDF-');
    await assert.rejects(renderJanamPatrikaPages({ kundali: p.kundali, chartStyle: 'north' as never, sections: Object.fromEntries(JANAM_PATRIKA_SECTION_META.map((m) => [m.key, false])) }));
    assert.match(buildJanamPatrikaFilename(p.kundali), /^janam-patrika-आरव-Test-1995-08-15\.pdf$/);
    assert.equal((await downloadCompleteJanamPatrikaPdf({ kundali: p.kundali, chartStyle: 'south' as never, selectedDate: NOW, sections: { yogas: false } })).pageCount, wanted.length - 1);

    b.canvases.length = 0;
    for (const isEn of [true, false]) {
      const done = await downloadKundaliStrengthPdf({ ...p, chartStyle: 'north' as never, isEn });
      assert.ok(done.pageCount >= 5);
      const file = b.downloads.at(-1)!;
      assert.equal(file.name, done.filename);
      const text = await file.blob.text();
      assert.equal(text.slice(0, 5), '%PDF-');
      assert.ok(text.includes(`/Count ${done.pageCount}`));
    }
    clean(words(), 'strength');
    assert.equal((await downloadKundaliStrengthPdf({ ...p, chartStyle: 'north' as never, isEn: false, selectedPages: ['charts'] })).pageCount, 1);
  } finally {
    b.restore();
  }
});
