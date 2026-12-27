import { isJyotishViewHidden, isKundaliViewHidden } from '../data/unverifiedFeatures';
import { BhaktiCategoryId, BHAKTI_CATEGORY_TABS } from '../data/bhaktiCategories';
import {
  BhavishyaSubViewId,
  ChartSubModeId,
  KundaliSubViewId,
  SadhanaModeId,
  WorkspaceTabId,
} from '../types/navigation';

export type PanchangSubViewId =
  | 'summary'
  | 'muhurat'
  | 'table'
  | 'calendar'
  | 'muhurat-calendar'
  | 'personal-muhurat'
  | 'panchapakshi'
  | 'compare-dates'
  | 'vrat-parana'
  | 'grahan-vakri'
  | 'gochar';

export type JyotishSubViewId =
  | 'behaviour-hub'
  | 'chandra-science'
  | 'wisdom-glossary'
  | 'mantra-rituals'
  | 'sadhana-journal'
  | 'scriptural-guide'
  | 'swapna-shastra'
  | 'dinacharya'
  | 'vastu-shastra';

export type SettingsSubViewId =
  | 'theme'
  | 'general'
  | 'homepage'
  | 'alerts'
  | 'data-pwa';

export interface AppRouteState {
  activeTab: WorkspaceTabId;
  /** true: टैब का नया पहला पन्ना; false: उसके अंदर का पूरा पन्ना */
  hub: boolean;
  sadhanaMode: SadhanaModeId;
  panchangSubView: PanchangSubViewId;
  kundaliSubView: KundaliSubViewId;
  chartSubMode: ChartSubModeId;
  bhaktiCategory: BhaktiCategoryId;
  bhaktiEntryId: string | null;
  jyotishSubView: JyotishSubViewId;
  bhavishyaSubView: BhavishyaSubViewId;
  settingsSubView: SettingsSubViewId;
  dateParam: string | null; // YYYY-MM-DD when explicitly set in URL
}

const DEFAULT_JYOTISH_VIEW: JyotishSubViewId = isJyotishViewHidden('behaviour-hub') ? 'chandra-science' : 'behaviour-hub';

/** बिना स्रोत वाले पन्ने का पता खुले तो मुख्य पन्ना दिखे */
export function withoutHiddenViews(state: AppRouteState): AppRouteState {
  const kundali = isKundaliViewHidden(state.kundaliSubView);
  const jyotish = isJyotishViewHidden(state.jyotishSubView);
  if (!kundali && !jyotish) return state;
  return {
    ...state,
    ...(kundali ? { kundaliSubView: 'overview' as const } : {}),
    ...(jyotish ? { jyotishSubView: DEFAULT_JYOTISH_VIEW } : {}),
  };
}

export const DEFAULT_ROUTE_STATE: AppRouteState = {
  activeTab: 'home',
  hub: true,
  sadhanaMode: 'library',
  panchangSubView: 'summary',
  kundaliSubView: 'overview',
  chartSubMode: 'main',
  bhaktiCategory: 'aarti',
  bhaktiEntryId: null,
  jyotishSubView: DEFAULT_JYOTISH_VIEW,
  bhavishyaSubView: 'kundali-jyotish',
  settingsSubView: 'general',
  dateParam: null,
};

const PANCHANG_SLUG_TO_ID: Record<string, PanchangSubViewId> = {
  summary: 'summary',
  muhurat: 'muhurat',
  table: 'table',
  calendar: 'calendar',
  'muhurat-calendar': 'muhurat-calendar',
  'personal-muhurat': 'personal-muhurat',
  panchapakshi: 'panchapakshi',
  'compare-dates': 'compare-dates',
  'vrat-parana': 'vrat-parana',
  'grahan-vakri': 'grahan-vakri',
  gochar: 'gochar',
};

/** पते में नाम; 'katha' और 'mantra' श्रेणियाँ भी हैं, इसलिए अलग */
const SADHANA_SLUG_TO_MODE: Record<string, SadhanaModeId> = {
  mala: 'mala', kahani: 'katha', granth: 'shastra', prashnavali: 'prashnavali', 'aaj-ke-mantra': 'mantra-rituals',
  yantra: 'yantra', diary: 'tracker', sankalp: 'sankalp', anushthan: 'anushthan',
};
const SADHANA_MODE_TO_SLUG = Object.fromEntries(Object.entries(SADHANA_SLUG_TO_MODE).map(([slug, id]) => [id, slug])) as Record<SadhanaModeId, string>;

