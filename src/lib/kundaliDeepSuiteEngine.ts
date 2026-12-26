import { NATURAL_FRIENDS as NAISARGIKA_FRIENDS, NATURAL_ENEMIES as NAISARGIKA_ENEMIES } from './grahaMaitri';
import { attachJaiminiPlain, type PlainReading, withPlain } from './plainReading';
/**
 * Deep Parashari & Jaimini Kundali Calculation Engine
 * Implements authentic Panchadha Maitri (5-fold planetary friendship),
 * Jaimini 7 Chara Karakas (Atmakaraka..Darakaraka), Karakamsa & Ishta Devata,
 * Pushkara Navamsha & Vargottama detector, Element/Guna balance,
 * 12-House Layman Inspector summaries, and Plain-Text Jyotish Passport builder.
 */

import {
  calculateFullShadbala,
  RASHI_LORD_KEY,
} from './advancedParashariEngine';
import type { AshtakavargaReport } from './ashtakavarga';
import { getPlanetNameEn } from './dashaTransitionEngine';
import {
  RASHI_NAMES_EN as CORE_RASHI_NAMES_EN,
  RASHI_NAMES_HI as CORE_RASHI_NAMES_HI,
} from './jyotishCore';
import type { KundaliYogasReport } from './kundaliYogas';
import type { KundaliData, PlanetKey } from './vedicKundali';
import type { VimshottariResult } from './vimshottariDasha';

export const RASHI_NAMES_EN: string[] = [...CORE_RASHI_NAMES_EN];
export const RASHI_NAMES_HI: string[] = [...CORE_RASHI_NAMES_HI];

export type MaitriLevel = 'adhi-mitra' | 'mitra' | 'sama' | 'shatru' | 'adhi-shatru';



export interface PanchadhaMaitriRow {
  planetKey: PlanetKey;
  relations: Record<PlanetKey, MaitriLevel | 'self'>;
}

export function calculatePanchadhaMaitri(kundali: KundaliData): PanchadhaMaitriRow[] {
  const keys: PlanetKey[] = [
    'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu',
  ];
  const houseMap = new Map<PlanetKey, number>();
  for (const p of kundali.planets) {
    houseMap.set(p.key, p.house);
  }

  return keys.map((from) => {
    const fromH = houseMap.get(from) ?? 1;
    const relations = {} as Record<PlanetKey, MaitriLevel | 'self'>;

    for (const to of keys) {
      if (from === to) {
        relations[to] = 'self';
        continue;
      }
      const toH = houseMap.get(to) ?? 1;
      const dist = ((toH - fromH + 12) % 12) + 1;
      // Tatkalika Maitri: planets in 2,3,4,10,11,12 from `from` are temporary friends
      const tatkalikaScore = [2, 3, 4, 10, 11, 12].includes(dist) ? 1 : -1;
      const naisargikaScore = NAISARGIKA_FRIENDS[from].includes(to)
        ? 1
        : NAISARGIKA_ENEMIES[from].includes(to)
          ? -1
          : 0;
      const sum = tatkalikaScore + naisargikaScore;
      relations[to] =
        sum >= 2
          ? 'adhi-mitra'
          : sum === 1
            ? 'mitra'
            : sum === 0
              ? 'sama'
              : sum === -1
                ? 'shatru'
                : 'adhi-shatru';
    }
    return { planetKey: from, relations };
  });
}

export interface JaiminiKarakaItem {
  code: 'AK' | 'AmK' | 'BK' | 'MK' | 'PK' | 'GK' | 'DK';
  titleEn: string;
  titleHi: string;
  domainEn: string;
  domainHi: string;
  planetKey: PlanetKey;
  planetNameHi: string;
  degreeInSign: number;
  rashiIndex: number;
  navamshaRashiIndex: number;
}

