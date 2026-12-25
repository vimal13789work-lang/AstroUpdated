import React, { useMemo, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import {
  SADHANA_HABITS,
  SadhanaHabitId,
  SadhanaProgressMap,
  VedicJournalCategory,
  VedicJournalEntry,
  computeSadhanaStreakStats,
  toLocalDateKey,
} from './sadhanaStorage';

interface SadhanaTrackerJournalViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  sadhanaMap: SadhanaProgressMap;
  onToggleHabit: (dateKey: string, habitId: SadhanaHabitId) => void;
  onToggleFullDay: (dateKey: string) => void;
  journalEntries: VedicJournalEntry[];
  onAddJournalEntry: (entry: Omit<VedicJournalEntry, 'id' | 'createdAtIso'>) => void;
  onDeleteJournalEntry: (id: string) => void;
}

const JOURNAL_CATEGORIES: {
  id: VedicJournalCategory;
  labelHi: string;
  labelEn: string;
}[] = [
  { id: 'dasha', labelHi: 'दशा अवलोकन', labelEn: 'Dasha Reflection' },
  { id: 'sadhana', labelHi: 'साधना अनुभव', labelEn: 'Sadhana Note' },
  { id: 'gratitude', labelHi: 'कृतज्ञता', labelEn: 'Gratitude' },
  { id: 'intuition', labelHi: 'अंतर्दृष्टि / स्वप्न', labelEn: 'Intuition' },
];

