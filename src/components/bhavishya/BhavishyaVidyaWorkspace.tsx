import { AppScoreNote } from '../common/AppScoreNote';
import { VastuDirectionView } from '../jyotish/VastuDirectionView';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { BhavishyaSubViewId, KundaliSubViewId } from '../../types/navigation';
import { formatDateParam } from '../../lib/appRouter';
import { useUserProfile } from '../../context/UserProfileContext';
import { useCloudSync } from '../../context/CloudSyncContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { formatDigits } from '../../lib/numeralUtils';
import {
  SavedOracleReading,
  deleteOracleReading,
  downloadTextFile,
  loadOracleReadings,
  loadPinnedTools,
  saveOracleReading,
  togglePinnedTool,
  triggerHaptic,
} from '../../lib/uxEnhancements';
import { VedicAndNadiOraclesView } from './VedicAndNadiOraclesView';
import { BodyAndSignReadingView } from './BodyAndSignReadingView';
import { GlobalAndCardOraclesView } from './GlobalAndCardOraclesView';
import { EsotericAndRamalView } from './EsotericAndRamalView';
import { NumerologyCalculatorWorkspaceView } from './NumerologyCalculatorWorkspaceView';
import { BhavishyaMahaSynthesisView } from './BhavishyaMahaSynthesisView';
import { MotionSubTabBar } from '../ui';

interface BhavishyaVidyaWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  subView: BhavishyaSubViewId;
  onChangeSubView: (sub: BhavishyaSubViewId) => void;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
  /** Open a Panchang sub-view (used for पंच पक्षी, which lives in पंचांग). */
  onOpenPanchangSubView?: (subView: 'panchapakshi') => void;
}

interface VidyaTabMeta {
  id: BhavishyaSubViewId;
  index: number;
  group: 'vedic' | 'body' | 'cards' | 'esoteric';
  hi: string;
  en: string;
  icon: string;
  engineHintHi: string;
  engineHintEn: string;
}

