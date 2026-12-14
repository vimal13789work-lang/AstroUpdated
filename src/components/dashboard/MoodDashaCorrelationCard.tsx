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
      className={`rounded-2xl border border-pink-300/80 dark:border-pink-800/70 bg-gradient-to-br from-pink-500/10 via-white to-violet-500/10 dark:from-pink-950/35 dark:via-dark-surface-container-low dark:to-violet-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col gap-3 ${className}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-pink-200/70 dark:border-pink-900/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-pink-500 to-violet-600 text-white flex items-center justify-center shadow-sm shadow-pink-500/25 shrink-0">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">mood</span>
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-pink-800 dark:text-pink-300">
              <span>{isEn ? 'Mood & Dasha Journal' : 'दशा-मनःस्थिति सहसंबंध'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {stats.total} {isEn ? 'logs' : 'प्रविष्टियाँ'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activePairLabel}</span>
            </div>
            <h2 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
              {isEn
                ? '30-Day Mood & Lunar Correlation'
                : '३०-दिवसीय मनःस्थिति व चन्द्र विश्लेषण'}
            </h2>
          </div>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('mann')}
            className="px-2.5 py-1 rounded-lg border border-pink-300/80 dark:border-pink-700/70 bg-white/85 dark:bg-dark-surface-container text-[11px] font-bold text-pink-800 dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/50 transition-colors whitespace-nowrap"
          >
            {isEn ? 'Journal →' : 'व्यवहार डायरी →'}
          </button>
        )}
      </header>

      {/* 30-Day Visual Strip */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
          <span>{isEn ? 'Past 30 Days Mood Rhythm' : 'विगत ३० दिनों की मानसिक लय'}</span>
          <span className="font-mono tabular-nums font-semibold">
            {recent30Days.filter((d) => d.entry !== null).length}/30{' '}
            {isEn ? 'logged' : 'दर्ज'}
          </span>
        </div>

        <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] sm:grid-cols-[repeat(30,minmax(0,1fr))] gap-1">
          {recent30Days.map((cell) => {
            const effectiveMood = cell.entry
              ? cell.entry.actualMood ?? cell.entry.mood
              : null;
            const barClass = effectiveMood
              ? MOOD_SWATCH_CLASS[effectiveMood]
              : 'bg-pink-100/80 dark:bg-dark-surface-container-high';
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
                className={`h-6 sm:h-5 rounded-sm transition-all ${barClass} ${
                  cell.isSelected
                    ? 'ring-2 ring-offset-1 ring-pink-600 dark:ring-pink-400'
                    : ''
                } motion-reduce:transition-none`}
              />
            );
          })}
        </div>
      </div>

      {/* Metrics & Pattern Insights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/80 dark:bg-indigo-950/35 p-2.5 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-indigo-800 dark:text-indigo-300">
            {isEn ? 'Vitality & Focus' : 'ऊर्जा एवं एकाग्रता'}
          </span>
          <strong className="font-mono tabular-nums text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {stats.total > 0
              ? `${stats.avgEnergy}/5 · ${stats.avgFocus}/5`
              : isEn
                ? 'Log 1st entry'
                : 'प्रथम प्रविष्टि करें'}
          </strong>
          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {isEn
              ? `Moon: ${natalMoon?.rashiNameHi ?? ''}`
              : `जन्म चन्द्र: ${natalMoon?.rashiNameHi ?? ''}`}
          </span>
        </div>

        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/35 p-2.5 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
            {isEn ? 'Paksha Stability' : 'पक्ष संतुलन'}
          </span>
          <strong className="font-mono tabular-nums text-sm font-bold text-emerald-800 dark:text-emerald-300 truncate">
            {stats.total > 0
              ? `${stats.shuklaCalmPct}% S · ${stats.krishnaCalmPct}% K`
              : `${panchang.pakshaHi}`}
          </strong>
          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {stats.topCalmRashi
              ? isEn
                ? `Best: ${stats.topCalmRashi}`
                : `स्थिर: ${stats.topCalmRashi}`
              : isEn
                ? 'Calm rhythm split'
                : 'शुक्ल/कृष्ण तुलना'}
          </span>
        </div>

        <div className="rounded-xl border border-violet-200/80 dark:border-violet-800/60 bg-violet-50/80 dark:bg-violet-950/35 p-2.5 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-violet-800 dark:text-violet-300">
            {isEn ? 'Dasha Anchor' : 'दशा आधार'}
          </span>
          <strong className="text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
            {stats.topCalmDasha ?? activePairLabel}
          </strong>
          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {todayEntry
              ? isEn
                ? `Today: ${BEHAVIOUR_MOOD_META[todayEntry.mood].labelEn}`
                : `आज: ${BEHAVIOUR_MOOD_META[todayEntry.mood].labelHi}`
              : isEn
                ? 'Not logged today'
                : 'आज दर्ज नहीं'}
          </span>
        </div>
      </div>

      {/* Quick 1-Tap Check-In Row */}
      <div className="pt-2 border-t border-pink-200/60 dark:border-pink-900/50 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {todayEntry
            ? isEn
              ? 'Update mood:'
              : 'आज की मनःस्थिति बदलें:'
            : isEn
              ? '1-tap mood check-in:'
              : '१-टैप मनःस्थिति दर्ज करें:'}
        </span>

        <div className="flex flex-wrap items-center gap-1">
          {(Object.keys(BEHAVIOUR_MOOD_META) as BehaviourMoodId[]).map(
            (moodKey) => {
              const meta = BEHAVIOUR_MOOD_META[moodKey];
              const isSelected = todayEntry?.mood === moodKey;
              return (
                <button
                  key={moodKey}
                  type="button"
                  onClick={() => onQuickMoodLog(moodKey)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-pink-600 bg-gradient-to-r from-pink-600 to-violet-600 text-white shadow-2xs'
                      : 'border-pink-200/80 dark:border-pink-800/60 bg-white/85 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-pink-400'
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
