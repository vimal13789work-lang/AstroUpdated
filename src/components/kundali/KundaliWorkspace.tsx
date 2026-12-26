import { isHidden, isKundaliViewHidden } from '../../data/unverifiedFeatures';
import { plainShareLines } from '../../lib/plainReading';
import { buildComprehensiveDashaAnalysis } from '../../lib/vedicDashaPsychology';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { KUNDALI_SUB_I18N, pickLang, type AppLanguageMode } from '../../lib/i18n';
import type { KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useCloudSync } from '../../context/CloudSyncContext';
import { useToast } from '../../context/ToastContext';
import {
  loadPinnedTools,
  togglePinnedTool,
  triggerHaptic,
} from '../../lib/uxEnhancements';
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
import { MotionSubTabBar } from '../ui';


interface KundaliWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  languageMode: AppLanguageMode;
  subView?: KundaliSubViewId;
  onChangeSubView?: (subView: KundaliSubViewId) => void;
  onOpenGunaMilanShare?: () => void;
}

const SUB_TABS: { id: KundaliSubViewId; shortEn: string; shortHi: string; icon: string }[] = ([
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
] as { id: KundaliSubViewId; shortEn: string; shortHi: string; icon: string }[]).filter((t) => !isKundaliViewHidden(t.id));

type KundaliGroupId = 'core' | 'time' | 'remedies' | 'learn';

/** 4 simple groups for the 20 Kundali tools (shown as group buttons, then tools inside). */
const KUNDALI_GROUPS: {
  id: KundaliGroupId;
  titleHi: string;
  titleEn: string;
  icon: string;
  tabs: KundaliSubViewId[];
}[] = ([
  {
    id: 'core',
    titleHi: 'मेरी कुंडली',
    titleEn: 'My Kundali',
    icon: 'grid_view',
    tabs: ['overview', 'charts', 'lal-kitab', 'yogas-doshas', 'family-pulse'],
  },
  {
    id: 'time',
    titleHi: 'दशा व समय',
    titleEn: 'Dasha & Timing',
    icon: 'timeline',
    tabs: [
      'gochar-dasha',
      'timing-muhurat',
      'varshaphal-prashna',
      'dasha-calendar',
      'life-events',
      'dasha-tree',
      'dasha-psychology',
    ],
  },
  {
    id: 'remedies',
    titleHi: 'मिलान व उपाय',
    titleEn: 'Matching & Remedies',
    icon: 'verified',
    tabs: ['compatibility', 'gemstones-remedies', 'baby-names'],
  },
  {
    id: 'learn',
    titleHi: 'पूछें व सीखें',
    titleEn: 'Ask & Learn',
    icon: 'school',
    tabs: ['acharya-qa', 'learn-chart', 'rashi-psychology', 'orrery', 'rectification'],
  },
] as { id: KundaliGroupId; titleHi: string; titleEn: string; icon: string; tabs: KundaliSubViewId[] }[]).map((g) => ({
  ...g,
  tabs: g.tabs.filter((t) => !isKundaliViewHidden(t)),
}));

/** Tools hidden in Simple mode (still reachable via search, "show more", Expert mode or direct link). */
const KUNDALI_EXPERT_TOOLS = new Set<KundaliSubViewId>([
  'family-pulse',
  'dasha-calendar',
  'life-events',
  'dasha-tree',
  'dasha-psychology',
  'rashi-psychology',
  'orrery',
  'rectification',
]);

