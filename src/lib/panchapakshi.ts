import type { PanchangData } from './vedicPanchang';
import { formatTimeShortHi, resolveActiveHora } from './vedicPanchang';

export type PakshiBirdId = 'vulture' | 'owl' | 'crow' | 'cock' | 'peacock';
export type PakshiActivityId = 'rule' | 'eat' | 'walk' | 'sleep' | 'die';
export type PakshiIntentFilter = 'all' | 'focus' | 'dialogue' | 'routine' | 'rest';

export interface PakshiBirdMeta {
  id: PakshiBirdId;
  nameHi: string;
  nameEn: string;
  elementHi: string;
  elementEn: string;
  natureHi: string;
  natureEn: string;
}

export const PAKSHI_BIRDS: Record<PakshiBirdId, PakshiBirdMeta> = {
  vulture: {
    id: 'vulture',
    nameHi: 'गृध्र (गरुड़)',
    nameEn: 'Vulture (Garuda)',
    elementHi: 'पृथ्वी तत्त्व',
    elementEn: 'Earth Element',
    natureHi: 'दूरदृष्टि, धैर्य और रणनीतिक योजना',
    natureEn: 'Strategic vision, patience, and high-altitude clarity',
  },
  owl: {
    id: 'owl',
    nameHi: 'उलूक',
    nameEn: 'Owl',
    elementHi: 'जल तत्त्व',
    elementEn: 'Water Element',
    natureHi: 'गूढ़ चिंतन, विश्लेषण और रात्रिकालीन एकाग्रता',
    natureEn: 'Deep analysis, quiet observation, and focused insight',
  },
  crow: {
    id: 'crow',
    nameHi: 'काक',
    nameEn: 'Crow',
    elementHi: 'अग्नि तत्त्व',
    elementEn: 'Fire Element',
    natureHi: 'सतर्कता, संवाद, समन्वय और त्वरित अनुकूलन',
    natureEn: 'Alertness, communication, agility, and resourcefulness',
  },
  cock: {
    id: 'cock',
    nameHi: 'कुक्कुट',
    nameEn: 'Rooster (Kukkuta)',
    elementHi: 'वायु तत्त्व',
    elementEn: 'Air Element',
    natureHi: 'प्रातःकालिक स्फूर्ति, साहस और कार्य-आरंभ',
    natureEn: 'Morning initiative, courage, and decisive activation',
  },
  peacock: {
    id: 'peacock',
    nameHi: 'मयूर',
    nameEn: 'Peacock',
    elementHi: 'आकाश तत्त्व',
    elementEn: 'Ether Element',
    natureHi: 'रचनात्मकता, सौहार्द, वाणी और नेतृत्व',
    natureEn: 'Creativity, grace, charisma, and harmonious expression',
  },
};

export interface PakshiActivityMeta {
  id: PakshiActivityId;
  nameHi: string;
  nameEn: string;
  strengthPct: number;
  tier: 'peak' | 'good' | 'moderate' | 'low';
  bestForHi: string;
  bestForEn: string;
  intentMatch: Exclude<PakshiActivityId, 'die'> extends string ? PakshiIntentFilter[] : never;
}

