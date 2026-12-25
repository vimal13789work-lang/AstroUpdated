import { attachVargaPlain, type PlainReading, withPlain } from './plainReading';
import { calculatePlacidusSiderealCusps } from './highPrecisionEphemeris';
import { toJulianDayUTC } from './jyotishCore';
import {
  DignityLevel,
  KundaliData,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
} from './vedicKundali';

export type VargaChartId =
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'D7'
  | 'D9'
  | 'D10'
  | 'D12'
  | 'D16'
  | 'D20'
  | 'D24'
  | 'D27'
  | 'D30'
  | 'D40'
  | 'D45'
  | 'D60'
  | 'chalit';

export interface VargaChartMeta {
  id: VargaChartId;
  shortLabelHi: string;
  titleHi: string;
  subtitleEn: string;
  domainHi: string;
  descriptionHi: string;
}

export const VARGA_CHART_LIST: VargaChartMeta[] = [
  {
    id: 'D1',
    shortLabelHi: 'D1 लग्न',
    titleHi: 'लग्न कुंडली (D1 — राशि चक्र)',
    subtitleEn: 'D1 · Rashi Natal',
    domainHi: 'समग्र व्यक्तित्व, शरीर व जीवन का मूल आधार',
    descriptionHi:
      'जन्म के समय ग्रहों की वास्तविक राशि स्थिति। सभी वर्ग कुंडलियों और दशा फलादेश का मुख्य आधार।',
  },
  {
    id: 'D9',
    shortLabelHi: 'D9 नवांश',
    titleHi: 'नवांश कुंडली (D9 — विवाह व ग्रह बल)',
    subtitleEn: 'D9 · Navamsha (Marriage)',
    domainHi: 'दांपत्य सुख, जीवनसाथी, भाग्य व ग्रहों का वास्तविक बल',
    descriptionHi:
      'प्रत्येक राशि के ९ भाग (३°२०′ प्रति भाग)। विवाह अनुकूलता, उत्तरार्ध जीवन तथा ग्रहों के वर्गोत्तम बल का निर्णायक चक्र।',
  },
  {
    id: 'D10',
    shortLabelHi: 'D10 दशमांश',
    titleHi: 'दशमांश कुंडली (D10 — कर्म व करियर)',
    subtitleEn: 'D10 · Dashamsha (Career)',
    domainHi: 'व्यवसाय, पदोन्नति, सामाजिक प्रतिष्ठा व कर्मक्षेत्र',
    descriptionHi:
      'प्रत्येक राशि के १० भाग (३° प्रति भाग) से निर्मित। नौकरी, व्यवसाय, नेतृत्व और कार्यक्षेत्र की सफलता का सूक्ष्म दर्पण।',
  },
  {
    id: 'chalit',
    shortLabelHi: 'श्रीपति भाव चलित',
    titleHi: 'श्रीपति भाव चलित चक्र (Sripati Bhava Chalit)',
    subtitleEn: 'Sripati Bhava Chalit',
    domainHi: 'लग्न व दशम मध्य (MC) आधारित वास्तविक भाव-संधि प्रभाव',
    descriptionHi:
      'जन्म अक्षांश व दशम मध्य (MC) से त्रिसंयोजित श्रीपति भाव मध्य एवं भाव संधि के अनुसार ग्रहों का वास्तविक भाव प्रभाव।',
  },
  {
    id: 'D2',
    shortLabelHi: 'D2 होरा',
    titleHi: 'होरा कुंडली (D2 — धन व समृद्धि)',
    subtitleEn: 'D2 · Hora (Wealth)',
    domainHi: 'संचित संपत्ति, आर्थिक क्षमता व श्रम बनाम सहज धन',
    descriptionHi:
      'प्रत्येक राशि के २ भाग (१५° सूर्य होरा / १५° चन्द्र होरा)। स्वप्रयास (सिंह) तथा परिवार-सहयोग (कर्क) से धन संचय दर्शाती है।',
  },
  {
    id: 'D3',
    shortLabelHi: 'D3 द्रेष्काण',
    titleHi: 'द्रेष्काण कुंडली (D3 — पराक्रम व सहोदर)',
    subtitleEn: 'D3 · Drekkana (Courage)',
    domainHi: 'साहस, भाई-बहन, लेखन-कौशल व पहल क्षमता',
    descriptionHi:
      'प्रत्येक राशि के ३ भाग (१०° प्रति भाग)। भाई-बहन से संबंध, आंतरिक साहस और संकल्प-सिद्धि का सूचक।',
  },
  {
    id: 'D4',
    shortLabelHi: 'D4 चतुर्थांश',
    titleHi: 'चतुर्थांश कुंडली (D4 — भूमि व स्थायी सुख)',
    subtitleEn: 'D4 · Chaturthamsha (Assets)',
    domainHi: 'अचल संपत्ति, भवन, निवास-स्थान एवं भाग्योदय',
    descriptionHi:
      'प्रत्येक राशि के ४ भाग (७°३०′ प्रति भाग)। भूमि-भवन, स्थायी निवास और पारिवारिक सुख-संतोष का विश्लेषण।',
  },
  {
    id: 'D7',
    shortLabelHi: 'D7 सप्तांश',
    titleHi: 'सप्तांश कुंडली (D7 — संतान व सृजन)',
    subtitleEn: 'D7 · Saptamsha (Progeny)',
    domainHi: 'संतान सुख, रचनात्मकता, शिष्य परंपरा व वंश वृद्धि',
    descriptionHi:
      'प्रत्येक राशि के ७ भाग (४°१७′ प्रति भाग) से निर्मित। संतान प्राप्ति, उनका स्वभाव एवं सृजनात्मक उपलब्धियों का सूचक।',
  },
  {
    id: 'D12',
    shortLabelHi: 'D12 द्वादशांश',
    titleHi: 'द्वादशांश कुंडली (D12 — माता-पिता व वंश)',
    subtitleEn: 'D12 · Dwadashamsha (Lineage)',
    domainHi: 'माता-पिता, पैतृक विरासत एवं कुल परंपरा',
    descriptionHi:
      'प्रत्येक राशि के १२ भाग (२°३०′ प्रति भाग)। माता-पिता के सुख, पितृ-आशीर्वाद व वंशानुगत संस्कारों का दर्पण।',
  },
  {
    id: 'D16',
    shortLabelHi: 'D16 षोडशांश',
    titleHi: 'षोडशांश कुंडली (D16 — वाहन व ऐश्वर्य)',
    subtitleEn: 'D16 · Shodashamsha (Vehicles)',
    domainHi: 'वाहन सुख, मानसिक प्रसन्नता व भौतिक सुविधाएँ',
    descriptionHi:
      'प्रत्येक राशि के १६ भाग (१°५२′३०″)। वाहन, सुख-साधन और जीवन के भावनात्मक सुख-आनंद का सूक्ष्म मापक।',
  },
  {
    id: 'D20',
    shortLabelHi: 'D20 विंशांश',
    titleHi: 'विंशांश कुंडली (D20 — उपासना)',
    subtitleEn: 'D20 · Vimshamsha (Worship)',
    domainHi: 'उपासना, भक्ति व साधना में प्रगति',
    descriptionHi:
      'प्रत्येक राशि के २० भाग (१°३०′ प्रति भाग)। चर राशि में मेष से, स्थिर में धनु से, द्विस्वभाव में सिंह से गिनती।',
  },
  {
    id: 'D24',
    shortLabelHi: 'D24 चतुर्विंशांश',
    titleHi: 'चतुर्विंशांश कुंडली (D24 — उच्च विद्या व ज्ञान)',
    subtitleEn: 'D24 · Chaturvimshamsha (Learning)',
    domainHi: 'उच्च शिक्षा, उपाधि, शोध एवं आध्यात्मिक बोध',
    descriptionHi:
      'प्रत्येक राशि के २४ भाग (१°१५′ प्रति भाग)। विद्या, अकादमिक सिद्धि, शास्त्र-ज्ञान व बुद्धि की गहराई।',
  },
  {
    id: 'D27',
    shortLabelHi: 'D27 भांश',
    titleHi: 'भांश कुंडली (D27 — बल व दुर्बलता)',
    subtitleEn: 'D27 · Bhamsha (Strength)',
    domainHi: 'स्वाभाविक बल, सहनशक्ति व कमज़ोरी',
    descriptionHi:
      'प्रत्येक राशि के २७ भाग (१°०६′४०″ प्रति भाग)। अग्नि राशि में मेष से, पृथ्वी में कर्क से, वायु में तुला से, जल में मकर से गिनती।',
  },
  {
    id: 'D30',
    shortLabelHi: 'D30 त्रिशांश',
    titleHi: 'त्रिशांश कुंडली (D30 — अरिष्ट व सुरक्षा)',
    subtitleEn: 'D30 · Trimshamsha (Resilience)',
    domainHi: 'जीवन संकटों से रक्षा, स्वास्थ्य सतर्कता एवं चारित्रिक दृढ़ता',
    descriptionHi:
      'सम-विषम राशि अंश नियम से पंचतत्त्व ग्रहों द्वारा निर्मित। जीवन की चुनौतियों, स्वास्थ्य और आंतरिक संयम का विश्लेषण।',
  },
  {
    id: 'D40',
    shortLabelHi: 'D40 खवेदांश',
    titleHi: 'खवेदांश कुंडली (D40 — शुभ-अशुभ फल)',
    subtitleEn: 'D40 · Khavedamsha (Auspicious Effects)',
    domainHi: 'जीवन के शुभ-अशुभ फल व मातृ पक्ष',
    descriptionHi:
      'प्रत्येक राशि के ४० भाग (०°४५′ प्रति भाग)। विषम राशि में मेष से, सम राशि में तुला से गिनती।',
  },
  {
    id: 'D45',
    shortLabelHi: 'D45 अक्षवेदांश',
    titleHi: 'अक्षवेदांश कुंडली (D45 — चरित्र व समग्र फल)',
    subtitleEn: 'D45 · Akshavedamsha (Character)',
    domainHi: 'चरित्र, आचरण, पितृ पक्ष व समग्र फल',
    descriptionHi:
      'प्रत्येक राशि के ४५ भाग (०°४०′ प्रति भाग)। चर राशि में मेष से, स्थिर में सिंह से, द्विस्वभाव में धनु से गिनती।',
  },
  {
    id: 'D60',
    shortLabelHi: 'D60 षष्ट्यंश',
    titleHi: 'षष्ट्यंश कुंडली (D60 — सूक्ष्म पूर्वकर्म)',
    subtitleEn: 'D60 · Shashtiamsha (Past Karma)',
    domainHi: 'सूक्ष्मतम समय-विवेचन, पूर्वजन्म संस्कार एवं फल-निर्णय',
    descriptionHi:
      'प्रत्येक राशि के ६० सूक्ष्म भाग (०°३०′ प्रति भाग)। बृहत् पाराशर होरा शास्त्र का सर्वोच्च फलित बल चक्र।',
  },
];

