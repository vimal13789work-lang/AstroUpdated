import { Why } from '../common/Why';
import { PARANA_WHY } from '../../lib/why';
import React, { useMemo, useState } from 'react';
import {
  buildVratParanaIcs,
  computeUpcomingVratParanaList,
  type VratParanaEntry,
  type VratParanaKind,
} from '../../lib/vratParanaCalculator';
import { CityLocation } from '../../data/indianCities';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface VratParanaCalculatorViewProps {
  selectedDate: Date;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onInspectDate: (date: Date) => void;
}

export const VratParanaCalculatorView: React.FC<VratParanaCalculatorViewProps> = ({
  selectedDate,
  city,
  languageMode,
  onInspectDate,
}) => {
  const isEn = languageMode === 'en';
  const [filterKind, setFilterKind] = useState<'all' | VratParanaKind>('all');

  const entries = useMemo(
    () => computeUpcomingVratParanaList(selectedDate, city, 60),
    [selectedDate, city]
  );

  const visibleEntries = useMemo(() => {
    if (filterKind === 'all') return entries;
    return entries.filter((e) => e.kind === filterKind);
  }, [entries, filterKind]);

  const handleDownloadIcs = (entry: VratParanaEntry) => {
    const icsText = buildVratParanaIcs(entry, city.nameHi);
    const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const y = entry.vratDate.getFullYear();
    const m = String(entry.vratDate.getMonth() + 1).padStart(2, '0');
    const d = String(entry.vratDate.getDate()).padStart(2, '0');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entry.kind}-${y}-${m}-${d}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Filter Bar */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {pickLang(
                languageMode,
                'हरिवासर अवधि, द्वादशी पारण व प्रदोष वेला गणना',
                'Harivasara Cut-off, Dwadashi Parana & Pradosh Window Engine',
                'Vrat Parana & Harivasara Calculator'
              )}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(
                languageMode,
                'व्रत व पारण समय कैलकुलेटर',
                'Vrat Parana & Harivasara Calculator',
                'Vrat Parana & Harivasara Calculator'
              )}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {isEn
                ? `Next 60 days from selected date for ${city.nameHi} (${city.stateHi})`
                : `चयनित तिथि से आगामी ६० दिनों के एकादशी, प्रदोष व पूर्णिमा पारण मुहूर्त · ${city.nameHi}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', hi: 'सभी व्रत', en: 'All Vrats' },
                { id: 'ekadashi', hi: 'एकादशी व पारण', en: 'Ekadashi & Parana' },
                { id: 'pradosh', hi: 'प्रदोष वेला', en: 'Pradosh Kaal' },
                { id: 'purnima', hi: 'पूर्णिमा', en: 'Purnima' },
              ] as const
            ).map((f) => {
              const active = filterKind === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterKind(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-emerald-600 text-white border-transparent'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {isEn ? f.en : f.hi}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <Why of={PARANA_WHY} />
      {/* Cards Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleEntries.map((entry) => (
          <article
            key={`${entry.id}-${entry.vratDateStrHi}`}
            className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3.5"
          >
            <header className="flex items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
              <div>
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {[entry.tithiNameHi, entry.deityHi].filter(Boolean).join(' · ')}
                </div>
                <h3 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {entry.titleHi}
                </h3>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {entry.vratDateStrHi} ({entry.vratWeekdayHi}) · {isEn ? 'Sunrise' : 'सूर्योदय'}{' '}
                  <span className="font-mono tabular-nums">{entry.sunriseHi}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadIcs(entry)}
                  title={isEn ? 'Add to Calendar (.ics)' : 'कैलेंडर में जोड़ें (.ics)'}
                  className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium hover:bg-emerald-500/10 flex items-center gap-1 transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">event</span>
                  <span>.ics</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectDate(entry.vratDate)}
                  className="px-2.5 py-1.5 rounded-lg border border-emerald-500/35 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors"
                >
                  {isEn ? 'Panchang →' : 'पंचांग →'}
                </button>
              </div>
            </header>

            {/* Primary Parana & Puja Timings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <div className="font-bold text-emerald-800 dark:text-emerald-200">
                  {isEn ? 'Parana (Fast Break) Window' : 'शुभ पारण समय'} ({entry.paranaDateStrHi})
                </div>
                <div className="font-mono text-sm font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-1">
                  {isEn ? entry.paranaWindowEn : entry.paranaWindowHi}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {entry.paranaWeekdayHi}
                </div>
              </div>

              {entry.pujaWindowHi && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <div className="font-bold text-amber-800 dark:text-amber-200">
                  {isEn ? 'Sacred Puja Timing' : 'विशेष पूजन काल'}
                </div>
                <div className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-1 leading-relaxed">
                  {isEn ? entry.pujaWindowEn : entry.pujaWindowHi}
                </div>
              </div>
              )}
            </div>

            {/* Ekadashi Exact Tithi & Harivasara Details */}
            {entry.kind === 'ekadashi' && (
              <div className="p-3.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {entry.ekadashiStartHi && (
                    <span>
                      {isEn ? 'Starts:' : 'आरंभ:'} {entry.ekadashiStartHi}
                    </span>
                  )}
                  <span>
                    {isEn ? 'Ends:' : 'समाप्ति:'} {entry.ekadashiEndHi}
                  </span>
                  <span>
                    {isEn ? 'Harivasara End:' : 'हरिवासर अंत:'} {entry.harivasaraEndHi}
                  </span>
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed font-medium">
                  {isEn ? entry.harivasaraNoteEn : entry.harivasaraNoteHi}
                </p>
                {entry.dashamiCautionHi && (
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? entry.dashamiCautionEn : entry.dashamiCautionHi}
                  </p>
                )}
              </div>
            )}

            {entry.mantraHi && (
            <footer className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? entry.paranaFoodEn : entry.paranaFoodHi}
              </span>
              <span className="font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                {entry.mantraHi}
              </span>
            </footer>
            )}
          </article>
        ))}
      </section>
    </div>
  );
};
