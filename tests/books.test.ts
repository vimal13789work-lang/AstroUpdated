/** ताजिकनीलकण्ठी और बृहत्संहिता के नियम; जहाँ पुस्तक में हल किया उदाहरण है, उसी से मिलान */
import { appWall } from '../src/lib/cityTime';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { evaluateGocharVedhaAndAshtakavarga } from '../src/lib/advancedParashariEngine';
import { checkGochar, gocharFal, gocharHalf, gocharToday, janmaNakshatraFal } from '../src/lib/bookRules';
import { lagnaPurity } from '../src/lib/muhuratShuddhi';
import {
  HADDA, SEVEN, type Seven, type TajikaChart, dayTone, drishtiKala, haddaLord, harshaBala, isDayEntry, pairYoga, panchaVargiya, patyayini,
  sahamas, strengthOf, tajikaChart, tajikaDrekkanaLord, trirashiLord, workYoga, yearLord,
} from '../src/lib/tajika';
import { calculateVarshaDay, calculateVarshaMonths, calculateVarshaphal } from '../src/lib/varshaphalAndPrashna';
import { calculateVedicKundali } from '../src/lib/vedicKundali';
import { buildTwelveMonthMuhuratCalendar } from '../src/lib/vedicMuhuratCalendar';

const city = (id: string) => INDIAN_CITIES.find((c) => c.id === id)!;
const DELHI = city('delhi');
const person = (i: number) =>
  calculateVedicKundali({
    name: 'x', city: DELHI,
    birthDateStr: `${1950 + (i % 60)}-${String(((i * 7) % 12) + 1).padStart(2, '0')}-${String(((i * 5) % 28) + 1).padStart(2, '0')}`,
    birthTimeStr: `${String((i * 11) % 24).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`,
  });
const dms = (d: number, m: number, s: number) => d + m / 60 + s / 3600;
const SPEED: Record<Seven, number> = { sun: 1, moon: 13, mars: 0.5, mercury: 1.4, jupiter: 0.08, venus: 1.2, saturn: 0.03 };
const sky = (lon: Partial<Record<Seven, number>>, lagna = 0): TajikaChart => ({
  lagna, speed: SPEED, lon: { sun: 0, moon: 0, mars: 0, mercury: 0, jupiter: 0, venus: 0, saturn: 0, ...lon },
});

test('Five-fold strength matches the worked example in the book (Sun: 63;38 of 80, 15;54 of 20)', () => {
  // पृ. 33, 48, 52: सूर्य मेष 10;56;19, चन्द्र सिंह, मंगल मिथुन, बुध मीन, गुरु कर्क, शुक्र वृष, शनि मकर
  const c = sky({ sun: dms(10, 56, 19), moon: 130, mars: 70, mercury: 340, jupiter: 100, venus: 40, saturn: 276 }, 154.7);
  const b = panchaVargiya(c, 'sun');
  assert.equal(b.griha, 22.5);
  assert.ok(Math.abs(b.uchcha - dms(19, 53, 44)) < 0.01, String(b.uchcha));
  assert.equal(b.hadda, 7.5);
  assert.equal(b.drekkana, 10);
  assert.equal(b.navamsha, 3.75);
  assert.ok(Math.abs(b.total - dms(15, 54, 30)) < 0.02);
  assert.equal(strengthOf(b.total), 'strong');
});

test('Hadda parts add to 30 in every sign, and Tajika tables follow the verses', () => {
  for (const row of HADDA) {
    assert.equal(row.reduce((a, [, n]) => a + n, 0), 30);
    assert.equal(new Set(row.map(([p]) => p)).size, 5);
  }
  assert.equal(haddaLord(3), 'jupiter');
  assert.equal(haddaLord(29.9), 'saturn');
  assert.deepEqual([5, 15, 25].map((d) => tajikaDrekkanaLord(d)), ['mars', 'sun', 'venus']);
  assert.deepEqual([335, 345, 355].map((d) => tajikaDrekkanaLord(d)), ['saturn', 'jupiter', 'mars']);
  assert.equal(trirashiLord(95, true), 'venus');
  assert.equal(trirashiLord(95, false), 'mars');
  assert.equal(trirashiLord(125, true), 'jupiter');
});