export interface SripatiBhavaCuspInfo {
  houseNumber: number; // 1..12
  bhavaMadhyaLon: number; // sidereal 0..360
  sandhiStartLon: number; // sidereal 0..360
  sandhiEndLon: number; // sidereal 0..360
  spanDeg: number;
}

export interface VargaPlanetPlacement {
  planet: KundaliPlanetPosition;
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  house: number; // 1..12
  dignity: DignityLevel;
  dignityLabelHi: string;
  isVargottama: boolean; // same sign in D1 and D9
  shiftedFromD1House: number | null; // non-null if Bhava Chalit house != D1 house
  shashtiamshaNameHi?: string;
  shashtiamshaBenefic?: boolean;
}

export interface VargaHouseCell {
  houseNumber: number; // 1..12
  rashiIndex: number; // 0..11
  rashiNumber: number; // 1..12
  rashiNameHi: string;
  planets: VargaPlanetPlacement[];
}

export interface ComputedVargaChart {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  meta: VargaChartMeta;
  lagnaRashiIndex: number;
  lagnaRashiNameHi: string;
  houses: VargaHouseCell[];
  placements: VargaPlanetPlacement[];
  shiftedPlanets: {
    planet: KundaliPlanetPosition;
    fromHouse: number;
    toHouse: number;
    directionHi: 'अग्रिम भाव में' | 'पूर्व भाव में';
  }[];
  vargottamaPlanets: KundaliPlanetPosition[];
  horaBalance?: {
    sunHoraPlanets: KundaliPlanetPosition[];
    moonHoraPlanets: KundaliPlanetPosition[];
    summaryHi: string;
  };
  sripatiCusps?: SripatiBhavaCuspInfo[];
  insightHeadlineHi: string;
  insightBodyHi: string;
}