export interface JaiminiProfileReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  karakas: JaiminiKarakaItem[];
  atmakaraka: JaiminiKarakaItem;
  amatyakaraka: JaiminiKarakaItem;
  darakaraka: JaiminiKarakaItem;
  karakamsaRashiIndex: number;
  ishtaDevataHouseSign: number;
  ishtaDevataLord: PlanetKey;
  ishtaDevataEn: string;
  ishtaDevataHi: string;
  ishtaMantraHi: string;
  ishtaMantraEn: string;
  /** कारकांश से बारहवाँ खाली: देवता राशि के स्वामी से लिया गया, जो आज की रीति है, सूत्र नहीं */
  ishtaFromEmptyHouse: boolean;
  /** जैमिनि 1.4.43: भ्रातृकारक से भक्ति का स्वरूप */
  devotion: { planetKey: PlanetKey; hi: string; en: string };
  soulLessonEn: string;
  soulLessonHi: string;
}

/** भक्ति का देवता: बृ.पा.हो.शा., कारकांश फल, कारकांश से बारहवें का ग्रह केतु के साथ; अवतार: बृ.पा.हो.शा. 2.5-7 */
const ISHTA_DEVATA_MAP: Record<
  PlanetKey,
  { en: string; hi: string; mantraHi: string; mantraEn: string }
> = {
  sun: {
    en: 'Surya Narayana / Shri Rama',
    hi: 'सूर्य नारायण / श्री राम',
    mantraHi: 'ॐ घृणि सूर्याय नमः',
    mantraEn: 'Om Ghrini Suryaya Namah',
  },
  moon: {
    en: 'Maa Gauri / Parvati / Lord Krishna',
    hi: 'माँ गौरी / पार्वती / श्री कृष्ण',
    mantraHi: 'ॐ श्रीं ह्रीं क्लीं गौर्यै नमः',
    mantraEn: 'Om Shreem Hreem Kleem Gauryai Namah',
  },
  mars: {
    en: 'Lord Kartikeya / Narasimha',
    hi: 'भगवान कार्तिकेय / श्री नरसिंह',
    mantraHi: 'ॐ शरवणभवाय नमः',
    mantraEn: 'Om Sharavanabhavaya Namah',
  },
  mercury: {
    en: 'Lord Maha Vishnu / Shri Narayana',
    hi: 'भगवान महाविष्णु / श्री नारायण',
    mantraHi: 'ॐ नमो भगवते वासुदेवाय',
    mantraEn: 'Om Namo Bhagavate Vasudevaya',
  },
  jupiter: {
    en: 'Lord Shiva / Vamana',
    hi: 'भगवान शिव / श्री वामन',
    mantraHi: 'ॐ नमः शिवाय',
    mantraEn: 'Om Namah Shivaya',
  },
  venus: {
    en: 'Maa Mahalakshmi / Parashurama',
    hi: 'माँ महालक्ष्मी / श्री परशुराम',
    mantraHi: 'ॐ श्रीं महालक्ष्म्यै नमः',
    mantraEn: 'Om Shreem Mahalakshmyai Namah',
  },
  saturn: {
    en: 'Lord Vishnu / Kurma',
    hi: 'भगवान विष्णु / श्री कूर्म',
    mantraHi: 'ॐ नमो भगवते वासुदेवाय',
    mantraEn: 'Om Namo Bhagavate Vasudevaya',
  },
  rahu: {
    en: 'Maa Durga / Varaha Narayana',
    hi: 'माँ दुर्गा / भगवान वराह',
    mantraHi: 'ॐ दुं दुर्गायै नमः',
    mantraEn: 'Om Dum Durgayai Namah',
  },
  ketu: {
    en: 'Shri Ganesha / Matsya Narayana',
    hi: 'श्री गणेश / भगवान मत्स्य',
    mantraHi: 'ॐ गं गणपतये नमः',
    mantraEn: 'Om Gam Ganapataye Namah',
  },
};

