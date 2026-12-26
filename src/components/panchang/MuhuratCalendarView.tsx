import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { CityLocation } from '../../data/indianCities';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratDateEntry,
  MuhuratEventCategoryId,
  buildMonthlyMuhuratSearchData,
  buildTwelveMonthMuhuratCalendar,
  groupMuhuratsByMonth,
  searchMonthlyMuhurats,
} from '../../lib/vedicMuhuratCalendar';
import {
  buildMuhuratEntriesIcsContent,
  downloadIcsFile,
} from '../../lib/icsExporter';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface MuhuratCalendarViewProps {
  selectedDate: Date;
  city: CityLocation;
  initialCategory?: MuhuratEventCategoryId;
  onInspectDate: (date: Date) => void;
  languageMode: AppLanguageMode;
}

export const MuhuratCalendarView: React.FC<MuhuratCalendarViewProps> = ({
  selectedDate,
  city,
  initialCategory,
  onInspectDate,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [selectedCategory, setSelectedCategory] = useState<MuhuratEventCategoryId>(
    initialCategory ?? 'vivah'
  );
  const [onlyAtiShubh, setOnlyAtiShubh] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMonthKey, setActiveMonthKey] = useState<string | null>(null);

  const calendar = useMemo(
    () => buildTwelveMonthMuhuratCalendar(selectedDate, city),
    [selectedDate, city]
  );

  const monthBuckets = useMemo(
    () => groupMuhuratsByMonth(calendar, selectedCategory, onlyAtiShubh),
    [calendar, selectedCategory, onlyAtiShubh]
  );

  const resolvedMonthKey = useMemo(() => {
    if (activeMonthKey && monthBuckets.some((m) => m.monthKey === activeMonthKey)) {
      return activeMonthKey;
    }
    const firstWithDates = monthBuckets.find((m) => m.entries.length > 0);
    return firstWithDates?.monthKey ?? monthBuckets[0]?.monthKey ?? '';
  }, [activeMonthKey, monthBuckets]);

  const activeBucket = useMemo(
    () => monthBuckets.find((m) => m.monthKey === resolvedMonthKey) ?? monthBuckets[0],
    [monthBuckets, resolvedMonthKey]
  );

  const categoryMetaMap = useMemo(
    () => new Map(MUHURAT_EVENT_CATEGORIES.map((c) => [c.id, c])),
    []
  );
  const activeCategoryMeta = categoryMetaMap.get(selectedCategory) ?? MUHURAT_EVENT_CATEGORIES[0];

  // If user types a bilingual search query (e.g., "rohini", "pushya", "griha pravesh", "गुरुवार"), search across active month
  const displayedEntries: MuhuratDateEntry[] = useMemo(() => {
    const q = searchQuery.trim();
    if (!q || !activeBucket) {
      return activeBucket?.entries ?? [];
    }
    const monthSearchData = buildMonthlyMuhuratSearchData(
      activeBucket.year,
      activeBucket.monthIndex,
      city
    );
    const res = searchMonthlyMuhurats(monthSearchData, q, 'all', onlyAtiShubh);
    return res.entries;
  }, [searchQuery, activeBucket, city, onlyAtiShubh]);

  const total12MonthCount = useMemo(
    () => monthBuckets.reduce((sum, b) => sum + b.entries.length, 0),
    [monthBuckets]
  );

  const handleExportSingleEntry = (entry: MuhuratDateEntry) => {
    const meta = categoryMetaMap.get(entry.category);
    const ics = buildMuhuratEntriesIcsContent(
      [
        {
          ...entry,
          categoryLabelHi: meta?.labelHi ?? entry.category,
        },
      ],
      city.nameHi,
      meta?.labelHi ?? 'शुभ मुहूर्त'
    );
    downloadIcsFile(ics, `muhurat-${entry.id}.ics`);
  };

  const handleExportAll12Months = () => {
    const allEntries = monthBuckets.flatMap((b) =>
      b.entries.map((entry) => ({
        ...entry,
        categoryLabelHi: categoryMetaMap.get(entry.category)?.labelHi ?? entry.category,
      }))
    );
    if (allEntries.length === 0) return;
    const ics = buildMuhuratEntriesIcsContent(
      allEntries,
      city.nameHi,
      `${activeCategoryMeta.labelHi} (12-Month)`
    );
    downloadIcsFile(ics, `surya-panchang-${selectedCategory}-12m-${city.id}.ics`);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            {city.nameHi} · {calendar.tradition.labelHi} · {total12MonthCount}{' '}
            {pickLang(languageMode, 'शुभ तिथियाँ (आगामी १२ माह)', 'auspicious dates across 12 months')}
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, '१२-माह शुभ मुहूर्त कैलेंडर', '12-Month Auspicious Muhurat Calendar')}
          </h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {calendar.tradition.regionNoteHi}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportAll12Months}
          disabled={total12MonthCount === 0}
          className="self-start lg:self-auto inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            event_available
          </span>
          <span>
            {pickLang(
              languageMode,
              `सभी १२-माह मुहूर्त निर्यात (.ics · ${total12MonthCount})`,
              `Export 12-Month Calendar (.ics · ${total12MonthCount})`
            )}
          </span>
        </button>
      </section>

      {/* Ceremony Category Selector + Bilingual Search Bar + Ati-Shubh Toggle */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center gap-1.5 flex-wrap pb-1" role="group" aria-label="Ceremony Categories">
          {MUHURAT_EVENT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            const count = calendar.byCategory[cat.id]?.length ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setSearchQuery('');
                }}
                className={`px-3 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                }`}
              >
                {isEn ? cat.englishLabel : cat.shortLabelHi}
                <span className="ml-1.5 font-mono tabular-nums opacity-80">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined text-[18px] text-light-outline dark:text-dark-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
              search
            </span>
            <input aria-label="Search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pickLang(
                languageMode,
                'इस माह में नक्षत्र, वार या संस्कार खोजें (जैसे: रोहिणी, पुष्य, विवाह, griha pravesh)...',
                'Search Nakshatra, weekday, or ceremony in this month (e.g. Rohini, Pushya, Vivah)...'
              )}
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface"
            />
          </div>

          <button
            type="button"
            aria-pressed={onlyAtiShubh}
            onClick={() => setOnlyAtiShubh((v) => !v)}
            className={`px-3.5 min-h-[40px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              onlyAtiShubh
                ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            {onlyAtiShubh
              ? pickLang(languageMode, '✓ केवल अति शुभ', '✓ Ati-Shubh Only')
              : pickLang(languageMode, 'केवल अति शुभ फ़िल्टर', 'Filter: Ati-Shubh Only')}
          </button>
        </div>

        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <strong className="text-light-on-surface dark:text-dark-on-surface">
            {isEn ? activeCategoryMeta.englishLabel : activeCategoryMeta.labelHi}:
          </strong>{' '}
          {activeCategoryMeta.classicalBasisHi}
        </p>
      </section>

      {/* 12-Month Navigation Strip */}
      <section className="flex items-center gap-1.5 flex-wrap pb-1">
        {monthBuckets.map((bucket) => {
          const isCurrent = bucket.monthKey === activeBucket?.monthKey;
          return (
            <button
              key={bucket.monthKey}
              type="button"
              onClick={() => setActiveMonthKey(bucket.monthKey)}
              className={`px-3 py-2 rounded-lg border text-left whitespace-nowrap shrink-0 transition-colors ${
                isCurrent
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-outline'
              }`}
            >
              <div className="text-xs font-semibold">{bucket.shortMonthHi} {bucket.year}</div>
              <div className="font-mono text-[11px] tabular-nums opacity-80">
                {bucket.entries.length} {isEn ? 'dates' : 'तिथि'}
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Month Muhurat Cards Grid */}
      <section className="flex flex-col gap-4">
        {activeBucket && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {activeBucket.monthLabelHi} ·{' '}
              {searchQuery.trim()
                ? pickLang(languageMode, `खोज परिणाम (${displayedEntries.length})`, `Search Results (${displayedEntries.length})`)
                : isEn
                  ? `${activeCategoryMeta.englishLabel} (${displayedEntries.length})`
                  : `${activeCategoryMeta.labelHi} (${displayedEntries.length})`}
            </h2>
            {displayedEntries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const ics = buildMuhuratEntriesIcsContent(
                    displayedEntries.map((e) => ({
                      ...e,
                      categoryLabelHi: categoryMetaMap.get(e.category)?.labelHi ?? e.category,
                    })),
                    city.nameHi,
                    `${activeBucket.monthLabelHi} शुभ मुहूर्त`
                  );
                  downloadIcsFile(ics, `muhurat-${activeBucket.monthKey}-${city.id}.ics`);
                }}
                className="text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline"
              >
                {pickLang(languageMode, 'इस माह के मुहूर्त डाउनलोड (.ics)', 'Download This Month (.ics)')}
              </button>
            )}
          </div>
        )}

        {displayedEntries.length === 0 ? (
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-2xl text-light-secondary dark:text-dark-secondary" aria-hidden="true">
              event_busy
            </span>
            <p className="text-sm text-light-on-surface dark:text-dark-on-surface max-w-xl">
              {searchQuery.trim()
                ? pickLang(
                    languageMode,
                    `"${searchQuery}" के लिए इस माह में कोई मुहूर्त नहीं मिला। दूसरा महीना या शब्द चुनें।`,
                    `No auspicious dates matched "${searchQuery}" in this month.`
                  )
                : activeBucket?.emptyReasonHi ||
                  pickLang(languageMode, 'इस माह में कोई मुहूर्त उपलब्ध नहीं है।', 'No dates available in this month.')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {displayedEntries.map((entry) => {
              const meta = categoryMetaMap.get(entry.category);
              return (
                <article
                  key={entry.id}
                  className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          entry.quality === 'ati-shubh'
                            ? 'text-light-tertiary dark:text-dark-tertiary'
                            : 'text-light-secondary dark:text-dark-secondary'
                        }`}
                      >
                        {isEn ? meta?.englishLabel ?? entry.category : meta?.shortLabelHi ?? entry.category}
                        {' · '}
                        {entry.qualityLabelHi}
                      </span>
                      {!isHidden('own-scores') && (
                      <span className="font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                        {entry.score}/100
                      </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {entry.dateStrHi} · {entry.weekdayHi}
                      </h3>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {entry.regionalMonthHi} {entry.pakshaHi} · {entry.tithiNameHi} · {entry.nakshatraNameHi}
                      </div>
                    </div>

                    {entry.specialYogaHi && (
                      <div className="text-xs font-semibold text-light-tertiary dark:text-dark-tertiary">
                        ★ {entry.specialYogaHi} · {entry.yogaNameHi} योग
                      </div>
                    )}

                    <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {entry.primaryWindowLabelHi}
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-light-tertiary dark:text-dark-tertiary whitespace-nowrap">
                          {entry.primaryWindowRangeHi}
                        </span>
                      </div>
                      {entry.secondaryWindowLabelHi && entry.secondaryWindowRangeHi && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {entry.secondaryWindowLabelHi}
                          </span>
                          <span className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                            {entry.secondaryWindowRangeHi}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-light-error dark:text-dark-error">
                          {pickLang(languageMode, 'राहुकाल (वर्ज्य)', 'Avoid Rahu Kaal')}
                        </span>
                        <span className="font-mono tabular-nums text-light-error dark:text-dark-error whitespace-nowrap">
                          {entry.rahuKaalRangeHi}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {entry.summaryHi}
                    </p>
                    <p className="text-xs font-semibold text-light-tertiary dark:text-dark-tertiary leading-relaxed">
                      ✓ {entry.checksHi.join(' · ')}
                    </p>
                    <PlainMeaning reading={entry.plain} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      type="button"
                      onClick={() => handleExportSingleEntry(entry)}
                      className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
                    >
                      + {pickLang(languageMode, 'कैलेंडर (.ics)', 'Add (.ics)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectDate(entry.date)}
                      className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors"
                    >
                      {pickLang(languageMode, 'दिन का पंचांग →', 'Full Day →')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