const PLANET_DIGNITY_RULES: Record<
  PlanetKey,
  {
    exalted: number;
    debilitated: number;
    own: number[];
    friend: number[];
    enemy: number[];
  }
> = {
  sun: { exalted: 0, debilitated: 6, own: [4], friend: [3, 7, 8, 11], enemy: [1, 9, 10] },
  moon: { exalted: 1, debilitated: 7, own: [3], friend: [4, 2, 5], enemy: [] },
  mars: { exalted: 9, debilitated: 3, own: [0, 7], friend: [4, 8, 11], enemy: [2, 5] },
  mercury: { exalted: 5, debilitated: 11, own: [2, 5], friend: [4, 1, 6], enemy: [3] },
  jupiter: { exalted: 3, debilitated: 9, own: [8, 11], friend: [4, 0, 7], enemy: [1, 2, 5, 6] },
  venus: { exalted: 11, debilitated: 5, own: [1, 6], friend: [2, 9, 10], enemy: [4, 3] },
  saturn: { exalted: 6, debilitated: 0, own: [9, 10], friend: [2, 5, 1], enemy: [4, 3, 7] },
  rahu: { exalted: 1, debilitated: 7, own: [10], friend: [2, 5, 6, 9], enemy: [4, 3, 0] },
  ketu: { exalted: 7, debilitated: 1, own: [7], friend: [8, 11, 0], enemy: [4, 3] },
};

const DIGNITY_LABELS_HI: Record<DignityLevel, string> = {
  exalted: 'उच्च (अति प्रबल)',
  own: 'स्वराशि (प्रबल)',
  friend: 'मित्र राशि (शुभ)',
  neutral: 'सम राशि (संतुलित)',
  enemy: 'शत्रु राशि (परिश्रम)',
  debilitated: 'नीच (सावधानी)',
};

// 60 Classical BPHS Shashtiamsha Names & Benefic Flag (indices 0..59 for odd signs)
const D60_DEVATAS: ReadonlyArray<{ nameHi: string; isBenefic: boolean }> = [
  { nameHi: 'घोर', isBenefic: false },
  { nameHi: 'राक्षस', isBenefic: false },
  { nameHi: 'देव', isBenefic: true },
  { nameHi: 'कुबेर', isBenefic: true },
  { nameHi: 'यक्ष', isBenefic: true },
  { nameHi: 'किन्नर', isBenefic: true },
  { nameHi: 'भ्रष्ट', isBenefic: false },
  { nameHi: 'कुलघ्न', isBenefic: false },
  { nameHi: 'गरल', isBenefic: false },
  { nameHi: 'वह्नि', isBenefic: false },
  { nameHi: 'माया', isBenefic: false },
  { nameHi: 'पुरीषक', isBenefic: false },
  { nameHi: 'अपांपति', isBenefic: true },
  { nameHi: 'मरुत्वान्', isBenefic: true },
  { nameHi: 'काल', isBenefic: false },
  { nameHi: 'सर्प', isBenefic: false },
  { nameHi: 'अमृत', isBenefic: true },
  { nameHi: 'इन्दु', isBenefic: true },
  { nameHi: 'मृदु', isBenefic: true },
  { nameHi: 'कोमल', isBenefic: true },
  { nameHi: 'हेरम्ब', isBenefic: true },
  { nameHi: 'ब्रह्मा', isBenefic: true },
  { nameHi: 'विष्णु', isBenefic: true },
  { nameHi: 'महेश्वर', isBenefic: true },
  { nameHi: 'देव', isBenefic: true },
  { nameHi: 'आर्द्रा', isBenefic: true },
  { nameHi: 'कलिनाश', isBenefic: true },
  { nameHi: 'क्षितीश्वर', isBenefic: true },
  { nameHi: 'कमलाकर', isBenefic: true },
  { nameHi: 'गुलिक', isBenefic: false },
  { nameHi: 'मृत्यु', isBenefic: false },
  { nameHi: 'काल', isBenefic: false },
  { nameHi: 'दावाग्नि', isBenefic: false },
  { nameHi: 'घोर', isBenefic: false },
  { nameHi: 'यम', isBenefic: false },
  { nameHi: 'कण्टक', isBenefic: false },
  { nameHi: 'सुधा', isBenefic: true },
  { nameHi: 'अमृत', isBenefic: true },
  { nameHi: 'पूर्णचन्द्र', isBenefic: true },
  { nameHi: 'विषदग्ध', isBenefic: false },
  { nameHi: 'कुलनाश', isBenefic: false },
  { nameHi: 'वंशक्षय', isBenefic: false },
  { nameHi: 'उत्पात', isBenefic: false },
  { nameHi: 'काल', isBenefic: false },
  { nameHi: 'सौम्य', isBenefic: true },
  { nameHi: 'कोमल', isBenefic: true },
  { nameHi: 'शीतल', isBenefic: true },
  { nameHi: 'करालदंष्ट्र', isBenefic: false },
  { nameHi: 'चन्द्रमुखी', isBenefic: true },
  { nameHi: 'प्रवीण', isBenefic: true },
  { nameHi: 'कालपावक', isBenefic: false },
  { nameHi: 'दण्डायुध', isBenefic: false },
  { nameHi: 'निर्मल', isBenefic: true },
  { nameHi: 'सौम्य', isBenefic: true },
  { nameHi: 'क्रूर', isBenefic: false },
  { nameHi: 'अतिशीतल', isBenefic: true },
  { nameHi: 'अमृत', isBenefic: true },
  { nameHi: 'पयोधि', isBenefic: true },
  { nameHi: 'भ्रमण', isBenefic: false },
  { nameHi: 'चन्द्ररेखा', isBenefic: true },
];