const AK_LESSONS: Record<PlanetKey, { en: string; hi: string }> = {
  sun: {
    en: 'Cultivating humble leadership without ego; shining so others grow around you.',
    hi: 'अहंकार से मुक्त होकर विनम्र नेतृत्व और स्वाभिमान के साथ दूसरों को मार्ग दिखाना।',
  },
  moon: {
    en: 'Deep compassion, nurturing emotional wisdom, and trusting inner intuition.',
    hi: 'करुणा, भावनात्मक परिपक्वता और मन की निर्मलता से परिवार व समाज का पोषण।',
  },
  mars: {
    en: 'Channeling fierce courage into righteous protection while mastering patience.',
    hi: 'साहस व ऊर्जा को क्रोध के बजाय धर्म, रक्षा और रचनात्मक अनुशासन में लगाना।',
  },
  mercury: {
    en: 'Truthful speech, lifelong curiosity, and using sharp intellect to simplify life.',
    hi: 'सत्य-मधुर वाणी, निरंतर ज्ञान-अर्जन और बुद्धि का कल्याणकारी उपयोग।',
  },
  jupiter: {
    en: 'Honoring elders, teachers, and ethics; expanding abundance through generosity.',
    hi: 'गुरुजनों व धर्म का सम्मान तथा ज्ञान व उदारता से जीवन का विस्तार।',
  },
  venus: {
    en: 'Devoted love, artistic grace, and finding sacred beauty without attachment.',
    hi: 'निश्छल प्रेम, कला-सौंदर्य और संबंधों में पवित्र समर्पण व संतुलन।',
  },
  saturn: {
    en: 'Tireless service, empathy for the struggling, and turning discipline into mastery.',
    hi: 'निष्काम कर्म, धैर्य, सेवाभाव और कठिन परिस्थितियों में भी अडिग अनुशासन।',
  },
  rahu: { en: 'Seeking truth beyond illusion.', hi: 'भ्रम से परे सत्य की खोज।' },
  ketu: { en: 'Spiritual detachment and insight.', hi: 'आध्यात्मिक विवेक और सहज वैराग्य।' },
};

// उच्च राशियाँ: सूर्य मेष, चन्द्र वृष, मंगल मकर, बुध कन्या, गुरु कर्क, शुक्र मीन, शनि तुला
const DEVATA_EXALT_SIGN: Partial<Record<PlanetKey, number>> = {
  sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6,
};

/**
 * जैमिनि सूत्र 1.4.43 (अमात्यानुचराद्देवताभक्तिः): अमात्यकारक के बाद वाला ग्रह, यानी भ्रातृकारक।
 * टीकाएँ (काशीराम, सीताराम झा, सुरेश चन्द्र मिश्र): शुभ ग्रह से सौम्य, पाप ग्रह से उग्र देवता;
 * उच्च या अपनी राशि में भक्ति दृढ़, नीच या शत्रु राशि में अस्थिर।
 */
export function devotionFromBhratrikaraka(planet: PlanetKey, nameHi: string, sign: number): JaiminiProfileReport['devotion'] {
  const gentle = ['moon', 'mercury', 'jupiter', 'venus'].includes(planet);
  const lord = RASHI_LORD_KEY[sign] as PlanetKey;
  const exalt = DEVATA_EXALT_SIGN[planet];
  const firm = lord === planet || exalt === sign;
  const wavering =
    !firm &&
    ((exalt !== undefined && (exalt + 6) % 12 === sign) ||
      (NAISARGIKA_ENEMIES[planet] ?? []).includes(lord));
  const formHi = gentle ? 'देवता के सौम्य रूप (जैसे विष्णु, कृष्ण)' : 'देवता के तेजस्वी रूप (जैसे काली, रुद्र, भैरव)';
  const formEn = gentle ? 'a gentle form of the deity (such as Vishnu or Krishna)' : 'a fierce, protective form (such as Kali, Rudra or Bhairava)';
  const holdHi = firm ? ' भक्ति टिकने वाली है।' : wavering ? ' मन बदल सकता है, इसलिए छोटा रोज़ का नियम रखें।' : '';
  const holdEn = firm ? ' Devotion tends to stay firm.' : wavering ? ' Interest may come and go, so keep a small daily habit.' : '';
  return {
    planetKey: planet,
    hi: `भ्रातृकारक ${nameHi} से: ${formHi} की ओर झुकाव।${holdHi} (जैमिनि 1.4.43, टीका सहित)`,
    en: `From the Bhratrikaraka, ${getPlanetNameEn(planet)}: a pull towards ${formEn}.${holdEn} (Jaimini 1.4.43 with commentary)`,
  };
}