function findKundaliGroup(id: KundaliSubViewId) {
  return KUNDALI_GROUPS.find((g) => g.tabs.includes(id)) ?? KUNDALI_GROUPS[0];
}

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
  const { isPageFullscreen, uiMode } = useAppSettings();
  const { user } = useCloudSync();
  const { showToast } = useToast();
  const isEn = languageMode === 'en';

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<KundaliModalMode>('single');
  const [isPrintSheetOpen, setIsPrintSheetOpen] = useState(false);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfStatus, setPdfStatus] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedTools('kundali'));

  useEffect(() => {
    if (!exportMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [exportMenuOpen]);

  const natalMoon = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon'),
    [kundali.planets]
  );

  const handleTogglePin = (id: KundaliSubViewId) => {
    const next = togglePinnedTool('kundali', id);
    setPinnedIds(next);
    triggerHaptic('light');
    showToast(
      next.includes(id)
        ? isEn
          ? 'Pinned to Kundali quick bar'
          : 'कुंडली त्वरित पट्टी में पिन किया गया'
        : isEn
          ? 'Removed from pinned tools'
          : 'पिन सूची से हटाया गया',
      'info'
    );
  };

  const handleCopyNatalSummary = async () => {
    const summary = [
      `AstroPI Janma Kundali Summary — ${kundali.name || 'Native'}`,
      `Birth: ${kundali.birthDateStr} · ${kundali.birthTimeStr} · ${birthCity.nameEn}`,
      `Lagna: ${kundali.lagnaRashiNameHi} (${kundali.lagnaDegreeInRashi.toFixed(1)}°)`,
      natalMoon ? `Moon Rashi: ${natalMoon.rashiNameHi} · Nakshatra: ${natalMoon.nakshatraNameHi}` : '',
      `Active Dasha: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi} / ${dasha.activePratyantardasha.planet.nameHi}`,
      `Active Yogas: ${yogasReport.yogas.length}`,
      ...plainShareLines(buildComprehensiveDashaAnalysis(dasha, kundali).plain, isEn),
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      triggerHaptic('success');
      showToast(isEn ? 'Natal chart summary copied!' : 'कुंडली सारांश कॉपी हो गया!', 'success');
      setExportMenuOpen(false);
    } catch {
      showToast(isEn ? 'Copy failed' : 'कॉपी विफल रहा', 'error');
    }
  };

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
        selectedDate,
        onProgress: (cur, total, labelHi) => {
          setPdfStatus(
            isEn ? `Page ${cur}/${total}…` : `पृष्ठ ${cur}/${total}: ${labelHi}`
          );
        },
      });
      const patrikaDone = isEn
        ? `Downloaded ${result.pageCount}-page Patrika (${result.filename})`
        : `${result.pageCount}-पृष्ठ जन्म पत्रिका डाउनलोड हुई`;
      setPdfStatus(patrikaDone);
      showToast(patrikaDone, 'success');
      scheduleClearPdfStatus();
    } catch {
      const err = isEn ? 'Could not generate Patrika PDF.' : 'PDF निर्माण में त्रुटि आई।';
      setPdfStatus(err);
      showToast(err, 'error');
    } finally {
      setPdfExporting(false);
    }
  };

  const pdfTimerRef = useRef<number | null>(null);
  const scheduleClearPdfStatus = () => {
    if (pdfTimerRef.current !== null) window.clearTimeout(pdfTimerRef.current);
    pdfTimerRef.current = window.setTimeout(() => {
      setPdfStatus(null);
      pdfTimerRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (pdfTimerRef.current !== null) window.clearTimeout(pdfTimerRef.current);
    };
  }, []);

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
      const remDone = isEn
        ? `Downloaded ${result.pageCount}-page Remedial Dossier (${result.filename})`
        : `${result.pageCount}-पृष्ठ उपाय व लाल किताब रिपोर्ट डाउनलोड हुई`;
      setPdfStatus(remDone);
      showToast(remDone, 'success');
      scheduleClearPdfStatus();
    } catch {
      const err = isEn ? 'Could not generate Remedial PDF.' : 'उपाय PDF निर्माण में त्रुटि आई।';
      setPdfStatus(err);
      showToast(err, 'error');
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

  const KUNDALI_CATEGORIES = KUNDALI_GROUPS;

  const [activeCategoryId, setActiveCategoryId] = useState<KundaliGroupId>(
    () => findKundaliGroup(controlledSubView ?? 'overview').id
  );

  useEffect(() => {
    setActiveCategoryId(findKundaliGroup(subView).id);
  }, [subView]);

  const [subViewQuery, setSubViewQuery] = useState('');

  const subTabMap = useMemo(() => new Map(SUB_TABS.map((t) => [t.id, t])), []);
  // Simple mode: only everyday tools per group; Expert mode (or "show all") lists everything.
  const [showAllTools, setShowAllTools] = useState(false);
  const isSimpleList = uiMode === 'simple' && !showAllTools;
  const activeCategoryTabs = useMemo(() => {
    const cat = KUNDALI_CATEGORIES.find((c) => c.id === activeCategoryId) ?? KUNDALI_CATEGORIES[0];
    const ids = isSimpleList
      ? cat.tabs.filter((id) => !KUNDALI_EXPERT_TOOLS.has(id) || id === subView)
      : cat.tabs;
    return ids.map((id) => subTabMap.get(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [KUNDALI_CATEGORIES, activeCategoryId, subTabMap, isSimpleList, subView]);
  const hiddenToolCount = useMemo(() => {
    if (!isSimpleList) return 0;
    const cat = KUNDALI_CATEGORIES.find((c) => c.id === activeCategoryId) ?? KUNDALI_CATEGORIES[0];
    return cat.tabs.filter((id) => KUNDALI_EXPERT_TOOLS.has(id) && id !== subView).length;
  }, [KUNDALI_CATEGORIES, activeCategoryId, isSimpleList, subView]);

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
        className={`md:sticky md:top-14 ${
          isPageFullscreen
            ? '-mx-2.5 sm:-mx-4 lg:-mx-6 px-2.5 sm:px-4 lg:px-6'
            : '-mx-3 sm:-mx-5 lg:-mx-6 px-3 sm:px-5 lg:px-6'
        } z-[25] bg-light-surface/92 dark:bg-dark-surface/92 backdrop-blur-xl border-b border-indigo-200/75 dark:border-indigo-800/50 shadow-xs py-2.5 print:hidden`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-100/80 dark:bg-indigo-950/60 font-body text-[11px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider whitespace-nowrap">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">auto_awesome</span>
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

            {/* 1-Click Edit Active Profile Button */}
            <button
              type="button"
              onClick={() => openUnifiedModal('edit')}
              title={isEn ? 'Edit active birth profile' : 'सक्रिय जन्म-विवरण संपादित करें'}
              aria-label={isEn ? 'Edit active birth profile' : 'सक्रिय जन्म-विवरण संपादित करें'}
              className="h-9 sm:h-[34px] px-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary text-xs font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
            >
              <span className="material-symbols-outlined text-[15px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                edit
              </span>
              <span className="hidden md:inline">{isEn ? 'Edit' : 'संपादित'}</span>
            </button>

            {/* 1-Click Swap Primary <-> Partner Button */}
            {selectedPartnerId && selectedPartnerId !== activeProfileId && (
              <button
                type="button"
                onClick={() => {
                  const prevPrimary = activeProfileId;
                  const prevPartner = selectedPartnerId;
                  selectFamilyProfile(prevPartner);
                  selectPartnerProfile(prevPrimary);
                  triggerHaptic('light');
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

          {/* Action Buttons Group (Add + Consolidated Export & Print Dropdown) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                openUnifiedModal(subView === 'compatibility' ? 'matchmaking' : 'single')
              }
              title={isEn ? 'Add New Birth Profile' : 'नई जन्मकुंडली जोड़ें'}
              aria-label={isEn ? 'Add New Birth Profile' : 'नई जन्मकुंडली जोड़ें'}
              className="h-9 sm:h-[34px] px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white inline-flex items-center gap-1 text-xs font-bold shadow-sm shadow-indigo-600/25 hover:brightness-110 transition-all whitespace-nowrap cursor-pointer motion-reduce:transition-none"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                person_add
              </span>
              <span className="hidden sm:inline">{isEn ? 'Add' : 'जोड़ें'}</span>
            </button>

            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                aria-expanded={exportMenuOpen}
                aria-haspopup="menu"
                disabled={pdfExporting}
                className="inline-flex items-center gap-1.5 px-3 min-h-[38px] sm:min-h-[34px] py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 shadow-2xs disabled:opacity-60 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  {pdfExporting ? 'hourglass_top' : 'ios_share'}
                </span>
                <span>
                  {pdfExporting
                    ? isEn
                      ? 'Exporting…'
                      : 'बन रहा है…'
                    : isEn
                      ? 'Export & Print'
                      : 'प्रिंट व PDF'}
                </span>
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  expand_more
                </span>
              </button>

              {exportMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1.5 w-64 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high shadow-lg p-1.5 z-40 flex flex-col gap-1 text-xs"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      setIsPrintSheetOpen(true);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2 font-medium transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                      print
                    </span>
                    <span>{isEn ? 'Full 11-Page Print & PDF Sheet' : '११-पृष्ठ संपूर्ण प्रिंट रिपोर्ट'}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      void handleExportPatrikaPdf();
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2 font-medium transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px] text-rose-600" aria-hidden="true">
                      picture_as_pdf
                    </span>
                    <span>{isEn ? '7-Chapter Janam Patrika PDF' : '७-अध्याय जन्म पत्रिका PDF'}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setExportMenuOpen(false);
                      void handleExportRemediesPdf();
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2 font-medium transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px] text-amber-600" aria-hidden="true">
                      diamond
                    </span>
                    <span>{isEn ? 'Remedies & Lal Kitab PDF' : 'उपाय, रत्न व लाल किताब PDF'}</span>
                  </button>
                  <div className="my-0.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleCopyNatalSummary}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px] text-emerald-600" aria-hidden="true">
                      content_copy
                    </span>
                    <span>{isEn ? 'Copy Natal Summary Text' : 'कुंडली सारांश कॉपी करें'}</span>
                  </button>
                  {onOpenGunaMilanShare && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setExportMenuOpen(false);
                        onOpenGunaMilanShare();
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-2 font-medium transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px] text-pink-600" aria-hidden="true">
                        favorite
                      </span>
                      <span>{isEn ? 'Share Guna Milan Card' : 'गुण मिलान कार्ड शेयर करें'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Persistent Natal Identity Ribbon across all 20 Kundali views */}
        <div className="mt-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Lagna' : 'लग्न'}: {kundali.lagnaRashiNameHi} ({kundali.lagnaDegreeInRashi.toFixed(1)}°)
            </span>
            {natalMoon && (
              <span>
                {isEn ? 'Moon' : 'चन्द्र'}: {natalMoon.rashiNameHi} · {natalMoon.nakshatraNameHi}
              </span>
            )}
            <span>
              {isEn ? 'Dasha' : 'दशा'}: {dasha.activeMahadasha.planet.nameHi} / {dasha.activeAntardasha.planet.nameHi} / {dasha.activePratyantardasha.planet.nameHi}
            </span>
            <span className="hidden lg:inline">
              {kundali.birthDateStr} · {birthCity.nameEn}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSubView('lal-kitab')}
              className="px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap transition-colors"
            >
              {isEn ? 'Lal Kitab' : 'लाल किताब'}
            </button>
            <button
              type="button"
              onClick={() => setSubView('orrery')}
              className="px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap transition-colors"
            >
              {isEn ? '3D Sky' : '3D वेधशाला'}
            </button>
            {selectedPartnerId && (
              <button
                type="button"
                onClick={() => setSubView('compatibility')}
                className="px-2 py-0.5 rounded bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-600/20 whitespace-nowrap transition-colors"
              >
                {isEn ? '36 Guna Milan' : '३६ गुण मिलान'}
              </button>
            )}
          </div>
        </div>

        {pdfStatus && (
          <p className="mt-1.5 text-xs font-medium text-light-primary dark:text-dark-primary">
            {pdfStatus}
          </p>
        )}
      </section>

      {/* Structured 3-Category Selector + Single-Row Scrollable Sub-View Strip */}
      <section className="flex flex-col gap-2.5 rounded-2xl border border-indigo-200/75 dark:border-indigo-800/50 bg-gradient-to-r from-indigo-50/75 via-white to-violet-50/70 dark:from-indigo-950/30 dark:via-dark-surface-container-low dark:to-violet-950/25 p-3 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={isEn ? 'Kundali Section Categories' : 'कुंडली विभाग'}
            className="inline-flex max-w-full items-center p-1 rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/80 dark:bg-indigo-950/40 gap-1 flex-wrap"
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isSelectedCat
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/25'
                      : 'text-indigo-900/80 dark:text-indigo-200/80 hover:bg-white/75 dark:hover:bg-indigo-900/40'
                  } motion-reduce:transition-none`}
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
            {/* Cross-category quick search across all Kundali tools (also finds tools hidden in Simple mode) */}
            <div className="relative flex items-center flex-1 min-w-[140px] sm:flex-initial">
              <span
                className="material-symbols-outlined text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                value={subViewQuery}
                onChange={(e) => setSubViewQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && subViewQuery) {
                    setSubViewQuery('');
                  }
                }}
                placeholder={isEn ? 'Find tool…' : 'टूल खोजें…'}
                aria-label={isEn ? 'Find Kundali tool across all categories' : 'सभी कुंडली विभाग खोजें'}
                className="w-full sm:w-44 min-h-[38px] sm:min-h-[32px] pl-8 pr-7 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 dark:placeholder:text-dark-outline"
              />
              {subViewQuery && (
                <button
                  type="button"
                  onClick={() => setSubViewQuery('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-1 w-7 h-7 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleTogglePin(subView)}
              aria-pressed={pinnedIds.includes(subView)}
              title={isEn ? 'Pin or unpin active Kundali tool' : 'सक्रिय कुंडली टूल पिन करें'}
              className={`h-8 sm:h-7 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                pinnedIds.includes(subView)
                  ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:text-indigo-300'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:border-indigo-500'
              } transition-colors`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">push_pin</span>
              <span className="hidden lg:inline">
                {pinnedIds.includes(subView)
                  ? isEn
                    ? 'Pinned'
                    : 'पिन किया'
                  : isEn
                    ? 'Pin'
                    : 'पिन'}
              </span>
            </button>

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
                      {Math.max(1, idx + 1)}/{SUB_TABS.length}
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

        {/* Pinned Favorite Kundali Tools Quick Strip */}
        {pinnedIds.length > 0 && !normalizedSubQuery && (
          <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
            <span className="text-[10px] uppercase tracking-wide font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-indigo-600" aria-hidden="true">push_pin</span>
              {isEn ? 'Pinned:' : 'पिन:'}
            </span>
            {pinnedIds.map((pid) => {
              const tab = subTabMap.get(pid as KundaliSubViewId);
              if (!tab) return null;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubView(tab.id)}
                  className={`px-2 py-0.5 rounded border whitespace-nowrap shrink-0 font-semibold ${
                    subView === tab.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-indigo-500'
                  } transition-colors`}
                >
                  {isEn ? tab.shortEn : tab.shortHi}
                </button>
              );
            })}
          </div>
        )}

        {displayedSubTabs.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant py-1.5 px-2">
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
          <MotionSubTabBar
            layoutId="kundali-subtabs"
            ariaLabel="Kundali Sub-Views"
            accent="indigo"
            size="sm"
            activeId={subView}
            onSelect={(id) => {
              setSubView(id);
              if (normalizedSubQuery) {
                setSubViewQuery('');
              }
            }}
            items={displayedSubTabs.map((tab) => ({
              id: tab.id,
              label: isEn ? tab.shortEn : tab.shortHi,
              icon: tab.icon,
            }))}
          />
        )}

        {!normalizedSubQuery && uiMode === 'simple' && (hiddenToolCount > 0 || showAllTools) && (
          <button
            type="button"
            onClick={() => setShowAllTools((v) => !v)}
            className="self-start text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline px-1 py-1 min-h-[32px]"
          >
            {showAllTools
              ? isEn
                ? 'Show fewer tools'
                : 'कम टूल दिखाएँ'
              : isEn
                ? `Show ${hiddenToolCount} more advanced tools`
                : `${hiddenToolCount} और गहन टूल दिखाएँ`}
          </button>
        )}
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
          <PersonalChartsView onOpenRectification={isHidden('rectification') ? undefined : () => setSubView('rectification')} />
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
      {subView === 'dasha-tree' && <D3DashaCollapsibleTree dasha={dasha} languageMode={languageMode} />}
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
