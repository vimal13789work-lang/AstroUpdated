import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildFullAntardashaTimeline,
  buildTransitionsIcsContent,
  buildUpcomingTransitionsCalendar,
  getPlanetNameEn,
  type AntardashaTimelineItem,
  type DashaTransitionAnalysis,
  type PeriodTone,
  type PratyantardashaTimelineItem,
  type TransitionSeverity,
} from '../../lib/dashaTransitionEngine';
import { downloadIcsFile } from '../../lib/icsExporter';
import type { DashaPlanetKey } from '../../lib/vimshottariDasha';
import { AcharyaAudioButton } from '../common/AcharyaAudioButton';
import {
  LAL_KITAB_PLANET_SHORT,
  PLANET_NAMES_EN,
  PLANET_NAMES_HI,
} from '../../lib/lalKitabDeepEngine';

interface AntardashaPratyantardashaTimelineCardProps {
  /** Optional externally controlled Mahadasha key (e.g. synced with GocharDashaView ribbon) */
  selectedMahaKey?: DashaPlanetKey;
  onSelectMahaKey?: (key: DashaPlanetKey) => void;
}

type TimelineViewTab = 'drilldown' | 'transitions';
type TransitionFilter = 'all' | 'antardasha' | 'pratyantardasha' | 'caution';

function getToneGlyph(tone: PeriodTone): string {
  if (tone === 'auspicious') return '●';
  if (tone === 'sensitive') return '▲';
  return '◆';
}

function getToneTextClass(tone: PeriodTone): string {
  if (tone === 'auspicious') return 'text-light-tertiary dark:text-dark-tertiary';
  if (tone === 'sensitive') return 'text-light-error dark:text-dark-error';
  if (tone === 'transformative') return 'text-light-secondary dark:text-dark-secondary';
  return 'text-light-primary dark:text-dark-primary';
}

function getSeverityGlyph(severity: TransitionSeverity): string {
  if (severity === 'sandhi-caution') return '▲';
  if (severity === 'pivotal') return '◆';
  return '●';
}

function getSeverityTextClass(severity: TransitionSeverity): string {
  if (severity === 'sandhi-caution') return 'text-light-error dark:text-dark-error';
  if (severity === 'pivotal') return 'text-light-secondary dark:text-dark-secondary';
  return 'text-light-tertiary dark:text-dark-tertiary';
}

export const AntardashaPratyantardashaTimelineCard: React.FC<
  AntardashaPratyantardashaTimelineCardProps