function calculateJaiminiProfileCore(kundali: KundaliData): JaiminiProfileReport {
  const sevenKeys: PlanetKey[] = [
    'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn',
  ];
  const sorted = kundali.planets
    .filter((p) => sevenKeys.includes(p.key))
    .map((p) => ({
      p,
      deg: ((p.siderealLon % 30) + 30) % 30,
    }))
    .sort((a, b) => b.deg - a.deg);

  const defs: {
    code: JaiminiKarakaItem['code'];
    titleEn: string;
    titleHi: string;
    domainEn: string;
    domainHi: string;
  }[] = [
    { code: 'AK', titleEn: 'Atmakaraka', titleHi: 'आत्मकारक', domainEn: 'Soul Purpose & Core Life Lesson', domainHi: 'आत्मा का लक्ष्य व जीवन पाठ' },
    { code: 'AmK', titleEn: 'Amatyakaraka', titleHi: 'अमात्यकारक', domainEn: 'Career, Status & Guidance', domainHi: 'करियर, पद व आजीविका' },
    { code: 'BK', titleEn: 'Bhratrikaraka', titleHi: 'भ्रातृकारक', domainEn: 'Mentors, Courage & Siblings', domainHi: 'गुरु, साहस व भाई-बहन' },
    { code: 'MK', titleEn: 'Matrikaraka', titleHi: 'मातृकारक', domainEn: 'Mother, Home & Emotional Peace', domainHi: 'माता, गृह-सुख व मनःशांति' },
    { code: 'PK', titleEn: 'Putrakaraka', titleHi: 'पुत्रकारक', domainEn: 'Creativity, Children & Intellect', domainHi: 'संतान, सृजनशीलता व बुद्धि' },
    { code: 'GK', titleEn: 'Gnatikaraka', titleHi: 'ज्ञातिकारक', domainEn: 'Resilience, Competition & Healing', domainHi: 'संघर्ष-विजय व रोग प्रतिरोध' },
    { code: 'DK', titleEn: 'Darakaraka', titleHi: 'दारकारक', domainEn: 'Spouse & Business Partnerships', domainHi: 'जीवनसाथी व साझेदारी' },
  ];

  const karakas: JaiminiKarakaItem[] = defs.map((def, i) => {
    const item = sorted[i] ?? sorted[0];
    return {
      ...def,
      planetKey: item.p.key,
      planetNameHi: item.p.nameHi,
      degreeInSign: item.deg,
      rashiIndex: item.p.rashiIndex,
      navamshaRashiIndex: item.p.navamshaRashiIndex,
    };
  });

  const atmakaraka = karakas[0];
  const amatyakaraka = karakas[1];
  const darakaraka = karakas[6];
  const karakamsaRashiIndex = atmakaraka.navamshaRashiIndex;
  const ishtaDevataHouseSign = (karakamsaRashiIndex + 11) % 12; // 12th from Karakamsa

  // Check if any planet sits in 12th from Karakamsa in D9; else use its sign lord
  const occupants12 = kundali.planets.filter(
    (p) => p.navamshaRashiIndex === ishtaDevataHouseSign
  );
  const ishtaDevataLord: PlanetKey =
    occupants12.length > 0
      ? (occupants12.find((p) => p.key !== 'ketu') ?? occupants12[0]).key
      : (RASHI_LORD_KEY[ishtaDevataHouseSign] as PlanetKey);

  const deity = ISHTA_DEVATA_MAP[ishtaDevataLord] ?? ISHTA_DEVATA_MAP.jupiter;
  const lesson = AK_LESSONS[atmakaraka.planetKey] ?? AK_LESSONS.sun;

  return {
    karakas,
    atmakaraka,
    amatyakaraka,
    darakaraka,
    karakamsaRashiIndex,
    ishtaDevataHouseSign,
    ishtaDevataLord,
    ishtaDevataEn: deity.en,
    ishtaDevataHi: deity.hi,
    ishtaMantraHi: deity.mantraHi,
    ishtaMantraEn: deity.mantraEn,
    ishtaFromEmptyHouse: occupants12.length === 0,
    devotion: devotionFromBhratrikaraka(karakas[2].planetKey, karakas[2].planetNameHi, karakas[2].rashiIndex),
    soulLessonEn: lesson.en,
    soulLessonHi: lesson.hi,
  };
}

