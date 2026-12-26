import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { getTrueLahiriAyanamsa } from '../src/lib/highPrecisionEphemeris';
import { lonLat, modelLat, modelView, skyToEcliptic } from '../src/lib/phoneToEcliptic';
import { skyVector, viewAt, viewFrom } from '../src/lib/pointSky';
import { calculateLocalSkyDome } from '../src/lib/skyDomeAstronomy';

const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

test('आसमान में ग्रह की ओर फ़ोन करें तो 3D मॉडल में उसी ग्रह का भोगांश मिले: 4 शहर, साल भर', () => {
  let seen = 0;
  for (const id of ['delhi', 'chennai', 'london', 'sydney']) {
    const city = INDIAN_CITIES.find((c) => c.id === id)!;
    for (let i = 0; i < 24; i++) {
      const day = new Date(2027, 0, 1 + i * 15, 12);
      const minute = (i * 173) % 1440;
      // बिना गर्मियों की घड़ी वाले दिनों में ही सीधा UTC
      if (id === 'london' || id === 'sydney') { if (i > 3) continue; }
      const off = id === 'sydney' ? 11 : city.tzOffset;
      const ms = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) + (minute - off * 60) * 60000;
      const to = skyToEcliptic(ms, city.lat, city.lon, getTrueLahiriAyanamsa(ms / 86400000 + 2440587.5));
      for (const b of calculateLocalSkyDome(day, minute, city).bodies) {
        if (b.altitudeDeg < 12) continue; // नीचे हवा प्रकाश को मोड़ती है
        const at = lonLat(to(skyVector(b.azimuthDeg, b.altitudeDeg)));
        assert.ok(gap(at.lon, b.siderealLon) < 0.25, `${id} ${i} ${b.key} ${at.lon} ${b.siderealLon}`);
        seen++;
      }
    }
  }
  assert.ok(seen > 100, String(seen));
});

test('फ़ोन दाएँ घुमाएँ तो मॉडल का दायाँ हिस्सा आए, ऊपर उठाएँ तो ऊपर वाला', () => {
  const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
  const cross = (a: readonly number[], b: readonly number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let h = 0; h < 24; h += 3) {
    const to = skyToEcliptic(Date.UTC(2027, 0, 5, h), delhi.lat, delhi.lon, 24.2);
    for (const [az, alt] of [[180, 40], [90, 25], [270, 30], [120, 60]]) {
      const now = modelView(viewAt(az, alt), to);
      assert.ok(Math.abs(dot(now.dir, now.up)) < 1e-6);
      // कैमरा dir पर, केंद्र की ओर: दायाँ = देखने की दिशा x ऊपर
      const right = cross(now.dir.map((x) => -x), now.up);
      assert.ok(dot(modelView(viewAt(az + 4, alt), to).dir, right) > 0, `right ${h} ${az}`);
      assert.ok(dot(modelView(viewAt(az, alt + 4), to).dir, now.up) > 0, `up ${h} ${az}`);
    }
  }
  assert.equal(modelLat(5), 11);
  assert.equal(modelLat(-90), -90);
  const v = modelView(viewFrom(10, 100, 5), skyToEcliptic(0, 28, 77, 24));
  assert.ok(Math.abs(Math.hypot(...v.up) - 1) < 0.2);
});
