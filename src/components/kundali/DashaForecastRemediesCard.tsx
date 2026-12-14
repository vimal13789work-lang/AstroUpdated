import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  AxisHarmonyLevel,
  buildDashaForecastBreakdown,
  buildDashaTransitOverlay,
} from '../../lib/dashaForecastRemedies';
import type { DashaPlanetKey } from '../../lib/vimshottariDasha';
import type { KundaliSubViewId } from '../../types/navigation';
import { DashaTransitOverlay } from './DashaTransitOverlay';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';
import { buildDashaLaymanVerdict } from '../../lib/lalKitabDeepEngine';

interface DashaForecastRemediesCardProps {
  onNavigateSubView: (sub: KundaliSubViewId) => void;
}

type RemedyFilter = 'all' | 'psychology' | 'vedic';

const PLANET_EN_SHORT: Record<DashaPlanetKey, string> = {
  ketu: 'Ketu',
  venus: 'Venus',
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  rahu: 'Rahu',
  jupiter: 'Jupiter',
  saturn: 'Saturn',
  mercury: 'Mercury',
};

function formatShortEnDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

function getAxisToneClass(level: AxisHarmonyLevel): string {
  switch (level) {
    case 'supportive':
    case 'unified':
      return 'text-light-tertiary dark:text-dark-tertiary';
    case 'dynamic':
      return 'text-light-primary dark:text-dark-primary';
    case 'challenging':
      return 'text-light-error dark:text-dark-error';
  }
}

function getScoreBarClass(score: number): string {
  if (score >= 76) return 'bg-light-tertiary dark:bg-dark-tertiary';
  if (score >= 60) return 'bg-light-primary dark:bg-dark-primary';
  if (score >= 50) return 'bg-light-secondary dark:bg-dark-secondary';
  return 'bg-light-error dark:bg-dark-error';
}

function getScoreTextClass(score: number): string {
  if (score >= 76) return 'text-light-tertiary dark:text-dark-tertiary';
  if (score >= 60) return 'text-light-primary dark:text-dark-primary';
  if (score >= 50) return 'text-light-secondary dark:text-dark-secondary';
  return 'text-light-error dark:text-dark-error';
}