// Pushkara Navamsha padas per element (0=Fire, 1=Earth, 2=Air, 3=Water) -> Navamsha padas (1..9)
const PUSHKARA_PADAS_BY_ELEMENT: Record<number, number[]> = {
  0: [7, 9], // Fire signs (Aries, Leo, Sag): 20°00–23°20 (Libra), 26°40–30°00 (Sagittarius)
  1: [3, 5], // Earth signs (Taurus, Virgo, Cap): 6°40–10°00 (Pisces), 13°20–16°40 (Taurus)
  2: [6, 8], // Air signs (Gemini, Libra, Aq): 16°40–20°00 (Pisces), 23°20–26°40 (Taurus)
  3: [1, 3], // Water signs (Cancer, Scorpio, Pisces): 0°00–3°20 (Cancer), 6°40–10°00 (Virgo)
};

export function isPushkaraNavamsha(longitude: number): boolean {
  const norm = ((longitude % 360) + 360) % 360;
  const rashiIdx = Math.floor(norm / 30);
  const degInSign = norm % 30;
  const pada = Math.floor(degInSign / (30 / 9)) + 1;
  const element = rashiIdx % 4;
  return (PUSHKARA_PADAS_BY_ELEMENT[element] ?? []).includes(pada);
}

export interface ElementGunaBalance {
  elements: { key: 'fire' | 'earth' | 'air' | 'water'; labelEn: string; labelHi: string; count: number; pct: number }[];
  gunas: { key: 'sattva' | 'rajas' | 'tamas'; labelEn: string; labelHi: string; count: number; pct: number }[];
  dominantElementEn: string;
  dominantElementHi: string;
  balanceTipEn: string;
  balanceTipHi: string;
}

