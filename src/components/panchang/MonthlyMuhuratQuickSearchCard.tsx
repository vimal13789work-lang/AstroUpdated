import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import { CityLocation } from '../../data/indianCities';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratDateEntry,
  MuhuratEventCategoryId,
  buildMonthlyMuhuratSearchData,
  getMonthlyEmptyReasonHi,
  searchMonthlyMuhurats,
} from '../../lib/vedicMuhuratCalendar';

interface MonthlyMuhuratQuickSearchCardProps {
  selectedDate: Date;
  city: CityLocation;
  onSelectDate: (date: Date) => void;
  onOpenFullMuhuratCalendar?: (category?: MuhuratEventCategoryId) => void;
}

const QUICK_KEYWORD_HINTS: { labelHi: string; query: string }[] = [
  { labelHi: 'विवाह', query: 'विवाह' },
  { labelHi: 'गृह प्रवेश', query: 'गृह प्रवेश' },
  { labelHi: 'पुष्य नक्षत्र', query: 'पुष्य' },
  { labelHi: 'रोहिणी', query: 'रोहिणी' },
  { labelHi: 'सर्वार्थ सिद्धि', query: 'सर्वार्थ सिद्धि' },
  { labelHi: 'वाहन क्रय', query: 'वाहन' },
];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const MonthlyMuhuratQuickSearchCard: React.FC<MonthlyMuhuratQuickSearchCardProps> = ({
  selectedDate,
  city,
  onSelectDate,
  onOpenFullMuhuratCalendar,
}) => {
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<MuhuratEventCategoryId | 'all'>('all');
  const [onlyAtiShubh, setOnlyAtiShubh] = useState(false);

  // Sync month when external selectedDate jumps to a different month
  useEffect(() => {
    setViewYear(selectedDate.getFullYear());
    setViewMonth(selectedDate.getMonth());
  }, [selectedDate]);

  const monthData = useMemo(
    () => buildMonthlyMuhuratSearchData(viewYear, viewMonth, city),
    [viewYear, viewMonth, city]
  );

  const searchResult = useMemo(
    () => searchMonthlyMuhurats(monthData, query, categoryFilter, onlyAtiShubh),
    [monthData, query, categoryFilter, onlyAtiShubh]
  );

  const categoryMetaMap = useMemo(
    () => new Map(MUHURAT_EVENT_CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const selectedKey = toDateKey(selectedDate);
  const visibleEntries = searchResult.entries.slice(0, 6);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const resetToCurrentMonth = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
  };

  const handleJumpToEntry = (entry: MuhuratDateEntry) => {
    onSelectDate(new Date(entry.date.getFullYear(), entry.date.getMonth(), entry.date.getDate(), 12, 0, 0));
  };

  return (
    <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3.5">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            {city.nameHi} · {monthData.tradition.labelHi} ·{' '}
            <span className="font-mono tabular-nums">{searchResult.entries.length}</span> शुभ तिथियाँ
          </div>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            मासिक मुहूर्त त्वरित खोज · {monthData.monthLabelHi}
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            संस्कार, नक्षत्र, वार या विशेष योग लिखकर इस माह की शुभ तिथियाँ तुरंत खोजें और सूर्य चक्र पर देखें।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="पिछला माह"
            className="px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
          >
            ←
          </button>
          <button
            type="button"
            onClick={resetToCurrentMonth}
            className="px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
          >
            वर्तमान माह
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="अगला माह"
            className="px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
          >
            →
          </button>
          {onOpenFullMuhuratCalendar && (
            <button
              type="button"
              onClick={() =>
                onOpenFullMuhuratCalendar(
                  categoryFilter === 'all' ? undefined : categoryFilter
                )
              }
              className="px-3.5 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0"
            >
              १२-माह कैलेंडर →
            </button>
          )}
        </div>
      </header>

      {/* Search Input + Ati-Shubh Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <span
            className="material-symbols-outlined text-[18px] text-light-outline dark:text-dark-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="मुहूर्त खोजें — जैसे: विवाह, गृह प्रवेश, पुष्य, रोहिणी, गुरुवार, वाहन, सर्वार्थ सिद्धि..."
            aria-label="मासिक मुहूर्त खोजें"
            className="w-full min-h-[42px] pl-9 pr-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="खोज साफ करें"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>
          )}
        </div>

        <button
          type="button"
          aria-pressed={onlyAtiShubh}
          onClick={() => setOnlyAtiShubh((v) => !v)}
          className={`px-3.5 min-h-[42px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            onlyAtiShubh
              ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
          }`}
        >
          {onlyAtiShubh ? '✓ केवल अति शुभ' : 'केवल अति शुभ फ़िल्टर'}
        </button>
      </div>

      {/* Category Filter Buttons */}
      <div
        className="flex items-center gap-1.5 flex-wrap pb-0.5"
        role="group"
        aria-label="मुहूर्त श्रेणी फ़िल्टर"
      >
        <button
          type="button"
          aria-pressed={categoryFilter === 'all'}
          onClick={() => setCategoryFilter('all')}
          className={`px-3 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            categoryFilter === 'all'
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
          }`}
        >
          सभी श्रेणियाँ ({monthData.allEntries.length})
        </button>
        {MUHURAT_EVENT_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          const count = monthData.byCategory[cat.id]?.length ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              {cat.shortLabelHi}{' '}
              <span className="font-mono tabular-nums opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Quick Keyword Suggestions */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
          त्वरित खोज:
        </span>
        {QUICK_KEYWORD_HINTS.map((hint) => (
          <button
            key={hint.labelHi}
            type="button"
            onClick={() => setQuery(hint.query)}
            className="text-xs font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
          >
            {hint.labelHi}
          </button>
        ))}
      </div>

      {/* Matching Auspicious Dates Grid */}
      {visibleEntries.length === 0 ? (
        <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-5 text-center flex flex-col items-center gap-2">
          <span
            className="material-symbols-outlined text-2xl text-light-secondary dark:text-dark-secondary"
            aria-hidden="true"
          >
            event_busy
          </span>
          <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface max-w-xl leading-relaxed">
            {query.trim()
              ? `${monthData.monthLabelHi} में "${query.trim()}" के लिए कोई शुभ मुहूर्त नहीं मिला। अगला महीना देखें या खोज शब्द बदलें।`
              : categoryFilter !== 'all'
                ? getMonthlyEmptyReasonHi(categoryFilter, viewMonth, onlyAtiShubh)
                : `${monthData.monthLabelHi} में चयनित फ़िल्टर के अनुसार कोई तिथि उपलब्ध नहीं है।`}
          </p>
          <div className="flex items-center gap-2 mt-1">
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface"
              >
                खोज हटाएँ
              </button>
            )}
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="px-3 py-1.5 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold"
            >
              अगला माह देखें →
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
            {visibleEntries.map((entry) => {
              const catMeta = categoryMetaMap.get(entry.category);
              const isCurrentSelected = entry.dateKey === selectedKey;
              return (
                <article
                  key={entry.id}
                  className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isCurrentSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/5 dark:bg-dark-primary/10'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                  }`}
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          entry.quality === 'ati-shubh'
                            ? 'text-light-tertiary dark:text-dark-tertiary'
                            : 'text-light-secondary dark:text-dark-secondary'
                        }`}
                      >
                        {catMeta?.shortLabelHi ?? entry.category} · {entry.qualityLabelHi}
                      </span>
                      {!isHidden('own-scores') && (
                      <span className="font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                        {entry.score}/100
                      </span>
                      )}
                    </div>

                    <h3 className="font-title text-sm sm:text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {entry.dateStrHi} · {entry.weekdayHi}
                    </h3>

                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {entry.tithiNameHi} · {entry.nakshatraNameHi} नक्षत्र
                      {entry.specialYogaHi ? ` · ★ ${entry.specialYogaHi}` : ''}
                    </div>

                    <div className="pt-2 mt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {entry.primaryWindowLabelHi}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-light-tertiary dark:text-dark-tertiary whitespace-nowrap shrink-0">
                          {entry.primaryWindowRangeHi}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-error dark:text-dark-error">
                          राहुकाल वर्ज्य
                        </span>
                        <span className="font-mono tabular-nums text-light-error dark:text-dark-error whitespace-nowrap shrink-0">
                          {entry.rahuKaalRangeHi}
                        </span>
                      </div>
                    </div>
                    <PlainMeaning reading={entry.plain} />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <button
                      type="button"
                      onClick={() => handleJumpToEntry(entry)}
                      className={`flex-1 min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        isCurrentSelected
                          ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                          : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                      }`}
                    >
                      {isCurrentSelected ? 'चयनित दिन सक्रिय ✓' : 'सूर्य चक्र पर देखें →'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {searchResult.entries.length > visibleEntries.length && onOpenFullMuhuratCalendar && (
            <div className="flex items-center justify-between gap-2 pt-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                इस माह की {searchResult.entries.length} में से शीर्ष {visibleEntries.length} तिथियाँ प्रदर्शित हैं।
              </span>
              <button
                type="button"
                onClick={() =>
                  onOpenFullMuhuratCalendar(
                    categoryFilter === 'all' ? undefined : categoryFilter
                  )
                }
                className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
              >
                सभी {searchResult.entries.length} तिथियाँ देखें →
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
