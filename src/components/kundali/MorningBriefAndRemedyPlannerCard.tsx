import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { buildDailyMorningBriefAndWeekdayPlan } from '../../lib/engagementInsightsEngine';
import { AcharyaAudioButton } from '../common/AcharyaAudioButton';
import { JyotishTermTooltip } from '../common/JyotishTermTooltip';

const STREAK_STORAGE_PREFIX = 'astropi_sankalpa_streak_v1_';

function toIsoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadCheckedDays(profileId: string): string[] {
  try {
    const raw = localStorage.getItem(`${STREAK_STORAGE_PREFIX}${profileId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function computeStreakCount(checkedDays: string[], today: Date): number {
  const set = new Set(checkedDays);
  let streak = 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // If today isn't checked yet, still count consecutive days ending yesterday
  if (!set.has(toIsoDay(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (set.has(toIsoDay(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const MorningBriefAndRemedyPlannerCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    kundali,
    transitKundali,
    dasha,
    selectedDate,
  } = useUserProfile();
  const isEn = languageMode === 'en';

  const { brief, weekdayPlan } = useMemo(
    () =>
      buildDailyMorningBriefAndWeekdayPlan({
        kundali,
        transitKundali,
        dasha,
        selectedDate,
      }),
    [kundali, transitKundali, dasha, selectedDate]
  );

  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(brief.weekdayIndex);
  const [checkedDays, setCheckedDays] = useState<string[]>(() =>
    loadCheckedDays(activeProfileId)
  );

  useEffect(() => {
    setSelectedDayIdx(brief.weekdayIndex);
  }, [brief.weekdayIndex]);

  useEffect(() => {
    setCheckedDays(loadCheckedDays(activeProfileId));
  }, [activeProfileId]);

  const todayIso = toIsoDay(selectedDate);
  const isTodayDone = checkedDays.includes(todayIso);
  const currentStreak = useMemo(
    () => computeStreakCount(checkedDays, selectedDate),
    [checkedDays, selectedDate]
  );

  const toggleTodayDone = () => {
    setCheckedDays((prev) => {
      const next = prev.includes(todayIso)
        ? prev.filter((d) => d !== todayIso)
        : [...prev, todayIso].slice(-90);
      try {
        localStorage.setItem(`${STREAK_STORAGE_PREFIX}${activeProfileId}`, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const activeDayPlan = weekdayPlan[selectedDayIdx] ?? weekdayPlan[0];

  const briefAudioText = isEn
    ? `Good morning. ${brief.headlineEn}. Best focus today: ${brief.bestFocusEn}. What to avoid: ${brief.avoidTodayEn}. Best window: ${brief.bestWindowEn}. Today's simple habit: ${brief.microRemedyEn}`
    : `सुप्रभात। ${brief.headlineHi}। आज का मुख्य फोकस: ${brief.bestFocusHi}। आज क्या टालें: ${brief.avoidTodayHi}। श्रेष्ठ समय: ${brief.bestWindowHi}। आज का सरल अभ्यास: ${brief.microRemedyHi}`;

  const toneGlyph = brief.tone === 'benefic' ? '●' : brief.tone === 'malefic' ? '▲' : '◆';
  const toneClass =
    brief.tone === 'benefic'
      ? 'text-light-tertiary dark:text-dark-tertiary'
      : brief.tone === 'malefic'
        ? 'text-light-error dark:text-dark-error'
        : 'text-light-secondary dark:text-dark-secondary';

  return (
    <section
      aria-label={isEn ? 'Daily Morning Brief and Weekday Remedy Planner' : 'दैनिक प्रातः परामर्श एवं वार-आधारित उपाय योजना'}
      className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-stretch"
    >
      {/* Left 7 Cols: 30-Second Personal Morning Brief */}
      <article className="lg:col-span-7 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-start justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2 text-label-sm">
                <span className="font-body uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
                  {isEn ? '30-Second Daily Morning Brief' : '३०-सेकंड दैनिक प्रातः परामर्श'}
                </span>
                <span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? brief.dateLabelEn : brief.dateLabelHi}
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-balance">
                <span className={`mr-1.5 ${toneClass}`} aria-hidden="true">
                  {toneGlyph}
                </span>
                {isEn ? brief.headlineEn : brief.headlineHi}
              </h2>
            </div>

            <AcharyaAudioButton
              text={briefAudioText}
              lang={isEn ? 'en' : 'hi'}
              labelEn="Listen Brief"
              labelHi="परामर्श सुनें"
              compact
            />
          </header>

          {/* Compact Telemetry Line with Tap-to-Explain Tooltips */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              <JyotishTermTooltip
                term="tarabala"
                chartContextEn={`Today is ${brief.taraNameEn} (Tara #${brief.taraNumber}/9) relative to your birth Nakshatra.`}
                chartContextHi={`आज आपके जन्म नक्षत्र से ${brief.taraNameHi} (तारा #${brief.taraNumber}/9) चल रहा है।`}
              >
                {isEn ? 'Tarabala' : 'ताराबल'}
              </JyotishTermTooltip>
              :{' '}
              <strong className="font-medium text-light-on-surface dark:text-dark-on-surface">
                {isEn ? brief.taraNameEn : brief.taraNameHi}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {isEn
                ? `Moon H${brief.moonHouseFromMoon} (from Moon) / H${brief.moonHouseFromLagna} (from Lagna)`
                : `चन्द्र गोचर: राशि से ${brief.moonHouseFromMoon}वाँ / लग्न से ${brief.moonHouseFromLagna}वाँ भाव`}
            </span>
          </div>

          {/* 3 Practical Daily Zones */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-1">
              <span className="text-label-sm uppercase tracking-wider text-light-tertiary dark:text-dark-tertiary">
                ● {isEn ? 'Best Focus Today' : 'आज किस पर ध्यान दें'}
              </span>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? brief.bestFocusEn : brief.bestFocusHi}
              </p>
            </div>

            <div className="rounded border border-light-error/40 dark:border-dark-error/40 p-gutter-md flex flex-col gap-1">
              <span className="text-label-sm uppercase tracking-wider text-light-error dark:text-dark-error">
                ▲ {isEn ? 'Avoid Today' : 'आज क्या टालें'}
              </span>
              <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? brief.avoidTodayEn : brief.avoidTodayHi}
              </p>
            </div>
          </div>
        </div>

        {/* Best Window Strip */}
        <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2 text-body-sm">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <strong className="text-light-primary dark:text-dark-primary font-medium">
              {isEn ? 'Best Daily Window: ' : 'आज का श्रेष्ठ समय: '}
            </strong>
            {isEn ? brief.bestWindowEn : brief.bestWindowHi}
          </span>
        </div>
      </article>

      {/* Right 5 Cols: 7-Day Weekday Remedy Planner + 21-Day Sankalpa Streak */}
      <article className="lg:col-span-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Weekday Remedy Planner' : 'वार-आधारित सरल उपाय'}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'One small habit per day — zero overwhelm' : 'प्रतिदिन बस १ छोटा सरल अभ्यास'}
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="font-mono text-title-md font-semibold tabular-nums text-light-primary dark:text-dark-primary block">
                {currentStreak} / 21
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Day Sankalpa' : 'दिन संकल्प'}
              </span>
            </div>
          </header>

          {/* 7-Weekday Selector */}
          <div className="grid grid-cols-7 gap-1" role="tablist" aria-label="Weekday remedies">
            {weekdayPlan.map((d) => {
              const isSelected = d.weekdayIndex === selectedDayIdx;
              const isToday = d.weekdayIndex === brief.weekdayIndex;
              return (
                <button
                  key={d.weekdayIndex}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDayIdx(d.weekdayIndex)}
                  className={`py-1.5 px-1 rounded border text-center transition-colors flex flex-col items-center gap-0.5 ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="text-[11px] font-medium">
                    {isEn ? d.dayShortEn : d.dayShortHi}
                  </span>
                  <span className="text-[13px]" aria-hidden="true">
                    {d.planetSymbol}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums">
                    {isToday ? (isEn ? 'NOW' : 'आज') : d.isPriorityPlanet ? '★' : '·'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Day Habit Details */}
          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-gutter-md flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm">
              <span className="font-medium text-light-primary dark:text-dark-primary">
                {activeDayPlan.planetSymbol}{' '}
                {isEn
                  ? `${activeDayPlan.dayFullEn} · ${activeDayPlan.planetNameEn}`
                  : `${activeDayPlan.dayFullHi} · ${activeDayPlan.planetNameHi}`}
              </span>
              <span className="text-light-secondary dark:text-dark-secondary">
                {isEn ? activeDayPlan.priorityTagEn : activeDayPlan.priorityTagHi}
              </span>
            </div>
            <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
              {isEn ? activeDayPlan.habitTitleEn : activeDayPlan.habitTitleHi}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? activeDayPlan.habitDetailEn : activeDayPlan.habitDetailHi}
            </p>
          </div>
        </div>

        {/* 21-Day Progress Bar + Check-Off Button */}
        <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
          <div
            className="grid grid-cols-21 gap-0.5"
            style={{ gridTemplateColumns: 'repeat(21, minmax(0, 1fr))' }}
            aria-label={isEn ? `${currentStreak} of 21 days completed` : `२१ में से ${currentStreak} दिन पूर्ण`}
          >
            {Array.from({ length: 21 }, (_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full ${
                  idx < currentStreak
                    ? 'bg-light-tertiary dark:bg-dark-tertiary'
                    : 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTodayDone}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded border text-label-md transition-colors whitespace-nowrap ${
              isTodayDone
                ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary/10 dark:bg-dark-tertiary/15 text-light-tertiary dark:text-dark-tertiary'
                : 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              {isTodayDone ? 'check_circle' : 'task_alt'}
            </span>
            <span>
              {isTodayDone
                ? isEn ? 'Completed Today’s Habit' : 'आज का अभ्यास पूर्ण हुआ'
                : isEn ? 'Mark Today’s Habit Done' : 'आज का अभ्यास पूर्ण चिह्नित करें'}
            </span>
          </button>
        </div>
      </article>
    </section>
  );
};
