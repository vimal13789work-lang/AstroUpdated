import React, { useEffect, useMemo, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { KUNDALI_SUB_I18N, pickLang, type AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useCloudSync } from '../../context/CloudSyncContext';
import { KundaliOverviewView } from './KundaliOverviewView';
import { PersonalChartsView } from './PersonalChartsView';
import { GocharDashaView } from './GocharDashaView';
import { YogasDoshasRemediesView } from './YogasDoshasRemediesView';
import { GunaMilanView } from './GunaMilanView';
import { AcharyaQaView } from './AcharyaQaView';
import { LiveOrreryTransitView } from './LiveOrreryTransitView';
import { AiDashaPsychologyView } from './AiDashaPsychologyView';
import { GemstoneRemedyView } from './GemstoneRemedyView';
import { KundaliAddModal, type KundaliModalMode } from './KundaliAddModal';
import { RASHI_SHORT_EN } from './KundaliChartVisuals';

interface KundaliWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  subView?: KundaliSubViewId;
  onChangeSubView?: (subView: KundaliSubViewId) => void;
  onOpenGunaMilanShare?: () => void;
}

const SUB_TABS: { id: KundaliSubViewId; shortEn: string; shortHi: string }[] = [
  { id: 'overview', shortEn: 'Overview', shortHi: 'अवलोकन' },
  { id: 'charts', shortEn: 'Charts (D1/D9)', shortHi: 'चक्र (D1/D9)' },
  { id: 'gochar-dasha', shortEn: 'Gochar & Dasha', shortHi: 'गोचर व दशा' },
  { id: 'orrery', shortEn: 'Orrery & Transit', shortHi: 'गोचर चक्र' },
  { id: 'dasha-psychology', shortEn: 'AI Dasha Psychology', shortHi: 'AI दशा मनोविज्ञान' },
  { id: 'varshaphal-prashna', shortEn: 'Varshaphal & Prashna', shortHi: 'वर्षफल व प्रश्न' },
  { id: 'life-events', shortEn: 'Life Events', shortHi: 'जीवन चक्र' },
  { id: 'yogas-doshas', shortEn: 'Yogas & Doshas', shortHi: 'योग, दोष व उपाय' },
  { id: 'compatibility', shortEn: 'Guna Milan (36)', shortHi: 'कुंडली मिलान' },
  { id: 'gemstones-remedies', shortEn: 'Gemstones & Remedies', shortHi: 'रत्न व उपाय' },
  { id: 'baby-names', shortEn: 'Baby Names', shortHi: 'नामकरण' },
  { id: 'acharya-qa', shortEn: 'Acharya Q&A', shortHi: 'आचार्य Q&A' },
];