const KUNDALI_SLUG_TO_ID: Record<string, KundaliSubViewId> = {
  'dasha-now': 'dasha-now',
  overview: 'overview',
  charts: 'charts',
  varshaphal: 'varshaphal-prashna',
  'varshaphal-prashna': 'varshaphal-prashna',
  yogas: 'yogas-doshas',
  'yogas-doshas': 'yogas-doshas',
  dasha: 'gochar-dasha',
  'gochar-dasha': 'gochar-dasha',
  'dasha-calendar': 'dasha-calendar',
  'life-events': 'life-events',
  compatibility: 'compatibility',
  milan: 'compatibility',
  'baby-names': 'baby-names',
  'rashi-psychology': 'rashi-psychology',
  'dasha-tree': 'dasha-tree',
  acharya: 'acharya-qa',
  'acharya-qa': 'acharya-qa',
  'dasha-psychology': 'dasha-psychology',
  'gemstones-remedies': 'gemstones-remedies',
  'family-pulse': 'family-pulse',
  'learn-chart': 'learn-chart',
  rectification: 'rectification',
  'timing-muhurat': 'timing-muhurat',
  'lal-kitab': 'lal-kitab',
  lalkitab: 'lal-kitab',
};

const KUNDALI_ID_TO_SLUG: Record<KundaliSubViewId, string> = {
  overview: 'overview',
  'dasha-now': 'dasha-now',
  charts: 'charts',
  'varshaphal-prashna': 'varshaphal',
  'yogas-doshas': 'yogas',
  'gochar-dasha': 'dasha',
  'dasha-calendar': 'dasha-calendar',
  'life-events': 'life-events',
  compatibility: 'compatibility',
  'baby-names': 'baby-names',
  'rashi-psychology': 'rashi-psychology',
  'dasha-tree': 'dasha-tree',
  'acharya-qa': 'acharya',
  'dasha-psychology': 'dasha-psychology',
  'gemstones-remedies': 'gemstones-remedies',
  'family-pulse': 'family-pulse',
  'learn-chart': 'learn-chart',
  rectification: 'rectification',
  'timing-muhurat': 'timing-muhurat',
  'lal-kitab': 'lal-kitab',
};

const CHART_SLUG_TO_ID: Record<string, ChartSubModeId> = {
  main: 'main',
  varga: 'varga-chalit',
  'varga-chalit': 'varga-chalit',
  south: 'south',
  sky: 'sky',
  ashtakavarga: 'ashtakavarga',
};

const CHART_ID_TO_SLUG: Record<ChartSubModeId, string> = {
  main: 'main',
  'varga-chalit': 'varga',
  south: 'south',
  sky: 'sky',
  ashtakavarga: 'ashtakavarga',
};

const BHAKTI_VALID_CATS = new Set<BhaktiCategoryId>([
  'aarti',
  'chalisa',
  'stotram',
  'ashtakam',
  'stuti',
  'satnaam',
  'suktam',
  'mantra',
  'vrat',
  'katha',
  'pooja',
]);

const JYOTISH_SLUG_TO_ID: Record<string, JyotishSubViewId> = {
  behaviour: 'behaviour-hub',
  'behaviour-hub': 'behaviour-hub',
  chandra: 'chandra-science',
  'chandra-science': 'chandra-science',
  wisdom: 'wisdom-glossary',
  'vedic-wisdom': 'wisdom-glossary',
  glossary: 'wisdom-glossary',
  'wisdom-glossary': 'wisdom-glossary',
  rituals: 'mantra-rituals',
  'mantra-rituals': 'mantra-rituals',
  tracker: 'sadhana-journal',
  'sadhana-journal': 'sadhana-journal',
  scriptural: 'scriptural-guide',
  'scriptural-guide': 'scriptural-guide',
  swapna: 'swapna-shastra',
  'swapna-shastra': 'swapna-shastra',
  dinacharya: 'dinacharya',
  vastu: 'vastu-shastra',
  'vastu-shastra': 'vastu-shastra',
};

