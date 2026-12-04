export type HomepageBlockId =
  | 'daily-summary'
  | 'daily-mantra'
  | 'chandra-gochar'
  | 'graha-hora'
  | 'daily-quick-guide'
  | 'daily-rashifal'
  | 'shubh-muhurat'
  | 'solar-dial'
  | 'lunar-phase-calendar'
  | 'daily-rituals'
  | 'vedic-festivals'
  | 'vedic-insights'
  | 'astronomy-fact'
  | 'sadhana-tracker'
  | 'jyotish-qa';

export type HomepageBlockCategoryHi =
  | 'पंचांग'
  | 'जन्म कुंडली'
  | 'पूजा-पाठ'
  | 'ज्योतिष ज्ञान';

export interface HomepageBlockMeta {
  id: HomepageBlockId;
  titleHi: string;
  subtitleEn: string;
  descriptionHi: string;
  categoryHi: HomepageBlockCategoryHi;
}

export interface HomepageBlockConfigItem {
  id: HomepageBlockId;
  enabled: boolean;
}

export const HOMEPAGE_BLOCK_REGISTRY: HomepageBlockMeta[] = [
  {
    id: 'daily-summary',
    titleHi: 'दैनिक पंचांग सार',
    subtitleEn: 'Daily Summary',
    descriptionHi: 'आज की तिथि, नक्षत्र और योग का संक्षिप्त सार एवं विस्तृत पंचांग के त्वरित लिंक',
    categoryHi: 'पंचांग',
  },
  {
    id: 'daily-rashifal',
    titleHi: 'दैनिक राशिफल',
    subtitleEn: 'Daily Rashifal',
    descriptionHi: 'आपकी जन्म राशि (Moon Sign), चन्द्रबल एवं ताराबल पर आधारित आज का व्यक्तिगत राशिफल',
    categoryHi: 'जन्म कुंडली',
  },
  {
    id: 'daily-mantra',
    titleHi: 'दैनिक वैदिक मंत्र',
    subtitleEn: 'Daily Mantra',
    descriptionHi: 'वार व नक्षत्र आधारित संस्कृत मंत्र, सरल हिंदी अर्थ और १०८ जप काउंटर',
    categoryHi: 'पूजा-पाठ',
  },
  {
    id: 'graha-hora',
    titleHi: 'दैनिक ग्रह होरा',
    subtitleEn: 'Graha Hora',
    descriptionHi: 'सक्रिय ग्रह होरा स्वामी, समय-सारणी और कार्य के अनुसार उपयुक्त घंटा',
    categoryHi: 'पंचांग',
  },
  {
    id: 'chandra-gochar',
    titleHi: 'चन्द्र गोचर स्थिति',
    subtitleEn: 'Chandra Gochar',
    descriptionHi: 'वर्तमान चन्द्र राशि, नक्षत्र पद और अगले राशि परिवर्तन का सजीव विवरण',
    categoryHi: 'ज्योतिष ज्ञान',
  },
  {
    id: 'jyotish-qa',
    titleHi: 'आचार्य ज्योतिष प्रश्नोत्तरी',
    subtitleEn: 'Chart-Aware Jyotish Q&A',
    descriptionHi: 'आपकी सक्रिय जन्म कुंडली, महादशा–अन्तर्दशा व गोचर के आधार पर सीधे प्रश्न पूछें',
    categoryHi: 'जन्म कुंडली',
  },
  {
    id: 'daily-quick-guide',
    titleHi: 'आज का सरल पंचांग मार्गदर्शक',
    subtitleEn: 'Daily Quick Guide',
    descriptionHi: 'आज के शुभ–अशुभ समय और करने योग्य प्रमुख कार्यों का सरल हिंदी सारांश',
    categoryHi: 'पंचांग',
  },
  {
    id: 'shubh-muhurat',
    titleHi: 'शुभ मुहूर्त व राहुकाल',
    subtitleEn: 'Muhurat & Choghadiya',
    descriptionHi: 'अभिजित मुहूर्त, अमृत काल, चौघड़िया और वर्ज्य राहुकाल की समय-सूची',
    categoryHi: 'पंचांग',
  },
  {
    id: 'solar-dial',
    titleHi: 'सूर्य चक्र व मुहूर्त घड़ी',
    subtitleEn: 'Solar Muhurat Dial',
    descriptionHi: 'सूर्योदय से सूर्यास्त तक २४-घंटे का इंटरैक्टिव वैदिक समय चक्र',
    categoryHi: 'पंचांग',
  },
  {
    id: 'lunar-phase-calendar',
    titleHi: 'मासिक चन्द्र कला कैलेंडर',
    subtitleEn: 'Monthly Lunar Calendar',
    descriptionHi: 'पूर्णिमा, अमावस्या, एकादशी और दैनिक चन्द्र कला के साथ अनुष्ठान योजना',
    categoryHi: 'पंचांग',
  },
  {
    id: 'daily-rituals',
    titleHi: 'दैनिक साधना व अनुष्ठान',
    subtitleEn: 'Daily Rituals',
    descriptionHi: 'संध्या वंदन, वार-अनुसार पूजा नियम, दान सुझाव और प्राणायाम अभ्यास',
    categoryHi: 'पूजा-पाठ',
  },
  {
    id: 'vedic-festivals',
    titleHi: 'आगामी वैदिक पर्व व व्रत',
    subtitleEn: 'Upcoming Festivals',
    descriptionHi: 'आगामी एकादशी, प्रदोष, पूर्णिमा, अमावस्या और प्रमुख सनातन त्योहार',
    categoryHi: 'पंचांग',
  },
  {
    id: 'vedic-insights',
    titleHi: 'दैनिक वैदिक अंतर्दृष्टि',
    subtitleEn: 'Vedic Insights',
    descriptionHi: 'तिथि, नक्षत्र और वार के आध्यात्मिक एवं व्यावहारिक सिद्धांतों का बोध',
    categoryHi: 'ज्योतिष ज्ञान',
  },
  {
    id: 'astronomy-fact',
    titleHi: 'वैदिक खगोल तथ्य',
    subtitleEn: 'Astronomy Fact',
    descriptionHi: 'सूर्य सिद्धांत और निरयण खगोल विज्ञान पर आधारित रोचक दैनिक तथ्य',
    categoryHi: 'ज्योतिष ज्ञान',
  },
  {
    id: 'sadhana-tracker',
    titleHi: '३०-दिवसीय साधना प्रगति',
    subtitleEn: 'Sadhana Tracker',
    descriptionHi: 'नियमित ध्यान, जप और दैनिक साधना संकल्प की मासिक प्रगति तालिका',
    categoryHi: 'पूजा-पाठ',
  },
];

