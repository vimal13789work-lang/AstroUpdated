import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import {
  BehaviourCheckInEntry,
  BehaviourMoodId,
  calculateDailyBehaviourPulse,
} from '../../lib/vedicBehaviour';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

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
  const { isPageFullscreen } = useAppSettings();

  const [internalSubTab, setInternalSubTab] = useState<JyotishBehaviourTabId>(
    controlledSubTab ?? 'behaviour-hub'
  );
  const activeSubTab = controlledSubTab ?? internalSubTab;

  useEffect(() => {
    if (controlledSubTab) {
      setInternalSubTab(controlledSubTab);
    }
  }, [controlledSubTab]);

  // Update dynamic page title & metadata for date & user
  useEffect(() => {
    const formattedDate = selectedDate.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const baseTitle = isEn
      ? `Daily Behaviour & Mind · ${profile.name} · ${formattedDate}`
      : `दैनिक मनःस्थिति व व्यवहार · ${profile.name} · ${formattedDate}`;
    document.title = `${baseTitle} | Surya Panchang`;
  }, [selectedDate, profile.name, isEn]);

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
    const cat = JYOTISH_CATEGORIES.find((c) => c.id === activeCategoryId) ?? JYOTISH_CATEGORIES[0];
    return cat.tabs
      .map((id) => tabMap.get(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
  }, [JYOTISH_CATEGORIES, activeCategoryId, tabMap]);

  return (
    <div className="flex flex-col gap-6">
      {/* Structured 2-Category Selector + Single-Row Scrollable Sub-Tabs */}
      <section
        className={`md:sticky ${
          isPageFullscreen
            ? 'md:top-14 -mx-2.5 sm:-mx-4 lg:-mx-6 px-2.5 sm:px-4 lg:px-6'
            : 'md:top-16 -mx-4 lg:-mx-6 px-4 lg:px-6'
        } z-25 bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant shadow-2xs py-2.5 flex flex-col gap-2`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={pickLang(languageMode, 'मन व ज्ञान विभाग', 'Mind & Wisdom Categories')}
            className="inline-flex max-w-full items-center p-1 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container gap-1 overflow-x-auto no-scrollbar"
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
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-sky-600 text-white shadow-2xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <span>{isEn ? cat.labelEn : cat.labelHi}</span>
                </button>
              );
            })}
          </div>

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
                    className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-sky-500 flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      chevron_left
                    </span>
                  </button>
                  <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant px-0.5">
                    {idx + 1}/{WORKSPACE_TABS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab(nextTab.id)}
                    title={isEn ? nextTab.labelEn : nextTab.labelHi}
                    aria-label={isEn ? 'Next Mind & Wisdom tab' : 'अगला विभाग'}
                    className="w-9 h-9 sm:w-7 sm:h-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-sky-500 flex items-center justify-center transition-colors"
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

        <nav
          role="tablist"
          aria-label={pickLang(languageMode, 'व्यवहार व ज्योतिष ज्ञान अनुभाग', 'Behaviour & Jyotish Sub-Views')}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
        >
          {visibleTabs.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 text-white shadow-sm font-bold'
                    : 'border border-sky-200/70 dark:border-sky-800/60 bg-white/85 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-sky-50 dark:hover:bg-sky-950/40'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[15px] ${
                    active ? 'text-white' : 'text-sky-600 dark:text-sky-400'
                  }`}
                  aria-hidden="true"
                >
                  {tab.icon}
                </span>
                <span>{isEn ? tab.labelEn : tab.labelHi}</span>
              </button>
            );
          })}
        </nav>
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
