import type {
  ChartSubModeId,
  KundaliSubViewId,
  WorkspaceTabId,
} from '../types/navigation';
import type {
  JyotishSubViewId,
  PanchangSubViewId,
  SettingsSubViewId,
} from './appRouter';
import type { BhaktiCategoryId } from '../data/bhaktiLibrary';

export type AppLanguageMode = 'hi' | 'en' | 'hinglish';

export interface TrilingualText {
  hi: string;
  en: string;
  hinglish: string;
}

export const LANGUAGE_MODE_META: Record<
  AppLanguageMode,
  { shortBadge: string; label: string; nativeLabel: string; descHi: string }
> = {
  hi: {
    shortBadge: 'हिं',
    label: 'हिन्दी (शुद्ध)',
    nativeLabel: 'हिन्दी',
    descHi: 'संपूर्ण नेविगेशन और शीर्षक शुद्ध देवनागरी हिन्दी में',
  },
  en: {
    shortBadge: 'EN',
    label: 'English',
    nativeLabel: 'English',
    descHi: 'Clean English navigation, headers, and action controls',
  },
  hinglish: {
    shortBadge: 'Hi·En',
    label: 'Hinglish',
    nativeLabel: 'Hinglish',
    descHi: 'Vedic terms in Roman script (Panchang, Kundali, Pooja-Paath)',
  },
};

export function pickLang(
  lang: AppLanguageMode,
  hi: string,
  en: string,
  hinglish?: string
): string {
  if (lang === 'en') return en;
  if (lang === 'hinglish') return hinglish ?? en;
  return hi;
}

export const BRAND_TEXT: Record<AppLanguageMode, { name: string; tagline: string }> = {
  hi: {
    name: 'सूर्य पंचांग',
    tagline: 'लाहिड़ी चित्रपक्ष अयनांश पर आधारित वैदिक पंचांग, जन्म कुंडली एवं पूजा-पाठ दर्शिका।',
  },
  en: {
    name: 'Surya Panchang',
    tagline: 'Lahiri Ayanamsa Vedic Almanac, Birth Chart, Muhurat & Devotional Companion.',
  },
  hinglish: {
    name: 'Surya Panchang',
    tagline: 'Lahiri Ayanamsa par aadharit Vedic Panchang, Janam Kundali aur Pooja-Paath Guide.',
  },
};

export const WORKSPACE_TAB_LABELS: Record<
  Exclude<WorkspaceTabId, 'settings'>,
  TrilingualText
> = {
  home: { hi: 'आज', en: 'Today', hinglish: 'Aaj' },
  universe: { hi: 'My Universe', en: 'My Universe', hinglish: 'My Universe' },
  panchang: { hi: 'पंचांग', en: 'Panchang', hinglish: 'Panchang' },
  kundali: { hi: 'कुंडली', en: 'Kundali', hinglish: 'Kundali' },
  observatory: { hi: '३D खगोल', en: '3D Sky', hinglish: '3D Sky' },
  transits: { hi: 'गोचर', en: 'Transits', hinglish: 'Gochar' },
  sadhana: { hi: 'साधना', en: 'Sadhana', hinglish: 'Sadhana' },
  mann: { hi: 'मन', en: 'Mann', hinglish: 'Mann' },
  bhavishya: { hi: 'भविष्य', en: 'Oracles', hinglish: 'Bhavishya' },
  pooja: { hi: 'पूजा-पाठ', en: 'Devotion', hinglish: 'Pooja-Paath' },
  jyotish: { hi: 'ज्योतिष ज्ञान', en: 'Vedic Study', hinglish: 'Jyotish Gyan' },
};

export const MOBILE_TAB_LABELS: Record<
  Exclude<WorkspaceTabId, 'settings'>,
  TrilingualText
