import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { gocharFal } from '../src/lib/bookRules';
import { cityAtLocal } from '../src/lib/cityTime';
import { askAbout, checkCount, keyOf } from '../src/lib/dayCheck';
import { makeHash, readHash } from '../src/lib/matchLink';
import { lookAngles, project, skyVector, viewAt, viewFrom } from '../src/lib/pointSky';
import { buildAlerts } from '../src/lib/pushAlerts';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';
import { buildYearStory, storyYear } from '../src/lib/yearStory';
import { cleanEvents } from '../worker/webpush';

const delhi = INDIAN_CITIES.find((c) => c.id === 'delhi')!;
const near = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test('मिलान का लिंक वही विवरण लौटाता है, टूटा या बदला लिंक नहीं खुलता', () => {
  const boy = { name: 'आरव शर्मा', date: '2003-02-14', time: '08:20', cityId: 'delhi' };
  const girl = { name: 'Riya', date: '2004-11-02', time: '22:15', cityId: 'mumbai' };
  assert.deepEqual(readHash(makeHash({ boy, girl: null })), { boy, girl: null });
  assert.deepEqual(readHash(makeHash({ boy, girl })), { boy, girl });
  assert.ok(makeHash({ boy, girl }).startsWith('#r='));
  assert.equal(readHash(makeHash({ boy, girl }).slice(0, -5)), null);
  assert.equal(readHash('#m=!!!'), null);
  assert.equal(readHash(makeHash({ boy: { ...boy, date: '2003-02-31' }, girl: null })), null);
  assert.equal(readHash(makeHash({ boy: { ...boy, cityId: 'nowhere' }, girl: null })), null);
  assert.equal(readHash(makeHash({ boy: { ...boy, name: '<b>x</b>' }, girl: null }))?.boy?.name.includes('<'), false);
});

test('फ़ोन की दिशा: सीधा खड़ा फ़ोन उत्तर देखता है, सपाट फ़ोन नीचे', () => {
  let a = lookAngles(viewFrom(0, 90, 0));
  near(a.alt, 0); near(Math.min(a.az, 360 - a.az), 0);
  a = lookAngles(viewFrom(270, 90, 0)); // alpha उल्टी घड़ी की दिशा में बढ़ता है: 270 = पूर्व
  near(a.az, 90); near(a.alt, 0);
  near(lookAngles(viewFrom(0, 0, 0)).alt, -90);
  near(lookAngles(viewFrom(0, 130, 0)).alt, 40);
  const v = viewFrom(180, 120, 0); // दक्षिण, 30° ऊपर
  const p = project(v, skyVector(180, 30), 60);
  near(p.x, 0); near(p.y, 0); near(p.off, 0, 1e-4);
  assert.ok(project(v, skyVector(190, 30), 60).x > 0, 'दक्षिण देखते हुए पश्चिम दाएँ');
  assert.ok(project(v, skyVector(180, 45), 60).y < 0, 'ज़्यादा ऊँचा ऊपर');
  assert.equal(project(v, skyVector(0, 0), 60).front, false);
  const w = viewAt(200, 25);
  near(lookAngles(w).az, 200); near(lookAngles(w).alt, 25);
});

test('रात का सवाल: शाम को आज का, सुबह कल का; गिनती 30 दिन की', () => {
  assert.equal(askAbout(new Date(2027, 0, 5, 17), []), null);
  assert.equal(keyOf(askAbout(new Date(2027, 0, 5, 18), [])!), '2027-01-05');
  assert.equal(askAbout(new Date(2027, 0, 5, 8), []), null);
  const old = [{ who: 'a', date: '2027-01-03', answer: 'yes' as const }];
  assert.equal(keyOf(askAbout(new Date(2027, 0, 5, 8), old)!), '2027-01-04');
  assert.deepEqual(checkCount([...old, { who: 'a', date: '2026-11-01', answer: 'yes' }, { who: 'a', date: '2027-01-04', answer: 'part' }], new Date(2027, 0, 5)), { total: 2, yes: 1, part: 1 });
});

test('सूचनाएँ: राहुकाल से ठीक 10 मिनट पहले, सर्वर की सीमा के अंदर', () => {
  const now = new Date(Date.UTC(2026, 11, 26, 6, 30));
  const all = buildAlerts(now, delhi, { rahu: true, abhijit: true, festival: true });
  assert.ok(all.length > 60);
  assert.deepEqual(all.map((e) => e.at), all.map((e) => e.at).sort((a, b) => a - b));
  assert.ok(all.every((e) => e.at > now.getTime()));
  const p = calculateVedicPanchang(new Date(2026, 11, 28, 12), delhi);
  const start = p.ashubhKaals.find((k) => k.id === 'rahu-kaal')!.startMinutes;
  const want = Date.UTC(2026, 11, 28) + (start - 10 - cityAtLocal(delhi, 2026, 12, 28).tzOffset * 60) * 60000;
  assert.ok(all.some((e) => e.tag === 'rahu' && Math.abs(e.at - want) < 1000));
  assert.equal(cleanEvents(all, now.getTime())!.length, all.length);
  assert.ok(all.some((e) => e.title.includes('सफला एकादशी')));
  assert.equal(buildAlerts(now, delhi, { rahu: false, abhijit: false, festival: false }).length, 0);
});

test('साल की कहानी: हिस्से पूरे साल को ढकते हैं और पाठ वही जो गोचर के नियम में है', () => {
  assert.equal(storyYear(new Date(2026, 11, 26)), 2027);
  assert.equal(storyYear(new Date(2027, 4, 1)), 2027);
  const birth = { name: 'रिया', birthDateStr: '1999-03-14', birthTimeStr: '06:20' };
  const k = calculateVedicKundali({ ...birth, city: delhi });
  const d = calculateVimshottariDasha({ ...birth, cityId: 'delhi', cityNameHi: delhi.nameHi, tzOffset: 5.5, isDefault: false }, new Date(2026, 11, 26));
  const s = buildYearStory(k, d, delhi, delhi, 2027);
  assert.equal(s.cards.length, 6);
  const moon = k.planets.find((p) => p.key === 'moon')!.rashiIndex;
  for (const c of s.cards) {
    const sets = c.id === 'phase' ? [c.parts] : c.id === 'big' ? c.rows.map((r) => r.parts) : [];
    for (const parts of sets) {
      assert.equal(parts[0].from, 0);
      assert.equal(parts.at(-1)!.to, 1);
      parts.slice(1).forEach((p, i) => near(p.from, parts[i].to, 1e-6));
    }
    if (c.id === 'months') {
      assert.ok(c.strong.length >= 2 && c.strong.length <= 5, String(c.strong.length));
      assert.ok(c.strong.every((p) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].some((h) => gocharFal('sun', h).tone === 'good' && gocharFal('sun', h).hi === p.textHi)));
    }
  }
  assert.ok(moon >= 0);
});
