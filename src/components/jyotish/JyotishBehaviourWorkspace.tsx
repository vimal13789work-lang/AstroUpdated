import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import {
  BehaviourCheckInEntry,
  BehaviourMoodId,
  calculateDailyBehaviourPulse,
} from '../../lib/vedicBehaviour';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { BehaviourHubView } from './BehaviourHubView';
import { ChandraScienceView } from './ChandraScienceView';
import { VedicWisdomGlossaryView } from './VedicWisdomGlossaryView';
import { MantraRitualsView } from './MantraRitualsView';
import { SadhanaTrackerJournalView } from './SadhanaTrackerJournalView';
import { ScripturalAndPsychologicalGuideView } from './ScripturalAndPsychologicalGuideView';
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
  | 'scriptural-guide';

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
  }) => void;
  onDeleteBehaviourLog: (id: string) => void;
  subTab?: JyotishBehaviourTabId;
  onChangeSubTab?: (tab: JyotishBehaviourTabId) => void;
}

const WORKSPACE_TABS: {
  id: JyotishBehaviourTabId;
  labelHi: string;
  labelEn: string;
}[] = [
  { id: 'behaviour-hub', labelHi: 'मनोविज्ञान व व्यवहार', labelEn: 'Behaviour Hub' },
  { id: 'chandra-science', labelHi: 'चन्द्र विज्ञान व खगोल', labelEn: 'Chandra & Khagol' },
  { id: 'wisdom-glossary', labelHi: 'ज्योतिष ज्ञान व शब्दकोश', labelEn: 'Wisdom & Glossary' },
  { id: 'mantra-rituals', labelHi: 'दैनिक मंत्र व अनुष्ठान', labelEn: 'Mantras & Rituals' },
  { id: 'sadhana-journal', labelHi: 'साधना प्रगति व डायरी', labelEn: 'Sadhana & Journal' },
  { id: 'scriptural-guide', labelHi: 'शास्त्रीय मार्गदर्शिका', labelEn: 'Scriptural Guide' },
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
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali, dasha } = useUserProfile();

  const [internalSubTab, setInternalSubTab] = useState<JyotishBehaviourTabId>(
    controlledSubTab ?? 'behaviour-hub'
  );
  const activeSubTab = controlledSubTab ?? internalSubTab;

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

  return (
    <div className="flex flex-col gap-6">
      {/* Editorial Header + Underline Sub-Tabs (matches code_5c4a4ebd.html) */}
      <section className="flex flex-col gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2">
          <div className="flex flex-col gap-1">
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {pickLang(
                languageMode,
                'मानव व्यवहार विज्ञान, चन्द्र खगोल, वैदिक कोष व साधना',
                'Human Behaviour × Vedic Astrology, Chandra Science & Sadhana'
              )}
            </div>
            <h1 className="font-headline text-3xl sm:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(languageMode, 'व्यवहार, ज्योतिष ज्ञान व साधना', 'Behaviour, Jyotish Gyan & Sadhana')}
            </h1>
          </div>

          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {profile.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-light-tertiary dark:text-dark-tertiary font-semibold">
              {dailyPulse.harmonyScore}% {pickLang(languageMode, 'मनःसंतुलन', 'Harmony')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {tithiLimb?.nameHi} · {nakshatraLimb?.nameHi}
            </span>
          </div>
        </div>

        <nav
          role="tablist"
          aria-label={pickLang(languageMode, 'व्यवहार व ज्योतिष ज्ञान अनुभाग', 'Behaviour & Jyotish Sub-Views')}
          className="flex items-center gap-6 overflow-x-auto -mb-px"
        >
          {WORKSPACE_TABS.map((tab) => {
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                className={`pb-3 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-semibold'
                    : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {isEn ? tab.labelEn : tab.labelHi}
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