const JYOTISH_ID_TO_SLUG: Record<JyotishSubViewId, string> = {
  'behaviour-hub': 'behaviour',
  'chandra-science': 'chandra',
  'wisdom-glossary': 'glossary',
  'mantra-rituals': 'rituals',
  'sadhana-journal': 'tracker',
  'scriptural-guide': 'scriptural',
  'swapna-shastra': 'swapna',
  dinacharya: 'dinacharya',
  'vastu-shastra': 'vastu',
};

const BHAVISHYA_SLUG_TO_ID: Record<string, BhavishyaSubViewId> = {
  'kundali-jyotish': 'kundali-jyotish',
  'lal-kitab': 'lal-kitab',
  'ganitiya-ank': 'ganitiya-ank',
  numerology: 'ganitiya-ank',
  'nandi-nadi': 'nandi-nadi',
  'panch-pakshi': 'panch-pakshi',
  hastarekha: 'hastarekha',
  palmistry: 'hastarekha',
  'nakshatra-kp': 'nakshatra-kp',
  angootha: 'angootha',
  samudrika: 'samudrika',
  chinese: 'chinese',
  tarot: 'tarot',
  guhya: 'guhya',
  prana: 'prana',
  'ramal-shalaka': 'ramal-shalaka',
  vastu: 'vastu',
  ramal: 'ramal-shalaka',
};

const SETTINGS_SLUG_TO_ID: Record<string, SettingsSubViewId> = {
  theme: 'theme',
  general: 'general',
  datetime: 'general',
  'datetime-place': 'general',
  kundali: 'general',
  'kundali-astro': 'general',
  homepage: 'homepage',
  alerts: 'alerts',
  notifications: 'alerts',
  'data-pwa': 'data-pwa',
  offline: 'data-pwa',
  sync: 'data-pwa',
  backup: 'data-pwa',
};

const SETTINGS_ID_TO_SLUG: Record<SettingsSubViewId, string> = {
  theme: 'theme',
  general: 'general',
  homepage: 'homepage',
  alerts: 'alerts',
  'data-pwa': 'data-pwa',
};

export function formatDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateParam(raw: string | null): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [y, m, d] = raw.split('-').map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

/**
 * Resolve friendly Bhakti URL slug like `/pooja/chalisa/hanuman` to entry ID `chalisa-hanuman`
 * or direct entry IDs like `stuti-shiv-tandav`.
 */
function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function resolveBhaktiEntrySlug(
  category: BhaktiCategoryId,
  rawSlug: string | undefined,
  knownEntryIds: Set<string>
): string | null {
  if (!rawSlug) return null;
  const decoded = safeDecodeURIComponent(rawSlug).trim().toLowerCase();
  if (!decoded) return null;
  if (knownEntryIds.has(decoded)) return decoded;
  const prefixed = `${category}-${decoded}`;
  if (knownEntryIds.has(prefixed)) return prefixed;
  return null;
}

export function toFriendlyBhaktiSlug(
  category: BhaktiCategoryId,
  entryId: string
): string {
  const prefix = `${category}-`;
  return entryId.startsWith(prefix) ? entryId.slice(prefix.length) : entryId;
}

export function parseLocationToRoute(...args: Parameters<typeof parseLocation>): AppRouteState {
  const state = parseLocation(...args);
  return withoutHiddenViews({ ...state, hub: (state.hub || state.activeTab === 'universe') && HUB_TABS.has(state.activeTab) });
}