export const SadhanaTrackerJournalView: React.FC<SadhanaTrackerJournalViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
  sadhanaMap,
  onToggleHabit,
  onToggleFullDay,
  journalEntries,
  onAddJournalEntry,
  onDeleteJournalEntry,
}) => {
  const isEn = languageMode === 'en';
  const { dasha } = useUserProfile();

  const todayKey = toLocalDateKey(selectedDate);
  const [focusedDateKey, setFocusedDateKey] = useState<string>(todayKey);

  // Journal composer state
  const [category, setCategory] = useState<VedicJournalCategory>('dasha');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  // Journal archive filters
  const [filterCat, setFilterCat] = useState<'all' | VedicJournalCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const streakStats = useMemo(
    () => computeSadhanaStreakStats(sadhanaMap, selectedDate),
    [sadhanaMap, selectedDate]
  );

  const focusedHabits = sadhanaMap[focusedDateKey] ?? [];
  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');

  const filteredJournal = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return journalEntries.filter((entry) => {
      if (filterCat !== 'all' && entry.category !== filterCat) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.body.toLowerCase().includes(q) ||
        entry.tithiHi.toLowerCase().includes(q) ||
        entry.nakshatraHi.toLowerCase().includes(q) ||
        entry.mahadashaHi.toLowerCase().includes(q)
      );
    });
  }, [journalEntries, filterCat, searchQuery]);

  const handleSubmitJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    onAddJournalEntry({
      dateKey: todayKey,
      category,
      title:
        title.trim() ||
        pickLang(
          languageMode,
          `${panchang.pakshaHi} ${tithiLimb?.nameHi ?? ''} साधना चिंतन`,
          `${tithiLimb?.nameHi ?? 'Daily'} Vedic Reflection`
        ),
      body: body.trim(),
      tithiHi: tithiLimb?.nameHi ?? '',
      nakshatraHi: nakshatraLimb?.nameHi ?? '',
      mahadashaHi: dasha.activeMahadasha.planet.nameHi,
      antardashaHi: dasha.activeAntardasha.planet.nameHi,
    });
    setTitle('');
    setBody('');
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2200);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: 30-Day Sadhana Streak Tracker (6 cols) + Personal Vedic Journal Composer (6 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 30-Day Sadhana Streak */}
        <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-6 flex flex-col justify-between gap-5">
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
                {pickLang(languageMode, 'निरंतर अभ्यास व संकल्प प्रगति', 'Daily Japa, Sandhya & Pranayama')}
              </div>
              <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, '३०-दिवसीय साधना प्रगति', '30-Day Sadhana Streak')}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono tabular-nums text-xl font-bold text-light-tertiary dark:text-dark-tertiary">
                {streakStats.completedLast30} / 30
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'पिछले ३० दिन', 'Last 30 Days')}
              </div>
            </div>
          </header>

          {/* Compact Streak KPIs */}
          <div className="grid grid-cols-3 gap-3 py-3 border-y border-light-outline-variant dark:border-dark-outline-variant text-xs">
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'वर्तमान श्रृंखला', 'Current Streak')}
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-light-primary dark:text-dark-primary">
                {streakStats.currentStreak} {isEn ? 'd' : 'दिन'}
              </span>
            </div>
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'सर्वश्रेष्ठ श्रृंखला', 'Best Streak')}
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-light-secondary dark:text-dark-secondary">
                {streakStats.longestStreak} {isEn ? 'd' : 'दिन'}
              </span>
            </div>
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'चयनित दिन', 'Selected Day')}
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                {focusedHabits.length} / {SADHANA_HABITS.length}
              </span>
            </div>
          </div>

          {/* 30-Day Interactive Completion Heatmap Grid (10 columns × 3 rows) */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                {pickLang(
                  languageMode,
                  'किसी भी दिन पर क्लिक कर उस दिन की साधना देखें या अद्यतन करें',
                  'Select any square to inspect or update that day’s habits'
                )}
              </span>
              <span className="font-mono tabular-nums">{focusedDateKey}</span>
            </div>

            <div
              className="grid grid-cols-5 sm:grid-cols-10 gap-1.5"
              role="grid"
              aria-label={pickLang(languageMode, '३०-दिवसीय साधना ग्रिड', '30-day Sadhana completion grid')}
            >
              {streakStats.last30Days.map((day) => {
                const isFocused = day.dateKey === focusedDateKey;
                const intensityClass =
                  day.completedCount >= 4
                    ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                    : day.completedCount >= 1
                      ? 'bg-light-secondary/80 dark:bg-dark-secondary/80 text-light-on-secondary dark:text-dark-on-secondary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant';

                return (
                  <button
                    key={day.dateKey}
                    type="button"
                    onClick={() => setFocusedDateKey(day.dateKey)}
                    title={`${day.dateKey} (${day.completedCount}/${SADHANA_HABITS.length})`}
                    className={`min-h-[44px] sm:min-h-[32px] sm:h-8 rounded text-[11px] sm:text-[10px] font-mono tabular-nums flex items-center justify-center transition-transform ${intensityClass} ${
                      isFocused
                        ? 'ring-2 ring-light-primary dark:ring-dark-primary ring-offset-1 ring-offset-light-surface-container-lowest dark:ring-offset-dark-surface-container-low'
                        : ''
                    } motion-reduce:transition-none`}
                  >
                    {day.dateKey.slice(8)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-light-primary/20 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3 py-2 text-xs leading-relaxed">
            <span className="font-bold text-light-primary dark:text-dark-primary">
              {pickLang(languageMode, 'दैनिक जीवन में साधना सूत्र: ', 'Daily Practice Tip: ')}
            </span>
            <span className="text-light-on-surface dark:text-dark-on-surface">
              {pickLang(
                languageMode,
                `आज ${panchang.pakshaHi} ${tithiLimb?.nameHi ?? ''} व ${dasha.activeMahadasha.planet.nameHi} महादशा में केवल ५–१० मिनट शांत श्वास, जल अर्पण और एक छोटा संकल्प दिन भर मन को स्थिर रखता है।`,
                `During ${tithiLimb?.nameHi ?? 'today'} and your ${dasha.activeMahadasha.planet.nameHi} Mahadasha, even 5–10 minutes of calm breathwork and consistent morning routine stabilizes focus all day.`
              )}
            </span>
          </div>

          {/* 5 Daily Sadhana Habits for Focused Date */}
          <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                {focusedDateKey === todayKey
                  ? pickLang(languageMode, 'आज के साधना अंग', 'Today’s Sadhana Checklist')
                  : `${pickLang(languageMode, 'तिथि साधना', 'Habits for')} ${focusedDateKey}`}
              </h3>
              <button
                type="button"
                onClick={() => onToggleFullDay(focusedDateKey)}
                className="min-h-[44px] sm:min-h-[32px] px-2 text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
              >
                {focusedHabits.length > 0
                  ? pickLang(languageMode, 'दिन साफ़ करें', 'Clear Day')
                  : pickLang(languageMode, 'सभी पूर्ण चिह्नित करें', 'Mark Full Day Complete')}
              </button>
            </div>

            <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {SADHANA_HABITS.map((habit) => {
                const checked = focusedHabits.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit(focusedDateKey, habit.id)}
                    className="w-full min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-90"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-light-tertiary dark:bg-dark-tertiary border-light-tertiary dark:border-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                            : 'border-light-outline dark:border-dark-outline'
                        }`}
                      >
                        {checked && (
                          <span className="material-symbols-outlined text-[12px]" aria-hidden="true">check</span>
                        )}
                      </span>
                      <span
                        className={`text-xs truncate ${
                          checked
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'font-medium text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {isEn ? habit.labelEn : habit.labelHi}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      {isEn ? habit.targetEn : habit.targetHi}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>

        {/* Personal Vedic & Dasha Journal Composer */}
        <article className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-4 sm:p-6 flex flex-col justify-between gap-4">
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {panchang.pakshaHi} {tithiLimb?.nameHi} · {nakshatraLimb?.nameHi} ·{' '}
                {dasha.activeMahadasha.planet.nameHi}–{dasha.activeAntardasha.planet.nameHi}
              </div>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, 'साधना डायरी व दशा दैनंदिनी', 'Personal Vedic Journal')}
              </h2>
            </div>
            <span
              className="material-symbols-outlined text-light-primary dark:text-dark-primary shrink-0"
              aria-hidden="true"
            >
              edit_note
            </span>
          </header>

          <form onSubmit={handleSubmitJournal} className="flex flex-col gap-3.5 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap max-w-full pb-1">
              {JOURNAL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    category === cat.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {isEn ? cat.labelEn : cat.labelHi}
                </button>
              ))}
            </div>

            <input aria-label="Input in Sadhana Tracker Journal View"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={pickLang(
                languageMode,
                'शीर्षक (वैकल्पिक, जैसे: प्रातः जप में स्थिरता)',
                'Entry title (optional, e.g. Steady focus during morning Japa)'
              )}
              className="w-full min-h-[44px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />

            <textarea aria-label="Text entry in Sadhana Tracker Journal View"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={pickLang(
                languageMode,
                'आज के ध्यान, मंत्र अभ्यास, दशा प्रभाव या मन के विचारों को यहाँ लिखें...',
                'Reflect on today’s stillness, mantra practice, emotional triggers, or Dasha observations...'
              )}
              className="w-full flex-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-3.5 text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />

            <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(
                  languageMode,
                  'स्थानीय डिवाइस पर सुरक्षित (ऑफ़लाइन-प्रथम)',
                  'Stored locally on device (Offline-First)'
                )}
              </span>
              <button
                type="submit"
                disabled={!body.trim()}
                className="px-5 min-h-[44px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-40 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                {savedToast
                  ? pickLang(languageMode, 'डायरी सहेजी गई ✓', 'Entry Saved ✓')
                  : pickLang(languageMode, 'प्रविष्टि सहेजें', 'Save Entry')}
              </button>
            </footer>
          </form>
        </article>
      </section>

      {/* Row 2: Searchable Vedic Journal Archive */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-6 flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(
                languageMode,
                `सहेजी गई साधना व दशा प्रविष्टियाँ (${filteredJournal.length})`,
                `Saved Vedic Journal Entries (${filteredJournal.length})`
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              inputMode="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchQuery('');
              }}
              aria-label={pickLang(languageMode, 'डायरी में खोजें', 'Search journal entries')}
              placeholder={pickLang(languageMode, 'डायरी में खोजें...', 'Search journal...')}
              className="min-h-[44px] sm:min-h-[38px] w-full sm:w-56 px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
            <div className="flex items-center gap-1 max-w-full flex-wrap">
              <button
                type="button"
                onClick={() => setFilterCat('all')}
                className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 ${
                  filterCat === 'all'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {pickLang(languageMode, 'सभी', 'All')}
              </button>
              {JOURNAL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilterCat(cat.id)}
                  className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 ${
                    filterCat === cat.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {isEn ? cat.labelEn : cat.labelHi}
                </button>
              ))}
            </div>
          </div>
        </header>

        {filteredJournal.length === 0 ? (
          <div className="py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(
              languageMode,
              'अभी कोई डायरी प्रविष्टि नहीं है। ऊपर अपना पहला साधना या दशा अनुभव दर्ज करें।',
              'No journal entries yet. Record your first Dasha or Sadhana reflection above.'
            )}
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
            {filteredJournal.map((entry) => {
              const catMeta = JOURNAL_CATEGORIES.find((c) => c.id === entry.category);
              return (
                <article
                  key={entry.id}
                  className="py-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="font-semibold text-light-secondary dark:text-dark-secondary">
                        {catMeta ? (isEn ? catMeta.labelEn : catMeta.labelHi) : entry.category}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{entry.dateKey}</span>
                      <span>·</span>
                      <span>
                        {entry.tithiHi} · {entry.nakshatraHi} · {entry.mahadashaHi}–{entry.antardashaHi}
                      </span>
                    </div>
                    <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {entry.title}
                    </h3>
                    <p className="text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed whitespace-pre-line">
                      {entry.body}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteJournalEntry(entry.id)}
                    aria-label={pickLang(languageMode, 'प्रविष्टि हटाएँ', 'Delete journal entry')}
                    className="min-w-[44px] min-h-[44px] sm:w-9 sm:h-9 flex items-center justify-center rounded-lg text-light-outline dark:text-dark-outline hover:text-light-error dark:hover:text-dark-error shrink-0 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
