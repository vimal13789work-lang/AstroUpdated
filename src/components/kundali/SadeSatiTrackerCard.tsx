import React from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface SadeSatiTrackerCardProps {
  languageMode: AppLanguageMode;
}

export const SadeSatiTrackerCard: React.FC<SadeSatiTrackerCardProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';

  const phases = [
    { id: 1, nameHi: 'प्रथम चरण (12वें भाव में शनि)', nameEn: 'Rising Phase (12th House)', status: 'past', years: '2020 – 2022' },
    { id: 2, nameHi: 'द्वितीय चरण (जन्म राशि पर शनि)', nameEn: 'Peak Phase (Janma Rashi)', status: 'active', years: '2022 – 2025' },
    { id: 3, nameHi: 'तृतीय चरण (2रे भाव में शनि)', nameEn: 'Setting Phase (2nd House)', status: 'upcoming', years: '2025 – 2027' },
  ];

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">hourglass_top</span>
          </span>
          <div>
            <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'शनि साढ़े साती चक्र व चरण', 'Saturn Sade Sati Cycle & Phases')}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'साढ़े सात वर्ष के शनि गोचर का चरणबद्ध विश्लेषण', 'Detailed 7.5-year transit phase analysis')}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-mono tabular-nums font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
          Peak Phase Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {phases.map((ph) => {
          const isActive = ph.status === 'active';
          const isPast = ph.status === 'past';

          return (
            <div
              key={ph.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-2 transition-all ${
                isActive
                  ? 'border-amber-500/50 bg-amber-500/10 dark:bg-amber-950/40 shadow-sm'
                  : isPast
                  ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20 opacity-75'
                  : 'border-light-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container'
              } motion-reduce:transition-none`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono tabular-nums text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Phase {ph.id}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-amber-500 text-white'
                      : isPast
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isActive ? (isEn ? 'Active' : 'सक्रिय') : isPast ? (isEn ? 'Completed' : 'पूर्ण') : (isEn ? 'Upcoming' : 'आगामी')}
                </span>
              </div>

              <div>
                <h4 className="font-headline font-bold text-sm text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? ph.nameEn : ph.nameHi}
                </h4>
                <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {ph.years}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