function mod360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function circularMidpoint(aDeg: number, bDeg: number): number {
  const span = mod360(bDeg - aDeg);
  return mod360(aDeg + span / 2);
}

function isAngleBetween(angle: number, start: number, end: number): boolean {
  const a = mod360(angle - start);
  const span = mod360(end - start);
  return a < span;
}

function evaluateVargaDignity(key: PlanetKey, rashiIndex: number): DignityLevel {
  const r = PLANET_DIGNITY_RULES[key];
  if (r.exalted === rashiIndex) return 'exalted';
  if (r.debilitated === rashiIndex) return 'debilitated';
  if (r.own.includes(rashiIndex)) return 'own';
  if (r.friend.includes(rashiIndex)) return 'friend';
  if (r.enemy.includes(rashiIndex)) return 'enemy';
  return 'neutral';
}

/** Classical Parashari D2 Hora sign (Leo = 4, Cancer = 3) */
export function getHoraRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const isOddSign = rashiIndex % 2 === 0;
  if (isOddSign) {
    return degInSign < 15 ? 4 : 3;
  }
  return degInSign < 15 ? 3 : 4;
}

/** Classical Parashari D3 Drekkana sign (1st, 5th, 9th from sign) */
export function getDrekkanaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(2, Math.floor(degInSign / 10));
  return (rashiIndex + part * 4) % 12;
}

/** Classical Parashari D4 Chaturthamsha sign (1st, 4th, 7th, 10th from sign) */
export function getChaturthamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(3, Math.floor(degInSign / 7.5));
  return (rashiIndex + part * 3) % 12;
}

/** Classical Parashari D7 Saptamsha sign */
export function getSaptamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(6, Math.floor(degInSign / (30 / 7)));
  const isOddSign = rashiIndex % 2 === 0;
  const startSign = isOddSign ? rashiIndex : (rashiIndex + 6) % 12;
  return (startSign + part) % 12;
}

/** Classical Parashari D9 Navamsha sign */
export function getNavamshaSignIndex(siderealLon: number): number {
  return Math.floor(mod360(siderealLon) / (30 / 9)) % 12;
}

/** Classical Parashari D10 Dashamsha sign */
export function getDashamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(9, Math.floor(degInSign / 3));
  const isOddSign = rashiIndex % 2 === 0;
  const startSign = isOddSign ? rashiIndex : (rashiIndex + 8) % 12;
  return (startSign + part) % 12;
}

/** Classical Parashari D12 Dwadashamsha sign */
export function getDwadashamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(11, Math.floor(degInSign / 2.5));
  return (rashiIndex + part) % 12;
}

/** Classical Parashari D16 Shodashamsha sign */
export function getShodashamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(15, Math.floor(degInSign / (30 / 16)));
  const mod3 = rashiIndex % 3;
  // Moveable -> Aries(0), Fixed -> Leo(4), Dual -> Sagittarius(8)
  const startSign = mod3 === 0 ? 0 : mod3 === 1 ? 4 : 8;
  return (startSign + part) % 12;
}

/** Classical Parashari D24 Chaturvimshamsha sign */
export function getChaturvimshamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const part = Math.min(23, Math.floor(degInSign / 1.25));
  const isOddSign = rashiIndex % 2 === 0;
  const startSign = isOddSign ? 4 : 3; // Odd -> Leo(4), Even -> Cancer(3)
  return (startSign + part) % 12;
}

/** राशि को `parts` बराबर हिस्सों में बाँटकर `start` से गिनती */
function countedVarga(siderealLon: number, parts: number, startOf: (rashi: number) => number): number {
  const lon = mod360(siderealLon);
  const rashi = Math.floor(lon / 30) % 12;
  const part = Math.min(parts - 1, Math.floor(((lon - rashi * 30) * parts) / 30));
  return (startOf(rashi) + part) % 12;
}

/** D20 विंशांश: चर मेष, स्थिर धनु, द्विस्वभाव सिंह (बृ.पा.हो.शा. अध्याय 6, श्लोक 17) */
export const getVimshamshaRashiIndex = (lon: number): number => countedVarga(lon, 20, (r) => [0, 8, 4][r % 3]);
/** D27 भांश: अग्नि मेष, पृथ्वी कर्क, वायु तुला, जल मकर (बृ.पा.हो.शा. अध्याय 6) */
export const getBhamshaRashiIndex = (lon: number): number => countedVarga(lon, 27, (r) => [0, 3, 6, 9][r % 4]);
/** D40 खवेदांश: विषम मेष, सम तुला (बृ.पा.हो.शा. अध्याय 6) */
export const getKhavedamshaRashiIndex = (lon: number): number => countedVarga(lon, 40, (r) => (r % 2 === 0 ? 0 : 6));
/** D45 अक्षवेदांश: चर मेष, स्थिर सिंह, द्विस्वभाव धनु (बृ.पा.हो.शा. अध्याय 6, श्लोक 31) */
export const getAkshavedamshaRashiIndex = (lon: number): number => countedVarga(lon, 45, (r) => [0, 4, 8][r % 3]);

