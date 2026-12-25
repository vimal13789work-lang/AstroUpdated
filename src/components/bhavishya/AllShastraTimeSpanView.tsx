import React, { useEffect, useMemo, useState } from 'react';
import { DAY_FEEDBACK_EVENT } from '../../lib/dayFeedback';
import { Ban, Bookmark, BookmarkCheck, CheckCircle2, Flower2 } from 'lucide-react';
import { VOTE_WORD, scoreWord } from '../../lib/parashariVerdict';
import { RULE_SOURCES, SOURCE_LEVEL_LABEL } from '../../lib/shastraSources';
import type { AshtakavargaReport } from '../../lib/ashtakavarga';
import {
  evaluateAllShastrasForTimeSpan,
  todaySpan,
  formatEasyMoment,
  type AllShastraTimeSpanReport,
  ROLE_LABEL,
  type ShastraCategoryGroup,
} from '../../lib/allShastraTimeSpanEngine';
import type { AppLanguageMode } from '../../lib/i18n';
import type { TimeTrust } from '../../lib/birthTimeTrust';
import { formatDigits } from '../../lib/numeralUtils';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { KundaliData } from '../../lib/vedicKundali';
import type { CityLocation } from '../../data/indianCities';
import type { BhavishyaSubViewId } from '../../types/navigation';
import { SmallResultPill } from '../common/SmallResultPill';
import type { JournalSavePayload } from './BhavishyaAdvancedPanels';

interface AllShastraTimeSpanViewProps {
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  profile: {
    name: string;
    birthDateStr: string;
    birthTimeStr: string;
    isDefault?: boolean;
    timeTrust?: TimeTrust;
  };
  birthCity: CityLocation;
  currentCity: CityLocation;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  onSaveToJournal: (payload: JournalSavePayload) => void;
  onChangeSubView: (sub: BhavishyaSubViewId) => void;
  /** सिंपल मोड: सब कुछ एक छोटे कार्ड में, आम बोलचाल की भाषा में */
  compact?: boolean;
}