export const BHAVISHYA_VIDYA_TABS: VidyaTabMeta[] = [
  { id: 'kundali-jyotish', index: 1, group: 'vedic', hi: 'कुंडली ज्योतिष', en: 'Kundali Jyotish', icon: 'auto_awesome', engineHintHi: 'संचालित: इन-हाउस पारशरी षड्बल एवं वैदिक कुंडली इंजन', engineHintEn: 'Powered by In-House Parashari Shadbala & Vedic Kundali Engine' },
  { id: 'lal-kitab', index: 2, group: 'vedic', hi: 'लाल किताब विद्या', en: 'Lal Kitab', icon: 'menu_book', engineHintHi: 'संचालित: इन-हाउस लाल किताब डीप इंजन (१९३९ फरमान व वर्षफल)', engineHintEn: 'Powered by In-House Lal Kitab Deep Engine (1939 Farmans & Varshaphal)' },
  { id: 'ganitiya-ank', index: 3, group: 'vedic', hi: 'गणितीय / अंक विद्या', en: 'Numerology', icon: 'calculate', engineHintHi: 'संचालित: इन-हाउस वैदिक अंक विद्या कैलकुलेटर इंजन', engineHintEn: 'Powered by In-House Vedic Numerology Calculator Engine' },
  { id: 'nandi-nadi', index: 4, group: 'vedic', hi: 'नंदी नाड़ी ज्योतिष', en: 'Nandi Nadi', icon: 'history_edu', engineHintHi: 'संचालित: इन-हाउस नंदी नाड़ी ताड़पत्र विश्लेषण इंजन', engineHintEn: 'Powered by In-House Nandi Nadi Palm-Leaf Interpretation Engine' },
  { id: 'panch-pakshi', index: 5, group: 'vedic', hi: 'पंच पक्षी सिद्धांत', en: 'Panch Pakshi', icon: 'flutter_dash', engineHintHi: 'संचालित: इन-हाउस पंच पक्षी सिद्धांत इंजन (गिद्ध, उल्लू, कौआ, मुर्गा, मोर)', engineHintEn: 'Powered by In-House Panch Pakshi Siddhanta Engine' },
  { id: 'hastarekha', index: 6, group: 'body', hi: 'हस्तरेखा ज्योतिष', en: 'Palmistry', icon: 'back_hand', engineHintHi: 'संचालित: इन-हाउस हस्तरेखा एवं रेखा व्याख्या इंजन', engineHintEn: 'Powered by In-House Palmistry & Line Interpretation Engine' },
  { id: 'nakshatra-kp', index: 7, group: 'vedic', hi: 'नक्षत्र व KP ज्योतिष', en: 'Nakshatra & KP', icon: 'stars', engineHintHi: 'संचालित: इन-हाउस कृष्णमूर्ति पद्धति (KP) कस्पल सब-लॉर्ड एवं ४-फोल्ड सिग्निफिकेटर इंजन', engineHintEn: 'Powered by In-House Krishnamurti Paddhati (KP) Cuspal Sub-Lord & 4-Fold Significators Engine' },
  { id: 'angootha', index: 8, group: 'body', hi: 'अंगूठा शास्त्र', en: 'Thumb Shastra', icon: 'fingerprint', engineHintHi: 'संचालित: इन-हाउस अंगूठा छाप बायोमेट्रिक व्याख्या इंजन', engineHintEn: 'Powered by In-House Thumb Shastra Biometric Interpretation Engine' },
  { id: 'samudrika', index: 9, group: 'body', hi: 'सामुद्रिक विद्या', en: 'Samudrika', icon: 'face', engineHintHi: 'संचालित: इन-हाउस सामुद्रिक शास्त्र शारीरिक बनावट इंजन', engineHintEn: 'Powered by In-House Samudrika Shastra Body Morphing Engine' },
  { id: 'chinese', index: 10, group: 'cards', hi: 'चीनी ज्योतिष', en: 'Chinese Zodiac', icon: 'pets', engineHintHi: 'संचालित: इन-हाउस चीनी पशु-नामांकित राशि चक्र इंजन', engineHintEn: 'Powered by In-House Chinese Zodiac 12-Animal Year Cycle Engine' },
  { id: 'tarot', index: 11, group: 'cards', hi: 'टैरो कार्ड', en: 'Tarot Cards', icon: 'style', engineHintHi: 'संचालित: इन-हाउस टैरो कार्ड ओरेकल स्प्रेड इंजन', engineHintEn: 'Powered by In-House Tarot Oracle & Card Spread Engine' },
  { id: 'guhya', index: 12, group: 'esoteric', hi: 'गुह्य विद्या', en: 'Guhya Vidya', icon: 'visibility', engineHintHi: 'संचालित: इन-हाउस गुह्य विद्या रहस्य विश्लेषण इंजन', engineHintEn: 'Powered by In-House Esoteric Guhya Vidya Engine' },
  { id: 'prana', index: 13, group: 'esoteric', hi: 'प्राण विद्या', en: 'Prana Vidya', icon: 'air', engineHintHi: 'संचालित: इन-हाउस प्राण विद्या एवं श्वास बुद्धि इंजन', engineHintEn: 'Powered by In-House Prana Vidya & Breath Intelligence Engine' },
  { id: 'ramal-shalaka', index: 14, group: 'esoteric', hi: 'रमल व राम शलाका', en: 'Ramal & Shalaka', icon: 'casino', engineHintHi: 'संचालित: इन-हाउस रमल प्रश्नावली एवं श्री राम शलाका ओरेकल इंजन', engineHintEn: 'Powered by In-House Ramal Prashnavali & Shri Ram Shalaka Oracle Engine' },
];

