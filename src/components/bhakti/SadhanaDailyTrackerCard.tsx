import { appNow } from '../../lib/cityTime';
import React, { useState, useEffect } from 'react';
import { AppLanguageMode } from '../../lib/i18n';

interface SadhanaDailyTrackerCardProps {
  languageMode: AppLanguageMode;
  todayCompletedCount?: number;
}

const STORAGE_SADHANA_STREAK_KEY = 'astropi_sadhana_streak_v1';

interface StoredStreakData {
  lastDateKey: string;
  currentStreak: number;
  totalMalas: number;
  totalPathDone: number;
  todayMarkedDone: boolean;
}

function getTodayKey(): string {
  const d = appNow();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const SadhanaDailyTrackerCard: React.FC<SadhanaDailyTrackerCardProps> = ({
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const todayKey = getTodayKey();

  const [streakData, setStreakData] = useState<StoredStreakData>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SADHANA_STREAK_KEY);
      if (!raw) {
        return {
          lastDateKey: '',
          currentStreak: 1,
          totalMalas: 0,
          totalPathDone: 0,
          todayMarkedDone: false,
        };
      }
      const parsed = JSON.parse(raw);
      if (parsed.lastDateKey !== todayKey) {
        // Check if yesterday or older
        const last = new Date(parsed.lastDateKey);
        const today = new Date(todayKey);
        const diffDays = Math.round((today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
        const newStreak = diffDays === 1 ? parsed.currentStreak : diffDays > 1 ? 1 : parsed.currentStreak;
        return {
          lastDateKey: todayKey,
          currentStreak: newStreak || 1,
          totalMalas: parsed.totalMalas || 0,
          totalPathDone: parsed.totalPathDone || 0,
          todayMarkedDone: false,
        };
      }
      return parsed;
    } catch {
      return {
        lastDateKey: todayKey,
        currentStreak: 1,
        totalMalas: 0,
        totalPathDone: 0,
        todayMarkedDone: false,
      };
    }
  });

  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SADHANA_STREAK_KEY, JSON.stringify(streakData));
    } catch {
      // ignore
    }
  }, [streakData]);

  const handleToggleTodayDone = () => {
    setStreakData((prev) => {
      const nextDone = !prev.todayMarkedDone;
      const nextStreak = nextDone ? prev.currentStreak + (prev.lastDateKey === todayKey && prev.todayMarkedDone ? 0 : 0) : prev.currentStreak;
      return {
        ...prev,
        todayMarkedDone: nextDone,
        lastDateKey: todayKey,
        totalPathDone: nextDone ? prev.totalPathDone + 1 : Math.max(0, prev.totalPathDone - 1),
      };
    });
  };

  return (
    <aside
      aria-label={isEn ? 'Daily Sadhana Discipline & Streak' : 'दैनिक साधना नियम व संकल्प'}
      className="rounded-2xl border border-amber-300/80 dark:border-amber-700/80 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 p-3 sm:p-4 shadow-2xs flex flex-col gap-2.5 transition-all motion-reduce:transition-none"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-2xs font-bold text-sm">
            🔥
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-headline text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100">
                {isEn ? 'Daily Sadhana Streak' : 'दैनिक साधना नियम व अखंड क्रम'}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-600 text-white shadow-2xs">
                {streakData.currentStreak} {isEn ? 'Days' : 'दिवस'}
              </span>
            </div>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {streakData.todayMarkedDone
                ? isEn
                  ? '✨ Today’s spiritual discipline is completed!'
                  : '✨ आज का दैनिक नियम व पाठ पूर्ण हुआ!'
                : isEn
                  ? 'Complete 1 Paath or 108 Japa today to keep your streak alive.'
                  : 'अखंड क्रम हेतु आज १ पाठ अथवा १०८ जप पूर्ण करें।'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleTodayDone}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all min-h-[36px] ${
              streakData.todayMarkedDone
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'border border-amber-400 dark:border-amber-600 bg-white dark:bg-dark-surface-container text-amber-900 dark:text-amber-100 hover:bg-amber-100/60'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {streakData.todayMarkedDone ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span>{streakData.todayMarkedDone ? (isEn ? 'Completed' : 'साधना संपन्न') : (isEn ? 'Mark Done' : 'नियम पूर्ण')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            aria-label={isEn ? 'Toggle details' : 'विवरण देखें'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isExpanded ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="pt-2 border-t border-amber-200/60 dark:border-amber-800/60 grid grid-cols-2 sm:grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-white/80 dark:bg-dark-surface-container p-2 rounded-lg border border-amber-200/50 dark:border-amber-800/40">
            <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block uppercase tracking-wider">
              {isEn ? 'Current Streak' : 'अखंड दिवस'}
            </span>
            <span className="text-sm font-bold text-amber-900 dark:text-amber-200">
              {streakData.currentStreak} {isEn ? 'Days' : 'दिन'}
            </span>
          </div>
          <div className="bg-white/80 dark:bg-dark-surface-container p-2 rounded-lg border border-amber-200/50 dark:border-amber-800/40">
            <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block uppercase tracking-wider">
              {isEn ? 'Total Completed' : 'कुल संपन्न पाठ'}
            </span>
            <span className="text-sm font-bold text-amber-900 dark:text-amber-200">
              {streakData.totalPathDone} {isEn ? 'Sessions' : 'पाठ'}
            </span>
          </div>
          <div className="bg-white/80 dark:bg-dark-surface-container p-2 rounded-lg border border-amber-200/50 dark:border-amber-800/40 col-span-2 sm:col-span-1">
            <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant block uppercase tracking-wider">
              {isEn ? 'Vedic Principle' : 'सदाचार नियम'}
            </span>
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {isEn ? 'Nitya Smaranam' : 'नित्य स्मरणम्'}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
