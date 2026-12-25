import React, { useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { SmallResultPill } from '../common/SmallResultPill';
import type {
  ForecastDomainId,
  TriForecastVerdictTier,
  UnifiedLifeForecastReport,
} from '../../lib/dashaGocharAshtakavargaEngine';

import type { KundaliSubViewId } from '../../types/navigation';
import type { JournalSavePayload } from './BhavishyaAdvancedPanels';

interface UnifiedTriSynthesisForecastViewProps {
  report: UnifiedLifeForecastReport;
  languageMode: AppLanguageMode;
  targetDateIso?: string;
  onSaveToJournal?: (payload: JournalSavePayload) => void;
  onJumpToKundaliSubView?: (sub: KundaliSubViewId) => void;
}

type MatrixFilter = 'all' | 'dasha' | 'high_bav' | 'watch';

function tierToTone(tier: TriForecastVerdictTier): 'good' | 'mixed' | 'caution' {
  if (tier === 'amplified_growth') return 'good';
  if (tier === 'steady_build' || tier === 'mixed_friction') return 'mixed';
  return 'caution';
}

export const UnifiedTriSynthesisForecastView: React.FC<UnifiedTriSynthesisForecastViewProps> = ({
  report,
  languageMode,
  targetDateIso,
  onSaveToJournal,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  const [selectedDomainId, setSelectedDomainId] = useState<ForecastDomainId>(
    report.domainForecasts[0]?.id ?? 'career'
  );
  const [matrixFilter, setMatrixFilter] = useState<MatrixFilter>('all');
  const [savedExecutive, setSavedExecutive] = useState<boolean>(false);

  const activeDomain =
    report.domainForecasts.find((d) => d.id === selectedDomainId) ??
    report.domainForecasts[0];

  const filteredPlanetRows = useMemo(() => {
    if (matrixFilter === 'dasha') {
      return report.planetRows.filter((r) => r.dashaRoleTagsEn.length > 0);
    }
    if (matrixFilter === 'high_bav') {
      return report.planetRows.filter((r) => r.bavBindus >= 5);
    }
    if (matrixFilter === 'watch') {
      return report.planetRows.filter(
        (r) => r.vedhaStatus === 'obstructed' || r.bavBindus <= 3 || r.correlatedScore < 55
      );
    }
    return report.planetRows;
  }, [report.planetRows, matrixFilter]);

  return (
    <div className="flex flex-col gap-5">
      {/* 1. EXECUTIVE UNIFIED LIFE FORECAST & 3-PILLAR CORRELATION */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-col gap-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn ? report.verdictLabelEn : report.verdictLabelHi}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isEn
                  ? 'Vimshottari Dasha (42%) · Gochar & Vedha (30%) · Ashtakavarga BAV/SAV (28%)'
                  : 'विंशोत्तरी दशा (४२%) · गोचर व वेध (३०%) · अष्टकवर्ग BAV/SAV (२८%)'}
              </span>
            </div>
            <h3 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
              {isEn
                ? 'Unified Life Forecast · Dasha × Gochar × Ashtakavarga Deep Synthesis'
                : 'त्रिसूत्र जीवन पूर्वानुमान · विंशोत्तरी दशा × गोचर × अष्टकवर्ग महा-सहसंबंध'}
            </h3>
            <p className="text-xs sm:text-[13px] text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? report.executiveSummaryEn : report.executiveSummaryHi}
            </p>
            <div className="mt-1.5 rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3 py-2 text-xs">
              <span className="font-bold text-light-primary dark:text-dark-primary">
                {isEn ? 'General Life Impact (संयुक्त फल): ' : 'संयुक्त फल · सामान्य जीवन प्रभाव: '}
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? report.generalLifeImpactEn : report.generalLifeImpactHi}
              </span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-end gap-2">
            <SmallResultPill
              percentage={report.overallScore}
              label={isEn ? 'Unified Forecast' : 'समग्र पूर्वानुमान'}
              tone={tierToTone(report.verdictTier)}
              calculationFormula={report.overallFormulaStr}
              calculationReasonHi={report.executiveSummaryHi}
              calculationReasonEn={report.executiveSummaryEn}
              contextTitleHi="त्रिसूत्र जीवन पूर्वानुमान सूचकांक"
              contextTitleEn="Dasha × Gochar × Ashtakavarga Index"
              size="md"
              showProgressBar={true}
            />
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {onSaveToJournal && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveToJournal({
                      sourceLabelHi: 'त्रिसूत्र जीवन पूर्वानुमान',
                      sourceLabelEn: 'Unified Tri-Synthesis',
                      title: isEn
                        ? `Unified Forecast (${report.activeDashaTriadEn})`
                        : `त्रिसूत्र पूर्वानुमान (${report.activeDashaTriadHi})`,
                      score: report.overallScore,
                      verdictLabel: isEn ? report.verdictLabelEn : report.verdictLabelHi,
                      formulaStr: report.overallFormulaStr,
                      generalLifeImpact: isEn
                        ? report.generalLifeImpactEn
                        : report.generalLifeImpactHi,
                      targetDateIso,
                    });
                    setSavedExecutive(true);
                  }}
                  className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    {savedExecutive ? 'check_circle' : 'bookmark_add'}
                  </span>
                  <span>
                    {savedExecutive
                      ? isEn
                        ? 'Saved'
                        : 'सहेजा गया'
                      : isEn
                        ? 'Save to Journal'
                        : 'डायरी में सहेजें'}
                  </span>
                </button>
              )}
              {onJumpToKundaliSubView && (
                <button
                  type="button"
                  onClick={() => onJumpToKundaliSubView('gochar-dasha')}
                  className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[32px] px-3 sm:px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:border-light-primary transition-colors cursor-pointer"
                >
                  <span>{isEn ? 'Full Dasha & Gochar' : 'पूर्ण दशा व गोचर'}</span>
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    open_in_new
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3 Weighted Pillars Hairline-Divided Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 border border-light-outline-variant/70 dark:border-dark-outline-variant/70 rounded-md overflow-hidden">
          {report.pillars.map((pillar) => (
            <div
              key={pillar.id}
              className="p-3.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col justify-between gap-2.5 text-xs"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? pillar.titleEn : pillar.titleHi}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? `Weight: ${pillar.weightPct}%` : `भार: ${fmt(pillar.weightPct)}%`}
                    </span>
                  </div>
                  <SmallResultPill
                    percentage={pillar.score}
                    label=""
                    calculationFormula={pillar.formulaStr}
                    calculationReasonHi={pillar.reasoningHi}
                    calculationReasonEn={pillar.reasoningEn}
                    contextTitleHi={pillar.titleHi}
                    contextTitleEn={pillar.titleEn}
                    showProgressBar={false}
                  />
                </div>

                <div className="font-semibold text-light-primary dark:text-dark-primary pt-1">
                  {isEn ? pillar.headlineEn : pillar.headlineHi}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? pillar.reasoningEn : pillar.reasoningHi}
                </p>
                <div className="mt-1 rounded border border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface dark:bg-dark-surface px-2.5 py-1.5 text-[11px] leading-snug">
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'Daily Practice: ' : 'दैनिक उपयोग: '}
                  </span>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pillar.id === 'dasha'
                      ? isEn
                        ? 'Align your key morning goal with the ruling Dasha planet’s strength and stay steady.'
                        : 'अपनी चलती महादशा/अन्तर्दशा ग्रह के अनुसार सुबह का मुख्य कार्य तय कर नियमित मेहनत करें।'
                      : pillar.id === 'gochar'
                        ? isEn
                          ? 'Notice where outer timing flows easily vs slows down—use favorable transits for outreach.'
                          : 'जहाँ गोचर सहज है वहाँ पहल करें और वेध/सावधानी वाले दिन शांत व दोहरी जाँच के साथ चलें।'
                        : isEn
                          ? 'High SAV/BAV houses reward bold effort; low bindu houses thrive on structured checklists.'
                          : 'अधिक बिंदु वाले भावों में खुलकर अवसर लें और कम बिंदु वाले क्षेत्र में लिखित योजना से काम करें।'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col gap-0.5 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>{isEn ? pillar.keyMetricEn : pillar.keyMetricHi}</span>
                <code className="text-[10px] break-all opacity-90">{pillar.formulaStr}</code>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. CROSS-CORRELATION ANALYTICAL PROOFS (4 SIGNALS) */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Cross-System Analytical Signals & Bindu Verification'
                : 'त्रिसूत्र सह-संबंध निदान एवं बिंदु सत्यापन'}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Direct interactions where active Dasha lords, live Gochar Vedha/Double Transit, and Ashtakavarga bindu thresholds amplify or dampen one another.'
                : 'वे प्रमुख बिंदु जहाँ सक्रिय दशा स्वामी, वर्तमान गोचर/द्वि-गोचर एवं अष्टकवर्ग बिंदु एक-दूसरे के फल को प्रबल या नियंत्रित करते हैं।'}
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `H11 SAV ${report.incomeSavH11} · H12 SAV ${report.expenseSavH12}`
              : `आय भाव SAV ${fmt(report.incomeSavH11)} · व्यय भाव SAV ${fmt(report.expenseSavH12)}`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-4 text-xs">
          {report.correlationSignals.map((sig) => {
            const stateColor =
              sig.tone === 'good'
                ? 'text-emerald-800 dark:text-emerald-300'
                : sig.tone === 'caution'
                  ? 'text-rose-800 dark:text-rose-300'
                  : 'text-amber-800 dark:text-amber-300';
            const stateText =
              sig.tone === 'good'
                ? isEn
                  ? 'Amplifying'
                  : 'प्रबल सहयोगी'
                : sig.tone === 'caution'
                  ? isEn
                    ? 'Watch / Dampening'
                    : 'सचेत नियंत्रण'
                  : isEn
                    ? 'Balanced'
                    : 'संतुलित';

            return (
              <div
                key={sig.id}
                className="py-3 md:p-3.5 md:rounded-md md:border md:border-light-outline-variant/70 md:dark:border-dark-outline-variant/70 flex flex-col gap-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? sig.categoryEn : sig.categoryHi}
                  </span>
                  <span className={`font-bold ${stateColor}`}>{stateText}</span>
                </div>
                <h5 className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? sig.titleEn : sig.titleHi}
                </h5>
                <div className="text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary">
                  {isEn ? sig.metricSummaryEn : sig.metricSummaryHi}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? sig.reasoningEn : sig.reasoningHi}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. INTERACTIVE 6-DOMAIN UNIFIED LIFE FORECAST EXPLORER */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '6 Life-Domain Forecast Explorer · Step-by-Step Reasoning Chain'
                : '६ प्रमुख जीवन क्षेत्रों का एकीकृत पूर्वानुमान · चरणबद्ध तर्क श्रृंखला'}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Select any life area to inspect its exact Dasha promise, Gochar trigger, Ashtakavarga SAV/BAV capacity, and final guidance.'
                : 'किसी भी जीवन क्षेत्र को चुनकर उसका दशा संकल्प, गोचर सक्रियण, अष्टकवर्ग बिंदु क्षमता एवं अंतिम निष्कर्ष देखें।'}
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Click domain to inspect' : 'विश्लेषण हेतु क्षेत्र चुनें'}
          </span>
        </div>

        {/* Interactive Domain Selector Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {report.domainForecasts.map((dom) => {
            const isSel = dom.id === activeDomain.id;
            const scoreCls =
              dom.verdictTier === 'amplified_growth'
                ? 'text-emerald-800 dark:text-emerald-300'
                : dom.verdictTier === 'protect_consolidate'
                  ? 'text-rose-800 dark:text-rose-300'
                  : 'text-amber-800 dark:text-amber-300';

            return (
              <button
                key={dom.id}
                type="button"
                onClick={() => setSelectedDomainId(dom.id)}
                className={`min-h-[56px] p-3 rounded-md border text-left transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                  isSel
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                    : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface dark:bg-dark-surface hover:border-light-primary/60'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${
                      isSel
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {dom.icon}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                      {isEn ? dom.titleEn : dom.titleHi}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {isEn
                        ? `SAV ${dom.avgHouseSav} · BAV ${dom.avgKarakaTransitBav}/8`
                        : `SAV ${fmt(dom.avgHouseSav)} · BAV ${fmt(dom.avgKarakaTransitBav)}/8`}
                    </span>
                  </div>
                </div>
                <span className={`font-mono text-sm font-bold tabular-nums shrink-0 ${scoreCls}`}>
                  {fmt(dom.unifiedScore)}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Domain Detailed Analytical Chain */}
        {activeDomain && (
          <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-3.5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="font-bold text-light-primary dark:text-dark-primary">
                    {isEn ? activeDomain.verdictLabelEn : activeDomain.verdictLabelHi}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn
                      ? `Houses [${activeDomain.houses.join(', ')}]`
                      : `संबंधित भाव [${activeDomain.houses.map((h) => fmt(h)).join(', ')}]`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isEn
                      ? `Avg SAV ${activeDomain.avgHouseSav} · Avg BAV ${activeDomain.avgKarakaTransitBav}/8`
                      : `औसत SAV ${fmt(activeDomain.avgHouseSav)} · औसत BAV ${fmt(activeDomain.avgKarakaTransitBav)}/8`}
                  </span>
                </div>
                <h5 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? activeDomain.titleEn : activeDomain.titleHi}
                </h5>
              </div>

              <SmallResultPill
                percentage={activeDomain.unifiedScore}
                label={isEn ? 'Domain Score' : 'क्षेत्रीय बल'}
                tone={tierToTone(activeDomain.verdictTier)}
                calculationFormula={activeDomain.formulaStr}
                calculationReasonHi={activeDomain.synthesizedConclusionHi}
                calculationReasonEn={activeDomain.synthesizedConclusionEn}
                contextTitleHi={activeDomain.titleHi}
                contextTitleEn={activeDomain.titleEn}
                size="md"
                showProgressBar={true}
              />
            </div>

            {/* 3-Step Reasoning Chain */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 border border-light-outline-variant/70 dark:border-dark-outline-variant/70 rounded-md overflow-hidden">
              <div className="p-3 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? '01. Dasha Promise' : '०१. विंशोत्तरी दशा'}
                  </span>
                  <span className="font-bold text-light-primary dark:text-dark-primary">
                    {fmt(activeDomain.dashaScore)}%
                  </span>
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? activeDomain.step1DashaEn : activeDomain.step1DashaHi}
                </p>
              </div>

              <div className="p-3 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? '02. Gochar Trigger' : '०२. गोचर व वेध'}
                  </span>
                  <span className="font-bold text-light-primary dark:text-dark-primary">
                    {fmt(activeDomain.gocharScore)}%
                  </span>
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? activeDomain.step2GocharEn : activeDomain.step2GocharHi}
                </p>
              </div>

              <div className="p-3 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? '03. Ashtakavarga Capacity' : '०३. अष्टकवर्ग बिंदु'}
                  </span>
                  <span className="font-bold text-light-primary dark:text-dark-primary">
                    {fmt(activeDomain.ashtakavargaScore)}%
                  </span>
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? activeDomain.step3AshtakavargaEn : activeDomain.step3AshtakavargaHi}
                </p>
              </div>
            </div>

            {/* Synthesized Conclusion + General Life Impact + Plain-Language Daily Guide */}
            <div className="rounded border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3 py-2.5 text-xs flex flex-col gap-1.5">
              <div>
                <span className="font-bold text-light-primary dark:text-dark-primary">
                  {isEn ? 'Plain-Language Meaning (आम बोलचाल में): ' : 'सरल अर्थ · सामान्य जीवन प्रभाव: '}
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? activeDomain.generalLifeImpactEn : activeDomain.generalLifeImpactHi}
                </span>
              </div>
              <div className="pt-1 border-t border-light-primary/15 dark:border-dark-primary/20 text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
                <strong>{isEn ? 'How to Apply Today: ' : 'आज दैनिक जीवन में कैसे लागू करें: '}</strong>
                {isEn
                  ? `${activeDomain.actionPlanEn} Keep in mind: ${activeDomain.guardrailEn}`
                  : `${activeDomain.actionPlanHi} साथ ही ध्यान रखें: ${activeDomain.guardrailHi}`}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2 flex flex-col gap-1.5">
                <span className="font-bold text-light-primary dark:text-dark-primary">
                  {isEn ? 'Synthesized Analytical Verdict' : 'एकीकृत विश्लेषणात्मक निष्कर्ष'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn
                    ? activeDomain.synthesizedConclusionEn
                    : activeDomain.synthesizedConclusionHi}
                </p>
                <code className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeDomain.formulaStr}
                </code>
              </div>

              <div className="flex flex-col gap-2 pt-2 md:pt-0 md:pl-3 border-t md:border-t-0 md:border-l border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <div>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">
                    {isEn ? 'Action Plan: ' : 'अनुशंसित कदम: '}
                  </span>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? activeDomain.actionPlanEn : activeDomain.actionPlanHi}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-amber-800 dark:text-amber-300">
                    {isEn ? 'Guardrail: ' : 'सावधानी सूत्र: '}
                  </span>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? activeDomain.guardrailEn : activeDomain.guardrailHi}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. 7-GRAHA TRI-CORRELATION LEDGER TABLE */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? '7-Planet Dasha × Gochar × Ashtakavarga Ledger'
                : 'सप्तग्रह दशा × गोचर × अष्टकवर्ग बिंदु तालिका'}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Hover or click any planet’s score pill to inspect its exact Vedha, BAV/8, SAV, and Kakshya equation.'
                : 'प्रत्येक ग्रह के गोचर भाव, वेध स्थिति, भिन्नाष्टकवर्ग (BAV/8), सर्वाष्टकवर्ग (SAV) एवं कक्ष्या बिंदु का पूर्ण समीकरण।'}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container"
            role="group"
            aria-label={isEn ? 'Filter planetary ledger' : 'ग्रह तालिका फ़िल्टर'}
          >
            {(
              [
                { id: 'all', hi: 'सभी ७ ग्रह', en: 'All 7' },
                { id: 'dasha', hi: 'सक्रिय दशा स्वामी', en: 'Dasha Lords' },
                { id: 'high_bav', hi: 'उच्च BAV (≥5)', en: 'High BAV ≥5' },
                { id: 'watch', hi: 'वेध / सावधानी', en: 'Watch / Vedha' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setMatrixFilter(f.id)}
                className={`min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  matrixFilter === f.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {isEn ? f.en : f.hi}
              </button>
            ))}
          </div>
        </div>

        {filteredPlanetRows.length === 0 ? (
          <div className="py-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'No planets match this filter today—switch back to "All 7" to view the complete ledger.'
              : 'इस फ़िल्टर में आज कोई ग्रह नहीं है—पूर्ण तालिका देखने के लिए "सभी ७ ग्रह" चुनें।'}
          </div>
        ) : (
          <div className="overflow-x-auto overscroll-x-contain">
            <table aria-label="Unified Tri Synthesis Forecast View data table" className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th scope="col" className="py-2 pr-3 font-semibold whitespace-nowrap">
                    {isEn ? 'Planet & Role' : 'ग्रह व भूमिका'}
                  </th>
                  <th scope="col" className="py-2 px-2 font-semibold whitespace-nowrap">
                    {isEn ? 'Natal / Shadbala' : 'जन्म / षड्बल'}
                  </th>
                  <th scope="col" className="py-2 px-2 font-semibold whitespace-nowrap">
                    {isEn ? 'Gochar (Moon / Lagna)' : 'गोचर (चन्द्र / लग्न)'}
                  </th>
                  <th scope="col" className="py-2 px-2 font-semibold whitespace-nowrap">
                    {isEn ? 'Vedha & Kakshya' : 'वेध व कक्ष्या'}
                  </th>
                  <th scope="col" className="py-2 px-2 font-semibold text-right whitespace-nowrap">
                    {isEn ? 'BAV / SAV' : 'BAV / SAV'}
                  </th>
                  <th scope="col" className="py-2 pl-3 font-semibold text-left">
                    {isEn ? 'Net Impact · General Life Effect (संयुक्त फल)' : 'संयुक्त फल · सामान्य जीवन प्रभाव'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                {filteredPlanetRows.map((row) => (
                  <tr
                    key={row.planetKey}
                    className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/50 transition-colors"
                  >
                    <td className="py-2.5 pr-3 align-top">
                      <div className="font-bold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                        {row.symbol} {isEn ? row.nameEn : row.nameHi}
                        {row.dashaRoleTagsEn.length > 0 && (
                          <span className="ml-1.5 text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary">
                            · {(isEn ? row.dashaRoleTagsEn : row.dashaRoleTagsHi).join(' / ')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? row.functionalRoleEn : row.functionalRoleHi}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 align-top font-mono tabular-nums whitespace-nowrap text-light-on-surface dark:text-dark-on-surface">
                      <div>
                        {isEn ? `H${row.natalHouse}` : `भाव ${fmt(row.natalHouse)}`}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {fmt(row.shadbalaRatio)}x
                      </div>
                    </td>

                    <td className="py-2.5 px-2 align-top whitespace-nowrap">
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? row.transitRashiEn : row.transitRashiHi}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn
                          ? `M-H${row.houseFromMoon} · L-H${row.houseFromLagna}`
                          : `चन्द्र ${fmt(row.houseFromMoon)} · लग्न ${fmt(row.houseFromLagna)}`}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 align-top">
                      <div
                        className={
                          row.vedhaStatus === 'obstructed'
                            ? 'text-rose-800 dark:text-rose-300 font-medium'
                            : row.vedhaStatus === 'vipreet-relief'
                              ? 'text-emerald-800 dark:text-emerald-300 font-medium'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                        }
                      >
                        {isEn ? row.vedhaNoteEn : row.vedhaNoteHi}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? `Kakshya: ${row.kakshyaLabelEn}` : `कक्ष्या: ${row.kakshyaLabelHi}`}
                      </div>
                    </td>

                    <td className="py-2.5 px-2 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div
                        className={`font-bold ${
                          row.bavBindus >= 5
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : row.bavBindus <= 3
                              ? 'text-rose-800 dark:text-rose-300'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {fmt(row.bavBindus)}/8 BAV
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {fmt(row.savBindus)} SAV
                      </div>
                    </td>

                    <td className="py-2.5 pl-3 align-top min-w-[220px]">
                      <div className="flex flex-col items-start gap-1">
                        <SmallResultPill
                          percentage={row.correlatedScore}
                          label=""
                          tone={
                            row.correlatedScore >= 72
                              ? 'good'
                              : row.correlatedScore <= 52
                                ? 'caution'
                                : 'mixed'
                          }
                          calculationFormula={row.formulaStr}
                          calculationReasonHi={row.reasoningHi}
                          calculationReasonEn={row.reasoningEn}
                          contextTitleHi={`${row.nameHi} गोचर × अष्टकवर्ग`}
                          contextTitleEn={`${row.nameEn} Gochar × Ashtakavarga`}
                          showProgressBar={false}
                        />
                        <p className="text-[11px] text-light-on-surface dark:text-dark-on-surface leading-snug">
                          {isEn ? row.generalLifeImpactEn : row.generalLifeImpactHi}
                        </p>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
