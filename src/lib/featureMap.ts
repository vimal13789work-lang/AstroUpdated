/**
 * ऐप के सारे पन्ने एक जगह: पहले पन्ने, "और पन्ने" की सूची और खोज, तीनों यहीं से चलते हैं।
 * नया पन्ना जोड़ें तो यहाँ एक पंक्ति लिखें। बिना किताब वाले पन्ने अपने आप हट जाते हैं (unverifiedFeatures.ts)।
 */
import { isHidden, isJyotishViewHidden, isKundaliViewHidden } from '../data/unverifiedFeatures';
import type { PlusId } from './plus';
import { buildPathFromRoute, DEFAULT_ROUTE_STATE, applyRoutePatch, type AppRouteState } from './appRouter';

export type FeatureGroup =
  | 'day' | 'month' | 'sky'
  | 'chart' | 'time' | 'match' | 'learn'
  | 'from-chart' | 'from-photo' | 'ask' | 'explore'
  | 'read' | 'japa' | 'resolve'
  | 'app' | 'new';

export interface Feature {
  id: string;
  group: FeatureGroup;
  hi: string;
  en: string;
  /** खोज के लिए और नाम */
  words: string;
  go: Partial<AppRouteState>;
  /** ऐप के ऊपर खुलने वाला पन्ना (plus.ts); तब go खाली */
  plus?: PlusId;
}

const f = (id: string, group: FeatureGroup, hi: string, en: string, words: string, go: Partial<AppRouteState>): Feature => ({ id, group, hi, en, words, go });

const plusPage = (plus: PlusId, hi: string, en: string, words: string): Feature => ({ id: `n-${plus}`, group: 'new', hi, en, words, go: {}, plus });