function parseLocation(
  pathname: string,
  search: string,
  knownBhaktiIds?: Set<string>
): AppRouteState {
  const state: AppRouteState = { ...DEFAULT_ROUTE_STATE };

  const params = new URLSearchParams(search);
  const rawDate = params.get('date');
  if (rawDate && parseDateParam(rawDate)) {
    state.dateParam = rawDate;
  }

  const segments = pathname
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map((s) => s.toLowerCase());

  const [root, sub, third] = segments;
  state.hub = !sub;

  if (!root || root === 'home') {
    state.activeTab = 'home';
    return state;
  }

  if (root === 'panchang') {
    if (sub === 'sky-dome') {
      state.activeTab = 'universe';
      return state;
    }
    state.activeTab = 'panchang';
    if (sub && PANCHANG_SLUG_TO_ID[sub]) {
      state.panchangSubView = PANCHANG_SLUG_TO_ID[sub];
    }
    return state;
  }

  if (root === 'kundali') {
    if (sub === 'orrery') {
      state.activeTab = 'universe';
      return state;
    }
    state.activeTab = 'kundali';
    if (sub && KUNDALI_SLUG_TO_ID[sub]) {
      state.kundaliSubView = KUNDALI_SLUG_TO_ID[sub];
    }
    if (state.kundaliSubView === 'charts' && third && CHART_SLUG_TO_ID[third]) {
      state.chartSubMode = CHART_SLUG_TO_ID[third];
    }
    return state;
  }

  // 3D खगोल और शहर का आकाश हट गए; उनके पुराने पते My Universe खोलते हैं
  if (['universe', 'my-universe', 'observatory', '3d-observatory', 'orrery'].includes(root ?? '')) {
    state.activeTab = 'universe';
    return state;
  }

  if (root === 'ask' || root === 'time' || root === 'rashi') {
    state.activeTab = root;
    state.hub = true;
    return state;
  }

  if (root === 'transits' || root === 'gochar' || root === 'ingress') {
    state.activeTab = 'transits';
    return state;
  }

  if (root === 'sadhana' || root === 'pooja' || root === 'bhakti') {
    state.activeTab = 'sadhana';
    if (sub && SADHANA_SLUG_TO_MODE[sub]) {
      state.sadhanaMode = SADHANA_SLUG_TO_MODE[sub];
    } else if (sub && BHAKTI_VALID_CATS.has(sub as BhaktiCategoryId)) {
      state.bhaktiCategory = sub as BhaktiCategoryId;
      if (third) {
        state.bhaktiEntryId = knownBhaktiIds
          ? resolveBhaktiEntrySlug(state.bhaktiCategory, third, knownBhaktiIds)
          : `${state.bhaktiCategory}-${safeDecodeURIComponent(third)}`;
      }
    }
    return state;
  }

  if (root === 'mann' || root === 'jyotish') {
    state.activeTab = 'mann';
    if (sub && JYOTISH_SLUG_TO_ID[sub]) {
      state.jyotishSubView = JYOTISH_SLUG_TO_ID[sub];
    }
    return state;
  }

  if (root === 'bhavishya' || root === 'oracles' || root === 'vidya') {
    state.activeTab = 'bhavishya';
    if (sub && BHAVISHYA_SLUG_TO_ID[sub]) {
      state.bhavishyaSubView = BHAVISHYA_SLUG_TO_ID[sub];
    }
    return state;
  }

  if (root === 'settings') {
    state.activeTab = 'settings';
    if (sub && SETTINGS_SLUG_TO_ID[sub]) {
      state.settingsSubView = SETTINGS_SLUG_TO_ID[sub];
    }
    return state;
  }

  return state;
}

/** पुराने सरल मोड के #ask जैसे पते */
const OLD_HASH: Record<string, string> = { ask: '/ask', me: '/kundali', time: '/time', rashi: '/rashi', universe: '/universe', sky: '/universe', settings: '/settings', theme: '/settings/theme', general: '/settings/general', alerts: '/settings/alerts', 'data-pwa': '/settings/data-pwa' };
export const pathOfOldHash = (path: string, hash: string): string => (path === '/' && OLD_HASH[hash.slice(1)]) || path;

type RoutePatch = Partial<AppRouteState>;
/** जिन टैबों का नया पहला पन्ना है */
export const HUB_TABS: ReadonlySet<WorkspaceTabId> = new Set<WorkspaceTabId>(['home', 'universe', 'ask', 'time', 'rashi', 'panchang', 'kundali', 'bhavishya', 'sadhana', 'settings']);
const SUB_KEYS = ['panchangSubView', 'kundaliSubView', 'bhavishyaSubView', 'jyotishSubView', 'settingsSubView', 'bhaktiCategory', 'bhaktiEntryId', 'sadhanaMode'] as const;

/** सिर्फ़ टैब बदला तो उसका पहला पन्ना; अंदर का कोई पन्ना माँगा तो वही */
export function applyRoutePatch(prev: AppRouteState, patch: RoutePatch): AppRouteState {
  const deeper = SUB_KEYS.some((k) => k in patch);
  const next = { ...prev, ...patch };
  const hub = patch.hub ?? (deeper ? false : patch.activeTab ? true : prev.hub);
  return withoutHiddenViews({ ...next, hub: hub && HUB_TABS.has(next.activeTab) });
}

