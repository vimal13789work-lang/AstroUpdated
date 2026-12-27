import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import constellations from '../src/data/constellations.json';
import { findAll } from '../src/components/universe/Plus';
import { GROUPS, thing } from '../src/components/universe/things';
import { makeScene } from '../src/components/universe/scene';
import { getHighPrecisionAscendantTropicalLon, getTrueLahiriAyanamsa } from '../src/lib/highPrecisionEphemeris';
import { combust, dashaNow, hits, risingLon, sadeSati } from '../src/lib/skyMine';
import { lonOf, meetings, moonriseOn, nextChange, nextEvents, nextShowers, retroOf, sunReturn, tithiAt, trail, turn } from '../src/lib/skyNext';
import { calculateVedicKundali, getPlanetSiderealLongitudesAtTimestamp } from '../src/lib/vedicKundali';

const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const now = Date.UTC(2026, 11, 27, 15);
const day = (t: number) => new Date(t + 5.5 * 3600000).toISOString().slice(0, 10);

test('भोगांश ऐप के गोचर से मिलता है', () => {
  for (const ms of [now, Date.UTC(1995, 7, 15, 2), Date.UTC(2031, 3, 3)]) {
    const app = getPlanetSiderealLongitudesAtTimestamp(ms);
    for (const k of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] as const) assert.ok(Math.abs(turn(app[k] - lonOf(k, ms))) < 0.02, `${k} ${app[k]} ${lonOf(k, ms)}`);
  }
});

test('उगता लग्न ऐप के लग्न से मिलता है, हर घंटे', () => {
  for (let h = 0; h < 24; h++) {
    const ms = now + h * 3600000;
    const jd = ms / 86400000 + 2440587.5;
    const want = getHighPrecisionAscendantTropicalLon(jd, delhi.lat, delhi.lon) - getTrueLahiriAyanamsa(jd);
    assert.ok(Math.abs(turn(risingLon(makeScene(ms, delhi, null, true, String).ecl) - want)) < 0.2, `${h}`);
  }
});

test('संक्रांति, नक्षत्र बदलना और अगली घटनाएँ क्रम में', () => {
  const s = nextChange('sun', now, 30, 33)!;
  assert.equal(s.to, 9);
  assert.equal(day(s.at), '2027-01-14');
  assert.ok(Math.abs(turn(lonOf('sun', s.at) - 270)) < 0.001);
  const n = nextChange('moon', now, 360 / 27, 3)!;
  assert.equal(n.to, (n.from + 1) % 27);
  const list = nextEvents(now, delhi);
  assert.ok(list.length >= 10 && list.every((e, i) => e.at > now && (!i || e.at >= list[i - 1].at)));
});

test('वक्री: अवधि के बीच चाल उल्टी, बाहर सीधी; लकीर में भी वही', () => {
  for (const k of ['mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const) {
    const r = retroOf(k, now)!;
    const mv = (t: number) => turn(lonOf(k, t + 3600000) - lonOf(k, t));
    assert.ok(mv((r.from + r.to) / 2) < 0 && mv(r.from - 3 * 86400000) > 0 && mv(r.to + 3 * 86400000) > 0, k);
    const days = (r.to - r.from) / 86400000;
    assert.ok(days > 18 && days < 145, `${k} ${days}`);
    assert.ok(trail(k, r.from + 86400000, r.to - 86400000).slice(1).every((p) => p.back));
  }
});

test('सूर्य वापसी: एक साल के अंदर, ठीक उसी अंश पर', () => {
  const lon = lonOf('sun', Date.UTC(1995, 7, 15, 2));
  const at = sunReturn(lon, now);
  assert.ok(at > now && at < now + 367 * 86400000 && Math.abs(turn(lonOf('sun', at) - lon)) < 0.001);
  assert.equal(day(at).slice(0, 7), '2027-08');
});

test('उल्का वर्षा: 2027 की तारीखें IMO से, चतुर्थी का चाँद, पास आते ग्रह', () => {
  const s = nextShowers(now, delhi);
  const peak = (i: number) => new Date(s.find((x) => x.i === i)!.peak).toISOString().slice(0, 10);
  assert.equal(peak(4), '2027-08-13');
  assert.equal(peak(7), '2027-12-14');
  assert.equal(peak(0), '2027-01-04');
  assert.ok(s.every((x) => x.best > now && x.alt >= 5));
  const m = moonriseOn(Date.UTC(2027, 9, 18, 6, 30), delhi)!;
  assert.equal(tithiAt(m.at), 19);
  assert.ok(m.az > 45 && m.az < 90);
  const list = meetings(now, 365);
  assert.ok(list.length > 5 && list.every((x) => x.gap <= 5 && x.at >= now));
});

test('मेरा आसमान: साढ़ेसाती, दशा, जन्म ग्रह के पास, अस्त', () => {
  const sat = lonOf('saturn', now);
  const r = Math.floor(sat / 30);
  assert.deepEqual([sadeSati(r, sat, now).part, sadeSati((r + 1) % 12, sat, now).part, sadeSati((r + 11) % 12, sat, now).part, sadeSati((r + 5) % 12, sat, now).on], [2, 1, 3, false]);
  const off = sadeSati((r + 5) % 12, sat, now);
  assert.equal(Math.floor(lonOf('saturn', off.change! + 3600000) / 30), (r + 4) % 12);
  const k = calculateVedicKundali({ name: 'x', birthDateStr: '1995-08-15', birthTimeStr: '07:30', city: delhi, referenceDate: new Date(now) });
  const lons = getPlanetSiderealLongitudesAtTimestamp(k.julianDayUTC ? (k.julianDayUTC - 2440587.5) * 86400000 : Date.UTC(1995, 7, 15, 2));
  assert.equal(hits(lons, lons).filter((h) => h.now === h.natal).length, 9);
  for (const p of k.planets) assert.equal(!!combust(p.key, lons, Date.UTC(1995, 7, 15, 2)), p.isCombust, p.key);
  const d = dashaNow({ id: 'x', name: 'x', birthDateStr: '1995-08-15', birthTimeStr: '07:30', city: delhi, ms: 0 }, now);
  assert.ok(d.until > now);
});

test('88 तारामंडल, सबका हिन्दी नाम और रेखा', () => {
  assert.equal(constellations.length, 88);
  assert.ok(constellations.every((c) => /[ऀ-ॿ]/.test(c[1] as string) && (c[6] as unknown[]).length));
  assert.ok(GROUPS.every((g) => g.lines.every((l) => l.length > 1 && l.every((v) => Math.abs(Math.hypot(...v) - 1) < 1e-6))));
});

test('खोज: हिन्दी, अंग्रेज़ी, रोमन और नुक़्ते के बिना भी', () => {
  const first = (q: string) => findAll(q)[0]?.key;
  assert.deepEqual(['मंगल', 'mars', 'shani', 'Rohini', 'ध्रुव', 'polaris', 'andromeda', 'सप्तर्षि', 'चाँद'].map(first), ['mars', 'mars', 'saturn', 'n3', 'polaris', 'polaris', 'c:And', 'saptarshi', 'moon']);
  assert.equal(findAll('  ').length, 0);
  assert.equal(findAll('xyzq').length, 0);
  assert.ok(findAll('orion').some((f) => f.key === 'c:Ori'));
  // ध्रुव की ऊँचाई शहर के अक्षांश जितनी
  const v = thing('polaris').v!;
  const m = makeScene(now, delhi, null, true, String).m;
  assert.ok(Math.abs((Math.asin(m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]) * 180) / Math.PI - delhi.lat) < 1.2);
});