const ALL: Feature[] = [
  plusPage('year', 'मेरा साल', 'My year', 'year story 2027 saal varsh card share naya'),
  plusPage('work', 'मेरे काम का मुहूर्त', 'Best time for my work', 'interview yatra travel kaam muhurat job deal'),
  plusPage('match', 'लिंक से मिलान', 'Match by link', 'match link milan partner dost shaadi share'),
  plusPage('family', 'आज सबका दिन', 'Everyone today', 'family parivar aaj sab'),
  plusPage('alerts', 'समय की सूचना', 'Time alerts', 'notification alert suchna rahukaal push'),

  f('p-summary', 'day', 'दिन का सार', 'Day summary', 'panchang summary ghati aaj saar', { activeTab: 'panchang', panchangSubView: 'summary' }),
  f('p-muhurat', 'day', 'मुहूर्त और होरा', 'Muhurat and hora', 'muhurat hora rahu kaal abhijit shubh samay', { activeTab: 'panchang', panchangSubView: 'muhurat' }),
  f('p-table', 'day', 'पूरी तालिका', 'Full table', 'panchang table tithi nakshatra yoga karana print', { activeTab: 'panchang', panchangSubView: 'table' }),
  f('p-pakshi', 'day', 'पंच पक्षी', 'Panch Pakshi', 'panch pakshi bird paksi', { activeTab: 'panchang', panchangSubView: 'panchapakshi' }),
  f('p-calendar', 'month', 'त्योहार कैलेंडर', 'Festival calendar', 'calendar festival tyohar parv ekadashi purnima', { activeTab: 'panchang', panchangSubView: 'calendar' }),
  f('p-muhurat-cal', 'month', 'साल के मुहूर्त', 'Muhurats of the year', 'shaadi vivah griha pravesh muhurat calendar vahan', { activeTab: 'panchang', panchangSubView: 'muhurat-calendar' }),
  f('p-personal', 'month', 'मेरे लिए मुहूर्त', 'Muhurat for me', 'personal muhurat tarabala', { activeTab: 'panchang', panchangSubView: 'personal-muhurat' }),
  f('p-parana', 'month', 'व्रत और पारण', 'Fasts and parana', 'vrat parana ekadashi fast', { activeTab: 'panchang', panchangSubView: 'vrat-parana' }),
  f('p-compare', 'month', 'दो दिन मिलाएँ', 'Compare two days', 'compare dates tulna', { activeTab: 'panchang', panchangSubView: 'compare-dates' }),
  f('p-grahan', 'sky', 'ग्रहण और वक्री ग्रह', 'Eclipses and retrogrades', 'grahan sutak vakri retrograde eclipse', { activeTab: 'panchang', panchangSubView: 'grahan-vakri' }),
  f('p-gochar', 'sky', 'ग्रह गोचर', 'Planet transits', 'gochar transit graha', { activeTab: 'panchang', panchangSubView: 'gochar' }),
  f('mn-moon', 'sky', 'चाँद और उसकी कला', 'Moon and its phase', 'chandra moon phase kala', { activeTab: 'mann', jyotishSubView: 'chandra-science' }),

  f('k-overview', 'chart', 'पूरी कुंडली', 'Full kundali', 'kundali overview avlokan shadbala janam patri', { activeTab: 'kundali', kundaliSubView: 'overview' }),
  f('k-charts', 'chart', 'सारे चक्र', 'All charts', 'charts d1 d9 varga chalit ashtakavarga navamsa', { activeTab: 'kundali', kundaliSubView: 'charts', chartSubMode: 'main' }),
  f('k-yogas', 'chart', 'योग और दोष', 'Yogas and doshas', 'yoga dosha manglik sade sati', { activeTab: 'kundali', kundaliSubView: 'yogas-doshas' }),
  f('k-lalkitab', 'chart', 'लाल किताब', 'Lal Kitab', 'lal kitab upay', { activeTab: 'kundali', kundaliSubView: 'lal-kitab' }),
  f('k-family', 'chart', 'परिवार', 'Family', 'family parivar kundali group', { activeTab: 'kundali', kundaliSubView: 'family-pulse' }),
  f('k-dasha-now', 'time', 'अभी की दशा', 'Dasha now', 'dasha mahadasha antardasha abhi', { activeTab: 'kundali', kundaliSubView: 'dasha-now' }),
  f('k-gochar', 'time', 'गोचर और दशा', 'Gochar and dasha', 'gochar dasha vimshottari transit', { activeTab: 'kundali', kundaliSubView: 'gochar-dasha' }),
  f('k-dasha-cal', 'time', 'दशा कैलेंडर', 'Dasha calendar', 'dasha calendar dates', { activeTab: 'kundali', kundaliSubView: 'dasha-calendar' }),
  f('k-dasha-tree', 'time', 'दशा वृक्ष', 'Dasha tree', 'dasha tree pratyantar', { activeTab: 'kundali', kundaliSubView: 'dasha-tree' }),
  f('k-varsha', 'time', 'वर्षफल और प्रश्न', 'Yearly chart and Prashna', 'varshaphal prashna tajika year', { activeTab: 'kundali', kundaliSubView: 'varshaphal-prashna' }),
  f('k-timing', 'time', 'काम का समय', 'Timing navigator', 'timing navigator', { activeTab: 'kundali', kundaliSubView: 'timing-muhurat' }),
  f('k-life', 'time', 'जीवन के मोड़', 'Life events', 'life events', { activeTab: 'kundali', kundaliSubView: 'life-events' }),
  f('k-dasha-mind', 'time', 'दशा और मन', 'Dasha and mind', 'dasha psychology', { activeTab: 'kundali', kundaliSubView: 'dasha-psychology' }),
  f('k-milan', 'match', 'कुंडली मिलान', 'Kundali matching', 'guna milan 36 shaadi vivah compatibility match', { activeTab: 'kundali', kundaliSubView: 'compatibility' }),
  f('k-names', 'match', 'बच्चे का नाम', 'Baby names', 'baby names naamkaran', { activeTab: 'kundali', kundaliSubView: 'baby-names' }),
  f('k-gems', 'match', 'रत्न', 'Gemstones', 'gemstone ratna rudraksha', { activeTab: 'kundali', kundaliSubView: 'gemstones-remedies' }),
  f('k-qa', 'learn', 'आचार्य से पूछें', 'Ask the Acharya', 'acharya ai question chat', { activeTab: 'kundali', kundaliSubView: 'acharya-qa' }),
  f('k-learn', 'learn', 'कुंडली सीखें', 'Learn your chart', 'learn school', { activeTab: 'kundali', kundaliSubView: 'learn-chart' }),
  f('k-rashi', 'learn', 'राशि का स्वभाव', 'Rashi nature', 'rashi psychology', { activeTab: 'kundali', kundaliSubView: 'rashi-psychology' }),
  f('k-rectify', 'learn', 'जन्म समय की शुद्धि', 'Birth time correction', 'rectification birth time', { activeTab: 'kundali', kundaliSubView: 'rectification' }),

  f('v-kundali', 'from-chart', 'कुंडली ज्योतिष', 'Kundali Jyotish', 'kundali jyotish vedic', { activeTab: 'bhavishya', bhavishyaSubView: 'kundali-jyotish' }),
  f('v-lalkitab', 'from-chart', 'लाल किताब', 'Lal Kitab', 'lal kitab', { activeTab: 'kundali', kundaliSubView: 'lal-kitab' }),
  f('v-kp', 'from-chart', 'KP ज्योतिष', 'KP system', 'kp krishnamurti nakshatra', { activeTab: 'bhavishya', bhavishyaSubView: 'nakshatra-kp' }),
  f('v-nadi', 'from-chart', 'नाड़ी', 'Nadi', 'nandi nadi', { activeTab: 'bhavishya', bhavishyaSubView: 'nandi-nadi' }),
  f('v-pakshi', 'from-chart', 'पंच पक्षी', 'Panch Pakshi', 'panch pakshi', { activeTab: 'panchang', panchangSubView: 'panchapakshi' }),
  f('v-ank', 'from-chart', 'अंक विद्या', 'Numerology', 'numerology ank mulank bhagyank number', { activeTab: 'bhavishya', bhavishyaSubView: 'ganitiya-ank' }),
  f('v-vastu', 'from-chart', 'वास्तु', 'Vastu', 'vastu disha direction ghar', { activeTab: 'bhavishya', bhavishyaSubView: 'vastu' }),
  f('v-hand', 'from-photo', 'हथेली', 'Palm', 'hastarekha palmistry haath', { activeTab: 'bhavishya', bhavishyaSubView: 'hastarekha' }),
  f('v-thumb', 'from-photo', 'अंगूठा', 'Thumb', 'angootha thumb', { activeTab: 'bhavishya', bhavishyaSubView: 'angootha' }),
  f('v-face', 'from-photo', 'चेहरा', 'Face', 'samudrika face chehra', { activeTab: 'bhavishya', bhavishyaSubView: 'samudrika' }),
  f('v-prashna', 'ask', 'प्रश्न कुंडली', 'Prashna', 'prashna question sawal', { activeTab: 'kundali', kundaliSubView: 'varshaphal-prashna' }),
  f('v-tarot', 'ask', 'टैरो', 'Tarot', 'tarot card', { activeTab: 'bhavishya', bhavishyaSubView: 'tarot' }),
  f('v-shalaka', 'ask', 'राम शलाका', 'Ram Shalaka', 'ram shalaka prashnavali', { activeTab: 'sadhana', sadhanaMode: 'prashnavali' }),
  f('v-ramal', 'ask', 'रमल', 'Ramal', 'ramal dice shalaka', { activeTab: 'bhavishya', bhavishyaSubView: 'ramal-shalaka' }),
  f('v-chinese', 'ask', 'चीनी राशि', 'Chinese zodiac', 'chinese zodiac animal', { activeTab: 'bhavishya', bhavishyaSubView: 'chinese' }),
  f('v-dream', 'ask', 'सपने', 'Dreams', 'swapna dream sapna', { activeTab: 'mann', jyotishSubView: 'swapna-shastra' }),
  f('v-universe', 'explore', 'My Universe', 'My Universe', 'universe brahmand 3d khagol akash khagola खगोल आकाश आसमान में ढूँढें sky stars taare nakshatra planets grah stellarium star map ब्रह्मांड तारे आसमान compass phone birth sky', { activeTab: 'universe' }),
  f('v-prana', 'explore', 'स्वर विद्या', 'Breath (Swara)', 'prana swara breath', { activeTab: 'bhavishya', bhavishyaSubView: 'prana' }),
  f('v-guhya', 'explore', 'गुह्य विद्या', 'Guhya Vidya', 'guhya esoteric', { activeTab: 'bhavishya', bhavishyaSubView: 'guhya' }),
  f('v-routine', 'explore', 'दिनचर्या', 'Daily routine', 'dinacharya ritucharya routine ayurveda', { activeTab: 'mann', jyotishSubView: 'dinacharya' }),
  f('v-mind', 'explore', 'मन और व्यवहार', 'Mind and behaviour', 'mood behaviour', { activeTab: 'mann', jyotishSubView: 'behaviour-hub' }),

  f('s-aarti', 'read', 'आरती', 'Aarti', 'aarti arti', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'aarti', bhaktiEntryId: null }),
  f('s-chalisa', 'read', 'चालीसा', 'Chalisa', 'hanuman chalisa', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'chalisa', bhaktiEntryId: null }),
  f('s-mantra', 'read', 'मंत्र', 'Mantras', 'mantra shloka', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'mantra', bhaktiEntryId: null }),
  f('s-stotram', 'read', 'स्तोत्र', 'Stotram', 'stotra', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'stotram', bhaktiEntryId: null }),
  f('s-stuti', 'read', 'स्तुति', 'Stuti', 'stuti', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'stuti', bhaktiEntryId: null }),
  f('s-ashtakam', 'read', 'अष्टकम्', 'Ashtakam', 'ashtak', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'ashtakam', bhaktiEntryId: null }),
  f('s-names', 'read', '108 नाम', '108 names', 'satnaam 108 naam', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'satnaam', bhaktiEntryId: null }),
  f('s-suktam', 'read', 'सूक्त', 'Suktam', 'sukta vedic', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'suktam', bhaktiEntryId: null }),
  f('s-pooja', 'read', 'पूजा विधि', 'Puja steps', 'pooja vidhi', { activeTab: 'sadhana', sadhanaMode: 'library', bhaktiCategory: 'pooja', bhaktiEntryId: null }),
  f('s-katha', 'read', 'कथा', 'Stories', 'katha kahani story vrat', { activeTab: 'sadhana', sadhanaMode: 'katha' }),
  f('s-granth', 'read', 'ग्रंथों से सीख', 'Scripture guide', 'gita shastra guide', { activeTab: 'sadhana', sadhanaMode: 'shastra' }),
  f('s-mala', 'japa', 'पूरी माला', 'Full mala', 'mala jap timer dhyana 108', { activeTab: 'sadhana', sadhanaMode: 'mala' }),
  f('s-yantra', 'japa', 'यंत्र और मुद्रा', 'Yantra and mudra', 'yantra mudra', { activeTab: 'sadhana', sadhanaMode: 'yantra' }),
  f('s-daily', 'japa', 'आज के मंत्र', "Today's mantras", 'aaj ke mantra', { activeTab: 'sadhana', sadhanaMode: 'mantra-rituals' }),
  f('s-sankalp', 'resolve', 'संकल्प लें', 'Take a sankalp', 'sankalp', { activeTab: 'sadhana', sadhanaMode: 'sankalp' }),
  f('s-anushthan', 'resolve', '40 दिन का अनुष्ठान', '40-day anushthan', 'anushthan 40', { activeTab: 'sadhana', sadhanaMode: 'anushthan' }),
  f('s-diary', 'resolve', 'साधना डायरी', 'Sadhana diary', 'tracker journal diary streak', { activeTab: 'sadhana', sadhanaMode: 'tracker' }),

  f('a-time', 'day', 'अच्छा समय', 'Good time', 'good time shubh samay accha', { activeTab: 'time' }),
  f('a-ask', 'app', 'पूछें', 'Ask', 'ask sawal question prashna poochein', { activeTab: 'ask' }),
  f('a-panchang', 'app', 'पंचांग', 'Panchang', 'panchang tithi nakshatra', { activeTab: 'panchang' }),
  f('a-sadhana', 'app', 'साधना', 'Sadhana', 'sadhana jap mala path', { activeTab: 'sadhana' }),
  f('a-dashboard', 'app', 'मेरा डैशबोर्ड', 'My dashboard', 'dashboard widgets home', { activeTab: 'home', hub: false }),
  f('a-theme', 'app', 'थीम', 'Theme', 'theme colour color rang dark light', { activeTab: 'settings', settingsSubView: 'theme' }),
  f('a-settings', 'app', 'सेटिंग', 'Settings', 'settings', { activeTab: 'settings' }),
  f('a-alerts', 'app', 'समय की सूचना', 'Alerts', 'notification alert suchna', { activeTab: 'settings', settingsSubView: 'alerts' }),
  f('a-backup', 'app', 'बैकअप', 'Backup', 'backup cloud sync export', { activeTab: 'settings', settingsSubView: 'data-pwa' }),
  { ...plusPage('refs', 'रेफरेंस डिटेल्स', 'References', 'reference sandarbh kitab book granth source shastra'), id: 'a-refs', group: 'app' },
];