export const PAKSHI_ACTIVITIES: Record<PakshiActivityId, PakshiActivityMeta> = {
  rule: {
    id: 'rule',
    nameHi: 'शासन (राजा अवस्था)',
    nameEn: 'Rule (Peak Power)',
    strengthPct: 100,
    tier: 'peak',
    bestForHi: 'महत्वपूर्ण निर्णय, नेतृत्व, कठिन संवाद और मुख्य कार्य',
    bestForEn: 'High-stakes decisions, deep work, and pivotal conversations',
    intentMatch: ['all', 'focus', 'dialogue'],
  },
  eat: {
    id: 'eat',
    nameHi: 'भोजन (पोषण अवस्था)',
    nameEn: 'Eat (Nourish)',
    strengthPct: 80,
    tier: 'good',
    bestForHi: 'रचनात्मक निर्माण, अध्ययन, निवेश और सहयोगी कार्य',
    bestForEn: 'Creative synthesis, learning, planning, and steady execution',
    intentMatch: ['all', 'focus', 'routine'],
  },
  walk: {
    id: 'walk',
    nameHi: 'गमन (सक्रिय गति)',
    nameEn: 'Walk (Active Flow)',
    strengthPct: 55,
    tier: 'moderate',
    bestForHi: 'यात्रा, सामान्य संपर्क, पत्राचार व दैनिक नियमित कार्य',
    bestForEn: 'Travel, coordination, messaging, and routine tasks',
    intentMatch: ['all', 'dialogue', 'routine'],
  },
  sleep: {
    id: 'sleep',
    nameHi: 'निद्रा (विश्राम अवस्था)',
    nameEn: 'Sleep (Low Drive)',
    strengthPct: 25,
    tier: 'low',
    bestForHi: 'हल्के काम, पठन, समीक्षा व मानसिक विश्राम',
    bestForEn: 'Light review, reading, quiet solo prep, and recovery',
    intentMatch: ['all', 'rest'],
  },
  die: {
    id: 'die',
    nameHi: 'मरण (अंतःमौन / संयम)',
    nameEn: 'Stillness (Restraint)',
    strengthPct: 10,
    tier: 'low',
    bestForHi: 'बड़े जोखिम या विवाद टालें; ध्यान, मौन व विश्राम चुनें',
    bestForEn: 'Avoid major commitments or friction; choose stillness and rest',
    intentMatch: ['all', 'rest'],
  },
};

const BIRD_ORDER: PakshiBirdId[] = ['vulture', 'owl', 'crow', 'cock', 'peacock'];

export function deriveBirthPakshi(
  janmaNakshatraIndex: number,
  isShuklaAtBirth: boolean
): PakshiBirdId {
  const idx = ((janmaNakshatraIndex % 27) + 27) % 27;
  let group = 0;
  if (idx <= 5) group = 0;
  else if (idx <= 11) group = 1;
  else if (idx <= 17) group = 2;
  else if (idx <= 22) group = 3;
  else group = 4;

  return isShuklaAtBirth ? BIRD_ORDER[group] : BIRD_ORDER[4 - group];
}

// Classical Shukla / Krishna ruling weekday bird offsets (Sun..Sat)
const SHUKLA_DAY_START_BIRD: PakshiBirdId[] = [
  'vulture', // Sunday
  'owl',     // Monday
  'vulture', // Tuesday
  'crow',    // Wednesday
  'cock',    // Thursday
  'peacock', // Friday
  'crow',    // Saturday
];

const KRISHNA_DAY_START_BIRD: PakshiBirdId[] = [
  'peacock', // Sunday
  'cock',    // Monday
  'peacock', // Tuesday
  'crow',    // Wednesday
  'owl',     // Thursday
  'vulture', // Friday
  'crow',    // Saturday
];

const SHUKLA_DAY_CYCLE: PakshiActivityId[] = ['eat', 'walk', 'rule', 'sleep', 'die'];
const SHUKLA_NIGHT_CYCLE: PakshiActivityId[] = ['walk', 'rule', 'die', 'eat', 'sleep'];
const KRISHNA_DAY_CYCLE: PakshiActivityId[] = ['eat', 'die', 'sleep', 'rule', 'walk'];
const KRISHNA_NIGHT_CYCLE: PakshiActivityId[] = ['sleep', 'eat', 'walk', 'die', 'rule'];

export type PakshiBirdRelation = 'mitra' | 'sama' | 'shatru';

export interface PakshiSubSlot {
  id: string;
  subIndex: number; // 1..5 (~28 min Apahara)
  startMinutes: number;
  endMinutes: number;
  timeRangeLabel: string;
  subBird: PakshiBirdMeta;
  subActivity: PakshiActivityMeta;
  isCurrent: boolean;
}

const BIRD_DIRECTION_HI: Record<PakshiBirdId, string> = {
  vulture: 'उत्तर दिशा (North)',
  owl: 'पूर्व दिशा (East)',
  crow: 'दक्षिण दिशा (South)',
  cock: 'पश्चिम दिशा (West)',
  peacock: 'ईशान / ऊर्ध्व (Northeast)',
};

