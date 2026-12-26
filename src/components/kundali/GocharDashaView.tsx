import { AppScoreNote } from '../common/AppScoreNote';
import { KundaliLinkStrip } from '../common/KundaliLinkStrip';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { GocharFalCard } from './GocharFalCard';
import { DashaFalCard } from './DashaFalCard';
import { useUserProfile } from '../../context/UserProfileContext';
import { RASHI_NAMES_HI, type PlanetKey } from '../../lib/vedicKundali';
import {
  calculatePrashnaKundali,
  calculateVarshaDay,
  calculateVarshaMonths,
  calculateVarshaphal,
  PRASHNA_TOPICS,
  type PrashnaTopicId,
} from '../../lib/varshaphalAndPrashna';
import { generateLifeEventsPrediction } from '../../lib/lifeEventsPrediction';
import {
  buildDashaTransitionsIcsContent,
  buildGocharTransitionsIcsContent,
  downloadIcsFile,
  type GocharIcsShiftItem,
} from '../../lib/icsExporter';
import { NorthIndianChartSvg, PLANET_NAME_EN, RASHI_SHORT_EN, type SimpleHouseCell } from './KundaliChartVisuals';
import { VedicDeepAnalysisPanel } from './VedicDeepAnalysisPanel';
import { playDeviceSpeechFallback } from '../../lib/bhaktiAudioEngine';
import type { DashaPlanetKey } from '../../lib/vimshottariDasha';
import { DualTransitNatalChartCard } from './DualTransitNatalChartCard';
import { AntardashaPratyantardashaTimelineCard } from './AntardashaPratyantardashaTimelineCard';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';
import { getDashaDailyAdvice, getPlanetPlainGuide } from '../../lib/plainLanguageGuidance';
import {
  LAL_KITAB_PLANET_SHORT,
  PLANET_NAMES_EN,
  PLANET_NAMES_HI,
  type LaymanVerdictBundle,
} from '../../lib/lalKitabDeepEngine';

type GocharSectionTab = 'dasha-gochar' | 'varshaphal-prashna' | 'life-events';

interface GocharDashaViewProps {
  selectedDate: Date;
  initialSection?: GocharSectionTab;
  onOpenDashaCalendar?: () => void;
}

const TRANSIT_PLANET_KEYS: PlanetKey[] = [
  'saturn',
  'jupiter',
  'rahu',
  'ketu',
  'mars',
  'sun',
  'venus',
];

// Classical benefic houses from Janma Chandra Rashi (Gochar Phala)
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

const AVG_DAYS_PER_SIGN: Record<PlanetKey, number> = {
  sun: 30.4,
  moon: 2.3,
  mars: 45,
  mercury: 25,
  jupiter: 365,
  venus: 28,
  saturn: 912,
  rahu: 548,
  ketu: 548,
};

function formatDaysDurationEn(totalDays: number): string {
  const safeDays = Math.max(0, Math.round(totalDays));
  if (safeDays === 0) return '< 1 day';
  const years = Math.floor(safeDays / 365.2425);
  const remAfterYears = Math.max(0, Math.round(safeDays - years * 365.2425));
  const months = Math.floor(remAfterYears / 30.437);
  const days = Math.max(0, Math.round(remAfterYears - months * 30.437));
  const parts: string[] = [];
  if (years > 0) parts.push(`${years}y`);
  if (months > 0) parts.push(`${months}m`);
  if (years === 0 && days > 0) parts.push(`${days}d`);
  return parts.length > 0 ? parts.join(' ') : '< 1 day';
}