/** Classical Parashari D30 Trimshamsha sign */
export function getTrimshamshaRashiIndex(siderealLon: number): number {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const isOddSign = rashiIndex % 2 === 0;
  if (isOddSign) {
    if (degInSign < 5) return 0; // Mars (Aries)
    if (degInSign < 10) return 10; // Saturn (Aquarius)
    if (degInSign < 18) return 8; // Jupiter (Sagittarius)
    if (degInSign < 25) return 2; // Mercury (Gemini)
    return 6; // Venus (Libra)
  }
  if (degInSign < 5) return 1; // Venus (Taurus)
  if (degInSign < 12) return 5; // Mercury (Virgo)
  if (degInSign < 20) return 11; // Jupiter (Pisces)
  if (degInSign < 25) return 9; // Saturn (Capricorn)
  return 7; // Mars (Scorpio)
}

/** Classical Parashari D60 Shashtiamsha sign & Devata */
export function getShashtiamshaInfo(siderealLon: number): {
  rashiIndex: number;
  amshaIndex: number; // 0..59
  nameHi: string;
  isBenefic: boolean;
} {
  const lon = mod360(siderealLon);
  const rashiIndex = Math.floor(lon / 30) % 12;
  const degInSign = lon - rashiIndex * 30;
  const amshaIndex = Math.min(59, Math.floor(degInSign * 2));
  const outSign = (rashiIndex + amshaIndex) % 12;
  const isEvenSign = rashiIndex % 2 === 1;
  const tableIdx = isEvenSign ? 59 - amshaIndex : amshaIndex;
  const meta = D60_DEVATAS[tableIdx] ?? D60_DEVATAS[0];
  return {
    rashiIndex: outSign,
    amshaIndex,
    nameHi: meta.nameHi,
    isBenefic: meta.isBenefic,
  };
}

/**
 * Compute True Sripati (Porphyry) 12 Bhava Madhyas & Sandhis
 * Uses exact sidereal Ascendant (1st cusp) & MC (10th cusp) from birth date, time & location.
 */
export function computeSripatiBhavaCusps(kundali: KundaliData): SripatiBhavaCuspInfo[] {
  const asc = mod360(kundali.lagnaLon);
  let mc: number | null =
    typeof kundali.mcLon === 'number' && Number.isFinite(kundali.mcLon)
      ? mod360(kundali.mcLon)
      : null;

  if (mc === null && kundali.birthDateStr && kundali.birthTimeStr && kundali.city) {
    try {
      const [yStr, mStr, dStr] = kundali.birthDateStr.split('-');
      const [hhStr, mmStr, ssStr] = kundali.birthTimeStr.split(':');
      const bYear = Number(yStr) || 1995;
      const bMonth = Number(mStr) || 8;
      const bDay = Number(dStr) || 15;
      const bHour = Number(hhStr) || 0;
      const bMin = Number(mmStr) || 0;
      const bSec = Number(ssStr) || 0;
      const utcHours = bHour + bMin / 60 + bSec / 3600 - kundali.city.tzOffset;
      const jd =
        typeof kundali.julianDayUTC === 'number' && Number.isFinite(kundali.julianDayUTC)
          ? kundali.julianDayUTC
          : toJulianDayUTC(bYear, bMonth, bDay, utcHours);
      const cusps = calculatePlacidusSiderealCusps(
        jd,
        kundali.city.lat,
        kundali.city.lon,
        kundali.ayanamsa
      );
      mc = mod360(cusps.mc);
    } catch {
      mc = null;
    }
  }

  // Safe fallback if MC could not be resolved
  const mcResolved = mc ?? mod360(asc - 90);
  const ic = mod360(mcResolved + 180); // 4th Bhava Madhya
  const dsc = mod360(asc + 180); // 7th Bhava Madhya

  const q1Span = mod360(ic - asc);
  const q2Span = mod360(dsc - ic);

  const madhyas: number[] = new Array<number>(12);
  madhyas[0] = asc;
  madhyas[1] = mod360(asc + q1Span / 3);
  madhyas[2] = mod360(asc + (2 * q1Span) / 3);
  madhyas[3] = ic;
  madhyas[4] = mod360(ic + q2Span / 3);
  madhyas[5] = mod360(ic + (2 * q2Span) / 3);
  for (let i = 0; i < 6; i++) {
    madhyas[i + 6] = mod360(madhyas[i] + 180);
  }

  return madhyas.map((bhavaMadhyaLon, idx) => {
    const prevMadhya = madhyas[(idx + 11) % 12];
    const nextMadhya = madhyas[(idx + 1) % 12];
    const sandhiStartLon = circularMidpoint(prevMadhya, bhavaMadhyaLon);
    const sandhiEndLon = circularMidpoint(bhavaMadhyaLon, nextMadhya);
    return {
      houseNumber: idx + 1,
      bhavaMadhyaLon,
      sandhiStartLon,
      sandhiEndLon,
      spanDeg: Number(mod360(sandhiEndLon - sandhiStartLon).toFixed(2)),
    };
  });
}

/**
 * Resolve Bhava Chalit house (1..12).
 * Uses Sripati Sandhis when provided; otherwise Equal-Midpoint (±15° around Lagna).
 */
export function getBhavaChalitHouse(
  planetLon: number,
  lagnaLon: number,
  sripatiCusps?: SripatiBhavaCuspInfo[]
): number {
  if (sripatiCusps && sripatiCusps.length === 12) {
    const lon = mod360(planetLon);
    for (const c of sripatiCusps) {
      if (isAngleBetween(lon, c.sandhiStartLon, c.sandhiEndLon)) {
        return c.houseNumber;
      }
    }
  }
  const rel = mod360(planetLon - lagnaLon + 15);
  return (Math.floor(rel / 30) % 12) + 1;
}

