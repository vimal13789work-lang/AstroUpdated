import { plainShareLines } from '../../lib/plainReading';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildKundaliSectionDeepAnalysis,
  type KundaliDeepSectionId,
} from '../../lib/kundaliDeepAnalysis';
import { getDashaDailyAdvice, getPlanetPlainGuide } from '../../lib/plainLanguageGuidance';
import { RASHI_NAMES_HI, type PlanetKey } from '../../lib/vedicKundali';

export interface VedicDeepAnalysisPanelProps {
  sectionId: KundaliDeepSectionId;
  defaultExpanded?: boolean;
  compact?: boolean;
}

type DeepTabId = 'overview' | 'yogas' | 'doshas' | 'gochar' | 'remedies';

const TABS: { id: DeepTabId; labelHi: string; icon: string }[] = [
  { id: 'overview', labelHi: 'अवलोकन', icon: 'auto_stories' },
  { id: 'yogas', labelHi: 'योग व लाभ', icon: 'verified' },
  { id: 'doshas', labelHi: 'दोष व सावधानी', icon: 'shield' },
  { id: 'gochar', labelHi: 'गोचर प्रभाव', icon: 'orbit' },
  { id: 'remedies', labelHi: 'उपाय व प्रमाण', icon: 'spa' },
];

const GOCHAR_BENEFIC_HOUSES: Record<PlanetKey, number[]> = {
  sun: [3, 6, 10, 11],
  moon: [1, 3, 6, 7, 10, 11],
  mars: [3, 6, 11],
  mercury: [2, 4, 6, 8, 10, 11],
  jupiter: [2, 5, 7, 9, 11],
  venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  saturn: [3, 6, 11],
  rahu: [3, 6, 11],
  ketu: [3, 6, 11],
};

function houseDiff(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1;
}