> = {
  home: { hi: 'आज', en: 'Today', hinglish: 'Aaj' },
  universe: { hi: 'My Universe', en: 'My Universe', hinglish: 'My Universe' },
  panchang: { hi: 'पंचांग', en: 'Panchang', hinglish: 'Panchang' },
  kundali: { hi: 'कुंडली', en: 'Kundali', hinglish: 'Kundali' },
  observatory: { hi: '३D खगोल', en: '3D Sky', hinglish: '3D Sky' },
  transits: { hi: 'गोचर', en: 'Transits', hinglish: 'Gochar' },
  sadhana: { hi: 'साधना', en: 'Sadhana', hinglish: 'Sadhana' },
  mann: { hi: 'मन', en: 'Mann', hinglish: 'Mann' },
  bhavishya: { hi: 'भविष्य', en: 'Oracles', hinglish: 'Bhavishya' },
  pooja: { hi: 'पूजा', en: 'Pooja', hinglish: 'Pooja' },
  jyotish: { hi: 'ज्योतिष', en: 'Study', hinglish: 'Jyotish' },
};

export const PANCHANG_SUB_I18N: Record<PanchangSubViewId, TrilingualText> = {
  summary: {
    hi: 'आज का सार व गोचर',
    en: "Today's Summary & Transits",
    hinglish: 'Aaj ka Saar & Gochar',
  },
  muhurat: {
    hi: 'मुहूर्त, चक्र व होरा',
    en: 'Muhurat, Dial & Hora',
    hinglish: 'Muhurat, Chakra & Hora',
  },
  table: {
    hi: 'संपूर्ण पंचांग तालिका',
    en: 'Full Panchang Table',
    hinglish: 'Sampurna Panchang Table',
  },
  calendar: {
    hi: 'चन्द्र, पर्व व कैलेंडर',
    en: 'Moon, Festivals & Calendar',
    hinglish: 'Chandra, Parva & Calendar',
  },
  'muhurat-calendar': {
    hi: '१२-माह शुभ मुहूर्त',
    en: '12-Month Auspicious Muhurats',
    hinglish: '12-Mahine Shubh Muhurat',
  },
  'personal-muhurat': {
    hi: 'व्यक्तिगत मुहूर्त खोजक',
    en: 'Personal Muhurat Finder',
    hinglish: 'Personal Muhurat Finder',
  },
  panchapakshi: {
    hi: 'पंचपक्षी कार्य-समय',
    en: 'Panchapakshi Scheduler',
    hinglish: 'Panchapakshi Time Guide',
  },
  'compare-dates': {
    hi: 'पंचांग व गोचर तुलना',
    en: 'Date & Transit Compare',
    hinglish: 'Panchang & Gochar Compare',
  },
  'vrat-parana': {
    hi: 'व्रत व पारण समय',
    en: 'Vrat Parana & Harivasara',
    hinglish: 'Vrat Parana Calculator',
  },
  'sky-dome': {
    hi: 'स्थानीय आकाश दर्शक',
    en: 'Local Sky Dome',
    hinglish: 'Local Sky & Nakshatra Dome',
  },
  'grahan-vakri': {
    hi: 'ग्रहण, सूतक व वक्री ग्रह',
    en: 'Grahan & Vakri Tracker',
    hinglish: 'Grahan, Sutak & Vakri',
  },
  gochar: {
    hi: 'गोचर (ग्रह स्थिति)',
    en: 'Planetary Transits (Gochar)',
    hinglish: 'Gochar (Planet Transits)',
  },
};

