import React from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { loadDecisionJournal, saveDecisionJournal } from '../../lib/bhavishyaAdvancedSuiteEngine';
import { formatDateParam } from '../../lib/appRouter';
import type { JournalSavePayload } from '../bhavishya/BhavishyaAdvancedPanels';
import { AllShastraTimeSpanView } from '../bhavishya/AllShastraTimeSpanView';
import { SimpleFeedbackCard } from './SimpleFeedbackCard';

/** "सर्व-शास्त्र कालखंड निर्णय": अभी सेटिंग के पॉपअप में है; मंज़ूर होते ही सरल मोड में यहीं दिखेगा */
const AllShastraSlot: React.FC<{ city: CityLocation; date: Date; onOpenAdvanced: () => void }> = ({ city, date, onOpenAdvanced }) => {
  const { languageMode } = useAppSettings();
  const { kundali, ashtakavargaReport, profile, birthCity } = useUserProfile();
  const save = (p: JournalSavePayload) => {
    const today = formatDateParam(date);
    saveDecisionJournal([
      {
        id: `journal-${Date.now()}`,
        createdAtIso: today,
        targetDateIso: p.targetDateIso || today,
        sourceLabelHi: p.sourceLabelHi,
        sourceLabelEn: p.sourceLabelEn,
        title: p.title,
        score: p.score,
        verdictLabel: p.verdictLabel,
        formulaStr: p.formulaStr,
        generalLifeImpact: p.generalLifeImpact,
        outcome: 'pending' as const,
        notes: '',
      },
      ...loadDecisionJournal(),
    ].slice(0, 50));
  };
  return (
    <>
      <AllShastraTimeSpanView compact kundali={kundali} ashtakavargaReport={ashtakavargaReport} profile={profile} birthCity={birthCity} currentCity={city} selectedDate={date} languageMode={languageMode} onSaveToJournal={save} onChangeSubView={onOpenAdvanced} />
      <SimpleFeedbackCard city={city} today={date} nowMinutes={date.getHours() * 60 + date.getMinutes()} />
    </>
  );
};
export default AllShastraSlot;