const hidden = (x: Feature): boolean =>
  Boolean(
    (x.go.kundaliSubView && isKundaliViewHidden(x.go.kundaliSubView)) ||
      (x.go.jyotishSubView && isJyotishViewHidden(x.go.jyotishSubView)) ||
      (x.go.sadhanaMode === 'yantra' && isHidden('yantra-mudra')) ||
      (x.go.sadhanaMode === 'mantra-rituals' && isHidden('daily-mantras')),
  );

export const FEATURES: readonly Feature[] = ALL.filter((x) => !hidden(x));
export const inGroup = (...groups: FeatureGroup[]): Feature[] => FEATURES.filter((x) => groups.includes(x.group));

const pathOf = (go: Partial<AppRouteState>): string => buildPathFromRoute(applyRoutePatch(DEFAULT_ROUTE_STATE, go), null);

/** अभी खुला पन्ना सूची में कौन सा है; एक ही पन्ना दो जगह हो तो पहला */
export function featureOf(state: AppRouteState): Feature | null {
  const here = buildPathFromRoute(state, null);
  const exact = FEATURES.find((x) => !x.plus && pathOf(x.go) === here);
  if (exact) return exact;
  // किसी एक पाठ के अंदर हों तो उसकी श्रेणी
  return FEATURES.find((x) => !x.plus && here.startsWith(`${pathOf(x.go)}/`)) ?? null;
}

const plain = (s: string) => s.toLowerCase().normalize('NFC').trim();
export function searchFeatures(query: string): Feature[] {
  const parts = plain(query).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return [];
  const seen = new Set<string>();
  return FEATURES.filter((x) => {
    const text = plain(`${x.hi} ${x.en} ${x.words}`);
    const path = x.plus ? `#${x.plus}` : pathOf(x.go);
    if (!parts.every((p) => text.includes(p)) || seen.has(path)) return false;
    seen.add(path);
    return true;
  });
}