/** जिन हिस्सों में किताब मिली पर उसकी हद बतानी ज़रूरी है */
const BOOK_NOTE: Partial<Record<BhavishyaSubViewId, readonly [string, string]>> = {
  angootha: ['अर्थ: भोजराज द्विवेदी, हाथ का अंगूठा, और सामुद्रिकतिलक। फ़ोटो से आकृति पहचानना और उसका भरोसा ऐप का अपना है।', 'Meanings: Bhojraj Dwivedi, Hath ka Angutha, and Samudrika Tilaka. Reading the pattern from a photo, and its confidence, are the app’s own.'],
  tarot: ['अर्थ: ए. ई. वेट, The Pictorial Key to the Tarot से मिलाए। टैरो यूरोप की ताश पद्धति है, वैदिक शास्त्र नहीं।', 'Meanings checked with A. E. Waite, The Pictorial Key to the Tarot. Tarot is a European card practice, not Vedic scripture.'],
  chinese: ['स्वभाव: पॉला डेलसोल, Chinese Astrology; मेल: थियोडोरा लाऊ, The Handbook of Chinese Horoscopes (दोनों आधुनिक किताबें); विरोधी जोड़ियाँ हेनरी डोरे से भी। जानवर और तत्त्व चीनी पंचांग से। यह वैदिक शास्त्र नहीं है; सलाह ऐप की अपनी है।', 'Nature: Paula Delsol, Chinese Astrology; matches: Theodora Lau, The Handbook of Chinese Horoscopes (both modern books); opposed pairs also from Henri Doré. The animal and element come from the Chinese calendar. This is not Vedic scripture; the advice is the app’s own.'],
  guhya: ['त्राटक, तंत्र का जप, त्रिकाल, मधु और परा-अपरा के श्लोक मिले। इन्द्रजाल का नाम कामसूत्र की 64 कलाओं में है, विधि नहीं। दर्पण का श्लोक उसका भाव बताता है, विधि नहीं। करने का सरल तरीका हर जगह ऐप का सुझाव है।', 'Verses were found for Trataka, Tantra japa, Trikal, Madhu and Para-Apara. The Darpan verse gives the meaning of the mirror, not a method. Indrajal is only named among the 64 arts of the Kama Sutra. The simple practice steps are the app’s suggestion throughout.'],
};

/**
 * These 3 already have a proper home elsewhere, so they are not listed here again
 * (picking them jumps to their real place): कुंडली ज्योतिष & लाल किताब → कुंडली tab,
 * पंच पक्षी → पंचांग tab. Vastu (moved from "मन") is added here.
 */
const DUPLICATE_ELSEWHERE = new Set<BhavishyaSubViewId>(['kundali-jyotish', 'lal-kitab', 'panch-pakshi']);
const VASTU_TAB: VidyaTabMeta = {
  id: 'vastu',
  index: 15,
  group: 'vedic',
  hi: 'वास्तु व दिशा',
  en: 'Vedic Vastu',
  icon: 'explore',
  engineHintHi: 'घर व कार्यस्थल की दिशा, वास्तु सुझाव',
  engineHintEn: 'Home & workplace directions, Vastu tips',
};
const MENU_TABS: VidyaTabMeta[] = [
  ...BHAVISHYA_VIDYA_TABS.filter((t) => !DUPLICATE_ELSEWHERE.has(t.id)),
  VASTU_TAB,
];
const ALL_TABS: VidyaTabMeta[] = [...BHAVISHYA_VIDYA_TABS, VASTU_TAB];


