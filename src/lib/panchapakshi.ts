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

/** तत्त्व शुक्ल पक्ष के; कृष्ण पक्ष में birdInPaksha() बदलता है */
export const PAKSHI_BIRDS: Record<PakshiBirdId, PakshiBirdMeta> = {
  vulture: {
    id: 'vulture',
    nameHi: 'गृध्र (गरुड़)',
    nameEn: 'Vulture (Garuda)',
    elementHi: 'अग्नि तत्त्व',
    elementEn: 'Fire Element',
    natureHi: 'दूरदृष्टि, धैर्य और रणनीतिक योजना',
    natureEn: 'Strategic vision, patience, and high-altitude clarity',
  },
  owl: {
    id: 'owl',
    nameHi: 'उलूक',
    nameEn: 'Owl',
    elementHi: 'वायु तत्त्व',
    elementEn: 'Air Element',
    natureHi: 'गूढ़ चिंतन, विश्लेषण और रात्रिकालीन एकाग्रता',
    natureEn: 'Deep analysis, quiet observation, and focused insight',
  },
  crow: {
    id: 'crow',
    nameHi: 'काक',
    nameEn: 'Crow',
    elementHi: 'पृथ्वी तत्त्व',
    elementEn: 'Earth Element',
    natureHi: 'सतर्कता, संवाद, समन्वय और त्वरित अनुकूलन',
    natureEn: 'Alertness, communication, agility, and resourcefulness',
  },
  cock: {
    id: 'cock',
    nameHi: 'कुक्कुट',
    nameEn: 'Rooster (Kukkuta)',
    elementHi: 'जल तत्त्व',
    elementEn: 'Water Element',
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

/** कृष्ण पक्ष के तत्त्व (पुलिप्पाणि, पृ. 123) */
const KRISHNA_ELEMENT: Record<PakshiBirdId, readonly [string, string]> = {
  vulture: ['पृथ्वी तत्त्व', 'Earth Element'],
  owl: ['जल तत्त्व', 'Water Element'],
  crow: ['अग्नि तत्त्व', 'Fire Element'],
  cock: ['वायु तत्त्व', 'Air Element'],
  peacock: ['आकाश तत्त्व', 'Ether Element'],
};

export function birdInPaksha(id: PakshiBirdId, isShukla: boolean): PakshiBirdMeta {
  if (isShukla) return PAKSHI_BIRDS[id];
  const [elementHi, elementEn] = KRISHNA_ELEMENT[id];
  return { ...PAKSHI_BIRDS[id], elementHi, elementEn };
}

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

/** बल 1, 4/5, 3/5, 2/5, 1/5 (पुलिप्पाणि, पृ. 46, 121) */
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
    strengthPct: 60,
    tier: 'moderate',
    bestForHi: 'यात्रा, सामान्य संपर्क, पत्राचार व दैनिक नियमित कार्य',
    bestForEn: 'Travel, coordination, messaging, and routine tasks',
    intentMatch: ['all', 'dialogue', 'routine'],
  },
  sleep: {
    id: 'sleep',
    nameHi: 'निद्रा (विश्राम अवस्था)',
    nameEn: 'Sleep (Low Drive)',
    strengthPct: 40,
    tier: 'low',
    bestForHi: 'हल्के काम, पठन, समीक्षा व मानसिक विश्राम',
    bestForEn: 'Light review, reading, quiet solo prep, and recovery',
    intentMatch: ['all', 'rest'],
  },
  die: {
    id: 'die',
    nameHi: 'मरण (अंतःमौन / संयम)',
    nameEn: 'Stillness (Restraint)',
    strengthPct: 20,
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
  if (idx <= 4) group = 0;
  else if (idx <= 10) group = 1;
  else if (idx <= 15) group = 2;
  else if (idx <= 20) group = 3;
  else group = 4;

  return isShuklaAtBirth ? BIRD_ORDER[group] : BIRD_ORDER[4 - group];
}

/**
 * पंच पक्षी की सारणी, चार हालतों के लिए (शुक्ल/कृष्ण × दिन/रात)।
 * स्रोत: डॉ. यू.एस. पुलिप्पाणि, "Biorhythms of Natal Moon: Mysteries of Pancha Pakshi" (1993), पृ. 39-45, 115-120।
 * किसी याम में पक्षी की अवस्था = cycle[(weekday[वार] + birdStep × पक्षी + याम) mod 5]
 * हर याम उसी क्रम में पाँच छोटे हिस्सों में बँटता है; हिस्से की लंबाई उसकी अवस्था से तय होती है (144 मिनट के याम पर)।
 */
interface PakshiPattern {
  cycle: PakshiActivityId[];
  weekday: number[]; // रवि..शनि
  birdStep: number;
  /** छोटे हिस्सों में पक्षी किस क्रम से आते हैं */
  subBirdStep: number;
}

/** छोटे हिस्सों के मिनट: शुक्ल पृ. 46, कृष्ण पृ. 120 और 134 */
export const PAKSHI_SUB_MINUTES: Record<'shukla' | 'krishna', Record<'day' | 'night', Record<PakshiActivityId, number>>> = {
  shukla: {
    day: { eat: 30, walk: 36, rule: 48, sleep: 18, die: 12 },
    night: { eat: 30, rule: 24, die: 36, walk: 30, sleep: 24 },
  },
  krishna: {
    day: { eat: 48, die: 30, sleep: 12, rule: 18, walk: 36 },
    night: { eat: 42, sleep: 18, walk: 42, die: 24, rule: 18 },
  },
};

const PATTERNS: Record<'shukla' | 'krishna', Record<'day' | 'night', PakshiPattern>> = {
  shukla: {
    day: { cycle: ['eat', 'walk', 'rule', 'sleep', 'die'], weekday: [0, 4, 0, 4, 3, 2, 1], birdStep: 1, subBirdStep: 1 },
    night: { cycle: ['die', 'walk', 'sleep', 'eat', 'rule'], weekday: [0, 1, 0, 1, 2, 3, 4], birdStep: 4, subBirdStep: 4 },
  },
  krishna: {
    day: { cycle: ['walk', 'eat', 'die', 'sleep', 'rule'], weekday: [0, 3, 0, 2, 4, 1, 3], birdStep: 2, subBirdStep: 3 },
    night: { cycle: ['eat', 'sleep', 'walk', 'die', 'rule'], weekday: [0, 3, 0, 1, 2, 4, 3], birdStep: 4, subBirdStep: 4 },
  },
};

/** 0..4 पक्षी की किसी वार, पक्ष और याम (0..4) में अवस्था */
export function pakshiActivityAt(
  isShukla: boolean,
  period: 'day' | 'night',
  weekday: number,
  birdIdx: number,
  yama: number
): PakshiActivityId {
  const p = PATTERNS[isShukla ? 'shukla' : 'krishna'][period];
  return p.cycle[(p.weekday[weekday] + p.birdStep * birdIdx + yama) % 5];
}

export type PakshiBirdRelation = 'mitra' | 'sama' | 'shatru';

export interface PakshiSubSlot {
  id: string;
  subIndex: number; // 1..5 (अपहार, अवस्था के हिसाब से छोटा-बड़ा)
  startMinutes: number;
  endMinutes: number;
  timeRangeLabel: string;
  subBird: PakshiBirdMeta;
  subActivity: PakshiActivityMeta;
  isCurrent: boolean;
}

/** पक्षी जिस दिशा में सबसे बली है: शुक्ल पृ. 50, कृष्ण पृ. 122 */
const BIRD_DIRECTION_HI: Record<'shukla' | 'krishna', Record<PakshiBirdId, string>> = {
  shukla: {
    vulture: 'पूर्व दिशा (East)',
    owl: 'दक्षिण दिशा (South)',
    crow: 'पश्चिम व वायव्य दिशा (West, North-west)',
    cock: 'उत्तर व ईशान दिशा (North, North-east)',
    peacock: 'मध्य (Middle)',
  },
  krishna: {
    vulture: 'पूर्व दिशा (East)',
    owl: 'उत्तर दिशा (North)',
    crow: 'दक्षिण दिशा (South)',
    cock: 'मध्य (Middle)',
    peacock: 'पश्चिम दिशा (West)',
  },
};

/** मित्र पक्षी; बाकी दो शत्रु। शुक्ल पृ. 49, कृष्ण पृ. 121 */
const MITRA_PAKSHI: Record<'shukla' | 'krishna', Record<PakshiBirdId, readonly PakshiBirdId[]>> = {
  shukla: {
    vulture: ['peacock', 'owl'],
    owl: ['vulture', 'crow'],
    crow: ['cock', 'owl'],
    cock: ['crow', 'peacock'],
    peacock: ['vulture', 'cock'],
  },
  krishna: {
    vulture: ['peacock', 'crow'],
    owl: ['crow', 'cock'],
    crow: ['vulture', 'owl'],
    cock: ['peacock', 'owl'],
    peacock: ['vulture', 'cock'],
  },
};

export const pakshiRelation = (isShukla: boolean, mine: PakshiBirdId, other: PakshiBirdId): PakshiBirdRelation =>
  mine === other || MITRA_PAKSHI[isShukla ? 'shukla' : 'krishna'][mine].includes(other) ? 'mitra' : 'shatru';

/** जिस वार को पक्षी पूरे दिन-रात मृत माना जाता है (0 = रवि): शुक्ल पृ. 57, कृष्ण पृ. 124 और 133 */
const DYING_WEEKDAYS: Record<'shukla' | 'krishna', Record<PakshiBirdId, readonly number[]>> = {
  shukla: { vulture: [4, 6], owl: [0, 5], crow: [1], cock: [2], peacock: [3] },
  krishna: { vulture: [2], owl: [1], crow: [0], cock: [4, 6], peacock: [3, 5] },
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
  /** पूरे दिन और पूरी रात का शासक पक्षी: जो पहले याम में भोजन करता है (पृ. 56) */
  dayRulingBird: PakshiBirdMeta;
  nightRulingBird: PakshiBirdMeta;
  /** आज आपका पक्षी पूरे दिन-रात मृत अवस्था में है */
  isUserBirdDyingToday: boolean;
}

export function buildPanchapakshiSchedule(params: {
  panchang: PanchangData;
  janmaNakshatraIndex: number;
  birthIsShukla: boolean;
  nowMinutes: number;
}): PanchapakshiSchedule {
  const { panchang, janmaNakshatraIndex, birthIsShukla, nowMinutes } = params;
  const userBirdId = deriveBirthPakshi(janmaNakshatraIndex, birthIsShukla);
  const userBirdIdx = BIRD_ORDER.indexOf(userBirdId);

  const isTodayShukla = panchang.pakshaHi.includes('शुक्ल');
  const userBird = birdInPaksha(userBirdId, isTodayShukla);
  // सूर्योदय से पहले पिछला वार ही चल रहा है
  const wIdx = (panchang.weekdayIndex + (nowMinutes < panchang.sunriseMinutes ? 6 : 7)) % 7;

  const sunrise = panchang.sunriseMinutes;
  const sunset = panchang.sunsetMinutes;
  const nextSunrise = sunrise + 1440;

  const daySpan = Math.max(300, sunset - sunrise);
  const nightSpan = Math.max(300, nextSunrise - sunset);
  const dayYamaLen = daySpan / 5;
  const nightYamaLen = nightSpan / 5;

  // Normalize nowMinutes relative to sunrise..nextSunrise
  const normNow = nowMinutes < sunrise ? nowMinutes + 1440 : nowMinutes;

  const slots: PakshiYamaSlot[] = [];

  const addPeriod = (period: 'day' | 'night', from: number, yamaLen: number) => {
    const pattern = PATTERNS[isTodayShukla ? 'shukla' : 'krishna'][period];
    const minutes = PAKSHI_SUB_MINUTES[isTodayShukla ? 'shukla' : 'krishna'][period];
    const label = (a: number, b: number) =>
      `${formatTimeShortHi(Math.round(a) % 1440)} – ${formatTimeShortHi(Math.round(b) % 1440)}`;

    for (let i = 0; i < 5; i++) {
      const startM = from + i * yamaLen;
      const endM = from + (i + 1) * yamaLen;
      const at = (bird: number) => pakshiActivityAt(isTodayShukla, period, wIdx, bird, i);
      const activityId = at(userBirdIdx);
      const rulingBirdId = BIRD_ORDER[[0, 1, 2, 3, 4].find((b) => at(b) === 'rule') ?? 0];
      const hora = resolveActiveHora(panchang, ((startM + endM) / 2) % 1440);
      const relation = pakshiRelation(isTodayShukla, userBirdId, rulingBirdId);

      const first = pattern.cycle.indexOf(activityId);
      const subSlots: PakshiSubSlot[] = [];
      let cursor = startM;
      for (let j = 0; j < 5; j++) {
        const subId = pattern.cycle[(first + j) % 5];
        const sEnd = j === 4 ? endM : cursor + (yamaLen * minutes[subId]) / 144;
        subSlots.push({
          id: `${period}-${i + 1}-sub-${j + 1}`,
          subIndex: j + 1,
          startMinutes: cursor,
          endMinutes: sEnd,
          timeRangeLabel: label(cursor, sEnd),
          subBird: PAKSHI_BIRDS[BIRD_ORDER[(userBirdIdx + pattern.subBirdStep * j) % 5]],
          subActivity: PAKSHI_ACTIVITIES[subId],
          isCurrent: normNow >= cursor && normNow < sEnd,
        });
        cursor = sEnd;
      }

      slots.push({
        id: `${period}-${i + 1}`,
        period,
        yamaIndex: i + 1,
        startMinutes: startM,
        endMinutes: endM,
        timeRangeLabel: label(startM, endM),
        activity: PAKSHI_ACTIVITIES[activityId],
        rulingBird: PAKSHI_BIRDS[rulingBirdId],
        horaPlanetHi: hora.activeHora.rulingPlanetHi ?? hora.activeHora.nameHi,
        isCurrent: normNow >= startM && normNow < endM,
        birdRelation: relation,
        birdRelationLabelHi: BIRD_RELATION_LABEL_HI[relation],
        directionHi: BIRD_DIRECTION_HI[isTodayShukla ? 'shukla' : 'krishna'][rulingBirdId],
        subSlots,
      });
    }
  };
  addPeriod('day', sunrise, dayYamaLen);
  addPeriod('night', sunset, nightYamaLen);

  const firstEater = (period: 'day' | 'night') =>
    PAKSHI_BIRDS[BIRD_ORDER[[0, 1, 2, 3, 4].find((b) => pakshiActivityAt(isTodayShukla, period, wIdx, b, 0) === 'eat') ?? 0]];

  const currentSlot = slots.find((s) => s.isCurrent) ?? slots[0];
  const currentSubSlot =
    currentSlot.subSlots?.find((ss) => ss.isCurrent) ?? currentSlot.subSlots?.[0];

  return {
    userBird,
    isTodayShukla,
    slots,
    currentSlot,
    currentSubSlot,
    dayRulingBird: firstEater('day'),
    nightRulingBird: firstEater('night'),
    isUserBirdDyingToday: DYING_WEEKDAYS[isTodayShukla ? 'shukla' : 'krishna'][userBirdId].includes(wIdx),
  };
}
