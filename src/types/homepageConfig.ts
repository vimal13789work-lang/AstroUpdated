import { isHomeBlockHidden } from '../data/unverifiedFeatures';
export type HomepageBlockId =
  | 'daily-summary'
  | 'behaviour-pulse'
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
  | 'dasha-psychology'
  | 'dasha-timeline'
  | 'cosmic-alignment'
  | 'monthly-cosmic-trend'
  | 'cosmic-transit-map'
  | 'muhurat-planner'
  | 'mood-correlation'
  | 'jyotish-qa';

export type WidgetSpanOption = 'sm' | 'md' | 'lg';

export const DEFAULT_WIDGET_SPANS: Record<HomepageBlockId, WidgetSpanOption> = {
  'daily-summary': 'md',
  'behaviour-pulse': 'md',
  'cosmic-alignment': 'lg',
  'muhurat-planner': 'md',
  'monthly-cosmic-trend': 'md',
  'cosmic-transit-map': 'md',
  'dasha-psychology': 'md',
  'dasha-timeline': 'md',
  'mood-correlation': 'md',
  'solar-dial': 'md',
  'daily-rashifal': 'md',
  'daily-mantra': 'sm',
  'graha-hora': 'sm',
  'chandra-gochar': 'sm',
  'daily-quick-guide': 'sm',
  'shubh-muhurat': 'sm',
  'sadhana-tracker': 'sm',
  'vedic-festivals': 'sm',
  'daily-rituals': 'sm',
  'lunar-phase-calendar': 'sm',
  'vedic-insights': 'sm',
  'astronomy-fact': 'sm',
  'jyotish-qa': 'md',
};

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