function toDateTimeLocalValue(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

function parseDateTimeLocal(val: string, fallback: Date): Date {
  if (!val) return fallback;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function toIsoDateOnly(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

type PresetId = '3h' | 'today' | '7d' | '30d' | '3m' | '1y';

/** सिंपल मोड हमेशा आज से खुलता है */
const SIMPLE_DEFAULT_PRESET: PresetId = 'today';

function presetSpan(preset: PresetId, selectedDate: Date): { startStr: string; endStr: string } {
  const now = new Date();
  const y = selectedDate.getFullYear();
  const m = selectedDate.getMonth();
  const d = selectedDate.getDate();
  let start = new Date(y, m, d, now.getHours(), now.getMinutes(), 0);
  let end = new Date(start.getTime());
  if (preset === '3h') end = new Date(start.getTime() + 3 * 3_600_000);
  else if (preset === 'today') {
    ({ start, end } = todaySpan(selectedDate));
  } else if (preset === '7d') end = new Date(start.getTime() + 7 * 24 * 3_600_000);
  else if (preset === '30d') end = new Date(start.getTime() + 30 * 24 * 3_600_000);
  else if (preset === '3m') end.setMonth(end.getMonth() + 3);
  else end.setFullYear(end.getFullYear() + 1);
  return { startStr: toDateTimeLocalValue(start), endStr: toDateTimeLocalValue(end) };
}

export const AllShastraTimeSpanView: React.FC<AllShastraTimeSpanViewProps> = ({
  kundali,
  ashtakavargaReport,
  profile,
  birthCity,
  currentCity,
  selectedDate,
  languageMode,
  onSaveToJournal,
  onChangeSubView,
  compact = false,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);

  // Default span: selectedDate start (06:00) to +7 days (21:00)
  const initialSpan = useMemo(() => {
    if (compact) return presetSpan(SIMPLE_DEFAULT_PRESET, selectedDate);
    const start = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      Math.max(6, new Date().getHours()),
      0,
      0
    );
    const end = new Date(start.getTime() + 7 * 24 * 3_600_000);
    return {
      startStr: toDateTimeLocalValue(start),
      endStr: toDateTimeLocalValue(end),
    };
  }, [selectedDate, compact]);

  const [draftStartStr, setDraftStartStr] = useState<string>(initialSpan.startStr);
  const [draftEndStr, setDraftEndStr] = useState<string>(initialSpan.endStr);
  const [appliedStartStr, setAppliedStartStr] = useState<string>(initialSpan.startStr);
  const [appliedEndStr, setAppliedEndStr] = useState<string>(initialSpan.endStr);
  const [activePreset, setActivePreset] = useState<PresetId | null>(compact ? SIMPLE_DEFAULT_PRESET : '7d');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ShastraCategoryGroup>('all');
  const [selectedCheckpointIdx, setSelectedCheckpointIdx] = useState<number>(0);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  // Reset applied/draft defaults cleanly if user switches global selectedDate externally
  useEffect(() => {
    setDraftStartStr(initialSpan.startStr);
    setDraftEndStr(initialSpan.endStr);
    setAppliedStartStr(initialSpan.startStr);
    setAppliedEndStr(initialSpan.endStr);
    setActivePreset(compact ? SIMPLE_DEFAULT_PRESET : '7d');
    setSelectedCheckpointIdx(0);
  }, [initialSpan.startStr, initialSpan.endStr, compact]);

  const hasUnappliedChanges =
    draftStartStr !== appliedStartStr || draftEndStr !== appliedEndStr;

  const applyPreset = (preset: PresetId) => {
    const { startStr: sStr, endStr: eStr } = presetSpan(preset, selectedDate);
    setDraftStartStr(sStr);
    setDraftEndStr(eStr);
    setAppliedStartStr(sStr);
    setAppliedEndStr(eStr);
    setActivePreset(preset);
    setSelectedCheckpointIdx(0);
    setJustSaved(false);
  };

  const handleAnalyzeClick = () => {
    setAppliedStartStr(draftStartStr);
    setAppliedEndStr(draftEndStr);
    setActivePreset(null);
    setSelectedCheckpointIdx(0);
    setJustSaved(false);
  };

  // "क्या यह सही निकला?" का जवाब आते ही नए वज़न से दोबारा
  const [learned, setLearned] = useState(0);
  useEffect(() => {
    const bump = () => setLearned((v) => v + 1);
    window.addEventListener(DAY_FEEDBACK_EVENT, bump);
    return () => window.removeEventListener(DAY_FEEDBACK_EVENT, bump);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const report: AllShastraTimeSpanReport = useMemo(() => {
    const startDt = parseDateTimeLocal(appliedStartStr, selectedDate);
    const endDt = parseDateTimeLocal(
      appliedEndStr,
      new Date(selectedDate.getTime() + 7 * 24 * 3_600_000)
    );
    return evaluateAllShastrasForTimeSpan({
      startDateTime: startDt,
      endDateTime: endDt,
      kundali,
      ashtakavargaReport,
      profile,
      birthCity,
      currentCity,
      languageMode,
    });
  }, [
    appliedStartStr,
    appliedEndStr,
    selectedDate,
    kundali,
    ashtakavargaReport,
    profile,
    birthCity,
    currentCity,
    languageMode,
    learned,
  ]);

  const activeCheckpoint =
    report.checkpoints[selectedCheckpointIdx] ?? report.checkpoints[0];

  const filteredShastras = useMemo(() => {
    if (categoryFilter === 'all') return report.shastras;
    return report.shastras.filter((s) => s.category === categoryFilter);
  }, [report.shastras, categoryFilter]);

  const handleSaveVerdict = () => {
    onSaveToJournal({
      targetDateIso: toIsoDateOnly(new Date(report.startDateIso)),
      sourceLabelHi: 'सर्व-शास्त्र कालखंड निर्णय',
      sourceLabelEn: 'All-Shastra Time-Span Verdict',
      title: isEn
        ? `${report.spanLabelEn}: ${report.verdictLabelEn}`
        : `${report.spanLabelHi}: ${report.verdictLabelHi}`,
      score: report.overallScore,
      verdictLabel: isEn ? report.verdictLabelEn : report.verdictLabelHi,
      formulaStr: report.formulaStr,
      generalLifeImpact: isEn ? report.finalVerdictStoryEn : report.finalVerdictStoryHi,
    });
    setJustSaved(true);
  };

  // SVG trajectory chart coordinates
  const chartW = 640;
  const chartH = 144;
  const padX = 28;
  const padY = 20;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;
  const cpCoords = report.checkpoints.map((cp, idx) => {
    const x =
      report.checkpoints.length === 1
        ? padX + plotW / 2
        : padX + (idx / (report.checkpoints.length - 1)) * plotW;
    const clampedScore = Math.max(20, Math.min(100, cp.score));
    const y = padY + (1 - (clampedScore - 20) / 80) * plotH;
    return { x, y, cp, idx };
  });
  const polylinePoints = cpCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPoints =
    cpCoords.length > 0
      ? `${cpCoords[0].x.toFixed(1)},${chartH - padY} ${polylinePoints} ${cpCoords[cpCoords.length - 1].x.toFixed(1)},${chartH - padY}`
      : '';

  const scoreToneClass = (score: number) =>
    score >= 68
      ? 'text-emerald-700 dark:text-emerald-300'
      : score >= 54
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-rose-700 dark:text-rose-300';

  const scoreBarClass = (score: number) =>
    score >= 68
      ? 'bg-emerald-600 dark:bg-emerald-500'
      : score >= 54
        ? 'bg-amber-600 dark:bg-amber-500'
        : 'bg-rose-600 dark:bg-rose-500';

  const statusTextClass = (status: 'favorable' | 'balanced' | 'caution') =>
    status === 'favorable'
      ? 'text-emerald-700 dark:text-emerald-300 border-emerald-600/35 bg-emerald-50/70 dark:bg-emerald-950/30'
      : status === 'balanced'
        ? 'text-amber-700 dark:text-amber-300 border-amber-600/35 bg-amber-50/70 dark:bg-amber-950/30'
        : 'text-rose-700 dark:text-rose-300 border-rose-600/35 bg-rose-50/70 dark:bg-rose-950/30';

  if (compact) {
    const easy = isEn ? report.easy.en : report.easy.hi;
    const spanMs = Date.parse(report.endDateIso) - Date.parse(report.startDateIso);
    const intraday = spanMs <= 36 * 3_600_000;
    const barLabel = (iso: string) => {
      const d = new Date(iso);
      return intraday
        ? `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`
        : `${d.getDate()}/${d.getMonth() + 1}`;
    };
    // मोबाइल पर कैलेंडर का निशान छुपा है, इसलिए खाने पर कहीं भी टैप से पिकर खुले
    const openPicker = (e: React.MouseEvent<HTMLInputElement>) => {
      try {
        e.currentTarget.showPicker?.();
      } catch {
        // पुराने ब्राउज़र: सामान्य इनपुट ही चलेगा
      }
    };
    const inputClass =
      'w-full min-w-0 h-11 px-1 sm:px-3 rounded-lg border border-border bg-background text-xs tracking-tighter sm:tracking-normal sm:text-sm tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-theme-500 max-sm:[&::-webkit-calendar-picker-indicator]:hidden';
    const lists = [
      {
        id: 'do',
        icon: CheckCircle2,
        title: isEn ? 'What to do' : 'इस अवधि में क्या करें',
        lines: easy.dos,
        tone: 'text-emerald-700 dark:text-emerald-300',
      },
      {
        id: 'avoid',
        icon: Ban,
        title: isEn ? 'What to avoid' : 'क्या टालें / सावधानियाँ',
        lines: easy.donts,
        tone: 'text-rose-700 dark:text-rose-300',
      },
      {
        id: 'remedy',
        icon: Flower2,
        title: isEn ? 'Simple remedies' : 'एकीकृत शास्त्र उपाय',
        lines: easy.remedies,
        tone: 'text-amber-800 dark:text-amber-300',
      },
    ];
    const windows = [
      {
        id: 'overall',
        title: isEn ? report.verdictLabelEn : report.verdictLabelHi,
        when: isEn ? 'Whole period' : 'पूरी अवधि',
        use: `${easy.verdict} ${isEn ? report.agreement.lineEn : report.agreement.lineHi}`,
        big: `${report.agreement.agree}/${report.agreement.total}`,
        box: 'bg-amber-50 dark:bg-amber-950/30',
        tone: 'text-amber-900 dark:text-amber-300',
      },
      {
        id: 'peak',
        title: isEn ? 'Best time' : 'सर्वोत्तम प्रबल उप-अवधि',
        when: easy.peakWhen,
        use: easy.peakUse,
        big: isEn ? 'Best' : 'शुभ',
        box: 'bg-emerald-50 dark:bg-emerald-950/30',
        tone: 'text-emerald-800 dark:text-emerald-300',
      },
      {
        id: 'caution',
        title: isEn ? 'Be careful' : 'सावधानी उप-अवधि',
        when: easy.cautionWhen,
        use: easy.cautionUse,
        big: isEn ? 'Slow' : 'संभलकर',
        box: 'bg-rose-50 dark:bg-rose-950/30',
        tone: 'text-rose-800 dark:text-rose-300',
      },
    ];

    return (
      <div className="flex flex-col gap-4">
        {/* सारे नतीजे एक ही कार्ड में */}
        <section className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-2 pl-3 pr-1 pt-1">
            <h2 className="text-base font-bold text-foreground">
              {isEn ? 'All-Shastra time-span result' : 'सर्व-शास्त्र कालखंड निर्णय'}
              {!profile.isDefault && (
                <span className="block text-xs font-semibold text-theme-800 dark:text-theme-300">
                  {isEn ? `Moon sign: ${kundali.avakahada.janmaRashiHi}` : `आपकी राशि: ${kundali.avakahada.janmaRashiHi}`}
                </span>
              )}
            </h2>
            <button
              type="button"
              onClick={handleSaveVerdict}
              aria-label={justSaved ? (isEn ? 'Saved to journal' : 'डायरी में सहेजा गया') : isEn ? 'Save to journal' : 'डायरी में सहेजें'}
              className="w-11 h-11 inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
            >
              {justSaved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
            </button>
          </div>

          {/* तारीख़-समय: सब कुछ एक ही रो में */}
          <div role="group" aria-label={isEn ? 'Choose start and end date-time' : 'आरंभ से समाप्ति तिथि-समय चुनें'} className="px-3 pt-1 pb-3 flex flex-col gap-2">
            <p className="text-xs text-foreground/75">
              {isEn ? 'Choose start and end date-time' : 'आरंभ से समाप्ति तिथि-समय चुनें'}
            </p>
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-1.5 items-center">
              <input
                type="datetime-local"
                aria-label={isEn ? 'Start' : 'आरंभ'}
                value={draftStartStr}
                onClick={openPicker}
                onChange={(e) => setDraftStartStr(e.target.value)}
                className={inputClass}
              />
              <input
                type="datetime-local"
                aria-label={isEn ? 'End' : 'समाप्ति'}
                value={draftEndStr}
                onClick={openPicker}
                onChange={(e) => setDraftEndStr(e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={handleAnalyzeClick}
                className={`h-11 px-3 rounded-lg bg-theme-700 hover:bg-theme-800 text-white text-sm font-bold whitespace-nowrap ${
                  hasUnappliedChanges ? 'ring-2 ring-theme-500 ring-offset-1 ring-offset-card' : ''
                }`}
              >
                {isEn ? 'Show' : 'देखें'}
              </button>
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  { id: '3h', hi: '3 घंटे', en: '3 hr' },
                  { id: 'today', hi: 'आज', en: 'Today' },
                  { id: '7d', hi: '7 दिन', en: '7 d' },
                  { id: '30d', hi: '30 दिन', en: '30 d' },
                  { id: '3m', hi: '3 माह', en: '3 mo' },
                  { id: '1y', hi: '1 वर्ष', en: '1 yr' },
                ] as { id: PresetId; hi: string; en: string }[]
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={activePreset === p.id}
                  onClick={() => applyPreset(p.id)}
                  className={`flex-1 min-h-[36px] rounded-full border text-xs font-semibold whitespace-nowrap ${
                    activePreset === p.id
                      ? 'border-theme-600 bg-theme-500/15 text-theme-900 dark:text-theme-200'
                      : 'border-border text-muted-foreground'
                  }`}
                >
                  {isEn ? p.en : p.hi}
                </button>
              ))}
            </div>
          </div>

          <ul data-span-areas className="mx-3 mb-3 rounded-lg border border-border divide-y divide-border">
            {easy.areas.map((a) => {
              const tone =
                a.score >= 68
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : a.score >= 56
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-rose-800 dark:text-rose-300';
              return (
                <li key={a.id} className="px-2.5 py-2 grid grid-cols-[3.75rem_minmax(0,1fr)_auto] items-center gap-2 text-sm leading-snug">
                  <span className={`font-bold ${tone}`}>{a.name}</span>
                  <span className="text-foreground">{a.text}</span>
                  <span className={`font-bold whitespace-nowrap ${tone}`}>{scoreWord(a.score, isEn)}</span>
                </li>
              );
            })}
          </ul>

          <div className="px-3 pb-3 grid sm:grid-cols-3 gap-x-4 gap-y-2.5">
            {lists.map((l) => (
              <div key={l.id}>
                <h3 className={`flex items-center gap-1 text-sm font-bold ${l.tone}`}>
                  <l.icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {l.title}
                </h3>
                <ul className="mt-0.5 pl-[21px] flex flex-col gap-0.5 text-sm leading-snug text-foreground">
                  {l.lines.map((line) => (
                    <li key={line}>{fmt(line)}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 border-y border-border divide-x divide-border">
            {windows.map((w) => (
              <div key={w.id} className={`min-w-0 px-2 sm:px-3 py-2 ${w.box}`}>
                <h3 className={`text-xs font-bold leading-snug min-h-[2lh] sm:min-h-0 ${w.tone}`}>{w.title}</h3>
                <p className={`text-lg font-bold leading-tight tabular-nums ${w.tone}`}>{fmt(w.big)}</p>
                <p className="text-sm font-bold leading-snug text-foreground">{fmt(w.when)}</p>
                <p className="mt-0.5 text-xs leading-snug text-foreground/80">{fmt(w.use)}</p>
              </div>
            ))}
          </div>

          <p data-three-signs className="px-3 pt-2.5 text-sm font-semibold leading-snug text-foreground">
            {isEn ? report.threeSigns.lineEn : report.threeSigns.lineHi}
          </p>
          <p data-basis className="px-3 pt-1 text-xs leading-snug text-foreground/75">
            {isEn
              ? 'Result by Parashari rules (birth, dasha, transit). KP, Jaimini and Lal Kitab are separate opinions.'
              : 'नतीजा पाराशरी नियमों से (जन्म, दशा, गोचर)। केपी, जैमिनी और लाल किताब की राय अलग है।'}
          </p>
          {report.timeNoteHi && (
            <p data-time-note className="px-3 pt-1.5 text-sm leading-snug text-foreground/80">{isEn ? report.timeNoteEn : report.timeNoteHi}</p>
          )}
          <div className="px-3 pt-2.5 pb-2">
            <h3 className="text-xs font-bold text-foreground">
              {isEn ? 'Ups and downs in this period' : 'इस अवधि में उतार-चढ़ाव'}
            </h3>
            <div className="mt-1.5 flex items-end gap-1.5">
              {report.checkpoints.map((cp, idx) => (
                <button
                  key={cp.isoDateTime}
                  type="button"
                  aria-pressed={idx === selectedCheckpointIdx}
                  aria-label={`${formatEasyMoment(cp.isoDateTime, intraday, isEn)}: ${scoreWord(cp.score, isEn)}`}
                  onClick={() => setSelectedCheckpointIdx(idx)}
                  className="flex-1 min-w-0 flex flex-col items-center gap-0.5 text-xs tabular-nums text-foreground"
                >
                  <span className="w-full h-12 flex items-end">
                    <span
                      className={`w-full rounded-t ${scoreBarClass(cp.score)} ${
                        idx === selectedCheckpointIdx ? '' : 'opacity-60'
                      }`}
                      style={{ height: `${cp.score}%` }}
                    />
                  </span>
                  <span className={idx === selectedCheckpointIdx ? 'font-bold' : 'text-muted-foreground'}>
                    {fmt(barLabel(cp.isoDateTime))}
                  </span>
                </button>
              ))}
            </div>
            {activeCheckpoint && (
              <p className="mt-1.5 text-xs leading-snug text-foreground/80">
                <strong className="text-foreground">
                  {fmt(formatEasyMoment(activeCheckpoint.isoDateTime, intraday, isEn))}:
                </strong>{' '}
                {isEn ? activeCheckpoint.practicalStepEn : activeCheckpoint.practicalStepHi}
              </p>
            )}
          </div>

        </section>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      {/* 1. DATETIME SPAN PICKER & QUICK PRESETS */}
      <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-light-primary dark:text-dark-primary">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                date_range
              </span>
              <span>
                {isEn
                  ? 'Custom Time-Span Multi-Shastra Analyzer'
                  : 'कस्टम तिथि-समय कालखंड · संपूर्ण १४ शास्त्र संयुक्त विश्लेषक'}
              </span>
            </div>
            <h3 className="font-headline text-base sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Select Exact Date-Time Span for Complete All-Shastra Verdict'
                : 'आरंभ से समाप्ति तिथि-समय चुनें — पाराशरी नतीजा और बाकी शास्त्रों की राय'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {isEn
                ? 'Combines Parashari Kundali, Vimshottari Dasha, Gochar × Ashtakavarga, Panchang/Tarabala, KP 249, Lal Kitab 1939 Varshaphal & Teva, Jaimini, Nandi Nadi, Numerology, Panch Pakshi/Swara, Hastarekha, Angootha, Samudrika, Ayur-Jyotish, and Vastu across every checkpoint in your chosen span.'
                : 'आपकी चुनी गई सटीक तिथि व समय अवधि में कुंडली, विंशोत्तरी दशा, गोचर-अष्टकवर्ग, पंचांग-ताराबल, KP, लाल किताब १९३९ वर्षफल व तेवा, जैमिनी, नंदी नाड़ी, अंकशास्त्र, पंच पक्षी/स्वर, हस्तरेखा, अंगूठा, सामुद्रिक, आयुर्ज्योतिष और वास्तु का संयुक्त निर्णय।' }
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveVerdict}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {justSaved ? 'bookmark_added' : 'bookmark_add'}
            </span>
            <span>
              {justSaved
                ? isEn
                  ? 'Saved to Journal'
                  : 'डायरी में सहेजा गया'
                : isEn
                  ? 'Save Verdict to Journal'
                  : 'निर्णय डायरी में सहेजें'}
            </span>
          </button>
        </div>

        {/* DateTime Inputs + Primary Trigger */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 flex flex-col gap-1">
            <label
              htmlFor="all-shastra-start-dt"
              className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {isEn ? 'From Date & Time (आरंभ)' : 'आरंभ तिथि व समय (From)'}
            </label>
            <input
              id="all-shastra-start-dt"
              type="datetime-local"
              value={draftStartStr}
              onChange={(e) => setDraftStartStr(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </div>

          <div className="md:col-span-5 flex flex-col gap-1">
            <label
              htmlFor="all-shastra-end-dt"
              className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              {isEn ? 'To Date & Time (समाप्ति)' : 'समाप्ति तिथि व समय (To)'}
            </label>
            <input
              id="all-shastra-end-dt"
              type="datetime-local"
              value={draftEndStr}
              onChange={(e) => setDraftEndStr(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleAnalyzeClick}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                hasUnappliedChanges
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary dark:hover:bg-dark-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>
                {hasUnappliedChanges
                  ? isEn
                    ? 'Apply & Analyze'
                    : 'लागू कर विश्लेषण करें'
                  : isEn
                    ? 'Analyze All 14'
                    : '१४ शास्त्र विश्लेषण'}
              </span>
            </button>
          </div>
        </div>

        {/* Quick Time-Span Presets */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
            {isEn ? 'Quick Spans:' : 'त्वरित अवधि:'}
          </span>
          {(
            [
              { id: '3h', hi: 'अगले ३ घंटे', en: 'Next 3 Hours' },
              { id: 'today', hi: 'आज का पूरा दिन', en: 'Full Today' },
              { id: '7d', hi: '७ दिन (सप्ताह)', en: '7 Days' },
              { id: '30d', hi: '३० दिन (मास)', en: '30 Days' },
              { id: '3m', hi: '३ माह (त्रैमासिक)', en: '3 Months' },
              { id: '1y', hi: '१ वर्ष (वार्षिक)', en: '1 Year' },
            ] as { id: PresetId; hi: string; en: string }[]
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activePreset === p.id
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {isEn ? p.en : p.hi}
            </button>
          ))}
        </div>
      </div>

      {/* 2. MASTER COMBINED VERDICT & PEAK/CAUTION WINDOWS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-amber-700/35 dark:border-amber-500/35 bg-gradient-to-br from-[#FFFDF7] via-[#FAF2DF] to-[#F4E6C8] dark:from-[#211A11] dark:via-[#261E13] dark:to-[#1C160E] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-amber-900 dark:text-amber-300">
                <span>{isEn ? report.spanLabelEn : report.spanLabelHi}</span>
                <span>·</span>
                <span>
                  {isEn
                    ? `Dasha: ${report.dashaRangeSummaryEn}`
                    : `सक्रिय दशा: ${report.dashaRangeSummaryHi}`}
                </span>
              </div>
              <h4 className="font-headline text-lg sm:text-xl font-bold text-[#4A2511] dark:text-amber-100 leading-snug">
                {isEn ? report.finalHeadlineEn : report.finalHeadlineHi}
              </h4>
            </div>

            <div className="shrink-0">
              <SmallResultPill
                percentage={report.overallScore}
                label={isEn ? report.verdictLabelEn : report.verdictLabelHi}
                tone={
                  report.overallScore >= 68
                    ? 'good'
                    : report.overallScore >= 54
                      ? 'mixed'
                      : 'caution'
                }
                valueText={`${report.agreement.agree}/${report.agreement.total}`}
                calculationReasonHi={`पाराशरी क्रम: जन्म ${VOTE_WORD[report.parashari.janma.vote][0]}, दशा ${VOTE_WORD[report.parashari.dasha.vote][0]}, गोचर ${VOTE_WORD[report.parashari.gochar.vote][0]}। ${report.agreement.lineHi}`}
                calculationReasonEn={`Parashari order: birth ${VOTE_WORD[report.parashari.janma.vote][1]}, dasha ${VOTE_WORD[report.parashari.dasha.vote][1]}, transits ${VOTE_WORD[report.parashari.gochar.vote][1]}. ${report.agreement.lineEn}`}
                calculationFormula={report.formulaStr}
                contextTitleHi="सर्व-शास्त्र कालखंड अंतिम निर्णय"
                contextTitleEn="All-Shastra Time-Span Verdict"
              />
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#4A2D18] dark:text-amber-100/90 leading-relaxed">
            {isEn ? report.finalVerdictStoryEn : report.finalVerdictStoryHi}
          </p>

          {/* Plain-Language Everyday Meaning & Daily Implementation Routine */}
          <div className="rounded-lg border border-amber-700/25 dark:border-amber-500/30 bg-white/75 dark:bg-black/30 p-3 flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5A2D0C] dark:text-amber-200">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                lightbulb
              </span>
              <span>
                {isEn
                  ? 'In Plain Language — What This Means for Daily Life'
                  : 'दैनिक जीवन में इसका सीधा मतलब'}
              </span>
            </div>
            <p className="text-xs text-[#4A2D18] dark:text-amber-100/90 leading-relaxed">
              {isEn ? report.laymanVerdictSummaryEn : report.laymanVerdictSummaryHi}
            </p>
            <div className="pt-1.5 border-t border-amber-700/15 dark:border-amber-500/20 flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {isEn ? 'How to Apply This Today (3 Daily Steps)' : 'दैनिक दिनचर्या में कैसे लागू करें (३ सरल कदम)'}
              </span>
              <ul className="flex flex-col gap-1 text-xs text-[#4A2D18] dark:text-amber-100/90">
                {(isEn ? report.dailyRoutineStepsEn : report.dailyRoutineStepsHi).map((step, i) => (
                  <li key={i} className="leading-snug">
                    • {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* जन्म, दशा, गोचर: नतीजा इन्हीं तीन से */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {([
              ['janma', 'जन्म का वादा', 'Birth promise'],
              ['dasha', 'दशा (मुख्य)', 'Dasha (main)'],
              ['gochar', 'गोचर', 'Transits'],
            ] as const).map(([id, hi, en]) => {
              const { vote } = report.parashari[id];
              const tone =
                vote === 1
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : vote === 0
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-rose-800 dark:text-rose-300';
              return (
                <div key={id} className="rounded-lg border border-amber-700/25 dark:border-amber-500/30 bg-white/65 dark:bg-black/25 px-3 py-2 flex flex-col">
                  <span className="text-[11px] font-medium text-[#5A2D0C] dark:text-amber-200">{isEn ? en : hi}</span>
                  <span className={`text-base font-bold ${tone}`}>{VOTE_WORD[vote][isEn ? 1 : 0]}</span>
                </div>
              );
            })}
          </div>
          <ul data-opinions className="flex flex-wrap gap-1.5 text-xs">
            {report.agreement.opinions.map((o) => (
              <li key={o.id} className="px-2 py-1 rounded border border-amber-700/25 dark:border-amber-500/30 bg-white/65 dark:bg-black/25 text-[#4A2D18] dark:text-amber-100">
                <strong>{isEn ? o.nameEn : o.nameHi}:</strong>{' '}
                {o.vote === null ? (isEn ? 'not counted' : 'नहीं गिनी') : VOTE_WORD[o.vote][isEn ? 1 : 0]}
              </li>
            ))}
          </ul>

          {(report.usedRealScans.palm ||
            report.usedRealScans.thumb ||
            report.usedRealScans.samudrika) && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#5C381E] dark:text-amber-200/90 pt-0.5">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                verified_user
              </span>
              <span>
                {isEn
                  ? `Saved photo scans shown as extra information: ${[
                      report.usedRealScans.palm ? 'Hastarekha Palm Photo' : '',
                      report.usedRealScans.thumb ? 'Angootha Thumb Scan' : '',
                      report.usedRealScans.samudrika ? 'Samudrika Face & Body Scan' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}`
                  : `सहेजे हुए फ़ोटो स्कैन, साथ की जानकारी के रूप में: ${[
                      report.usedRealScans.palm ? 'हस्तरेखा फ़ोटो' : '',
                      report.usedRealScans.thumb ? 'अंगूठा छाप स्कैन' : '',
                      report.usedRealScans.samudrika ? 'सामुद्रिक मुख/देह स्कैन' : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}`}
              </span>
            </div>
          )}
        </div>

        {/* Peak & Caution Sub-Window Cards */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <div className="flex-1 rounded-xl border border-emerald-700/35 dark:border-emerald-500/35 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {isEn ? 'Peak Sub-Window' : 'सर्वोत्तम प्रबल उप-अवधि'}
              </span>
            </div>
            <div className="text-sm font-bold font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {isEn ? report.peakWindow.labelEn : report.peakWindow.labelHi}
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? report.peakWindow.highlightEn : report.peakWindow.highlightHi}
            </p>
            <p className="text-[11px] text-emerald-900 dark:text-emerald-200 bg-white/60 dark:bg-black/25 rounded px-2 py-1.5 leading-snug">
              <strong>{isEn ? 'Best use: ' : 'दैनिक उपयोग: '}</strong>
              {isEn ? report.peakWindow.practicalStepEn : report.peakWindow.practicalStepHi}
            </p>
          </div>

          <div className="flex-1 rounded-xl border border-rose-700/30 dark:border-rose-500/30 bg-rose-50/55 dark:bg-rose-950/20 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                {isEn ? 'Caution Sub-Window' : 'सावधानी उप-अवधि'}
              </span>
            </div>
            <div className="text-sm font-bold font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {isEn ? report.cautionWindow.labelEn : report.cautionWindow.labelHi}
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? report.cautionWindow.highlightEn : report.cautionWindow.highlightHi}
            </p>
            <p className="text-[11px] text-rose-900 dark:text-rose-200 bg-white/60 dark:bg-black/25 rounded px-2 py-1.5 leading-snug">
              <strong>{isEn ? 'How to handle: ' : 'सावधानी सूत्र: '}</strong>
              {isEn ? report.cautionWindow.practicalStepEn : report.cautionWindow.practicalStepHi}
            </p>
          </div>
        </div>
      </div>

      {/* 3. TRAJECTORY CHART + INTERACTIVE CHECKPOINT INSPECTOR */}
      <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Combined Strength Trajectory Across Selected Span'
                : 'चुने गए कालखंड में संयुक्त ग्रह-बल व मुहूर्त उतार-चढ़ाव ग्राफ़'}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Click any checkpoint node to inspect Dasha, Moon transit, and Panch Pakshi activity at that moment.'
                : 'किसी भी बिंदु पर क्लिक करके उस समय की सक्रिय दशा, चन्द्र गोचर और पंच पक्षी याम देखें।'}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {fmt(report.checkpoints.length)} {isEn ? 'checkpoints' : 'जाँच-बिंदु'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-36 min-w-[360px]"
              role="img"
              aria-label={isEn ? 'Time-span strength trajectory' : 'कालखंड बल ग्राफ़'}
            >
              {/* Horizontal reference lines (80%, 60%, 40%) */}
              {[80, 60, 40].map((val) => {
                const y = padY + (1 - (val - 20) / 80) * plotH;
                return (
                  <g key={val}>
                    <line
                      x1={padX}
                      x2={chartW - padX}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={0.14}
                      strokeDasharray="3 4"
                    />
                    <text
                      x={4}
                      y={y + 3}
                      fontSize="9"
                      fill="currentColor"
                      fillOpacity={0.55}
                      className="font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {areaPoints && (
                <polygon
                  points={areaPoints}
                  fill="currentColor"
                  fillOpacity={0.08}
                  className="text-amber-700 dark:text-amber-400"
                />
              )}

              {polylinePoints && (
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                  className="text-amber-700 dark:text-amber-400"
                />
              )}

              {cpCoords.map((pt) => {
                const isSelected = pt.idx === selectedCheckpointIdx;
                return (
                  <g
                    key={pt.cp.isoDateTime}
                    onClick={() => setSelectedCheckpointIdx(pt.idx)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 7 : 4.5}
                      className={
                        isSelected
                          ? 'fill-light-primary dark:fill-dark-primary stroke-light-surface dark:stroke-dark-surface'
                          : 'fill-amber-600 dark:fill-amber-400 stroke-light-surface dark:stroke-dark-surface'
                      }
                      strokeWidth={2}
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill="currentColor"
                      className="font-mono tabular-nums"
                    >
                      {scoreWord(pt.cp.score, isEn)}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="flex flex-wrap gap-1.5 mt-1">
              {report.checkpoints.map((cp, idx) => (
                <button
                  key={cp.isoDateTime}
                  type="button"
                  onClick={() => setSelectedCheckpointIdx(idx)}
                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                    idx === selectedCheckpointIdx
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-bold'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {isEn ? cp.labelEn : cp.labelHi}
                </button>
              ))}
            </div>
          </div>

          {activeCheckpoint && (
            <div className="lg:col-span-5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? activeCheckpoint.labelEn : activeCheckpoint.labelHi}
                </span>
                <span className={`text-base font-mono font-bold tabular-nums ${scoreToneClass(activeCheckpoint.score)}`}>
                  {scoreWord(activeCheckpoint.score, isEn)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Active Dasha' : 'दशा'}
                  </span>
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? activeCheckpoint.dashaLabelEn : activeCheckpoint.dashaLabelHi}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Moon / Nakshatra' : 'चन्द्र / नक्षत्र'}
                  </span>
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {activeCheckpoint.moonRashiHi} · {activeCheckpoint.nakshatraHi}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Panch Pakshi' : 'पंच पक्षी याम'}
                  </span>
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? activeCheckpoint.pakshiEn : activeCheckpoint.pakshiHi}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Moment Snapshot' : 'योग सार'}
                  </span>
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? activeCheckpoint.highlightEn : activeCheckpoint.highlightHi}
                  </span>
                </div>
              </div>
              <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1 text-[11px] leading-snug">
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  <strong>{isEn ? 'Plain Meaning: ' : 'सरल अर्थ: '}</strong>
                  {isEn ? activeCheckpoint.plainLanguageNoteEn : activeCheckpoint.plainLanguageNoteHi}
                </p>
                <p className="text-emerald-800 dark:text-emerald-300 font-medium">
                  <strong>{isEn ? 'Daily Action: ' : 'व्यावहारिक कदम: '}</strong>
                  {isEn ? activeCheckpoint.practicalStepEn : activeCheckpoint.practicalStepHi}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. FIVE LIFE-AREA VERDICTS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {report.domains.map((dom) => (
          <div
            key={dom.id}
            className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 flex flex-col gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                {isEn ? dom.nameEn : dom.nameHi}
              </span>
              <span className={`text-sm font-mono font-bold tabular-nums shrink-0 ${scoreToneClass(dom.score)}`}>
                {scoreWord(dom.score, isEn)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-light-outline-variant/40 dark:bg-dark-outline-variant/40 overflow-hidden">
              <div
                className={`h-full rounded-full ${scoreBarClass(dom.score)}`}
                style={{ width: `${dom.score}%` }}
              />
            </div>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? dom.summaryEn : dom.summaryHi}
            </p>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              <strong>{isEn ? 'Basis: ' : 'आधार: '}</strong>
              {fmt(isEn ? dom.basisEn : dom.basisHi)}
            </p>
            <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-[11px] leading-snug mt-auto">
              <p className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? dom.plainMeaningEn : dom.plainMeaningHi}
              </p>
              <p className="text-emerald-800 dark:text-emerald-300 font-medium">
                <strong>{isEn ? 'Do today: ' : 'दैनिक उपयोग: '}</strong>
                {isEn ? dom.practicalStepEn : dom.practicalStepHi}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 5. ALL 14 SHASTRAS COMBINED BREAKDOWN MATRIX */}
      <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'What each of the 14 shastras says for this span'
                : 'इस अवधि में हर शास्त्र क्या कहता है'}
            </h4>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Parashari dasha and transits decide the result. The rest are opinions or extra information.'
                : 'नतीजा पाराशरी दशा और गोचर तय करते हैं। बाकी अलग राय या साथ की जानकारी हैं।'}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', hi: 'सभी १४', en: 'All 14' },
                { id: 'vedic', hi: 'वैदिक व नाड़ी', en: 'Vedic & Nadi' },
                { id: 'timing', hi: 'मुहूर्त व अंक', en: 'Timing & Num' },
                { id: 'body', hi: 'हस्त व अंगूठा', en: 'Palm & Thumb' },
                { id: 'remedy', hi: 'लाल किताब व आयु', en: 'Lal Kitab & Ayur' },
              ] as { id: 'all' | ShastraCategoryGroup; hi: string; en: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategoryFilter(f.id)}
                className={`px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  categoryFilter === f.id
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? f.en : f.hi}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredShastras.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h5 className="text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? item.nameEn : item.nameHi}
                      </h5>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {ROLE_LABEL[item.role][isEn ? 1 : 0]}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 ${statusTextClass(item.status)}`}
                    >
                      {isEn ? item.statusLabelEn : item.statusLabelHi}
                    </span>
                  </div>
                </div>

                <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug pt-0.5">
                  {isEn ? item.headlineEn : item.headlineHi}
                </p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? item.detailEn : item.detailHi}
                </p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                  <strong>{isEn ? 'Source' : 'स्रोत'} ({SOURCE_LEVEL_LABEL[item.source.level][isEn ? 1 : 0]}): </strong>
                  {fmt(isEn ? item.source.en : item.source.hi)}
                </p>
                <div className="mt-1 rounded-md border border-light-outline-variant/55 dark:border-dark-outline-variant/55 bg-light-surface-container-low/75 dark:bg-dark-surface-container/65 p-2.5 flex flex-col gap-1 text-[11px] leading-snug">
                  <p className="text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? item.plainLanguageEn : item.plainLanguageHi}
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300 font-medium">
                    <strong>{isEn ? 'Daily-Life Action: ' : 'दैनिक जीवन में उपयोग: '}</strong>
                    {isEn ? item.dailyLifeActionEn : item.dailyLifeActionHi}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {isEn ? item.keyFactorEn : item.keyFactorHi}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeSubView(item.targetSubView)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isEn ? 'Open Shastra' : 'शास्त्र खोलें'}</span>
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>

        <details data-rule-sources className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant px-3">
          <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Which rule comes from which text' : 'कौन सा नियम किस ग्रंथ से है'}
          </summary>
          <ul className="pb-3 flex flex-col gap-2 text-xs leading-snug text-light-on-surface dark:text-dark-on-surface">
            {RULE_SOURCES.map((r) => (
              <li key={r.ruleEn}>
                {fmt(isEn ? r.ruleEn : r.ruleHi)}
                <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {fmt(isEn ? r.source.en : r.source.hi)} · {SOURCE_LEVEL_LABEL[r.source.level][isEn ? 1 : 0]}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      {/* 6. CONSOLIDATED ACTION ROADMAP (DO / AVOID / REMEDIES) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-emerald-700/30 dark:border-emerald-500/30 bg-emerald-50/45 dark:bg-emerald-950/20 p-4 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              check_circle
            </span>
            <span>{isEn ? 'What To Do' : 'इस अवधि में क्या करें'}</span>
          </div>
          <ul className="flex flex-col gap-2 text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {(isEn ? report.dosEn : report.dosHi).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-rose-700/30 dark:border-rose-500/30 bg-rose-50/45 dark:bg-rose-950/20 p-4 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              warning
            </span>
            <span>{isEn ? 'What To Avoid' : 'क्या टालें / सावधानियाँ'}</span>
          </div>
          <ul className="flex flex-col gap-2 text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {(isEn ? report.dontsEn : report.dontsHi).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-700/30 dark:border-amber-500/30 bg-amber-50/45 dark:bg-amber-950/20 p-4 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              spa
            </span>
            <span>{isEn ? 'Unified Shastra Remedies' : 'एकीकृत शास्त्र उपाय'}</span>
          </div>
          <ul className="flex flex-col gap-2 text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {(isEn ? report.remediesEn : report.remediesHi).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
