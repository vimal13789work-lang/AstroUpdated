import React, { useEffect, useMemo, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { KUNDALI_SUB_I18N, pickLang, type AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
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
import { KundaliGocharTimingView } from './KundaliGocharTimingView';
import { KundaliAddModal, type KundaliModalMode } from './KundaliAddModal';
import { KundaliPrintSheetModal } from './KundaliPrintSheetModal';
import { KundaliDeepExplorerSuite } from './KundaliDeepExplorerSuite';
import { LalKitabMasterStudio } from './LalKitabMasterStudio';
import { downloadCompleteJanamPatrikaPdf } from '../../lib/janamPatrikaPdfExporter';
import { downloadKundaliStrengthPdf } from '../../lib/kundaliStrengthPdfExporter';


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
  { id: 'lal-kitab', shortEn: 'Lal Kitab Studio', shortHi: 'लाल किताब स्टूडियो', icon: 'menu_book' },
  { id: 'timing-muhurat', shortEn: 'Timing Navigator', shortHi: 'मुहूर्त व गोचर निर्णय', icon: 'alarm_on' },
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
    transitKundali,
    doshReport,
    yogasReport,
    dasha,
    ashtakavargaReport,
    savedProfiles,
    activeProfileId,
    selectedPartnerId,
    selectFamilyProfile,
    selectPartnerProfile,
    isProfileEditorOpen,
    setIsProfileEditorOpen,
    birthCity,
  } = useUserProfile();
  const { isPageFullscreen } = useAppSettings();
  const { user } = useCloudSync();
  const isEn = languageMode === 'en';

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<KundaliModalMode>('single');
  const [isPrintSheetOpen, setIsPrintSheetOpen] = useState(false);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);

  const openUnifiedModal = (mode: KundaliModalMode) => {
    setAddModalMode(mode);
    setIsAddModalOpen(true);
  };

  const handleExportPatrikaPdf = async () => {
    if (pdfExporting) return;
    setPdfExporting(true);
    setPdfStatus(
      pickLang(
        languageMode,
        'जन्म पत्रिका PDF तैयार हो रही है…',
        'Preparing Janam Patrika PDF…',
        'Janam Patrika PDF ready ho rahi hai…'
      )
    );
    try {
      const result = await downloadCompleteJanamPatrikaPdf({
        kundali,
        chartStyle: 'north',
        doshReport,
        yogasReport,
        dasha,
        ashtakavarga: ashtakavargaReport,
        onProgress: (cur, total, labelHi) => {
          setPdfStatus(
            isEn ? `Page ${cur}/${total}…` : `पृष्ठ ${cur}/${total}: ${labelHi}`
          );
        },
      });
      setPdfStatus(
        isEn
          ? `Downloaded ${result.pageCount}-page Patrika (${result.filename})`
          : `${result.pageCount}-पृष्ठ जन्म पत्रिका डाउनलोड हुई`
      );
      window.setTimeout(() => setPdfStatus(null), 5000);
    } catch {
      setPdfStatus(isEn ? 'Could not generate Patrika PDF.' : 'PDF निर्माण में त्रुटि आई।');
    } finally {
      setPdfExporting(false);
    }
  };

  const handleExportRemediesPdf = async () => {
    if (pdfExporting) return;
    setPdfExporting(true);
    setPdfStatus(
      isEn
        ? 'Preparing Multi-Page Remedial & Lal Kitab Dossier PDF…'
        : 'उपाय, रत्न एवं लाल किताब रिपोर्ट तैयार हो रही है…'
    );
    try {
      const result = await downloadKundaliStrengthPdf({
        kundali,
        transitKundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
        chartStyle: 'north',
        isEn,
        selectedDate,
        selectedPages: ['precautionsGemsUpaay', 'lalKitab', 'dashaTransitions'],
        onProgress: (cur, total, label) => {
          setPdfStatus(
            isEn ? `Page ${cur}/${total}: ${label}` : `पृष्ठ ${cur}/${total}: ${label}`
          );
        },
      });
      setPdfStatus(
        isEn
          ? `Downloaded ${result.pageCount}-page Remedial Dossier (${result.filename})`
          : `${result.pageCount}-पृष्ठ उपाय व लाल किताब रिपोर्ट डाउनलोड हुई`
      );
      window.setTimeout(() => setPdfStatus(null), 5000);
    } catch {
      setPdfStatus(isEn ? 'Could not generate Remedial PDF.' : 'उपाय PDF निर्माण में त्रुटि आई।');
    } finally {
      setPdfExporting(false);
    }
  };

  // Honor external requests to open the profile editor (e.g. from HomeDashboard / Panchang)
  useEffect(() => {
    if (isProfileEditorOpen) {
      setAddModalMode('edit');
      setIsAddModalOpen(true);
      setIsProfileEditorOpen(false);
    }
  }, [isProfileEditorOpen, setIsProfileEditorOpen]);

  const KUNDALI_CATEGORIES = useMemo(
    () => [
      {
        id: 'core' as const,
        titleHi: 'मुख्य व चक्र',
        titleEn: 'Charts & 3D',
        icon: 'grid_view',
        tabs: ['overview', 'charts', 'orrery', 'family-pulse'] as KundaliSubViewId[],
      },
      {
        id: 'time' as const,
        titleHi: 'गोचर व दशा',
        titleEn: 'Dasha & Gochar',
        icon: 'timeline',
        tabs: [
          'timing-muhurat',
          'gochar-dasha',
          'dasha-calendar',
          'dasha-tree',
          'dasha-psychology',
          'varshaphal-prashna',
          'life-events',
          'rectification',
        ] as KundaliSubViewId[],
      },
      {
        id: 'remedies' as const,
        titleHi: 'योग, मिलान व उपाय',
        titleEn: 'Milan & Remedies',
        icon: 'verified',
        tabs: [
          'lal-kitab',
          'yogas-doshas',
          'compatibility',
          'gemstones-remedies',
          'rashi-psychology',
          'baby-names',
          'learn-chart',
          'acharya-qa',
        ] as KundaliSubViewId[],
      },
    ],
    []
  );

  const [activeCategoryId, setActiveCategoryId] = useState<'core' | 'time' | 'remedies'>(() => {
    if (
      [
        'timing-muhurat',
        'gochar-dasha',
        'dasha-calendar',
        'dasha-tree',
        'dasha-psychology',
        'varshaphal-prashna',
        'life-events',
        'rectification',
      ].includes(controlledSubView ?? 'overview')
    ) {
      return 'time';
    }
    if (
      [
        'lal-kitab',
        'yogas-doshas',
        'compatibility',
        'gemstones-remedies',
        'rashi-psychology',
        'baby-names',
        'learn-chart',
        'acharya-qa',
      ].includes(controlledSubView ?? 'overview')
    ) {
      return 'remedies';
    }
    return 'core';
  });

  useEffect(() => {
    const match = KUNDALI_CATEGORIES.find((cat) => cat.tabs.includes(subView));
    if (match) {
      setActiveCategoryId(match.id);
    }
  }, [subView, KUNDALI_CATEGORIES]);

  const [subViewQuery, setSubViewQuery] = useState('');

  const subTabMap = useMemo(() => new Map(SUB_TABS.map((t) => [t.id, t])), []);
  const activeCategoryTabs = useMemo(() => {
    const cat = KUNDALI_CATEGORIES.find((c) => c.id === activeCategoryId) ?? KUNDALI_CATEGORIES[0];
    return cat.tabs.map((id) => subTabMap.get(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [KUNDALI_CATEGORIES, activeCategoryId, subTabMap]);

  const normalizedSubQuery = subViewQuery.trim().toLowerCase();
  const displayedSubTabs = useMemo(() => {
    if (!normalizedSubQuery) return activeCategoryTabs;
    return SUB_TABS.filter(
      (t) =>
        t.shortEn.toLowerCase().includes(normalizedSubQuery) ||
        t.shortHi.toLowerCase().includes(normalizedSubQuery) ||
        t.id.toLowerCase().includes(normalizedSubQuery)
    );
  }, [activeCategoryTabs, normalizedSubQuery]);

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
      {/* Top Kundali Profile & Partner Bar (Sticky only on desktop so mobile stays spacious) */}
      <section
        aria-label={isEn ? 'Family Kundali Vault Selector' : 'पारिवारिक कुंडली कोष'}
        className={`md:sticky ${
          isPageFullscreen
            ? 'md:top-14 -mx-2.5 sm:-mx-4 lg:-mx-6 px-2.5 sm:px-4 lg:px-6'
            : 'md:top-16 -mx-4 lg:-mx-6 px-4 lg:px-6'
        } z-25 bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant shadow-2xs py-2.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <span className="font-body text-label-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider whitespace-nowrap">
              {isEn ? 'Family Vault' : 'कुंडली कोष'}
            </span>

            {/* Dropdown 1: Primary User (defaults to logged-in / active primary user) */}
            <label className="flex items-center gap-1.5 min-w-[125px] sm:min-w-[155px] flex-1 sm:flex-initial">
              <span className="sr-only">
                {isEn ? 'Primary User' : 'प्राथमिक कुंडली'}
              </span>
              <select
                value={activeProfileId}
                onChange={(e) => selectFamilyProfile(e.target.value)}
                aria-label={isEn ? 'Primary User' : 'प्राथमिक कुंडली'}
                className="w-full sm:w-48 min-h-[38px] sm:min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-light-primary/40 dark:border-dark-primary/40 bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm font-medium text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              >
                {savedProfiles.map((member) => (
                  <option key={member.id} value={member.id}>
                    {formatMemberOption(member)}
                  </option>
                ))}
              </select>
            </label>

            {/* 1-Click Swap Primary <-> Partner Button */}
            {selectedPartnerId && selectedPartnerId !== activeProfileId && (
              <button
                type="button"
                onClick={() => {
                  const prevPrimary = activeProfileId;
                  const prevPartner = selectedPartnerId;
                  selectFamilyProfile(prevPartner);
                  selectPartnerProfile(prevPrimary);
                }}
                title={isEn ? 'Swap Primary & Partner Charts' : 'प्राथमिक व साथी कुंडली आपस में बदलें'}
                aria-label={isEn ? 'Swap Primary & Partner Charts' : 'प्राथमिक व साथी कुंडली बदलें'}
                className="w-9 h-9 sm:w-8 sm:h-8 rounded-lg border border-indigo-300/80 dark:border-indigo-700/80 bg-white dark:bg-dark-surface-container text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center justify-center shrink-0 transition-colors"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  swap_horiz
                </span>
              </button>
            )}

            {/* Dropdown 2: Partner (blank "Select Partner" by default) */}
            <label className="flex items-center gap-1.5 min-w-[125px] sm:min-w-[145px] flex-1 sm:flex-initial">
              <span className="sr-only">
                {isEn ? 'Select Partner' : 'साथी चुनें'}
              </span>
              <select
                value={selectedPartnerId}
                onChange={(e) => selectPartnerProfile(e.target.value)}
                aria-label={isEn ? 'Select Partner' : 'साथी चुनें'}
                className="w-full sm:w-44 min-h-[38px] sm:min-h-[34px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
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

          {/* Action Buttons Group (Plus Add + Real Patrika PDF Export) */}
          <div className="flex items-center gap-2 shrink-0">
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
                className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 px-2.5 py-1 rounded-md bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-surface text-[11px] font-medium whitespace-nowrap shadow-md z-30"
              >
                {isEn ? 'Janmkundali Add' : 'जन्मकुंडली जोड़ें'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsPrintSheetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary whitespace-nowrap shrink-0 shadow-2xs"
              title={
                isEn
                  ? 'Open complete 10-page Kundali Summary Report (Charts, Shadbala, Varga, Jaimini, Dasha, Yogas, Doshas, Life Events, Gemstones & Lal Kitab) for Print & PDF'
                  : '१०-पृष्ठ संपूर्ण कुंडली विश्लेषण रिपोर्ट (चक्र, षड्बल, वर्ग, जैमिनी, दशा, योग, दोष, जीवन मोड़, रत्न व लाल किताब) प्रिंट / PDF खोलें'
              }
            >
              <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                print
              </span>
              <span>{isEn ? 'Full 10-Page Print & PDF' : '१०-पृष्ठ संपूर्ण रिपोर्ट'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPatrikaPdf}
              disabled={pdfExporting}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-primary whitespace-nowrap shrink-0 shadow-2xs disabled:opacity-60"
              title={isEn ? 'Download 7-Chapter Traditional Janam Patrika PDF' : '७-अध्याय पारंपरिक जन्म पत्रिका PDF डाउनलोड करें'}
            >
              <span className="material-symbols-outlined text-[16px] text-rose-600" aria-hidden="true">
                {pdfExporting ? 'hourglass_top' : 'picture_as_pdf'}
              </span>
              <span>
                {pdfExporting
                  ? isEn
                    ? 'Exporting…'
                    : 'बन रहा है…'
                  : isEn
                    ? 'Patrika PDF'
                    : 'पत्रिका PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportRemediesPdf}
              disabled={pdfExporting}
              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] py-1.5 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/20 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:border-amber-500 whitespace-nowrap shrink-0 shadow-2xs disabled:opacity-60"
              title={
                isEn
                  ? 'Download Complete Multi-Page Remedial Report PDF (Gemstones, Charity & Lal Kitab Precautions)'
                  : 'संपूर्ण उपाय रिपोर्ट PDF (रत्न परामर्श, दान संहिता व लाल किताब सावधानियाँ) डाउनलोड करें'
              }
            >
              <span className="material-symbols-outlined text-[16px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                diamond
              </span>
              <span>
                {pdfExporting
                  ? isEn
                    ? 'Exporting…'
                    : 'बन रहा है…'
                  : isEn
                    ? 'Remedies PDF'
                    : 'उपाय PDF'}
              </span>
            </button>
          </div>
        </div>

        {pdfStatus && (
          <p className="mt-1.5 text-xs font-medium text-light-primary dark:text-dark-primary">
            {pdfStatus}
          </p>
        )}
      </section>

      {/* Structured 3-Category Selector + Single-Row Scrollable Sub-View Strip */}
      <section className="flex flex-col gap-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={isEn ? 'Kundali Section Categories' : 'कुंडली विभाग'}
            className="inline-flex max-w-full items-center p-1 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container gap-1 overflow-x-auto no-scrollbar"
          >
            {KUNDALI_CATEGORIES.map((cat) => {
              const isSelectedCat = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategoryId(cat.id);
                    if (!cat.tabs.includes(subView)) {
                      setSubView(cat.tabs[0]);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    isSelectedCat
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <span>{isEn ? cat.titleEn : cat.titleHi}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            {/* Cross-category quick search across all 18 Kundali tools */}
            <div className="relative flex items-center flex-1 min-w-[140px] sm:flex-initial">
              <span
                className="material-symbols-outlined text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={subViewQuery}
                onChange={(e) => setSubViewQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && subViewQuery) {
                    setSubViewQuery('');
                  }
                }}
                placeholder={isEn ? 'Find tool…' : 'टूल खोजें…'}
                aria-label={isEn ? 'Find Kundali tool across all categories' : 'सभी कुंडली विभाग खोजें'}
                className="w-full sm:w-44 min-h-[38px] sm:min-h-[32px] pl-8 pr-7 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              {subViewQuery && (
                <button
                  type="button"
                  onClick={() => setSubViewQuery('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-1.5 w-6 h-6 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>

            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hidden md:inline">
              {activeLabel}
            </span>
            <div className="inline-flex items-center gap-1 shrink-0">
              {(() => {
                const idx = SUB_TABS.findIndex((t) => t.id === subView);
                const prevTab = idx > 0 ? SUB_TABS[idx - 1] : SUB_TABS[SUB_TABS.length - 1];
                const nextTab = idx >= 0 && idx < SUB_TABS.length - 1 ? SUB_TABS[idx + 1] : SUB_TABS[0];
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setSubView(prevTab.id)}
                      title={isEn ? `Previous: ${prevTab.shortEn}` : `पिछला: ${prevTab.shortHi}`}
                      aria-label={isEn ? 'Previous Kundali section' : 'पिछला कुंडली विभाग'}
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-indigo-500 flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_left
                      </span>
                    </button>
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
                      {idx + 1}/{SUB_TABS.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubView(nextTab.id)}
                      title={isEn ? `Next: ${nextTab.shortEn}` : `अगला: ${nextTab.shortHi}`}
                      aria-label={isEn ? 'Next Kundali section' : 'अगला कुंडली विभाग'}
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-indigo-500 flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
          role="tablist"
          aria-label="Kundali Sub-Views"
        >
          {displayedSubTabs.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant py-1">
              <span>
                {isEn
                  ? `No Kundali tools matched "${subViewQuery}".`
                  : `"${subViewQuery}" से कोई विभाग नहीं मिला।`}
              </span>
              <button
                type="button"
                onClick={() => setSubViewQuery('')}
                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline whitespace-nowrap"
              >
                {isEn ? 'Reset' : 'रीसेट करें'}
              </button>
            </div>
          ) : (
            displayedSubTabs.map((tab) => {
              const isActive = subView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSubView(tab.id);
                    if (normalizedSubQuery) {
                      setSubViewQuery('');
                    }
                  }}
                  className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm font-bold'
                      : 'border border-indigo-200/70 dark:border-indigo-800/60 bg-white/85 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[15px] ${
                      isActive ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                    aria-hidden="true"
                  >
                    {tab.icon}
                  </span>
                  <span>{isEn ? tab.shortEn : tab.shortHi}</span>
                </button>
              );
            })
          )}
        </div>
      </section>



      {/* Active Sub-View */}
      {subView === 'overview' && (
        <div className="flex flex-col gap-6">
          <KundaliOverviewView onNavigateSubView={setSubView} />
          <KundaliDeepExplorerSuite />
        </div>
      )}
      {subView === 'timing-muhurat' && (
        <KundaliGocharTimingView
          kundali={kundali}
          panchang={panchang}
          selectedDate={selectedDate}
          city={birthCity}
          languageMode={languageMode}
          onSelectDate={onSelectDate}
        />
      )}
      {subView === 'charts' && (
        <div className="flex flex-col gap-6">
          <PersonalChartsView />
          <KundaliDeepExplorerSuite />
        </div>
      )}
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
      {subView === 'lal-kitab' && <LalKitabMasterStudio />}

      {/* Single Unified Popup for Single User Add, Matchmaking Partner Add & Edit */}
      <KundaliAddModal
        isOpen={isAddModalOpen}
        initialMode={addModalMode}
        languageMode={languageMode}
        onClose={() => setIsAddModalOpen(false)}
        onJumpToMatchmaking={() => setSubView('compatibility')}
      />

      {/* Formatted 2-Page A4 Birth Chart & Planetary Strength Print / PDF Sheet */}
      <KundaliPrintSheetModal
        isOpen={isPrintSheetOpen}
        onClose={() => setIsPrintSheetOpen(false)}
      />
    </div>
  );
};
