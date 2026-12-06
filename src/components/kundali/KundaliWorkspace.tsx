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
import { RashiPsychologyView } from './RashiPsychologyView';
import { GemstoneRemedyView } from './GemstoneRemedyView';
import { D3DashaCollapsibleTree } from './D3DashaCollapsibleTree';
import { FamilyCollectivePulseView } from './FamilyCollectivePulseView';
import { LearnFromChartView } from './LearnFromChartView';
import { BirthTimeRectificationView } from './BirthTimeRectificationView';
import { DashaCalendarView } from './DashaCalendarView';
import { KundaliAddModal, type KundaliModalMode } from './KundaliAddModal';
import { RASHI_SHORT_EN } from './KundaliChartVisuals';


interface KundaliWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  languageMode: AppLanguageMode;
  subView?: KundaliSubViewId;
  onChangeSubView?: (subView: KundaliSubViewId) => void;
  onOpenGunaMilanShare?: () => void;
}

const SUB_TABS: { id: KundaliSubViewId; shortEn: string; shortHi: string; icon: string }[] = [
  { id: 'overview', shortEn: 'Overview', shortHi: 'अवलोकन', icon: 'visibility' },
  { id: 'charts', shortEn: 'Charts (D1/D9)', shortHi: 'चक्र (D1/D9)', icon: 'grid_view' },
  { id: 'gochar-dasha', shortEn: 'Gochar & Dasha', shortHi: 'गोचर व दशा', icon: 'timeline' },
  { id: 'dasha-calendar', shortEn: 'Dasha Calendar', shortHi: 'दशा कैलेंडर', icon: 'calendar_month' },
  { id: 'orrery', shortEn: '3D Observatory', shortHi: '३D वेधशाला', icon: 'public' },
  { id: 'dasha-psychology', shortEn: 'AI Dasha Psychology', shortHi: 'AI दशा मनोविज्ञान', icon: 'psychology' },
  { id: 'varshaphal-prashna', shortEn: 'Varshaphal & Prashna', shortHi: 'वर्षफल व प्रश्न', icon: 'event' },
  { id: 'life-events', shortEn: 'Life Events', shortHi: 'जीवन चक्र', icon: 'all_inclusive' },
  { id: 'yogas-doshas', shortEn: 'Yogas & Doshas', shortHi: 'योग, दोष व उपाय', icon: 'verified' },
  { id: 'compatibility', shortEn: 'Guna Milan (36)', shortHi: 'कुंडली मिलान', icon: 'favorite' },
  { id: 'gemstones-remedies', shortEn: 'Gemstones & Remedies', shortHi: 'रत्न व उपाय', icon: 'diamond' },
  { id: 'baby-names', shortEn: 'Baby Names', shortHi: 'नामकरण', icon: 'child_care' },
  { id: 'rashi-psychology', shortEn: 'Rashi Psychology', shortHi: 'राशि मनोविज्ञान', icon: 'hive' },
  { id: 'dasha-tree', shortEn: 'Dasha Tree', shortHi: 'दशा वृक्ष', icon: 'account_tree' },
  { id: 'family-pulse', shortEn: 'Family Pulse', shortHi: 'पारिवारिक समूह', icon: 'groups' },
  { id: 'learn-chart', shortEn: 'Learn Chart', shortHi: 'स्व-कुंडली पाठशाला', icon: 'school' },
  { id: 'rectification', shortEn: 'Time Rectify', shortHi: 'जन्म-समय शुद्धि', icon: 'update' },
  { id: 'acharya-qa', shortEn: 'Acharya Q&A', shortHi: 'आचार्य Q&A', icon: 'support_agent' },
];

