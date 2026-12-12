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
}

export const BHAVISHYA_VIDYA_TABS: VidyaTabMeta[] = [
  { id: 'kundali-jyotish', index: 1, group: 'vedic', hi: 'कुंडली ज्योतिष', en: 'Kundali Jyotish', icon: 'auto_awesome' },
  { id: 'lal-kitab', index: 2, group: 'vedic', hi: 'लाल किताब विद्या', en: 'Lal Kitab', icon: 'menu_book' },
  { id: 'ganitiya-ank', index: 3, group: 'vedic', hi: 'गणितीय / अंक विद्या', en: 'Numerology', icon: 'calculate' },
  { id: 'nandi-nadi', index: 4, group: 'vedic', hi: 'नंदी नाड़ी ज्योतिष', en: 'Nandi Nadi', icon: 'history_edu' },
  { id: 'panch-pakshi', index: 5, group: 'vedic', hi: 'पंच पक्षी सिद्धांत', en: 'Panch Pakshi', icon: 'flutter_dash' },
  { id: 'hastarekha', index: 6, group: 'body', hi: 'हस्तरेखा ज्योतिष', en: 'Palmistry', icon: 'back_hand' },
  { id: 'nakshatra-kp', index: 7, group: 'vedic', hi: 'नक्षत्र व KP ज्योतिष', en: 'Nakshatra & KP', icon: 'stars' },
  { id: 'angootha', index: 8, group: 'body', hi: 'अंगूठा शास्त्र', en: 'Thumb Shastra', icon: 'fingerprint' },
  { id: 'samudrika', index: 9, group: 'body', hi: 'सामुद्रिक विद्या', en: 'Samudrika', icon: 'face' },
  { id: 'chinese', index: 10, group: 'cards', hi: 'चीनी ज्योतिष', en: 'Chinese Zodiac', icon: 'pets' },
  { id: 'tarot', index: 11, group: 'cards', hi: 'टैरो कार्ड', en: 'Tarot Cards', icon: 'style' },
  { id: 'guhya', index: 12, group: 'esoteric', hi: 'गुह्य विद्या', en: 'Guhya Vidya', icon: 'visibility' },
  { id: 'prana', index: 13, group: 'esoteric', hi: 'प्राण विद्या', en: 'Prana Vidya', icon: 'air' },
  { id: 'ramal-shalaka', index: 14, group: 'esoteric', hi: 'रमल व राम शलाका', en: 'Ramal & Shalaka', icon: 'casino' },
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
  const [groupFilter, setGroupFilter] = useState<'all' | VidyaTabMeta['group']>('all');
  const [viewMode, setViewMode] = useState<'oracle' | 'synthesis'>('oracle');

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
      groupFilter === 'all'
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{isEn ? '14 Classical & Global Divination Traditions' : '१४ प्रामाणिक भविष्य एवं ज्योतिष विद्याएँ'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-light-primary dark:text-dark-primary">
                {isSelfActive
                  ? isEn
                    ? 'Default Logged-in User Kundali Active'
                    : 'डिफ़ॉल्ट लॉग-इन उपयोगकर्ता कुंडली सक्रिय'
                  : isEn
                    ? 'Family Profile Active'
                    : 'परिवार सदस्य कुंडली सक्रिय'}
              </span>
            </div>
            <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface tracking-tight">
              {isEn ? 'Future Prediction & Classical Oracles' : 'भविष्य विद्याएँ एवं प्राच्य पूर्वानुमान केंद्र'}
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? 'Explore all 14 predictive disciplines—from Vedic Kundali, Lal Kitab, Numerology, Nandi Nadi, Panch Pakshi, Palmistry, KP Nakshatra, Thumb & Samudrika to Chinese Zodiac, Tarot, Guhya, Prana, Ramal & Shri Ram Shalaka—personalized with layman life narration and remedies w.r.t. your birth chart.'
                : 'कुंडली, लाल किताब, अंक विद्या, नंदी नाड़ी, पंच पक्षी, हस्तरेखा, नक्षत्र-KP, अंगूठा व सामुद्रिक शास्त्र से लेकर चीनी ज्योतिष, टैरो, गुह्य, प्राण विद्या, रमल प्रश्नावली व श्री राम शलाका तक—सभी १४ भविष्य विद्याएँ आपकी जन्म कुंडली व ग्रहों के आधार पर सरल जीवन व्याख्या व उपायों सहित।'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isSelfActive && savedProfiles.some((p) => p.id === 'profile-self') && (
              <button
                type="button"
                onClick={() => selectFamilyProfile('profile-self')}
                className="px-3 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap shadow-xs"
              >
                {isEn ? '↺ Reset to Logged-in User (Self)' : '↺ मेरी कुंडली पर लौटें (स्वयं)'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsProfileEditorOpen(true);
                onJumpToKundaliSubView('overview');
              }}
              className="px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0"
            >
              {isEn ? 'Edit Birth Details' : 'जन्म विवरण संपादित करें'}
            </button>
          </div>
        </div>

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

        {/* Master View Mode Switcher + Category Filter Strip */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'synthesis' ? 'oracle' : 'synthesis'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all shadow-xs cursor-pointer select-none ${
                  viewMode === 'synthesis'
                    ? 'bg-amber-800 text-amber-50 dark:bg-amber-400 dark:text-amber-950 ring-2 ring-amber-500/50'
                    : 'border border-amber-800/40 dark:border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100/90'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  all_inclusive
                </span>
                <span>
                  {viewMode === 'synthesis'
                    ? (isEn ? 'Viewing: 14-Oracle Maha Synthesis' : 'सक्रिय: १४ विद्या महा-संश्लेषण')
                    : (isEn ? '🌟 14-Oracle Maha Synthesis & Diagnostics' : '🌟 १४ विद्या महा-संश्लेषण व निदान केंद्र')}
                </span>
              </button>

              {viewMode === 'oracle' && (
                <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'all', hi: 'सभी १४ विद्याएँ', en: 'All 14' },
                      { id: 'vedic', hi: 'वैदिक, नाड़ी व अंक (६)', en: 'Vedic & Nadi (6)' },
                      { id: 'body', hi: 'हस्त, अंगूठा व सामुद्रिक (३)', en: 'Palm & Body (3)' },
                      { id: 'cards', hi: 'चीनी व टैरो (२)', en: 'Chinese & Tarot (2)' },
                      { id: 'esoteric', hi: 'गुह्य, प्राण व रमल (३)', en: 'Guhya, Prana & Ramal (3)' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGroupFilter(g.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        groupFilter === g.id
                          ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {isEn ? g.en : g.hi}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {viewMode === 'synthesis'
                ? (isEn ? 'Composite 14-Oracle Mode' : 'समग्र १४-विद्या मोड')
                : isEn
                  ? `Active: ${activeTabMeta.index} / 14 · ${activeTabMeta.en}`
                  : `सक्रिय: ${fmt(activeTabMeta.index)} / १४ · ${activeTabMeta.hi}`}
            </span>
          </div>

          {viewMode === 'oracle' && (
            <nav
              aria-label={isEn ? 'Future Prediction Sub-Tabs' : 'भविष्य विद्या उप-टैब'}
              className="flex flex-wrap gap-1.5"
            >
              {visibleTabs.map((tab) => {
                const isActive = tab.id === subView;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeSubView(tab.id)}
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
            </nav>
          )}
        </div>
      </header>

      {/* Active Sub-Tab Body */}
      {viewMode === 'synthesis' ? (
        <BhavishyaMahaSynthesisView
          panchang={panchang}
          selectedDate={selectedDate}
          nowMinutes={nowMinutes}
          languageMode={languageMode}
          onChangeSubView={(sub) => {
            setViewMode('oracle');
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