export const HOMEPAGE_BLOCK_MAP: Record<HomepageBlockId, HomepageBlockMeta> =
  HOMEPAGE_BLOCK_REGISTRY.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<HomepageBlockId, HomepageBlockMeta>
  );

export const POPULAR_HOMEPAGE_PRESET_IDS: HomepageBlockId[] = [
  'daily-summary',
  'solar-dial',
  'daily-mantra',
  'daily-rashifal',
  'graha-hora',
  'daily-quick-guide',
  'sadhana-tracker',
  'jyotish-qa',
];

export interface HomepageRolePreset {
  id: string;
  labelHi: string;
  subtitleHi: string;
  blockIds: HomepageBlockId[];
}

export const HOMEPAGE_ROLE_PRESETS: HomepageRolePreset[] = [
  {
    id: 'daily-panchang',
    labelHi: 'दैनिक पंचांग',
    subtitleHi: 'आज का पंचांग सार, लाइव होरा व मुहूर्त, दैनिक राशिफल और दैनिक मंत्र',
    blockIds: [
      'daily-summary',
      'graha-hora',
      'daily-rashifal',
      'daily-mantra',
    ],
  },
  {
    id: 'jyotish-analyst',
    labelHi: 'ज्योतिष विश्लेषक',
    subtitleHi: 'दैनिक राशिफल, आचार्य ज्योतिष प्रश्नोत्तरी, चन्द्र गोचर और सूर्य मुहूर्त चक्र',
    blockIds: [
      'daily-summary',
      'daily-rashifal',
      'jyotish-qa',
      'chandra-gochar',
      'solar-dial',
    ],
  },
  {
    id: 'bhakti-sadhana',
    labelHi: 'भक्ति व साधना',
    subtitleHi: 'दैनिक वैदिक मंत्र, दैनिक अनुष्ठान, ३०-दिवसीय साधना प्रगति और आगामी पर्व',
    blockIds: [
      'daily-summary',
      'daily-mantra',
      'daily-rituals',
      'sadhana-tracker',
      'vedic-festivals',
    ],
  },
];

const DEFAULT_ENABLED_SET = new Set<HomepageBlockId>(POPULAR_HOMEPAGE_PRESET_IDS);

/**
 * Curated default homepage configuration so first-time visitors immediately see
 * Today's Panchang Strip + Live Hora/Muhurat + Daily Rashifal + Daily Mantra.
 */
export const DEFAULT_HOMEPAGE_CONFIG: HomepageBlockConfigItem[] = [
  ...POPULAR_HOMEPAGE_PRESET_IDS.map((id) => ({ id, enabled: true })),
  ...HOMEPAGE_BLOCK_REGISTRY.filter((item) => !DEFAULT_ENABLED_SET.has(item.id)).map(
    (item) => ({ id: item.id, enabled: false })
  ),
];

export function mergeHomepageConfig(
  saved: unknown
): HomepageBlockConfigItem[] {
  const validIds = new Set<string>(HOMEPAGE_BLOCK_REGISTRY.map((b) => b.id));
  const result: HomepageBlockConfigItem[] = [];
  const seen = new Set<HomepageBlockId>();

  if (Array.isArray(saved)) {
    for (const entry of saved) {
      if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as { id?: unknown }).id === 'string' &&
        validIds.has((entry as { id: string }).id)
      ) {
        const id = (entry as { id: HomepageBlockId }).id;
        if (!seen.has(id)) {
          seen.add(id);
          result.push({
            id,
            enabled: Boolean((entry as { enabled?: unknown }).enabled),
          });
        }
      }
    }
  }

  for (const item of HOMEPAGE_BLOCK_REGISTRY) {
    if (!seen.has(item.id)) {
      result.push({ id: item.id, enabled: false });
    }
  }

  return result;
}