export const KundaliWorkspace: React.FC<KundaliWorkspaceProps> = ({
  panchang,
  selectedDate,
  onSelectDate,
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

  const [orreryInitialMode, setOrreryInitialMode] = useState<'natal' | 'sky' | 'synastry' | undefined>(undefined);

  const setSubView = (next: KundaliSubViewId) => {
    if (next !== 'orrery') {
      setOrreryInitialMode(undefined);
    }
    setInternalSubView(next);
    onChangeSubView?.(next);
  };

  const open3DSynastry = () => {
    setOrreryInitialMode('synastry');
    setInternalSubView('orrery');
    onChangeSubView?.('orrery');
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
      tabs: ['overview', 'charts', 'orrery', 'family-pulse'] as KundaliSubViewId[],
    },
    {
      titleHi: '⏳ गोचर, दशा व समय शुद्धि',
      titleEn: 'Gochar, Dasha & Time',
      tabs: ['gochar-dasha', 'dasha-calendar', 'dasha-psychology', 'varshaphal-prashna', 'life-events', 'rectification'] as KundaliSubViewId[],
    },
    {
      titleHi: '💎 योग, मिलान व आचार्य',
      titleEn: 'Remedies, Milan & Study',
      tabs: ['yogas-doshas', 'compatibility', 'gemstones-remedies', 'baby-names', 'learn-chart', 'acharya-qa'] as KundaliSubViewId[],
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
        className="sticky top-14 md:top-16 z-25 bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant shadow-2xs px-4 lg:px-6 py-2.5 -mx-4 lg:-mx-6"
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

          {/* Action Buttons Group (Plus Add + PDF Export) */}
          <div className="flex items-center gap-2 shrink-0">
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

            {/* Janm Patrika PDF Export Button */}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary whitespace-nowrap shrink-0 shadow-2xs"
              title={isEn ? 'Janm Patrika PDF' : 'जन्म पत्रिका PDF'}
            >
              <span className="material-symbols-outlined text-[16px] text-rose-600" aria-hidden="true">
                picture_as_pdf
              </span>
              <span>{isEn ? 'Patrika PDF' : 'जन्म पत्रिका PDF'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Breadcrumb + Underline Sub-View Tabs */}
      <section className="flex flex-col gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-2">
        <div
          className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 py-1"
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
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25 font-bold scale-[1.02]'
                    : 'border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                }`}
              >
                <span className={`material-symbols-outlined text-[15px] ${isActive ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} aria-hidden="true">
                  {tab.icon}
                </span>
                <span>{isEn ? tab.shortEn : tab.shortHi}</span>
              </button>
            );
          })}
        </div>
      </section>



      {/* Active Sub-View */}
      {subView === 'overview' && (
        <KundaliOverviewView onNavigateSubView={setSubView} />
      )}
      {subView === 'charts' && <PersonalChartsView />}
      {subView === 'gochar-dasha' && (
        <GocharDashaView
          key="gochar-dasha"
          selectedDate={selectedDate}
          initialSection="dasha-gochar"
          onOpenDashaCalendar={() => setSubView('dasha-calendar')}
        />
      )}
      {subView === 'dasha-calendar' && <DashaCalendarView selectedDate={selectedDate} />}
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
          onOpen3DSynastry={open3DSynastry}
        />
      )}
      {subView === 'orrery' && (
        <LiveOrreryTransitView
          panchang={panchang}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
          initialMode={orreryInitialMode}
        />
      )}
      {subView === 'dasha-psychology' && <AiDashaPsychologyView />}
      {subView === 'rashi-psychology' && <RashiPsychologyView languageMode={languageMode} />}
      {subView === 'dasha-tree' && <D3DashaCollapsibleTree languageMode={languageMode} />}
      {subView === 'gemstones-remedies' && <GemstoneRemedyView />}
      {subView === 'family-pulse' && (
        <FamilyCollectivePulseView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
          onNavigateSubView={setSubView}
          onOpenAddMember={() => openUnifiedModal('single')}
          onOpen3DSynastry={open3DSynastry}
        />
      )}
      {subView === 'learn-chart' && (
        <LearnFromChartView panchang={panchang} languageMode={languageMode} />
      )}
      {subView === 'rectification' && (
        <BirthTimeRectificationView
          selectedDate={selectedDate}
          languageMode={languageMode}
        />
      )}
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