test('Patyayini dasha matches the worked example (Saturn 82;55 days of 360)', () => {
  const c = sky({
    saturn: dms(6, 48, 54), sun: dms(7, 30, 6), mercury: dms(12, 16, 8), mars: dms(14, 32, 36), moon: dms(22, 9, 47), venus: dms(24, 31, 48), jupiter: dms(29, 35, 13),
  }, dms(18, 3, 54));
  const parts = patyayini(c);
  assert.deepEqual(parts.map((p) => p.who), ['saturn', 'sun', 'mercury', 'mars', 'lagna', 'moon', 'venus', 'jupiter']);
  assert.ok(Math.abs(parts[0].share * 360 - dms(82, 55, 18)) < 0.02);
  assert.ok(Math.abs(parts.reduce((a, p) => a + p.share, 0) - 1) < 1e-9);
});

test('Yogas use the faster planet’s own orb and match the book’s examples', () => {
  // चन्द्र तेज़: दीप्तांश 12; शनि का 9 मायने नहीं रखता
  assert.equal(pairYoga(sky({ moon: 1, saturn: 12 }), 'moon', 'saturn'), 'itthashala');
  assert.equal(pairYoga(sky({ mars: 1, saturn: 9.5 }), 'mars', 'saturn'), 'none');
  assert.equal(pairYoga(sky({ moon: 10, saturn: 10 }), 'moon', 'saturn'), 'purna');
  assert.equal(pairYoga(sky({ moon: 14, saturn: 10 }), 'moon', 'saturn'), 'ishrafa');
  assert.equal(pairYoga(sky({ moon: 29.5, saturn: 33 }), 'moon', 'saturn'), 'itthashala');
  assert.equal(pairYoga(sky({ moon: 5, saturn: 38 }), 'moon', 'saturn'), 'none');
  // नक्त (26-27): बुध सिंह 10, गुरु मीन 12, चन्द्र धनु 8 या वृष 11
  const nakta = workYoga(sky({ mercury: 130, jupiter: 342, moon: 41, sun: 200, mars: 200, venus: 200, saturn: 200 }), 'mercury', 'jupiter');
  assert.equal(nakta.id, 'nakta');
  assert.equal(nakta.via, 'moon');
  // यमया (29-30): शुक्र मेष 16, चन्द्र वृष 6, गुरु कर्क 10
  const yamaya = workYoga(sky({ venus: 8, moon: 36, jupiter: 100, sun: 200, mars: 200, mercury: 200, saturn: 200 }), 'venus', 'moon');
  assert.equal(yamaya.id, 'yamaya');
  assert.equal(yamaya.via, 'jupiter');
  // मणऊ (32-33): बुध कन्या 10, गुरु मीन 15, मंगल मिथुन 11
  assert.equal(workYoga(sky({ mercury: 160, jupiter: 345, mars: 71, sun: 200, moon: 200, venus: 200, saturn: 200 }), 'mercury', 'jupiter').id, 'manau');
});

test('Aspect strength follows the verse, and there is none in 2, 6, 8, 12', () => {
  assert.equal(drishtiKala(0, 60), 40);
  assert.equal(drishtiKala(0, 120), 45);
  assert.equal(drishtiKala(0, 180), 60);
  assert.equal(drishtiKala(0, 300), 10);
  assert.equal(drishtiKala(0, 45), 0);
  assert.equal(drishtiKala(0, 160), 0);
});

