import { buildBodyChart } from '../src/lib/bodyChartEngine';
import { WEEKDAY_DEITY } from '../src/lib/dailyTimingIntelligence';
import { buildMuhuratIcsContent, planBestUpcomingMuhurats } from '../src/lib/muhuratPlanner';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { PENDING_WORK, UNVERIFIED_FEATURES, isHidden, isHomeBlockHidden } from '../src/data/unverifiedFeatures';
import { getUpcomingVedicFestivals } from '../src/lib/vedicFestivals';
import { buildFestivalsIcsContent } from '../src/lib/icsExporter';
import { buildFestivalGreetingText } from '../src/lib/visualShareCard';
import { computeUpcomingVratParanaList } from '../src/lib/vratParanaCalculator';
import { gocharFrom, gocharToday } from '../src/lib/bookRules';
import { DEFAULT_ROUTE_STATE, parseLocationToRoute, withoutHiddenViews } from '../src/lib/appRouter';
import { KUNDALI_REPORT_PAGES } from '../src/lib/kundaliFullPdfExtraPages';
import { calculateKundaliDoshas, calculateVedicKundali } from '../src/lib/vedicKundali';
import { DEFAULT_HOMEPAGE_CONFIG, HOMEPAGE_BLOCK_REGISTRY, HOMEPAGE_ROLE_PRESETS, mergeHomepageConfig } from '../src/types/homepageConfig';

test('Unverified list: every item says why and what is needed; approval needs a source', () => {
  const ids = UNVERIFIED_FEATURES.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of UNVERIFIED_FEATURES) {
    assert.ok(x.whyHi && x.whyEn && x.needHi && x.needEn, x.id);
    if (x.approved) assert.ok(x.source && x.source.length > 5, `${x.id}: मंज़ूरी से पहले किताब और श्लोक लिखें`);
  }
});

test('Hidden pages cannot be opened by address', () => {
  for (const [path, view] of [['/kundali/gemstones-remedies', 'gemstones-remedies'], ['/kundali/life-events', 'life-events'], ['/kundali/timing-muhurat', 'timing-muhurat'], ['/kundali/learn-chart', 'learn-chart'], ['/kundali/rectification', 'rectification'], ['/kundali/rashi-psychology', 'rashi-psychology']] as const) {
    assert.notEqual(parseLocationToRoute(path, '').kundaliSubView, view);
  }
  assert.equal(parseLocationToRoute('/mann/dinacharya', '').jyotishSubView, 'dinacharya');
  assert.notEqual(parseLocationToRoute('/mann', '').jyotishSubView, 'behaviour-hub');
  assert.equal(parseLocationToRoute('/kundali/charts', '').kundaliSubView, 'charts');
  assert.equal(withoutHiddenViews({ ...DEFAULT_ROUTE_STATE, kundaliSubView: 'life-events' }).kundaliSubView, 'overview');
});

test('Hidden home blocks and report pages do not come back from saved choices', () => {
  const saved = [{ id: 'monthly-cosmic-trend', enabled: true }, { id: 'daily-summary', enabled: true }];
  const merged = mergeHomepageConfig(saved);
  assert.ok(merged.every((b) => !isHomeBlockHidden(b.id)));
  assert.ok(merged.some((b) => b.id === 'daily-summary' && b.enabled));
  assert.ok(DEFAULT_HOMEPAGE_CONFIG.length > 0 && DEFAULT_HOMEPAGE_CONFIG.every((b) => !isHomeBlockHidden(b.id)));
  assert.ok(HOMEPAGE_BLOCK_REGISTRY.length > 10);
  for (const p of HOMEPAGE_ROLE_PRESETS) assert.ok(p.blockIds.length > 0 && p.blockIds.every((id) => !isHomeBlockHidden(id)), p.id);
  const pages = KUNDALI_REPORT_PAGES.map((p) => p.id);
  assert.ok(pages.includes('charts') && pages.includes('lalKitab') && !pages.includes('lifeEventsSpouse') && pages.includes('dashaTransitions') && pages.includes('planets') && pages.includes('houses') && pages.includes('domainsYogasDoshas'));
  for (const id of ['daily-rashifal', 'daily-mantra', 'daily-rituals'] as const) assert.ok(isHomeBlockHidden(id), id);
});