export const KUNDALI_SUB_I18N: Record<KundaliSubViewId, TrilingualText> = {
  'dasha-now': { hi: 'अभी की दशा', en: 'Dasha now', hinglish: 'Abhi ki Dasha' },
  overview: {
    hi: 'कुंडली अवलोकन',
    en: 'Chart Overview',
    hinglish: 'Kundali Overview',
  },
  charts: {
    hi: 'लग्न, वर्ग व आकाश चक्र',
    en: 'Lagna, Varga & Sky Map',
    hinglish: 'Lagna, Varga & Sky Chakra',
  },
  'varshaphal-prashna': {
    hi: 'वर्षफल व प्रश्न कुंडली',
    en: 'Annual Solar & Horary Chart',
    hinglish: 'Varshaphal & Prashna Kundali',
  },
  'yogas-doshas': {
    hi: 'योग, दोष व उपाय',
    en: 'Yogas, Doshas & Remedies',
    hinglish: 'Yoga, Dosh & Upaya',
  },
  'gochar-dasha': {
    hi: 'गोचर व विंशोत्तरी दशा',
    en: 'Transits & Vimshottari Dasha',
    hinglish: 'Gochar & Vimshottari Dasha',
  },
  'dasha-calendar': {
    hi: 'दशा दृश्य कैलेंडर',
    en: 'Dasha Visual Calendar',
    hinglish: 'Dasha Visual Calendar',
  },
  'life-events': {
    hi: 'जीवन घटना पूर्वानुमान',
    en: 'Life Events Forecast',
    hinglish: 'Jeevan Ghatna Forecast',
  },
  compatibility: {
    hi: 'कुंडली मिलान (३६-गुण)',
    en: 'Compatibility (36-Guna)',
    hinglish: 'Kundali Milan (36-Guna)',
  },
  'baby-names': {
    hi: 'नामकरण संस्कार खोजक',
    en: 'Baby Name Finder',
    hinglish: 'Namakaran Baby Names',
  },
  'rashi-psychology': {
    hi: 'राशि मनोविज्ञान',
    en: 'Rashi Psychology',
    hinglish: 'Rashi Psychology',
  },
  'dasha-tree': {
    hi: 'दशा वृक्ष चार्ट',
    en: 'Dasha Hierarchy Tree',
    hinglish: 'Dasha Tree Chart',
  },
  'acharya-qa': {
    hi: 'आचार्य ज्योतिष प्रश्नोत्तरी',
    en: 'Jyotish Acharya Q&A',
    hinglish: 'Acharya Jyotish Q&A',
  },
  orrery: {
    hi: '३D खगोल वेधशाला व गोचर',
    en: '3D Celestial Observatory',
    hinglish: '3D Celestial Observatory',
  },
  'dasha-psychology': {
    hi: 'AI दशा मनोविज्ञान',
    en: 'AI Dasha Psychology',
    hinglish: 'AI Dasha Psychology',
  },
  'gemstones-remedies': {
    hi: 'रत्न व रुद्राक्ष उपाय',
    en: 'Gemstones & Remedies',
    hinglish: 'Ratna & Upaya',
  },
  'family-pulse': {
    hi: 'पारिवारिक कुंडली समूह',
    en: 'Family Kundali Pulse',
    hinglish: 'Family Kundali Pulse',
  },
  'learn-chart': {
    hi: 'स्व-कुंडली पाठशाला',
    en: 'Learn From Chart',
    hinglish: 'Learn From Kundali',
  },
  'lal-kitab': {
    hi: 'लाल किताब स्टूडियो व सरल जीवन फल',
    en: 'Lal Kitab Master Studio & Layman Guide',
    hinglish: 'Lal Kitab Studio & Layman Guide',
  },
  rectification: {
    hi: 'जन्म-समय शुद्धि सहायक',
    en: 'Birth-Time Rectification',
    hinglish: 'Janam Samay Shuddhi',
  },
  'timing-muhurat': {
    hi: 'मुहूर्त व गोचर निर्णय',
    en: 'Kundali & Gochar Timing Navigator',
    hinglish: 'Kundali Timing & Muhurat',
  },
};

export const CHART_SUB_I18N: Record<ChartSubModeId, TrilingualText> = {
  main: {
    hi: 'लग्न-नवांश व दृष्टि',
    en: 'Lagna (D1), D9 & Aspects',
    hinglish: 'Lagna-Navamsha & Drishti',
  },
  'varga-chalit': {
    hi: 'वर्ग (D2, D7, D9, D10) व भाव चलित',
    en: 'Varga (D2, D7, D9, D10) & Chalit',
    hinglish: 'Varga (D2/D7/D9/D10) & Bhava Chalit',
  },
  south: {
    hi: 'दक्षिण भारतीय राशि चक्र',
    en: 'South Indian Chart',
    hinglish: 'Dakshin Bharatiya Rashi Chakra',
  },
  sky: {
    hi: '३६०° आकाश मानचित्र',
    en: '360° Sky Map',
    hinglish: '360° Aakash Map',
  },
  ashtakavarga: {
    hi: 'अष्टकवर्ग (३३७ बिंदु)',
    en: 'Ashtakavarga (337 Bindus)',
    hinglish: 'Ashtakavarga (337 Bindu)',
  },
};