export const BhavishyaVidyaWorkspace: React.FC<BhavishyaVidyaWorkspaceProps> = ({
  panchang,
  selectedDate,
  nowMinutes,
  languageMode,
  subView,
  onChangeSubView: onChangeSubViewRaw,
  onJumpToKundaliSubView,
  onOpenPanchangSubView,
}) => {
  const isEn = languageMode === 'en';
  // Send duplicates to their real home instead of showing a second copy here.
  const onChangeSubView = (id: BhavishyaSubViewId) => {
    if (id === 'kundali-jyotish') return onJumpToKundaliSubView?.('overview');
    if (id === 'lal-kitab') return onJumpToKundaliSubView?.('lal-kitab');
    if (id === 'panch-pakshi' && onOpenPanchangSubView) return onOpenPanchangSubView('panchapakshi');
    return onChangeSubViewRaw(id);
  };
  const { numeralStyle } = useAppSettings();
  const { showToast } = useToast();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { user, isSignedIn } = useCloudSync();
  const {
    kundali,
    profile,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
  } = useUserProfile();
  const [groupFilter, setGroupFilter] = useState<'synthesis' | 'all' | VidyaTabMeta['group']>(() =>
    subView !== 'kundali-jyotish' ? 'all' : 'synthesis'
  );
  const prevSubViewRef = useRef<BhavishyaSubViewId>(subView);
  useEffect(() => {
    if (prevSubViewRef.current !== subView) {
      prevSubViewRef.current = subView;
      setGroupFilter((cur) => (cur === 'synthesis' ? 'all' : cur));
    }
  }, [subView]);
  const [oracleSearch, setOracleSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedTools('bhavishya'));
  const [savedReadings, setSavedReadings] = useState<SavedOracleReading[]>(() =>
    loadOracleReadings()
  );
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [saveFormOpen, setSaveFormOpen] = useState(false);
  const [readingQuestion, setReadingQuestion] = useState('');
  const [readingNote, setReadingNote] = useState('');

  const visibleTabs = useMemo(() => {
    const q = oracleSearch.trim().toLowerCase();
    if (q) {
      return MENU_TABS.filter(
        (t) =>
          t.en.toLowerCase().includes(q) ||
          t.hi.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.engineHintEn.toLowerCase().includes(q)
      );
    }
    return groupFilter === 'all' || groupFilter === 'synthesis'
      ? MENU_TABS
      : MENU_TABS.filter((t) => t.group === groupFilter);
  }, [groupFilter, oracleSearch]);

  const activeTabMeta =
    ALL_TABS.find((t) => t.id === subView) ?? ALL_TABS[0];
  const activeTabIdx = MENU_TABS.findIndex((t) => t.id === activeTabMeta.id);

  const handleTogglePin = (id: BhavishyaSubViewId) => {
    const next = togglePinnedTool('bhavishya', id);
    setPinnedIds(next);
    triggerHaptic('light');
    showToast(
      next.includes(id)
        ? isEn
          ? 'Oracle pinned to quick bar'
          : 'विद्या त्वरित पट्टी में पिन की गई'
        : isEn
          ? 'Oracle unpinned'
          : 'पिन सूची से हटाया गया',
      'info'
    );
  };

  const isSelfActive = activeProfileId === 'profile-self';
  const loggedInAccountLabel =
    user?.displayName ||
    (user?.email ? user.email.split('@')[0] : '');

  const activeSeekerDisplayName =
    profile.name.trim() ||
    (isSelfActive && loggedInAccountLabel
      ? loggedInAccountLabel
      : isEn
        ? 'My Kundali (Self)'
        : 'मेरी कुंडली (स्वयं)');

  const handleSaveOracleNote = (e: React.FormEvent) => {
    e.preventDefault();
    const noteText = readingNote.trim();
    const qText = readingQuestion.trim();
    if (!noteText && !qText) return;
    const updated = saveOracleReading({
      vidyaId: groupFilter === 'synthesis' ? 'maha-synthesis' : activeTabMeta.id,
      vidyaLabelEn: groupFilter === 'synthesis' ? 'Maha Synthesis' : activeTabMeta.en,
      vidyaLabelHi: groupFilter === 'synthesis' ? 'महा-संश्लेषण' : activeTabMeta.hi,
      profileName: activeSeekerDisplayName,
      question: qText,
      summary: qText ? `Q: ${qText}${noteText ? ` — ${noteText}` : ''}` : noteText,
      dateKey: formatDateParam(selectedDate),
    });
    setSavedReadings(updated);
    setReadingQuestion('');
    setReadingNote('');
    setSaveFormOpen(false);
    setNotebookOpen(true);
    triggerHaptic('success');
    showToast(
      isEn ? 'Oracle reading saved to notebook!' : 'भविष्य पठन नोटबुक में सहेजा गया!',
      'success'
    );
  };

  const handleExportNotebookMd = () => {
    if (savedReadings.length === 0) return;
    const lines = [
      `# AstroPI Oracle Readings Notebook`,
      '',
      ...savedReadings.map(
        (r) =>
          `## ${r.vidyaLabelEn} (${r.vidyaLabelHi}) — ${new Date(r.createdAt).toLocaleString(isEn ? 'en-IN' : 'hi-IN')}\n- Profile: ${r.profileName}\n- Reading: ${r.summary}\n`
      ),
    ];
    downloadTextFile('astropi-oracle-notebook.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    triggerHaptic('success');
    showToast(isEn ? 'Oracle notebook exported (.md)' : 'नोटबुक (.md) डाउनलोड हुई', 'success');
  };

  const handleCopyOracleContext = async () => {
    const label = groupFilter === 'synthesis' ? 'Maha Synthesis (14 Vidyas)' : `${activeTabMeta.en} (${activeTabMeta.hi})`;
    const text = [
      `AstroPI Bhavishya Vidya — ${label}`,
      `Seeker: ${activeSeekerDisplayName} (${profile.birthDateStr} ${profile.birthTimeStr})`,
      `Lagna: ${kundali.avakahada.lagnaRashiHi} (${kundali.avakahada.lagnaDegreeFormatted}) · Moon: ${kundali.avakahada.janmaRashiHi} · Nakshatra: ${kundali.avakahada.janmaNakshatraHi}`,
      `Date: ${selectedDate.toLocaleDateString(isEn ? 'en-IN' : 'hi-IN')}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      triggerHaptic('success');
      showToast(isEn ? 'Oracle summary copied!' : 'विद्या सारांश कॉपी हुआ!', 'success');
    } catch {
      showToast(isEn ? 'Copy failed' : 'कॉपी विफल रहा', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* Vibrant Oracle Workspace Masthead */}
      <header className="rounded-2xl border border-fuchsia-200/80 dark:border-fuchsia-800/50 bg-gradient-to-br from-fuchsia-50/80 via-white to-amber-50/70 dark:from-fuchsia-950/30 dark:via-dark-surface-container-low dark:to-amber-950/20 p-4 sm:p-5 flex flex-col gap-4 shadow-sm">
        {/* Dedicated Logged-In User & Active Birth Kundali Banner */}
        <div className="rounded-xl border border-fuchsia-200/70 dark:border-fuchsia-800/40 bg-white/85 dark:bg-dark-surface-container/75 p-3 sm:p-3.5 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="material-symbols-outlined text-base text-emerald-700 dark:text-emerald-400" aria-hidden="true">
                verified_user
              </span>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isSignedIn && user
                  ? isEn
                    ? `Logged In as: ${user.displayName || user.email}`
                    : `लॉग-इन खाता: ${user.displayName || user.email}`
                  : isEn
                    ? 'Primary Seeker Profile (Self)'
                    : 'प्राथमिक साधक प्रोफ़ाइल (स्वयं)'}
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                {isSelfActive
                  ? isEn
                    ? `All ${MENU_TABS.length} Oracles Linked to This Kundali`
                    : `सभी ${fmt(MENU_TABS.length)} विद्याएँ इस कुंडली से सीधे जुड़ी हैं`
                  : isEn
                    ? 'Viewing Comparison Profile'
                    : 'अन्य प्रोफ़ाइल का तुलनात्मक विश्लेषण'}
              </span>
            </div>

            {/* Quick Profile Switcher Dropdown + Polite Switch to Self chip */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {!isSelfActive && savedProfiles.some((p) => p.id === 'profile-self') && (
                <button
                  type="button"
                  onClick={() => {
                    selectFamilyProfile('profile-self');
                    triggerHaptic('light');
                  }}
                  className="h-8 px-2.5 rounded-md border border-emerald-600/60 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold whitespace-nowrap"
                >
                  {isEn ? 'Switch to Self' : 'स्वयं की कुंडली पर आएँ'}
                </button>
              )}
              {savedProfiles.length > 1 && (
                <>
                  <label htmlFor="bhavishya-profile-switcher" className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                    {isEn ? 'Active Profile:' : 'सक्रिय कुंडली:'}
                  </label>
                  <select
                    id="bhavishya-profile-switcher"
                    value={activeProfileId}
                    onChange={(e) => selectFamilyProfile(e.target.value)}
                    className="h-8 px-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
                  >
                    {savedProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id === 'profile-self'
                          ? `${p.name || 'मेरी कुंडली'} (${isEn ? 'Logged-in User / Self' : 'लॉग-इन साधक / स्वयं'})`
                          : `${p.name} (${p.relationHi})`}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>

          {/* Active Seeker Natal Attributes Strip */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {activeSeekerDisplayName}
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {profile.birthDateStr} · {profile.birthTimeStr}
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {kundali.city.nameHi || profile.cityId}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums">
              <span className="font-semibold text-light-primary dark:text-dark-primary">
                {kundali.avakahada.lagnaRashiHi} {isEn ? 'Lagna' : 'लग्न'} ({kundali.avakahada.lagnaDegreeFormatted})
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Moon Sign' : 'चन्द्र राशि'}: {kundali.avakahada.janmaRashiHi}
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Nakshatra' : 'नक्षत्र'}: {kundali.avakahada.janmaNakshatraHi} ({isEn ? 'Pada' : 'पाद'} {fmt(kundali.avakahada.janmaPada)})
              </span>
            </div>
          </div>
        </div>

        {/* Utility Row: Instant Oracle Search + Pin + Stepper + Save Reading + Notebook + Copy/Print */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 pointer-events-none" aria-hidden="true">
                search
              </span>
              <input
                type="text"
                value={oracleSearch}
                onChange={(e) => {
                  setOracleSearch(e.target.value);
                  if (e.target.value.trim() && groupFilter === 'synthesis') {
                    setGroupFilter('all');
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOracleSearch('');
                }}
                placeholder={isEn ? 'Search oracles...' : 'विद्या खोजें...'}
                aria-label={isEn ? 'Search Bhavishya oracles' : 'भविष्य विद्या खोजें'}
                className="h-8 w-44 sm:w-52 pl-8 pr-6 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
              {oracleSearch && (
                <button
                  type="button"
                  onClick={() => setOracleSearch('')}
                  aria-label={isEn ? 'Clear oracle search' : 'खोज हटाएँ'}
                  className="absolute right-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">close</span>
                </button>
              )}
            </div>

            {groupFilter !== 'synthesis' && (
              <>
                <button
                  type="button"
                  onClick={() => handleTogglePin(activeTabMeta.id)}
                  aria-pressed={pinnedIds.includes(activeTabMeta.id)}
                  className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                    pinnedIds.includes(activeTabMeta.id)
                      ? 'border-light-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:border-light-primary'
                  } transition-colors`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">push_pin</span>
                  <span>
                    {pinnedIds.includes(activeTabMeta.id)
                      ? isEn
                        ? 'Pinned'
                        : 'पिन किया'
                      : isEn
                        ? 'Pin'
                        : 'पिन'}
                  </span>
                </button>

                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        activeTabIdx > 0
                          ? MENU_TABS[activeTabIdx - 1]
                          : MENU_TABS[MENU_TABS.length - 1];
                      onChangeSubView(prev.id);
                    }}
                    aria-label={isEn ? 'Previous oracle' : 'पिछली विद्या'}
                    className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:border-light-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_left</span>
                  </button>
                  <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
                    {Math.max(1, activeTabIdx + 1)}/{MENU_TABS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const next =
                        activeTabIdx >= 0 && activeTabIdx < MENU_TABS.length - 1
                          ? MENU_TABS[activeTabIdx + 1]
                          : MENU_TABS[0];
                      onChangeSubView(next.id);
                    }}
                    aria-label={isEn ? 'Next oracle' : 'अगली विद्या'}
                    className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center hover:border-light-primary transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSaveFormOpen((v) => !v)}
              className="h-8 px-2.5 rounded-lg border border-light-primary/60 dark:border-dark-primary/60 text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">bookmark_add</span>
              <span>{isEn ? 'Save Reading' : 'पठन सहेजें'}</span>
            </button>
            <button
              type="button"
              onClick={() => setNotebookOpen((v) => !v)}
              aria-expanded={notebookOpen}
              className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                notebookOpen
                  ? 'border-light-primary bg-light-primary text-light-on-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
              } transition-colors`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">menu_book</span>
              <span>
                {isEn
                  ? `Notebook (${savedReadings.length})`
                  : `नोटबुक (${fmt(savedReadings.length)})`}
              </span>
            </button>
            <button
              type="button"
              onClick={handleCopyOracleContext}
              aria-label={isEn ? 'Copy active oracle summary' : 'सक्रिय विद्या सारांश कॉपी करें'}
              title={isEn ? 'Copy active oracle summary' : 'सक्रिय विद्या सारांश कॉपी करें'}
              className="h-8 px-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">content_copy</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label={isEn ? 'Print oracle sheet' : 'पृष्ठ प्रिंट करें'}
              title={isEn ? 'Print oracle sheet' : 'पृष्ठ प्रिंट करें'}
              className="h-8 px-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary inline-flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">print</span>
            </button>
          </div>
        </div>

        {/* Save Oracle Reading Quick Form */}
        {saveFormOpen && (
          <form
            onSubmit={handleSaveOracleNote}
            className="print:hidden rounded-lg border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-low/70 dark:bg-dark-surface-container p-3 flex flex-col gap-2 text-xs"
          >
            <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Save Reading · ${groupFilter === 'synthesis' ? 'Maha Synthesis' : activeTabMeta.en}`
                : `पठन सहेजें · ${groupFilter === 'synthesis' ? 'महा-संश्लेषण' : activeTabMeta.hi}`}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input aria-label="Input in Bhavishya Vidya Workspace"
                type="text"
                value={readingQuestion}
                onChange={(e) => setReadingQuestion(e.target.value)}
                placeholder={isEn ? 'Question asked (optional)...' : 'आपका प्रश्न (वैकल्पिक)...'}
                className="h-8 px-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-xs"
              />
              <input aria-label="Enter note"
                type="text"
                value={readingNote}
                onChange={(e) => setReadingNote(e.target.value)}
                placeholder={isEn ? 'Key guidance / takeaway...' : 'मुख्य निष्कर्ष या संकेत लिखें...'}
                className="h-8 px-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveFormOpen(false)}
                className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px]"
              >
                {isEn ? 'Cancel' : 'रद्द करें'}
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                {isEn ? 'Save to Notebook' : 'नोटबुक में सहेजें'}
              </button>
            </div>
          </form>
        )}

        {/* Saved Oracle Readings Notebook Drawer */}
        {notebookOpen && (
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Saved Oracle Readings Notebook' : 'सहेजे गए भविष्य पठन नोटबुक'}
              </span>
              {savedReadings.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportNotebookMd}
                  className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn ? 'Export .MD' : '.MD निर्यात'}
                </button>
              )}
            </div>
            {savedReadings.length === 0 ? (
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'No saved readings yet. Click "Save Reading" above to capture insights from any of the 14 oracles.'
                  : 'अभी कोई पठन सहेजा नहीं गया है। किसी भी विद्या का निष्कर्ष सहेजने के लिए ऊपर "पठन सहेजें" चुनें।'}
              </p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1 overscroll-contain">
                {savedReadings.map((r) => (
                  <div
                    key={r.id}
                    className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-2.5 py-2 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? r.vidyaLabelEn : r.vidyaLabelHi} ·{' '}
                        <span className="font-normal text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {r.profileName} · {new Date(r.createdAt).toLocaleDateString(isEn ? 'en-IN' : 'hi-IN')}
                        </span>
                      </div>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant break-words">
                        {r.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSavedReadings(deleteOracleReading(r.id))}
                      aria-label={isEn ? 'Delete saved reading' : 'सहेजा पठन हटाएँ'}
                      className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-600 shrink-0 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pinned Oracles Quick Strip */}
        {pinnedIds.length > 0 && !oracleSearch && (
          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            <span className="text-[10px] uppercase tracking-wide font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-light-primary dark:text-dark-primary" aria-hidden="true">push_pin</span>
              {isEn ? 'Pinned:' : 'पिन:'}
            </span>
            {pinnedIds.map((pid) => {
              const tab = MENU_TABS.find((t) => t.id === pid);
              if (!tab) return null;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setGroupFilter('all');
                    onChangeSubView(tab.id);
                  }}
                  className={`px-2 py-0.5 rounded border whitespace-nowrap shrink-0 font-semibold ${
                    groupFilter !== 'synthesis' && subView === tab.id
                      ? 'border-light-primary bg-light-primary text-light-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary'
                  } transition-colors`}
                >
                  {isEn ? tab.en : tab.hi}
                </button>
              );
            })}
          </div>
        )}

        {/* Dual-Tier Spring-Animated Category Filter + Oracle Sub-Tab Bars */}
        <div className="pt-2.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-2">
          <MotionSubTabBar
            layoutId="bhavishya-group-tabs"
            ariaLabel={isEn ? 'Oracle Categories' : 'भविष्य विद्या श्रेणियाँ'}
            accent="fuchsia"
            size="sm"
            activeId={groupFilter}
            onSelect={setGroupFilter}
            items={[
              { id: 'synthesis', icon: 'auto_awesome', label: isEn ? 'Maha Synthesis' : 'महा-संश्लेषण' },
              { id: 'all', icon: 'apps', label: isEn ? `All ${MENU_TABS.length}` : `सभी ${fmt(MENU_TABS.length)} विद्याएँ` },
              { id: 'vedic', icon: 'temple_hindu', label: isEn ? 'Vedic, Numbers & Vastu' : 'वैदिक, अंक व वास्तु', badge: fmt(MENU_TABS.filter((t) => t.group === 'vedic').length) },
              { id: 'body', icon: 'back_hand', label: isEn ? 'Palm & Body' : 'हस्त व सामुद्रिक', badge: fmt(MENU_TABS.filter((t) => t.group === 'body').length) },
              { id: 'cards', icon: 'style', label: isEn ? 'Chinese & Tarot' : 'चीनी व टैरो', badge: fmt(MENU_TABS.filter((t) => t.group === 'cards').length) },
              { id: 'esoteric', icon: 'visibility', label: isEn ? 'Esoteric & Ramal' : 'गुह्य, प्राण व रमल', badge: fmt(MENU_TABS.filter((t) => t.group === 'esoteric').length) },
            ]}
          />

          {groupFilter !== 'synthesis' && (
            visibleTabs.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant px-2 py-1">
                <span>{isEn ? 'No matching oracles.' : 'कोई विद्या नहीं मिली।'}</span>
                <button
                  type="button"
                  onClick={() => setOracleSearch('')}
                  className="text-fuchsia-600 dark:text-fuchsia-400 font-bold hover:underline cursor-pointer"
                >
                  {isEn ? 'Reset' : 'रीसेट'}
                </button>
              </div>
            ) : (
              <MotionSubTabBar
                layoutId="bhavishya-oracle-subtabs"
                ariaLabel={isEn ? 'Future Prediction Oracles' : 'भविष्य विद्या उप-टैब'}
                accent="indigo"
                size="sm"
                activeId={subView}
                onSelect={(id) => {
                  onChangeSubView(id);
                  if (oracleSearch) setOracleSearch('');
                }}
                items={visibleTabs.map((tab) => ({
                  id: tab.id,
                  label: isEn ? tab.en : tab.hi,
                  icon: tab.icon,
                  title: isEn ? tab.engineHintEn : tab.engineHintHi,
                }))}
              />
            )
          )}
        </div>
      </header>

      {/* Active Sub-Tab Body */}
      <AppScoreNote isEn={isEn} />
      {groupFilter === 'synthesis' ? (
        <BhavishyaMahaSynthesisView
          panchang={panchang}
          selectedDate={selectedDate}
          nowMinutes={nowMinutes}
          languageMode={languageMode}
          onChangeSubView={(sub) => {
            setGroupFilter('all');
            onChangeSubView(sub);
          }}
          onJumpToKundaliSubView={onJumpToKundaliSubView}
        />
      ) : (
        <>
          {BOOK_NOTE[subView] && (
            <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">{BOOK_NOTE[subView]![isEn ? 1 : 0]}</p>
          )}

          {subView === 'ganitiya-ank' && (
            <NumerologyCalculatorWorkspaceView
              selectedDate={selectedDate}
              nowMinutes={nowMinutes}
              languageMode={languageMode}
              onJumpToKundaliSubView={onJumpToKundaliSubView}
            />
          )}

          {(subView === 'kundali-jyotish' ||
            subView === 'lal-kitab' ||
            subView === 'nandi-nadi' ||
            subView === 'panch-pakshi') && (
            <VedicAndNadiOraclesView
              subView={subView}
              panchang={panchang}
              selectedDate={selectedDate}
              nowMinutes={nowMinutes}
              languageMode={languageMode}
              onJumpToKundaliSubView={onJumpToKundaliSubView}
            />
          )}

          {(subView === 'hastarekha' ||
            subView === 'nakshatra-kp' ||
            subView === 'angootha' ||
            subView === 'samudrika') && (
            <BodyAndSignReadingView
              subView={subView}
              languageMode={languageMode}
              onJumpToKundaliSubView={onJumpToKundaliSubView}
            />
          )}

          {(subView === 'chinese' || subView === 'tarot') && (
            <GlobalAndCardOraclesView
              subView={subView}
              languageMode={languageMode}
              onJumpToKundaliSubView={onJumpToKundaliSubView}
            />
          )}

          {subView === 'vastu' && <VastuDirectionView panchang={panchang} languageMode={languageMode} />}

          {(subView === 'guhya' || subView === 'prana' || subView === 'ramal-shalaka') && (
            <EsotericAndRamalView
              subView={subView}
              languageMode={languageMode}
              onJumpToKundaliSubView={onJumpToKundaliSubView}
            />
          )}
        </>
      )}
    </div>
  );
};