export const DashaForecastRemediesCard: React.FC<DashaForecastRemediesCardProps> = ({
  onNavigateSubView,
}) => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    kundali,
    transitKundali,
    selectedDate,
    dasha,
    completedRemedyIds,
    toggleCompletedRemedyId,
  } = useUserProfile();

  const isEn = languageMode === 'en';
  const activeMaha = dasha.activeMahadasha;
  const activeAntar = dasha.activeAntardasha;

  const [selectedAntarKey, setSelectedAntarKey] = useState<DashaPlanetKey>(
    activeAntar.planet.key
  );
  const [remedyFilter, setRemedyFilter] = useState<RemedyFilter>('all');
  const [expandedWhyId, setExpandedWhyId] = useState<string | null>(null);
  const [showTransitOverlay, setShowTransitOverlay] = useState(true);

  // Sync selected Antardasha whenever active profile or reference date shifts active Bhukti
  useEffect(() => {
    setSelectedAntarKey(activeAntar.planet.key);
  }, [activeProfileId, activeAntar.planet.key]);

  const inspectedAntar = useMemo(() => {
    return (
      activeMaha.antardashas.find((a) => a.planet.key === selectedAntarKey) ??
      activeAntar
    );
  }, [activeMaha.antardashas, selectedAntarKey, activeAntar]);

  const isViewingActiveAntar =
    inspectedAntar.planet.key === activeAntar.planet.key;

  const forecast = useMemo(
    () => buildDashaForecastBreakdown(kundali, activeMaha, inspectedAntar),
    [kundali, activeMaha, inspectedAntar]
  );

  const dashaLaymanBundle = useMemo(
    () => buildDashaLaymanVerdict(activeMaha.planet.key, inspectedAntar.planet.key, kundali),
    [activeMaha.planet.key, inspectedAntar.planet.key, kundali]
  );

  const transitOverlay = useMemo(
    () =>
      buildDashaTransitOverlay(
        kundali,
        transitKundali,
        activeMaha.planet.key,
        inspectedAntar.planet.key,
        selectedDate
      ),
    [
      kundali,
      transitKundali,
      activeMaha.planet.key,
      inspectedAntar.planet.key,
      selectedDate,
    ]
  );

  const visibleRemedies = useMemo(() => {
    if (remedyFilter === 'all') return forecast.remedies;
    if (remedyFilter === 'vedic') {
      return forecast.remedies.filter((r) => r.pillar === 'vedic');
    }
    return forecast.remedies.filter((r) => r.pillar !== 'vedic');
  }, [forecast.remedies, remedyFilter]);

  const completedCount = useMemo(
    () =>
      forecast.remedies.filter((r) => completedRemedyIds.includes(r.id)).length,
    [forecast.remedies, completedRemedyIds]
  );

  const mahaDateRange = isEn
    ? `${formatShortEnDate(activeMaha.startDate)} – ${formatShortEnDate(activeMaha.endDate)}`
    : `${activeMaha.startStrHi} – ${activeMaha.endStrHi}`;

  const antarDateRange = isEn
    ? `${formatShortEnDate(inspectedAntar.startDate)} – ${formatShortEnDate(inspectedAntar.endDate)}`
    : `${inspectedAntar.startStrHi} – ${inspectedAntar.endStrHi}`;

  const pratyantarName = isEn
    ? PLANET_EN_SHORT[dasha.activePratyantardasha.planet.key]
    : dasha.activePratyantardasha.planet.nameHi;

  return (
    <section
      aria-label={
        isEn
          ? 'Mahadasha and Antardasha Forecast Breakdown'
          : 'महादशा एवं अन्तर्दशा पूर्वानुमान और मनोवैज्ञानिक उपाय'
      }
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg"
    >
      {/* 1. Card Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-label-sm text-light-secondary dark:text-dark-secondary">
            <span>
              {isEn
                ? 'Vimshottari Dasha Forecast & Psychological Remedies'
                : 'विंशोत्तरी महादशा–अन्तर्दशा पूर्वानुमान एवं मनोवैज्ञानिक ग्रह उपाय'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isViewingActiveAntar
                ? isEn
                  ? `Active Now · Pratyantardasha: ${pratyantarName}`
                  : `वर्तमान सक्रिय · प्रत्यन्तर्दशा: ${pratyantarName}`
                : isEn
                ? `Previewing Sub-Period (${antarDateRange})`
                : `उप-अवधि पूर्वालोकन (${antarDateRange})`}
            </span>
          </div>

          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? forecast.phaseHeadlineEn : forecast.phaseHeadlineHi}
          </h2>

          <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {isEn ? forecast.harmonyLabelEn : forecast.harmonyLabelHi}
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className={`font-medium ${getAxisToneClass(forecast.axisAnalysis.level)}`}>
              {isEn
                ? forecast.axisAnalysis.labelEn
                : forecast.axisAnalysis.labelHi}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isViewingActiveAntar && (
            <button
              type="button"
              onClick={() => setSelectedAntarKey(activeAntar.planet.key)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-sm font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                history
              </span>
              <span>{isEn ? 'Return to Active' : 'वर्तमान पर लौटें'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowTransitOverlay((prev) => !prev)}
            aria-pressed={showTransitOverlay}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-label-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              showTransitOverlay
                ? 'border-light-secondary/50 dark:border-dark-secondary/50 bg-light-secondary/10 dark:bg-dark-secondary/16 text-light-secondary dark:text-dark-secondary hover:bg-light-secondary/16 dark:hover:bg-dark-secondary/24'
                : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {showTransitOverlay ? 'visibility_off' : 'radar'}
            </span>
            <span>
              {showTransitOverlay
                ? isEn
                  ? 'Hide Transit Overlay'
                  : 'गोचर ओवरले छुपाएं'
                : isEn
                ? 'Show Transit Overlay'
                : 'गोचर ओवरले दिखाएं'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSubView('gochar-dasha')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-primary/40 dark:border-dark-primary/40 bg-light-primary/8 dark:bg-dark-primary/14 text-label-sm font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/14 dark:hover:bg-dark-primary/22 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{isEn ? 'Full 120-Yr Timeline' : 'संपूर्ण १२०-वर्ष दशा चक्र'}</span>
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </header>

      {/* Plain-Spoken Layman & Lal Kitab Verdict for Active/Inspected Dasha */}
      <LaymanAnalysisVerdictStrip
        bundle={dashaLaymanBundle}
        compact
        onOpenLalKitabStudio={() => onNavigateSubView('lal-kitab')}
      />

      {/* 2. Precision Progress & Natal Lord Ribbon */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {/* Mahadasha Lord Telemetry */}
        <div className="flex flex-col gap-2 pb-gutter-sm md:pb-0 md:pr-gutter-md md:border-r border-b md:border-b-0 border-light-outline-variant/70 dark:border-dark-outline-variant/70">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-mono tabular-nums text-title-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                {forecast.mahaPlanet.symbol}
              </span>
              <span className="font-title text-title-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `${forecast.mahaPlanet.nameEn} Mahadasha`
                  : `${forecast.mahaPlanet.nameHi} महादशा`}
              </span>
              <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ({activeMaha.planet.years} {isEn ? 'yrs' : 'वर्ष'})
              </span>
            </div>
            <span className="font-mono tabular-nums text-label-sm font-semibold text-light-primary dark:text-dark-primary shrink-0">
              {dasha.mahaElapsed.elapsedPctExact.toFixed(1)}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={isEn ? 'Mahadasha elapsed progress' : 'महादशा पूर्ण प्रतिशत'}
            aria-valuenow={Math.round(dasha.mahaElapsed.elapsedPctExact)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
              style={{
                width: `${Math.max(2, Math.min(100, dasha.mahaElapsed.elapsedPctExact))}%`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-mono tabular-nums">{mahaDateRange}</span>
            <span>
              {forecast.mahaPlanet.natalHouse
                ? isEn
                  ? `Natal H${forecast.mahaPlanet.natalHouse} · ${forecast.mahaPlanet.natalRashiEn} · ${forecast.mahaPlanet.dignityLabelEn}${forecast.mahaPlanet.isRetrograde ? ' (R)' : ''}`
                  : `भाव ${forecast.mahaPlanet.natalHouse} · ${forecast.mahaPlanet.natalRashiHi} · ${forecast.mahaPlanet.dignityLabelHi}${forecast.mahaPlanet.isRetrograde ? ' (वक्री)' : ''}`
                : isEn
                ? forecast.mahaPlanet.elementEn
                : forecast.mahaPlanet.elementHi}
            </span>
          </div>
        </div>

        {/* Antardasha Lord Telemetry */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-mono tabular-nums text-title-md text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                {forecast.antarPlanet.symbol}
              </span>
              <span className="font-title text-title-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `${forecast.antarPlanet.nameEn} Antardasha`
                  : `${forecast.antarPlanet.nameHi} अन्तर्दशा`}
              </span>
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isViewingActiveAntar
                  ? isEn
                    ? 'Active'
                    : 'सक्रिय'
                  : inspectedAntar.progressPct >= 100
                  ? isEn
                    ? 'Completed'
                    : 'पूर्ण'
                  : isEn
                  ? 'Upcoming'
                  : 'आगामी'}
              </span>
            </div>
            <span className="font-mono tabular-nums text-label-sm font-semibold text-light-secondary dark:text-dark-secondary shrink-0">
              {isViewingActiveAntar
                ? `${dasha.antarElapsed.elapsedPctExact.toFixed(1)}%`
                : `${inspectedAntar.progressPct}%`}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={isEn ? 'Antardasha elapsed progress' : 'अन्तर्दशा पूर्ण प्रतिशत'}
            aria-valuenow={
              isViewingActiveAntar
                ? Math.round(dasha.antarElapsed.elapsedPctExact)
                : inspectedAntar.progressPct
            }
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-light-secondary dark:bg-dark-secondary"
              style={{
                width: `${
                  isViewingActiveAntar
                    ? Math.max(2, Math.min(100, dasha.antarElapsed.elapsedPctExact))
                    : inspectedAntar.progressPct
                }%`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-mono tabular-nums">
              {antarDateRange}
              {isViewingActiveAntar && (
                <>
                  {' '}
                  · {isEn ? 'Left:' : 'शेष:'} {dasha.remainingAntarHi}
                </>
              )}
            </span>
            <span>
              {forecast.antarPlanet.natalHouse
                ? isEn
                  ? `Natal H${forecast.antarPlanet.natalHouse} · ${forecast.antarPlanet.natalRashiEn} · ${forecast.antarPlanet.dignityLabelEn}${forecast.antarPlanet.isRetrograde ? ' (R)' : ''}`
                  : `भाव ${forecast.antarPlanet.natalHouse} · ${forecast.antarPlanet.natalRashiHi} · ${forecast.antarPlanet.dignityLabelHi}${forecast.antarPlanet.isRetrograde ? ' (वक्री)' : ''}`
                : isEn
                ? forecast.antarPlanet.elementEn
                : forecast.antarPlanet.elementHi}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Interactive 9-Antardasha Sub-Period Strip */}
      <div className="flex flex-col gap-2 pt-gutter-sm border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
        <div className="flex items-center justify-between gap-2">
          <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Inspect any Antardasha inside ${forecast.mahaPlanet.nameEn} Mahadasha:`
              : `${forecast.mahaPlanet.nameHi} महादशा के भीतर किसी भी अन्तर्दशा का पूर्वानुमान चुनें:`}
          </span>
          <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {activeMaha.antardashas.length} {isEn ? 'sub-periods' : 'भुक्तियाँ'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 overscroll-x-contain">
          {activeMaha.antardashas.map((ad) => {
            const isSelected = ad.planet.key === inspectedAntar.planet.key;
            const isLive = ad.isActive;
            const label = isEn
              ? PLANET_EN_SHORT[ad.planet.key]
              : ad.planet.nameHi;
            const endYear = ad.endDate.getFullYear();

            return (
              <button
                key={`${ad.planet.key}-${ad.startDate.getTime()}`}
                type="button"
                onClick={() => setSelectedAntarKey(ad.planet.key)}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-label-xs transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                    : isLive
                    ? 'border-light-secondary/60 dark:border-dark-secondary/60 bg-light-secondary/8 dark:bg-dark-secondary/14 text-light-on-surface dark:text-dark-on-surface hover:bg-light-secondary/15 dark:hover:bg-dark-secondary/22'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/40 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                }`}
              >
                <span aria-hidden="true">{ad.planet.symbol}</span>
                <span>{label}</span>
                <span className="font-mono tabular-nums opacity-80">
                  {isLive ? (isEn ? 'Now' : 'अभी') : `’${String(endYear).slice(-2)}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3b. Visual Live Gochar Transit & Parashari House-Aspect Overlay */}
      {showTransitOverlay && (
        <DashaTransitOverlay overlay={transitOverlay} isEn={isEn} />
      )}

      {/* 4. Main 12-Col Breakdown: Left (Forecast & Domains) | Right (Psychological Planetary Remedies) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
        {/* Left 7 Cols: Forecast Breakdown & Life-Domain Gauges */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md lg:pr-gutter-lg lg:border-r border-light-outline-variant/70 dark:border-dark-outline-variant/70">
          {/* Narrative Synthesis */}
          <div className="flex flex-col gap-2">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Phase Dynamics & Natal Activation' : 'दशा-भुक्ति समन्वय व जन्मकुंडली प्रभाव'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn
                ? forecast.macroToMicroSynthesisEn
                : forecast.macroToMicroSynthesisHi}
            </p>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? forecast.natalHouseLinkEn : forecast.natalHouseLinkHi}
            </p>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              <span className={`font-semibold ${getAxisToneClass(forecast.axisAnalysis.level)}`}>
                {isEn
                  ? `${forecast.axisAnalysis.labelEn}: `
                  : `${forecast.axisAnalysis.labelHi}: `}
              </span>
              {isEn
                ? forecast.axisAnalysis.insightEn
                : forecast.axisAnalysis.insightHi}
            </p>
          </div>

          {/* 4 Life-Domain Intensity Bars */}
          <div className="flex flex-col gap-3 pt-gutter-sm border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? '4-Domain Life Forecast Index'
                  : 'जीवन के ४ प्रमुख क्षेत्रों का पूर्वानुमान'}
              </h3>
              <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Chart-weighted / 100' : 'कुंडली-आधारित / १००'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-gutter-lg gap-y-4">
              {forecast.domains.map((domain) => (
                <div key={domain.id} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-title text-label-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? domain.labelEn : domain.labelHi}
                    </span>
                    <span className="font-mono tabular-nums text-label-xs shrink-0">
                      <span className={`font-semibold ${getScoreTextClass(domain.score)}`}>
                        {domain.score}
                      </span>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        /100 · {isEn ? domain.trendLabelEn : domain.trendLabelHi}
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getScoreBarClass(domain.score)}`}
                      style={{ width: `${domain.score}%` }}
                    />
                  </div>
                  <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? domain.summaryEn : domain.summaryHi}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Strengths vs Psychological Shadow Triggers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-col gap-1.5">
              <h4 className="font-title text-label-md font-semibold text-light-tertiary dark:text-dark-tertiary">
                {isEn ? 'Constructive Leverage' : 'सकारात्मक शक्ति व अवसर'}
              </h4>
              <ul className="space-y-1.5 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc pl-4">
                {(isEn ? forecast.coreStrengthsEn : forecast.coreStrengthsHi).map(
                  (item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="flex flex-col gap-1.5">
              <h4 className="font-title text-label-md font-semibold text-light-error dark:text-dark-error">
                {isEn ? 'Psychological Watch-Points' : 'मानसिक सावधानी व संवेदनशील प्रवृत्ति'}
              </h4>
              <ul className="space-y-1.5 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc pl-4">
                {(isEn
                  ? forecast.psychologicalTriggersEn
                  : forecast.psychologicalTriggersHi
                ).map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Psychological Planetary Remedies (Interactive Checklist) */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'Psychological Planetary Remedies'
                  : 'मनोवैज्ञानिक एवं ग्रह-संतुलन उपाय'}
              </h3>
              <span className="font-mono tabular-nums text-label-xs text-light-primary dark:text-dark-primary shrink-0">
                {completedCount}/{forecast.remedies.length}{' '}
                {isEn ? 'practiced' : 'अभ्यासित'}
              </span>
            </div>

            {/* Interactive Filter Control */}
            <div className="inline-flex items-center gap-1 self-start p-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              {(
                [
                  { id: 'all', en: 'All 5', hi: 'सभी ५' },
                  { id: 'psychology', en: 'Mind & Habit', hi: 'मनोविज्ञान' },
                  { id: 'vedic', en: 'Vedic Anchor', hi: 'शास्त्रीय जप' },
                ] as const
              ).map((tab) => {
                const active = remedyFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRemedyFilter(tab.id)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded text-label-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? tab.en : tab.hi}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-light-outline-variant/65 dark:divide-dark-outline-variant/65">
            {visibleRemedies.map((rem) => {
              const checked = completedRemedyIds.includes(rem.id);
              const isWhyOpen = expandedWhyId === rem.id;

              return (
                <div key={rem.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1.5">
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={isEn ? rem.titleEn : rem.titleHi}
                      onClick={() => toggleCompletedRemedyId(rem.id)}
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                          : 'border-light-outline dark:border-dark-outline bg-transparent hover:border-light-primary dark:hover:border-dark-primary'
                      }`}
                    >
                      {checked && (
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          check
                        </span>
                      )}
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="font-medium text-light-secondary dark:text-dark-secondary">
                          {isEn ? rem.pillarLabelEn : rem.pillarLabelHi}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{isEn ? rem.targetLabelEn : rem.targetLabelHi}</span>
                      </div>

                      <h4
                        className={`font-title text-label-md font-semibold leading-snug ${
                          checked
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {isEn ? rem.titleEn : rem.titleHi}
                      </h4>

                      <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {isEn ? rem.practiceEn : rem.practiceHi}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-label-xs">
                        <span className="font-mono tabular-nums text-light-on-surface-variant/90 dark:text-dark-on-surface-variant/90">
                          {isEn ? rem.cadenceEn : rem.cadenceHi}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedWhyId(isWhyOpen ? null : rem.id)
                          }
                          className="text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                        >
                          {isWhyOpen
                            ? isEn
                              ? 'Hide rationale'
                              : 'तर्क छुपाएं'
                            : isEn
                            ? 'Why it works'
                            : 'मनोवैज्ञानिक कारण'}
                        </button>
                      </div>

                      {isWhyOpen && (
                        <p className="mt-1 pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-body text-body-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                          {isEn ? rem.whyItWorksEn : rem.whyItWorksHi}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quiet Mantra & Weekday Footer */}
          <div className="pt-3 mt-auto border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
            <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Antardasha Mantra Anchor · ${forecast.weekdayEn} · ${forecast.deityEn}`
                : `अन्तर्दशा मंत्र आधार · ${forecast.weekdayHi} · ${forecast.deityHi}`}
            </span>
            <p className="font-headline text-title-sm text-light-primary dark:text-dark-primary">
              {isEn ? forecast.mantraEn : forecast.mantraHi}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