const ALL_HOMEPAGE_BLOCKS: HomepageBlockMeta[] = [
  {
    id: 'daily-summary',
    titleHi: 'दैनिक पंचांग सार',
    subtitleEn: 'Daily Summary',
    descriptionHi: 'आज की तिथि, नक्षत्र और योग का संक्षिप्त सार एवं विस्तृत पंचांग के त्वरित लिंक',
    categoryHi: 'पंचांग',
  },
  {
    id: 'behaviour-pulse',
    titleHi: 'व्यवहार व मनःस्थिति पल्स',
    subtitleEn: 'Behaviour Pulse',
    descriptionHi: 'दशा–चन्द्र संतुलन स्कोर, सार्थक अभ्यास, मानसिक सावधानी और १-टैप मूड चेक-इन',
    categoryHi: 'जन्म कुंडली',
  },
  {
    id: 'cosmic-alignment',
    titleHi: 'ब्रह्मांडीय संरेखण (मिनी-विजेट्स)',
    subtitleEn: 'Cosmic Alignment Mini-Widgets',
    descriptionHi: 'चन्द्र राशि, तिथि, नक्षत्र और वर्तमान होरा के आधार पर आज का मुख्य केंद्र व सजग कर्म निर्देश',
    categoryHi: 'पंचांग',
  },
  {
    id: 'monthly-cosmic-trend',
    titleHi: 'मासिक ब्रह्मांडीय प्रवृत्ति (३०-दिन)',
    subtitleEn: 'Monthly Cosmic Trend',
    descriptionHi: 'आगामी व समीपवर्ती ३० दिनों में तिथि, चन्द्र राशि और नक्षत्र परिवर्तन का समग्र क्षितिज दृश्य',
    categoryHi: 'पंचांग',
  },
  {
    id: 'cosmic-transit-map',
    titleHi: 'ब्रह्मांडीय गोचर मानचित्र (३०-दिन D3)',
    subtitleEn: 'Cosmic Transit Map',
    descriptionHi: '३० दिनों में लग्न व चन्द्र भावों में नवग्रहों के सापेक्ष संचरण और भाव परिवर्तन का इंटरैक्टिव D3 मानचित्र',
    categoryHi: 'ज्योतिष ज्ञान',
  },
  {
    id: 'muhurat-planner',
    titleHi: 'शुभ मुहूर्त निर्णय योजनाकार (.ics)',
    subtitleEn: 'Muhurat Decision Planner & Calendar Export',
    descriptionHi: 'यात्रा, व्यापार/निवेश, अध्ययन, स्वास्थ्य और पूजा हेतु अगले ७ दिनों के श्रेष्ठ मुहूर्त व .ics कैलेंडर निर्यात',
    categoryHi: 'पंचांग',
  },
  {
    id: 'mood-correlation',
    titleHi: 'दशा व मनःस्थिति सहसंबंध पत्रिका',
    subtitleEn: 'Dasha & Mood Correlation Journal',
    descriptionHi: '३०-दिवसीय मनःस्थिति लॉग, शुक्ल-कृष्ण पक्ष और सक्रिय महादशा–चन्द्र राशि के साथ भावनात्मक लय का विश्लेषण',
    categoryHi: 'जन्म कुंडली',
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
    id: 'dasha-psychology',
    titleHi: 'दशा मनोविज्ञान अंतर्दृष्टि',
    subtitleEn: 'Dasha Psychology & Mindset',
    descriptionHi: 'सक्रिय महादशा व अन्तर्दशा के आधार पर वर्तमान मानसिक स्थिति, संज्ञानात्मक क्षमताएँ व मनोवैज्ञानिक संतुलन',
    categoryHi: 'जन्म कुंडली',
  },
  {
    id: 'dasha-timeline',
    titleHi: 'दशा १२-माह समयरेखा',
    subtitleEn: '12-Month Dasha Timeline',
    descriptionHi: 'आगामी १२ महीनों में महादशा व अन्तर्दशा के संधि काल, समय-परिवर्तन व मनोवैज्ञानिक प्रभाव',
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

/** बिना स्रोत वाले खंड यहाँ से छूट जाते हैं, इसलिए होम, सेटिंग और सहेजी हुई पसंद में नहीं आते */
export const HOMEPAGE_BLOCK_REGISTRY = ALL_HOMEPAGE_BLOCKS.filter((b) => !isHomeBlockHidden(b.id));

export const HOMEPAGE_BLOCK_MAP: Record<HomepageBlockId, HomepageBlockMeta> =
  ALL_HOMEPAGE_BLOCKS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<HomepageBlockId, HomepageBlockMeta>
  );

/**
 * Simple default for new visitors: only the everyday essentials (6 cards instead of 15),
 * so the home screen is short and calm. Everything else can be switched on in
 * Settings > Homepage or with a preset below.
 */
export const POPULAR_HOMEPAGE_PRESET_IDS: HomepageBlockId[] = [
  'daily-summary',
  'shubh-muhurat',
  'graha-hora',
  'daily-rashifal',
  'daily-mantra',
  'vedic-festivals',
];

/** The previous, very rich default (kept as the "सम्पूर्ण" preset). */
const FULL_HOMEPAGE_PRESET_IDS: HomepageBlockId[] = [
  'daily-summary',
  'behaviour-pulse',
  'daily-mantra',
  'graha-hora',
  'daily-quick-guide',
  'solar-dial',
  'daily-rashifal',
  'cosmic-alignment',
  'muhurat-planner',
  'dasha-psychology',
  'monthly-cosmic-trend',
  'cosmic-transit-map',
  'dasha-timeline',
  'mood-correlation',
  'sadhana-tracker',
  'jyotish-qa',
];

export interface HomepageRolePreset {
  id: string;
  labelHi: string;
  subtitleHi: string;
  blockIds: HomepageBlockId[];
}

const ALL_ROLE_PRESETS: HomepageRolePreset[] = [
  {
    id: 'simple-essentials',
    labelHi: 'सरल (ज़रूरी बातें)',
    subtitleHi: 'आज का सार, शुभ मुहूर्त, होरा, राशिफल, मंत्र और आने वाले पर्व — छोटा व साफ़ होम',
    blockIds: POPULAR_HOMEPAGE_PRESET_IDS,
  },
  {
    id: 'full-everything',
    labelHi: 'सम्पूर्ण (सब कुछ)',
    subtitleHi: 'पहले वाला विस्तृत होम: दशा, गोचर मानचित्र, मासिक प्रवृत्ति, मनःस्थिति व सभी कार्ड',
    blockIds: FULL_HOMEPAGE_PRESET_IDS,
  },
  {
    id: 'daily-panchang',
    labelHi: 'दैनिक पंचांग',
    subtitleHi: 'आज का पंचांग सार, मुहूर्त निर्णय व .ics, ३०-दिवसीय प्रवृत्ति, लाइव होरा, दैनिक राशिफल और मंत्र',
    blockIds: [
      'daily-summary',
      'behaviour-pulse',
      'cosmic-alignment',
      'muhurat-planner',
      'monthly-cosmic-trend',
      'cosmic-transit-map',
      'dasha-psychology',
      'dasha-timeline',
      'mood-correlation',
      'graha-hora',
      'daily-rashifal',
      'daily-mantra',
    ],
  },
  {
    id: 'jyotish-analyst',
    labelHi: 'ज्योतिष विश्लेषक',
    subtitleHi: 'दैनिक राशिफल, ३०-दिवसीय मासिक प्रवृत्ति, गोचर मानचित्र, दशा मनोविज्ञान व मनःस्थिति सहसंबंध, आचार्य प्रश्नोत्तरी और सूर्य मुहूर्त चक्र',
    blockIds: [
      'daily-summary',
      'behaviour-pulse',
      'cosmic-alignment',
      'muhurat-planner',
      'monthly-cosmic-trend',
      'cosmic-transit-map',
      'dasha-psychology',
      'dasha-timeline',
      'mood-correlation',
      'daily-rashifal',
      'jyotish-qa',
      'chandra-gochar',
      'solar-dial',
    ],
  },
  {
    id: 'bhakti-sadhana',
    labelHi: 'भक्ति व साधना',
    subtitleHi: 'दैनिक वैदिक मंत्र, दशा मनोविज्ञान, मनःस्थिति पत्रिका, दैनिक अनुष्ठान, ३०-दिवसीय साधना प्रगति और आगामी पर्व',
    blockIds: [
      'daily-summary',
      'behaviour-pulse',
      'cosmic-alignment',
      'dasha-psychology',
      'mood-correlation',
      'daily-mantra',
      'daily-rituals',
      'sadhana-tracker',
      'vedic-festivals',
    ],
  },
];

export const HOMEPAGE_ROLE_PRESETS = ALL_ROLE_PRESETS.map((p) => ({
  ...p,
  blockIds: p.blockIds.filter((id) => !isHomeBlockHidden(id)),
}));

const DEFAULT_ENABLED_SET = new Set<HomepageBlockId>(POPULAR_HOMEPAGE_PRESET_IDS);

/**
 * Curated default homepage configuration so first-time visitors immediately see
 * Today's Panchang Strip + Dasha Psychology + Live Hora/Muhurat + Daily Rashifal + Daily Mantra.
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
      // If a newly introduced block is part of popular defaults, enable it
      const shouldEnable = DEFAULT_ENABLED_SET.has(item.id);
      result.push({ id: item.id, enabled: shouldEnable });
    }
  }

  return result;
}