function getVargaRashiForLon(vargaId: VargaChartId, siderealLon: number): number {
  switch (vargaId) {
    case 'D1':
    case 'chalit':
      return Math.floor(mod360(siderealLon) / 30) % 12;
    case 'D2':
      return getHoraRashiIndex(siderealLon);
    case 'D3':
      return getDrekkanaRashiIndex(siderealLon);
    case 'D4':
      return getChaturthamshaRashiIndex(siderealLon);
    case 'D7':
      return getSaptamshaRashiIndex(siderealLon);
    case 'D9':
      return getNavamshaSignIndex(siderealLon);
    case 'D10':
      return getDashamshaRashiIndex(siderealLon);
    case 'D12':
      return getDwadashamshaRashiIndex(siderealLon);
    case 'D16':
      return getShodashamshaRashiIndex(siderealLon);
    case 'D20':
      return getVimshamshaRashiIndex(siderealLon);
    case 'D27':
      return getBhamshaRashiIndex(siderealLon);
    case 'D40':
      return getKhavedamshaRashiIndex(siderealLon);
    case 'D45':
      return getAkshavedamshaRashiIndex(siderealLon);
    case 'D24':
      return getChaturvimshamshaRashiIndex(siderealLon);
    case 'D30':
      return getTrimshamshaRashiIndex(siderealLon);
    case 'D60':
      return getShashtiamshaInfo(siderealLon).rashiIndex;
  }
}