const BIRD_FRIENDSHIP: Record<PakshiBirdId, Record<PakshiBirdId, PakshiBirdRelation>> = {
  vulture: { vulture: 'mitra', owl: 'shatru', crow: 'shatru', cock: 'mitra', peacock: 'mitra' },
  owl: { vulture: 'shatru', owl: 'mitra', crow: 'mitra', cock: 'mitra', peacock: 'shatru' },
  crow: { vulture: 'shatru', owl: 'mitra', crow: 'mitra', cock: 'shatru', peacock: 'mitra' },
  cock: { vulture: 'mitra', owl: 'mitra', crow: 'shatru', cock: 'mitra', peacock: 'shatru' },
  peacock: { vulture: 'mitra', owl: 'shatru', crow: 'mitra', cock: 'shatru', peacock: 'mitra' },
};

const BIRD_RELATION_LABEL_HI: Record<PakshiBirdRelation, string> = {
  mitra: 'मित्र पक्षी (सहयोगी ऊर्जा)',
  sama: 'सम पक्षी (संतुलित)',
  shatru: 'शत्रु पक्षी (सावधानी व संयम)',
};

export interface PakshiYamaSlot {
  id: string;
  period: 'day' | 'night';
  yamaIndex: number; // 1..5
  startMinutes: number;
  endMinutes: number;
  timeRangeLabel: string;
  activity: PakshiActivityMeta;
  rulingBird: PakshiBirdMeta;
  horaPlanetHi: string;
  isCurrent: boolean;
  birdRelation?: PakshiBirdRelation;
  birdRelationLabelHi?: string;
  directionHi?: string;
  subSlots?: PakshiSubSlot[];
}

export interface PanchapakshiSchedule {
  userBird: PakshiBirdMeta;
  isTodayShukla: boolean;
  slots: PakshiYamaSlot[];
  currentSlot: PakshiYamaSlot;
  currentSubSlot?: PakshiSubSlot;
}

