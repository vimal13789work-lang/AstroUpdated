import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import {
  BEHAVIOUR_MOOD_META,
  BehaviourCheckInEntry,
  BehaviourMoodId,
  calculateDailyBehaviourPulse,
} from '../../lib/vedicBehaviour';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import {
  downloadTextFile,
  loadPinnedTools,
  playGentleBell,
  togglePinnedTool,
  triggerHaptic,
} from '../../lib/uxEnhancements';

import { BehaviourHubView } from './BehaviourHubView';
import { ChandraScienceView } from './ChandraScienceView';
import { VedicWisdomGlossaryView } from './VedicWisdomGlossaryView';
import { MantraRitualsView } from './MantraRitualsView';
import { SadhanaTrackerJournalView } from './SadhanaTrackerJournalView';
import { ScripturalAndPsychologicalGuideView } from './ScripturalAndPsychologicalGuideView';
import { SwapnaShastraView } from './SwapnaShastraView';
import { DinacharyaRitucharyaView } from './DinacharyaRitucharyaView';
import { VastuDirectionView } from './VastuDirectionView';
import {
  SadhanaHabitId,
  SadhanaProgressMap,
  VedicJournalEntry,
  deleteVedicJournalEntry,
  loadSadhanaProgress,
  loadVedicJournal,
  saveVedicJournalEntry,
  toggleFullDaySadhana,
  toggleSadhanaHabit,
} from './sadhanaStorage';
import { MotionSubTabBar } from '../ui';

export type JyotishBehaviourTabId =
  | 'behaviour-hub'
  | 'chandra-science'
  | 'wisdom-glossary'
  | 'mantra-rituals'
  | 'sadhana-journal'
  | 'scriptural-guide'
  | 'swapna-shastra'
  | 'dinacharya'
  | 'vastu-shastra';

interface JyotishBehaviourWorkspaceProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  behaviourLogs: BehaviourCheckInEntry[];
  onAddBehaviourLog: (entry: {
    mood: BehaviourMoodId;
    energy: number;
    focus: number;
    note: string;
    actualMood?: BehaviourMoodId;
    actualEnergy?: number;
    actualFocus?: number;
    alignmentScore?: number;
    reflectionNote?: string;
  }) => void;
  onDeleteBehaviourLog: (id: string) => void;
  subTab?: JyotishBehaviourTabId;
  onChangeSubTab?: (tab: JyotishBehaviourTabId) => void;
  onSelectDate?: (date: Date) => void;
  onShiftDate?: (delta: number) => void;
  onOpenShareStudio?: () => void;
}

const WORKSPACE_TABS: {
  id: JyotishBehaviourTabId;
  labelHi: string;
  labelEn: string;
  icon: string;
}[] = [
  { id: 'behaviour-hub', labelHi: 'मनोविज्ञान व व्यवहार', labelEn: 'Behaviour Hub', icon: 'psychology' },
  { id: 'chandra-science', labelHi: 'चन्द्र विज्ञान व खगोल', labelEn: 'Chandra & Khagol', icon: 'brightness_3' },
  { id: 'wisdom-glossary', labelHi: 'ज्योतिष ज्ञान व शब्दकोश', labelEn: 'Wisdom & Glossary', icon: 'menu_book' },
  { id: 'mantra-rituals', labelHi: 'दैनिक मंत्र व अनुष्ठान', labelEn: 'Mantras & Rituals', icon: 'spa' },
  { id: 'sadhana-journal', labelHi: 'साधना प्रगति व डायरी', labelEn: 'Sadhana & Journal', icon: 'task_alt' },
  { id: 'scriptural-guide', labelHi: 'शास्त्रीय मार्गदर्शिका', labelEn: 'Scriptural Guide', icon: 'auto_stories' },
  { id: 'swapna-shastra', labelHi: 'स्वप्न शास्त्र', labelEn: 'Swapna Shastra', icon: 'bedtime' },
  { id: 'dinacharya', labelHi: 'दिनचर्या व ऋतुचर्या', labelEn: 'Dinacharya & Ritu', icon: 'schedule' },
  { id: 'vastu-shastra', labelHi: 'वास्तु व दिशा दर्शक', labelEn: 'Vedic Vastu', icon: 'explore' },
];

