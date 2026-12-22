import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { CityLocation } from '../../data/indianCities';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratDateEntry,
  MuhuratEventCategoryId,
  buildMonthlyMuhuratSearchData,
  searchMonthlyMuhurats,
} from '../../lib/vedicMuhuratCalendar';
import { AppLanguageMode } from '../../lib/i18n';

interface ShubhMuhuratQuickPlannerCardProps {
  selectedDate: Date;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onSelectDate: (date: Date) => void;
}

const GOAL_OPTIONS: {
  id: MuhuratEventCategoryId;
  icon: string;
  labelHi: string;
  labelEn: string;
  subHi: string;
}[] = [
  {
    id: 'vahan-sampatti',
    icon: 'directions_car',
    labelHi: 'नया वाहन व स्वर्ण',
    labelEn: 'Vehicle & Gold',
    subHi: 'कार, बाइक व आभूषण क्रय',
  },
  {
    id: 'griha-pravesh',
    icon: 'holiday_village',
    labelHi: 'गृह प्रवेश व वास्तु',
    labelEn: 'Griha Pravesh',
    subHi: 'नवीन गृह प्रवेश व शांति',
  },
  {
    id: 'vyapar-arambh',
    icon: 'storefront',
    labelHi: 'नया व्यापार व दुकान',
    labelEn: 'Business & Office',
    subHi: 'दुकान, फर्म व खाता प्रारम्भ',
  },
  {
    id: 'vivah',
    icon: 'favorite',
    labelHi: 'विवाह व सगाई',
    labelEn: 'Marriage & Wedding',
    subHi: 'पाणिग्रहण व मांगलिक उत्सव',
  },
  {
    id: 'namakaran-mundan',
    icon: 'child_care',
    labelHi: 'नामकरण व मुंडन',
    labelEn: 'Namakaran / Mundan',
    subHi: 'शिशु संस्कार व मुंडन',
  },
  {
    id: 'bhoomi-pujan',
    icon: 'foundation',
    labelHi: 'भूमि पूजन व नींव',
    labelEn: 'Foundation / Land',
    subHi: 'प्लॉट क्रय व शिलान्यास',
  },
];

export const ShubhMuhuratQuickPlannerCard: React.FC<ShubhMuhuratQuickPlannerCardProps> = ({
  selectedDate,
  city,
  languageMode,
  onSelectDate,
}) => {
  const isEn = languageMode === 'en';
  const [selectedGoal, setSelectedGoal] = useState<MuhuratEventCategoryId>('vahan-sampatti');

  // Scan current month and next month (approx 60-day horizon)
  const candidateDates = useMemo(() => {
    const curYear = selectedDate.getFullYear();
    const curMonth = selectedDate.getMonth();

    const month1 = buildMonthlyMuhuratSearchData(curYear, curMonth, city);
    const nextDate = new Date(curYear, curMonth + 1, 1);
    const month2 = buildMonthlyMuhuratSearchData(nextDate.getFullYear(), nextDate.getMonth(), city);

    const res1 = searchMonthlyMuhurats(month1, '', selectedGoal, false);
    const res2 = searchMonthlyMuhurats(month2, '', selectedGoal, false);

    const combined = [...res1.entries, ...res2.entries];

    // Filter to dates from today onwards
    const todayZero = new Date(selectedDate);
    todayZero.setHours(0, 0, 0, 0);

    const future = combined.filter((e) => e.date.getTime() >= todayZero.getTime());
    return future.slice(0, 4); // Top 4 upcoming dates
  }, [selectedDate, city, selectedGoal]);

  const activeCategoryMeta = useMemo(
    () => MUHURAT_EVENT_CATEGORIES.find((c) => c.id === selectedGoal),
    [selectedGoal]
  );

  return (
    <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 md:p-6 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">event_available</span>
          </span>
          <div>
            <h3 className="font-headline font-semibold text-base md:text-lg text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Shubh Muhurat Quick-Planner' : 'कार्य अनुसार शुभ मुहूर्त खोजक (Quick-Planner)'}
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Select your goal to find the best recommended dates over the next 60 days'
                : 'अपना अभीष्ट कार्य चुनें और अगले ६० दिनों की शीर्ष शुभ तिथियाँ तुरंत जानें'}
            </p>
          </div>
        </div>

        <span className="text-xs px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
          {city.nameHi} · ६०-दिवसीय क्षितिज
        </span>
      </div>

      {/* Goal Selector Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {GOAL_OPTIONS.map((goal) => {
          const isSelected = selectedGoal === goal.id;
          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => setSelectedGoal(goal.id)}
              className={`p-2.5 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-500/15 shadow-sm'
                  : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container'
              } motion-reduce:transition-none`}
            >
              <div className="flex items-center gap-1.5 text-light-primary dark:text-dark-primary">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {goal.icon}
                </span>
                <span className="font-semibold text-xs text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? goal.labelEn : goal.labelHi}
                </span>
              </div>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-1">
                {goal.subHi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Classical Basis Callout */}
      {activeCategoryMeta && (
        <div className="rounded-xl p-3 bg-light-surface-container dark:bg-dark-surface-container text-xs flex items-start gap-2">
          <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
            auto_stories
          </span>
          <div className="space-y-0.5">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {activeCategoryMeta.labelHi} का शास्त्रीय आधार:
            </span>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {activeCategoryMeta.classicalBasisHi}
            </p>
          </div>
        </div>
      )}

      {/* Results: Top Candidate Dates */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider">
          आगामी शीर्ष शुभ तिथियाँ (Recommended Windows):
        </h4>

        {candidateDates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {candidateDates.map((entry) => {
              return (
                <div
                  key={entry.dateKey}
                  className="rounded-xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-3.5 flex flex-col justify-between gap-3 hover:border-emerald-500/40 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                          {entry.dateStrHi} ({entry.weekdayHi})
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                          {entry.pakshaHi} {entry.tithiNameHi}
                        </span>
                      </div>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                        नक्षत्र: <strong>{entry.nakshatraNameHi}</strong> · {entry.summaryHi || entry.primaryWindowLabelHi}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">
                        {entry.quality === 'ati-shubh' ? '★ अति-शुभ' : '✓ शुभ मुहूर्त'}
                      </span>
                    </div>
                  </div>
                  <PlainMeaning reading={entry.plain} />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-xs">
                    <span className="text-[11px] text-light-on-surface dark:text-dark-on-surface font-medium flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] text-amber-500" aria-hidden="true">
                        schedule
                      </span>
                      <span>
                        समय:{' '}
                        <strong>
                          {entry.primaryWindowRangeHi || 'दिन का शुभ चौघड़िया'}
                        </strong>
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectDate(new Date(entry.date.getFullYear(), entry.date.getMonth(), entry.date.getDate(), 12, 0, 0))}
                      className="px-2.5 py-1 rounded-lg bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-[11px] font-semibold hover:opacity-90 flex items-center gap-1 transition-opacity"
                    >
                      <span>पंचांग देखें</span>
                      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant p-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            अगले ६० दिनों में इस विशिष्ट संस्कार के लिए कोई शुद्ध मुहूर्त उपलब्ध नहीं है (चातुर्मास या खरमास प्रभाव सम्भव है)।
          </div>
        )}
      </div>
    </article>
  );
};
