import React, { useCallback, useEffect, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { AppLanguageMode } from '../../lib/i18n';
import { EVENT_CLOUD_HYDRATED } from '../../lib/syncEvents';
import { MantraRitualsView } from '../jyotish/MantraRitualsView';
import { SadhanaTrackerJournalView } from '../jyotish/SadhanaTrackerJournalView';
import { ScripturalAndPsychologicalGuideView } from '../jyotish/ScripturalAndPsychologicalGuideView';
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
} from '../jyotish/sadhanaStorage';

/**
 * Practice tools that used to live under the "मन" tab but belong to साधना:
 * daily mantras & rituals, sadhana tracker & journal, and the scriptural guide.
 * Owns the (localStorage-backed) sadhana progress + journal state.
 */
export const SadhanaPracticeViews: React.FC<{
  view: 'mantra-rituals' | 'tracker' | 'shastra';
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
}> = ({ view, panchang, selectedDate, languageMode }) => {
  const [sadhanaMap, setSadhanaMap] = useState<SadhanaProgressMap>(() => loadSadhanaProgress());
  const [journalEntries, setJournalEntries] = useState<VedicJournalEntry[]>(() => loadVedicJournal());

  useEffect(() => {
    const handleHydrated = () => {
      setSadhanaMap(loadSadhanaProgress());
      setJournalEntries(loadVedicJournal());
    };
    window.addEventListener(EVENT_CLOUD_HYDRATED, handleHydrated);
    return () => window.removeEventListener(EVENT_CLOUD_HYDRATED, handleHydrated);
  }, []);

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

  if (view === 'mantra-rituals') {
    return (
      <MantraRitualsView
        panchang={panchang}
        selectedDate={selectedDate}
        languageMode={languageMode}
        sadhanaMap={sadhanaMap}
        onToggleHabit={handleToggleHabit}
      />
    );
  }

  if (view === 'shastra') {
    return <ScripturalAndPsychologicalGuideView languageMode={languageMode} />;
  }

  return (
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
  );
};