export const KundaliWorkspace: React.FC<KundaliWorkspaceProps> = ({
  panchang,
  selectedDate,
  languageMode,
  subView: controlledSubView,
  onChangeSubView,
  onOpenGunaMilanShare,
}) => {
  const [internalSubView, setInternalSubView] = useState<KundaliSubViewId>(
    controlledSubView ?? 'overview'
  );
  const subView = controlledSubView ?? internalSubView;

  useEffect(() => {
    if (controlledSubView) {
      setInternalSubView(controlledSubView);
    }
  }, [controlledSubView]);

  const setSubView = (next: KundaliSubViewId) => {
    setInternalSubView(next);
    onChangeSubView?.(next);
  };

  const {
    kundali,
    savedProfiles,
    activeProfileId,
    selectedPartnerId,
    selectFamilyProfile,
    selectPartnerProfile,
    isProfileEditorOpen,
    setIsProfileEditorOpen,
  } = useUserProfile();
  const { user } = useCloudSync();
  const isEn = languageMode === 'en';

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<KundaliModalMode>('single');

  const openUnifiedModal = (mode: KundaliModalMode) => {
    setAddModalMode(mode);
    setIsAddModalOpen(true);
  };

  // Honor external requests to open the profile editor (e.g. from HomeDashboard / Panchang)
  useEffect(() => {
    if (isProfileEditorOpen) {
      setAddModalMode('edit');
      setIsAddModalOpen(true);
      setIsProfileEditorOpen(false);
    }
  }, [isProfileEditorOpen, setIsProfileEditorOpen]);

  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const KUNDALI_CATEGORIES = useMemo(() => [
    {
      titleHi: '🔭 मुख्य अवलोकन व चक्र',
      titleEn: 'Core Overview & Charts',
      tabs: ['overview', 'charts', 'orrery'] as KundaliSubViewId[],
    },
    {
      titleHi: '⏳ गोचर, दशा व जीवन चक्र',
      titleEn: 'Gochar, Dasha & Life',
      tabs: ['gochar-dasha', 'dasha-psychology', 'varshaphal-prashna', 'life-events'] as KundaliSubViewId[],
    },
    {
      titleHi: '💎 योग, मिलान व आचार्य',
      titleEn: 'Remedies, Milan & Acharya',
      tabs: ['yogas-doshas', 'compatibility', 'gemstones-remedies', 'baby-names', 'acharya-qa'] as KundaliSubViewId[],
    },
  ], []);

  const subTabMap = useMemo(() => new Map(SUB_TABS.map((t) => [t.id, t])), []);

  const activeMeta = KUNDALI_SUB_I18N[subView];
  const activeLabel = pickLang(languageMode, activeMeta.hi, activeMeta.en, activeMeta.hinglish);

  const formatMemberOption = (member: { id: string; name: string; relationHi: string; isDefault?: boolean }) => {
    const displayName =
      member.id === 'profile-self' && member.isDefault && user?.displayName
        ? user.displayName
        : member.name;
    return member.relationHi ? `${displayName} · ${member.relationHi}` : displayName;
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Sticky Top Kundali Profile & Partner Bar (Always on TOP for every Kundali feature) */}
      <section
        aria-label={isEn ? 'Family Kundali Vault Selector' : 'पारिवारिक कुंडली कोष'}
        className="sticky top-14 md:top-16 z-20 -mx-1 px-3.5 py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            <span className="font-body text-label-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider whitespace-nowrap">
              {isEn ? 'Family Kundali Vault' : 'पारिवारिक कुंडली कोष'}
            </span>

            {/* Dropdown 1: Primary User (defaults to logged-in / active primary user) */}
            <label className="flex items-center gap-1.5 min-w-[175px] flex-1 sm:flex-initial">
              <span className="sr-only">
                {isEn ? 'Primary User' : 'प्राथमिक कुंडली'}
              </span>
              <select
                value={activeProfileId}
                onChange={(e) => selectFamilyProfile(e.target.value)}
                aria-label={isEn ? 'Primary User' : 'प्राथमिक कुंडली'}
                className="w-full sm:w-52 px-3 py-1.5 rounded-lg border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm font-medium text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              >
                {savedProfiles.map((member) => (
                  <option key={member.id} value={member.id}>
                    {formatMemberOption(member)}
                  </option>
                ))}
              </select>
            </label>

            {/* Dropdown 2: Partner (blank "Select Partner" by default) */}
            <label className="flex items-center gap-1.5 min-w-[175px] flex-1 sm:flex-initial">
              <span className="sr-only">
                {isEn ? 'Select Partner' : 'साथी चुनें'}
              </span>
              <select
                value={selectedPartnerId}
                onChange={(e) => selectPartnerProfile(e.target.value)}
                aria-label={isEn ? 'Select Partner' : 'साथी चुनें'}
                className="w-full sm:w-52 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              >
                <option value="">
                  {isEn ? 'Select Partner' : 'साथी चुनें'}
                </option>
                {savedProfiles.map((member) => (
                  <option key={member.id} value={member.id}>
                    {formatMemberOption(member)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Single Plus Button with Hover Tooltip: Janmkundali Add */}
          <div className="relative group shrink-0">
            <button
              type="button"
              onClick={() =>
                openUnifiedModal(subView === 'compatibility' ? 'matchmaking' : 'single')
              }
              title={isEn ? 'Janmkundali Add' : 'जन्मकुंडली जोड़ें'}
              aria-label={isEn ? 'Janmkundali Add' : 'जन्मकुंडली जोड़ें'}
              className="w-9 h-9 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-xs hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                add
              </span>
            </button>
            <span
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 px-2.5 py-1 rounded-md bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-surface text-[11px] font-medium whitespace-nowrap shadow-md z-30"
            >
              {isEn ? 'Janmkundali Add' : 'जन्मकुंडली जोड़ें'}
            </span>
          </div>
        </div>
      </section>

      {/* Breadcrumb + Underline Sub-View Tabs */}
      <section className="flex flex-col gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <nav
            aria-label="Kundali Breadcrumb"
            className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            <span className="font-body text-label-sm">
              {isEn ? 'Kundali' : 'कुंडली'}
            </span>
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              chevron_right
            </span>
            <span className="font-body text-label-sm text-light-primary dark:text-dark-primary">
              {activeLabel}
            </span>
          </nav>

          <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {kundali.name || (isEn ? 'Native' : 'जातक')} ·{' '}
            {isEn
              ? `${RASHI_SHORT_EN[kundali.lagnaRashiIndex]} Lagna`
              : `${kundali.lagnaRashiNameHi} लग्न`}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pb-2">
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Kundali Sub-Views"
          >
            {SUB_TABS.map((tab) => {
              const isActive = subView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSubView(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-semibold'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  {isEn ? tab.shortEn : tab.shortHi}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsCategoryMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0"
            title="श्रेणियाँ देखें"
          >
            <span className="material-symbols-outlined text-[16px]">
              {isCategoryMenuOpen ? 'expand_less' : 'grid_view'}
            </span>
            <span>{isEn ? (isCategoryMenuOpen ? 'Hide Menu' : 'Categories') : (isCategoryMenuOpen ? 'मेनू छुपाएँ' : 'श्रेणियाँ')}</span>
          </button>
        </div>

        {/* Collapsible Categorized Grid Drawer */}
        {isCategoryMenuOpen && (
          <div className="p-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
            {KUNDALI_CATEGORIES.map((cat: { titleHi: string; titleEn: string; tabs: KundaliSubViewId[] }, idx: number) => (
              <div key={idx} className="flex flex-col gap-2">
                <h3 className="text-xs font-bold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
                  {isEn ? cat.titleEn : cat.titleHi}
                </h3>
                <div className="flex flex-col gap-1">
                  {cat.tabs.map((tid: KundaliSubViewId) => {
                    const tabObj = subTabMap.get(tid);
                    if (!tabObj) return null;
                    const isActive = subView === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => {
                          setSubView(tid);
                          setIsCategoryMenuOpen(false);
                        }}
                        className={`text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                          isActive
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                            : 'hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        <span>{isEn ? tabObj.shortEn : tabObj.shortHi}</span>
                        {isActive && <span className="material-symbols-outlined text-[14px]">check</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Sub-View */}
      {subView === 'overview' && (
        <KundaliOverviewView onNavigateSubView={setSubView} />
      )}
      {subView === 'charts' && <PersonalChartsView />}
      {subView === 'gochar-dasha' && (
        <GocharDashaView key="gochar-dasha" selectedDate={selectedDate} initialSection="dasha-gochar" />
      )}
      {subView === 'varshaphal-prashna' && (
        <GocharDashaView key="varshaphal-prashna" selectedDate={selectedDate} initialSection="varshaphal-prashna" />
      )}
      {subView === 'life-events' && (
        <GocharDashaView key="life-events" selectedDate={selectedDate} initialSection="life-events" />
      )}
      {subView === 'yogas-doshas' && (
        <YogasDoshasRemediesView key="yogas-doshas" initialMode="yogas-doshas" />
      )}
      {subView === 'baby-names' && (
        <YogasDoshasRemediesView key="baby-names" initialMode="baby-names" />
      )}
      {subView === 'compatibility' && (
        <GunaMilanView
          selectedDate={selectedDate}
          onOpenShareCard={onOpenGunaMilanShare}
          onOpenAddPartnerModal={() => openUnifiedModal('matchmaking')}
        />
      )}
      {subView === 'orrery' && (
        <LiveOrreryTransitView panchang={panchang} selectedDate={selectedDate} />
      )}
      {subView === 'dasha-psychology' && <AiDashaPsychologyView />}
      {subView === 'gemstones-remedies' && <GemstoneRemedyView />}
      {subView === 'acharya-qa' && (
        <AcharyaQaView panchang={panchang} />
      )}

      {/* Single Unified Popup for Single User Add, Matchmaking Partner Add & Edit */}
      <KundaliAddModal
        isOpen={isAddModalOpen}
        initialMode={addModalMode}
        languageMode={languageMode}
        onClose={() => setIsAddModalOpen(false)}
        onJumpToMatchmaking={() => setSubView('compatibility')}
      />
    </div>
  );
};
