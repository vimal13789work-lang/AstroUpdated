import React, { useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { BhavishyaSubViewId, KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useCloudSync } from '../../context/CloudSyncContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { VedicAndNadiOraclesView } from './VedicAndNadiOraclesView';
import { BodyAndSignReadingView } from './BodyAndSignReadingView';
import { GlobalAndCardOraclesView } from './GlobalAndCardOraclesView';
import { EsotericAndRamalView } from './EsotericAndRamalView';
import { NumerologyCalculatorWorkspaceView } from './NumerologyCalculatorWorkspaceView';
import { BhavishyaMahaSynthesisView } from './BhavishyaMahaSynthesisView';

interface BhavishyaVidyaWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  subView: BhavishyaSubViewId;
  onChangeSubView: (sub: BhavishyaSubViewId) => void;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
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

export const BhavishyaVidyaWorkspace: React.FC<BhavishyaVidyaWorkspaceProps> = ({
  panchang,
  selectedDate,
  nowMinutes,
  languageMode,
  subView,
  onChangeSubView,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { user, isSignedIn } = useCloudSync();
  const {
    kundali,
    profile,
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    setIsProfileEditorOpen,
  } = useUserProfile();
  const [groupFilter, setGroupFilter] = useState<'synthesis' | 'all' | VidyaTabMeta['group']>('synthesis');

  // CRITICAL REQUIREMENT: By default inside Bhavishya tab, ensure the logged-in user's
  // primary Kundali ('profile-self') is selected so all 14 oracles compute w.r.t. the logged-in user.
  useEffect(() => {
    if (activeProfileId !== 'profile-self' && savedProfiles.some((p) => p.id === 'profile-self')) {
      selectFamilyProfile('profile-self');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleTabs = useMemo(
    () =>
      groupFilter === 'all' || groupFilter === 'synthesis'
        ? BHAVISHYA_VIDYA_TABS
        : BHAVISHYA_VIDYA_TABS.filter((t) => t.group === groupFilter),
    [groupFilter]
  );

  const activeTabMeta =
    BHAVISHYA_VIDYA_TABS.find((t) => t.id === subView) ?? BHAVISHYA_VIDYA_TABS[0];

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

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* Archival Workspace Masthead */}
      <header className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        {/* Dedicated Logged-In User & Active Birth Kundali Banner */}
        <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3 sm:p-3.5 flex flex-col gap-2.5">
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
                    ? 'All 14 Oracles Linked to This Kundali'
                    : 'सभी १४ विद्याएँ इस कुंडली से सीधे जुड़ी हैं'
                  : isEn
                    ? 'Viewing Comparison Profile'
                    : 'अन्य प्रोफ़ाइल का तुलनात्मक विश्लेषण'}
              </span>
            </div>

            {/* Quick Profile Switcher Dropdown */}
            {savedProfiles.length > 1 && (
              <div className="flex items-center gap-1.5 text-xs">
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
              </div>
            )}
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
                {kundali.avakahada.lagnaRashiHi} लग्न ({kundali.avakahada.lagnaDegreeFormatted})
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="text-light-on-surface dark:text-dark-on-surface">
                चन्द्र राशि: {kundali.avakahada.janmaRashiHi}
              </span>
              <span aria-hidden="true" className="text-light-outline">·</span>
              <span className="text-light-on-surface dark:text-dark-on-surface">
                नक्षत्र: {kundali.avakahada.janmaNakshatraHi} (पाद {fmt(kundali.avakahada.janmaPada)})
              </span>
            </div>
          </div>
        </div>

        {/* Master View Mode Switcher + Unified Tab Strip with Category Filters */}
        {/* Unified Tab Strip with Maha Synthesis Button + Category Filters + Oracle Tabs */}
        <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <nav
            aria-label={isEn ? 'Future Prediction Sub-Tabs and Categories' : 'भविष्य विद्या श्रेणियाँ व उप-टैब'}
            className="flex flex-wrap gap-1.5 items-center overflow-x-auto no-scrollbar py-1"
          >
            {/* Category Group Filters (Including Maha Synthesis as first option) */}
            {(
              [
                { id: 'synthesis', hi: '🌟 महा-संश्लेषण', en: '🌟 Maha Synthesis' },
                { id: 'all', hi: '📂 सभी १४ विद्याएँ', en: '📂 All 14' },
                { id: 'vedic', hi: '🕉️ वैदिक, नाड़ी व अंक (६)', en: '🕉️ Vedic & Nadi (6)' },
                { id: 'body', hi: '✋ हस्त, अंगूठा व सामुद्रिक (३)', en: '✋ Palm & Body (3)' },
                { id: 'cards', hi: '🎴 चीनी व टैरो (२)', en: '🎴 Chinese & Tarot (2)' },
                { id: 'esoteric', hi: '🔮 गुह्य, प्राण व रमल (३)', en: '🔮 Esoteric & Ramal (3)' },
              ] as const
            ).map((g) => {
              const isGroupActive = groupFilter === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  title={isEn ? g.en : g.hi}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer select-none ${
                    isGroupActive
                      ? 'bg-amber-800 text-amber-50 dark:bg-amber-400 dark:text-amber-950 shadow-xs ring-1 ring-amber-500/50'
                      : 'border border-amber-800/30 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 hover:border-amber-500'
                  }`}
                >
                  <span>{isEn ? g.en : g.hi}</span>
                </button>
              );
            })}

            {groupFilter !== 'synthesis' && (
              <>
                <span aria-hidden="true" className="text-light-outline mx-1">|</span>

                {/* Individual Oracle Tabs */}
                {visibleTabs.map((tab) => {
                  const isActive = tab.id === subView;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        onChangeSubView(tab.id);
                      }}
                      title={isEn ? tab.engineHintEn : tab.engineHintHi}
                      aria-current={isActive ? 'page' : undefined}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer select-none ${
                        isActive
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                          : 'border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/60'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        {tab.icon}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] opacity-75">
                        {fmt(tab.index)}.
                      </span>
                      <span>{isEn ? tab.en : tab.hi}</span>
                    </button>
                  );
                })}
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Active Sub-Tab Body */}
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