const PRANAYAMA_PRESETS = [
  {
    id: 'samavritti',
    nameEn: 'Samavritti (4-4-4-4)',
    nameHi: 'समवृत्ति (४-४-४-४)',
    phases: [
      { key: 'inhale', en: 'Inhale', hi: 'पूरक (श्वास लें)', sec: 4 },
      { key: 'hold1', en: 'Hold', hi: 'अंतर कुंभक', sec: 4 },
      { key: 'exhale', en: 'Exhale', hi: 'रेचक (छोड़ें)', sec: 4 },
      { key: 'hold2', en: 'Rest', hi: 'बाह्य कुंभक', sec: 4 },
    ],
  },
  {
    id: 'calm478',
    nameEn: 'Deep Calm (4-7-8)',
    nameHi: 'गहन शांति (४-७-८)',
    phases: [
      { key: 'inhale', en: 'Inhale', hi: 'पूरक (श्वास लें)', sec: 4 },
      { key: 'hold1', en: 'Hold', hi: 'कुंभक (रोकें)', sec: 7 },
      { key: 'exhale', en: 'Exhale', hi: 'रेचक (धीरे छोड़ें)', sec: 8 },
    ],
  },
  {
    id: 'nadi',
    nameEn: 'Nadi Shodhana (4-2-6-2)',
    nameHi: 'नाड़ी शोधन (४-२-६-२)',
    phases: [
      { key: 'inhale', en: 'Inhale', hi: 'पूरक', sec: 4 },
      { key: 'hold1', en: 'Hold', hi: 'कुंभक', sec: 2 },
      { key: 'exhale', en: 'Exhale', hi: 'रेचक', sec: 6 },
      { key: 'hold2', en: 'Rest', hi: 'विश्राम', sec: 2 },
    ],
  },
] as const;