test('Year lord: five candidates, and it aspects the Lagna unless none does', () => {
  let nonSeeing = 0;
  for (let i = 0; i < 60; i++) {
    const k = person(i);
    const r = calculateVarshaphal(k, 2027, DELHI, new Date(2027, 5, 1));
    assert.equal(r.varshesh.candidates.length, 5);
    assert.deepEqual(r.varshesh.candidates.map((c) => c.role), ['natal-lagna', 'year-lagna', 'muntha', 'trirashi', 'day-night']);
    const mine = r.varshesh.candidates.filter((c) => c.planet === r.varshesh.planetKey);
    assert.ok(mine.length > 0);
    const seeing = r.varshesh.candidates.filter((c) => c.seesLagna);
    if (seeing.length && !mine[0].seesLagna) nonSeeing++;
    if (seeing.length) assert.ok(mine[0].strength >= Math.max(...seeing.map((c) => c.strength)) - 0.011);
    const sun = r.varshaKundali.planets.find((p) => p.key === 'sun')!;
    if (sun.house >= 8 && sun.house <= 11) assert.equal(r.isDayEntry, true);
    if (sun.house >= 2 && sun.house <= 5) assert.equal(r.isDayEntry, false);
    assert.ok(['good', 'mixed', 'care'].includes(r.yearTone));
    assert.ok(!/undefined|NaN/.test(JSON.stringify([r.varshesh, r.muntha, r.tajikaYogas, r.sahamas, r.domains])));
    // दोनों दशाएँ पूरा साल भरती हैं
    const span = (l: { startDate: Date; endDate: Date }[]) => (l[l.length - 1].endDate.getTime() - l[0].startDate.getTime()) / 86400000;
    assert.ok(Math.abs(span(r.muddaDashas) - 365.256) < 0.01 && Math.abs(span(r.patyayini) - 365.256) < 0.01);
    for (let j = 1; j < 9; j++) assert.equal(r.muddaDashas[j].startDate.getTime(), r.muddaDashas[j - 1].endDate.getTime());
  }
  assert.equal(nonSeeing, 0);
  const tied = yearLord(sky({ sun: 100, moon: 100, mars: 100, mercury: 100, jupiter: 100, venus: 100, saturn: 100 }, 100), 3, 3);
  assert.ok(SEVEN.includes(tied.planet));
});

test('Punya sahama: day formula, night formula, and one sign added when the Lagna is outside the arc', () => {
  // दिन: सूर्य 280, चन्द्र 20, लग्न 340 (बीच में) → 20 - 280 + 340 = 80
  const inside = sky({ sun: 280, moon: 20 }, 340);
  assert.equal(isDayEntry(inside), true);
  assert.equal(Math.round(sahamas(inside)[0].lon), 80);
  // दिन: लग्न 40 बीच में नहीं → 20 - 280 + 40 + 30 = 170
  assert.equal(Math.round(sahamas(sky({ sun: 280, moon: 20 }, 40))[0].lon), 170);
  // रात: सूर्य - चन्द्र + लग्न
  const night = sky({ sun: 100, moon: 20 }, 60);
  assert.equal(isDayEntry(night), false);
  assert.equal(Math.round(sahamas(night)[0].lon), 140);
});

test('Transit results: all 84 present, and the good houses equal those the engine votes with', () => {
  for (const i of [1, 9, 23]) {
    const k = person(i);
    for (const j of [2, 14, 31, 47]) {
      const g = evaluateGocharVedhaAndAshtakavarga(k, person(j), calculateAshtakavarga(k));
      for (const { fal } of gocharToday(k, person(j))) assert.equal(fal.tone === 'good', g[fal.planet]!.isRawGocharFavorable, `${fal.planet} ${fal.house}`);
    }
  }
  assert.equal(gocharFal('saturn', 3).verse, 40);
  assert.equal(gocharHalf('sun', 5), 'now');
  assert.equal(gocharHalf('saturn', 5), 'later');
  assert.equal(gocharHalf('jupiter', 5), null);
  for (let n = 0; n < 27; n++) assert.ok(janmaNakshatraFal(n).hi);
  assert.throws(() => checkGochar([{ planet: 'sun', house: 1, tone: 'good', hi: 'क', en: 'a', verse: 1 }]), /missing/);
});

test('Marriage: no Sunday, Tuesday or Saturday; Moon not with Sun, Mars, Saturn, Venus or between malefics', () => {
  const { byCategory } = buildTwelveMonthMuhuratCalendar(new Date(2027, 0, 1), city('varanasi'));
  assert.ok(byCategory.vivah.length >= 6, String(byCategory.vivah.length));
  for (const e of byCategory.vivah) {
    const [y, m, d] = e.dateKey.split('-').map(Number);
    assert.ok([1, 3, 4, 5].includes(new Date(y, m - 1, d).getDay()), e.dateKey);
  }
  const h = { sun: 11, moon: 2, mars: 3, mercury: 11, jupiter: 1, venus: 5, saturn: 6, rahu: 6, ketu: 12 };
  assert.ok(lagnaPurity('vivah', 2, h));
  assert.equal(lagnaPurity('vivah', 2, { ...h, venus: 2 }), null);
  assert.equal(lagnaPurity('vivah', 2, { ...h, moon: 4, mars: 3, saturn: 5 }), null);
});

test('tajikaChart reads the seven planets of a real chart', () => {
  const c = tajikaChart(person(4));
  assert.ok(SEVEN.every((p) => c.lon[p] >= 0 && c.lon[p] < 360 && c.speed[p] >= 0));
});