export function buildPathFromRoute(
  state: AppRouteState,
  includeDateParam: string | null
): string {
  let path = '/';

  if (state.activeTab === 'home') {
    path = state.hub ? '/' : '/home/dashboard';
  } else if (state.activeTab === 'panchang') {
    path = state.hub ? '/panchang' : `/panchang/${state.panchangSubView}`;
  } else if (state.activeTab === 'kundali') {
    if (state.hub) {
      path = '/kundali';
    } else if (state.kundaliSubView === 'charts') {
      path =
        state.chartSubMode === 'main'
          ? '/kundali/charts'
          : `/kundali/charts/${CHART_ID_TO_SLUG[state.chartSubMode]}`;
    } else {
      path = `/kundali/${KUNDALI_ID_TO_SLUG[state.kundaliSubView]}`;
    }
  } else if (state.activeTab === 'universe') {
    path = '/universe';
  } else if (state.activeTab === 'ask' || state.activeTab === 'time' || state.activeTab === 'rashi') {
    path = `/${state.activeTab}`;
  } else if (state.activeTab === 'transits') {
    path = '/transits';
  } else if (state.activeTab === 'sadhana' || state.activeTab === 'pooja') {
    path = state.hub
      ? '/sadhana'
      : `/sadhana/${state.sadhanaMode === 'library' ? state.bhaktiCategory : SADHANA_MODE_TO_SLUG[state.sadhanaMode]}`;
    if (!state.hub && state.sadhanaMode === 'library' && state.bhaktiEntryId) {
      const slug = toFriendlyBhaktiSlug(
        state.bhaktiCategory,
        state.bhaktiEntryId
      );
      path = `${path}/${encodeURIComponent(slug)}`;
    }
  } else if (state.activeTab === 'mann' || state.activeTab === 'jyotish') {
    path = `/mann/${JYOTISH_ID_TO_SLUG[state.jyotishSubView]}`;
  } else if (state.activeTab === 'bhavishya') {
    path = state.hub ? '/bhavishya' : `/bhavishya/${state.bhavishyaSubView}`;
  } else if (state.activeTab === 'settings') {
    path = state.hub ? '/settings' : `/settings/${SETTINGS_ID_TO_SLUG[state.settingsSubView]}`;
  }

  if (includeDateParam) {
    return `${path}?date=${includeDateParam}`;
  }
  return path;
}

export interface BreadcrumbSegment {
  labelHi: string;
  onClick?: () => void;
}

export const PANCHANG_SUB_LABELS: Record<PanchangSubViewId, string> = {
  summary: 'आज का सार व गोचर',
  muhurat: 'मुहूर्त, चक्र व होरा',
  table: 'संपूर्ण पंचांग तालिका',
  calendar: 'चन्द्र, पर्व व कैलेंडर',
  'muhurat-calendar': '१२-माह शुभ मुहूर्त',
  'personal-muhurat': 'व्यक्तिगत ताराबल मुहूर्त',
  panchapakshi: 'पंचपक्षी कार्य-समय',
  'compare-dates': 'पंचांग व गोचर तुलना',
  'vrat-parana': 'व्रत व पारण समय कैलकुलेटर',
  'grahan-vakri': 'ग्रहण, सूतक व वक्री ग्रह दर्शक',
  gochar: 'गोचर (ग्रह स्थिति)',
};

export const KUNDALI_SUB_LABELS: Record<KundaliSubViewId, string> = {
  overview: 'कुंडली अवलोकन',
  'dasha-now': 'अभी की दशा',
  charts: 'लग्न, वर्ग व आकाश चक्र',
  'varshaphal-prashna': 'वर्षफल व प्रश्न कुंडली',
  'yogas-doshas': 'योग, दोष व उपाय',
  'gochar-dasha': 'गोचर व विंशोत्तरी दशा',
  'dasha-calendar': 'दशा दृश्य कैलेंडर',
  'life-events': 'जीवन घटना पूर्वानुमान',
  compatibility: 'कुंडली मिलान (३६-गुण)',
  'baby-names': 'नामकरण संस्कार खोजक',
  'rashi-psychology': 'राशि मनोविज्ञान',
  'dasha-tree': 'दशा वृक्ष चार्ट',
  'acharya-qa': 'आचार्य ज्योतिष प्रश्नोत्तरी',
  'dasha-psychology': 'AI दशा मनोविज्ञान',
  'gemstones-remedies': 'रत्न व रुद्राक्ष उपाय',
  'family-pulse': 'पारिवारिक कुंडली समूह',
  'learn-chart': 'स्व-कुंडली पाठशाला',
  rectification: 'जन्म-समय शुद्धि सहायक',
  'timing-muhurat': 'कुंडली व गोचर कार्य मुहूर्त',
  'lal-kitab': 'लाल किताब स्टूडियो व सरल जीवन फल',
};