export const VedicDeepAnalysisPanel: React.FC<VedicDeepAnalysisPanelProps> = ({
  sectionId,
  defaultExpanded = false,
  compact = false,
}) => {
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
    completedRemedyIds,
    toggleCompletedRemedyId,
  } = useUserProfile();

  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
  const [activeTab, setActiveTab] = useState<DeepTabId>('overview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const analysis = useMemo(
    () =>
      buildKundaliSectionDeepAnalysis(sectionId, {
        kundali,
        transitKundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
      }),
    [sectionId, kundali, transitKundali, doshReport, yogasReport, ashtakavargaReport, dasha]
  );

  const gocharHighlights = useMemo(() => {
    const natalMoon = kundali.planets.find((p) => p.key === 'moon') ?? kundali.planets[0];
    const focusKeys: PlanetKey[] = ['saturn', 'jupiter', 'rahu', 'ketu', 'moon'];
    return focusKeys.map((key) => {
      const tr = transitKundali.planets.find((p) => p.key === key) ?? transitKundali.planets[0];
      const fromMoon = houseDiff(natalMoon.rashiIndex, tr.rashiIndex);
      const fromLagna = houseDiff(kundali.lagnaRashiIndex, tr.rashiIndex);
      const isBenefic = GOCHAR_BENEFIC_HOUSES[key].includes(fromMoon);
      const isBalanced = !isBenefic && [1, 4, 5, 7, 9, 10].includes(fromMoon);
      const tone = isBenefic ? 'positive' : isBalanced ? 'balanced' : 'caution';
      const toneLabelHi = isBenefic ? 'शुभ संचरण' : isBalanced ? 'सम प्रभाव' : 'सजग अवधि';
      return {
        key,
        nameHi: tr.nameHi,
        symbol: tr.symbol,
        rashiNameHi: RASHI_NAMES_HI[tr.rashiIndex],
        degreeFormatted: tr.degreeFormatted,
        fromMoon,
        fromLagna,
        tone,
        toneLabelHi,
      };
    });
  }, [kundali, transitKundali]);

  const activeYogas = useMemo(
    () => yogasReport.activeAuspicious.slice(0, 4),
    [yogasReport]
  );

  const activeDoshas = useMemo(
    () => doshReport.items.filter((d) => d.present),
    [doshReport]
  );

  const verdictToneClass =
    analysis.verdictTone === 'positive'
      ? 'text-light-tertiary dark:text-dark-tertiary'
      : analysis.verdictTone === 'caution'
        ? 'text-light-error dark:text-dark-error'
        : 'text-light-secondary dark:text-dark-secondary';

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  const buildFullSummaryClipboard = (): string => {
    const lines = [
      `${analysis.titleHi} — ${analysis.verdictLabelHi}`,
      `जातक: ${kundali.name || 'स्वयं'} (${kundali.lagnaRashiNameHi} लग्न · ${kundali.avakahada.janmaRashiHi} राशि)`,
      '',
      `सार: ${analysis.analysisResultHi}`,
      ...plainShareLines(analysis.plain),
      '',
      'प्रमुख उपाय:',
      ...analysis.homeRemediesHi.map((r, i) => `${i + 1}. ${r.titleHi}: ${r.stepHi} (${r.timingHi})`),
    ];
    return lines.join('\n');
  };

  return (
    <section
      aria-label={analysis.titleHi}
      className={`rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low ${
        compact ? 'p-gutter-md' : 'p-gutter-lg'
      } flex flex-col gap-gutter-md`}
    >
      {/* Panel Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-label-sm">
            <span className="font-body text-light-secondary dark:text-dark-secondary">
              ५-टैब शास्त्रोक्त गहन विश्लेषण
            </span>
            <span aria-hidden="true" className="text-light-outline dark:text-dark-outline">
              ·
            </span>
            <span className={`font-body font-medium ${verdictToneClass}`}>
              {analysis.verdictLabelHi}
            </span>
          </div>
          <h3 className="font-headline text-headline-sm md:text-headline-md text-light-on-surface dark:text-dark-on-surface leading-snug">
            {analysis.titleHi}
          </h3>
          {analysis.keyMetricsHi.length > 0 && (
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {analysis.keyMetricsHi.join(' · ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={() => handleCopyText(buildFullSummaryClipboard(), 'summary')}
            className="inline-flex items-center gap-1.5 px-gutter-sm py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {copiedKey === 'summary' ? 'check' : 'content_copy'}
            </span>
            <span>{copiedKey === 'summary' ? 'कॉपी हुआ' : 'सार कॉपी करें'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <span>{expanded ? 'संक्षिप्त करें' : 'गहन विश्लेषण खोलें'}</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {expanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsed Preview Snippet */}
      {!expanded && (
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed line-clamp-2 pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          {analysis.analysisResultHi}
        </p>
      )}
      {/* पूरी कुंडली का मतलब ऊपर ‘सब मिलाकर नतीजा’ में है; यहाँ दोहराएँ नहीं */}
      {sectionId !== 'overview' && <PlainMeaning reading={analysis.plain} />}

      {/* Expanded 5-Tab Workspace */}
      {expanded && (
        <div className="flex flex-col gap-gutter-md pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          {/* 5 Interactive Tabs */}
          <div
            role="tablist"
            aria-label="शास्त्रोक्त विश्लेषण खंड"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 overscroll-x-contain"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-gutter-md py-2 rounded text-label-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span>{tab.labelHi}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: अवलोकन */}
          {activeTab === 'overview' && (
            <div className="flex flex-col gap-gutter-md">
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {analysis.analysisResultHi}
              </p>

              <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <h4 className="font-title text-title-sm text-light-secondary dark:text-dark-secondary">
                  व्यावहारिक जीवन-प्रभाव
                </h4>
                <ul className="flex flex-col gap-2 text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {analysis.effectsHi.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="font-mono text-label-sm text-light-primary dark:text-dark-primary mt-0.5 tabular-nums"
                      >
                        {idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {(() => {
                const dashaAdvice = getDashaDailyAdvice(dasha.activeMahadasha.planet.key);
                return (
                  <div className="rounded border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-3 flex flex-col gap-1 text-body-sm">
                    <span className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                      सरल शब्दों में व दैनिक जीवन में उपयोग
                    </span>
                    <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {dashaAdvice.plainMeaningHi}
                    </p>
                    <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      <strong>दैनिक अभ्यास: </strong>
                      {dashaAdvice.dailyLifeStepHi}
                    </p>
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 2: योग व लाभ */}
          {activeTab === 'yogas' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h4 className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                  इस खंड से प्राप्त प्रमुख शुभ लाभ
                </h4>
                <ul className="flex flex-col gap-2 text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {analysis.benefitsHi.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="font-mono text-label-sm text-light-tertiary dark:text-dark-tertiary mt-0.5 tabular-nums"
                      >
                        ✓
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    कुंडली के सहायक सक्रिय शुभ योग
                  </h4>
                  <span className="font-mono text-label-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
                    {yogasReport.activeAuspicious.length} सक्रिय
                  </span>
                </div>

                {activeYogas.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {yogasReport.overallSummaryHi}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                    {activeYogas.map((yoga) => (
                      <div
                        key={yoga.id}
                        className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                            {yoga.nameHi}
                          </span>
                          <span className="font-body text-label-sm text-light-tertiary dark:text-dark-tertiary shrink-0">
                            {yoga.categoryHi}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {yoga.significanceHi}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: दोष व सावधानी */}
          {activeTab === 'doshas' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h4 className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                  सजगता एवं व्यावहारिक सावधानियाँ
                </h4>
                <ul className="flex flex-col gap-2 text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {analysis.precautionsHi.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="font-mono tabular-nums text-label-sm text-light-secondary dark:text-dark-secondary mt-0.5"
                      >
                        ▲
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    शास्त्रीय दोष परीक्षण स्थिति
                  </h4>
                  <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {doshReport.overallStatusHi}
                  </span>
                </div>

                {activeDoshas.length === 0 ? (
                  <p className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary leading-relaxed">
                    कुंडली के सभी प्रमुख ६ दोष-परीक्षण शांत व संतुलित हैं — नियमित सात्त्विक दिनचर्या शुभ फल की रक्षा करती है।
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                    {activeDoshas.map((d) => (
                      <div
                        key={d.id}
                        className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                            {d.nameHi}
                          </span>
                          <span
                            className={`font-body text-label-sm font-medium shrink-0 ${
                              d.severity === 'high'
                                ? 'text-light-error dark:text-dark-error'
                                : 'text-light-secondary dark:text-dark-secondary'
                            }`}
                          >
                            {d.severityLabelHi}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {d.explanationHi}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: गोचर प्रभाव */}
          {activeTab === 'gochar' && (
            <div className="flex flex-col gap-gutter-md">
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                जन्म चन्द्र राशि ({kundali.avakahada.janmaRashiHi}) व लग्न ({kundali.lagnaRashiNameHi}) के सापेक्ष प्रमुख ग्रहों का वर्तमान गोचर एवं सक्रिय{' '}
                <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                  {dasha.activeMahadasha.planet.nameHi} महादशा / {dasha.activeAntardasha.planet.nameHi} अन्तर्दशा
                </span>{' '}
                का संयुक्त प्रभाव:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-sm">
                {gocharHighlights.map((g) => (
                  <div
                    key={g.key}
                    className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {g.symbol} {g.nameHi}
                      </span>
                      <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        भाव {g.fromMoon}
                      </span>
                    </div>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {g.rashiNameHi} · <span className="font-mono tabular-nums">{g.degreeFormatted}</span>
                    </span>
                    <span
                      className={`font-body text-label-sm font-medium ${
                        g.tone === 'positive'
                          ? 'text-light-tertiary dark:text-dark-tertiary'
                          : g.tone === 'caution'
                            ? 'text-light-primary dark:text-dark-primary'
                            : 'text-light-secondary dark:text-dark-secondary'
                      }`}
                    >
                      {g.tone === 'positive' ? '● ' : g.tone === 'caution' ? '▲ ' : '◆ '}
                      {g.toneLabelHi}
                    </span>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug pt-0.5 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                      {getPlanetPlainGuide(g.key).dailyLifeStepHi}
                    </p>
                  </div>
                ))}
              </div>

              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                {kundali.sadeSati.explanationHi}
              </p>
            </div>
          )}

          {/* TAB 5: उपाय व प्रमाण */}
          {activeTab === 'remedies' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    सरल सात्त्विक घरेलू उपाय
                  </h4>
                  <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    उपाय सूची में जोड़ने या कॉपी करने के लिए चुनें
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
                  {analysis.homeRemediesHi.map((remedy, idx) => {
                    const remedyId = `deep-${sectionId}-${idx}`;
                    const isSaved = completedRemedyIds.includes(remedyId);
                    const copyId = `rem-${idx}`;
                    return (
                      <div
                        key={remedy.titleHi}
                        className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col justify-between gap-gutter-sm"
                      >
                        <div className="flex flex-col gap-1">
                          <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                            {remedy.titleHi}
                          </span>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                            {remedy.stepHi}
                          </p>
                          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
                            उपयुक्त समय: {remedy.timingHi}
                          </span>
                        </div>

                        <div className="flex items-center gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                          <button
                            type="button"
                            onClick={() => toggleCompletedRemedyId(remedyId)}
                            className={`inline-flex items-center gap-1 px-gutter-sm py-1 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                              isSaved
                                ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                                : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                            }`}
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              {isSaved ? 'task_alt' : 'push_pin'}
                            </span>
                            <span>{isSaved ? 'संकल्प पूर्ण / पिन' : 'उपाय पिन करें'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                `${remedy.titleHi}\n${remedy.stepHi}\nसमय: ${remedy.timingHi}`,
                                copyId
                              )
                            }
                            className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface whitespace-nowrap shrink-0 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              {copiedKey === copyId ? 'check' : 'content_copy'}
                            </span>
                            <span>{copiedKey === copyId ? 'कॉपी हुआ' : 'कॉपी'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Classical Vedic Scripture Citations */}
              {analysis.scriptures.length > 0 && (
                <div className="pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-gutter-xs">
                  <h4 className="font-title text-title-sm text-light-secondary dark:text-dark-secondary">
                    प्रामाणिक शास्त्रीय ग्रंथ संदर्भ
                  </h4>
                  <div className="flex flex-col gap-2">
                    {analysis.scriptures.map((ref) => (
                      <div
                        key={ref.nameHi}
                        className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 text-body-sm border-b last:border-b-0 border-light-outline-variant/40 dark:border-dark-outline-variant/40 pb-2 last:pb-0"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-title font-medium text-light-on-surface dark:text-dark-on-surface">
                            {ref.nameHi}
                          </span>
                          <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {ref.authorHi} · {ref.chapterCitationHi}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {ref.relevanceHi}
                          </span>
                        </div>
                        <span className="font-body text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0">
                          {ref.sourceLabelHi}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
