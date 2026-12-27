import test from 'node:test';
import assert from 'node:assert/strict';
import { nakBrief, nakFacts, planetBrief, planetMeans, planetSky } from '../src/components/universe/about';
import { makeQuiz } from '../src/components/universe/Extras';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { buildAlerts } from '../src/lib/pushAlerts';
import { altAz, closeFacts, dayPath, eclipseAt, moonPhase, nextEclipses, nightOf, planetCalls, tonight } from '../src/lib/skyEvents';
import { calculateLocalSkyDome } from '../src/lib/skyDomeAstronomy';
import { cleanEvents, MAX_EVENTS } from '../worker/webpush';

const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const now = Date.UTC(2026, 11, 27, 17);

test('ऊँचाई-दिशा ऐप के आसमान से मिलती है', () => {
  const dome = calculateLocalSkyDome(new Date(2026, 11, 27, 12), 22 * 60 + 30, delhi);
  for (const k of ['moon', 'jupiter', 'saturn', 'mars'] as const) {
    const [a, b] = [altAz(k, now, delhi), dome.bodies.find((q) => q.key === k)!];
    assert.ok(Math.abs(a.alt - b.altitudeDeg) < 1.1 && Math.abs(a.az - b.azimuthDeg) < 1.1, `${k} ${a.alt} ${b.altitudeDeg}`);
  }
});

test('आज रात: दिन में पूछें तो आने वाली रात, हर ग्रह अपने समय पर सच में ऊपर और अँधेरे में', () => {
  for (const ms of [now, Date.UTC(2026, 11, 27, 7), Date.UTC(2027, 5, 10, 12)]) {
    const night = nightOf(ms, delhi)!;
    assert.ok(night.from >= ms && night.to > night.from);
    const list = tonight(ms, delhi);
    assert.ok(list.length > 0);
    for (const t of list) {
      assert.ok(t.from >= night.from && t.to <= night.to && altAz(t.key, t.best, delhi).alt >= 6);
      assert.ok(altAz('sun', t.best, delhi).alt < -5.8);
    }
  }
});

test('रास्ता: उगने से डूबने तक, अभी वाला पल इसी बीच में', () => {
  const p = dayPath('moon', now, delhi);
  assert.ok(p[0].t < now && p.at(-1)!.t > now && p.length > 25);
  assert.ok(Math.abs(p[0].v[2]) < 0.03 && Math.abs(p.at(-1)!.v[2]) < 0.03);
  assert.equal(dayPath('rahu', now, delhi).length, 0);
});

test('चाँद: 22 जनवरी 2027 पूर्णिमा, 7 जनवरी अमावस्या', () => {
  const m = moonPhase(now);
  assert.equal(new Date(m.full).toISOString().slice(0, 10), '2027-01-22');
  assert.equal(new Date(m.dark).toISOString().slice(0, 10), '2027-01-07');
  assert.ok(!m.waxing && m.lit > 0.8 && m.lit < 0.83);
});

test('बृहस्पति के चाँद अपनी असली सीमा के अंदर, शनि के छल्ले 27° से कम झुके', () => {
  const most = { io: 6.1, europa: 9.6, ganymede: 15.3, callisto: 26.8 };
  for (let d = 0; d < 40; d++) {
    const n = closeFacts('jupiter', now + d * 7.3e6)!;
    assert.equal(n.moons.length, 4);
    for (const m of n.moons) assert.ok(Math.hypot(m.x, m.y) < most[m.id], `${m.id} ${m.x}`);
  }
  assert.ok(Math.abs(closeFacts('saturn', now)!.ring) < 27);
});