test('Harsha Bala: four places of 5 each (Shodasha-yoga 76)', () => {
  // दिन (सूर्य 280, लग्न 0): सूर्य 10वें में: पुरुष पक्ष + दिन = 10
  const c = sky({ sun: 280, moon: 75, jupiter: 315, saturn: 345, venus: 135 }, 0);
  assert.equal(isDayEntry(c), true);
  assert.equal(harshaBala(c, 'sun'), 10);
  assert.equal(harshaBala(c, 'moon'), 10); // तीसरे में: अपना स्थान + स्त्री पक्ष
  assert.equal(harshaBala(c, 'jupiter'), 15); // ग्यारहवें में: अपना स्थान + पुरुष पक्ष + दिन
  assert.equal(harshaBala(c, 'saturn'), 5); // बारहवें में: केवल अपना स्थान
  assert.equal(harshaBala(c, 'venus'), 5);
});

test('Sahamas: all the named points, each a valid longitude; day and night swap where the verse says so', () => {
  const day = sky({ sun: 280, moon: 20, mars: 50, mercury: 270, jupiter: 100, venus: 300, saturn: 200 }, 10);
  const all = sahamas(day);
  assert.equal(new Set(all.map((x) => x.id)).size, 44);
  assert.ok(all.every((x) => x.lon >= 0 && x.lon < 360));
  const at = (id: string) => all.find((x) => x.id === id)!.lon;
  // कर्म: मंगल - बुध + लग्न = 50 - 270 + 10 = 150; लग्न बीच में है
  assert.equal(Math.round(at('karma')), 150);
  // भ्रातृ: गुरु - शनि + लग्न = 270; लग्न 200 से 100 के बीच में है
  assert.equal(Math.round(at('bhratri')), 270);
});

test('Month entry: the Sun moves one sign each month and the first month is the year entry', () => {
  const k = person(7);
  const y = calculateVarshaphal(k, 2026, DELHI, new Date('2026-06-15T00:00:00Z'));
  const m = calculateVarshaMonths(k, y, DELHI, new Date('2026-06-15T00:00:00Z'));
  assert.equal(m.length, 12);
  assert.ok(Math.abs(m[0].startDate.getTime() - y.solarReturnDate.getTime()) < 120000);
  assert.equal(m[0].lagnaIndex, y.varshaKundali.lagnaRashiIndex);
  for (let i = 1; i < 12; i++) {
    const days = (m[i].startDate.getTime() - m[i - 1].startDate.getTime()) / 86400000;
    assert.ok(days > 29 && days < 32, `${i}: ${days}`);
  }
});

test('Day entry: starts within a day before the chosen moment; none outside the year', () => {
  const k = person(7);
  const now = new Date('2026-06-15T06:00:00Z');
  const y = calculateVarshaphal(k, 2026, DELHI, now);
  for (const probe of [30, 100, 200, 350]) {
    // इंजन को शहर की घड़ी का समय चाहिए, असली पल नहीं (build का सर्वर UTC पर चलता है)
    const at = y.solarReturnDate.getTime() + probe * 86400000;
    const when = appWall(at, DELHI);
    const d = calculateVarshaDay(k, y, calculateVarshaMonths(k, y, DELHI, when), DELHI, when)!;
    const gap = (at - d.startDate.getTime()) / 86400000;
    assert.ok(gap >= -0.001 && gap < 1.06, String(gap));
  }
  const before = appWall(y.solarReturnDate.getTime() - 5 * 86400000, DELHI);
  assert.equal(calculateVarshaDay(k, y, calculateVarshaMonths(k, y, DELHI, before), DELHI, before), null);
});

test('Day result follows verses 18-19', () => {
  // लग्न 0: शुभ 1, 4, 10 में; पाप 3, 6, 11 में
  assert.equal(dayTone(sky({ mercury: 5, jupiter: 95, venus: 275, sun: 65, mars: 155, saturn: 305, moon: 45 }, 0), ['sun']), 'good');
  // चारों स्वामी आठवें में पाप के साथ
  assert.equal(dayTone(sky({ mars: 215, saturn: 220, sun: 225, mercury: 35, jupiter: 35, venus: 35, moon: 40 }, 0), ['mars', 'saturn', 'sun', 'mars']), 'care');
});
