import { hasFeatureIcon } from '../src/components/app/featureIcons';
import assert from 'node:assert/strict';
import test from 'node:test';
import { applyRoutePatch, buildPathFromRoute, DEFAULT_ROUTE_STATE, parseLocationToRoute, pathOfOldHash, type AppRouteState } from '../src/lib/appRouter';
import { FEATURES, featureOf, searchFeatures } from '../src/lib/featureMap';
import { PLUS_IDS, readPlus } from '../src/lib/plus';
import { BHAKTI_CATEGORY_TABS } from '../src/data/bhaktiLibrary';
import { isKundaliViewHidden } from '../src/data/unverifiedFeatures';

test('every page opens at its own address and comes back to the same page', () => {
  for (const f of FEATURES.filter((x) => !x.plus)) {
    const state = applyRoutePatch(DEFAULT_ROUTE_STATE, f.go);
    const path = buildPathFromRoute(state, null);
    const back = parseLocationToRoute(path, '');
    assert.equal(buildPathFromRoute(back, null), path, f.id);
    assert.equal(back.activeTab, state.activeTab, f.id);
    assert.ok(featureOf(back), f.id);
  }
});

test('a bare tab address opens the first screen, a deeper one opens the full page', () => {
  for (const tab of ['panchang', 'kundali', 'bhavishya', 'sadhana', 'settings']) assert.equal(parseLocationToRoute(`/${tab}`, '').hub, true, tab);
  for (const path of ['/panchang/summary', '/kundali/overview', '/sadhana/mala', '/sadhana/aarti', '/home/dashboard']) assert.equal(parseLocationToRoute(path, '').hub, false, path);
  assert.equal(parseLocationToRoute('/sadhana/mala', '').sadhanaMode, 'mala');
});

test('no page of the app is left without a way to reach it', () => {
  const has = (key: keyof AppRouteState, id: string) => FEATURES.some((f) => f.go[key] === id);
  for (const id of ['summary', 'muhurat', 'table', 'calendar', 'muhurat-calendar', 'personal-muhurat', 'panchapakshi', 'compare-dates', 'vrat-parana', 'grahan-vakri', 'gochar']) assert.ok(has('panchangSubView', id), id);
  for (const id of ['overview', 'charts', 'lal-kitab', 'yogas-doshas', 'family-pulse', 'gochar-dasha', 'varshaphal-prashna', 'dasha-calendar', 'dasha-tree', 'compatibility', 'baby-names', 'acharya-qa'] as const) assert.ok(isKundaliViewHidden(id) || has('kundaliSubView', id), id);
  for (const id of ['kundali-jyotish', 'ganitiya-ank', 'nandi-nadi', 'hastarekha', 'nakshatra-kp', 'angootha', 'samudrika', 'chinese', 'tarot', 'guhya', 'prana', 'ramal-shalaka', 'vastu']) assert.ok(has('bhavishyaSubView', id), id);
  for (const c of BHAKTI_CATEGORY_TABS) assert.ok(has('bhaktiCategory', c.id) || c.id === 'katha' || c.id === 'vrat', c.id);
});

test('old 3D sky addresses open My Universe', () => {
  for (const path of ['/observatory', '/3d-observatory', '/orrery', '/kundali/orrery', '/panchang/sky-dome']) { const r = parseLocationToRoute(path, ''); assert.deepEqual([r.activeTab, r.hub], ['universe', true], path); }
});

test('the pages that open over the app are all listed', () => {
  assert.deepEqual(FEATURES.flatMap((f) => f.plus ?? []).sort(), [...PLUS_IDS].sort());
  for (const id of PLUS_IDS) assert.equal(readPlus(`#plus-${id}`), id);
  assert.equal(readPlus('#ask'), null);
});

test('search works in Hindi, Hinglish and English', () => {
  assert.ok(searchFeatures('चालीसा').length > 0);
  assert.ok(searchFeatures('hanuman chalisa').length > 0);
  assert.ok(searchFeatures('shaadi').some((f) => f.go.kundaliSubView === 'compatibility'));
  assert.equal(searchFeatures('   ').length, 0);
});

test('every page tile has its own icon', () => {
  assert.deepEqual(FEATURES.filter((x) => !hasFeatureIcon(x.id)).map((x) => x.id), []);
});

test('old addresses of the two modes open the one app', () => {
  const at = (hash: string) => parseLocationToRoute(pathOfOldHash('/', hash), '').activeTab;
  assert.deepEqual(['#ask', '#me', '#time', '#sky', '#universe', '#theme', ''].map(at), ['ask', 'kundali', 'time', 'universe', 'universe', 'settings', 'home']);
  assert.equal(pathOfOldHash('/panchang', '#ask'), '/panchang');
});
