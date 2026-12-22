import assert from 'node:assert/strict';
import test from 'node:test';
import { INDIAN_CITIES } from '../src/data/indianCities';
import { calculateAshtakavarga } from '../src/lib/ashtakavarga';
import { clockShiftAtBirth, tzOffsetAtLocal } from '../src/lib/cityTime';
import { buildCombinedVerdict } from '../src/lib/combinedVerdict';
import { clockToGhati, ghatiToClock } from '../src/lib/ghatiPal';
import { analyzeKundaliYogas } from '../src/lib/kundaliYogas';
import { calculateKundaliDoshas, calculateVedicKundali } from '../src/lib/vedicKundali';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { calculateVimshottariDasha } from '../src/lib/vimshottariDasha';

const city = (id: string) => INDIAN_CITIES.find((c) => c.id === id)!;
const chart = (id: string, d: string, t: string) => calculateVedicKundali({ name: 'P', birthDateStr: d, birthTimeStr: t, city: city(id) });
const at = (id: string, d: string, min = 600) => {
  const [y, m, day] = d.split('-').map(Number);
  return tzOffsetAtLocal(id, city(id).tzOffset, y, m, day, min);
};

test('Clock offset follows the date: war time in India, summer time abroad', () => {
  for (const [id, d, want] of [
    ['delhi', '1942-08-31', 5.5], ['delhi', '1942-09-01', 6.5], ['delhi', '1945-10-14', 6.5], ['delhi', '1945-10-15', 5.5],
    ['delhi', '1990-05-14', 5.5], ['delhi', '1905-05-14', 5.5], ['london', '1995-07-15', 1], ['london', '1995-01-15', 0], ['london', '1970-01-15', 1],
    ['newyork', '1995-07-15', -4], ['newyork', '1995-12-15', -5], ['sydney', '1995-01-15', 11], ['sydney', '1995-07-15', 10],
    ['singapore', '1975-05-01', 7.5], ['dubai', '1995-07-15', 4], ['kathmandu', '1980-01-01', 5.5],
  ] as const) assert.equal(at(id, d), want, `${id} ${d}`);
  assert.equal(at('delhi', '1942-09-01', 0), 6.5);
  assert.equal(clockShiftAtBirth('delhi', '1944-01-05', '10:00'), 1);
  assert.equal(clockShiftAtBirth('delhi', '1990-01-05', '10:00'), 0);
  // 10 बजे युद्ध-काल की घड़ी = 9 बजे मानक समय
  const war = chart('delhi', '1944-06-15', '10:00');
  assert.equal(war.city.tzOffset, 6.5);
  const same = calculateVedicKundali({ name: 'P', birthDateStr: '1944-06-15', birthTimeStr: '09:00', city: { ...city('delhi'), id: 'x', tzOffset: 5.5001 } });
  assert.ok(Math.abs(war.lagnaDegreeInRashi - same.lagnaDegreeInRashi) < 0.05);
  assert.equal(war.lagnaRashiIndex, same.lagnaRashiIndex);
  // दशा भी उसी पल से
  const dasha = (tz: number, id: string, t: string) =>
    calculateVimshottariDasha({ birthDateStr: '1995-07-15', birthTimeStr: t, cityId: id, cityNameHi: '', tzOffset: tz, isDefault: false }, new Date(2026, 11, 22));
  assert.equal(dasha(0, 'london', '10:00').activeMahadasha.endDate.getTime(), dasha(0, 'nowhere', '09:00').activeMahadasha.endDate.getTime());
  // गर्मियों में लंदन का सूर्योदय घड़ी के हिसाब से 4:45 के आसपास
  const p = calculateVedicPanchang(new Date(2026, 5, 21), city('london'));
  assert.ok(p.sunriseMinutes > 275 && p.sunriseMinutes < 290, String(p.sunriseMinutes));
});

test('Ghati-pal from an old paper becomes clock time and back', () => {
  const base = { cityId: 'delhi', dateStr: '1990-05-14', from: 'sunrise' as const };
  const zero = ghatiToClock({ ...base, ghati: 0, pal: 0 })!;
  assert.equal(zero.timeStr, zero.baseTimeStr);
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  assert.ok(min(zero.timeStr) > 325 && min(zero.timeStr) < 340, zero.timeStr);
  const ten = ghatiToClock({ ...base, ghati: 10, pal: 30 })!;
  assert.ok(Math.abs(min(ten.timeStr) - min(zero.timeStr) - 252) <= 1, 'दस घटी तीस पल = 4 घंटे 12 मिनट');
  const night = ghatiToClock({ ...base, ghati: 50, pal: 0 })!;
  assert.equal(night.dateStr, '1990-05-15');
  assert.ok(night.crossesMidnight);
  const next = ghatiToClock({ ...base, dateStr: '1990-05-15', ghati: 50, pal: 0, dateIsAfterMidnight: true })!;
  assert.deepEqual([next.dateStr, next.timeStr], [night.dateStr, night.timeStr]);
  const eve = ghatiToClock({ ...base, from: 'sunset', ghati: 1, pal: 0 })!;
  assert.ok(min(eve.timeStr) > 19 * 60 && min(eve.timeStr) < 19 * 60 + 45, eve.timeStr);
  assert.equal(ghatiToClock({ ...base, ghati: 60, pal: 0 }), null);
  assert.equal(ghatiToClock({ ...base, dateStr: '', ghati: 1, pal: 0 }), null);
  for (const [id, d, t] of [['delhi', '1990-05-14', '14:20'], ['kolkata', '1961-12-31', '02:10'], ['delhi', '1944-06-15', '09:33'], ['london', '1995-07-15', '01:05']] as const) {
    const g = clockToGhati(id, d, t)!;
    const back = ghatiToClock({ cityId: id, dateStr: d, ghati: g.ghati, pal: g.pal, from: 'sunrise', dateIsAfterMidnight: g.afterMidnight })!;
    assert.equal(back.dateStr, d);
    assert.ok(Math.abs(min(back.timeStr) - min(t)) <= 1, `${id} ${d} ${t} -> ${back.timeStr}`);
  }
});

test('Each area gets its own house lord, dasha and transit effect, and small changes do not jump', () => {
  const now = new Date('2026-12-22T06:30:00Z');
  const run = (t: string) => {
    const kundali = chart('delhi', '1990-05-14', t);
    return buildCombinedVerdict({
      kundali, transitKundali: chart('delhi', '2026-12-22', '12:00'), ashtakavargaReport: calculateAshtakavarga(kundali), doshReport: calculateKundaliDoshas(kundali),
      yogasReport: analyzeKundaliYogas(kundali), date: now,
      dasha: calculateVimshottariDasha({ birthDateStr: '1990-05-14', birthTimeStr: t, cityId: 'delhi', cityNameHi: '', tzOffset: 5.5, isDefault: false }, now),
    });
  };
  const v = run('06:20');
  const values = (id: string) => new Set(v.areas.map((a) => a.evidence.find((e) => e.id === id)!.value!.toFixed(3)));
  assert.ok(values('dasha').size >= 4 && values('transit').size >= 3 && values('lord').size >= 4);
  assert.match(v.areas[0].evidence.find((e) => e.id === 'lord')!.technicalHi, /भाव 10 का स्वामी/);
  const w = run('06:22');
  v.areas.forEach((a, i) => assert.ok(Math.abs(a.score - w.areas[i].score) <= 5, `${a.id} ${a.score} ${w.areas[i].score}`));
});
