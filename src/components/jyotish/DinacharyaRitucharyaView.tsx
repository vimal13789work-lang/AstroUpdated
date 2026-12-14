import React, { useMemo, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  DinacharyaCheckMap,
  buildDinacharyaTimeline,
  getElementalChartCue,
  loadDinacharyaChecks,
  resolveRitucharya,
  toggleDinacharyaCheck,
} from '../../lib/dinacharyaRitucharya';

interface DinacharyaRitucharyaViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
}

export const DinacharyaRitucharyaView: React.FC<DinacharyaRitucharyaViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { kundali, dasha } = useUserProfile();
  const [checkMap, setCheckMap] = useState<DinacharyaCheckMap>(() => loadDinacharyaChecks());

  const dateKey = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [selectedDate]);

  const ritucharya = useMemo(() => resolveRitucharya(panchang.rituHi), [panchang.rituHi]);
  const timeline = useMemo(() => buildDinacharyaTimeline(panchang), [panchang]);
  const elementalCue = useMemo(() => getElementalChartCue(kundali), [kundali]);

  const completedIds = checkMap[dateKey] ?? [];

  return (
    <div className="flex flex-col gap-6">
      {/* Top Overview */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'दिनचर्या व ऋतुचर्या — सूर्य-आधारित जीवनशैली संरेखण',
                'Dinacharya & Ritucharya — Solar & Seasonal Routine Planner'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {pickLang(
                languageMode,
                'आज के स्थानीय सूर्योदय, मध्याह्न, सूर्यास्त और ऋतु के साथ आपकी जन्म-राशि प्रकृति को जोड़कर शांत, संतुलित दैनिक क्रम।',
                'Aligns your daily wake, meal, focus, and wind-down rhythm with today’s local solar markers, Ritu, and natal Moon element.'
              )}
            </p>
          </div>

          <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
            {isEn ? ritucharya.rituEn : ritucharya.rituHi} · {panchang.ayanaHi} ·{' '}
            {completedIds.length}/{timeline.length} {pickLang(languageMode, 'पूर्ण', 'Done')}
          </div>
        </div>

        {/* Natal Element + Active Dasha Synthesis */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="p-4 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface dark:bg-dark-surface flex flex-col gap-1">
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
              {isEn ? elementalCue.elementEn : elementalCue.elementHi}
            </span>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {isEn ? elementalCue.cueEn : elementalCue.cueHi}
            </p>
          </div>

          <div className="p-4 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface dark:bg-dark-surface flex flex-col gap-1">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {isEn ? ritucharya.doshaFocusEn : ritucharya.doshaFocusHi}
            </span>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {pickLang(languageMode, 'अनुकूल रस:', 'Favored Tastes:')}{' '}
              {isEn ? ritucharya.rasaFavorEn : ritucharya.rasaFavorHi} ·{' '}
              {pickLang(languageMode, 'सक्रिय महादशा:', 'Active Dasha:')}{' '}
              {dasha.activeMahadasha.planet.nameHi}
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column: Solar Dinacharya Checklist + Seasonal Ritucharya */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2.5">
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'आज का सौर दिनचर्या क्रम', 'Solar Dinacharya Checklist')}
            </h3>
            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dateKey}
            </span>
          </div>

          <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
            {timeline.map((block) => {
              const checked = completedIds.includes(block.id);
              return (
                <label
                  key={block.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3 cursor-pointer"
                >
                  <input aria-label="Toggle option in Dinacharya Ritucharya View"
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setCheckMap((prev) => toggleDinacharyaCheck(prev, dateKey, block.id))
                    }
                    className="mt-1 rounded border-light-outline-variant dark:border-dark-outline-variant"
                  />
                  <div className="flex flex-col gap-0.5 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          checked
                            ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            : 'text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {isEn ? block.titleEn : block.titleHi}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-400">
                        {block.timeRange}
                      </span>
                    </div>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {isEn ? block.guidanceEn : block.guidanceHi}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <aside className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
          <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2.5">
            {pickLang(languageMode, 'मौसमी ऋतुचर्या मार्गदर्शन', 'Seasonal Ritucharya Guidance')}
          </h3>

          <div className="flex flex-col gap-2">
            <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              {pickLang(languageMode, 'आहार संकेत (सात्त्विक)', 'Seasonal Diet Cues')}
            </h4>
            <ul className="flex flex-col gap-2 text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {(isEn ? ritucharya.dietCuesEn : ritucharya.dietCuesHi).map((item, i) => (
                <li key={i} className="leading-relaxed">
                  · {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <h4 className="text-xs font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wider">
              {pickLang(languageMode, 'विहार व अभ्यास', 'Lifestyle & Movement')}
            </h4>
            <ul className="flex flex-col gap-2 text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {(isEn ? ritucharya.lifestyleCuesEn : ritucharya.lifestyleCuesHi).map((item, i) => (
                <li key={i} className="leading-relaxed">
                  · {item}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
