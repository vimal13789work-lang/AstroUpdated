import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { drishtiSigns } from '../src/lib/drishti';
import { getTrueLahiriAyanamsa } from '../src/lib/highPrecisionEphemeris';
import { NAKSHATRA_NAMES_HI } from '../src/lib/jyotishCore';
import { lonLat, skyToEcliptic } from '../src/lib/phoneToEcliptic';
import { lookAngles, skyVector, viewAt, type V3 } from '../src/lib/pointSky';
import { buildPathFromRoute, HUB_TABS } from '../src/lib/appRouter';
import { calculateLocalSkyDome } from '../src/lib/skyDomeAstronomy';
import { NAK_STARS, STARS, dot, easeView, equatorial, lensScale, pick, place, riseAndSet, starsToSky, turnBy, yawView, type Lens } from '../src/lib/universe';
import { NAK_SYMBOLS } from '../src/components/universe/symbols';

const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const D = Math.PI / 180;
const off = (a: V3, b: V3) => Math.acos(Math.min(1, dot(a, b))) / D;

test('तारे: 5000 से ज़्यादा, सबसे चमकीला पहले, और 27 नक्षत्र ब्रह्मगुप्त की गिनती से', () => {
  assert.ok(STARS.length / 5 > 5000);
  assert.ok(STARS[3] < -1);
  assert.deepEqual(NAK_STARS.map((s) => s.length), [2, 3, 6, 5, 3, 1, 2, 1, 6, 6, 2, 2, 5, 1, 1, 2, 4, 3, 2, 4, 4, 3, 5, 1, 2, 2, 1]);
  assert.equal(NAK_SYMBOLS.length, 27);
});

test('नक्षत्र के तारे अपने ही क्रम में हैं: आसमान में भोगांश हर नक्षत्र के खाने के पास', () => {
  const ms = Date.UTC(2026, 11, 27, 16);
  const m = starsToSky(ms, delhi.lat, delhi.lon);
  const to = skyToEcliptic(ms, delhi.lat, delhi.lon, getTrueLahiriAyanamsa(ms / 86400000 + 2440587.5));
  NAK_STARS.forEach((list, i) => {
    const e = list.map((v) => lonLat(to(turnBy(m, v))));
    const near = Math.min(...e.map((q) => Math.abs((((q.lon - (i + 0.5) * (360 / 27)) % 360) + 540) % 360 - 180)));
    assert.ok(near < 14, `${NAKSHATRA_NAMES_HI[i]} ${near.toFixed(1)}`);
  });
});

test('तारे और ग्रह एक ही आसमान में: चित्रा 180° के पास, और रोहिणी तारा असली ऊँचाई पर', () => {
  const ms = Date.UTC(2026, 11, 27, 17);
  const to = skyToEcliptic(ms, delhi.lat, delhi.lon, getTrueLahiriAyanamsa(ms / 86400000 + 2440587.5));
  const spica = lonLat(to(turnBy(starsToSky(ms, delhi.lat, delhi.lon), NAK_STARS[13][0])));
  assert.ok(Math.abs(spica.lon - 180) < 0.3 && Math.abs(spica.lat + 2.05) < 0.1, JSON.stringify(spica));
  // ध्रुव तारा हमेशा उत्तर में, अक्षांश जितना ऊपर
  const polaris = turnBy(starsToSky(ms, delhi.lat, delhi.lon), equatorial(37.95, 89.26));
  assert.ok(off(polaris, skyVector(0, delhi.lat)) < 1.2);
});

test('फ़ोन जिधर, ग्रह उधर: साल भर, चार शहर, नौ ग्रह बीच में आते हैं और छूने पर वही मिलते हैं', () => {
  for (const id of ['delhi', 'mumbai', 'chennai', 'kolkata']) {
    const c = INDIAN_CITIES.find((q) => q.id === id);
    if (!c) continue;
    for (let i = 0; i < 12; i++)
      for (const b of calculateLocalSkyDome(new Date(2026, i, 5, 12), (i * 137) % 1440, c).bodies) {
        const v = skyVector(b.azimuthDeg, b.altitudeDeg);
        const l: Lens = { view: viewAt(b.azimuthDeg, b.altitudeDeg), w: 390, h: 700, fov: 66 };
        const [x, y, depth] = place(l, lensScale(l), v);
        assert.ok(Math.abs(x - 195) < 1e-6 && Math.abs(y - 350) < 1e-6 && depth > 0.999);
        assert.ok(off(pick(l, x, y), v) < 1e-4);
      }
  }
});

test('पर्दा: दाईं ओर दक्षिण-पश्चिम जब सामने दक्षिण हो, चौड़ाई fov जितनी, pick और place उलटे', () => {
  const l: Lens = { view: viewAt(180, 0), w: 400, h: 800, fov: 60 };
  const k = lensScale(l);
  assert.ok(Math.abs(place(l, k, skyVector(210, 0))[0] - 400) < 1e-6);
  assert.ok(place(l, k, skyVector(180, 10))[1] < 400);
  const p = place(l, k, skyVector(195, 12));
  assert.ok(off(pick(l, p[0], p[1]), skyVector(195, 12)) < 1e-4);
});

test('उँगली से दिशा ठीक करना और नरम चाल', () => {
  assert.ok(Math.abs(lookAngles(yawView(viewAt(100, 20), 15)).az - 115) < 1e-6);
  let v = viewAt(0, 10);
  const goal = viewAt(170, 60);
  let n = 0;
  for (let gap = 1; gap > 0 && n < 400; n++) ({ view: v, gap } = easeView(v, goal, 0.2));
  assert.ok(n < 100 && off(v.look, goal.look) < 0.05, `${n}`);
  assert.ok(Math.abs(dot(v.look, v.up)) < 1e-6 && Math.abs(dot(v.right, v.up)) < 1e-6);
});

test('उगना-डूबना: सूरज सुबह उगे, राहु का नहीं; रास्ता और टैब', () => {
  const r = riseAndSet('sun', Date.UTC(2026, 11, 26, 19), delhi)!;
  const ist = new Date(r.rise! + 5.5 * 3600000);
  assert.ok(ist.getUTCHours() === 7 && ist.getUTCMinutes() < 25, ist.toISOString());
  assert.equal(riseAndSet('rahu', Date.now(), delhi), null);
  assert.ok(HUB_TABS.has('universe'));
  assert.ok(typeof buildPathFromRoute === 'function');
  assert.deepEqual(drishtiSigns('mars', 0).map((q) => q.rashi), [3, 6, 7]);
});