export const CHART_SUB_LABELS: Record<ChartSubModeId, string> = {
  main: 'लग्न-नवांश व दृष्टि',
  'varga-chalit': 'वर्ग (D2, D7, D9, D10) व भाव चलित',
  south: 'दक्षिण भारतीय राशि चक्र',
  sky: '३६०° आकाश मानचित्र',
  ashtakavarga: 'अष्टकवर्ग (३३७ बिंदु)',
};

export const JYOTISH_SUB_LABELS: Record<JyotishSubViewId, string> = {
  'behaviour-hub': 'मनोविज्ञान व व्यवहार',
  'chandra-science': 'चन्द्र गोचर व कला विज्ञान',
  'wisdom-glossary': 'पंचांग, ज्योतिष ज्ञान व शब्दकोश',
  'mantra-rituals': 'दैनिक मंत्र व अनुष्ठान',
  'sadhana-journal': 'साधना प्रगति व दैनंदिनी',
  'scriptural-guide': 'शास्त्रीय मार्गदर्शिका',
  'swapna-shastra': 'स्वप्न शास्त्र दैनंदिनी',
  dinacharya: 'दिनचर्या व ऋतुचर्या',
  'vastu-shastra': 'वैदिक वास्तु व दिशा दर्शक',
};

export const BHAVISHYA_SUB_LABELS: Record<BhavishyaSubViewId, string> = {
  'kundali-jyotish': 'कुंडली ज्योतिष',
  'lal-kitab': 'लाल किताब विद्या',
  'ganitiya-ank': 'गणितीय / अंक विद्या',
  'nandi-nadi': 'नंदी नाड़ी ज्योतिष',
  'panch-pakshi': 'पंच पक्षी सिद्धांत',
  hastarekha: 'हस्तरेखा ज्योतिष',
  'nakshatra-kp': 'नक्षत्र व KP ज्योतिष',
  angootha: 'अंगूठा शास्त्र',
  samudrika: 'सामुद्रिक विद्या',
  chinese: 'चीनी ज्योतिष',
  tarot: 'टैरो कार्ड',
  guhya: 'गुह्य विद्या',
  prana: 'प्राण विद्या',
  'ramal-shalaka': 'रमल व राम शलाका',
  vastu: 'वास्तु व दिशा',
};

export const SETTINGS_SUB_LABELS: Record<SettingsSubViewId, string> = {
  theme: 'थीम',
  general: 'सामान्य, तिथि, समय व स्थान',
  homepage: 'होमपेज कॉन्फ़िगरेशन',
  alerts: 'सूचनाएँ व अलर्ट',
  'data-pwa': 'ऑफ़लाइन, PWA, बैकअप व क्लाउड सिंक',
};

export function getBhaktiCategoryLabelHi(category: BhaktiCategoryId): string {
  const found = BHAKTI_CATEGORY_TABS.find((c) => c.id === category);
  return found?.labelHi ?? category;
}

export const PANCHANG_SUB_LABELS_EN: Record<PanchangSubViewId, string> = {
  summary: "Today's Summary & Transits",
  muhurat: 'Muhurat & Hora',
  table: 'Full Panchang Table',
  calendar: 'Lunar Calendar & Festivals',
  'muhurat-calendar': '12-Month Shubh Muhurat',
  'personal-muhurat': 'Personal Tarabala Muhurat',
  panchapakshi: 'Panchapakshi Timing',
  'compare-dates': 'Compare Dates & Transits',
  'vrat-parana': 'Vrat & Parana Calculator',
  'grahan-vakri': 'Eclipses & Retrogrades',
  gochar: 'Planetary Gochar Transits',
};