test('ग्रहण: दिल्ली से 2 अगस्त 2027 का आंशिक सूर्य ग्रहण, और चित्र उसी समय छूना शुरू करता है', () => {
  const list = nextEclipses(now, delhi);
  assert.deepEqual(list.map((e) => [e.kind, e.type, new Date(e.peak).toISOString().slice(0, 10)]), [['sun', 'partial', '2027-08-02'], ['moon', 'partial', '2028-07-06'], ['moon', 'total', '2028-12-31']]);
  for (const e of list)
    for (const t of [e.start, e.end]) {
      const q = eclipseAt(e.kind, t, delhi);
      const touch = (e.kind === 'sun' ? q.sun : q.umbra) + q.moon;
      assert.ok(Math.abs(Math.hypot(q.x, q.y) - touch) < 0.03, `${e.kind} ${Math.hypot(q.x, q.y)} ${touch}`);
    }
});

test('ग्रह की सूचना: सिर्फ़ रात में, उगने से 10 मिनट पहले, और सर्वर की सीमा के अंदर', () => {
  const calls = planetCalls('jupiter', now, delhi, 20);
  assert.ok(calls.length > 15);
  for (const c of calls) {
    assert.ok(c.at > now && altAz('sun', c.at + 600000, delhi).alt < -5);
    if (c.kind === 'rise') assert.ok(Math.abs(altAz('jupiter', c.at + 600000, delhi).alt) < 1.2);
  }
  const only = buildAlerts(new Date(now), delhi, { rahu: false, abhijit: false, festival: false, planets: ['jupiter'] });
  assert.ok(only.every((e) => e.tag === 'sky-jupiter' || e.tag === 'renew'));
  const all = buildAlerts(new Date(now), delhi, { rahu: true, abhijit: true, festival: true, planets: ['moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'] });
  assert.ok(all.length <= MAX_EVENTS);
  assert.equal(all.at(-1)!.tag, 'renew');
  assert.equal(cleanEvents(all, now)!.length, all.length);
  assert.ok(cleanEvents(all, now)!.some((e) => e.url === '/universe'));
});

test('कार्ड के शब्द: सबके लिए हैं, राहु-केतु के कारक नहीं; क्विज़ में सही नाम हमेशा विकल्पों में', () => {
  for (const k of ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'] as const) {
    assert.ok(planetSky(k, false).length > 20 && planetSky(k, true).length > 20);
    assert.equal(planetMeans(k, false) === null, k === 'rahu' || k === 'ketu');
  }
  for (let i = 0; i < 27; i++) for (const en of [true, false]) assert.ok(Object.values(nakFacts(i, en)).every((s) => typeof s === 'string' && s.length > 1));
  for (const up of [[1, 2, 3, 4, 5, 6], [2]]) {
    const q = makeQuiz(up);
    assert.equal(new Set(q.map((x) => x.ask)).size, 5);
    for (const { ask, options } of q) assert.ok(options.includes(ask) && new Set(options).size === 4);
  }
});

test('तीर वाली छोटी पट्टी: असर गोचर के नियम से, उपाय सिर्फ़ जब ज़रूरत हो, तारा 3, 5, 7 पर सावधानी', () => {
  let good = 0;
  for (let r = 0; r < 12; r++) {
    const b = planetBrief('venus', r, 4, 'गाय को भोजन', false);
    assert.ok(b.main.length > 3);
    if (b.tone === 'good') { good++; assert.equal(b.care, null); } else assert.match(b.care!, /लाल किताब/);
  }
  assert.ok(good > 0 && good < 12);
  assert.match(planetBrief('sun', 3, null, null, false).care!, /सीधे/);
  // जन्म नक्षत्र अश्विनी: कृत्तिका विपत् (पूरी वर्जित), पूर्वा फाल्गुनी दूसरी आवृत्ति की संपत्, मूल तीसरी आवृत्ति का जन्म तारा
  assert.equal(nakBrief(2, 0, false).tone, 'care');
  assert.equal(nakBrief(11, 0, false).tone, 'mixed');
  assert.match(nakBrief(11, 0, false).care!, /चरण 1/);
  assert.equal(nakBrief(20, 0, false).care, null);
  assert.equal(nakBrief(1, 0, false).tone, 'good');
  assert.equal(nakBrief(0, 0, false).tone, null);
});
