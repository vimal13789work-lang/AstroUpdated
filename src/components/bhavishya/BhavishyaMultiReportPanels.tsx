import { PlainMeaning } from '../common/PlainMeaning';
import React, { useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { SmallResultPill } from '../common/SmallResultPill';
import type {
  ConsensusDecisionId,
  CrisisId,
  CrisisResolutionReport,
  DiscrepancyResolverReport,
  GrandConsensusDecisionResult,
  KarmicAuditReport,
  LiveTriClockPilotReport,
  TripleConvergenceMonth,
} from '../../lib/bhavishyaMultiReportEngine';

import type { BhavishyaSubViewId } from '../../types/navigation';
import type { JournalSavePayload } from './BhavishyaAdvancedPanels';

const ENGINE_TO_ORACLE_SUBVIEW: Record<string, BhavishyaSubViewId> = {
  kp: 'nakshatra-kp',
  parashari: 'kundali-jyotish',
  lalkitab: 'lal-kitab',
  nadi: 'nandi-nadi',
  numerology: 'ganitiya-ank',
  pakshi: 'panch-pakshi',
  swara: 'prana',
};

// ============================================================================
// 1. GRAND CONSENSUS DECISION ENGINE PANEL (6 DECISIONS x 7 SYSTEMS)
// ============================================================================

export const GrandConsensusDecisionPanel: React.FC<{
  decisions: GrandConsensusDecisionResult[];
  languageMode: AppLanguageMode;
  targetDateIso?: string;
  onChangeSubView?: (sub: BhavishyaSubViewId) => void;
  onSaveToJournal?: (payload: JournalSavePayload) => void;
}> = ({ decisions, languageMode, targetDateIso, onChangeSubView, onSaveToJournal }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [selectedId, setSelectedId] = useState<ConsensusDecisionId>(
    decisions[0]?.id ?? 'career-switch'
  );
  const [savedDecisionId, setSavedDecisionId] = useState<string>('');
  const active = decisions.find((d) => d.id === selectedId) ?? decisions[0];

  if (!active) return null;

  const verdictTone: 'good' | 'mixed' | 'caution' =
    active.verdictTier === 'strong_go'
      ? 'good'
      : active.verdictTier === 'proceed_with_care'
        ? 'mixed'
        : 'caution';

  return (
    <section className="flex flex-col gap-4">
      {/* Header + Decision Picker Strip */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Grand Consensus Decision Engine · 7-System Cross-Audit'
                : 'महा-निर्णय सर्व-सम्मति मैट्रिक्स · ७ स्वतंत्र शास्त्रों का संयुक्त निर्णय'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Select a real-life decision to cross-verify KP, Parashari Dasha+SAV, Lal Kitab 1939, Nandi Nadi, Numerology, Panch Pakshi & Swara Vigyan with transparent formulas.'
                : 'किसी भी जीवन-निर्णय को चुनें और KP, पाराशरी दशा+अष्टकवर्ग, लाल किताब १९३९, नंदी नाड़ी, अंक विद्या, पंच पक्षी व स्वरोदय के संयुक्त तर्क व गणितीय समीकरण देखें।'}
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? '6 Decisions · 7 Engines' : '६ निर्णय · ७ स्वतंत्र इंजन'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {decisions.map((item) => {
            const isSelected = item.id === active.id;
            const scoreColor =
              item.verdictTier === 'strong_go'
                ? 'text-emerald-800 dark:text-emerald-300'
                : item.verdictTier === 'proceed_with_care'
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-rose-800 dark:text-rose-300';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`p-3 rounded-md border text-left transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                    : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface dark:bg-dark-surface hover:border-light-primary/60'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${
                      isSelected
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                      {isEn ? item.titleEn : item.titleHi}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {isEn
                        ? `${item.agreeCount}/${item.totalEngines} Agree`
                        : `${fmt(item.agreeCount)}/${fmt(item.totalEngines)} शास्त्र सहमत`}
                    </span>
                  </div>
                </div>
                <span className={`font-mono text-sm font-bold tabular-nums shrink-0 ${scoreColor}`}>
                  {fmt(item.consensusScore)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Decision Master Verdict + Reasoning */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 min-w-0 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn
                  ? `${active.agreeCount} of ${active.totalEngines} Systems Agree`
                  : `${fmt(active.agreeCount)} / ${fmt(active.totalEngines)} शास्त्र पक्ष में`}
              </span>
              <span>·</span>
              <span>{isEn ? active.verdictLabelEn : active.verdictLabelHi}</span>
              <span>·</span>
              <span>
                {isEn
                  ? `Houses ${active.primaryHouses.join(', ')}`
                  : `लक्ष्य भाव ${active.primaryHouses.map((h) => fmt(h)).join(', ')}`}
              </span>
            </div>
            <h4 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? active.titleEn : active.titleHi}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? active.subtitleEn : active.subtitleHi}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <SmallResultPill
              percentage={active.consensusScore}
              label={isEn ? 'Consensus' : 'सर्व-सम्मति'}
              tone={verdictTone}
              calculationFormula={active.formulaStr}
              calculationReasonHi={active.masterReasoningHi}
              calculationReasonEn={active.masterReasoningEn}
              contextTitleHi={active.titleHi}
              contextTitleEn={active.titleEn}
              size="md"
              showProgressBar={true}
            />
            {onSaveToJournal && (
              <button
                type="button"
                onClick={() => {
                  onSaveToJournal({
                    sourceLabelHi: 'महा-निर्णय सर्व-सम्मति (७ शास्त्र)',
                    sourceLabelEn: 'Grand Consensus (7-System)',
                    title: isEn ? active.titleEn : active.titleHi,
                    score: active.consensusScore,
                    verdictLabel: isEn ? active.verdictLabelEn : active.verdictLabelHi,
                    formulaStr: active.formulaStr,
                    generalLifeImpact: isEn ? active.masterReasoningEn : active.masterReasoningHi,
                    targetDateIso,
                  });
                  setSavedDecisionId(active.id);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  {savedDecisionId === active.id ? 'check_circle' : 'bookmark_add'}
                </span>
                <span>
                  {savedDecisionId === active.id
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

        {/* General Life Impact Callout */}
        <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3 py-2 text-xs">
          <span className="font-bold text-light-primary dark:text-dark-primary">
            {isEn ? 'General Life Impact (संयुक्त फल): ' : 'संयुक्त फल · सामान्य जीवन प्रभाव: '}
          </span>
          <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {active.verdictTier === 'strong_go'
              ? isEn
                ? `With ${active.agreeCount} of ${active.totalEngines} disciplines aligned, real-world execution flows smoothly with higher confidence and lower resistance.`
                : `${fmt(active.agreeCount)}/${fmt(active.totalEngines)} शास्त्रों की सहमति से इस निर्णय में कम अवरोध, बेहतर सहयोग और प्रत्यक्ष प्रगति मिलने की प्रबल संभावना है।`
              : active.verdictTier === 'proceed_with_care'
                ? isEn
                  ? `Mixed planetary alignment means progress is attainable, but clear paperwork, realistic pacing, and backup buffers protect everyday peace.`
                  : `मिश्रित सहमति दर्शाती है कि सफलता संभव है, पर जल्दबाज़ी से बचकर लिखित स्पष्टता व योजनाबद्ध गति रखने से अनावश्यक तनाव टलेगा।`
                : isEn
                  ? `Forcing this step now risks avoidable financial or emotional strain—waiting for a stronger convergence window preserves resources and peace.`
                  : `अभी दबाव डालकर यह कदम उठाने से अनावश्यक मानसिक या आर्थिक खिंचाव हो सकता है—अनुकूल माह की प्रतीक्षा करना अधिक सुरक्षित रहेगा।`}
          </span>
        </div>

        {/* Master Reasoning + Actionable Step */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 font-bold text-light-primary dark:text-dark-primary">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                psychology
              </span>
              <span>{isEn ? 'Master Cross-Report Reasoning' : 'संयुक्त निर्णय का मुख्य तर्क'}</span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? active.masterReasoningEn : active.masterReasoningHi}
            </p>
            <PlainMeaning reading={active.plain} />
            <code className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 break-all">
              {active.formulaStr}
            </code>
          </div>

          <div className="rounded-md border border-emerald-700/30 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-900 dark:text-emerald-300">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                task_alt
              </span>
              <span>{isEn ? 'Recommended Next Action' : 'अनुशंसित व्यावहारिक कदम'}</span>
            </div>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? active.actionStepEn : active.actionStepHi}
            </p>
            <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-emerald-700/20">
              {isEn
                ? `Supportive: ${active.agreeCount} · Neutral: ${active.mixedCount} · Caution: ${active.cautionCount}`
                : `अनुकूल: ${fmt(active.agreeCount)} · संतुलित: ${fmt(active.mixedCount)} · सावधानी: ${fmt(active.cautionCount)}`}
            </div>
          </div>
        </div>

        {/* Engine-by-Engine Breakdown Table */}
        <div className="flex flex-col gap-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? '7-Engine Vote & Reasoning Breakdown' : '७ शास्त्रों का पृथक मत, सूत्र एवं कारण'}
          </h5>
          <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 overflow-hidden">
            {active.engineBreakdowns.map((eng) => {
              const voteTone =
                eng.vote === 'favorable'
                  ? 'good'
                  : eng.vote === 'mixed'
                    ? 'mixed'
                    : 'caution';
              const voteText =
                eng.vote === 'favorable'
                  ? isEn
                    ? 'Supportive'
                    : 'पक्ष में'
                  : eng.vote === 'mixed'
                    ? isEn
                      ? 'Neutral'
                      : 'संतुलित'
                    : isEn
                      ? 'Caution'
                      : 'सावधानी';

              return (
                <div
                  key={eng.engineId}
                  className="p-3 bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 text-xs"
                >
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? eng.engineNameEn : eng.engineNameHi}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        · {voteText}
                      </span>
                      {onChangeSubView && ENGINE_TO_ORACLE_SUBVIEW[eng.engineId] && (
                        <button
                          type="button"
                          onClick={() => onChangeSubView(ENGINE_TO_ORACLE_SUBVIEW[eng.engineId])}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                        >
                          <span>{isEn ? 'Open Oracle' : 'शास्त्र खोलें'}</span>
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                            arrow_forward
                          </span>
                        </button>
                      )}
                    </div>
                    <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {isEn ? eng.reasonEn : eng.reasonHi}
                    </p>
                    <code className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {eng.formula}
                    </code>
                  </div>
                  <div className="shrink-0 self-end sm:self-start">
                    <SmallResultPill
                      percentage={eng.score}
                      label={voteText}
                      tone={voteTone}
                      calculationFormula={eng.formula}
                      calculationReasonHi={eng.reasonHi}
                      calculationReasonEn={eng.reasonEn}
                      contextTitleHi={eng.engineNameHi}
                      contextTitleEn={eng.engineNameEn}
                      showProgressBar={true}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 2. MULTI-ORACLE DISCREPANCY & CONFLICT RESOLVER PANEL
// ============================================================================

export const DiscrepancyResolverPanel: React.FC<{
  report: DiscrepancyResolverReport;
  languageMode: AppLanguageMode;
}> = ({ report, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  return (
    <section className="flex flex-col gap-4">
      {/* Header Summary + 5 Layer Strip */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Multi-Oracle Discrepancy & Conflict Resolver'
                : 'विरोधाभास समाधान केंद्र · ५ भविष्य परतों का तुलनात्मक निदान'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? report.summaryEn : report.summaryHi}
            </p>
            <PlainMeaning reading={report.plain} />
          </div>

          <SmallResultPill
            percentage={report.coherenceScore}
            label={isEn ? 'Coherence' : 'शास्त्र सामंजस्य'}
            tone={
              report.coherenceScore >= 78
                ? 'good'
                : report.coherenceScore >= 60
                  ? 'mixed'
                  : 'caution'
            }
            calculationFormula={report.coherenceFormula}
            calculationReasonHi={report.summaryHi}
            calculationReasonEn={report.summaryEn}
            contextTitleHi="५-परत विरोधाभास सूचकांक"
            contextTitleEn="5-Layer Cross-Oracle Coherence"
            size="md"
            showProgressBar={true}
          />
        </div>

        {/* General Life Impact */}
        <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3 py-2 text-xs">
          <span className="font-bold text-light-primary dark:text-dark-primary">
            {isEn ? 'General Life Impact (संयुक्त फल): ' : 'संयुक्त फल · सामान्य जीवन प्रभाव: '}
          </span>
          <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {report.coherenceScore >= 78
              ? isEn
                ? 'All five timing layers pull in a unified direction—your daily choices feel clear, grounded, and free of internal tug-of-war.'
                : 'पाँचों भविष्य परतें एक ही दिशा में हैं—दैनिक निर्णयों में भ्रम कम रहेगा और प्रयासों का सीधा परिणाम मिलेगा।'
              : isEn
                ? 'Some timing layers diverge (e.g., long-term Dasha vs. short-term transit/body rhythm)—pacing long-term goals steadily while honoring daily energy prevents burnout.'
                : 'दीर्घकालीन दशा और तात्कालिक गोचर/शारीरिक लय में अंतर है—बड़े लक्ष्यों पर शांत गति से चलते हुए दैनिक थकान व जल्दबाज़ी से बचना श्रेष्ठ रहेगा।'}
          </span>
        </div>

        {/* 5 Predictive Layers Comparison Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {report.layers.map((layer) => (
            <div
              key={layer.id}
              className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col justify-between gap-2 text-xs"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-mono tabular-nums uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? layer.timeframeEn : layer.timeframeHi}
                </span>
                <h4 className="font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                  {isEn ? layer.nameEn : layer.nameHi}
                </h4>
                <span className="text-[11px] text-light-primary dark:text-dark-primary">
                  {isEn ? layer.engineLabelEn : layer.engineLabelHi}
                </span>
              </div>

              <div className="flex flex-col gap-1.5 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Layer Index' : 'परत बल'}
                  </span>
                  <SmallResultPill
                    percentage={layer.score}
                    label=""
                    calculationFormula={layer.formula}
                    calculationReasonHi={layer.detailHi}
                    calculationReasonEn={layer.detailEn}
                    contextTitleHi={layer.nameHi}
                    contextTitleEn={layer.nameEn}
                    showProgressBar={false}
                  />
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                  {isEn ? layer.detailEn : layer.detailHi}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pairwise Conflict & Bridge Resolution Cards */}
      <div className="grid grid-cols-1 gap-3">
        {report.resolutions.map((card) => {
          const sevText =
            card.severity === 'conflict'
              ? isEn
                ? 'Active Divergence'
                : 'स्पष्ट विरोधाभास'
              : card.severity === 'tension'
                ? isEn
                  ? 'Mild Tension'
                  : 'मध्यम अंतर'
                : isEn
                  ? 'Aligned Harmony'
                  : 'पूर्ण सामंजस्य';

          const sevClass =
            card.severity === 'conflict'
              ? 'text-rose-800 dark:text-rose-300'
              : card.severity === 'tension'
                ? 'text-amber-800 dark:text-amber-300'
                : 'text-emerald-800 dark:text-emerald-300';

          return (
            <article
              key={card.id}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <div className="flex flex-col gap-0.5">
                  <h4 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? card.pairTitleEn : card.pairTitleHi}
                  </h4>
                  <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? card.layerANameEn : card.layerANameHi}:{' '}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {fmt(card.layerAScore)}%
                    </strong>{' '}
                    vs. {isEn ? card.layerBNameEn : card.layerBNameHi}:{' '}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {fmt(card.layerBScore)}%
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
                  <span className={`font-bold ${sevClass}`}>{sevText}</span>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    · Δ {fmt(card.gapPoints)} {isEn ? 'pts' : 'अंक'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-bold text-light-primary dark:text-dark-primary">
                    {isEn ? 'Why These Two Reports Differ' : 'दोनों रिपोर्टों में अंतर का कारण'}
                  </span>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? card.whyDisagreeEn : card.whyDisagreeHi}
                  </p>
                  <PlainMeaning reading={card.plain} />
                </div>

                <div className="flex flex-col gap-1 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-2.5">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Decision Priority Hierarchy' : 'प्राथमिकता का शास्त्रीय नियम'}
                  </span>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? card.priorityRuleEn : card.priorityRuleHi}
                  </p>
                </div>

                <div className="flex flex-col gap-1 rounded border border-emerald-700/25 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/20 p-2.5">
                  <span className="font-bold text-emerald-900 dark:text-emerald-300">
                    {isEn ? 'Actionable Bridge Remedy' : 'सामंजस्य हेतु सेतु उपाय'}
                  </span>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? card.bridgeRemedyEn : card.bridgeRemedyHi}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

// ============================================================================
// 3. 12-MONTH TRIPLE CONVERGENCE TIMELINE PANEL
// ============================================================================

export const TripleConvergenceTimelinePanel: React.FC<{
  months: TripleConvergenceMonth[];
  languageMode: AppLanguageMode;
}> = ({ months, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const bestMonthDefault =
    months.find((m) => m.convergenceTier === 'triple_golden')?.monthIndex ?? 0;
  const [selectedIdx, setSelectedIdx] = useState<number>(bestMonthDefault);
  const active = months[selectedIdx] ?? months[0];

  if (!active) return null;

  const goldenCount = months.filter((m) => m.convergenceTier === 'triple_golden').length;
  const cautionCount = months.filter((m) => m.convergenceTier === 'dual_caution').length;

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '12-Month Multi-Stream Convergence Timeline'
                : 'त्रिकाल बहु-शास्त्र अभिसरण कालक्रम · आगामी १२ माह'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Overlays Parashari Dasha+Gochar+SAV, Numerology Personal Months (1–9), and Lal Kitab Varshaphal activation. Click any month to inspect exact cross-stream math.'
                : 'पाराशरी दशा+गोचर+अष्टकवर्ग, अंकशास्त्र पर्सनल मंथ (१–९) एवं लाल किताब सूर्य-वर्षफल का संयुक्त मानचित्र। किसी भी माह पर क्लिक कर विस्तृत तर्क देखें।'}
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="text-emerald-800 dark:text-emerald-300 font-bold">
              {fmt(goldenCount)} {isEn ? 'Golden' : 'स्वर्ण माह'}
            </span>
            {' · '}
            <span className="text-rose-800 dark:text-rose-300 font-bold">
              {fmt(cautionCount)} {isEn ? 'Caution' : 'सावधानी माह'}
            </span>
          </div>
        </div>

        {/* Interactive 12-Month Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {months.map((m) => {
            const isSel = m.monthIndex === active.monthIndex;
            const barClass =
              m.convergenceTier === 'triple_golden'
                ? 'bg-emerald-600 dark:bg-emerald-400'
                : m.convergenceTier === 'dual_support'
                  ? 'bg-teal-600 dark:bg-teal-400'
                  : m.convergenceTier === 'balanced'
                    ? 'bg-amber-600 dark:bg-amber-400'
                    : 'bg-rose-600 dark:bg-rose-400';

            return (
              <button
                key={m.isoMonth}
                type="button"
                onClick={() => setSelectedIdx(m.monthIndex)}
                className={`p-2.5 rounded-md border text-left transition-colors flex flex-col gap-1.5 cursor-pointer ${
                  isSel
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                    : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface dark:bg-dark-surface hover:border-light-primary/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? m.labelEn : m.labelHi}
                  </span>
                  <span className="font-mono text-xs font-bold tabular-nums text-light-primary dark:text-dark-primary">
                    {fmt(m.convergenceScore)}%
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full ${barClass}`}
                    style={{ width: `${m.convergenceScore}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>
                    {fmt(m.alignedPositiveCount)}/3 {isEn ? 'Sync' : 'शुभ'}
                  </span>
                  <span>
                    {m.isBirthdayTurnover
                      ? isEn
                        ? '★ Varsh'
                        : '★ वर्षफल'
                      : `PM ${fmt(m.personalMonthNum)}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Month Deep Inspector */}
        <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-4 flex flex-col gap-3.5 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-2.5 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="font-bold text-light-primary dark:text-dark-primary">
                  {isEn ? active.tierLabelEn : active.tierLabelHi}
                </span>
                <span>·</span>
                <span>
                  {isEn
                    ? `${active.alignedPositiveCount} of 3 Streams Positive`
                    : `${fmt(active.alignedPositiveCount)} / ३ शास्त्र धाराएँ अनुकूल`}
                </span>
                {active.isBirthdayTurnover && (
                  <>
                    <span>·</span>
                    <span className="font-bold text-amber-800 dark:text-amber-300">
                      {isEn
                        ? `Annual Birthday Varshaphal Age ${active.lalKitabRunningAge}`
                        : `जन्म-माह वर्षफल परिवर्तन (आयु ${fmt(active.lalKitabRunningAge)})`}
                    </span>
                  </>
                )}
              </div>
              <h4 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? active.labelEn : active.labelHi} — {isEn ? active.parashariPoint.mahaEn : active.parashariPoint.mahaHi} /{' '}
                {isEn ? active.parashariPoint.antarEn : active.parashariPoint.antarHi} {isEn ? 'Dasha' : 'दशा'}
              </h4>
            </div>

            <SmallResultPill
              percentage={active.convergenceScore}
              label={isEn ? 'Convergence' : 'त्रिकाल अभिसरण'}
              tone={
                active.convergenceTier === 'triple_golden' || active.convergenceTier === 'dual_support'
                  ? 'good'
                  : active.convergenceTier === 'balanced'
                    ? 'mixed'
                    : 'caution'
              }
              calculationFormula={active.formulaStr}
              calculationReasonHi={active.reasoningHi}
              calculationReasonEn={active.reasoningEn}
              contextTitleHi={`${active.labelHi} अभिसरण`}
              contextTitleEn={`${active.labelEn} Convergence`}
              size="md"
              showProgressBar={true}
            />
          </div>

          {/* 3 Streams Side-by-Side */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '1. Parashari Dasha + Gochar' : '१. पाराशरी दशा + गोचर + SAV'}
                </span>
                <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {fmt(active.parashariScore)}%
                </span>
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn ? active.parashariPoint.bestForEn : active.parashariPoint.bestForHi}
              </p>
              <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Jup H${active.parashariPoint.jupiterHouseFromMoon} · Sat H${active.parashariPoint.saturnHouseFromMoon} · Sun H${active.parashariPoint.sunHouseFromLagna}`
                  : `गुरु भाव ${fmt(active.parashariPoint.jupiterHouseFromMoon)} · शनि भाव ${fmt(active.parashariPoint.saturnHouseFromMoon)} · सूर्य भाव ${fmt(active.parashariPoint.sunHouseFromLagna)}`}
              </span>
            </div>

            <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `2. Numerology Month #${active.personalMonthNum}`
                    : `२. अंकशास्त्र पर्सनल मंथ ${fmt(active.personalMonthNum)}`}
                </span>
                <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {fmt(active.numerologyScore)}%
                </span>
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn ? active.numerologyThemeEn : active.numerologyThemeHi}
              </p>
            </div>

            <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `3. Lal Kitab (Age ${active.lalKitabRunningAge})`
                    : `३. लाल किताब वर्षफल (आयु ${fmt(active.lalKitabRunningAge)})`}
                </span>
                <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                  {fmt(active.lalKitabScore)}%
                </span>
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn ? active.lalKitabNoteEn : active.lalKitabNoteHi}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 p-2.5 flex flex-col gap-1">
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn ? 'General Life Impact (संयुक्त फल):' : 'संयुक्त फल · इस माह का जीवन प्रभाव:'}
              </span>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? active.reasoningEn : active.reasoningHi}
              </p>
              <PlainMeaning reading={active.plain} />
            </div>
            <div className="rounded border border-amber-700/25 dark:border-amber-500/25 bg-amber-50/40 dark:bg-amber-950/20 p-2.5 flex flex-col gap-1">
              <span className="font-bold text-amber-900 dark:text-amber-300">
                {isEn ? 'Caution / Guardrail for this Month:' : 'इस माह की प्रमुख सावधानी:'}
              </span>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? active.parashariPoint.cautionEn : active.parashariPoint.cautionHi}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 4. KARMIC DEBT & SOUL CONTRACT AUDITOR PANEL
// ============================================================================

export const KarmicDebtAuditorPanel: React.FC<{
  audit: KarmicAuditReport;
  languageMode: AppLanguageMode;
}> = ({ audit, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  return (
    <section className="flex flex-col gap-4">
      {/* Overview + Jaimini Soul Coordinates */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-2xl">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Karmic Debt & Soul Contract Cross-Auditor'
                : 'कर्मिक ऋण एवं पूर्वजन्म अनुबंध महा-समीक्षा'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn
                ? 'Cross-audits Lal Kitab 9 Extended Rins, Maharishi Jaimini Chara Karakas, Nandi Nadi Rahu–Ketu Axis, and Palmistry resilience into one 43-day clearance protocol.'
                : 'लाल किताब के ९ कर्मिक ऋण, महर्षि जैमिनी चर कारक, नंदी नाड़ी राहु-केतु अक्ष एवं हस्तरेखा के संश्लेषण से जीवन में बार-बार आने वाले पैटर्न व ४३-दिवसीय शुद्धि विधान।'}
            </p>
          </div>

          <SmallResultPill
            percentage={audit.karmicClarityScore}
            label={isEn ? 'Karmic Clarity' : 'कर्मिक शुद्धि'}
            tone={
              audit.karmicClarityScore >= 76
                ? 'good'
                : audit.karmicClarityScore >= 58
                  ? 'mixed'
                  : 'caution'
            }
            calculationFormula={audit.formulaStr}
            calculationReasonHi={audit.recurringCyclePatternHi}
            calculationReasonEn={audit.recurringCyclePatternEn}
            contextTitleHi="कर्मिक ऋण व अनुबंध सूचकांक"
            contextTitleEn="Karmic Debt Clarity Index"
            size="md"
            showProgressBar={true}
          />
        </div>

        {/* Soul Coordinates Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-0.5">
            <span className="text-[10px] font-mono tabular-nums uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Jaimini Atmakaraka (Soul)' : 'जैमिनी आत्मकारक (AK)'}
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? audit.atmakarakaEn : audit.atmakarakaHi}
            </span>
            <span className="text-[11px] text-light-primary dark:text-dark-primary">
              {isEn ? 'Ishta: ' : 'इष्ट देव: '}
              {audit.ishtaDevataHi}
            </span>
          </div>

          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-0.5">
            <span className="text-[10px] font-mono tabular-nums uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Gnatikaraka & Darakaraka' : 'ज्ञातिकारक (GK) व दारकारक (DK)'}
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              GK: {isEn ? audit.gnatikarakaEn : audit.gnatikarakaHi}
            </span>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              DK: {isEn ? audit.darakarakaEn : audit.darakarakaHi}
            </span>
          </div>

          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-0.5">
            <span className="text-[10px] font-mono tabular-nums uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Nadi Rahu–Ketu Axis' : 'नंदी नाड़ी राहु-केतु अक्ष'}
            </span>
            <span className="font-bold font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Rahu H${audit.rahuHouse} / Ketu H${audit.ketuHouse}`
                : `राहु भाव ${fmt(audit.rahuHouse)} / केतु भाव ${fmt(audit.ketuHouse)}`}
            </span>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? `Karakamsha: ${audit.karakamshaRashiHi}` : `कारकांश: ${audit.karakamshaRashiHi}`}
            </span>
          </div>

          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-0.5">
            <span className="text-[10px] font-mono tabular-nums uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Lal Kitab 9-Rin Status' : 'लाल किताब ९-ऋण स्थिति'}
            </span>
            <span className="font-bold font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `${audit.activeRinCount} Active · ${audit.totalRinCount - audit.activeRinCount} Clear`
                : `${fmt(audit.activeRinCount)} सक्रिय · ${fmt(audit.totalRinCount - audit.activeRinCount)} मुक्त`}
            </span>
            <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
              {isEn ? '100% Sattvic Household Fixes' : '१००% सात्त्विक घरेलू निवारण'}
            </span>
          </div>
        </div>

        {/* Recurring Pattern & Axis Reasoning */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1">
            <span className="font-bold text-light-primary dark:text-dark-primary">
              {isEn ? 'Why Certain Life Patterns Repeat Every 3–4 Years' : 'जीवन में हर ३–४ वर्ष में समान पैटर्न क्यों दोहराते हैं?'}
            </span>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? audit.recurringCyclePatternEn : audit.recurringCyclePatternHi}
            </p>
          </div>
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-1">
            <span className="font-bold text-light-primary dark:text-dark-primary">
              {isEn ? 'Rahu–Ketu Soul Contract & Palmistry Verification' : 'राहु-केतु अनुबंध एवं हस्तरेखा सत्यापन'}
            </span>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? audit.nadiAxisLessonEn : audit.nadiAxisLessonHi}{' '}
              {isEn ? audit.palmKarmicLinkEn : audit.palmKarmicLinkHi}
            </p>
            <PlainMeaning reading={audit.plain} />
          </div>
        </div>
      </div>

      {/* Active Lal Kitab Rins List */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
          <h4 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Active vs. Clear Karmic Rins (Lal Kitab 1939)' : 'सक्रिय बनाम मुक्त कर्मिक ऋण (लाल किताब १९३९)'}
          </h4>
          <span className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `${audit.activeRins.length} Active / ${audit.clearRins.length} Clear`
              : `${fmt(audit.activeRins.length)} सक्रिय / ${fmt(audit.clearRins.length)} मुक्त`}
          </span>
        </div>

        {audit.activeRins.length === 0 ? (
          <p className="text-emerald-800 dark:text-emerald-300 font-medium">
            {isEn
              ? 'Remarkable alignment: none of the 9 heavy Lal Kitab Karmic Rins are triggered in your natal chart.'
              : 'शुभ योग: आपकी जन्म-कुंडली में लाल किताब के ९ प्रमुख कर्मिक ऋणों में से कोई भी भारी ऋण सक्रिय नहीं है।'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {audit.activeRins.map((rin) => (
              <div
                key={rin.id}
                className="rounded border border-amber-700/35 dark:border-amber-500/35 bg-amber-50/40 dark:bg-amber-950/20 p-3 flex flex-col gap-1.5"
              >
                <div className="font-bold text-amber-950 dark:text-amber-200">
                  {isEn ? rin.nameEn : rin.nameHi}
                </div>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <strong>{isEn ? 'Trigger Reason: ' : 'सक्रियता का कारण: '}</strong>
                  {isEn ? rin.triggerEn : rin.triggerHi}
                </p>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  <strong>{isEn ? 'Life Effect: ' : 'प्रभाव: '}</strong>
                  {isEn ? rin.badIfPresentEn : rin.badIfPresentHi}
                </p>
                <p className="text-emerald-900 dark:text-emerald-300 pt-1 border-t border-amber-700/20">
                  <strong>{isEn ? 'Household Remedy: ' : 'घरेलू उपाय: '}</strong>
                  {isEn ? rin.remedyEn : rin.remedyHi}
                </p>
              </div>
            ))}
          </div>
        )}

        {audit.clearRins.length > 0 && (
          <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <strong className="text-emerald-800 dark:text-emerald-300">
              {isEn ? 'Clear / Protected Rins: ' : 'मुक्त एवं सुरक्षित ऋण: '}
            </strong>
            {audit.clearRins.map((r) => (isEn ? r.nameEn : r.nameHi)).join(' · ')}
          </div>
        )}
      </div>

      {/* 43-Day Pure Sattvic Clearance Protocol */}
      <div className="rounded-md border border-emerald-700/30 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15 p-4 flex flex-col gap-3 text-xs">
        <h4 className="font-headline text-sm font-bold text-emerald-900 dark:text-emerald-200">
          {isEn
            ? '43-Day Household Karmic Clearance Protocol (Non-Commercial)'
            : '४३-दिवसीय सात्त्विक कर्मिक शुद्धि संकल्प (पूर्णतः घरेलू व निःशुल्क)'}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {audit.clearanceProtocol43Day.map((item, idx) => (
            <div
              key={idx}
              className="rounded border border-emerald-700/25 dark:border-emerald-500/25 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex flex-col gap-1.5"
            >
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                {fmt(idx + 1)}. {isEn ? item.titleEn : item.titleHi}
              </span>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? item.stepEn : item.stepHi}
              </p>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                {isEn ? item.whyEn : item.whyHi}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 5. LIVE 24-HOUR TRI-CLOCK PILOT PANEL (PAKSHI + HORA + SWARA)
// ============================================================================

export const LiveTriClockPilotPanel: React.FC<{
  pilot: LiveTriClockPilotReport;
  languageMode: AppLanguageMode;
}> = ({ pilot, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [selectedSlotId, setSelectedSlotId] = useState<string>(pilot.currentEntry.slot.id);
  const inspected =
    pilot.slots.find((s) => s.slot.id === selectedSlotId) ?? pilot.currentEntry;

  const cur = pilot.currentEntry;

  return (
    <section className="flex flex-col gap-4">
      {/* Live Now Banner */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-2xl">
            <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Natal Bird: ${pilot.userBirdEn} (${pilot.userBirdElementEn}) · ${pilot.peakCountToday} Triple-Green Slots Today`
                : `जन्म पक्षी: ${pilot.userBirdHi} (${pilot.userBirdElementHi}) · आज ${fmt(pilot.peakCountToday)} त्रि-घड़ी स्वर्ण याम`}
            </div>
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Live 24-Hour Tri-Clock Pilot (Panch-Pakshi · Hora · Swara)'
                : 'दैनिक त्रि-घड़ी लाइव पायलट (पंच पक्षी · होरा · स्वरोदय)'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? cur.reasoningEn : cur.reasoningHi}
            </p>
            <PlainMeaning reading={cur.plain} />
          </div>

          <SmallResultPill
            percentage={cur.triClockScore}
            label={isEn ? 'Live Tri-Clock' : 'वर्तमान त्रि-घड़ी'}
            tone={
              cur.verdictTier === 'triple_green'
                ? 'good'
                : cur.verdictTier === 'steady'
                  ? 'mixed'
                  : 'caution'
            }
            calculationFormula={cur.formulaStr}
            calculationReasonHi={cur.reasoningHi}
            calculationReasonEn={cur.reasoningEn}
            contextTitleHi="तात्कालिक त्रि-घड़ी सामंजस्य"
            contextTitleEn="Live Tri-Clock Resonance"
            size="md"
            showProgressBar={true}
          />
        </div>

        {/* Now vs Next Peak Quick Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-1">
            <span className="text-[10px] font-mono tabular-nums uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Active Window Right Now' : 'वर्तमान सक्रिय याम'}
            </span>
            <span className="font-mono tabular-nums font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
              {cur.slot.timeRangeLabel}
            </span>
            <span className="font-semibold text-light-primary dark:text-dark-primary">
              {isEn ? cur.verdictLabelEn : cur.verdictLabelHi}
            </span>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? cur.slot.activity.nameEn : cur.slot.activity.nameHi} · {cur.slot.horaPlanetHi} ·{' '}
              {isEn ? cur.swaraLabelEn.split(' (')[0] : cur.swaraLabelHi.split(' (')[0]}
            </span>
          </div>

          <div className="rounded border border-emerald-700/30 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 flex flex-col gap-1">
            <span className="text-[10px] font-mono tabular-nums uppercase text-emerald-900 dark:text-emerald-300">
              {isEn ? 'Next Peak Triple-Green Window' : 'अगला श्रेष्ठ त्रि-घड़ी स्वर्ण याम'}
            </span>
            {pilot.nextPeakEntry ? (
              <>
                <span className="font-mono tabular-nums font-bold text-sm text-emerald-900 dark:text-emerald-200">
                  {pilot.nextPeakEntry.slot.timeRangeLabel}
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `${pilot.nextPeakEntry.slot.activity.nameEn} (${pilot.nextPeakEntry.triClockScore}%)`
                    : `${pilot.nextPeakEntry.slot.activity.nameHi} (${fmt(pilot.nextPeakEntry.triClockScore)}%)`}
                </span>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pilot.nextPeakEntry.slot.horaPlanetHi} ·{' '}
                  {isEn
                    ? pilot.nextPeakEntry.swaraLabelEn.split(' (')[0]
                    : pilot.nextPeakEntry.swaraLabelHi.split(' (')[0]}
                </span>
              </>
            ) : (
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Steady flow across today’s slots.' : 'आज सभी याम संतुलित हैं।'}
              </span>
            )}
          </div>

          <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-1">
            <span className="text-[10px] font-mono tabular-nums uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Immediate Action Guidance' : 'इस समय क्या करें / क्या टालें'}
            </span>
            <p className="text-emerald-900 dark:text-emerald-300">
              <strong>{isEn ? 'Do: ' : 'करें: '}</strong>
              {isEn ? cur.bestUseEn : cur.bestUseHi}
            </p>
            <p className="text-rose-800 dark:text-rose-300">
              <strong>{isEn ? 'Avoid: ' : 'टालें: '}</strong>
              {isEn ? cur.avoidEn : cur.avoidHi}
            </p>
          </div>
        </div>

        {/* Full 10-Slot Day + Night Interactive Timeline */}
        <div className="flex flex-col gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Full 10-Yama Day & Night Schedule (Click Any Slot for Math & Advice)'
              : 'संपूर्ण १० दिवारात्रि याम सारणी (गणना व निर्देश हेतु किसी भी याम पर क्लिक करें)'}
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {pilot.slots.map((entry) => {
              const isSel = entry.slot.id === inspected.slot.id;
              const toneClass =
                entry.verdictTier === 'triple_green'
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : entry.verdictTier === 'steady'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-rose-800 dark:text-rose-300';

              return (
                <button
                  key={entry.slot.id}
                  type="button"
                  onClick={() => setSelectedSlotId(entry.slot.id)}
                  className={`p-2.5 rounded-md border text-left transition-colors flex flex-col gap-1 cursor-pointer ${
                    isSel
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                      : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface dark:bg-dark-surface hover:border-light-primary/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>
                      {entry.slot.period === 'day'
                        ? isEn
                          ? `Day ${entry.slot.yamaIndex}`
                          : `दिन ${fmt(entry.slot.yamaIndex)}`
                        : isEn
                          ? `Night ${entry.slot.yamaIndex}`
                          : `रात्रि ${fmt(entry.slot.yamaIndex)}`}
                      {entry.slot.isCurrent ? (isEn ? ' · NOW' : ' · अभी') : ''}
                    </span>
                    <span className={`font-bold ${toneClass}`}>{fmt(entry.triClockScore)}%</span>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {entry.slot.timeRangeLabel}
                  </span>
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {isEn ? entry.slot.activity.nameEn.split(' (')[0] : entry.slot.activity.nameHi.split(' (')[0]} ·{' '}
                    {entry.slot.horaPlanetHi}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Inspected Slot Details */}
          <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-wrap items-start justify-between gap-3 text-xs">
            <div className="flex flex-col gap-1.5 flex-1 min-w-[240px]">
              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {inspected.slot.timeRangeLabel}
                </strong>
                <span>·</span>
                <span>{isEn ? inspected.verdictLabelEn : inspected.verdictLabelHi}</span>
                <span>·</span>
                <span>{isEn ? inspected.swaraLabelEn : inspected.swaraLabelHi}</span>
              </div>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? inspected.reasoningEn : inspected.reasoningHi}
              </p>
              <PlainMeaning reading={inspected.plain} />
              <code className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {inspected.formulaStr}
              </code>
            </div>
            <SmallResultPill
              percentage={inspected.triClockScore}
              label={isEn ? 'Slot Score' : 'याम बल'}
              tone={
                inspected.verdictTier === 'triple_green'
                  ? 'good'
                  : inspected.verdictTier === 'steady'
                    ? 'mixed'
                    : 'caution'
              }
              calculationFormula={inspected.formulaStr}
              calculationReasonHi={inspected.reasoningHi}
              calculationReasonEn={inspected.reasoningEn}
              contextTitleHi={`${inspected.slot.timeRangeLabel} याम`}
              contextTitleEn={`${inspected.slot.timeRangeLabel} Yama`}
              showProgressBar={true}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

// ============================================================================
// 6. EIGHT EVERYDAY CRISIS QUICK-RESOLUTION PANEL
// ============================================================================

export const EightCrisisResolutionPanel: React.FC<{
  crises: CrisisResolutionReport[];
  languageMode: AppLanguageMode;
}> = ({ crises, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  // Default to the lowest-resilience (highest-priority) crisis
  const mostUrgent = [...crises].sort((a, b) => a.resilienceScore - b.resilienceScore)[0];
  const [selectedId, setSelectedId] = useState<CrisisId>(mostUrgent?.id ?? 'money-drain');
  const active = crises.find((c) => c.id === selectedId) ?? crises[0];

  if (!active) return null;

  const tone: 'good' | 'mixed' | 'caution' =
    active.priorityLevel === 'protected'
      ? 'good'
      : active.priorityLevel === 'moderate'
        ? 'mixed'
        : 'caution';

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '8 Everyday Crisis Quick-Resolution Engine'
                : '८ मुख्य जीवन संकट व बहु-शास्त्र समाधान संदर्शिका'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Select any life concern to audit Houses 6/8/12 + Karakas across Parashari, Lal Kitab, KP & Ayur-Jyotish—with 3 pure sattvic remedies explaining why each works.'
                : 'किसी भी समस्या को चुनें और पाराशरी, लाल किताब, KP व आयुर्ज्योतिष द्वारा मूल कारण तथा ३ सात्त्विक घरेलू उपाय (तर्क सहित) जानें।'}
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Higher % = Stronger Protection' : 'अधिक % = अधिक सुरक्षा कवच'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {crises.map((c) => {
            const isSel = c.id === active.id;
            const scoreCls =
              c.priorityLevel === 'protected'
                ? 'text-emerald-800 dark:text-emerald-300'
                : c.priorityLevel === 'moderate'
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-rose-800 dark:text-rose-300';

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`p-2.5 rounded-md border text-left transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                  isSel
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                    : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface dark:bg-dark-surface hover:border-light-primary/60'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[17px] mt-0.5 shrink-0 ${
                      isSel
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {c.icon}
                  </span>
                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug">
                    {isEn ? c.titleEn : c.titleHi}
                  </span>
                </div>
                <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${scoreCls}`}>
                  {fmt(c.resilienceScore)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Crisis Deep Diagnostic + 3 Sattvic Remedies */}
      <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4 text-xs">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-2xl">
            <span className="text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary font-bold">
              {isEn ? active.priorityLabelEn : active.priorityLabelHi} ·{' '}
              {isEn ? active.subtitleEn : active.subtitleHi}
            </span>
            <h4 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? active.titleEn : active.titleHi}
            </h4>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? active.rootCauseEn : active.rootCauseHi}
            </p>
            <PlainMeaning reading={active.plain} />
          </div>

          <SmallResultPill
            percentage={active.resilienceScore}
            label={isEn ? 'Protection' : 'सुरक्षा बल'}
            tone={tone}
            calculationFormula={active.formulaStr}
            calculationReasonHi={active.rootCauseHi}
            calculationReasonEn={active.rootCauseEn}
            contextTitleHi={active.titleHi}
            contextTitleEn={active.titleEn}
            size="md"
            showProgressBar={true}
          />
        </div>

        {/* General Life Impact */}
        <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3 py-2 text-xs">
          <span className="font-bold text-light-primary dark:text-dark-primary">
            {isEn ? 'General Life Impact (संयुक्त फल): ' : 'संयुक्त फल · सामान्य जीवन प्रभाव: '}
          </span>
          <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {active.priorityLevel === 'protected'
              ? isEn
                ? 'Your natal shield is strong in this domain—minor setbacks pass quickly without disturbing long-term stability.'
                : 'इस क्षेत्र में आपकी कुंडली का सुरक्षा कवच मजबूत है—छोटी चुनौतियाँ शीघ्र शांत हो जाती हैं और दीर्घकालीन स्थिरता बनी रहती है।'
              : active.priorityLevel === 'moderate'
                ? isEn
                  ? 'Manageable pressure appears during challenging transits—consistent daily habits and preventive remedies keep everyday life steady.'
                  : 'कठिन गोचर के दौरान हल्का दबाव महसूस हो सकता है—नियमित दिनचर्या व सरल सात्त्विक उपायों से जीवन सहज बना रहेगा।'
                : isEn
                  ? 'This area needs proactive care right now—addressing the root habit and starting the 43-day sattvic remedy noticeably lowers recurring stress.'
                  : 'इस क्षेत्र में अभी विशेष सजगता आवश्यक है—मूल कारण को समझकर ४३-दिवसीय सात्त्विक उपाय करने से बार-बार आने वाला तनाव स्पष्ट रूप से कम होगा।'}
          </span>
        </div>

        {/* 4-Engine Root-Cause Audit */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              titleHi: 'पाराशरी + अष्टकवर्ग',
              titleEn: 'Parashari + SAV',
              body: isEn ? active.multiEngineAudit.parashariEn : active.multiEngineAudit.parashariHi,
            },
            {
              titleHi: 'लाल किताब १९३९',
              titleEn: 'Lal Kitab 1939',
              body: isEn ? active.multiEngineAudit.lalKitabEn : active.multiEngineAudit.lalKitabHi,
            },
            {
              titleHi: 'KP कार्येश (4-Fold)',
              titleEn: 'KP 4-Fold Significators',
              body: isEn ? active.multiEngineAudit.kpEn : active.multiEngineAudit.kpHi,
            },
            {
              titleHi: 'आयुर्ज्योतिष त्रिदोष',
              titleEn: 'Ayur-Jyotish Dosha',
              body: isEn ? active.multiEngineAudit.ayurEn : active.multiEngineAudit.ayurHi,
            },
          ].map((col, idx) => (
            <div
              key={idx}
              className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-2.5 flex flex-col gap-1"
            >
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn ? col.titleEn : col.titleHi}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {col.body}
              </p>
            </div>
          ))}
        </div>

        {/* 3 Pure Sattvic Non-Commercial Remedies with "Why it works" */}
        <div className="flex flex-col gap-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
            {isEn
              ? '3 Pure Sattvic Remedies & Exact Reasoning Behind Each'
              : '३ प्रामाणिक सात्त्विक उपाय एवं प्रत्येक का शास्त्रीय कारण'}
          </h5>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {active.remedies.map((rem, idx) => (
              <div
                key={idx}
                className="rounded-md border border-emerald-700/25 dark:border-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/15 p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex flex-col gap-1">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {fmt(idx + 1)}. {isEn ? rem.titleEn : rem.titleHi}
                  </span>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? rem.actionEn : rem.actionHi}
                  </p>
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1.5 border-t border-emerald-700/20">
                  <strong className="text-emerald-900 dark:text-emerald-300">
                    {isEn ? 'Why it works: ' : 'यह क्यों प्रभावी है: '}
                  </strong>
                  {isEn ? rem.whyItWorksEn : rem.whyItWorksHi}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
