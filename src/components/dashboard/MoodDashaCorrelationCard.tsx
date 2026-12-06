import React, { useMemo } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import {
  BEHAVIOUR_MOOD_META,
  BehaviourCheckInEntry,
  BehaviourMoodId,
} from '../../lib/vedicBehaviour';
import { KundaliData } from '../../lib/vedicKundali';
import { PanchangData } from '../../lib/vedicPanchang';
import { VimshottariResult } from '../../lib/vimshottariDasha';
import { WorkspaceTabId } from '../../types/navigation';

export interface MoodDashaCorrelationCardProps {
  behaviourLogs: BehaviourCheckInEntry[];
  selectedDate: Date;
  panchang: PanchangData;
  kundali: KundaliData;
  dasha: VimshottariResult;
  languageMode: AppLanguageMode;
  onQuickMoodLog: (mood: BehaviourMoodId) => void;
  onNavigate?: (tab: WorkspaceTabId) => void;
  className?: string;
}

const MOOD_SWATCH_CLASS: Record<BehaviourMoodId, string> = {
  calm: 'bg-emerald-500 dark:bg-emerald-400',
  focused: 'bg-indigo-500 dark:bg-indigo-400',
  inspired: 'bg-amber-500 dark:bg-amber-400',
  reflective: 'bg-sky-500 dark:bg-sky-400',
  restless: 'bg-rose-500 dark:bg-rose-400',
};

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const MoodDashaCorrelationCard: React.FC<MoodDashaCorrelationCardProps> = ({
  behaviourLogs,
  selectedDate,
  panchang,
  kundali,
  dasha,
  languageMode,
  onQuickMoodLog,
  onNavigate,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const selectedKey = toDateKey(selectedDate);

  const logByDate = useMemo(() => {
    const map = new Map<string, BehaviourCheckInEntry>();
    for (const entry of behaviourLogs) {
      if (!map.has(entry.dateKey)) {
        map.set(entry.dateKey, entry);
      }
    }
    return map;
  }, [behaviourLogs]);

  const todayEntry = logByDate.get(selectedKey) ?? null;

  const recent30Days = useMemo(() => {
    const list: {
      dateKey: string;
      label: string;
      entry: BehaviourCheckInEntry | null;
      isSelected: boolean;
    }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() - i,
        12,
        0,
        0,
        0
      );
      const dk = toDateKey(d);
      list.push({
        dateKey: dk,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        entry: logByDate.get(dk) ?? null,
        isSelected: dk === selectedKey,
      });
    }
    return list;
  }, [selectedDate, logByDate, selectedKey]);

  const stats = useMemo(() => {
    const total = behaviourLogs.length;
    if (total === 0) {
      return {
        total: 0,
        avgEnergy: 0,
        avgFocus: 0,
        topCalmRashi: null as string | null,
        topCalmDasha: null as string | null,
        shuklaCalmPct: 0,
        krishnaCalmPct: 0,
        moodCounts: {
          calm: 0,
          focused: 0,
          inspired: 0,
          reflective: 0,
          restless: 0,
        } as Record<BehaviourMoodId, number>,
      };
    }

    let sumEnergy = 0;
    let sumFocus = 0;
    let shuklaTotal = 0;
    let shuklaCalm = 0;
    let krishnaTotal = 0;
    let krishnaCalm = 0;

    const rashiCalmMap = new Map<string, number>();
    const dashaCalmMap = new Map<string, number>();
    const moodCounts: Record<BehaviourMoodId, number> = {
      calm: 0,
      focused: 0,
      inspired: 0,
      reflective: 0,
      restless: 0,
    };

    for (const e of behaviourLogs) {
      const effectiveMood = e.actualMood ?? e.mood;
      moodCounts[effectiveMood] = (moodCounts[effectiveMood] ?? 0) + 1;
      sumEnergy += e.actualEnergy ?? e.energy;
      sumFocus += e.actualFocus ?? e.focus;

      const isSteady =
        effectiveMood === 'calm' ||
        effectiveMood === 'focused' ||
        effectiveMood === 'inspired';

      const isShukla = e.pakshaHi.includes('शुक्ल');
      if (isShukla) {
        shuklaTotal++;
        if (isSteady) shuklaCalm++;
      } else {
        krishnaTotal++;
        if (isSteady) krishnaCalm++;
      }

      if (isSteady && e.chandraRashiHi) {
        rashiCalmMap.set(
          e.chandraRashiHi,
          (rashiCalmMap.get(e.chandraRashiHi) ?? 0) + 1
        );
      }
      if (isSteady && e.antardashaHi) {
        const pair = `${e.mahadashaHi}/${e.antardashaHi}`;
        dashaCalmMap.set(pair, (dashaCalmMap.get(pair) ?? 0) + 1);
      }
    }

    const topCalmRashi =
      Array.from(rashiCalmMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ??
      null;
    const topCalmDasha =
      Array.from(dashaCalmMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ??
      null;

    return {
      total,
      avgEnergy: Number((sumEnergy / total).toFixed(1)),
      avgFocus: Number((sumFocus / total).toFixed(1)),
      topCalmRashi,
      topCalmDasha,
      shuklaCalmPct:
        shuklaTotal > 0 ? Math.round((shuklaCalm / shuklaTotal) * 100) : 0,
      krishnaCalmPct:
        krishnaTotal > 0 ? Math.round((krishnaCalm / krishnaTotal) * 100) : 0,
      moodCounts,
    };
  }, [behaviourLogs]);

  const activePairLabel = `${dasha.activeMahadasha.planet.nameHi}/${dasha.activeAntardasha.planet.nameHi}`;
  const natalMoon = kundali.planets.find((p) => p.key === 'moon');

  return (
    <article
      aria-label={
        isEn
          ? 'Dasha & Mood Correlation Journal'
          : 'दशा व मनःस्थिति सहसंबंध डायरी'
      }
      className={`rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 md:p-6 shadow-sm flex flex-col gap-4 ${className}`}
    >
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-light-outline-variant/80 dark:border-dark-outline-variant/80">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="font-semibold text-light-primary dark:text-dark-primary">
              {isEn ? 'Dasha & Mood Journal' : 'दशा-मनःस्थिति सहसंबंध'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {isEn
                ? `${stats.total} Check-ins Logged`
                : `${stats.total} दर्ज मनःस्थिति`}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {activePairLabel} · {panchang.chandraRashiHi}{' '}
              {isEn ? 'Moon' : 'चन्द्र'}
            </span>
          </div>

          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn
              ? '30-Day Mood vs. Lunar & Dasha Correlation'
              : '३०-दिवसीय मनःस्थिति, चन्द्र पक्ष व दशा विश्लेषण'}
          </h2>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('mann')}
            className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/8 transition-colors self-start lg:self-auto whitespace-nowrap"
          >
            {isEn ? 'Open Behaviour Journal →' : 'पूर्ण व्यवहार डायरी →'}
          </button>
        )}
      </header>

      {/* 30-Day Visual Strip */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>
            {isEn
              ? 'Past 30 Days Mood Rhythm'
              : 'विगत ३० दिनों की मानसिक लय'}
          </span>
          <span className="font-mono tabular-nums">
            {recent30Days.filter((d) => d.entry !== null).length}/30{' '}
            {isEn ? 'days logged' : 'दिन दर्ज'}
          </span>
        </div>

        <div className="grid grid-cols-15 sm:grid-cols-30 gap-1">
          {recent30Days.map((cell) => {
            const effectiveMood = cell.entry
              ? cell.entry.actualMood ?? cell.entry.mood
              : null;
            const barClass = effectiveMood
              ? MOOD_SWATCH_CLASS[effectiveMood]
              : 'bg-light-surface-container-high dark:bg-dark-surface-container-high';
            const title = cell.entry
              ? `${cell.label}: ${
                  isEn
                    ? BEHAVIOUR_MOOD_META[effectiveMood!].labelEn
                    : BEHAVIOUR_MOOD_META[effectiveMood!].labelHi
                } (${cell.entry.chandraRashiHi})`
              : `${cell.label}: ${isEn ? 'No check-in' : 'कोई प्रविष्टि नहीं'}`;

            return (
              <div
                key={cell.dateKey}
                title={title}
                aria-label={title}
                className={`h-7 rounded-sm transition-all ${barClass} ${
                  cell.isSelected
                    ? 'ring-2 ring-offset-1 ring-light-primary dark:ring-dark-primary'
                    : ''
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Metrics & Pattern Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-col gap-1">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
            {isEn ? 'Average Vitality & Focus' : 'औसत ऊर्जा एवं एकाग्रता'}
          </span>
          <strong className="font-mono tabular-nums text-base font-bold text-light-on-surface dark:text-dark-on-surface">
            {stats.total > 0
              ? `${stats.avgEnergy}/5 · ${stats.avgFocus}/5`
              : isEn
                ? 'Log 1st entry below'
                : 'नीचे पहली प्रविष्टि दर्ज करें'}
          </strong>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Active Natal Moon: ${natalMoon?.rashiNameHi ?? ''}`
              : `जन्म चन्द्र राशि: ${natalMoon?.rashiNameHi ?? ''}`}
          </span>
        </div>

        <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-col gap-1">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
            {isEn ? 'Paksha Stability Split' : 'शुक्ल बनाम कृष्ण पक्ष संतुलन'}
          </span>
          <strong className="font-mono tabular-nums text-base font-bold text-emerald-700 dark:text-emerald-300">
            {stats.total > 0
              ? `${stats.shuklaCalmPct}% Shukla · ${stats.krishnaCalmPct}% Krishna`
              : `${panchang.pakshaHi}`}
          </strong>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {stats.topCalmRashi
              ? isEn
                ? `Steadiest Moon Transit: ${stats.topCalmRashi}`
                : `सर्वाधिक स्थिर चन्द्र गोचर: ${stats.topCalmRashi}`
              : isEn
                ? 'Tracks calm/focused days by lunar phase'
                : 'चन्द्र पक्ष के अनुसार शांत दिनों की तुलना'}
          </span>
        </div>

        <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5 flex flex-col gap-1">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
            {isEn ? 'Dasha Resonance Anchor' : 'दशा मनोभाव आधार'}
          </span>
          <strong className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
            {stats.topCalmDasha ?? activePairLabel}
          </strong>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {todayEntry
              ? isEn
                ? `Today logged: ${BEHAVIOUR_MOOD_META[todayEntry.mood].labelEn}`
                : `आज दर्ज: ${BEHAVIOUR_MOOD_META[todayEntry.mood].labelHi}`
              : isEn
                ? 'No mood logged for selected date yet'
                : 'आज के लिए मनःस्थिति अभी दर्ज नहीं'}
          </span>
        </div>
      </div>

      {/* Quick 1-Tap Check-In Row */}
      <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {todayEntry
            ? isEn
              ? 'Update today’s mood log:'
              : 'आज की मनःस्थिति बदलें:'
            : isEn
              ? '1-tap mood log (auto-tagged with Tithi & Antardasha):'
              : '१-टैप मनःस्थिति दर्ज करें (तिथि व दशा के साथ):'}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map(
            (moodKey) => {
              const meta = BEHAVIOUR_MOOD_META[moodKey];
              const isSelected = todayEntry?.mood === moodKey;
              return (
                <button
                  key={moodKey}
                  type="button"
                  onClick={() => onQuickMoodLog(moodKey)}
                  className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/60'
                  }`}
                >
                  {isEn ? meta.labelEn.split(' ')[0] : meta.labelHi.split(' ')[0]}
                </button>
              );
            }
          )}
        </div>
      </div>
    </article>
  );
};