export const KUNDALI_SUB_LABELS_EN: Record<KundaliSubViewId, string> = {
  overview: 'Kundali Overview',
  'dasha-now': 'Dasha now',
  charts: 'Lagna, Varga & Sky Charts',
  'varshaphal-prashna': 'Varshaphal & Prashna',
  'yogas-doshas': 'Yogas, Doshas & Remedies',
  'gochar-dasha': 'Gochar & Vimshottari Dasha',
  'dasha-calendar': 'Visual Dasha Calendar',
  'life-events': 'Life Events Forecast',
  compatibility: '36-Guna Milan Compatibility',
  'baby-names': 'Nakshatra Baby Names',
  'rashi-psychology': 'Rashi Psychology',
  'dasha-tree': 'Dasha Tree Timeline',
  'acharya-qa': 'Acharya AI Consultation',
  'dasha-psychology': 'Dasha Mind Psychology',
  'gemstones-remedies': 'Gemstones & Rudraksha',
  'family-pulse': 'Family Kundali Pulse',
  'learn-chart': 'Interactive Chart School',
  rectification: 'Birth Time Rectification',
  'timing-muhurat': 'Personal Work Muhurat',
  'lal-kitab': 'Lal Kitab & Layman Studio',
};

export const JYOTISH_SUB_LABELS_EN: Record<JyotishSubViewId, string> = {
  'behaviour-hub': 'Mind & Behaviour Hub',
  'chandra-science': 'Lunar Transit Science',
  'wisdom-glossary': 'Vedic Wisdom & Glossary',
  'mantra-rituals': 'Daily Mantras & Rituals',
  'sadhana-journal': 'Sadhana & Vedic Journal',
  'scriptural-guide': 'Scriptural Guidance',
  'swapna-shastra': 'Swapna Shastra Dreams',
  dinacharya: 'Dinacharya & Ritucharya',
  'vastu-shastra': 'Vedic Vastu Compass',
};

export const BHAVISHYA_SUB_LABELS_EN: Record<BhavishyaSubViewId, string> = {
  'kundali-jyotish': 'Vedic Kundali Oracle',
  'lal-kitab': 'Lal Kitab Vidya',
  'ganitiya-ank': 'Vedic Numerology',
  'nandi-nadi': 'Nandi Nadi',
  'panch-pakshi': 'Panch Pakshi Shastra',
  hastarekha: 'Hastarekha Palmistry',
  'nakshatra-kp': 'Nakshatra & KP System',
  angootha: 'Angootha Thumb Shastra',
  samudrika: 'Samudrika Shastra',
  chinese: 'Chinese Zodiac',
  tarot: 'Vedic Tarot Reading',
  guhya: 'Guhya Esoteric Vidya',
  prana: 'Prana Swara Vidya',
  'ramal-shalaka': 'Ramal & Ram Shalaka',
  vastu: 'Vedic Vastu',
};

export const SETTINGS_SUB_LABELS_EN: Record<SettingsSubViewId, string> = {
  theme: 'Theme',
  general: 'General, Appearance & Location',
  homepage: 'Homepage Layout Builder',
  alerts: 'Notifications & Alerts',
  'data-pwa': 'Cloud Sync, Offline & Storage',
};