export function calculateElementAndGunaBalance(kundali: KundaliData): ElementGunaBalance {
  const counts = { fire: 0, earth: 0, air: 0, water: 0 };
  const gunaCounts = { sattva: 0, rajas: 0, tamas: 0 };

  const sattvaPlanets = new Set<PlanetKey>(['sun', 'moon', 'jupiter']);
  const rajasPlanets = new Set<PlanetKey>(['mercury', 'venus']);

  // Weight Lagna + 9 planets = 10 points
  const allRashis = [kundali.lagnaRashiIndex, ...kundali.planets.map((p) => p.rashiIndex)];
  for (const r of allRashis) {
    const mod = r % 4;
    if (mod === 0) counts.fire += 1;
    else if (mod === 1) counts.earth += 1;
    else if (mod === 2) counts.air += 1;
    else counts.water += 1;
  }

  for (const p of kundali.planets) {
    if (sattvaPlanets.has(p.key)) gunaCounts.sattva += 1;
    else if (rajasPlanets.has(p.key)) gunaCounts.rajas += 1;
    else gunaCounts.tamas += 1;
  }

  const totalEl = Math.max(1, allRashis.length);
  const elements = [
    { key: 'fire' as const, labelEn: 'Agni (Fire)', labelHi: 'अग्नि तत्व', count: counts.fire, pct: Math.round((counts.fire / totalEl) * 100) },
    { key: 'earth' as const, labelEn: 'Prithvi (Earth)', labelHi: 'पृथ्वी तत्व', count: counts.earth, pct: Math.round((counts.earth / totalEl) * 100) },
    { key: 'air' as const, labelEn: 'Vayu (Air)', labelHi: 'वायु तत्व', count: counts.air, pct: Math.round((counts.air / totalEl) * 100) },
    { key: 'water' as const, labelEn: 'Jal (Water)', labelHi: 'जल तत्व', count: counts.water, pct: Math.round((counts.water / totalEl) * 100) },
  ];

  const totalG = Math.max(1, kundali.planets.length);
  const gunas = [
    { key: 'sattva' as const, labelEn: 'Sattva (Clarity)', labelHi: 'सत्त्व गुण', count: gunaCounts.sattva, pct: Math.round((gunaCounts.sattva / totalG) * 100) },
    { key: 'rajas' as const, labelEn: 'Rajas (Drive)', labelHi: 'रजस् गुण', count: gunaCounts.rajas, pct: Math.round((gunaCounts.rajas / totalG) * 100) },
    { key: 'tamas' as const, labelEn: 'Tamas (Depth)', labelHi: 'तमस् गुण', count: gunaCounts.tamas, pct: Math.round((gunaCounts.tamas / totalG) * 100) },
  ];

  const top = [...elements].sort((a, b) => b.count - a.count)[0];
  const tipMap: Record<typeof top.key, { en: string; hi: string }> = {
    fire: {
      en: 'High Agni brings strong initiative and courage; balance with cooling hydration, evening walks, and mindful pauses before reacting.',
      hi: 'अग्नि तत्व प्रधान होने से उत्साह व नेतृत्व प्रबल है; संतुलन हेतु शीतल जल, शांत सायं भ्रमण व धैर्य का अभ्यास करें।',
    },
    earth: {
      en: 'High Prithvi grants reliability and financial patience; invite occasional spontaneity and movement to avoid rigidity.',
      hi: 'पृथ्वी तत्व स्थिरता व व्यावहारिकता देता है; जीवन में लचीलापन व नवीनता बनाए रखने हेतु नए अनुभव अपनाएँ।',
    },
    air: {
      en: 'High Vayu sharpens communication and ideas; ground daily energy with warm meals, Pranayama, and written priorities.',
      hi: 'वायु तत्व विचारशीलता व संवाद बढ़ाता है; चंचलता कम करने हेतु प्राणायाम, नियमित भोजन और लिखित दिनचर्या अपनाएँ।',
    },
    water: {
      en: 'High Jal deepens empathy and intuition; protect emotional boundaries and maintain a structured morning routine.',
      hi: 'जल तत्व संवेदनशीलता व अंतर्ज्ञान गहरा करता है; भावनात्मक संतुलन हेतु स्पष्ट सीमाएँ व प्रातःकालीन अनुशासन रखें।',
    },
  };

  return {
    elements,
    gunas,
    dominantElementEn: top.labelEn,
    dominantElementHi: top.labelHi,
    balanceTipEn: tipMap[top.key].en,
    balanceTipHi: tipMap[top.key].hi,
  };
}

export const HOUSE_DOMAINS: { num: number; en: string; hi: string }[] = [
  { num: 1, en: 'Self, Vitality & Personality (Tanu)', hi: 'प्रथम भाव — व्यक्तित्व, स्वास्थ्य व जीवन-दिशा' },
  { num: 2, en: 'Wealth, Family & Speech (Dhana)', hi: 'द्वितीय भाव — संचित धन, कुटुंब व वाणी' },
  { num: 3, en: 'Courage, Skills & Siblings (Sahaja)', hi: 'तृतीय भाव — पराक्रम, कौशल व छोटे भाई-बहन' },
  { num: 4, en: 'Home, Mother & Peace (Sukha)', hi: 'चतुर्थ भाव — गृह-सुख, माता, वाहन व शांति' },
  { num: 5, en: 'Wisdom, Creativity & Children (Putra)', hi: 'पंचम भाव — बुद्धि, संतान, शिक्षा व पूर्व-पुण्य' },
  { num: 6, en: 'Service, Health & Victory (Ripu)', hi: 'षष्ठ भाव — सेवा, स्वास्थ्य-रक्षा व प्रतिस्पर्धा' },
  { num: 7, en: 'Marriage & Partnerships (Kalatra)', hi: 'सप्तम भाव — विवाह, जीवनसाथी व व्यापार साझेदारी' },
  { num: 8, en: 'Transformation & Research (Ayur)', hi: 'अष्टम भाव — गूढ़ ज्ञान, शोध व अचानक परिवर्तन' },
  { num: 9, en: 'Fortune, Dharma & Mentors (Bhagya)', hi: 'नवम भाव — भाग्य, धर्म, गुरु व लंबी यात्राएँ' },
  { num: 10, en: 'Career, Status & Karma (Karma)', hi: 'दशम भाव — करियर, पद-प्रतिष्ठा व कर्मक्षेत्र' },
  { num: 11, en: 'Gains, Income & Network (Labha)', hi: 'एकादश भाव — आय, लाभ, मित्र व इच्छा-पूर्ति' },
  { num: 12, en: 'Rest, Abroad & Moksha (Vyaya)', hi: 'द्वादश भाव — विदेश, व्यय, विश्राम व आध्यात्मिक मुक्ति' },
];