> = ({ selectedMahaKey: externalMahaKey, onSelectMahaKey }) => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    kundali,
    dasha,
    selectedDate,
    completedRemedyIds,
    toggleCompletedRemedyId,
  } = useUserProfile();

  const isEn = languageMode === 'en';

  const [viewTab, setViewTab] = useState<TimelineViewTab>('drilldown');
  const [internalMahaKey, setInternalMahaKey] = useState<DashaPlanetKey>(
    dasha.activeMahadasha.planet.key
  );
  const activeMahaKey = externalMahaKey ?? internalMahaKey;

  const setMahaKey = (key: DashaPlanetKey) => {
    setInternalMahaKey(key);
    onSelectMahaKey?.(key);
  };

  // Sync to active Mahadasha when profile or date shifts
  useEffect(() => {
    if (!externalMahaKey) {
      setInternalMahaKey(dasha.activeMahadasha.planet.key);
    }
  }, [activeProfileId, dasha.activeMahadasha.planet.key, externalMahaKey]);

  const selectedMaha = useMemo(
    () =>
      dasha.mahadashas.find((m) => m.planet.key === activeMahaKey) ??
      dasha.activeMahadasha,
    [dasha.mahadashas, activeMahaKey, dasha.activeMahadasha]
  );

  // Full Antardasha + Pratyantardasha timeline for the chosen Mahadasha
  const adTimeline: AntardashaTimelineItem[] = useMemo(
    () =>
      buildFullAntardashaTimeline({
        kundali,
        maha: selectedMaha,
        referenceDate: selectedDate,
      }),
    [kundali, selectedMaha, selectedDate]
  );

  const defaultAntarId = useMemo(() => {
    const active = adTimeline.find((a) => a.status === 'active');
    return active?.id ?? adTimeline[0]?.id ?? '';
  }, [adTimeline]);

  const [selectedAntarId, setSelectedAntarId] = useState<string>(defaultAntarId);

  useEffect(() => {
    setSelectedAntarId(defaultAntarId);
  }, [defaultAntarId]);

  const inspectedAntar = useMemo(
    () => adTimeline.find((a) => a.id === selectedAntarId) ?? adTimeline[0],
    [adTimeline, selectedAntarId]
  );

  const defaultPratyantarId = useMemo(() => {
    if (!inspectedAntar) return '';
    const activePd = inspectedAntar.pratyantardashas.find((p) => p.status === 'active');
    return activePd?.id ?? inspectedAntar.pratyantardashas[0]?.id ?? '';
  }, [inspectedAntar]);

  const [selectedPratyantarId, setSelectedPratyantarId] = useState<string>(defaultPratyantarId);

  useEffect(() => {
    setSelectedPratyantarId(defaultPratyantarId);
  }, [defaultPratyantarId]);

  const inspectedPd: PratyantardashaTimelineItem | undefined = useMemo(() => {
    if (!inspectedAntar) return undefined;
    return (
      inspectedAntar.pratyantardashas.find((p) => p.id === selectedPratyantarId) ??
      inspectedAntar.pratyantardashas[0]
    );
  }, [inspectedAntar, selectedPratyantarId]);

  // Which transition remedy to display in the right-hand inspector:
  // If the selected PD has its own PD transition, show it; if it's the opening PD of the AD (idx 0),
  // show the Antardasha's incoming Sandhi transition (which coincides with the exact same start date!)
  const inspectedTransition: DashaTransitionAnalysis | null = useMemo(() => {
    if (inspectedPd?.transitionFromPrev) return inspectedPd.transitionFromPrev;
    return inspectedAntar?.transitionFromPrev ?? null;
  }, [inspectedPd, inspectedAntar]);

  // Chronological Upcoming Transitions Calendar (Next 24 Months)
  const upcomingTransitions = useMemo(
    () =>
      buildUpcomingTransitionsCalendar({
        kundali,
        dasha,
        referenceDate: selectedDate,
        horizonMonths: 24,
      }),
    [kundali, dasha, selectedDate]
  );

  const [transitionFilter, setTransitionFilter] = useState<TransitionFilter>('all');
  const [expandedTransitionId, setExpandedTransitionId] = useState<string | null>(null);

  const filteredTransitions = useMemo(() => {
    return upcomingTransitions.filter((tr) => {
      if (transitionFilter === 'antardasha') return tr.level === 'antardasha';
      if (transitionFilter === 'pratyantardasha') return tr.level === 'pratyantardasha';
      if (transitionFilter === 'caution') return tr.severity === 'sandhi-caution';
      return true;
    });
  }, [upcomingTransitions, transitionFilter]);

  const nextUpcomingTransition = useMemo(
    () => upcomingTransitions.find((t) => t.daysFromRef >= 0) ?? upcomingTransitions[0] ?? null,
    [upcomingTransitions]
  );

  const isViewingActiveMaha = selectedMaha.planet.key === dasha.activeMahadasha.planet.key;
  const totalAdDays = useMemo(
    () => Math.max(1, adTimeline.reduce((sum, a) => sum + a.durationDays, 0)),
    [adTimeline]
  );
  const totalPdDays = useMemo(
    () =>
      Math.max(
        1,
        (inspectedAntar?.pratyantardashas ?? []).reduce((sum, p) => sum + p.durationDays, 0)
      ),
    [inspectedAntar]
  );

  const handleJumpToActiveNow = () => {
    setMahaKey(dasha.activeMahadasha.planet.key);
    const activeAd = adTimeline.find((a) => a.status === 'active');
    if (activeAd) {
      setSelectedAntarId(activeAd.id);
      const activePd = activeAd.pratyantardashas.find((p) => p.status === 'active');
      if (activePd) setSelectedPratyantarId(activePd.id);
    }
  };

  const handleExportTransitionsIcs = () => {
    const ics = buildTransitionsIcsContent(upcomingTransitions, kundali.name, isEn);
    downloadIcsFile(ics, `dasha-transitions-remedies-${kundali.birthDateStr}.ics`);
  };

  // Build audio script for the inspected MD -> AD -> PD & transition remedy
  const audioGuidanceText = useMemo(() => {
    if (!inspectedAntar || !inspectedPd) return '';
    const mName = isEn ? getPlanetNameEn(selectedMaha.planet.key) : selectedMaha.planet.nameHi;
    const aName = isEn ? getPlanetNameEn(inspectedAntar.planet.key) : inspectedAntar.planet.nameHi;
    const pName = isEn ? getPlanetNameEn(inspectedPd.planet.key) : inspectedPd.planet.nameHi;
    if (isEn) {
      const rem = inspectedTransition?.remedy;
      return `${mName} Mahadasha, ${aName} Antardasha, and ${pName} Pratyantardasha, from ${inspectedPd.startStrEn} to ${inspectedPd.endStrEn}. ${inspectedPd.lifeThemeEn} Key benefits: ${inspectedPd.prosEn} Watch-outs: ${inspectedPd.consEn} ${
        rem
          ? `Spiritual transition remedy: Invoke ${rem.deityEn}. Chant ${rem.mantraTranslit}, ${rem.japaCountEn}. ${rem.sandhiRitualEn} Affirmation: ${rem.sankalpaEn}`
          : ''
      }`;
    }
    const rem = inspectedTransition?.remedy;
    return `${mName} महादशा, ${aName} अन्तर्दशा एवं ${pName} प्रत्यन्तर्दशा, अवधि ${inspectedPd.startStrHi} से ${inspectedPd.endStrHi}। ${inspectedPd.lifeThemeHi} मुख्य लाभ: ${inspectedPd.prosHi} सावधानी: ${inspectedPd.consHi} ${
      rem
        ? `इस ग्रह संधि के आध्यात्मिक उपाय: ${rem.deityHi} का स्मरण करें। मंत्र: ${rem.mantraDevanagari}, ${rem.japaCountHi}। संधि साधना: ${rem.sandhiRitualHi} संकल्प: ${rem.sankalpaHi}`
        : ''
    }`;
  }, [inspectedAntar, inspectedPd, inspectedTransition, selectedMaha.planet, isEn]);

  if (!inspectedAntar) return null;

  const isRemedyDone = inspectedTransition
    ? completedRemedyIds.includes(inspectedTransition.remedy.remedyId)
    : false;

  return (
    <section
      aria-label={
        isEn
          ? 'Antardasha and Pratyantardasha Timeline Analysis with Transition Spiritual Remedies'
          : 'अन्तर्दशा एवं प्रत्यन्तर्दशा समयरेखा विश्लेषण और ग्रह संधि आध्यात्मिक उपाय'
      }
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg"
    >
      {/* Top Header & View Switcher */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-label-sm text-light-secondary dark:text-dark-secondary">
            <span>
              {isEn
                ? 'Antardasha & Pratyantardasha Transition Timeline'
                : 'अन्तर्दशा व प्रत्यन्तर्दशा संधि समयरेखा'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {nextUpcomingTransition
                ? isEn
                  ? `Next Shift: ${getPlanetNameEn(nextUpcomingTransition.fromPlanet.key)} → ${getPlanetNameEn(nextUpcomingTransition.toPlanet.key)} (${
                      nextUpcomingTransition.daysFromRef === 0
                        ? 'Today'
                        : `in ${nextUpcomingTransition.daysFromRef}d`
                    })`
                  : `अगली संधि: ${nextUpcomingTransition.fromPlanet.nameHi} → ${nextUpcomingTransition.toPlanet.nameHi} (${
                      nextUpcomingTransition.daysFromRef === 0
                        ? 'आज'
                        : `${nextUpcomingTransition.daysFromRef} दिन में`
                    })`
                : isEn
                  ? 'Full 120-Year Sub-Period Map'
                  : 'संपूर्ण १२०-वर्षीय उप-दशा मानचित्र'}
            </span>
          </div>

          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn
              ? 'Planetary Transition Analysis & Spiritual Remedies (Dasha Sandhi)'
              : 'ग्रह संधि विश्लेषण एवं आध्यात्मिक साधना उपाय (दशा संधि)'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container"
            role="tablist"
            aria-label={isEn ? 'Timeline mode' : 'समयरेखा दृश्य'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'drilldown'}
              onClick={() => setViewTab('drilldown')}
              className={`px-3 py-1.5 rounded text-label-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'drilldown'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {isEn ? 'AD → PD Timeline' : 'अन्तर्दशा → प्रत्यन्तर्दशा'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === 'transitions'}
              onClick={() => setViewTab('transitions')}
              className={`px-3 py-1.5 rounded text-label-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewTab === 'transitions'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {isEn
                ? `24-Month Shifts (${upcomingTransitions.length})`
                : `२४-माह संधि कैलेंडर (${upcomingTransitions.length})`}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportTransitionsIcs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-sm font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            title={
              isEn
                ? 'Download upcoming Antardasha & Pratyantardasha transition reminders with mantras'
                : 'आगामी ग्रह संधि व मंत्र रिमाइंडर कैलेंडर (.ics) डाउनलोड करें'
            }
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              event_upcoming
            </span>
            <span>{isEn ? 'Export Shifts .ics' : 'संधि .ics'}</span>
          </button>
        </div>
      </header>

      {/* =================================================================== */}
      {/* TAB 1: INTERACTIVE AD -> PD DUAL TIMELINE & SANDHI REMEDY INSPECTOR */}
      {/* =================================================================== */}
      {viewTab === 'drilldown' && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Mahadasha Selector Ribbon */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                {isEn
                  ? '1. Select Mahadasha Cycle'
                  : '१. महादशा चुनें'}
                {' · '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {selectedMaha.planet.symbol}{' '}
                  {isEn
                    ? `${getPlanetNameEn(selectedMaha.planet.key)} (${selectedMaha.durationYears}y)`
                    : `${selectedMaha.planet.nameHi} (${selectedMaha.durationYears} वर्ष)`}
                </strong>
                {' · '}
                <span className="font-mono tabular-nums">
                  {selectedMaha.startStrHi} – {selectedMaha.endStrHi}
                </span>
              </span>

              {!isViewingActiveMaha && (
                <button
                  type="button"
                  onClick={handleJumpToActiveNow}
                  className="text-label-sm font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {isEn ? 'Jump to Active Now' : 'वर्तमान सक्रिय दशा पर लौटें'}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {dasha.mahadashas.map((maha) => {
                const isSelected = maha.planet.key === selectedMaha.planet.key;
                return (
                  <button
                    key={maha.planet.key}
                    type="button"
                    onClick={() => setMahaKey(maha.planet.key)}
                    className={`px-2.5 py-1.5 rounded border text-label-sm transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                      isSelected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                        : maha.isActive
                          ? 'border-light-primary/60 dark:border-dark-primary/60 bg-light-primary/8 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-medium'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/50'
                    }`}
                  >
                    <span>{maha.planet.symbol}</span>
                    <span>{isEn ? getPlanetNameEn(maha.planet.key) : maha.planet.nameHi}</span>
                    {maha.isActive && (
                      <span className="font-mono tabular-nums text-[10px] opacity-90">
                        {isEn ? '(Now)' : '(सक्रिय)'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level 1: Proportional Antardasha Timeline Strip */}
          <div className="flex flex-col gap-2 pt-gutter-sm border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-label-sm">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `2. Antardasha (Bhukti) Timeline inside ${getPlanetNameEn(selectedMaha.planet.key)} Mahadasha — click any segment`
                  : `२. ${selectedMaha.planet.nameHi} महादशा के अंतर्गत अन्तर्दशा (भुक्ति) समयरेखा — किसी भी चरण पर क्लिक करें`}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? '● Auspicious · ◆ Balanced/Shift · ▲ Sensitive' : '● शुभ · ◆ संतुलित · ▲ संवेदनशील'}
              </span>
            </div>

            {/* Proportional visual bar */}
            <div className="flex w-full h-9 rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
              {adTimeline.map((ad) => {
                const widthPct = Math.max(5.5, (ad.durationDays / totalAdDays) * 100);
                const isSelected = ad.id === inspectedAntar.id;
                return (
                  <button
                    key={ad.id}
                    type="button"
                    onClick={() => setSelectedAntarId(ad.id)}
                    style={{ width: `${widthPct}%` }}
                    title={`${isEn ? getPlanetNameEn(ad.planet.key) : ad.planet.nameHi}: ${
                      isEn ? `${ad.startStrEn} – ${ad.endStrEn}` : `${ad.startStrHi} – ${ad.endStrHi}`
                    }`}
                    className={`relative h-full flex items-center justify-center px-1 border-r last:border-r-0 border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-label-sm font-mono tabular-nums transition-colors truncate ${
                      isSelected
                        ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-semibold'
                        : ad.status === 'active'
                          ? 'bg-light-primary/20 dark:bg-dark-primary/25 text-light-primary dark:text-dark-primary font-semibold'
                          : ad.status === 'completed'
                            ? 'bg-light-surface-container-high/70 dark:bg-dark-surface-container-high/70 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high'
                            : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    <span className="truncate">
                      {ad.planet.symbol} {isEn ? getPlanetNameEn(ad.planet.key).slice(0, 3) : ad.planet.nameHi}
                    </span>
                    {ad.status === 'active' && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-1 bg-light-primary dark:bg-dark-primary"
                        style={{ width: `${ad.progressPct}%` }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Antardasha Quick Selector Grid (9 cells with dates & duration) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-1">
              {adTimeline.map((ad) => {
                const isSelected = ad.id === inspectedAntar.id;
                return (
                  <button
                    key={ad.id}
                    type="button"
                    onClick={() => setSelectedAntarId(ad.id)}
                    className={`text-left rounded border px-2.5 py-2 transition-colors flex flex-col gap-0.5 ${
                      isSelected
                        ? 'border-light-secondary dark:border-dark-secondary bg-light-secondary/10 dark:bg-dark-secondary/15'
                        : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/60 hover:border-light-outline dark:hover:border-dark-outline'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-label-sm">
                      <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        <span className={`mr-1 ${getToneTextClass(ad.tone)}`}>
                          {getToneGlyph(ad.tone)}
                        </span>
                        {ad.planet.symbol} {isEn ? getPlanetNameEn(ad.planet.key) : ad.planet.nameHi}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                        {isEn ? ad.durationLabelEn : ad.durationLabelHi}
                      </span>
                    </div>
                    <div className="font-mono text-[10.5px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {isEn ? `${ad.startStrEn} – ${ad.endStrEn}` : `${ad.startStrHi} – ${ad.endStrHi}`}
                    </div>
                    <div className="text-[10.5px] font-medium flex items-center justify-between">
                      <span
                        className={
                          ad.status === 'active'
                            ? 'text-light-primary dark:text-dark-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }
                      >
                        {ad.status === 'active'
                          ? isEn
                            ? `Active · ${ad.progressPct}%`
                            : `सक्रिय · ${ad.progressPct}%`
                          : ad.status === 'completed'
                            ? isEn
                              ? 'Completed'
                              : 'पूर्ण'
                            : isEn
                              ? 'Upcoming'
                              : 'आगामी'}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        H{ad.natalHouse}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level 2: 9 Pratyantardasha Sub-Timeline Blocks inside Selected Antardasha */}
          <div className="flex flex-col gap-2 pt-gutter-sm border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-label-sm">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `3. Pratyantardasha (Sub-Sub-Periods) inside ${getPlanetNameEn(selectedMaha.planet.key)} → ${getPlanetNameEn(inspectedAntar.planet.key)}`
                  : `३. ${selectedMaha.planet.nameHi} → ${inspectedAntar.planet.nameHi} अन्तर्दशा की सभी प्रत्यन्तर्दशाएँ`}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `${inspectedAntar.startStrEn} – ${inspectedAntar.endStrEn} (${inspectedAntar.durationLabelEn})`
                  : `${inspectedAntar.startStrHi} – ${inspectedAntar.endStrHi} (${inspectedAntar.durationLabelHi})`}
              </span>
            </div>

            {/* Proportional PD Ribbon */}
            <div className="flex w-full h-7 rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
              {inspectedAntar.pratyantardashas.map((pd) => {
                const widthPct = Math.max(5.5, (pd.durationDays / totalPdDays) * 100);
                const isSelected = inspectedPd?.id === pd.id;
                return (
                  <button
                    key={pd.id}
                    type="button"
                    onClick={() => setSelectedPratyantarId(pd.id)}
                    style={{ width: `${widthPct}%` }}
                    title={`${isEn ? getPlanetNameEn(pd.planet.key) : pd.planet.nameHi}: ${
                      isEn ? `${pd.startStrEn} – ${pd.endStrEn}` : `${pd.startStrHi} – ${pd.endStrHi}`
                    }`}
                    className={`relative h-full flex items-center justify-center px-1 border-r last:border-r-0 border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-[11px] font-mono tabular-nums transition-colors truncate ${
                      isSelected
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                        : pd.status === 'active'
                          ? 'bg-light-tertiary/20 dark:bg-dark-tertiary/25 text-light-tertiary dark:text-dark-tertiary font-semibold'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    <span className="truncate">
                      {isEn ? getPlanetNameEn(pd.planet.key).slice(0, 3) : pd.planet.nameHi}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clickable Pratyantardasha Detail Cells */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              {inspectedAntar.pratyantardashas.map((pd) => {
                const isSelected = inspectedPd?.id === pd.id;
                const tr = pd.transitionFromPrev;
                return (
                  <button
                    key={pd.id}
                    type="button"
                    onClick={() => setSelectedPratyantarId(pd.id)}
                    className={`text-left rounded border px-3 py-2 transition-colors flex flex-col gap-1 ${
                      isSelected
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/15'
                        : 'border-light-outline-variant/75 dark:border-dark-outline-variant/75 bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-label-sm">
                      <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        <span className={`mr-1 ${getToneTextClass(pd.tone)}`}>
                          {getToneGlyph(pd.tone)}
                        </span>
                        {pd.planet.symbol} {isEn ? getPlanetNameEn(pd.planet.key) : pd.planet.nameHi}{' '}
                        <span className="font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          (H{pd.natalHouse})
                        </span>
                      </span>
                      <span className="font-mono text-[10.5px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                        {isEn ? pd.durationLabelEn : pd.durationLabelHi}
                      </span>
                    </div>

                    <div className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? `${pd.startStrEn} – ${pd.endStrEn}` : `${pd.startStrHi} – ${pd.endStrHi}`}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span
                        className={
                          pd.status === 'active'
                            ? 'font-semibold text-light-primary dark:text-dark-primary'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }
                      >
                        {pd.status === 'active'
                          ? isEn
                            ? `Active · ${pd.progressPct}% (${pd.daysRemaining}d left)`
                            : `सक्रिय · ${pd.progressPct}% (${pd.daysRemaining} दिन शेष)`
                          : pd.status === 'completed'
                            ? isEn
                              ? 'Completed'
                              : 'पूर्ण'
                            : isEn
                              ? `Starts in ${pd.daysUntilStart}d`
                              : `${pd.daysUntilStart} दिन में आरंभ`}
                      </span>
                      {tr && (
                        <span
                          className={`font-medium truncate ${getSeverityTextClass(tr.severity)}`}
                        >
                          {getSeverityGlyph(tr.severity)}{' '}
                          {tr.severity === 'sandhi-caution'
                            ? isEn
                              ? 'Sandhi'
                              : 'संधि'
                            : tr.severity === 'pivotal'
                              ? isEn
                                ? 'Shift'
                                : 'मोड़'
                              : isEn
                                ? 'Smooth'
                                : 'सुगम'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level 3: Detailed Period Analysis + Spiritual Remedy Protocol for This Planetary Transition */}
          {inspectedPd && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant items-stretch">
              {/* LEFT 5 COLS: MD -> AD -> PD Natal Analysis & Real-Life Pros / Cons */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-gutter-md lg:pr-gutter-md lg:border-r border-light-outline-variant/70 dark:border-dark-outline-variant/70">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                        {isEn
                          ? `${getPlanetNameEn(selectedMaha.planet.key)} MD → ${getPlanetNameEn(inspectedAntar.planet.key)} AD → ${getPlanetNameEn(inspectedPd.planet.key)} PD`
                          : `${selectedMaha.planet.nameHi} महादशा → ${inspectedAntar.planet.nameHi} अन्तर्दशा → ${inspectedPd.planet.nameHi} प्रत्यन्तर्दशा`}
                      </div>
                      <h3 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {inspectedPd.planet.symbol}{' '}
                        {isEn
                          ? `${getPlanetNameEn(inspectedPd.planet.key)} Pratyantardasha Analysis`
                          : `${inspectedPd.planet.nameHi} प्रत्यन्तर्दशा विश्लेषण`}
                      </h3>
                    </div>

                    <AcharyaAudioButton
                      text={audioGuidanceText}
                      lang={isEn ? 'en' : 'hi'}
                      labelEn="Listen Guidance"
                      labelHi="मार्गदर्शन सुनें"
                      compact
                    />
                  </div>

                  {/* Unboxed Metadata Row (Zero-Pill Discipline) */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant border-y border-light-outline-variant/60 dark:border-dark-outline-variant/60 py-2">
                    <span>
                      {isEn
                        ? `${inspectedPd.startStrEn} – ${inspectedPd.endStrEn}`
                        : `${inspectedPd.startStrHi} – ${inspectedPd.endStrHi}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{isEn ? inspectedPd.durationLabelEn : inspectedPd.durationLabelHi}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isEn
                        ? `Natal H${inspectedPd.natalHouse} (${inspectedPd.natalRashiEn}, ${inspectedPd.dignityEn})`
                        : `जन्म भाव ${inspectedPd.natalHouse} (${inspectedPd.natalRashiHi}, ${inspectedPd.dignityHi})`}
                    </span>
                    {inspectedPd.shadbalaPct !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Shadbala {inspectedPd.shadbalaPct}%</span>
                      </>
                    )}
                  </div>

                  {/* Tone & Harmonic Axis */}
                  <div className="flex flex-col gap-1 text-body-sm">
                    <div className={`font-semibold ${getToneTextClass(inspectedPd.tone)}`}>
                      {getToneGlyph(inspectedPd.tone)}{' '}
                      {isEn ? inspectedPd.toneLabelEn : inspectedPd.toneLabelHi}
                    </div>
                    <div className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'AD → PD Axis: ' : 'अन्तर्दशा → प्रत्यन्तर्दशा अक्ष: '}
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? inspectedPd.axisFromAntarEn : inspectedPd.axisFromAntarHi}
                      </strong>
                    </div>
                  </div>

                  <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? inspectedPd.lifeThemeEn : inspectedPd.lifeThemeHi}
                  </p>
                  <PlainMeaning reading={inspectedPd.plain} />

                  {/* Pros & Cons */}
                  <div className="flex flex-col gap-2 pt-1 text-body-sm leading-relaxed">
                    <p className="text-light-on-surface dark:text-dark-on-surface">
                      <strong className="text-light-tertiary dark:text-dark-tertiary">
                        ● {isEn ? 'Opportunities (Pros): ' : 'अवसर एवं लाभ (Pros): '}
                      </strong>
                      {isEn ? inspectedPd.prosEn : inspectedPd.prosHi}
                    </p>
                    <p className="text-light-on-surface dark:text-dark-on-surface">
                      <strong className="text-light-error dark:text-dark-error">
                        ▲ {isEn ? 'Watch-Outs (Cons): ' : 'सावधानियाँ (Cons): '}
                      </strong>
                      {isEn ? inspectedPd.consEn : inspectedPd.consHi}
                    </p>
                  </div>
                </div>

                {/* Antardasha Context Footer */}
                <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  <strong className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? `Parent Antardasha (${getPlanetNameEn(inspectedAntar.planet.key)}): `
                      : `मुख्य अन्तर्दशा (${inspectedAntar.planet.nameHi}): `}
                  </strong>
                  {isEn ? inspectedAntar.lifeThemeEn : inspectedAntar.lifeThemeHi}
                </div>
                <PlainMeaning reading={inspectedAntar.plain} />
              </div>

              {/* RIGHT 7 COLS: SPIRITUAL REMEDY PROTOCOL FOR THIS PLANETARY TRANSITION */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                {inspectedTransition ? (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className={`text-label-sm font-semibold ${getSeverityTextClass(inspectedTransition.severity)}`}>
                          {getSeverityGlyph(inspectedTransition.severity)}{' '}
                          {isEn
                            ? inspectedTransition.severityLabelEn
                            : inspectedTransition.severityLabelHi}
                          {' · '}
                          <span className="font-mono tabular-nums">
                            {isEn
                              ? inspectedTransition.transitionDateStrEn
                              : inspectedTransition.transitionDateStrHi}
                          </span>
                        </div>
                        <h3 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                          {isEn
                            ? `Transition Remedy: ${inspectedTransition.fromPlanet.symbol} ${getPlanetNameEn(inspectedTransition.fromPlanet.key)} → ${inspectedTransition.toPlanet.symbol} ${getPlanetNameEn(inspectedTransition.toPlanet.key)}`
                            : `ग्रह संधि उपाय: ${inspectedTransition.fromPlanet.symbol} ${inspectedTransition.fromPlanet.nameHi} → ${inspectedTransition.toPlanet.symbol} ${inspectedTransition.toPlanet.nameHi}`}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          toggleCompletedRemedyId(inspectedTransition.remedy.remedyId)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-label-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isRemedyDone
                            ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary/12 dark:bg-dark-tertiary/20 text-light-tertiary dark:text-dark-tertiary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          {isRemedyDone ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                        <span>
                          {isRemedyDone
                            ? isEn
                              ? 'Remedy Practiced'
                              : 'साधना पूर्ण'
                            : isEn
                              ? 'Mark Practiced'
                              : 'पूर्ण चिह्नित करें'}
                        </span>
                      </button>
                    </div>

                    {/* Sandhi Window & Elemental Shift Metadata */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant border-y border-light-outline-variant/60 dark:border-dark-outline-variant/60 py-2">
                      <span>
                        {isEn ? 'Sandhi Window: ' : 'संधि अवधि: '}
                        <strong className="text-light-on-surface dark:text-dark-on-surface">
                          {isEn
                            ? inspectedTransition.sandhiWindowEn
                            : inspectedTransition.sandhiWindowHi}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isEn
                          ? inspectedTransition.elementShiftEn
                          : inspectedTransition.elementShiftHi}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isEn ? inspectedTransition.houseAxisEn : inspectedTransition.houseAxisHi}
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {isEn
                        ? inspectedTransition.shiftMeaningEn
                        : inspectedTransition.shiftMeaningHi}
                    </p>
                    <PlainMeaning reading={inspectedTransition.plain} />

                    {/* Sacred Mantra & Deity Spotlight (Flat subtle surface, no nested shadow) */}
                    <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-label-sm">
                        <span className="font-semibold text-light-primary dark:text-dark-primary">
                          {isEn ? 'Sacred Beej Mantra & Presiding Deity' : 'बीज मंत्र एवं आराध्य देव'}
                        </span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn
                            ? inspectedTransition.remedy.deityEn
                            : inspectedTransition.remedy.deityHi}
                        </span>
                      </div>
                      <p className="font-headline text-title-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {inspectedTransition.remedy.mantraDevanagari}
                      </p>
                      {isEn && (
                        <p className="font-body text-body-xs italic text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {inspectedTransition.remedy.mantraTranslit}
                        </p>
                      )}
                      <div className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-0.5">
                        {isEn
                          ? `${inspectedTransition.remedy.japaCountEn} · ${inspectedTransition.remedy.bestTimeEn} · Peak Day: ${inspectedTransition.remedy.weekdayEn}`
                          : `${inspectedTransition.remedy.japaCountHi} · ${inspectedTransition.remedy.bestTimeHi} · प्रमुख वार: ${inspectedTransition.remedy.weekdayHi}`}
                      </div>
                    </div>

                    {/* 4-Part Spiritual Remedy Checklist Grid */}
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm leading-relaxed">
                      <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
                        <dt className="text-label-sm font-semibold text-light-secondary dark:text-dark-secondary mb-0.5">
                          {isEn ? 'Sandhi Bridge Ritual' : 'दशा संधि सेतु साधना'}
                        </dt>
                        <dd className="text-light-on-surface dark:text-dark-on-surface text-body-xs">
                          {isEn
                            ? inspectedTransition.remedy.sandhiRitualEn
                            : inspectedTransition.remedy.sandhiRitualHi}
                        </dd>
                      </div>

                      <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
                        <dt className="text-label-sm font-semibold text-light-tertiary dark:text-dark-tertiary mb-0.5">
                          {isEn ? 'Sattvic Daan (Charity)' : 'सात्त्विक दान व सेवा'}
                        </dt>
                        <dd className="text-light-on-surface dark:text-dark-on-surface text-body-xs">
                          {isEn
                            ? inspectedTransition.remedy.daanEn
                            : inspectedTransition.remedy.daanHi}
                        </dd>
                      </div>

                      {/* Lal Kitab Sandhi Household Upaay & Layman Precaution */}
                      {(() => {
                        const lkSpec = LAL_KITAB_PLANET_SHORT[inspectedTransition.toPlanet.key];
                        return (
                          <div className="sm:col-span-2 rounded border border-amber-700/35 dark:border-amber-400/35 bg-amber-50/45 dark:bg-amber-950/20 p-3 text-body-xs space-y-1">
                            <div className="font-semibold text-amber-900 dark:text-amber-300">
                              {isEn
                                ? `Lal Kitab Sandhi Care (${PLANET_NAMES_EN[inspectedTransition.toPlanet.key]} Entry)`
                                : `लाल किताब दशा-संधि उपाय (${PLANET_NAMES_HI[inspectedTransition.toPlanet.key]} प्रवेश)`}
                            </div>
                            <p className="text-light-on-surface dark:text-dark-on-surface">
                              <strong>{isEn ? 'Household Upaay: ' : 'घरेलू उपाय: '}</strong>
                              {isEn ? lkSpec.lkRemedyEn : lkSpec.lkRemedyHi}
                            </p>
                            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              <strong>{isEn ? 'Layman Habit: ' : 'सामान्य सावधानी: '}</strong>
                              {isEn ? lkSpec.laymanFixEn : lkSpec.laymanFixHi}
                            </p>
                          </div>
                        );
                      })()}

                      <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
                        <dt className="text-label-sm font-semibold text-light-primary dark:text-dark-primary mb-0.5">
                          {isEn ? 'Dhyana & Sankalpa' : 'ध्यान एवं आंतरिक संकल्प'}
                        </dt>
                        <dd className="text-light-on-surface dark:text-dark-on-surface text-body-xs">
                          {isEn
                            ? inspectedTransition.remedy.meditationEn
                            : inspectedTransition.remedy.meditationHi}{' '}
                          <span className="italic block mt-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            “
                            {isEn
                              ? inspectedTransition.remedy.sankalpaEn
                              : inspectedTransition.remedy.sankalpaHi}
                            ”
                          </span>
                        </dd>
                      </div>

                      <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
                        <dt className="text-label-sm font-semibold text-light-error dark:text-dark-error mb-0.5">
                          {isEn ? 'Transition Precaution' : 'संधि काल की सावधानी'}
                        </dt>
                        <dd className="text-light-on-surface dark:text-dark-on-surface text-body-xs">
                          {isEn
                            ? inspectedTransition.remedy.precautionEn
                            : inspectedTransition.remedy.precautionHi}
                        </dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn
                      ? 'Select any Antardasha or Pratyantardasha segment above to view its exact planetary transition ritual, mantra, and spiritual precautions.'
                      : 'उसकी सटीक ग्रह संधि साधना, मंत्र और आध्यात्मिक उपाय देखने के लिए ऊपर किसी भी अन्तर्दशा या प्रत्यन्तर्दशा चरण को चुनें।'}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: CHRONOLOGICAL 24-MONTH PLANETARY TRANSITIONS & SANDHI LOG    */}
      {/* =================================================================== */}
      {viewTab === 'transitions' && (
        <div className="flex flex-col gap-gutter-md">
          {/* Filter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter planetary transitions">
              {(
                [
                  { id: 'all', en: `All Shifts (${upcomingTransitions.length})`, hi: `सभी संधियाँ (${upcomingTransitions.length})` },
                  { id: 'antardasha', en: 'Major AD Shifts', hi: 'प्रमुख अन्तर्दशा संधि' },
                  { id: 'pratyantardasha', en: 'PD Shifts', hi: 'प्रत्यन्तर्दशा संधि' },
                  { id: 'caution', en: 'High-Sensitivity Sandhi', hi: 'संवेदनशील संधि काल' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTransitionFilter(f.id)}
                  className={`px-3 py-1.5 rounded border text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                    transitionFilter === f.id
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/50'
                  }`}
                >
                  {isEn ? f.en : f.hi}
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Click any transition row to expand its full Mantra, Ritual & Daan'
                : 'पूर्ण मंत्र, साधना व दान देखने हेतु किसी भी संधि पंक्ति पर क्लिक करें'}
            </span>
          </div>

          {filteredTransitions.length === 0 ? (
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center justify-between gap-2">
              <span>
                {isEn
                  ? 'No planetary transitions match this filter in the next 24 months.'
                  : 'आगामी २४ माह में इस फ़िल्टर के अंतर्गत कोई ग्रह संधि नहीं मिली।'}
              </span>
              <button
                type="button"
                onClick={() => setTransitionFilter('all')}
                className="text-label-sm font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                {isEn ? 'Show All Shifts' : 'सभी संधियाँ देखें'}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-light-outline-variant/70 dark:divide-dark-outline-variant/70 border-y border-light-outline-variant dark:border-dark-outline-variant">
              {filteredTransitions.map((tr) => {
                const isExpanded = expandedTransitionId === tr.id;
                const done = completedRemedyIds.includes(tr.remedy.remedyId);
                const countdownLabel = tr.isInSandhiWindow
                  ? isEn
                    ? 'Active Sandhi Now'
                    : 'सक्रिय संधि काल'
                  : tr.daysFromRef > 0
                    ? isEn
                      ? `In ${tr.daysFromRef}d`
                      : `${tr.daysFromRef} दिन में`
                    : isEn
                      ? `${Math.abs(tr.daysFromRef)}d ago`
                      : `${Math.abs(tr.daysFromRef)} दिन पूर्व`;

                return (
                  <div key={tr.id} className="flex flex-col">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTransitionId(isExpanded ? null : tr.id)
                      }
                      aria-expanded={isExpanded}
                      className={`w-full text-left py-3 px-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container ${
                        tr.isInSandhiWindow
                          ? 'bg-light-secondary/8 dark:bg-dark-secondary/12'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                        <span className="font-mono text-label-sm tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface w-24 shrink-0">
                          {isEn ? tr.transitionDateStrEn : tr.transitionDateStrHi}
                        </span>

                        <span className={`text-label-sm font-semibold shrink-0 ${getSeverityTextClass(tr.severity)}`}>
                          {getSeverityGlyph(tr.severity)}{' '}
                          {tr.level === 'antardasha'
                            ? isEn
                              ? 'AD Shift'
                              : 'अन्तर्दशा संधि'
                            : isEn
                              ? 'PD Shift'
                              : 'प्रत्यन्तर्दशा संधि'}
                        </span>

                        <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                          {tr.fromPlanet.symbol}{' '}
                          {isEn ? getPlanetNameEn(tr.fromPlanet.key) : tr.fromPlanet.nameHi} →{' '}
                          {tr.toPlanet.symbol}{' '}
                          {isEn ? getPlanetNameEn(tr.toPlanet.key) : tr.toPlanet.nameHi}
                        </span>

                        <span className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          ({isEn ? getPlanetNameEn(tr.mahaPlanet.key) : tr.mahaPlanet.nameHi} MD ·{' '}
                          {isEn ? tr.elementShiftEn : tr.elementShiftHi})
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {done && (
                          <span className="text-label-sm text-light-tertiary dark:text-dark-tertiary font-medium">
                            ● {isEn ? 'Practiced' : 'पूर्ण'}
                          </span>
                        )}
                        <span
                          className={`font-mono text-label-sm tabular-nums ${
                            tr.isInSandhiWindow
                              ? 'font-bold text-light-error dark:text-dark-error'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {countdownLabel}
                        </span>
                        <span
                          className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          aria-hidden="true"
                        >
                          {isExpanded ? 'expand_less' : 'expand_more'}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-3 pb-4 pt-2 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-body-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span>
                            {isEn ? 'Sandhi Window: ' : 'संधि अवधि: '}
                            <strong className="text-light-on-surface dark:text-dark-on-surface">
                              {isEn ? tr.sandhiWindowEn : tr.sandhiWindowHi}
                            </strong>
                            {' · '}
                            {isEn ? tr.houseAxisEn : tr.houseAxisHi}
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleCompletedRemedyId(tr.remedy.remedyId)}
                            className="inline-flex items-center gap-1 text-label-sm font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                          >
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              {done ? 'check_circle' : 'radio_button_unchecked'}
                            </span>
                            <span>
                              {done
                                ? isEn
                                  ? 'Marked Practiced'
                                  : 'साधना पूर्ण चिह्नित'
                                : isEn
                                  ? 'Mark Remedy Practiced'
                                  : 'साधना पूर्ण चिह्नित करें'}
                            </span>
                          </button>
                        </div>

                        <p className="text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                          {isEn ? tr.shiftMeaningEn : tr.shiftMeaningHi}
                        </p>
                        <PlainMeaning reading={tr.plain} />

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-body-xs leading-relaxed pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                          <div>
                            <span className="font-semibold text-light-primary dark:text-dark-primary block">
                              {isEn ? 'Mantra & Deity' : 'मंत्र एवं आराध्य देव'}
                            </span>
                            <span className="font-headline text-body-md font-semibold text-light-on-surface dark:text-dark-on-surface block">
                              {tr.remedy.mantraDevanagari}
                            </span>
                            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                              {isEn
                                ? `${tr.remedy.deityEn} · ${tr.remedy.japaCountEn} (${tr.remedy.bestTimeEn})`
                                : `${tr.remedy.deityHi} · ${tr.remedy.japaCountHi} (${tr.remedy.bestTimeHi})`}
                            </span>
                          </div>

                          <div>
                            <span className="font-semibold text-light-secondary dark:text-dark-secondary block">
                              {isEn ? 'Sandhi Bridge Ritual' : 'संधि सेतु साधना'}
                            </span>
                            <span className="text-light-on-surface dark:text-dark-on-surface">
                              {isEn ? tr.remedy.sandhiRitualEn : tr.remedy.sandhiRitualHi}
                            </span>
                          </div>

                          <div>
                            <span className="font-semibold text-light-tertiary dark:text-dark-tertiary block">
                              {isEn ? 'Sattvic Daan & Meditation' : 'सात्त्विक दान व ध्यान'}
                            </span>
                            <span className="text-light-on-surface dark:text-dark-on-surface">
                              {isEn
                                ? `${tr.remedy.daanEn} ${tr.remedy.meditationEn}`
                                : `${tr.remedy.daanHi} ${tr.remedy.meditationHi}`}
                            </span>
                          </div>

                          <div>
                            <span className="font-semibold text-light-error dark:text-dark-error block">
                              {isEn ? 'Transition Precaution' : 'संक्रमण सावधानी'}
                            </span>
                            <span className="text-light-on-surface dark:text-dark-on-surface">
                              {isEn ? tr.remedy.precautionEn : tr.remedy.precautionHi}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