export const JYOTISH_SUB_I18N: Record<JyotishSubViewId, TrilingualText> = {
  'behaviour-hub': {
    hi: 'मनोविज्ञान व व्यवहार',
    en: 'Behaviour Hub',
    hinglish: 'Manovigyan & Vyavahar',
  },
  'chandra-science': {
    hi: 'चन्द्र गोचर व कला विज्ञान',
    en: 'Lunar Transit & Phase Science',
    hinglish: 'Chandra Gochar & Kala Vigyan',
  },
  'wisdom-glossary': {
    hi: 'ज्योतिष ज्ञान व शब्दकोश',
    en: 'Wisdom & Glossary',
    hinglish: 'Jyotish Gyan & Glossary',
  },
  'mantra-rituals': {
    hi: 'दैनिक मंत्र व अनुष्ठान',
    en: 'Daily Mantras & Rituals',
    hinglish: 'Dainik Mantra & Anushthan',
  },
  'sadhana-journal': {
    hi: 'साधना प्रगति व दैनंदिनी',
    en: 'Sadhana Tracker & Journal',
    hinglish: 'Sadhana Progress & Journal',
  },
  'scriptural-guide': {
    hi: 'शास्त्रीय मार्गदर्शिका',
    en: 'Scriptural Guide',
    hinglish: 'Shastriya Margdarshika',
  },
  'swapna-shastra': {
    hi: 'स्वप्न शास्त्र दैनंदिनी',
    en: 'Swapna Shastra (Dreams)',
    hinglish: 'Swapna Shastra Journal',
  },
  dinacharya: {
    hi: 'दिनचर्या व ऋतुचर्या',
    en: 'Dinacharya & Ritucharya',
    hinglish: 'Dinacharya & Ritucharya',
  },
  'vastu-shastra': {
    hi: 'वैदिक वास्तु दिशा दर्शक',
    en: 'Vedic Vastu Wheel',
    hinglish: 'Vedic Vastu Wheel',
  },
};

export const SETTINGS_SUB_I18N: Record<SettingsSubViewId, TrilingualText> = {
  theme: { hi: 'थीम', en: 'Theme', hinglish: 'Theme' },
  general: {
    hi: 'सामान्य, तिथि, समय व स्थान',
    en: 'General, Date, Time & City',
    hinglish: 'Samanya, Tithi, Samay & Sthan',
  },
  homepage: {
    hi: 'होमपेज कॉन्फ़िगरेशन',
    en: 'Homepage Layout',
    hinglish: 'Homepage Config',
  },
  alerts: {
    hi: 'सूचनाएँ व अलर्ट',
    en: 'Alerts & Notifications',
    hinglish: 'Suchnayein & Alerts',
  },
  'data-pwa': {
    hi: 'ऑफ़लाइन, PWA, बैकअप व क्लाउड सिंक',
    en: 'Offline, PWA, Backup & Cloud Sync',
    hinglish: 'Offline, PWA, Backup & Cloud Sync',
  },
};

export const BHAKTI_CATEGORY_I18N: Record<BhaktiCategoryId, TrilingualText> = {
  aarti: { hi: 'आरती', en: 'Aarti', hinglish: 'Aarti' },
  chalisa: { hi: 'चालीसा', en: 'Chalisa', hinglish: 'Chalisa' },
  stotram: { hi: 'स्तोत्रम्', en: 'Stotram', hinglish: 'Stotram' },
  ashtakam: { hi: 'अष्टकम्', en: 'Ashtakam', hinglish: 'Ashtakam' },
  stuti: { hi: 'स्तुति', en: 'Stuti', hinglish: 'Stuti' },
  satnaam: { hi: 'शतनाम (१०८ नाम)', en: '108 Divine Names', hinglish: '108 Divine Names' },
  suktam: { hi: 'सूक्तम्', en: 'Suktam', hinglish: 'Suktam' },
  mantra: { hi: 'मंत्र संग्रह', en: 'Mantras', hinglish: 'Mantra Sangrah' },
  katha: { hi: 'कथा प्रसंग', en: 'Katha', hinglish: 'Katha' },
  pooja: { hi: 'पूजा विधि', en: 'Pooja Vidhi', hinglish: 'Pooja Vidhi' },
  vrat: { hi: 'व्रत व उपवास', en: 'Vrat & Fasting', hinglish: 'Vrat & Upvas' },
};