function computeVargaChartCore(
  kundali: KundaliData,
  vargaId: VargaChartId
): ComputedVargaChart {
  const meta =
    VARGA_CHART_LIST.find((v) => v.id === vargaId) ?? VARGA_CHART_LIST[0];

  const sripatiCusps = vargaId === 'chalit' ? computeSripatiBhavaCusps(kundali) : undefined;
  const lagnaRashiIndex = getVargaRashiForLon(vargaId, kundali.lagnaLon);
  const lagnaRashiNameHi = RASHI_NAMES_HI[lagnaRashiIndex];

  const placements: VargaPlanetPlacement[] = kundali.planets.map((planet) => {
    const isVargottama = planet.rashiIndex === planet.navamshaRashiIndex;

    if (vargaId === 'chalit') {
      const chalitHouse = getBhavaChalitHouse(planet.siderealLon, kundali.lagnaLon, sripatiCusps);
      const chalitHouseRashi = (kundali.lagnaRashiIndex + chalitHouse - 1) % 12;
      const shiftedFromD1House = chalitHouse !== planet.house ? planet.house : null;
      return {
        planet,
        rashiIndex: chalitHouseRashi,
        rashiNameHi: RASHI_NAMES_HI[planet.rashiIndex],
        house: chalitHouse,
        dignity: planet.dignity,
        dignityLabelHi: planet.dignityLabelHi,
        isVargottama,
        shiftedFromD1House,
      };
    }

    const rashiIndex = getVargaRashiForLon(vargaId, planet.siderealLon);
    const house = ((rashiIndex - lagnaRashiIndex + 12) % 12) + 1;
    const dignity = evaluateVargaDignity(planet.key, rashiIndex);
    const d60Info = vargaId === 'D60' ? getShashtiamshaInfo(planet.siderealLon) : undefined;

    return {
      planet,
      rashiIndex,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      house,
      dignity,
      dignityLabelHi: DIGNITY_LABELS_HI[dignity],
      isVargottama,
      shiftedFromD1House: null,
      shashtiamshaNameHi: d60Info?.nameHi,
      shashtiamshaBenefic: d60Info?.isBenefic,
    };
  });

  const houses: VargaHouseCell[] = Array.from({ length: 12 }, (_, idx) => {
    const houseNumber = idx + 1;
    const rashiIndex = (lagnaRashiIndex + idx) % 12;
    return {
      houseNumber,
      rashiIndex,
      rashiNumber: rashiIndex + 1,
      rashiNameHi: RASHI_NAMES_HI[rashiIndex],
      planets: placements.filter((pl) => pl.house === houseNumber),
    };
  });

  const shiftedPlanets =
    vargaId === 'chalit'
      ? placements
          .filter((pl) => pl.shiftedFromD1House !== null)
          .map((pl) => {
            const from = pl.shiftedFromD1House as number;
            const forward = (pl.house - from + 12) % 12 === 1;
            return {
              planet: pl.planet,
              fromHouse: from,
              toHouse: pl.house,
              directionHi: (forward ? 'अग्रिम भाव में' : 'पूर्व भाव में') as
                | 'अग्रिम भाव में'
                | 'पूर्व भाव में',
            };
          })
      : [];

  const vargottamaPlanets = kundali.planets.filter(
    (p) => p.rashiIndex === p.navamshaRashiIndex
  );

  const strongInVarga = placements.filter(
    (p) => p.dignity === 'exalted' || p.dignity === 'own'
  );
  const kendraTrikona = placements.filter((p) =>
    [1, 4, 5, 7, 9, 10].includes(p.house)
  );

  let horaBalance: ComputedVargaChart['horaBalance'];
  let insightHeadlineHi = '';
  let insightBodyHi = '';

  if (vargaId === 'D2') {
    const sunHoraPlanets = placements
      .filter((p) => p.rashiIndex === 4)
      .map((p) => p.planet);
    const moonHoraPlanets = placements
      .filter((p) => p.rashiIndex === 3)
      .map((p) => p.planet);
    const summaryHi =
      sunHoraPlanets.length > moonHoraPlanets.length
        ? `सूर्य होरा (सिंह) में ${sunHoraPlanets.length} ग्रह हैं — यह स्व-परिश्रम, नेतृत्व, स्वतंत्र निर्णय और कर्म-बल से धन अर्जन की प्रबल क्षमता दर्शाता है।`
        : moonHoraPlanets.length > sunHoraPlanets.length
        ? `चन्द्र होरा (कर्क) में ${moonHoraPlanets.length} ग्रह हैं — यह पारिवारिक सहयोग, कला, व्यापारिक संवाद और सहज समृद्धि के योग दर्शाता है।`
        : `सूर्य होरा (${sunHoraPlanets.length}) और चन्द्र होरा (${moonHoraPlanets.length}) में संतुलित ग्रह-वितरण है — परिश्रम और सहज भाग्य दोनों से स्थिर धन-संचय होगा।`;
    horaBalance = { sunHoraPlanets, moonHoraPlanets, summaryHi };
    insightHeadlineHi = `D2 होरा लग्न: ${lagnaRashiNameHi} (${lagnaRashiIndex === 4 ? 'सूर्य होरा' : 'चन्द्र होरा'})`;
    insightBodyHi = summaryHi;
  } else if (vargaId === 'D3') {
    const thirdPlanets = houses[2]?.planets ?? [];
    insightHeadlineHi = `D3 द्रेष्काण लग्न: ${lagnaRashiNameHi} · पराक्रम भाव में ${thirdPlanets.length} ग्रह`;
    insightBodyHi =
      strongInVarga.length > 0
        ? `द्रेष्काण कुंडली में ${strongInVarga.map((p) => p.planet.nameHi).join(', ')} उच्च/स्वराशि में होकर अदम्य साहस, सहोदर सहयोग और संकल्प-सिद्धि प्रदान कर रहे हैं।`
        : `द्रेष्काण लग्न ${lagnaRashiNameHi} व केंद्र-त्रिकोण में ${kendraTrikona.length} ग्रह निरंतर प्रयास, कौशल विकास और सहोदर सौहार्द का संकेत देते हैं।`;
  } else if (vargaId === 'D4') {
    const fourthPlanets = houses[3]?.planets ?? [];
    insightHeadlineHi = `D4 चतुर्थांश लग्न: ${lagnaRashiNameHi} · सुख भाव में ${fourthPlanets.length} ग्रह`;
    insightBodyHi =
      strongInVarga.length > 0
        ? `चतुर्थांश में ${strongInVarga.map((p) => p.planet.nameHi).join(', ')} प्रबल होने से स्थायी भूमि-भवन, गृह शांति और उत्तरोत्तर संपत्ति-वृद्धि के उत्तम योग बनते हैं।`
        : `चतुर्थांश लग्न ${lagnaRashiNameHi} के अनुसार सुविचारित अचल निवेश और पारिवारिक स्थिरता दीर्घकाल में सुखद परिणाम देगी।`;
  } else if (vargaId === 'D10') {
    const tenthPlanets = houses[9]?.planets ?? [];
    insightHeadlineHi = `D10 दशमांश लग्न: ${lagnaRashiNameHi} · कर्म भाव में ${tenthPlanets.length} ग्रह`;
    insightBodyHi =
      tenthPlanets.length > 0
        ? `दशमांश के दशम भाव में ${tenthPlanets
            .map((p) => p.planet.nameHi)
            .join(', ')} की उपस्थिति कार्यक्षेत्र में स्पष्ट पहचान और उच्च दायित्व दर्शाती है। ${
            strongInVarga.length > 0
              ? `${strongInVarga.map((p) => p.planet.nameHi).join(', ')} उच्च/स्वराशि में होने से करियर को दीर्घकालिक स्थायित्व मिलेगा।`
              : 'निरंतर कौशल विकास और अनुशासन से पदोन्नति के अवसर प्रबल रहेंगे।'
          }`
        : `दशमांश के केंद्र व त्रिकोण भावों में ${kendraTrikona.length} ग्रह सक्रिय हैं। ${
            strongInVarga.length > 0
              ? `${strongInVarga.map((p) => p.planet.nameHi).join(', ')} प्रबल अवस्था में होकर पेशेवर प्रगति को सहयोग देते हैं।`
              : 'सही दिशा और दीर्घकालिक योजना से करियर में क्रमिक उन्नति सुनिश्चित होगी।'
          }`;
  } else if (vargaId === 'D7') {
    const fifthPlanets = houses[4]?.planets ?? [];
    insightHeadlineHi = `D7 सप्तांश लग्न: ${lagnaRashiNameHi} · पंचम भाव में ${fifthPlanets.length} ग्रह`;
    insightBodyHi =
      fifthPlanets.length > 0
        ? `सप्तांश के पंचम भाव में ${fifthPlanets
            .map((p) => p.planet.nameHi)
            .join(', ')} की उपस्थिति संतान पक्ष, सृजनात्मक प्रतिभा और बौद्धिक विरासत को विशिष्ट बल प्रदान करती है।`
        : `सप्तांश लग्न ${lagnaRashiNameHi} तथा केंद्र-त्रिकोण में ${kendraTrikona.length} ग्रहों की स्थिति पारिवारिक सौहार्द, संतान कल्याण और सृजनात्मक कार्यों के लिए सकारात्मक संकेत देती है।`;
  } else if (vargaId === 'D9') {
    insightHeadlineHi = `D9 नवांश लग्न: ${lagnaRashiNameHi}${
      vargottamaPlanets.length > 0
        ? ` · ${vargottamaPlanets.length} वर्गोत्तम ग्रह`
        : ''
    }`;
    insightBodyHi =
      vargottamaPlanets.length > 0
        ? `आपकी कुंडली में ${vargottamaPlanets
            .map((p) => p.nameHi)
            .join(', ')} वर्गोत्तम हैं (D1 और D9 दोनों में समान राशि) — ऐसे ग्रह अपनी महादशा व अन्तर्दशा में अत्यंत स्पष्ट और शुभ फल प्रदान करते हैं।`
        : `नवांश कुंडली में ${strongInVarga.length} ग्रह उच्च या स्वराशि बल प्राप्त कर रहे हैं, जो विवाह, धर्म और जीवन के उत्तरार्ध में स्थिरता दर्शाते हैं।`;
  } else if (vargaId === 'D12') {
    insightHeadlineHi = `D12 द्वादशांश लग्न: ${lagnaRashiNameHi} · पैतृक संस्कार चक्र`;
    insightBodyHi = `द्वादशांश में ${strongInVarga.length} ग्रह उच्च/स्वराशि में स्थित हैं तथा नवम-चतुर्थ संबंध माता-पिता के आशीर्वाद, कुल-मर्यादा और पैतृक विरासत से सहयोग दर्शाते हैं।`;
  } else if (vargaId === 'D16') {
    insightHeadlineHi = `D16 षोडशांश लग्न: ${lagnaRashiNameHi} · वाहन एवं सुख विश्लेषण`;
    insightBodyHi = `षोडशांश के केंद्र-त्रिकोण में ${kendraTrikona.length} ग्रह जीवन में वाहन, भौतिक सुविधा और मानसिक आनंद की स्वाभाविक सहजता को पुष्ट करते हैं।`;
  } else if (vargaId === 'D24') {
    insightHeadlineHi = `D24 चतुर्विंशांश लग्न: ${lagnaRashiNameHi} · विद्या एवं सिद्धि`;
    insightBodyHi = `चतुर्विंशांश में ${kendraTrikona.length} ग्रह केंद्र-त्रिकोण में सक्रिय हैं${
      strongInVarga.length > 0
        ? ` और ${strongInVarga.map((p) => p.planet.nameHi).join(', ')} प्रबल होकर उच्च विद्या व बौद्धिक नेतृत्व प्रदान कर रहे हैं।`
        : ' — निरंतर स्वाध्याय व एकाग्रता से विशेष शैक्षणिक उपलब्धि प्राप्त होगी।'
    }`;
  } else if (vargaId === 'D30') {
    insightHeadlineHi = `D30 त्रिशांश लग्न: ${lagnaRashiNameHi} · अरिष्ट सुरक्षा मापक`;
    insightBodyHi = `त्रिशांश के अनुसार केंद्र व त्रिकोण में ${kendraTrikona.length} ग्रह और ${strongInVarga.length} उच्च/स्वराशि ग्रह आपकी रोग-प्रतिरोधक क्षमता और संयमित चारित्रिक बल की रक्षा करते हैं।`;
  } else if (vargaId === 'D20' || vargaId === 'D27' || vargaId === 'D40' || vargaId === 'D45') {
    insightHeadlineHi = `${meta.shortLabelHi} लग्न: ${lagnaRashiNameHi} · ${strongInVarga.length} ग्रह उच्च/स्वराशि में`;
    insightBodyHi =
      strongInVarga.length > 0
        ? `इस वर्ग में ${strongInVarga.map((p) => p.planet.nameHi).join(', ')} मज़बूत हैं, इसलिए ${meta.domainHi} के विषय में इन ग्रहों की दशा सहयोग देती है।`
        : `इस वर्ग में कोई ग्रह उच्च या स्वराशि में नहीं है; ${meta.domainHi} के विषय में फल मुख्य कुंडली और दशा से देखें।`;
  } else if (vargaId === 'D60') {
    const beneficD60 = placements.filter((pl) => pl.shashtiamshaBenefic);
    const devataNames = placements
      .slice(0, 4)
      .map((pl) => `${pl.planet.nameHi} (${pl.shashtiamshaNameHi ?? ''})`)
      .join(', ');
    insightHeadlineHi = `D60 षष्ट्यंश लग्न: ${lagnaRashiNameHi} · ${beneficD60.length}/9 शुभ षष्ट्यंश`;
    insightBodyHi = `बृहत् पाराशर होरा शास्त्रानुसार आपके ${beneficD60.length} ग्रह शुभ षष्ट्यंश अंश में स्थित हैं (${devataNames}), जो दशा फल की वास्तविक शुद्धि व पूर्व-पुण्य बल दर्शाते हैं।`;
  } else if (vargaId === 'chalit') {
    const spanSample = sripatiCusps?.[0]?.spanDeg ?? 30;
    insightHeadlineHi =
      shiftedPlanets.length > 0
        ? `श्रीपति भाव चलित में ${shiftedPlanets.length} ग्रहों का भाव परिवर्तन`
        : `श्रीपति चलित में सभी ग्रह मूल भाव में स्थिर (लग्न विस्तार ${spanSample}°)`;
    insightBodyHi =
      shiftedPlanets.length > 0
        ? `${shiftedPlanets
            .map((s) => `${s.planet.nameHi} (भाव ${s.fromHouse} → ${s.toHouse})`)
            .join(', ')} श्रीपति भाव-संधि पार कर रहे हैं। दशा व गोचर काल में इन ग्रहों का फल परिवर्तित भाव से भी अनुभव होगा।`
        : `श्रीपति पद्धति (लग्न एवं दशम मध्य आधारित भाव-संधि) में भी सभी नौ ग्रह अपने मूल भाव में ही स्थित हैं, अतः लग्न चक्र के फल प्रत्यक्ष रूप से घटित होते हैं।`;
  } else {
    insightHeadlineHi = `D1 लग्न: ${lagnaRashiNameHi} · ${strongInVarga.length} ग्रह उच्च/स्वराशि में`;
    insightBodyHi = `मूल जन्म कुंडली में ${kendraTrikona.length} ग्रह केंद्र व त्रिकोण भावों में स्थित हैं। बाईं और दाईं ओर किसी भी वर्ग (D9, D10, D60 या श्रीपति भाव चलित) से इसकी सीधी तुलना करें।`;
  }

  return {
    meta,
    lagnaRashiIndex,
    lagnaRashiNameHi,
    houses,
    placements,
    shiftedPlanets,
    vargottamaPlanets,
    horaBalance,
    sripatiCusps,
    insightHeadlineHi,
    insightBodyHi,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function computeVargaChart(
  ...args: Parameters<typeof computeVargaChartCore>
): ReturnType<typeof computeVargaChartCore> {
  return withPlain(attachVargaPlain, computeVargaChartCore(...args));
}