export function getWorkspacePageTitle(
  state: AppRouteState,
  isEn: boolean
): { title: string; sectionLabel: string; subLabel: string } {
  const brand = isEn ? 'AstroPI — Surya Panchang' : 'AstroPI — सूर्य पंचांग';
  switch (state.activeTab) {
    case 'home':
      return {
        title: `${isEn ? 'Home' : 'मुख्य पृष्ठ'} · ${brand}`,
        sectionLabel: isEn ? 'Home' : 'होम',
        subLabel: isEn ? 'Daily Cosmic Dashboard' : 'दैनिक पंचांग एवं कुंडली सार',
      };
    case 'panchang':
      return {
        title: `${isEn ? PANCHANG_SUB_LABELS_EN[state.panchangSubView] : PANCHANG_SUB_LABELS[state.panchangSubView]} · ${brand}`,
        sectionLabel: isEn ? 'Panchang' : 'पंचांग',
        subLabel: isEn ? PANCHANG_SUB_LABELS_EN[state.panchangSubView] : PANCHANG_SUB_LABELS[state.panchangSubView],
      };
    case 'kundali':
      return {
        title: `${isEn ? KUNDALI_SUB_LABELS_EN[state.kundaliSubView] : KUNDALI_SUB_LABELS[state.kundaliSubView]} · ${brand}`,
        sectionLabel: isEn ? 'Kundali' : 'कुंडली',
        subLabel: isEn ? KUNDALI_SUB_LABELS_EN[state.kundaliSubView] : KUNDALI_SUB_LABELS[state.kundaliSubView],
      };
    case 'universe':
      return { title: `My Universe · ${brand}`, sectionLabel: 'My Universe', subLabel: isEn ? 'The real sky' : 'असली आसमान' };
    case 'ask':
      return { title: `${isEn ? 'Ask' : 'पूछें'} · ${brand}`, sectionLabel: isEn ? 'Ask' : 'पूछें', subLabel: isEn ? 'Question and tarot' : 'सवाल और टैरो' };
    case 'time':
      return { title: `${isEn ? 'Good time' : 'अच्छा समय'} · ${brand}`, sectionLabel: isEn ? 'Today' : 'आज', subLabel: isEn ? 'Good time' : 'अच्छा समय' };
    case 'rashi':
      return { title: `${isEn ? 'Your rashi' : 'आपकी राशि'} · ${brand}`, sectionLabel: isEn ? 'Today' : 'आज', subLabel: isEn ? 'Your rashi' : 'आपकी राशि' };
    case 'sadhana':
    case 'pooja': {
      const BHAKTI_EN_LABELS: Record<BhaktiCategoryId, string> = {
        aarti: 'Aarti',
        chalisa: 'Chalisa',
        stotram: 'Stotram',
        ashtakam: 'Ashtakam',
        stuti: 'Stuti',
        satnaam: '108 Names',
        suktam: 'Suktam',
        mantra: 'Mantras',
        katha: 'Katha',
        pooja: 'Pooja Vidhi',
        vrat: 'Vrat & Fast',
      };
      const catLabel = isEn
        ? BHAKTI_EN_LABELS[state.bhaktiCategory] || state.bhaktiCategory
        : getBhaktiCategoryLabelHi(state.bhaktiCategory);
      return {
        title: `${isEn ? 'Bhakti & Sadhana' : 'भक्ति व साधना'} (${catLabel}) · ${brand}`,
        sectionLabel: isEn ? 'Bhakti' : 'साधना',
        subLabel: catLabel,
      };
    }
    case 'mann':
    case 'jyotish':
      return {
        title: `${isEn ? JYOTISH_SUB_LABELS_EN[state.jyotishSubView] : JYOTISH_SUB_LABELS[state.jyotishSubView]} · ${brand}`,
        sectionLabel: isEn ? 'Mind' : 'मन व व्यवहार',
        subLabel: isEn ? JYOTISH_SUB_LABELS_EN[state.jyotishSubView] : JYOTISH_SUB_LABELS[state.jyotishSubView],
      };
    case 'bhavishya':
      return {
        title: `${isEn ? BHAVISHYA_SUB_LABELS_EN[state.bhavishyaSubView] : BHAVISHYA_SUB_LABELS[state.bhavishyaSubView]} · ${brand}`,
        sectionLabel: isEn ? 'Bhavishya' : 'भविष्य विद्या',
        subLabel: isEn ? BHAVISHYA_SUB_LABELS_EN[state.bhavishyaSubView] : BHAVISHYA_SUB_LABELS[state.bhavishyaSubView],
      };
    case 'settings':
      return {
        title: `${isEn ? SETTINGS_SUB_LABELS_EN[state.settingsSubView] : SETTINGS_SUB_LABELS[state.settingsSubView]} · ${brand}`,
        sectionLabel: isEn ? 'Settings' : 'सेटिंग्स',
        subLabel: isEn ? SETTINGS_SUB_LABELS_EN[state.settingsSubView] : SETTINGS_SUB_LABELS[state.settingsSubView],
      };
    default:
      return {
        title: brand,
        sectionLabel: isEn ? 'Transits' : 'गोचर',
        subLabel: isEn ? 'Planetary Transits' : 'दैनिक ग्रह गोचर',
      };
  }
}
