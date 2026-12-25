import React, { useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import { formatDateParam } from '../../lib/appRouter';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { SmallResultPill } from '../common/SmallResultPill';
import { INDIAN_CITIES, type CityLocation } from '../../data/indianCities';
import type { AshtakavargaReport } from '../../lib/ashtakavarga';
import type { AyurJyotishReport } from '../../lib/ayurJyotishEngine';
import type { NumerologyReport } from '../../lib/bhavishyaVidyaEngine';
import type {
  CrisisResolutionReport,
  TripleConvergenceMonth,
} from '../../lib/bhavishyaMultiReportEngine';
import type { UnifiedLifeForecastReport } from '../../lib/dashaGocharAshtakavargaEngine';
import type {
  PastEventCategory,
  SavedPastMilestone,
} from '../../lib/engagementInsightsEngine';
import type { LalKitabDeepSuiteReport } from '../../lib/lalKitabDeepEngine';
import type { PanchapakshiSchedule } from '../../lib/panchapakshi';
import type { KundaliData } from '../../lib/vedicKundali';
import type { VimshottariResult } from '../../lib/vimshottariDasha';
import type { SavedFamilyProfile } from '../../context/UserProfileContext';
import {
  buildUnified43DayRemedyPlan,
  evaluateTwoPersonCompatibilitySynthesis,
  evaluateUnifiedPrashnaQuestion,
  loadRemedyTrackerState,
  loadSavedPastMilestones,
  runHistoricalBacktestVerification,
  savePastMilestones,
  saveRemedyTrackerState,
  type DecisionOutcomeStatus,
  type PrashnaTopicId,
  type RemedyTrackerState,
  type SavedDecisionJournalEntry,
} from '../../lib/bhavishyaAdvancedSuiteEngine';

export interface JournalSavePayload {
  sourceLabelHi: string;
  sourceLabelEn: string;
  title: string;
  score: number;
  verdictLabel: string;
  formulaStr: string;
  generalLifeImpact: string;
  targetDateIso?: string;
}

// ============================================================================
// 1. CUSTOM QUESTION PRASHNA EVALUATOR (KP 1-249 + RAMAL + SHALAKA + PAKSHI)
// ============================================================================

const PRASHNA_TOPICS: {
  id: PrashnaTopicId;
  hi: string;
  en: string;
  sampleHi: string;
  sampleEn: string;
}[] = [
  {
    id: 'general',
    hi: 'सामान्य निर्णय',
    en: 'General Question',
    sampleHi: 'क्या मेरा सोचा हुआ कार्य अगले ३ माह में सफल होगा?',
    sampleEn: 'Will my planned initiative succeed within the next 3 months?',
  },
  {
    id: 'career',
    hi: 'नौकरी / व्यापार',
    en: 'Career / Business',
    sampleHi: 'क्या इस समय नौकरी बदलना या नया प्रोजेक्ट शुरू करना शुभ रहेगा?',
    sampleEn: 'Is this the right window to switch jobs or launch a new project?',
  },
  {
    id: 'wealth',
    hi: 'धन / निवेश',
    en: 'Wealth / Investment',
    sampleHi: 'क्या आगामी वित्तीय निवेश से सुरक्षित लाभ प्राप्त होगा?',
    sampleEn: 'Will this upcoming financial investment yield safe returns?',
  },
  {
    id: 'marriage',
    hi: 'विवाह / संबंध',
    en: 'Marriage / Bond',
    sampleHi: 'क्या यह प्रस्ताव या संबंध दीर्घकालीन सुख व सामंजस्य देगा?',
    sampleEn: 'Will this proposal or relationship bring lasting harmony?',
  },
  {
    id: 'property',
    hi: 'भूमि / गृह / वाहन',
    en: 'Property / Vehicle',
    sampleHi: 'क्या नया घर या वाहन खरीदने का निर्णय अभी अनुकूल है?',
    sampleEn: 'Is now a favorable period to purchase property or a vehicle?',
  },
  {
    id: 'health',
    hi: 'आरोग्य / सुधार',
    en: 'Health / Recovery',
    sampleHi: 'क्या स्वास्थ्य व ऊर्जा में शीघ्र स्थिर सुधार मिलेगा?',
    sampleEn: 'Will my health and vitality stabilize steadily soon?',
  },
  {
    id: 'travel',
    hi: 'विदेश / यात्रा',
    en: 'Travel / Relocation',
    sampleHi: 'क्या स्थान परिवर्तन या विदेश यात्रा से उन्नति मिलेगी?',
    sampleEn: 'Will relocation or overseas travel open growth opportunities?',
  },
];

export const PrashnaQuestionPanel: React.FC<{
  kundali: KundaliData;
  pakshiSchedule: PanchapakshiSchedule;
  activeNostril: 'left' | 'right';
  refDate: Date;
  languageMode: AppLanguageMode;
  onSaveToJournal?: (payload: JournalSavePayload) => void;
}> = ({
  kundali,
  pakshiSchedule,
  activeNostril,
  refDate,
  languageMode,
  onSaveToJournal,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [topic, setTopic] = useState<PrashnaTopicId>('career');
  const [question, setQuestion] = useState<string>(
    isEn ? PRASHNA_TOPICS[1].sampleEn : PRASHNA_TOPICS[1].sampleHi
  );
  const [seedNumber, setSeedNumber] = useState<number>(108);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const result = useMemo(
    () =>
      evaluateUnifiedPrashnaQuestion({
        question: question.trim() || (isEn ? 'My current decision' : 'मेरा वर्तमान प्रश्न'),
        topic,
        seedNumber,
        kundali,
        pakshiSchedule,
        activeNostril,
        refDate,
      }),
    [question, topic, seedNumber, kundali, pakshiSchedule, activeNostril, refDate, isEn]
  );

  const handleGenerateSeed = () => {
    const t = Date.now();
    const nextSeed = ((t + question.length * 19 + seedNumber * 7) % 249) + 1;
    setSeedNumber(nextSeed);
    setSavedNotice(false);
  };

  const handleSelectTopic = (nextTopic: PrashnaTopicId) => {
    setTopic(nextTopic);
    const meta = PRASHNA_TOPICS.find((item) => item.id === nextTopic);
    if (meta) {
      setQuestion(isEn ? meta.sampleEn : meta.sampleHi);
    }
    setSavedNotice(false);
  };

  const verdictTone: 'good' | 'mixed' | 'caution' =
    result.verdictTier === 'yes'
      ? 'good'
      : result.verdictTier === 'conditional'
        ? 'mixed'
        : 'caution';

  return (
    <section className="flex flex-col gap-4">
      {/* Input Card */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Custom Question Prashna Evaluator · KP 1–249 + Ramal + Shri Ram Shalaka + Pakshi'
                : 'व्यक्तिगत प्रश्न-शास्त्र केंद्र · KP (१–२४९) + रमल + श्री राम शलाका + पंच पक्षी'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Type any specific life question and pick a sacred Horary number between 1 and 249 to synthesize four independent classical Prashna engines.'
                : 'अपना कोई भी विशिष्ट जीवन प्रश्न लिखें और १ से २४९ के बीच एक प्रश्न-अंक चुनें—चार स्वतंत्र प्रश्न-शास्त्र एक साथ संयुक्त फल व स्पष्ट उत्तर देंगे।'}
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'KP 249 · 4-Oracle Prashna' : 'KP २४९ · ४-शास्त्र प्रश्न'}
          </span>
        </div>

        {/* Topic Selector */}
        <div className="flex flex-wrap gap-1.5">
          {PRASHNA_TOPICS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelectTopic(t.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                topic === t.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
              }`}
            >
              {isEn ? t.en : t.hi}
            </button>
          ))}
        </div>

        {/* Question + 1..249 Seed Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end text-xs">
          <label className="lg:col-span-7 flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Your Question (Sankalpa Prashna)' : 'आपका प्रश्न (संकल्प प्रश्न)'}
            </span>
            <input aria-label="Input in Bhavishya Advanced Panels"
              type="text"
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                setSavedNotice(false);
              }}
              placeholder={
                isEn
                  ? 'Ask a clear yes/no or timing question...'
                  : 'अपना स्पष्ट प्रश्न यहाँ लिखें...'
              }
              className="w-full px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
          </label>

          <label className="lg:col-span-2 flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'KP Seed (1–249)' : 'KP अंक (१–२४९)'}
            </span>
            <input aria-label="Enter numeric value"
              type="number"
              min={1}
              max={249}
              value={seedNumber}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (!Number.isNaN(n)) {
                  setSeedNumber(Math.max(1, Math.min(249, Math.round(n))));
                  setSavedNotice(false);
                }
              }}
              className="w-full px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
          </label>

          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateSeed}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-light-primary/60 dark:border-dark-primary/60 bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-semibold whitespace-nowrap hover:bg-light-primary/15 dark:hover:bg-dark-primary/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                casino
              </span>
              <span>{isEn ? 'Draw Sacred Seed' : 'शुभ अंक चुनें'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Unified Prashna Verdict + General Life Impact */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn ? result.verdictLabelEn : result.verdictLabelHi}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn
                  ? `KP Seed #${result.seedNumber} (${result.kpHorary.rashiNameEn} · Sub-Lord ${result.kpHorary.subLordHi})`
                  : `KP अंक #${fmt(result.seedNumber)} (${result.kpHorary.rashiNameHi} · उपनक्षत्र ${result.kpHorary.subLordHi})`}
              </span>
            </div>
            <h4 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              “{result.question}”
            </h4>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? result.generalLifeImpactEn : result.generalLifeImpactHi}
            </p>
            <code className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {result.formulaStr}
            </code>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <SmallResultPill
              percentage={result.unifiedScore}
              label={isEn ? 'Prashna Verdict' : 'संयुक्त प्रश्न फल'}
              tone={verdictTone}
              calculationFormula={result.formulaStr}
              calculationReasonHi={result.generalLifeImpactHi}
              calculationReasonEn={result.generalLifeImpactEn}
              contextTitleHi="व्यक्तिगत प्रश्न-शास्त्र संश्लेषण"
              contextTitleEn="Unified 4-Oracle Prashna"
              size="md"
              showProgressBar={true}
            />

            {onSaveToJournal && (
              <button
                type="button"
                onClick={() => {
                  onSaveToJournal({
                    sourceLabelHi: `प्रश्न-शास्त्र (KP #${result.seedNumber})`,
                    sourceLabelEn: `Prashna (KP #${result.seedNumber})`,
                    title: result.question,
                    score: result.unifiedScore,
                    verdictLabel: isEn ? result.verdictLabelEn : result.verdictLabelHi,
                    formulaStr: result.formulaStr,
                    generalLifeImpact: isEn
                      ? result.generalLifeImpactEn
                      : result.generalLifeImpactHi,
                    targetDateIso: formatDateParam(refDate),
                  });
                  setSavedNotice(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  {savedNotice ? 'check_circle' : 'bookmark_add'}
                </span>
                <span>
                  {savedNotice
                    ? isEn
                      ? 'Saved to Journal'
                      : 'डायरी में सहेजा गया'
                    : isEn
                      ? 'Save to Journal'
                      : 'निर्णय डायरी में सहेजें'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Independent Prashna Engines Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* 1. KP Horary 1-249 */}
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '1. KP Horary (1–249 Sub-Lord)' : '१. KP प्रश्न अंक (१–२४९ उपनक्षत्र)'}
              </span>
              <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                {fmt(result.kpHorary.horaryScore)}%
              </span>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `${result.kpHorary.rashiNameEn} ${(result.kpHorary.horaryLon % 30).toFixed(1)}° · Star ${result.kpHorary.starLordHi} · Sub ${result.kpHorary.subLordHi}`
                : `${result.kpHorary.rashiNameHi} ${fmt((result.kpHorary.horaryLon % 30).toFixed(1))}° · नक्षत्र ${result.kpHorary.starLordHi} · उप ${result.kpHorary.subLordHi}`}
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? result.kpHorary.reasonEn : result.kpHorary.reasonHi}
            </p>
            <div className="mt-1 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-indigo-800 dark:text-indigo-300">
                <span>
                  {isEn ? 'Live KP Ruling Planets Sync' : 'तात्कालिक KP रूलिंग प्लैनेट्स सत्यापन'}
                </span>
                <span className="font-mono tabular-nums">
                  {fmt(result.liveRulingPlanets.alignmentPct)}%
                </span>
              </div>
              <div className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Lagna: ${result.liveRulingPlanets.rulingPlanets.lagnaLord.nameHi} / ★${result.liveRulingPlanets.rulingPlanets.lagnaNakshatraLord.nameHi} · Moon: ${result.liveRulingPlanets.rulingPlanets.moonSignLord.nameHi} / ★${result.liveRulingPlanets.rulingPlanets.moonNakshatraLord.nameHi} · Day: ${result.liveRulingPlanets.rulingPlanets.dayLord.nameHi}`
                  : `लग्न: ${result.liveRulingPlanets.rulingPlanets.lagnaLord.nameHi} (★${result.liveRulingPlanets.rulingPlanets.lagnaNakshatraLord.nameHi}) · चन्द्र: ${result.liveRulingPlanets.rulingPlanets.moonSignLord.nameHi} (★${result.liveRulingPlanets.rulingPlanets.moonNakshatraLord.nameHi}) · वार: ${result.liveRulingPlanets.rulingPlanets.dayLord.nameHi}`}
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? result.liveRulingPlanets.verdictEn : result.liveRulingPlanets.verdictHi}
              </p>
            </div>
          </div>

          {/* 2. Ramal Prashnavali */}
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '2. Ramal Prashnavali' : '२. रमल प्रश्नावली'}
              </span>
              <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                {fmt(result.ramalScore)}%
              </span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? result.ramalSummaryEn : result.ramalSummaryHi}
            </p>
          </div>

          {/* 3. Shri Ram Shalaka */}
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '3. Shri Ram Shalaka Chaupai' : '३. श्री रामचरितमानस शलाका चौपाई'}
              </span>
              <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                {fmt(result.shalakaScore)}%
              </span>
            </div>
            <p className="font-semibold text-light-primary dark:text-dark-primary leading-snug">
              “{result.shalaka.chaupaiHi}”
            </p>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? result.shalaka.verdict.lifeStoryEn : result.shalaka.verdict.lifeStoryHi}
            </p>
          </div>

          {/* 4. Panch-Pakshi + Swara */}
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? '4. Live Panch-Pakshi & Swara' : '४. तात्कालिक पंच-पक्षी व स्वरोदय'}
              </span>
              <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                {fmt(result.pakshiScore)}%
              </span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? result.pakshiNoteEn : result.pakshiNoteHi}
            </p>
            <p className="text-emerald-900 dark:text-emerald-300 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
              <strong>{isEn ? 'Next Step: ' : 'अनुशंसित कदम: '}</strong>
              {isEn ? result.actionStepEn : result.actionStepHi}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 2. HISTORICAL PAST-EVENT ACCURACY BACKTESTER ("VERIFY MY PAST")
// ============================================================================

const PAST_CATEGORIES: { id: PastEventCategory; hi: string; en: string }[] = [
  { id: 'career', hi: 'करियर / पदोन्नति', en: 'Career / Promotion' },
  { id: 'finance', hi: 'धन / संपत्ति लाभ', en: 'Finance / Asset' },
  { id: 'marriage', hi: 'विवाह / संबंध', en: 'Marriage / Bond' },
  { id: 'relocation', hi: 'स्थानांतरण / यात्रा', en: 'Relocation / Travel' },
  { id: 'custom', hi: 'बड़ी उपलब्धि / अन्य', en: 'Major Milestone / Other' },
  { id: 'challenge', hi: 'कठिन परीक्षा / संकट', en: 'Challenge / Test' },
];

export const HistoricalBacktesterPanel: React.FC<{
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  birthDateStr: string;
  birthTimeStr: string;
  birthCity: CityLocation;
  languageMode: AppLanguageMode;
}> = ({
  kundali,
  ashtakavargaReport,
  birthDateStr,
  birthTimeStr,
  birthCity,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [milestones, setMilestones] = useState<SavedPastMilestone[]>(() => {
    const existing = loadSavedPastMilestones();
    if (existing.length > 0) return existing;
    const nowYear = new Date().getFullYear();
    return [
      {
        id: 'preset-career-2y',
        dateStr: `${nowYear - 2}-05-15`,
        category: 'career',
        title: isEn ? 'Career turning point' : 'करियर व कार्यक्षेत्र में बड़ा मोड़',
      },
      {
        id: 'preset-challenge-4y',
        dateStr: `${nowYear - 4}-11-10`,
        category: 'challenge',
        title: isEn ? 'Period of restructuring & pressure' : 'कठिन परिश्रम व पुनर्गठन का दौर',
      },
    ];
  });

  const [newDateStr, setNewDateStr] = useState<string>(`${new Date().getFullYear() - 3}-06-15`);
  const [newCategory, setNewCategory] = useState<PastEventCategory>('custom');
  const [newTitle, setNewTitle] = useState<string>('');

  const verification = useMemo(
    () =>
      runHistoricalBacktestVerification({
        milestones,
        kundali,
        ashtakavargaReport,
        birthDateStr,
        birthTimeStr,
        birthCity,
      }),
    [milestones, kundali, ashtakavargaReport, birthDateStr, birthTimeStr, birthCity]
  );

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDateStr) return;
    const catMeta = PAST_CATEGORIES.find((c) => c.id === newCategory);
    const created: SavedPastMilestone = {
      id: `past-${Date.now()}`,
      dateStr: newDateStr,
      category: newCategory,
      title: newTitle.trim() || (isEn ? catMeta?.en ?? 'Past Event' : catMeta?.hi ?? 'विगत घटना'),
    };
    const next = [created, ...milestones].slice(0, 12);
    setMilestones(next);
    savePastMilestones(next);
    setNewTitle('');
  };

  const handleDelete = (id: string) => {
    const next = milestones.filter((m) => m.id !== id);
    setMilestones(next);
    savePastMilestones(next);
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Past-Event Accuracy Backtester · "Verify My Past"'
                : 'विगत जीवन सत्यापन इंजन · "मेरा अतीत जाँचें"'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Enter real dates from your past to verify how Vimshottari Dasha, exact historical Gochar transits, Sade Sati, and age-matched Lal Kitab Varshaphal aligned with your lived experience.'
                : 'अपने अतीत की वास्तविक तिथियाँ जोड़ें और देखें कि उस दिन की विंशोत्तरी दशा, ऐतिहासिक गोचर, साढ़ेसाती एवं लाल किताब वर्षफल आपके वास्तविक अनुभव से कितने सटीक मेल खाते थे।'}
            </p>
          </div>
          {verification.reports.length > 0 && (
            <SmallResultPill
              percentage={verification.overallCalibrationScore}
              label={isEn ? 'Chart Calibration' : 'कुंडली सटीकता'}
              tone={
                verification.overallCalibrationScore >= 76
                  ? 'good'
                  : verification.overallCalibrationScore >= 60
                    ? 'mixed'
                    : 'caution'
              }
              calculationFormula={`Avg(${verification.reports.map((r) => r.alignmentScore).join(', ')}) = ${verification.overallCalibrationScore}%`}
              calculationReasonHi={`दर्ज किए गए ${verification.reports.length} ऐतिहासिक पड़ावों पर दशा, गोचर व वर्षफल का औसत सामंजस्य ${verification.overallCalibrationScore}% रहा।`}
              calculationReasonEn={`Average historical alignment across ${verification.reports.length} verified life dates is ${verification.overallCalibrationScore}%.`}
              contextTitleHi="ऐतिहासिक सटीकता सत्यापन"
              contextTitleEn="Historical Calibration Score"
              size="md"
              showProgressBar={true}
            />
          )}
        </div>

        {/* Add Event Form */}
        <form
          onSubmit={handleAddMilestone}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end text-xs"
        >
          <label className="sm:col-span-3 flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Event Date' : 'घटना की तिथि'}
            </span>
            <input aria-label="Select date"
              type="date"
              value={newDateStr}
              onChange={(e) => setNewDateStr(e.target.value)}
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
              required
            />
          </label>

          <label className="sm:col-span-3 flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Category' : 'श्रेणी'}
            </span>
            <select aria-label="Select filter mode"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as PastEventCategory)}
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              {PAST_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {isEn ? c.en : c.hi}
                </option>
              ))}
            </select>
          </label>

          <label className="sm:col-span-4 flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'What Happened?' : 'क्या प्रमुख घटना घटी थी?'}
            </span>
            <input aria-label="Input in Bhavishya Advanced Panels"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={
                isEn ? 'e.g. First job, home purchase...' : 'जैसे: नई नौकरी, गृह प्रवेश, स्वास्थ्य सुधार...'
              }
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                add
              </span>
              <span>{isEn ? 'Verify' : 'जाँचें'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Verification Results */}
      <div className="grid grid-cols-1 gap-3">
        {verification.reports.map((rep) => (
          <article
            key={rep.milestone.id}
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3 text-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <strong className="text-light-primary dark:text-dark-primary">
                    {rep.milestone.dateStr}
                  </strong>
                  <span>·</span>
                  <span>
                    {isEn
                      ? `${rep.mahaEn}–${rep.antarEn} Dasha`
                      : `${rep.mahaHi}–${rep.antarHi} दशा`}
                  </span>
                  <span>·</span>
                  <span>
                    {isEn
                      ? `Jup H${rep.jupiterHouseFromMoon} · Sat H${rep.saturnHouseFromMoon} · LK Age ${rep.lalKitabAgeThen}`
                      : `गुरु भाव ${fmt(rep.jupiterHouseFromMoon)} · शनि भाव ${fmt(rep.saturnHouseFromMoon)} · वर्षफल आयु ${fmt(rep.lalKitabAgeThen)}`}
                  </span>
                  {rep.sadeSatiWasActive && (
                    <>
                      <span>·</span>
                      <span className="font-bold text-amber-800 dark:text-amber-300">
                        {isEn ? 'Sade Sati Active' : 'साढ़ेसाती सक्रिय'}
                      </span>
                    </>
                  )}
                </div>
                <h4 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {rep.milestone.title}
                </h4>
              </div>

              <div className="flex items-center gap-2">
                <SmallResultPill
                  percentage={rep.alignmentScore}
                  label={isEn ? 'Match' : 'सटीकता'}
                  tone={rep.alignmentScore >= 75 ? 'good' : 'mixed'}
                  calculationFormula={rep.formulaStr}
                  calculationReasonHi={rep.generalLifeImpactHi}
                  calculationReasonEn={rep.generalLifeImpactEn}
                  contextTitleHi={rep.milestone.title}
                  contextTitleEn={rep.milestone.title}
                  showProgressBar={false}
                />
                <button
                  type="button"
                  onClick={() => handleDelete(rep.milestone.id)}
                  aria-label={isEn ? 'Remove past event' : 'घटना हटाएँ'}
                  className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-700 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    delete_outline
                  </span>
                </button>
              </div>
            </div>

            <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 p-2.5">
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed font-medium">
                {isEn ? rep.generalLifeImpactEn : rep.generalLifeImpactHi}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Astrological Breakdown: ' : 'ज्योतिषीय कारण: '}
                </strong>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? rep.explanationEn : rep.explanationHi}
                </span>
              </div>
              <div>
                <strong className="text-emerald-800 dark:text-emerald-300">
                  {isEn ? 'Takeaway for Future Windows: ' : 'भविष्य के लिए सीख: '}
                </strong>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? rep.futureLessonEn : rep.futureLessonHi}
                </span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

// ============================================================================
// 3. TWO-PERSON / FAMILY COMPATIBILITY CROSS-SYNTHESIS
// ============================================================================

export const TwoPersonCompatibilityPanel: React.FC<{
  personAName: string;
  kundaliA: KundaliData;
  dashaA: VimshottariResult;
  ashtakavargaA: AshtakavargaReport;
  numerologyA: NumerologyReport;
  savedProfiles: SavedFamilyProfile[];
  activeProfileId: string;
  referenceDate: Date;
  languageMode: AppLanguageMode;
}> = ({
  personAName,
  kundaliA,
  dashaA,
  ashtakavargaA,
  numerologyA,
  savedProfiles,
  activeProfileId,
  referenceDate,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const otherProfiles = savedProfiles.filter((p) => p.id !== activeProfileId);
  const [selectedFamilyId, setSelectedFamilyId] = useState<string>(
    otherProfiles[0]?.id ?? 'custom'
  );

  const [partnerName, setPartnerName] = useState<string>(
    otherProfiles[0]?.name ?? (isEn ? 'Partner / Collaborator' : 'जीवनसाथी / सहयोगी')
  );
  const [partnerDate, setPartnerDate] = useState<string>(
    otherProfiles[0]?.birthDateStr ?? '1997-04-22'
  );
  const [partnerTime, setPartnerTime] = useState<string>(
    otherProfiles[0]?.birthTimeStr ?? '10:15'
  );
  const [partnerCityId, setPartnerCityId] = useState<string>(
    otherProfiles[0]?.cityId ?? 'jaipur'
  );

  const handleSelectSaved = (id: string) => {
    setSelectedFamilyId(id);
    const found = savedProfiles.find((p) => p.id === id);
    if (found) {
      setPartnerName(found.name);
      setPartnerDate(found.birthDateStr);
      setPartnerTime(found.birthTimeStr);
      setPartnerCityId(found.cityId);
    }
  };

  const report = useMemo(
    () =>
      evaluateTwoPersonCompatibilitySynthesis({
        personAName: personAName || (isEn ? 'You' : 'स्वयं'),
        kundaliA,
        dashaA,
        ashtakavargaA,
        numerologyA,
        personB: {
          name: partnerName,
          birthDateStr: partnerDate,
          birthTimeStr: partnerTime,
          cityId: partnerCityId,
        },
        referenceDate,
      }),
    [
      personAName,
      isEn,
      kundaliA,
      dashaA,
      ashtakavargaA,
      numerologyA,
      partnerName,
      partnerDate,
      partnerTime,
      partnerCityId,
      referenceDate,
    ]
  );

  const tone: 'good' | 'mixed' | 'caution' =
    report.verdictTier === 'excellent' || report.verdictTier === 'supportive'
      ? 'good'
      : report.verdictTier === 'workable'
        ? 'mixed'
        : 'caution';

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '2-Person / Family Cross-Synthesis · Dasha × Moon-SAV × Numerology × Jaimini'
                : 'द्वि-व्यक्ति एवं पारिवारिक महा-सामंजस्य · दशा × अष्टकवर्ग × अंकशास्त्र × जैमिनी'}
            </h3>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Compare your active chart with a spouse, family member, or business partner across four deep timing & harmony pillars.'
                : 'अपनी कुंडली का जीवनसाथी, परिवारजन या व्यापारिक साझेदार के साथ दशा-लय, चन्द्र-अष्टकवर्ग, मूलांक व जैमिनी दारकारक स्तर पर तुलनात्मक विश्लेषण करें।'}
            </p>
          </div>

          <SmallResultPill
            percentage={report.overallScore}
            label={isEn ? 'Joint Synergy' : 'संयुक्त सामंजस्य'}
            tone={tone}
            calculationFormula={report.formulaStr}
            calculationReasonHi={report.generalLifeImpactHi}
            calculationReasonEn={report.generalLifeImpactEn}
            contextTitleHi={`${report.personAName} × ${report.personBName}`}
            contextTitleEn={`${report.personAName} × ${report.personBName}`}
            size="md"
            showProgressBar={true}
          />
        </div>

        {/* Partner Selector + Custom Input */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {otherProfiles.length > 0 && (
            <label className="flex flex-col gap-1">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Saved Profile' : 'सहेजा परिवारजन'}
              </span>
              <select aria-label="Select option"
                value={selectedFamilyId}
                onChange={(e) => handleSelectSaved(e.target.value)}
                className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
              >
                {otherProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.relationHi})
                  </option>
                ))}
                <option value="custom">{isEn ? 'Custom Person' : 'अन्य व्यक्ति'}</option>
              </select>
            </label>
          )}

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Person 2 Name' : 'द्वितीय व्यक्ति का नाम'}
            </span>
            <input aria-label="Enter name"
              type="text"
              value={partnerName}
              onChange={(e) => {
                setSelectedFamilyId('custom');
                setPartnerName(e.target.value);
              }}
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Birth Date' : 'जन्म तिथि'}
            </span>
            <input aria-label="Select date"
              type="date"
              value={partnerDate}
              onChange={(e) => {
                setSelectedFamilyId('custom');
                setPartnerDate(e.target.value);
              }}
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Birth Time' : 'जन्म समय'}
            </span>
            <input aria-label="Select time"
              type="time"
              value={partnerTime}
              onChange={(e) => {
                setSelectedFamilyId('custom');
                setPartnerTime(e.target.value);
              }}
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Birth City' : 'जन्म स्थान'}
            </span>
            <select aria-label="Select city"
              value={partnerCityId}
              onChange={(e) => {
                setSelectedFamilyId('custom');
                setPartnerCityId(e.target.value);
              }}
              className="px-2.5 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
            >
              {INDIAN_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {isEn ? city.nameEn : city.nameHi}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* General Life Impact Banner */}
        <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 p-3 flex flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[11px]">
            <span className="font-bold text-light-primary dark:text-dark-primary">
              {isEn ? report.verdictLabelEn : report.verdictLabelHi}
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {report.formulaStr}
            </span>
          </div>
          <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed font-medium">
            {isEn ? report.generalLifeImpactEn : report.generalLifeImpactHi}
          </p>
        </div>

        {/* 4 Dimensions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.dimensions.map((dim) => (
            <div
              key={dim.id}
              className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? dim.titleEn : dim.titleHi}
                </span>
                <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {fmt(dim.score)}%
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? dim.metricEn : dim.metricHi}
              </div>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? dim.reasonEn : dim.reasonHi}
              </p>
            </div>
          ))}
        </div>

        {/* 3 Shared Agreements */}
        <div className="rounded border border-emerald-700/25 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/15 p-3 flex flex-col gap-1.5">
          <span className="font-bold text-emerald-900 dark:text-emerald-300">
            {isEn
              ? '3 Practical Harmony Agreements for Both Charts'
              : 'दोनों के लिए ३ व्यावहारिक सामंजस्य सूत्र'}
          </span>
          <ul className="list-disc pl-4 flex flex-col gap-1 text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {(isEn ? report.sharedAgreementsEn : report.sharedAgreementsHi).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 4. CONFLICT-CHECKED 43-DAY REMEDY TRACKER & DAILY CHECKLIST
// ============================================================================

export const Unified43DayRemedyTrackerPanel: React.FC<{
  dasha: VimshottariResult;
  lalKitabSuite: LalKitabDeepSuiteReport;
  crises: CrisisResolutionReport[];
  ayurJyotish: AyurJyotishReport;
  languageMode: AppLanguageMode;
}> = ({ dasha, lalKitabSuite, crises, ayurJyotish, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const plan = useMemo(
    () => buildUnified43DayRemedyPlan({ dasha, lalKitabSuite, crises, ayurJyotish }),
    [dasha, lalKitabSuite, crises, ayurJyotish]
  );

  const [tracker, setTracker] = useState<RemedyTrackerState>(() => loadRemedyTrackerState());
  const todayIso = formatDateParam(new Date());

  const handleCheckInToday = (id: string) => {
    const currentDays = tracker.daysCompleted[id] ?? 0;
    const alreadyToday = tracker.lastCheckedDate[id] === todayIso;
    const nextDays = alreadyToday
      ? Math.max(0, currentDays - 1)
      : Math.min(43, currentDays + 1);
    const next: RemedyTrackerState = {
      daysCompleted: { ...tracker.daysCompleted, [id]: nextDays },
      lastCheckedDate: {
        ...tracker.lastCheckedDate,
        [id]: alreadyToday ? '' : todayIso,
      },
    };
    setTracker(next);
    saveRemedyTrackerState(next);
  };

  const handleResetOne = (id: string) => {
    setTracker((prev) => {
      const next: RemedyTrackerState = {
        daysCompleted: { ...prev.daysCompleted, [id]: 0 },
        lastCheckedDate: { ...prev.lastCheckedDate, [id]: '' },
      };
      saveRemedyTrackerState(next);
      return next;
    });
  };

  const totalPct = Math.round(
    (plan.items.reduce((acc, item) => acc + (tracker.daysCompleted[item.id] ?? 0), 0) /
      (plan.items.length * 43)) *
      100
  );

  return (
    <section className="flex flex-col gap-4 text-xs">
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Conflict-Checked 43-Day Remedy Tracker & Daily Habit Protocol'
                : 'विरोध-मुक्त ४३-दिवसीय उपाय ट्रैकर एवं दैनिक साधना तालिका'}
            </h3>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Deduplicated across Mahadasha, Lal Kitab Rin, Priority Crisis, and Ayur-Jyotish so planetary remedies never clash. Track your 43-day consistency offline.'
                : 'महादशा, लाल किताब ऋण, प्रमुख संकट एवं आयुर्ज्योतिष से विरोध-मुक्त ४ सरल दैनिक उपाय—प्रतिदिन चेक-इन कर अपनी ४३-दिवसीय साधना पूर्ण करें।'}
            </p>
          </div>
          <SmallResultPill
            percentage={totalPct}
            label={isEn ? '43-Day Progress' : '४३-दिवसीय प्रगति'}
            tone={totalPct >= 60 ? 'good' : totalPct >= 20 ? 'mixed' : 'neutral'}
            calculationFormula={`${plan.items.map((i) => `${tracker.daysCompleted[i.id] ?? 0}/43`).join(' + ')} = ${totalPct}%`}
            calculationReasonHi="चारों विरोध-मुक्त उपायों की कुल ४३-दिवसीय नियमितता प्रगति।"
            calculationReasonEn="Combined 43-day completion progress across all four non-conflicting remedies."
            contextTitleHi="४३-दिवसीय साधना संकल्प"
            contextTitleEn="43-Day Protocol Consistency"
            size="md"
            showProgressBar={true}
          />
        </div>

        {/* Conflict Guard & Do-Not-Donate Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded border border-emerald-700/25 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/15 p-3">
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? plan.conflictGuardEn : plan.conflictGuardHi}
            </p>
          </div>
          <div className="rounded border border-amber-700/30 dark:border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 p-3">
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? plan.doNotDonateWarningEn : plan.doNotDonateWarningHi}
            </p>
          </div>
        </div>

        {/* 4 Protocol Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {plan.items.map((item) => {
            const days = tracker.daysCompleted[item.id] ?? 0;
            const doneToday = tracker.lastCheckedDate[item.id] === todayIso;
            const pct = Math.min(100, Math.round((days / 43) * 100));

            return (
              <div
                key={item.id}
                className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{isEn ? item.sourceEn : item.sourceHi}</span>
                    <span className="font-bold text-light-primary dark:text-dark-primary">
                      {fmt(days)} / {fmt(43)} {isEn ? 'days' : 'दिन'}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? item.titleEn : item.titleHi}
                  </h4>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? item.instructionEn : item.instructionHi}
                  </p>
                  <div className="text-[11px] text-light-primary dark:text-dark-primary font-medium">
                    {isEn ? `Timing: ${item.timingEn}` : `समय नियम: ${item.timingHi}`}
                  </div>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                    {isEn ? item.whyItWorksEn : item.whyItWorksHi}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all motion-reduce:transition-none"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleCheckInToday(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-semibold transition-colors cursor-pointer ${
                        doneToday
                          ? 'bg-emerald-700 text-white'
                          : 'border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-primary/10'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        {doneToday ? 'check_circle' : 'add_task'}
                      </span>
                      <span>
                        {doneToday
                          ? isEn
                            ? 'Completed Today'
                            : 'आज पूर्ण हुआ ✓'
                          : isEn
                            ? 'Mark Done Today (+1)'
                            : 'आज पूर्ण चिह्नित करें (+१)'}
                      </span>
                    </button>

                    {days > 0 && (
                      <button
                        type="button"
                        onClick={() => handleResetOne(item.id)}
                        className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-700 cursor-pointer transition-colors"
                      >
                        {isEn ? 'Reset' : 'रीसेट'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 5. SAVED DECISION JOURNAL & OUTCOME ACCURACY LOG
// ============================================================================

export const DecisionJournalPanel: React.FC<{
  entries: SavedDecisionJournalEntry[];
  onUpdateEntry: (id: string, patch: Partial<SavedDecisionJournalEntry>) => void;
  onDeleteEntry: (id: string) => void;
  languageMode: AppLanguageMode;
}> = ({ entries, onUpdateEntry, onDeleteEntry, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [filter, setFilter] = useState<'all' | DecisionOutcomeStatus>('all');

  const resolved = entries.filter((e) => e.outcome !== 'pending');
  const matchedScore =
    resolved.length > 0
      ? Math.round(
          (resolved.reduce(
            (acc, e) => acc + (e.outcome === 'matched' ? 1 : e.outcome === 'partial' ? 0.6 : 0),
            0
          ) /
            resolved.length) *
            100
        )
      : 0;

  const filtered = filter === 'all' ? entries : entries.filter((e) => e.outcome === filter);

  return (
    <section className="flex flex-col gap-4 text-xs">
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Saved Decision Journal & Real-Life Outcome Tracker'
                : 'सहेजी गई निर्णय डायरी एवं वास्तविक परिणाम सत्यापन'}
            </h3>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Save forecasts from Unified Life Forecast, Grand Consensus, or Custom Prashna, then log how real-world outcomes unfolded over time.'
                : 'त्रिसूत्र पूर्वानुमान, महा-निर्णय या व्यक्तिगत प्रश्न से महत्वपूर्ण निष्कर्ष सहेजें और समय के साथ उनके वास्तविक परिणाम दर्ज करें।'}
            </p>
          </div>
          <div className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `${entries.length} Saved · ${resolved.length} Reviewed${resolved.length > 0 ? ` · ${matchedScore}% Match` : ''}`
              : `${fmt(entries.length)} सहेजे · ${fmt(resolved.length)} समीक्षित${resolved.length > 0 ? ` · ${fmt(matchedScore)}% मेल` : ''}`}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', hi: 'सभी', en: 'All' },
              { id: 'pending', hi: 'प्रतीक्षारत', en: 'Pending' },
              { id: 'matched', hi: 'सटीक मेल', en: 'Matched' },
              { id: 'partial', hi: 'आंशिक मेल', en: 'Partial' },
              { id: 'different', hi: 'भिन्न परिणाम', en: 'Different' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap cursor-pointer ${
                filter === f.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? f.en : f.hi}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-8 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'No journal entries yet. Click "Save to Journal" inside Unified Life Forecast, Grand Consensus, or Custom Prashna to start your personal accuracy log.'
              : 'अभी कोई प्रविष्टि नहीं है। त्रिसूत्र पूर्वानुमान, महा-निर्णय या प्रश्न-शास्त्र में "निर्णय डायरी में सहेजें" बटन पर क्लिक करके शुरुआत करें।'}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((entry) => (
              <article
                key={entry.id}
                className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3.5 flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="font-bold text-light-primary dark:text-dark-primary">
                        {isEn ? entry.sourceLabelEn : entry.sourceLabelHi}
                      </span>
                      <span>·</span>
                      <span>{entry.targetDateIso}</span>
                      <span>·</span>
                      <span>{entry.verdictLabel}</span>
                    </div>
                    <h4 className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                      {entry.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                      {fmt(entry.score)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={isEn ? 'Delete entry' : 'प्रविष्टि हटाएँ'}
                      className="p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-700 cursor-pointer transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        delete_outline
                      </span>
                    </button>
                  </div>
                </div>

                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {entry.generalLifeImpact}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 items-center">
                  <div className="sm:col-span-4 flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {isEn ? 'Outcome:' : 'परिणाम:'}
                    </span>
                    <select aria-label="Select option"
                      value={entry.outcome}
                      onChange={(e) =>
                        onUpdateEntry(entry.id, {
                          outcome: e.target.value as DecisionOutcomeStatus,
                        })
                      }
                      className="w-full px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[11px] text-light-on-surface dark:text-dark-on-surface"
                    >
                      <option value="pending">{isEn ? 'Pending' : 'प्रतीक्षारत'}</option>
                      <option value="matched">{isEn ? 'Matched' : 'सटीक मेल'}</option>
                      <option value="partial">{isEn ? 'Partially Matched' : 'आंशिक मेल'}</option>
                      <option value="different">{isEn ? 'Different' : 'भिन्न रहा'}</option>
                    </select>
                  </div>

                  <div className="sm:col-span-8">
                    <input aria-label="Enter note"
                      type="text"
                      value={entry.notes}
                      onChange={(e) => onUpdateEntry(entry.id, { notes: e.target.value })}
                      placeholder={
                        isEn
                          ? 'Add real-life reflection notes...'
                          : 'वास्तविक जीवन का अनुभव या नोट लिखें...'
                      }
                      className="w-full px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[11px] text-light-on-surface dark:text-dark-on-surface"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

// ============================================================================
// 6. STRUCTURED PRINTABLE EXECUTIVE FORECAST DOSSIER MODAL
// ============================================================================

export const BhavishyaForecastDossierModal: React.FC<{
  open: boolean;
  onClose: () => void;
  seekerName: string;
  targetDateIso: string;
  kundali: KundaliData;
  unifiedForecast: UnifiedLifeForecastReport;
  convergence12Months: TripleConvergenceMonth[];
  languageMode: AppLanguageMode;
}> = ({
  open,
  onClose,
  seekerName,
  targetDateIso,
  kundali,
  unifiedForecast,
  convergence12Months,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  if (!open) return null;

  const topMonths = [...convergence12Months]
    .sort((a, b) => b.convergenceScore - a.convergenceScore)
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto overscroll-contain print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Printable Forecast Dossier' : 'प्रिंट योग्य भविष्य महा-दस्तावेज़'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90dvh] overflow-y-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl flex flex-col overscroll-contain">
        {/* Modal Action Bar (hidden on print) */}
        <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              description
            </span>
            <span className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Executive Bhavishya Synthesis Dossier'
                : 'भविष्य महा-संश्लेषण संपूर्ण प्रिंट दस्तावेज़'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                print
              </span>
              <span>{isEn ? 'Print / Save PDF' : 'प्रिंट / PDF सहेजें'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'Close' : 'बंद करें'}
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-5 sm:p-7 flex flex-col gap-5 text-xs text-light-on-surface dark:text-dark-on-surface">
          <header className="pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono tabular-nums text-[11px] uppercase tracking-wider text-light-primary dark:text-dark-primary">
                {isEn ? 'Vedic Multi-Oracle Life Forecast Dossier' : 'वैदिक बहु-शास्त्र जीवन पूर्वानुमान महा-पत्रिका'}
              </span>
              <h2 className="font-headline text-xl font-bold">
                {seekerName || (isEn ? 'Seeker' : 'साधक')} · {targetDateIso}
              </h2>
              <div className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {kundali.lagnaRashiNameHi} लग्न · {kundali.avakahada.janmaRashiHi} ·{' '}
                {kundali.avakahada.janmaNakshatraHi} (चरण {fmt(kundali.avakahada.janmaPada)}) ·{' '}
                {isEn ? unifiedForecast.activeDashaTriadEn : unifiedForecast.activeDashaTriadHi}
              </div>
            </div>

            <div className="text-right font-mono tabular-nums">
              <div className="text-2xl font-bold text-light-primary dark:text-dark-primary">
                {fmt(unifiedForecast.overallScore)}%
              </div>
              <div className="text-[11px] font-semibold">
                {isEn ? unifiedForecast.verdictLabelEn : unifiedForecast.verdictLabelHi}
              </div>
            </div>
          </header>

          {/* General Life Impact */}
          <section className="flex flex-col gap-1.5">
            <h3 className="font-headline text-sm font-bold text-light-primary dark:text-dark-primary">
              {isEn ? '1. General Life Impact (संयुक्त फल)' : '१. संयुक्त फल · सामान्य जीवन प्रभाव'}
            </h3>
            <p className="leading-relaxed font-medium">
              {isEn ? unifiedForecast.generalLifeImpactEn : unifiedForecast.generalLifeImpactHi}
            </p>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? unifiedForecast.executiveSummaryEn : unifiedForecast.executiveSummaryHi}
            </p>
            <code className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {unifiedForecast.overallFormulaStr}
            </code>
          </section>

          {/* 6 Domain Summary */}
          <section className="flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-light-primary dark:text-dark-primary">
              {isEn ? '2. 6-Domain Life Forecast Summary' : '२. ६ प्रमुख जीवन क्षेत्रों का संयुक्त फल'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {unifiedForecast.domainForecasts.map((d) => (
                <div
                  key={d.id}
                  className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{isEn ? d.titleEn : d.titleHi}</span>
                    <span className="font-mono tabular-nums">{fmt(d.unifiedScore)}%</span>
                  </div>
                  <p className="text-[11px] leading-snug">
                    {isEn ? d.generalLifeImpactEn : d.generalLifeImpactHi}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 7-Planet Tri-Correlation Compact Table */}
          <section className="flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-light-primary dark:text-dark-primary">
              {isEn ? '3. 7-Planet Dasha × Gochar × Ashtakavarga Ledger' : '३. सप्तग्रह दशा × गोचर × अष्टकवर्ग संयुक्त फल'}
            </h3>
            <div className="overflow-x-auto overscroll-x-contain">
              <table aria-label="Bhavishya Advanced Panels data table" className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <th scope="col" className="py-1.5 pr-2">{isEn ? 'Planet' : 'ग्रह'}</th>
                    <th scope="col" className="py-1.5 px-2">{isEn ? 'Gochar' : 'गोचर'}</th>
                    <th scope="col" className="py-1.5 px-2 text-right">BAV / SAV</th>
                    <th scope="col" className="py-1.5 px-2 text-right">{isEn ? 'Score' : 'बल'}</th>
                    <th scope="col" className="py-1.5 pl-2">{isEn ? 'General Life Impact' : 'संयुक्त फल'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                  {unifiedForecast.planetRows.map((row) => (
                    <tr key={row.planetKey}>
                      <td className="py-1.5 pr-2 font-bold whitespace-nowrap">
                        {row.symbol} {isEn ? row.nameEn : row.nameHi}
                      </td>
                      <td className="py-1.5 px-2 font-mono tabular-nums whitespace-nowrap">
                        {isEn
                          ? `${row.transitRashiEn} (M-H${row.houseFromMoon})`
                          : `${row.transitRashiHi} (चन्द्र ${fmt(row.houseFromMoon)})`}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {fmt(row.bavBindus)}/8 · {fmt(row.savBindus)}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                        {fmt(row.correlatedScore)}%
                      </td>
                      <td className="py-1.5 pl-2 leading-snug">
                        {isEn ? row.generalLifeImpactEn : row.generalLifeImpactHi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Top 4 Convergence Months */}
          <section className="flex flex-col gap-2">
            <h3 className="font-headline text-sm font-bold text-light-primary dark:text-dark-primary">
              {isEn ? '4. Strongest Upcoming Convergence Windows' : '४. आगामी १२ माह के श्रेष्ठ शुभ अभिसरण माह'}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {topMonths.map((m) => (
                <div
                  key={m.isoMonth}
                  className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-0.5"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{isEn ? m.labelEn : m.labelHi}</span>
                    <span className="font-mono tabular-nums">{fmt(m.convergenceScore)}%</span>
                  </div>
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? m.tierLabelEn : m.tierLabelHi}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