export function buildJyotishPassportText(params: {
  kundali: KundaliData;
  dasha: VimshottariResult;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
}): string {
  const { kundali, dasha, yogasReport, ashtakavargaReport } = params;
  const shadbala = calculateFullShadbala(kundali);
  const jaimini = calculateJaiminiProfile(kundali);

  const lines = [
    `=== JYOTISH KUNDALI PASSPORT ===`,
    `Name: ${kundali.name || 'Native'}`,
    `Birth: ${kundali.birthDateStr} ${kundali.birthTimeStr} · ${kundali.city.nameEn}`,
    `Lagna: ${RASHI_NAMES_EN[kundali.lagnaRashiIndex]} (${kundali.lagnaRashiNameHi})`,
    `Moon Rashi & Nakshatra: ${kundali.avakahada.janmaRashiHi} · ${kundali.avakahada.janmaNakshatraHi} Pada ${kundali.avakahada.janmaPada}`,
    `Active Dasha: ${getPlanetNameEn(dasha.activeMahadasha.planet.key)} MD / ${getPlanetNameEn(dasha.activeAntardasha.planet.key)} AD / ${getPlanetNameEn(dasha.activePratyantardasha.planet.key)} PD`,
    `Atmakaraka: ${getPlanetNameEn(jaimini.atmakaraka.planetKey)} | Ishta Devata: ${jaimini.ishtaDevataEn}`,
    `Strongest Planet: ${shadbala.strongestPlanet.nameEn} (${Math.round(shadbala.strongestPlanet.strengthRatio * 100)}%) | Weakest: ${shadbala.weakestPlanet.nameEn} (${Math.round(shadbala.weakestPlanet.strengthRatio * 100)}%)`,
    ``,
    `D1 Planets:`,
    ...kundali.planets.map(
      (p) =>
        `- ${getPlanetNameEn(p.key)}: H${p.house} ${RASHI_NAMES_EN[p.rashiIndex]} ${p.degreeFormatted} (${p.dignity}${p.isRetrograde ? ', R' : ''}${p.rashiIndex === p.navamshaRashiIndex ? ', Vargottama' : ''})`
    ),
    ``,
    `Top Yogas: ${yogasReport.activeAuspicious.slice(0, 4).map((y) => y.nameHi).join(', ') || 'Balanced Karma Chart'}`,
    `Top SAV Houses: ${[...ashtakavargaReport.houses]
      .sort((a, b) => b.savBindus - a.savBindus)
      .slice(0, 3)
      .map((h) => `H${h.houseNumber}(${h.savBindus})`)
      .join(', ')}`,
  ];
  return lines.join('\n');
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateJaiminiProfile(
  ...args: Parameters<typeof calculateJaiminiProfileCore>
): ReturnType<typeof calculateJaiminiProfileCore> {
  return withPlain(attachJaiminiPlain, calculateJaiminiProfileCore(...args));
}