test('Doshas without a verse are not counted; the popup can still show them', () => {
  const k = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-14', birthTimeStr: '10:20', city: INDIAN_CITIES[0] });
  const shown = calculateKundaliDoshas(k);
  assert.deepEqual(shown.items.map((i) => i.id), ['mangal', 'sade-sati']);
  assert.equal(shown.presentCount + shown.clearCount, 2);
  assert.equal(calculateKundaliDoshas(k, true).items.length, 6);
  assert.ok(isHidden('other-doshas'));
});

test('Book transit from a Moon sign alone matches the same chart', () => {
  const city = INDIAN_CITIES[0];
  const sky = calculateVedicKundali({ name: 's', birthDateStr: '2026-12-26', birthTimeStr: '09:00', city });
  const natal = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-14', birthTimeStr: '10:20', city });
  const moon = natal.planets.find((p) => p.key === 'moon')!.rashiIndex;
  assert.deepEqual(gocharFrom(moon, sky), gocharToday(natal, sky));
  for (let m = 0; m < 12; m++) {
    const rows = gocharFrom(m, sky);
    assert.equal(rows.length, 7);
    assert.ok(rows.every((r) => r.fal.hi && r.fal.en && r.fal.verse));
  }
});

test('Results show words, not invented scores; the weekday deity follows Parashara 3.18', () => {
  assert.ok(isHidden('own-scores') && isHidden('graha-power') && isHidden('planet-mantras'));
  const k = calculateVedicKundali({ name: 'x', birthDateStr: '1990-05-14', birthTimeStr: '10:20', city: INDIAN_CITIES[0] });
  const body = buildBodyChart(k);
  assert.ok(!/बल \d|strength \d/.test(JSON.stringify(body)));
  const best = planBestUpcomingMuhurats({ startDate: new Date(2026, 11, 26), city: INDIAN_CITIES[0], kundali: k, category: 'vyapar' })[0];
  assert.ok(!/Score|स्कोर/.test(buildMuhuratIcsContent(best, 'vyapar', false) + buildMuhuratIcsContent(best, 'vyapar', true)));
  assert.deepEqual(WEEKDAY_DEITY.map((d) => d.deity[1]), ['Agni', 'Varuna (water)', 'Kartikeya', 'Vishnu', 'Indra', 'Indrani (Shachi)', 'Brahma']);
});

test('Festival and fast texts without a book show only in the popup; dates stay', () => {
  const city = INDIAN_CITIES[0];
  const from = new Date(2026, 11, 26);
  const shown = getUpcomingVedicFestivals(from, city, 60);
  const own = getUpcomingVedicFestivals(from, city, 60, true);
  assert.ok(shown.length > 5);
  assert.deepEqual(shown.map((e) => [e.titleHi, e.dateStrHi]), own.map((e) => [e.titleHi, e.dateStrHi]));
  assert.ok(own.every((e) => e.deityHi && e.descriptionHi && e.observanceNoteHi));
  const out = buildFestivalsIcsContent(shown, city.nameHi) + shown.map((e) => buildFestivalGreetingText(e, city.nameHi)).join('');
  assert.doesNotMatch(out, /आराध्य|संकेत|undefined/);
  const parana = computeUpcomingVratParanaList(from, city, 40);
  assert.ok(parana.length > 2 && parana.every((e) => !e.mantraHi && !e.paranaFoodHi && e.paranaWindowHi));
  assert.ok(computeUpcomingVratParanaList(from, city, 40, true).every((e) => e.mantraHi && e.paranaFoodHi));
  assert.ok(PENDING_WORK.every((x) => x.hi && x.en && x.whyHi && x.whyEn && x.needHi && x.needEn));
});