export function buildPanchapakshiSchedule(params: {
  panchang: PanchangData;
  janmaNakshatraIndex: number;
  birthIsShukla: boolean;
  nowMinutes: number;
}): PanchapakshiSchedule {
  const { panchang, janmaNakshatraIndex, birthIsShukla, nowMinutes } = params;
  const userBirdId = deriveBirthPakshi(janmaNakshatraIndex, birthIsShukla);
  const userBird = PAKSHI_BIRDS[userBirdId];
  const userBirdIdx = BIRD_ORDER.indexOf(userBirdId);

  const isTodayShukla = panchang.pakshaHi.includes('शुक्ल');
  const wIdx = ((panchang.weekdayIndex % 7) + 7) % 7;

  const dayStartBird = isTodayShukla
    ? SHUKLA_DAY_START_BIRD[wIdx]
    : KRISHNA_DAY_START_BIRD[wIdx];
  const dayStartIdx = BIRD_ORDER.indexOf(dayStartBird);

  const sunrise = panchang.sunriseMinutes;
  const sunset = panchang.sunsetMinutes;
  const nextSunrise = sunrise + 1440;

  const daySpan = Math.max(300, sunset - sunrise);
  const nightSpan = Math.max(300, nextSunrise - sunset);
  const dayYamaLen = daySpan / 5;
  const nightYamaLen = nightSpan / 5;

  // Normalize nowMinutes relative to sunrise..nextSunrise
  const normNow = nowMinutes < sunrise ? nowMinutes + 1440 : nowMinutes;

  const dayCycle = isTodayShukla ? SHUKLA_DAY_CYCLE : KRISHNA_DAY_CYCLE;
  const nightCycle = isTodayShukla ? SHUKLA_NIGHT_CYCLE : KRISHNA_NIGHT_CYCLE;

  const buildSubSlots = (
    prefix: string,
    yamaStartM: number,
    yamaEndM: number,
    rulingIdx: number,
    stateOffset: number,
    cycle: PakshiActivityId[],
    wrapModDay: boolean
  ): PakshiSubSlot[] => {
    const subLen = (yamaEndM - yamaStartM) / 5;
    const out: PakshiSubSlot[] = [];
    for (let j = 0; j < 5; j++) {
      const sStart = j === 0 ? yamaStartM : yamaStartM + j * subLen;
      const sEnd = j === 4 ? yamaEndM : yamaStartM + (j + 1) * subLen;
      const subRulingIdx = (rulingIdx + j) % 5;
      const subActIdx = (stateOffset + j) % 5;
      const subBird = PAKSHI_BIRDS[BIRD_ORDER[subRulingIdx]];
      const subActivity = PAKSHI_ACTIVITIES[cycle[subActIdx]];
      const lblStart = wrapModDay ? formatTimeShortHi(sStart % 1440) : formatTimeShortHi(sStart);
      const lblEnd = wrapModDay ? formatTimeShortHi(sEnd % 1440) : formatTimeShortHi(sEnd);
      out.push({
        id: `${prefix}-sub-${j + 1}`,
        subIndex: j + 1,
        startMinutes: sStart,
        endMinutes: sEnd,
        timeRangeLabel: `${lblStart} – ${lblEnd}`,
        subBird,
        subActivity,
        isCurrent: normNow >= sStart && normNow < sEnd,
      });
    }
    return out;
  };

  const slots: PakshiYamaSlot[] = [];

  for (let i = 0; i < 5; i++) {
    const startM = sunrise + i * dayYamaLen;
    const endM = sunrise + (i + 1) * dayYamaLen;
    const rulingIdx = (dayStartIdx + i) % 5;
    const rulingBirdId = BIRD_ORDER[rulingIdx];
    const stateOffset = (i - userBirdIdx + 5) % 5;
    const activity = PAKSHI_ACTIVITIES[dayCycle[stateOffset]];
    const midMin = ((startM + endM) / 2) % 1440;
    const hora = resolveActiveHora(panchang, midMin);
    const relation = BIRD_FRIENDSHIP[userBirdId][rulingBirdId];

    slots.push({
      id: `day-${i + 1}`,
      period: 'day',
      yamaIndex: i + 1,
      startMinutes: startM,
      endMinutes: endM,
      timeRangeLabel: `${formatTimeShortHi(startM)} – ${formatTimeShortHi(endM)}`,
      activity,
      rulingBird: PAKSHI_BIRDS[rulingBirdId],
      horaPlanetHi: hora.activeHora.rulingPlanetHi ?? hora.activeHora.nameHi,
      isCurrent: normNow >= startM && normNow < endM,
      birdRelation: relation,
      birdRelationLabelHi: BIRD_RELATION_LABEL_HI[relation],
      directionHi: BIRD_DIRECTION_HI[rulingBirdId],
      subSlots: buildSubSlots(`day-${i + 1}`, startM, endM, rulingIdx, stateOffset, dayCycle, false),
    });
  }

  for (let i = 0; i < 5; i++) {
    const startM = sunset + i * nightYamaLen;
    const endM = sunset + (i + 1) * nightYamaLen;
    const rulingIdx = (dayStartIdx + i + 2) % 5;
    const rulingBirdId = BIRD_ORDER[rulingIdx];
    const stateOffset = (i - userBirdIdx + 5) % 5;
    const activity = PAKSHI_ACTIVITIES[nightCycle[stateOffset]];
    const midMin = ((startM + endM) / 2) % 1440;
    const hora = resolveActiveHora(panchang, midMin);
    const relation = BIRD_FRIENDSHIP[userBirdId][rulingBirdId];

    slots.push({
      id: `night-${i + 1}`,
      period: 'night',
      yamaIndex: i + 1,
      startMinutes: startM,
      endMinutes: endM,
      timeRangeLabel: `${formatTimeShortHi(startM % 1440)} – ${formatTimeShortHi(endM % 1440)}`,
      activity,
      rulingBird: PAKSHI_BIRDS[rulingBirdId],
      horaPlanetHi: hora.activeHora.rulingPlanetHi ?? hora.activeHora.nameHi,
      isCurrent: normNow >= startM && normNow < endM,
      birdRelation: relation,
      birdRelationLabelHi: BIRD_RELATION_LABEL_HI[relation],
      directionHi: BIRD_DIRECTION_HI[rulingBirdId],
      subSlots: buildSubSlots(`night-${i + 1}`, startM, endM, rulingIdx, stateOffset, nightCycle, true),
    });
  }

  const currentSlot = slots.find((s) => s.isCurrent) ?? slots[0];
  const currentSubSlot =
    currentSlot.subSlots?.find((ss) => ss.isCurrent) ?? currentSlot.subSlots?.[0];

  return {
    userBird,
    isTodayShukla,
    slots,
    currentSlot,
    currentSubSlot,
  };
}
