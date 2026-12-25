import test from 'node:test';
import assert from 'node:assert/strict';
import { PAKSHI_SUB_MINUTES, buildPanchapakshiSchedule, deriveBirthPakshi, pakshiActivityAt, pakshiRelation, type PakshiBirdId } from '../src/lib/panchapakshi';
import { calculateVedicPanchang } from '../src/lib/vedicPanchang';
import { INDIAN_CITIES } from '../src/data/indianCities';

// पुलिप्पाणि (1993): गिद्ध V, उल्लू O, कौआ C, मुर्गा K, मोर P
const B = 'VOCKP';
/** पहले याम में [भोजन, गमन, शासन, निद्रा, मरण] कौन करता है */
const FIRST_YAMA: [boolean, 'day' | 'night', string, Record<string, string>][] = [
  [true, 'day', 'पृ. 40-42', { '02': 'VOCKP', '4': 'CKPVO', '5': 'KPVOC', '6': 'PVOCK' }],
  [true, 'night', 'पृ. 42-44', { '02': 'CPOKV', '13': 'KVCPO', '4': 'POKVC', '5': 'VCPOK', '6': 'OKVCP' }],
  [false, 'day', 'पृ. 115-117', { '02': 'KVCPO', '16': 'POKVC', '3': 'CPOKV', '4': 'OKVCP', '5': 'VCPOK' }],
  [false, 'night', 'पृ. 118-120', { '02': 'VKOPC', '16': 'KOPCV', '3': 'OPCVK', '4': 'CVKOP', '5': 'PCVKO' }],
];
const ACTS = ['eat', 'walk', 'rule', 'sleep', 'die'] as const;

test('Main activities of all weekdays match the printed lists', () => {
  for (const [sh, period, page, rows] of FIRST_YAMA)
    for (const [days, birds] of Object.entries(rows))
      for (const d of days)
        ACTS.forEach((a, i) => assert.equal(pakshiActivityAt(sh, period, Number(d), B.indexOf(birds[i]), 0), a, `${page} वार ${d} ${a}`));
});

test('Each bird moves to the next activity in the printed order', () => {
  const next: [boolean, 'day' | 'night', string][] = [
    [true, 'day', 'eat walk rule sleep die'], [true, 'night', 'eat rule die walk sleep'],
    [false, 'day', 'eat die sleep rule walk'], [false, 'night', 'eat sleep walk die rule'],
  ];
  for (const [sh, period, seq] of next) {
    const order = seq.split(' ');
    for (let d = 0; d < 7; d++) for (let b = 0; b < 5; b++) for (let y = 0; y < 4; y++) {
      const now = order.indexOf(pakshiActivityAt(sh, period, d, b, y));
      assert.equal(pakshiActivityAt(sh, period, d, b, y + 1), order[(now + 1) % 5]);
    }
  }
});

test('Sub-period minutes add up to one Yama of 144 minutes', () => {
  for (const p of Object.values(PAKSHI_SUB_MINUTES)) for (const m of Object.values(p))
    assert.equal(Object.values(m).reduce((a, b) => a + b, 0), 144);
});

test('Friends are mutual in both halves, and differ between them', () => {
  const ids: PakshiBirdId[] = ['vulture', 'owl', 'crow', 'cock', 'peacock'];
  for (const sh of [true, false]) for (const a of ids) {
    assert.equal(ids.filter((b) => b !== a && pakshiRelation(sh, a, b) === 'mitra').length, 2);
    for (const b of ids) assert.equal(pakshiRelation(sh, a, b), pakshiRelation(sh, b, a), `${sh} ${a}-${b}`);
  }
  assert.equal(pakshiRelation(true, 'vulture', 'crow'), 'shatru');
  assert.equal(pakshiRelation(false, 'vulture', 'crow'), 'mitra');
});

test('Published example: Friday 17 August 2007, bright half, birth bird Crow', () => {
  const mumbai = INDIAN_CITIES.find((c) => c.id === 'mumbai')!;
  const panchang = calculateVedicPanchang(new Date(2007, 7, 17, 12), mumbai);
  assert.equal(deriveBirthPakshi(12, true), 'crow');
  const s = buildPanchapakshiSchedule({ panchang, janmaNakshatraIndex: 12, birthIsShukla: true, nowMinutes: 720 });
  assert.ok(s.isTodayShukla);
  assert.equal(s.dayRulingBird.id, 'cock');
  assert.equal(s.nightRulingBird.id, 'vulture');
  assert.deepEqual(s.slots.map((x) => x.activity.id), ['die', 'eat', 'walk', 'rule', 'sleep', 'walk', 'sleep', 'eat', 'rule', 'die']);
  assert.deepEqual(s.slots[0].subSlots!.map((x) => x.subBird.id), ['crow', 'cock', 'peacock', 'vulture', 'owl']);
  assert.deepEqual(s.slots[5].subSlots!.map((x) => x.subBird.id), ['crow', 'owl', 'vulture', 'peacock', 'cock']);
  // भोजन याम 08:55:30 से: भोजन 31:33, गमन 37:52, शासन 50:29, निद्रा 18:56, मरण 12:37
  s.slots[1].subSlots!.forEach((x, i) => assert.ok(Math.abs(x.endMinutes - x.startMinutes - [31.55, 37.87, 50.48, 18.93, 12.62][i]) < 0.6, `${i}`));
});