export const JyotishBehaviourWorkspace: React.FC<JyotishBehaviourWorkspaceProps> = ({
  panchang,
  selectedDate,
  languageMode,
  behaviourLogs,
  onAddBehaviourLog,
  onDeleteBehaviourLog,
  subTab: controlledSubTab,
  onChangeSubTab,
  onSelectDate,
  onShiftDate,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali, dasha } = useUserProfile();
  const { isPageFullscreen, reducedMotion } = useAppSettings();
  const { showToast } = useToast();

  const [internalSubTab, setInternalSubTab] = useState<JyotishBehaviourTabId>(
    controlledSubTab ?? 'behaviour-hub'
  );
  const activeSubTab = controlledSubTab ?? internalSubTab;
  const [subSearch, setSubSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedTools('mann'));

  // Guided Pranayama Breathwork state
  const [pranayamaOpen, setPranayamaOpen] = useState(false);
  const [pranayamaPresetId, setPranayamaPresetId] = useState<typeof PRANAYAMA_PRESETS[number]['id']>('samavritti');
  const [pranayamaRunning, setPranayamaRunning] = useState(false);
  const [pranayamaChime, setPranayamaChime] = useState(true);
  const [pranayamaPhaseIdx, setPranayamaPhaseIdx] = useState(0);
  const [pranayamaSecLeft, setPranayamaSecLeft] = useState<number>(PRANAYAMA_PRESETS[0].phases[0].sec);
  const [pranayamaCycles, setPranayamaCycles] = useState(0);

  const activePranayamaPreset = useMemo(
    () => PRANAYAMA_PRESETS.find((p) => p.id === pranayamaPresetId) ?? PRANAYAMA_PRESETS[0],
    [pranayamaPresetId]
  );

  const phaseIdxRef = useRef(0);
  const secLeftRef = useRef<number>(PRANAYAMA_PRESETS[0].phases[0].sec);

  useEffect(() => {
    setPranayamaRunning(false);
    phaseIdxRef.current = 0;
    secLeftRef.current = activePranayamaPreset.phases[0].sec;
    setPranayamaPhaseIdx(0);
    setPranayamaSecLeft(activePranayamaPreset.phases[0].sec);
  }, [activePranayamaPreset]);

  useEffect(() => {
    if (!pranayamaRunning) return;
    const timer = window.setInterval(() => {
      if (secLeftRef.current > 1) {
        secLeftRef.current -= 1;
        setPranayamaSecLeft(secLeftRef.current);
        return;
      }
      const nextIdx = (phaseIdxRef.current + 1) % activePranayamaPreset.phases.length;
      phaseIdxRef.current = nextIdx;
      const nextDuration = activePranayamaPreset.phases[nextIdx].sec;
      secLeftRef.current = nextDuration;
      setPranayamaPhaseIdx(nextIdx);
      setPranayamaSecLeft(nextDuration);
      if (nextIdx === 0) {
        setPranayamaCycles((c) => c + 1);
      }
      if (pranayamaChime) {
        playGentleBell(nextIdx === 0 ? 528 : nextIdx === 2 ? 396 : 440, 0.28);
      }
      triggerHaptic('light');
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pranayamaRunning, activePranayamaPreset, pranayamaChime]);

  useEffect(() => {
    if (controlledSubTab) {
      setInternalSubTab(controlledSubTab);
    }
  }, [controlledSubTab]);

  const setActiveSubTab = (next: JyotishBehaviourTabId) => {
    setInternalSubTab(next);
    onChangeSubTab?.(next);
  };

  const [sadhanaMap, setSadhanaMap] = useState<SadhanaProgressMap>(() =>
    loadSadhanaProgress()
  );
  const [journalEntries, setJournalEntries] = useState<VedicJournalEntry[]>(() =>
    loadVedicJournal()
  );

  useEffect(() => {
    const handleHydrated = () => {
      setSadhanaMap(loadSadhanaProgress());
      setJournalEntries(loadVedicJournal());
    };
    window.addEventListener('astropi-cloud-hydrated', handleHydrated);
    return () => window.removeEventListener('astropi-cloud-hydrated', handleHydrated);
  }, []);

  const dailyPulse = useMemo(
    () => calculateDailyBehaviourPulse(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );

  const handleToggleHabit = useCallback((dateKey: string, habitId: SadhanaHabitId) => {
    setSadhanaMap((prev) => toggleSadhanaHabit(prev, dateKey, habitId));
  }, []);

  const handleToggleFullDay = useCallback((dateKey: string) => {
    setSadhanaMap((prev) => toggleFullDaySadhana(prev, dateKey));
  }, []);

  const handleAddJournalEntry = useCallback(
    (entry: Omit<VedicJournalEntry, 'id' | 'createdAtIso'>) => {
      setJournalEntries(saveVedicJournalEntry(entry));
    },
    []
  );

  const handleDeleteJournalEntry = useCallback((id: string) => {
    setJournalEntries(deleteVedicJournalEntry(id));
  }, []);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');

  const JYOTISH_CATEGORIES = useMemo(
    () => [
      {
        id: 'mind' as const,
        labelHi: 'मन, साधना व दिनचर्या',
        labelEn: 'Mind & Daily Rhythm',
        icon: 'psychology',
        tabs: ['behaviour-hub', 'sadhana-journal', 'dinacharya', 'swapna-shastra'] as JyotishBehaviourTabId[],
      },
      {
        id: 'wisdom' as const,
        labelHi: 'चन्द्र, मंत्र व वास्तु',
        labelEn: 'Mantras, Wisdom & Vastu',
        icon: 'spa',
        tabs: [
          'chandra-science',
          'mantra-rituals',
          'wisdom-glossary',
          'scriptural-guide',
          'vastu-shastra',
        ] as JyotishBehaviourTabId[],
      },
    ],
    []
  );

  const [activeCategoryId, setActiveCategoryId] = useState<'mind' | 'wisdom'>(() =>
    ['chandra-science', 'mantra-rituals', 'wisdom-glossary', 'scriptural-guide', 'vastu-shastra'].includes(
      controlledSubTab ?? 'behaviour-hub'
    )
      ? 'wisdom'
      : 'mind'
  );

  useEffect(() => {
    const found = JYOTISH_CATEGORIES.find((cat) => cat.tabs.includes(activeSubTab));
    if (found) setActiveCategoryId(found.id);
  }, [activeSubTab, JYOTISH_CATEGORIES]);

  const tabMap = useMemo(() => new Map(WORKSPACE_TABS.map((t) => [t.id, t])), []);
  const visibleTabs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (q) {
      return WORKSPACE_TABS.filter(
        (t) =>
          t.labelEn.toLowerCase().includes(q) ||
          t.labelHi.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)
      );
    }
    const cat = JYOTISH_CATEGORIES.find((c) => c.id === activeCategoryId) ?? JYOTISH_CATEGORIES[0];
    return cat.tabs
      .map((id) => tabMap.get(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [JYOTISH_CATEGORIES, activeCategoryId, tabMap, subSearch]);

  const selectedDateKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
  const todayLog = useMemo(
    () => behaviourLogs.find((l) => l.dateKey === selectedDateKey) ?? null,
    [behaviourLogs, selectedDateKey]
  );
  const recent7Logs = useMemo(() => behaviourLogs.slice(0, 7), [behaviourLogs]);
  const avgEnergy7 = useMemo(() => {
    if (recent7Logs.length === 0) return null;
    return (recent7Logs.reduce((acc, l) => acc + l.energy, 0) / recent7Logs.length).toFixed(1);
  }, [recent7Logs]);
  const avgFocus7 = useMemo(() => {
    if (recent7Logs.length === 0) return null;
    return (recent7Logs.reduce((acc, l) => acc + l.focus, 0) / recent7Logs.length).toFixed(1);
  }, [recent7Logs]);

  const handleTogglePin = (id: JyotishBehaviourTabId) => {
    const next = togglePinnedTool('mann', id);
    setPinnedIds(next);
    triggerHaptic('light');
    showToast(
      next.includes(id)
        ? isEn
          ? 'Pinned to Mind quick bar'
          : 'मन विभाग में पिन किया गया'
        : isEn
          ? 'Removed from pinned tools'
          : 'पिन सूची से हटाया गया',
      'info'
    );
  };

  const handleExportBehaviourLogs = (format: 'csv' | 'md') => {
    if (behaviourLogs.length === 0) {
      showToast(
        isEn ? 'No behaviour check-ins yet to export.' : 'निर्यात करने हेतु अभी कोई मनोभाव लॉग नहीं है।',
        'info'
      );
      return;
    }
    if (format === 'csv') {
      const csvCell = (val: string | number | undefined) => {
        const str = String(val ?? '').replace(/\r?\n/g, ' ');
        const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
        return `"${safe.replace(/"/g, '""')}"`;
      };
      const header = 'date,mood,energy,focus,tithi,nakshatra,chandra_rashi,mahadasha,antardasha,note';
      const rows = behaviourLogs.map((l) =>
        [
          csvCell(l.dateKey),
          csvCell(l.mood),
          l.energy,
          l.focus,
          csvCell(l.tithiHi),
          csvCell(l.nakshatraHi),
          csvCell(l.chandraRashiHi),
          csvCell(l.mahadashaHi),
          csvCell(l.antardashaHi),
          csvCell(l.note),
        ].join(',')
      );
      downloadTextFile(
        `astropi-mind-journal-${selectedDateKey}.csv`,
        [header, ...rows].join('\n'),
        'text/csv;charset=utf-8'
      );
    } else {
      const mdLines = [
        `# AstroPI Mind & Behaviour Journal (${profile.name || 'Native'})`,
        '',
        ...behaviourLogs.map(
          (l) =>
            `## ${l.dateKey} · ${l.mood} (Energy ${l.energy}/5 · Focus ${l.focus}/5)\n- Panchang: ${l.tithiHi} · ${l.nakshatraHi} · ${l.chandraRashiHi}\n- Dasha: ${l.mahadashaHi} / ${l.antardashaHi}${l.note ? `\n- Note: ${l.note}` : ''}\n`
        ),
      ];
      downloadTextFile(
        `astropi-mind-journal-${selectedDateKey}.md`,
        mdLines.join('\n'),
        'text/markdown;charset=utf-8'
      );
    }
    triggerHaptic('success');
    showToast(
      isEn
        ? `Exported ${behaviourLogs.length} check-ins as .${format}`
        : `${behaviourLogs.length} मनोभाव लॉग .${format} में डाउनलोड हुए`,
      'success'
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Structured 2-Category Selector + Single-Row Scrollable Sub-Tabs */}
      <section
        className={`md:sticky md:top-14 ${
          isPageFullscreen
            ? '-mx-2.5 sm:-mx-4 lg:-mx-6 px-2.5 sm:px-4 lg:px-6'
            : '-mx-3 sm:-mx-5 lg:-mx-6 px-3 sm:px-5 lg:px-6'
        } z-[25] print:hidden bg-light-surface/92 dark:bg-dark-surface/92 backdrop-blur-xl border-b border-sky-200/75 dark:border-sky-800/50 shadow-xs py-2.5 flex flex-col gap-2`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={pickLang(languageMode, 'मन व ज्ञान विभाग', 'Mind & Wisdom Categories')}
            className="inline-flex max-w-full items-center p-1 rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/75 dark:bg-sky-950/35 gap-1 overflow-x-auto no-scrollbar overscroll-x-contain"
          >
            {JYOTISH_CATEGORIES.map((cat) => {
              const selected = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategoryId(cat.id);
                    if (!cat.tabs.includes(activeSubTab)) {
                      setActiveSubTab(cat.tabs[0]);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-gradient-to-r from-sky-600 to-cyan-500 text-white shadow-sm shadow-sky-600/25'
                      : 'text-sky-900/80 dark:text-sky-200/80 hover:bg-white/75 dark:hover:bg-sky-900/40'
                  } motion-reduce:transition-none`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <span>{isEn ? cat.labelEn : cat.labelHi}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2 pointer-events-none" aria-hidden="true">
                search
              </span>
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSubSearch('');
                }}
                placeholder={isEn ? 'Find tool...' : 'विभाग खोजें...'}
                aria-label={isEn ? 'Search Mind & Wisdom views' : 'मन एवं ज्ञान विभाग खोजें'}
                className="h-7 w-28 sm:w-36 pl-7 pr-6 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[11px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-sky-600"
              />
              {subSearch && (
                <button
                  type="button"
                  onClick={() => setSubSearch('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-sky-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">close</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleTogglePin(activeSubTab)}
              aria-pressed={pinnedIds.includes(activeSubTab)}
              className={`h-7 px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                pinnedIds.includes(activeSubTab)
                  ? 'border-sky-600 bg-sky-600/10 text-sky-700 dark:text-sky-300'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:border-sky-500'
              } transition-colors`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">push_pin</span>
              <span className="hidden md:inline">{isEn ? 'Pin' : 'पिन'}</span>
            </button>

            <div className="inline-flex items-center gap-1 shrink-0">
              {(() => {
                const idx = WORKSPACE_TABS.findIndex((t) => t.id === activeSubTab);
                const prevTab = idx > 0 ? WORKSPACE_TABS[idx - 1] : WORKSPACE_TABS[WORKSPACE_TABS.length - 1];
                const nextTab = idx >= 0 && idx < WORKSPACE_TABS.length - 1 ? WORKSPACE_TABS[idx + 1] : WORKSPACE_TABS[0];
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab(prevTab.id)}
                      title={isEn ? prevTab.labelEn : prevTab.labelHi}
                      aria-label={isEn ? 'Previous Mind & Wisdom tab' : 'पिछला विभाग'}
                      className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-sky-500 flex items-center justify-center transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_left
                      </span>
                    </button>
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
                      {Math.max(1, idx + 1)}/{WORKSPACE_TABS.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveSubTab(nextTab.id)}
                      title={isEn ? nextTab.labelEn : nextTab.labelHi}
                      aria-label={isEn ? 'Next Mind & Wisdom tab' : 'अगला विभाग'}
                      className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-sky-500 flex items-center justify-center transition-colors"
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

        {pinnedIds.length > 0 && !subSearch && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] overscroll-x-contain">
            <span className="text-[10px] uppercase tracking-wide font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px] text-sky-600" aria-hidden="true">push_pin</span>
              {isEn ? 'Pinned:' : 'पिन:'}
            </span>
            {pinnedIds.map((pid) => {
              const t = tabMap.get(pid as JyotishBehaviourTabId);
              if (!t) return null;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveSubTab(t.id)}
                  className={`px-2 py-0.5 rounded border whitespace-nowrap shrink-0 font-semibold ${
                    activeSubTab === t.id
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-sky-500'
                  } transition-colors`}
                >
                  {isEn ? t.labelEn : t.labelHi}
                </button>
              );
            })}
          </div>
        )}

        {visibleTabs.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant py-1.5 px-2">
            <span>{isEn ? `No views matched "${subSearch}".` : `"${subSearch}" से कोई विभाग नहीं मिला।`}</span>
            <button type="button" onClick={() => setSubSearch('')} className="text-sky-600 font-semibold hover:underline cursor-pointer">
              {isEn ? 'Reset' : 'रीसेट'}
            </button>
          </div>
        ) : (
          <MotionSubTabBar
            layoutId="mann-subtabs"
            ariaLabel={pickLang(languageMode, 'व्यवहार व ज्योतिष ज्ञान अनुभाग', 'Behaviour & Jyotish Sub-Views')}
            accent="cyan"
            size="sm"
            activeId={activeSubTab}
            onSelect={(id) => {
              setActiveSubTab(id);
              if (subSearch) setSubSearch('');
            }}
            items={visibleTabs.map((tab) => ({
              id: tab.id,
              label: isEn ? tab.labelEn : tab.labelHi,
              icon: tab.icon,
            }))}
          />
        )}
      </section>

      {/* Live Mind & Lunar Pulse Strip + Guided Pranayama Trigger + Export CSV/MD */}
      <section className="print:hidden rounded-2xl border border-sky-200/80 dark:border-sky-800/50 bg-gradient-to-r from-sky-50/85 via-white to-cyan-50/80 dark:from-sky-950/35 dark:via-dark-surface-container-low dark:to-cyan-950/25 px-4 py-3 flex flex-col gap-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            <span className="font-bold text-sky-950 dark:text-sky-100 inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-sky-600 dark:text-sky-400" aria-hidden="true">brightness_3</span>
              {panchang.chandraRashiHi} · {panchang.pakshaHi}
            </span>
            <span className="font-medium">
              {isEn ? 'Dasha' : 'दशा'}: {dasha.activeMahadasha.planet.nameHi}/{dasha.activeAntardasha.planet.nameHi}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-sky-100/80 dark:bg-sky-900/40 text-sky-800 dark:text-sky-200 font-semibold text-[11px]">
              {todayLog
                ? `${isEn ? 'Today' : 'आज'}: ${(isEn ? BEHAVIOUR_MOOD_META[todayLog.mood]?.labelEn : BEHAVIOUR_MOOD_META[todayLog.mood]?.labelHi) ?? todayLog.mood} (${todayLog.energy}/5)`
                : isEn
                  ? 'Today: Not logged yet'
                  : 'आज: अभी लॉग नहीं'}
            </span>
            {avgEnergy7 && avgFocus7 && (
              <span>
                {isEn
                  ? `7d Avg: Energy ${avgEnergy7} · Focus ${avgFocus7} (${behaviourLogs.length} logs)`
                  : `७-दिन औसत: ऊर्जा ${avgEnergy7} · एकाग्रता ${avgFocus7} (${behaviourLogs.length} लॉग)`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPranayamaOpen((v) => !v)}
              aria-expanded={pranayamaOpen}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                pranayamaOpen || pranayamaRunning
                  ? 'border-sky-600 bg-gradient-to-r from-sky-600 to-cyan-500 text-white shadow-sm shadow-sky-600/25'
                  : 'border-sky-300/80 dark:border-sky-700/60 bg-white/90 dark:bg-dark-surface-container hover:bg-sky-50 dark:hover:bg-sky-950/50 text-sky-800 dark:text-sky-200'
              } motion-reduce:transition-none`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">air</span>
              <span>{isEn ? 'Pranayama Timer' : 'प्राणायाम टाइमर'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportBehaviourLogs('csv')}
              className="px-2 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:border-sky-600 text-[11px] font-semibold whitespace-nowrap transition-colors"
            >
              CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportBehaviourLogs('md')}
              className="px-2 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant hover:border-sky-600 text-[11px] font-semibold whitespace-nowrap transition-colors"
            >
              .MD
            </button>
          </div>
        </div>

        {/* Collapsible Guided Pranayama Breathwork Studio */}
        {pranayamaOpen && (() => {
          const curPhase = activePranayamaPreset.phases[pranayamaPhaseIdx] ?? activePranayamaPreset.phases[0];
          const isExpanding = curPhase.key === 'inhale' || curPhase.key === 'hold1';
          return (
            <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-16 h-16 rounded-full border-2 border-sky-600 dark:border-sky-400 bg-sky-500/10 flex flex-col items-center justify-center shrink-0 ${
                    reducedMotion ? '' : 'transition-transform duration-700'
                  } ${pranayamaRunning && !reducedMotion ? (isExpanding ? 'scale-110' : 'scale-90') : 'scale-100'} motion-reduce:transition-none`}
                >
                  <span className="font-mono text-lg font-bold tabular-nums text-sky-700 dark:text-sky-300">
                    {pranayamaSecLeft}s
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? curPhase.en : curPhase.hi}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {isEn
                      ? `${activePranayamaPreset.nameEn} · Completed cycles: ${pranayamaCycles}`
                      : `${activePranayamaPreset.nameHi} · पूर्ण चक्र: ${pranayamaCycles}`}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {PRANAYAMA_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPranayamaPresetId(preset.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                          pranayamaPresetId === preset.id
                            ? 'border-sky-600 bg-sky-600/10 text-sky-700 dark:text-sky-300'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant'
                        }`}
                      >
                        {isEn ? preset.nameEn : preset.nameHi}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setPranayamaChime((v) => !v)}
                  aria-label={isEn ? 'Toggle gentle phase chime' : 'चरण ध्वनि चालू/बंद'}
                  aria-pressed={pranayamaChime}
                  title={isEn ? 'Toggle gentle phase chime' : 'चरण ध्वनि चालू/बंद'}
                  className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-sky-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {pranayamaChime ? 'volume_up' : 'volume_off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPranayamaRunning(false);
                    phaseIdxRef.current = 0;
                    secLeftRef.current = activePranayamaPreset.phases[0].sec;
                    setPranayamaPhaseIdx(0);
                    setPranayamaSecLeft(activePranayamaPreset.phases[0].sec);
                    setPranayamaCycles(0);
                  }}
                  className="px-2.5 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold"
                >
                  {isEn ? 'Reset' : 'रीसेट'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    setPranayamaRunning((r) => !r);
                  }}
                  className="px-3.5 h-8 rounded-lg bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-sky-700 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {pranayamaRunning ? 'pause' : 'play_arrow'}
                  </span>
                  <span>{pranayamaRunning ? (isEn ? 'Pause' : 'रोकें') : isEn ? 'Start' : 'शुरू करें'}</span>
                </button>
              </div>
            </div>
          );
        })()}
      </section>



      {/* Active Sub-View */}
      {activeSubTab === 'behaviour-hub' ? (
        <BehaviourHubView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
          behaviourLogs={behaviourLogs}
          onAddBehaviourLog={onAddBehaviourLog}
          onDeleteBehaviourLog={onDeleteBehaviourLog}
          onSelectDate={onSelectDate}
          onShiftDate={onShiftDate}
          onOpenShareStudio={onOpenShareStudio}
        />
      ) : activeSubTab === 'chandra-science' ? (
        <ChandraScienceView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
        />
      ) : activeSubTab === 'wisdom-glossary' ? (
        <VedicWisdomGlossaryView panchang={panchang} languageMode={languageMode} />
      ) : activeSubTab === 'mantra-rituals' ? (
        <MantraRitualsView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
          sadhanaMap={sadhanaMap}
          onToggleHabit={handleToggleHabit}
        />
      ) : activeSubTab === 'scriptural-guide' ? (
        <ScripturalAndPsychologicalGuideView languageMode={languageMode} />
      ) : activeSubTab === 'swapna-shastra' ? (
        <SwapnaShastraView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
        />
      ) : activeSubTab === 'dinacharya' ? (
        <DinacharyaRitucharyaView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
        />
      ) : activeSubTab === 'vastu-shastra' ? (
        <VastuDirectionView
          panchang={panchang}
          languageMode={languageMode}
        />
      ) : (
        <SadhanaTrackerJournalView
          panchang={panchang}
          selectedDate={selectedDate}
          languageMode={languageMode}
          sadhanaMap={sadhanaMap}
          onToggleHabit={handleToggleHabit}
          onToggleFullDay={handleToggleFullDay}
          journalEntries={journalEntries}
          onAddJournalEntry={handleAddJournalEntry}
          onDeleteJournalEntry={handleDeleteJournalEntry}
        />
      )}
    </div>
  );
};