function formatDashaDateStr(date: Date, fallbackHi: string, isEn: boolean): string {
  if (!isEn) return fallbackHi;
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const GocharDashaView: React.FC<GocharDashaViewProps> = ({
  selectedDate,
  initialSection = 'dasha-gochar',
  onOpenDashaCalendar,
}) => {
  const { languageMode } = useAppSettings();
  const { kundali, transitKundali, dasha, birthCity } = useUserProfile();
  const isEn = languageMode === 'en';

  const [section, setSection] = useState<GocharSectionTab>(initialSection);

  // Selected Mahadasha for drilldown (defaults to active Mahadasha)
  const [selectedMahaKey, setSelectedMahaKey] = useState<DashaPlanetKey>(
    dasha.activeMahadasha.planet.key
  );
  // कुंडली या तारीख बदले तो चुनी हुई महादशा भी नई कुंडली की चल रही महादशा हो
  useEffect(() => setSelectedMahaKey(dasha.activeMahadasha.planet.key), [dasha]);
  const selectedMaha =
    dasha.mahadashas.find((m) => m.planet.key === selectedMahaKey) ?? dasha.activeMahadasha;

  // Dasha Audio Companion state
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      audioAbortRef.current?.abort();
    };
  }, []);

  // Varshaphal state
  const [targetYear, setTargetYear] = useState<number>(selectedDate.getFullYear());
  const selectedYear = selectedDate.getFullYear();
  useEffect(() => setTargetYear(selectedYear), [selectedYear]);
  const varshaphal = useMemo(
    () => calculateVarshaphal(kundali, targetYear, birthCity, selectedDate),
    [kundali, targetYear, birthCity, selectedDate]
  );
  const [monthsOpen, setMonthsOpen] = useState(false);
  const months = useMemo(
    () => (monthsOpen ? calculateVarshaMonths(kundali, varshaphal, birthCity, selectedDate) : []),
    [monthsOpen, kundali, varshaphal, birthCity, selectedDate]
  );
  const yearDay = useMemo(
    () => (months.length ? calculateVarshaDay(kundali, varshaphal, months, birthCity, selectedDate) : null),
    [months, kundali, varshaphal, birthCity, selectedDate]
  );

  const varshaHouses: SimpleHouseCell[] = useMemo(
    () =>
      varshaphal.varshaKundali.houses.map((h) => ({
        houseNumber: h.houseNumber,
        rashiIndex: h.rashiIndex,
        rashiNumber: h.rashiNumber,
        rashiNameHi: h.rashiNameHi,
        planets: h.planets.map((p) => ({
          key: p.key,
          shortHi: p.shortHi,
          nameHi: p.nameHi,
          symbol: p.symbol,
          isRetrograde: p.isRetrograde,
        })),
      })),
    [varshaphal]
  );

  // Prashna Kundali state
  const [prashnaTopic, setPrashnaTopic] = useState<PrashnaTopicId>('career');
  const [prashnaQuestion, setPrashnaQuestion] = useState('');
  const [prashnaNumInput, setPrashnaNumInput] = useState('');
  const [prashnaCastSeed, setPrashnaCastSeed] = useState<number>(0);

  const prashnaReading = useMemo(() => {
    const parsedNum = prashnaNumInput.trim() ? Number(prashnaNumInput.trim()) : null;
    const validNum =
      parsedNum !== null && !Number.isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 108
        ? parsedNum
        : null;
    // Reference prashnaCastSeed so clicking Cast Now recalculates with fresh moment
    const moment = prashnaCastSeed > 0 ? new Date() : selectedDate;
    return calculatePrashnaKundali({
      topicId: prashnaTopic,
      questionText: prashnaQuestion,
      prashnaNumber: validNum,
      city: birthCity,
      moment,
    });
  }, [prashnaTopic, prashnaQuestion, prashnaNumInput, birthCity, selectedDate, prashnaCastSeed]);

  // Life Events Forecast
  const lifeEvents = useMemo(
    () => generateLifeEventsPrediction(kundali, dasha, selectedDate),
    [kundali, dasha, selectedDate]
  );

  // 7-Planet Gochar analysis from Natal Moon
  const natalMoon = kundali.planets.find((p) => p.key === 'moon')!;
  const gocharRows = useMemo(() => {
    return TRANSIT_PLANET_KEYS.map((key) => {
      const tr = transitKundali.planets.find((p) => p.key === key)!;
      const houseFromMoon = ((tr.rashiIndex - natalMoon.rashiIndex + 12) % 12) + 1;
      const houseFromLagna = ((tr.rashiIndex - kundali.lagnaRashiIndex + 12) % 12) + 1;
      const isBenefic = GOCHAR_BENEFIC_HOUSES[key].includes(houseFromMoon);
      const isNeutral = !isBenefic && [1, 4, 5, 7, 9, 10].includes(houseFromMoon);
      const progressPct = Math.max(4, Math.min(98, Math.round((tr.degreeInRashi / 30) * 100)));
      const remainingDeg = Math.max(0.5, 30 - tr.degreeInRashi);
      const daysToNextSign = Math.max(
        1,
        Math.round((remainingDeg / 30) * AVG_DAYS_PER_SIGN[key])
      );
      const nextSignIdx =
        key === 'rahu' || key === 'ketu'
          ? (tr.rashiIndex + 11) % 12
          : (tr.rashiIndex + 1) % 12;
      const estimatedDate = new Date(
        selectedDate.getTime() + daysToNextSign * 24 * 60 * 60 * 1000
      );

      return {
        planet: tr,
        houseFromMoon,
        houseFromLagna,
        tone: isBenefic ? ('shubh' as const) : isNeutral ? ('sama' as const) : ('caution' as const),
        toneLabel: isBenefic
          ? isEn ? 'Shubh' : 'शुभ'
          : isNeutral
            ? isEn ? 'Balanced' : 'सम'
            : isEn ? 'Mindful' : 'सजग',
        progressPct,
        nextSignIdx,
        estimatedDate,
      };
    });
  }, [transitKundali, natalMoon, kundali.lagnaRashiIndex, selectedDate, isEn]);

  const handleExportDashaIcs = () => {
    const ics = buildDashaTransitionsIcsContent(dasha, kundali.name);
    downloadIcsFile(ics, `vimshottari-dasha-${kundali.birthDateStr}.ics`);
  };

  const handleExportGocharIcs = () => {
    const shifts: GocharIcsShiftItem[] = gocharRows.map((row) => ({
      planetKey: row.planet.key,
      planetNameHi: row.planet.nameHi,
      fromRashiHi: row.planet.rashiNameHi,
      toRashiHi: RASHI_NAMES_HI[row.nextSignIdx],
      estimatedDate: row.estimatedDate,
      houseDomainHi: `चन्द्र से भाव ${row.houseFromMoon} / लग्न से भाव ${row.houseFromLagna}`,
      impactHi: `${row.toneLabel} संचरण (${row.planet.degreeFormatted})`,
    }));
    const ics = buildGocharTransitionsIcsContent(shifts, kundali.name);
    downloadIcsFile(ics, `gochar-transits-${selectedDate.getFullYear()}.ics`);
  };

  const handleGenerateDashaAudio = async () => {
    setAudioLoading(true);
    setAudioError(null);
    audioAbortRef.current?.abort();
    const controller = new AbortController();
    audioAbortRef.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        throw new Error('OFFLINE_MODE');
      }
      const scriptHi = `${kundali.name ? `${kundali.name} जी के लिए ` : ''}वर्तमान विंशोत्तरी दशा मार्गदर्शन। आपकी सक्रिय महादशा ${dasha.activeMahadasha.planet.nameHi} की है और अन्तर्दशा ${dasha.activeAntardasha.planet.nameHi} की चल रही है। ${dasha.spiritualSynthesisHi} इस चरण के लिए साधना उपाय: ${dasha.activeAntardasha.planet.sadhanaUpayaHi} शांति मंत्र: ${dasha.activeAntardasha.planet.mantraHi}`;
      const res = await fetch('/api/dasha-phala-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ scriptHi, voiceName: 'Kore', mode: 'dasha' }),
      });
      window.clearTimeout(timer);
      const rawText = await res.text();
      let data: { audioBase64?: string; mimeType?: string; error?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        throw new Error(
          isEn
            ? 'Audio service is temporarily busy. Please try again.'
            : 'ऑडियो सेवा अभी अस्थायी रूप से व्यस्त है। कृपया पुनः प्रयास करें।'
        );
      }
      if (!res.ok || !data?.audioBase64) {
        throw new Error(data?.error || 'Audio unavailable');
      }
      const url = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      setAudioUrl(url);
      window.setTimeout(() => {
        audioRef.current?.play().catch(() => undefined);
      }, 150);
    } catch {
      const cancel = playDeviceSpeechFallback({
        text: `${kundali.name ? `${kundali.name} जी के लिए ` : ''}वर्तमान विंशोत्तरी दशा मार्गदर्शन। आपकी सक्रिय महादशा ${dasha.activeMahadasha.planet.nameHi} की है और अन्तर्दशा ${dasha.activeAntardasha.planet.nameHi} की चल रही है। ${dasha.spiritualSynthesisHi} इस चरण के लिए साधना उपाय: ${dasha.activeAntardasha.planet.sadhanaUpayaHi}`,
        lang: 'hi-IN',
        onStart: () => {
          setAudioLoading(false);
          setAudioError(null);
        },
        onError: () => {
          setAudioError(
            isEn
              ? 'Audio narrator is currently offline.'
              : 'ऑडियो वाचन अभी उपलब्ध नहीं है।'
          );
        },
      });
      if (!cancel) {
        setAudioError(
          isEn
            ? 'Audio narrator is currently offline.'
            : 'ऑडियो वाचन अभी उपलब्ध नहीं है।'
        );
      }
    } finally {
      window.clearTimeout(timer);
      setAudioLoading(false);
    }
  };

  const totalMahaYears = useMemo(
    () => dasha.mahadashas.reduce((acc, m) => acc + m.durationYears, 0),
    [dasha]
  );

  const gocharLaymanBundle = useMemo<LaymanVerdictBundle>(() => {
    const beneficRows = gocharRows.filter((r) => r.tone === 'shubh');
    const cautionRows = gocharRows.filter((r) => r.tone === 'caution');
    const topSupport = beneficRows[0] ?? gocharRows[0];
    const topWatch = cautionRows[0] ?? gocharRows[0];
    const watchSpec = LAL_KITAB_PLANET_SHORT[topWatch.planet.key];
    const supportSpec = LAL_KITAB_PLANET_SHORT[topSupport.planet.key];
    const goodPct = Math.max(
      28,
      Math.min(88, Math.round((beneficRows.length / Math.max(1, gocharRows.length)) * 100))
    );
    const tone: 'good' | 'mixed' | 'caution' =
      beneficRows.length >= 4 ? 'good' : cautionRows.length >= 4 ? 'caution' : 'mixed';

    return {
      titleEn: `Current Gochar (Transits) — Plain-Spoken Life Impact & Lal Kitab Care`,
      titleHi: `वर्तमान ग्रह गोचर — सरल जीवन प्रभाव व लाल किताब समाधान`,
      subtitleEn: `${beneficRows.length}/${gocharRows.length} Supportive Transits · Active Dasha: ${PLANET_NAMES_EN[dasha.activeMahadasha.planet.key]}–${PLANET_NAMES_EN[dasha.activeAntardasha.planet.key]}`,
      subtitleHi: `${beneficRows.length}/${gocharRows.length} अनुकूल गोचर · सक्रिय दशा: ${dasha.activeMahadasha.planet.nameHi}–${dasha.activeAntardasha.planet.nameHi}`,
      tone,
      goodPct,
      lifeStoryEn: `In everyday life right now, ${PLANET_NAMES_EN[topSupport.planet.key]} transiting your Moon's ${topSupport.houseFromMoon}th house is opening practical openings, while ${PLANET_NAMES_EN[topWatch.planet.key]} in your ${topWatch.houseFromMoon}th house asks for steady patience and clean habits.`,
      lifeStoryHi: `वर्तमान दैनिक जीवन में आपकी राशि से ${topSupport.houseFromMoon}वें भाव का ${PLANET_NAMES_HI[topSupport.planet.key]} गोचर सहयोग दे रहा है, जबकि ${topWatch.houseFromMoon}वें भाव के ${PLANET_NAMES_HI[topWatch.planet.key]} हेतु धैर्य व नियमित उपाय लाभकारी रहेंगे।`,
      goodEn: `${PLANET_NAMES_EN[topSupport.planet.key]} (H${topSupport.houseFromMoon} from Moon): ${supportSpec.goodEn}`,
      goodHi: `${PLANET_NAMES_HI[topSupport.planet.key]} (चन्द्र से भाव ${topSupport.houseFromMoon}): ${supportSpec.pocketCharmHi} व सकारात्मक कर्म से प्रगति सुगम है।`,
      badEn: `${PLANET_NAMES_EN[topWatch.planet.key]} (H${topWatch.houseFromMoon} from Moon): ${watchSpec.badEn}`,
      badHi: `${PLANET_NAMES_HI[topWatch.planet.key]} (चन्द्र से भाव ${topWatch.houseFromMoon}): जल्दबाज़ी, विवाद और अनावश्यक खर्च से सावधान रहें।`,
      laymanRemedyEn: watchSpec.laymanFixEn,
      laymanRemedyHi: watchSpec.laymanFixHi,
      lalKitabAnalysisEn: `Lal Kitab advises pacifying the heaviest transit planet (${PLANET_NAMES_EN[topWatch.planet.key]}) through daytime practical action rather than fear.`,
      lalKitabAnalysisHi: `लाल किताब अनुसार वर्तमान सबसे संवेदनशील गोचर ग्रह (${PLANET_NAMES_HI[topWatch.planet.key]}) को दिन के उजाले में सरल घरेलू उपाय से शांत रखें।`,
      lalKitabRemedyEn: watchSpec.lkRemedyEn,
      lalKitabRemedyHi: watchSpec.lkRemedyHi,
      calculationReasonHi: `गोचर शुभाशुभ अनुपात: कुल ${gocharRows.length} ग्रहों में से ${beneficRows.length} ग्रह जन्म चन्द्र से शुभ भावों में गोचरस्थ हैं (${Math.round((beneficRows.length / Math.max(1, gocharRows.length)) * 100)}%), जो 28% से 88% की सीमा में समायोजित होकर ${goodPct}% बनते हैं।`,
      calculationReasonEn: `Transit Benefic Ratio: ${beneficRows.length} of ${gocharRows.length} planets are transiting supportive houses from natal Moon (${Math.round((beneficRows.length / Math.max(1, gocharRows.length)) * 100)}%), bounded in standard [28%, 88%] range = ${goodPct}%.`,
      calculationFormula: `(${beneficRows.length} / ${gocharRows.length}) × 100 = ${goodPct}%`,
    };
  }, [gocharRows, dasha.activeMahadasha.planet, dasha.activeAntardasha.planet]);

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Page Header & Section Switcher */}
      <AppScoreNote isEn={isEn} />
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn
              ? 'Vimshottari Dasha, Live Transits, Annual Solar Return & Life Forecast'
              : 'विंशोत्तरी दशा, ग्रह गोचर, ताजिक वर्षफल एवं जीवन चक्र'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Gochar, Dasha, Varshaphal & Life Events' : 'गोचर, दशा, वर्षफल व जीवन पूर्वानुमान'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {onOpenDashaCalendar && (
            <button
              type="button"
              onClick={onOpenDashaCalendar}
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded border border-light-primary/40 dark:border-dark-primary/40 bg-light-primary/10 dark:bg-dark-primary/15 text-label-md font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/20 dark:hover:bg-dark-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">date_range</span>
              <span>{isEn ? 'Dasha Calendar' : 'दशा कैलेंडर'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportDashaIcs}
            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">event</span>
            <span>{isEn ? 'Dasha .ics' : 'दशा .ics'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportGocharIcs}
            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">calendar_add_on</span>
            <span>{isEn ? 'Gochar .ics' : 'गोचर .ics'}</span>
          </button>
        </div>
      </section>

      {/* Focused Sub-section Selector */}
      <div className="flex flex-wrap items-center gap-gutter-xs" role="tablist" aria-label="Timing sections">
        {(
          [
            { id: 'dasha-gochar', hi: 'विंशोत्तरी दशा व ७-ग्रह गोचर', en: 'Vimshottari Dasha & Gochar' },
            { id: 'varshaphal-prashna', hi: 'ताजिक वर्षफल व प्रश्न कुंडली', en: 'Tajika Varshaphal & Prashna' },
            { id: 'life-events', hi: 'जीवन घटना चक्र एवं विवाह विश्लेषण', en: 'Life Events & Turning Points' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={section === tab.id}
            onClick={() => setSection(tab.id)}
            className={`px-gutter-md py-2 rounded text-label-md transition-colors ${
              section === tab.id
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
            }`}
          >
            {isEn ? tab.en : tab.hi}
          </button>
        ))}
      </div>

      {/* Universal Layman & Lal Kitab Gochar Verdict Strip */}
      <LaymanAnalysisVerdictStrip bundle={gocharLaymanBundle} compact />

      {/* SECTION 1: VIMSHOTTARI DASHA & 7-PLANET GOCHAR */}
      {section === 'dasha-gochar' && (
        <div className="flex flex-col gap-gutter-xl">
          <DashaFalCard />
          <GocharFalCard />
          {/* 120-Year Proportional Vimshottari Bar + Audio Companion */}
          <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '120-Year Vimshottari Mahadasha Cycle' : '१२०-वर्षीय विंशोत्तरी महादशा चक्र'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `Active: ${PLANET_NAME_EN[dasha.activeMahadasha.planet.key]} MD / ${PLANET_NAME_EN[dasha.activeAntardasha.planet.key]} AD / ${PLANET_NAME_EN[dasha.activePratyantardasha.planet.key]} PD`
                    : `सक्रिय चरण: ${dasha.activeMahadasha.planet.nameHi} महादशा · ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा · ${dasha.activePratyantardasha.planet.nameHi} प्रत्यन्तर्दशा`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerateDashaAudio}
                disabled={audioLoading}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:opacity-95 disabled:opacity-60 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {audioLoading ? 'hourglass_top' : 'graphic_eq'}
                </span>
                <span className="font-body text-label-md">
                  {audioLoading
                    ? isEn ? 'Preparing Voice…' : 'ऑडियो तैयार हो रहा है…'
                    : isEn ? 'Listen Dasha Guidance' : 'दशा फल ऑडियो सुनें'}
                </span>
              </button>
            </header>

            {audioUrl && (
              <audio ref={audioRef} controls src={audioUrl} className="w-full h-10" />
            )}
            {audioError && (
              <p className="text-body-sm text-light-error dark:text-dark-error">{audioError}</p>
            )}

            {/* Proportional 9-Planet Dasha Ribbon */}
            <div className="flex w-full h-10 rounded overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant">
              {dasha.mahadashas.map((maha) => {
                const widthPct = Math.max(4, (maha.durationYears / Math.max(1, totalMahaYears)) * 100);
                const isSelected = maha.planet.key === selectedMaha.planet.key;
                return (
                  <button
                    key={maha.planet.key}
                    type="button"
                    onClick={() => setSelectedMahaKey(maha.planet.key)}
                    style={{ width: `${widthPct}%` }}
                    title={`${maha.planet.nameHi} (${maha.startStrHi} – ${maha.endStrHi})`}
                    className={`h-full flex items-center justify-center border-r last:border-r-0 border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-label-sm font-mono tabular-nums transition-colors truncate px-1 ${
                      maha.isActive
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                        : isSelected
                          ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                    }`}
                  >
                    {isEn ? PLANET_NAME_EN[maha.planet.key].slice(0, 3) : maha.planet.nameHi}
                  </button>
                );
              })}
            </div>

            {/* Current Mahadasha & Antardasha Elapsed Progress Bars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {/* Active Mahadasha Progress */}
              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-primary/12 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary text-sm shrink-0">
                      {dasha.activeMahadasha.planet.symbol}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                        {isEn ? 'Current Mahadasha' : 'वर्तमान महादशा प्रगति'}
                      </span>
                      <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate block">
                        {isEn
                          ? `${PLANET_NAME_EN[dasha.activeMahadasha.planet.key]} (${dasha.activeMahadasha.durationYears}y)`
                          : `${dasha.activeMahadasha.planet.nameHi} महादशा (${dasha.activeMahadasha.durationYears} वर्ष)`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-title-sm font-semibold tabular-nums text-light-primary dark:text-dark-primary block">
                      {dasha.mahaElapsed.elapsedPctExact.toFixed(1)}%
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn
                        ? `${dasha.mahaElapsed.remainingPctExact.toFixed(1)}% left`
                        : `${dasha.mahaElapsed.remainingPctExact.toFixed(1)}% शेष`}
                    </span>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={
                    isEn
                      ? `Current Mahadasha progress: ${dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% elapsed`
                      : `वर्तमान महादशा प्रगति: ${dasha.mahaElapsed.elapsedPctExact.toFixed(1)}% पूर्ण`
                  }
                  aria-valuenow={Math.round(dasha.mahaElapsed.elapsedPctExact)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="relative h-3 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-light-primary dark:bg-dark-primary transition-all duration-500 motion-reduce:transition-none"
                    style={{
                      width: `${Math.max(2, Math.min(100, dasha.mahaElapsed.elapsedPctExact))}%`,
                    }}
                  />
                  {[25, 50, 75].map((mark) => (
                    <span
                      key={mark}
                      aria-hidden="true"
                      style={{ left: `${mark}%` }}
                      className="absolute top-0 bottom-0 w-px bg-light-surface-container-lowest/45 dark:bg-dark-surface-container-lowest/45"
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>
                    {isEn
                      ? `Elapsed: ${formatDaysDurationEn(dasha.mahaElapsed.elapsedDays)} · From ${formatDashaDateStr(dasha.activeMahadasha.startDate, dasha.activeMahadasha.startStrHi, true)}`
                      : `व्यतीत: ${dasha.mahaElapsed.elapsedDurationHi} · ${dasha.activeMahadasha.startStrHi}`}
                  </span>
                  <span>
                    {isEn
                      ? `Left: ${formatDaysDurationEn(dasha.mahaElapsed.totalDays - dasha.mahaElapsed.elapsedDays)} · Ends ${formatDashaDateStr(dasha.activeMahadasha.endDate, dasha.activeMahadasha.endStrHi, true)}`
                      : `शेष: ${dasha.mahaElapsed.remainingDurationHi} · ${dasha.activeMahadasha.endStrHi}`}
                  </span>
                </div>
              </div>

              {/* Active Antardasha Progress */}
              <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-light-secondary/15 dark:bg-dark-secondary/20 text-light-secondary dark:text-dark-secondary text-sm shrink-0">
                      {dasha.activeAntardasha.planet.symbol}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                        {isEn ? 'Current Antardasha (Bhukti)' : 'वर्तमान अन्तर्दशा (भुक्ति) प्रगति'}
                      </span>
                      <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate block">
                        {isEn
                          ? `${PLANET_NAME_EN[dasha.activeMahadasha.planet.key]} → ${PLANET_NAME_EN[dasha.activeAntardasha.planet.key]}`
                          : `${dasha.activeMahadasha.planet.nameHi} → ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-title-sm font-semibold tabular-nums text-light-secondary dark:text-dark-secondary block">
                      {dasha.antarElapsed.elapsedPctExact.toFixed(1)}%
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn
                        ? `${dasha.antarElapsed.remainingPctExact.toFixed(1)}% left`
                        : `${dasha.antarElapsed.remainingPctExact.toFixed(1)}% शेष`}
                    </span>
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-label={
                    isEn
                      ? `Current Antardasha progress: ${dasha.antarElapsed.elapsedPctExact.toFixed(1)}% elapsed`
                      : `वर्तमान अन्तर्दशा प्रगति: ${dasha.antarElapsed.elapsedPctExact.toFixed(1)}% पूर्ण`
                  }
                  aria-valuenow={Math.round(dasha.antarElapsed.elapsedPctExact)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="relative h-3 w-full rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-light-secondary dark:bg-dark-secondary transition-all duration-500 motion-reduce:transition-none"
                    style={{
                      width: `${Math.max(2, Math.min(100, dasha.antarElapsed.elapsedPctExact))}%`,
                    }}
                  />
                  {[25, 50, 75].map((mark) => (
                    <span
                      key={mark}
                      aria-hidden="true"
                      style={{ left: `${mark}%` }}
                      className="absolute top-0 bottom-0 w-px bg-light-surface-container-lowest/45 dark:bg-dark-surface-container-lowest/45"
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span>
                    {isEn
                      ? `Elapsed: ${formatDaysDurationEn(dasha.antarElapsed.elapsedDays)} · From ${formatDashaDateStr(dasha.activeAntardasha.startDate, dasha.activeAntardasha.startStrHi, true)}`
                      : `व्यतीत: ${dasha.antarElapsed.elapsedDurationHi} · ${dasha.activeAntardasha.startStrHi}`}
                  </span>
                  <span>
                    {isEn
                      ? `Left: ${formatDaysDurationEn(dasha.antarElapsed.totalDays - dasha.antarElapsed.elapsedDays)} · Ends ${formatDashaDateStr(dasha.activeAntardasha.endDate, dasha.activeAntardasha.endStrHi, true)}`
                      : `शेष: ${dasha.antarElapsed.remainingDurationHi} · ${dasha.activeAntardasha.endStrHi}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Phase Synthesis + Selected Mahadasha Antardasha Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pt-gutter-xs">
              <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {selectedMaha.planet.symbol}{' '}
                    {isEn
                      ? `${PLANET_NAME_EN[selectedMaha.planet.key]} Mahadasha (${selectedMaha.durationYears}y)`
                      : `${selectedMaha.planet.nameHi} महादशा (${selectedMaha.durationYears} वर्ष)`}
                  </h3>
                  <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary">
                    {selectedMaha.progressPct}%
                  </span>
                </div>
                <p className="font-mono tabular-nums text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {selectedMaha.startStrHi} — {selectedMaha.endStrHi}
                </p>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {selectedMaha.planet.mahadashaImpactHi}
                </p>
                <p className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary">
                  {selectedMaha.planet.sadhanaUpayaHi}
                </p>
                <p className="font-headline text-body-md text-light-secondary dark:text-dark-secondary">
                  {selectedMaha.planet.mantraHi}
                </p>
                {(() => {
                  const mahaGuide = getDashaDailyAdvice(selectedMaha.planet.key);
                  return (
                    <div className="mt-1 rounded border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-2.5 text-xs leading-snug flex flex-col gap-1">
                      <span className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? mahaGuide.plainMeaningEn : mahaGuide.plainMeaningHi}
                      </span>
                      <span className="text-light-tertiary dark:text-dark-tertiary font-medium">
                        {isEn ? mahaGuide.dailyLifeStepEn : mahaGuide.dailyLifeStepHi}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <div className="lg:col-span-7 overflow-x-auto overscroll-x-contain">
                <table aria-label="Vimshottari Dasha periods table" className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                      <th scope="col" className="py-1.5 pr-gutter-sm font-medium">{isEn ? 'Antardasha' : 'अन्तर्दशा'}</th>
                      <th scope="col" className="py-1.5 px-gutter-sm font-medium">{isEn ? 'Start' : 'आरंभ'}</th>
                      <th scope="col" className="py-1.5 px-gutter-sm font-medium">{isEn ? 'End' : 'समाप्ति'}</th>
                      <th scope="col" className="py-1.5 pl-gutter-sm font-medium text-right">{isEn ? 'Status' : 'स्थिति'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-body-sm">
                    {selectedMaha.antardashas.map((antar) => (
                      <tr
                        key={`${selectedMaha.planet.key}-${antar.planet.key}`}
                        className={
                          antar.isActive
                            ? 'bg-light-primary/8 dark:bg-dark-primary/12 font-medium'
                            : ''
                        }
                      >
                        <td className="py-2 pr-gutter-sm whitespace-nowrap">
                          {antar.planet.symbol} {isEn ? PLANET_NAME_EN[antar.planet.key] : antar.planet.nameHi}
                        </td>
                        <td className="py-2 px-gutter-sm font-mono text-mono-sm tabular-nums whitespace-nowrap">
                          {formatDashaDateStr(antar.startDate, antar.startStrHi, isEn)}
                        </td>
                        <td className="py-2 px-gutter-sm font-mono text-mono-sm tabular-nums whitespace-nowrap">
                          {formatDashaDateStr(antar.endDate, antar.endStrHi, isEn)}
                        </td>
                        <td className="py-2 pl-gutter-sm text-right font-mono text-mono-sm tabular-nums whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            <span className="hidden sm:inline-block w-14 h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                              <span
                                className={`block h-full rounded-full ${
                                  antar.isActive
                                    ? 'bg-light-secondary dark:bg-dark-secondary'
                                    : antar.progressPct === 100
                                      ? 'bg-light-primary/65 dark:bg-dark-primary/65'
                                      : 'bg-transparent'
                                }`}
                                style={{ width: `${antar.progressPct}%` }}
                              />
                            </span>
                            <span>
                              {antar.isActive
                                ? isEn ? `Active (${antar.progressPct}%)` : `सक्रिय (${antar.progressPct}%)`
                                : antar.progressPct === 100
                                  ? isEn ? 'Completed' : 'पूर्ण'
                                  : isEn ? 'Upcoming' : 'आगामी'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Detailed Antardasha & Pratyantardasha Transition Timeline + Spiritual Sandhi Remedies */}
          <AntardashaPratyantardashaTimelineCard
            selectedMahaKey={selectedMahaKey}
            onSelectMahaKey={setSelectedMahaKey}
          />

          {/* Dual Transit-over-Natal Interactive Chart Overlay */}
          <DualTransitNatalChartCard />

          {/* 7-Planet Live Gochar Transit Progress Bars */}
          <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '7-Planet Live Gochar Transit' : '७-ग्रह लाइव गोचर संचरण'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `Evaluated from ${RASHI_SHORT_EN[natalMoon.rashiIndex]} Moon & ${RASHI_SHORT_EN[kundali.lagnaRashiIndex]} Lagna`
                    : `${natalMoon.rashiNameHi} चन्द्र राशि एवं ${kundali.lagnaRashiNameHi} लग्न के सापेक्ष वर्तमान गोचर`}
                </p>
              </div>
              <span className="font-mono tabular-nums text-mono-sm text-light-tertiary dark:text-dark-tertiary">
                {isEn ? 'Live Sidereal' : 'निरयण गोचर'}
              </span>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {gocharRows.map((row) => (
                <div key={row.planet.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">
                      {row.planet.symbol} {isEn ? PLANET_NAME_EN[row.planet.key] : row.planet.nameHi} ·{' '}
                      {isEn ? RASHI_SHORT_EN[row.planet.rashiIndex] : row.planet.rashiNameHi} (H{row.houseFromMoon}{' '}
                      {isEn ? 'from Moon' : 'चन्द्र से'})
                    </span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        row.tone === 'shubh'
                          ? 'text-light-tertiary dark:text-dark-tertiary'
                          : row.tone === 'sama'
                            ? 'text-light-secondary dark:text-dark-secondary'
                            : 'text-light-primary dark:text-dark-primary'
                      }`}
                    >
                      {row.toneLabel} · {row.progressPct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full ${
                        row.tone === 'shubh'
                          ? 'bg-light-tertiary dark:bg-dark-tertiary'
                          : row.tone === 'sama'
                            ? 'bg-light-secondary dark:bg-dark-secondary'
                            : 'bg-light-primary dark:bg-dark-primary'
                      }`}
                      style={{ width: `${row.progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {row.planet.degreeFormatted} · {row.planet.nakshatraNameHi} →{' '}
                    {isEn ? RASHI_SHORT_EN[row.nextSignIdx] : RASHI_NAMES_HI[row.nextSignIdx]}
                  </span>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                    <strong className="text-light-tertiary dark:text-dark-tertiary">
                      {isEn ? 'Daily Practice: ' : 'दैनिक उपयोग: '}
                    </strong>
                    {isEn
                      ? getPlanetPlainGuide(row.planet.key).dailyLifeStepEn
                      : getPlanetPlainGuide(row.planet.key).dailyLifeStepHi}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 5-Tab Classical Deep Analysis for Vimshottari Dasha & Gochar */}
          <VedicDeepAnalysisPanel sectionId="vimshottari-dasha" />
          <VedicDeepAnalysisPanel sectionId="gochar-timeline" />
        </div>
      )}

      {/* SECTION 2: TAJIKA VARSHAPHAL & PRASHNA KUNDALI */}
      {section === 'varshaphal-prashna' && <KundaliLinkStrip />}
      {section === 'varshaphal-prashna' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Tajika Varshaphal (7 cols) */}
          <article className="lg:col-span-7 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? `Tajika Varshaphal (${targetYear})` : `ताजिक वर्षफल (${targetYear})`}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {varshaphal.solarReturnDateStrHi} · {varshaphal.solarReturnTimeStr} ·{' '}
                  {isEn ? `Age ${varshaphal.completedAge}` : `आयु ${varshaphal.completedAge} वर्ष`}
                </p>
              </div>

              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setTargetYear((y) => y - 1)}
                  className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-md"
                  aria-label="Previous year"
                >
                  −
                </button>
                <span className="font-mono text-title-sm tabular-nums px-2">{targetYear}</span>
                <button
                  type="button"
                  onClick={() => setTargetYear((y) => y + 1)}
                  className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-md"
                  aria-label="Next year"
                >
                  +
                </button>
              </div>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
              <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Muntha Placement' : 'मुंथा स्थिति'}
                </span>
                <span className="font-title text-title-md text-light-primary dark:text-dark-primary">
                  H{varshaphal.muntha.houseInVarsha} · {varshaphal.muntha.rashiNameHi}
                </span>
              </div>
              <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Varshesh (Year Lord)' : 'वर्षेश (वर्ष स्वामी)'}
                </span>
                <span className="font-title text-title-md text-light-tertiary dark:text-dark-tertiary">
                  {isEn ? PLANET_NAME_EN[varshaphal.varshesh.planetKey] : varshaphal.varshesh.planetNameHi} · {varshaphal.varshesh.strength.toFixed(1)}/20
                </span>
              </div>
              <div className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'This year' : 'यह साल'}
                </span>
                <span className="font-title text-title-md text-light-secondary dark:text-dark-secondary">
                  {isEn ? varshaphal.yearlyRatingLabelEn : varshaphal.yearlyRatingLabelHi}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-center">
              <NorthIndianChartSvg
                houses={varshaHouses}
                centerLabel={`${targetYear}`}
                useEnglish={isEn}
                ariaLabel={`Varshaphal chart for ${targetYear}`}
              />
              <div className="flex flex-col gap-gutter-sm text-body-sm">
                <PlainMeaning reading={varshaphal.plain} />
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  <strong>{isEn ? `Year lord ${PLANET_NAME_EN[varshaphal.varshesh.planetKey]}: ` : `वर्षेश ${varshaphal.varshesh.planetNameHi}: `}</strong>
                  {isEn ? varshaphal.varshesh.interpretationEn : varshaphal.varshesh.interpretationHi}
                </p>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? varshaphal.muntha.interpretationEn : varshaphal.muntha.interpretationHi}
                </p>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? varshaphal.timingEn : varshaphal.timingHi}
                </p>
                {([
                  ['Work', 'काम', varshaphal.domains.careerEn, varshaphal.domains.careerHi],
                  ['Gains', 'लाभ', varshaphal.domains.financeEn, varshaphal.domains.financeHi],
                  ['Partnership', 'साझेदारी', varshaphal.domains.relationshipsEn, varshaphal.domains.relationshipsHi],
                ] as const).map(([en, hi, textEn, textHi]) => (
                  <p key={en} className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? en : hi}:</strong> {isEn ? textEn : textHi}
                  </p>
                ))}
                <p className="text-light-tertiary dark:text-dark-tertiary">
                  {isEn ? varshaphal.domains.remedyEn : varshaphal.domains.remedyHi}
                </p>
              </div>
            </div>

            <details data-varsha-basis className="rounded border border-light-outline-variant dark:border-dark-outline-variant px-gutter-sm text-body-sm">
              <summary className="min-h-[44px] flex items-center cursor-pointer font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'How this was worked out' : 'यह कैसे निकला'}
              </summary>
              <div className="pb-3 flex flex-col gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <p>
                  {isEn ? `${varshaphal.varshesh.reasonEn}.` : `${varshaphal.varshesh.reasonHi}।`} {isEn ? 'The year began by ' : 'वर्ष '}
                  {varshaphal.isDayEntry ? (isEn ? 'day.' : 'दिन में लगा।') : isEn ? 'night.' : 'रात में लगा।'}
                </p>
                <ul className="flex flex-col gap-1">
                  {varshaphal.varshesh.candidates.map((x) => (
                    <li key={x.role}>
                      {isEn ? `${x.roleEn}: ${x.nameEn}` : `${x.roleHi}: ${x.nameHi}`} · {x.strength.toFixed(1)}/20 ·{' '}
                      {x.seesLagna ? (isEn ? 'aspects the Lagna' : 'लग्न को देखता है') : isEn ? 'does not aspect the Lagna' : 'लग्न को नहीं देखता'}
                    </li>
                  ))}
                </ul>
                <div>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? 'Patyayini dasha' : 'पात्यायिनी दशा'}</strong>
                  <ul>
                    {varshaphal.patyayini.map((x) => (
                      <li key={x.who} className={x.isCurrent ? 'font-bold text-light-on-surface dark:text-dark-on-surface' : ''}>
                        {isEn ? x.nameEn : x.nameHi}: {x.startLabelHi} – {x.endLabelHi}{x.isCurrent ? (isEn ? ' (now)' : ' (अभी)') : ''}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? 'Sahamas' : 'सहम'}</strong>
                  <ul>
                    {varshaphal.sahamas.map((x) => (
                      <li key={x.id}>{isEn ? `${x.nameEn} (house ${x.house}, lord ${x.lordEn}) · ${x.textEn}` : `${x.nameHi} (भाव ${x.house}, स्वामी ${x.lordHi}) · ${x.textHi}`}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? 'Harsha Bala (out of 20)' : 'हर्ष बल (20 में से)'}</strong>
                  <p>{varshaphal.harsha.map((x) => `${isEn ? x.nameEn : x.nameHi} ${x.value}`).join(' · ')}</p>
                </div>
                <div>
                  <strong className="text-light-on-surface dark:text-dark-on-surface">{isEn ? 'Months and the chosen day' : 'बारह मास और चुना हुआ दिन'}</strong>
                  {yearDay && (
                    <p>
                      {isEn
                        ? `Chosen day: entry at ${yearDay.timeStr}, day lord ${yearDay.lordEn} (${yearDay.roleEn}), ${yearDay.levelEn}. ${yearDay.tone === 'good' ? 'A day of comfort by the text.' : yearDay.tone === 'care' ? 'The text asks for care.' : 'No special day yoga.'}`
                        : `चुना हुआ दिन: प्रवेश ${yearDay.timeStr}, दिनेश ${yearDay.lordHi} (${yearDay.roleHi}), ${yearDay.levelHi}। ${yearDay.tone === 'good' ? 'ग्रंथ इसे सुख का दिन कहता है।' : yearDay.tone === 'care' ? 'ग्रंथ सँभलकर चलने को कहता है।' : 'दिन का कोई खास योग नहीं।'}`}
                    </p>
                  )}
                  {monthsOpen ? (
                    <ul>
                      {months.map((m) => (
                        <li key={m.month} className={m.isCurrent ? 'font-semibold text-light-on-surface dark:text-dark-on-surface' : undefined}>
                          {isEn
                            ? `${m.month}. ${m.startLabelEn}, ${m.timeStr}: month lord ${m.lordEn} (${m.roleEn}), ${m.levelEn}`
                            : `${m.month}. ${m.startLabelHi}, ${m.timeStr}: मासेश ${m.lordHi} (${m.roleHi}), ${m.levelHi}`}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <button type="button" onClick={() => setMonthsOpen(true)} className="block min-h-[44px] text-light-primary dark:text-dark-primary font-semibold">
                      {isEn ? 'Show the months' : 'मास दिखाएँ'}
                    </button>
                  )}
                </div>
                <p>
                  {isEn ? 'Source' : 'स्रोत'}: {isEn ? varshaphal.varshesh.source.en : varshaphal.varshesh.source.hi}; {isEn ? varshaphal.muntha.source.en : varshaphal.muntha.source.hi}
                </p>
              </div>
            </details>

            {varshaphal.tajikaYogas.length > 0 && (
              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
                  {isEn ? 'Active Tajika Yogas' : 'सक्रिय ताजिक योग'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  {varshaphal.tajikaYogas.slice(0, 4).map((ty) => (
                    <div key={ty.id} className="text-body-sm">
                      <span className="font-title font-medium text-light-on-surface dark:text-dark-on-surface block">
                        {isEn ? ty.nameEn : ty.nameHi}
                      </span>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? ty.summaryEn : ty.summaryHi}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* Instant Prashna Kundali (5 cols) */}
          <aside className="lg:col-span-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <header className="border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Instant Prashna Kundali (Horary)' : 'तत्काल प्रश्न कुंडली (होरा)'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Cast a horary chart for an immediate question' : 'तत्काल मन में उठे प्रश्न के लिए शास्त्रीय उत्तर'}
              </p>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Question Domain' : 'प्रश्न विषय'}
                </span>
                <select aria-label="Select option"
                  value={prashnaTopic}
                  onChange={(e) => setPrashnaTopic(e.target.value as PrashnaTopicId)}
                  className="px-gutter-sm py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  {PRASHNA_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.labelHi}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-3 gap-gutter-sm">
                <label className="col-span-2 flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Your Question (Optional)' : 'आपका प्रश्न (वैकल्पिक)'}
                  </span>
                  <input aria-label="Input in Gochar Dasha View"
                    type="text"
                    value={prashnaQuestion}
                    onChange={(e) => setPrashnaQuestion(e.target.value)}
                    placeholder={prashnaReading.topic.sampleQuestionHi}
                    className="px-gutter-sm py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Number 1–108' : 'अंक (१–१०८)'}
                  </span>
                  <input aria-label="Auto"
                    type="number"
                    min={1}
                    max={108}
                    value={prashnaNumInput}
                    onChange={(e) => setPrashnaNumInput(e.target.value)}
                    placeholder="Auto"
                    className="px-gutter-sm py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => setPrashnaCastSeed((s) => s + 1)}
                className="w-full py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-md hover:opacity-95"
              >
                {isEn ? 'Cast Prashna Now' : 'वर्तमान क्षण की प्रश्न कुंडली बनाएँ'}
              </button>
            </div>

            {/* Prashna Verdict */}
            <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-light-primary dark:text-dark-primary">
                  {prashnaReading.verdictTitleHi}
                </span>
                <span className="font-mono text-title-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
                  {prashnaReading.verdictScore}/100
                </span>
              </div>
              <span className="font-mono tabular-nums text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {prashnaReading.prashnaKundali.lagnaRashiNameHi} लग्न · {prashnaReading.lagnaModalityHi}
              </span>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {prashnaReading.verdictSummaryHi}
              </p>
              <p className="font-body text-body-sm text-light-secondary dark:text-dark-secondary">
                {prashnaReading.timingEstimateHi}
              </p>
              <PlainMeaning reading={prashnaReading.plain} />
              <ul className="flex flex-col gap-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant list-disc pl-4">
                {prashnaReading.factorsHi.slice(0, 3).map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {/* SECTION 3: LIFE EVENTS FORECAST & TURNING POINTS */}
      {section === 'life-events' && (
        <div className="flex flex-col gap-gutter-xl">
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Major Life Turning Points (Dasha + Maturity Synthesis)' : 'जीवन के प्रमुख मोड़ एवं घटना चक्र'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lifeEvents.currentDashaSummaryHi}
                </p>
              </div>
              <span className="font-mono text-mono-sm tabular-nums text-light-secondary dark:text-dark-secondary">
                {isEn ? `Age ${lifeEvents.currentAge}` : `वर्तमान आयु ${lifeEvents.currentAge} वर्ष`}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
              {lifeEvents.turningPoints.map((tp) => (
                <article
                  key={tp.id}
                  className={`rounded-md border p-gutter-md flex flex-col justify-between gap-gutter-sm ${
                    tp.status === 'active'
                      ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                        {tp.categoryLabelHi}
                      </span>
                      <span
                        className={`font-mono tabular-nums text-label-sm ${
                          tp.status === 'active'
                            ? 'text-light-primary dark:text-dark-primary font-semibold'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {tp.status === 'active'
                          ? isEn ? 'Active Now' : 'सक्रिय'
                          : tp.status === 'upcoming'
                            ? isEn ? 'Upcoming' : 'आगामी'
                            : isEn ? 'Past' : 'व्यतीत'}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {tp.titleHi}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {tp.predictionHi}
                    </p>
                    <PlainMeaning reading={tp.plain} />
                  </div>
                  <div className="pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between text-mono-sm font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{tp.yearRangeHi}</span>
                    <span>{tp.ageRangeHi}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 7th House & Marriage Partner Profile */}
          <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '7th House & Partner Profile (D1 + D9 + Darakaraka)' : 'सप्तम भाव एवं जीवनसाथी विश्लेषण (D1 + D9 + दारकारक)'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lifeEvents.spouseProfile.seventhRashiHi} ({lifeEvents.spouseProfile.seventhLordHi} · H
                  {lifeEvents.spouseProfile.seventhLordHouse}) · {lifeEvents.spouseProfile.darakarakaHi}
                </p>
              </div>
              <span className="font-mono text-title-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {lifeEvents.spouseProfile.harmonyIndexPct}% {isEn ? 'Harmony' : 'सौहार्द'}
              </span>
            </header>
            <PlainMeaning reading={lifeEvents.spouseProfile.plain} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md text-body-sm">
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary block mb-1">
                  {isEn ? 'Temperament & Aura' : 'स्वभाव व व्यक्तित्व'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {lifeEvents.spouseProfile.appearanceAndAuraHi}
                </p>
              </div>
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary block mb-1">
                  {isEn ? 'Career & Meeting Context' : 'कार्यक्षेत्र व संयोग'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {lifeEvents.spouseProfile.careerBackgroundHi} {lifeEvents.spouseProfile.meetingAndDynamicHi}
                </p>
              </div>
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary block mb-1">
                  {isEn ? 'Navamsha & Timing Windows' : 'नवांश बल एवं संभावित अवधि'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {lifeEvents.spouseProfile.navamshaSupportHi}
                </p>
                {lifeEvents.spouseProfile.marriageTimingWindowsHi.length > 0 && (
                  <p className="font-mono tabular-nums text-mono-sm text-light-primary dark:text-dark-primary mt-1.5">
                    {lifeEvents.spouseProfile.marriageTimingWindowsHi.slice(0, 2).join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
