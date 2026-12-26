import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { drishtiSigns } from '../src/lib/drishti';
import { NAKSHATRA_NAMES_HI } from '../src/lib/jyotishCore';
import { getTrueLahiriAyanamsa } from '../src/lib/highPrecisionEphemeris';
import { lonLat, skyToEcliptic } from '../src/lib/phoneToEcliptic';
import { skyVector } from '../src/lib/pointSky';
import { DIAL, NAK_SHORT_HI, dialPoint, nakshatraAt, eclipticToSky, seatPlanets } from '../src/lib/skyDial';
import { calculateLocalSkyDome } from '../src/lib/skyDomeAstronomy';

const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;

test('राशि चक्र: चुना ग्रह नीचे बीच में, अगली राशि दाईं ओर (घड़ी की उलटी दिशा)', () => {
  const [x, y] = dialPoint(122, 100, 122);
  assert.ok(Math.abs(x - DIAL.cx) < 1e-6 && y > DIAL.cy);
  assert.ok(dialPoint(152, 100, 122)[0] > DIAL.cx);
});

test('पास के ग्रह अलग घेरों पर बैठें, अंश कभी न बदले', () => {
  for (let i = 0; i < 400; i++) {
    const ps = calculateLocalSkyDome(new Date(2026, 0, 1 + i * 9, 12), 720, delhi).bodies.map((b) => ({ key: b.key, lon: b.siderealLon }));
    const seats = seatPlanets(ps);
    const at = ps.map((p) => ({ k: p.key, x: seats[p.key] * Math.cos((p.lon * Math.PI) / 180), y: seats[p.key] * Math.sin((p.lon * Math.PI) / 180) }));
    for (const a of at) for (const b of at) if (a.k < b.k) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 9, `${i} ${a.k} ${b.k} ${Math.hypot(a.x - b.x, a.y - b.y)}`);
  }
});

test('नक्षत्र: 27 स्थिर खाने, और पंचांग वाली गिनती से मेल', () => {
  assert.equal(NAK_SHORT_HI.length, 27);
  assert.deepEqual(nakshatraAt(0), { index: 0, pada: 1 });
  assert.deepEqual(nakshatraAt(120.01), { index: 9, pada: 1 }); // मघा सिंह से शुरू
  assert.deepEqual(nakshatraAt(359.99), { index: 26, pada: 4 });
  for (let i = 0; i < 60; i++)
    for (const b of calculateLocalSkyDome(new Date(2026, 0, 1 + i * 11, 12), 720, delhi).bodies) assert.equal(NAKSHATRA_NAMES_HI[nakshatraAt(b.siderealLon).index], b.nakshatraNameHi);
});

test('तारों की दिशा: भोगांश से आसमान और वापस एक ही, और ग्रह की असली जगह से मेल', () => {
  const ms = Date.UTC(2026, 11, 26, 16, 0);
  const to = skyToEcliptic(ms, delhi.lat, delhi.lon, getTrueLahiriAyanamsa(ms / 86400000 + 2440587.5));
  const back = lonLat(to(eclipticToSky(to)(83.3, -5.1)));
  assert.ok(Math.abs(back.lon - 83.3) < 1e-6 && Math.abs(back.lat + 5.1) < 1e-6);
  const saturn = calculateLocalSkyDome(new Date(2026, 11, 26, 12), 21 * 60 + 30, delhi).bodies.find((b) => b.key === 'saturn')!;
  const real = skyVector(saturn.azimuthDeg, saturn.altitudeDeg);
  const mine = eclipticToSky(to)(saturn.siderealLon, lonLat(to(real)).lat);
  assert.ok(real[0] * mine[0] + real[1] * mine[1] + real[2] * mine[2] > 0.9999);
});

test('दृष्टि: सिंह का बृहस्पति धनु, कुंभ और मेष को देखता है; राहु की नहीं दिखाते', () => {
  assert.deepEqual(drishtiSigns('jupiter', 4).map((x) => x.rashi), [8, 10, 0]);
  assert.deepEqual(drishtiSigns('rahu', 4), []);
});
