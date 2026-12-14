import React, { useState } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface EkadashiVratTrackerProps {
  languageMode: AppLanguageMode;
}

export const EkadashiVratTracker: React.FC<EkadashiVratTrackerProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [completedVrats, setCompletedVrats] = useState<number[]>([1, 2, 3, 4]);

  const ekadashis = [
    { id: 1, nameHi: 'पौष पुत्रदा एकादशी', nameEn: 'Paush Putrada', date: 'Jan 2026' },
    { id: 2, nameHi: 'षटतिला एकादशी', nameEn: 'Shattila', date: 'Feb 2026' },
    { id: 3, nameHi: 'जया एकादशी', nameEn: 'Jaya', date: 'Feb 2026' },
    { id: 4, nameHi: 'विजया एकादशी', nameEn: 'Vijaya', date: 'Mar 2026' },
    { id: 5, nameHi: 'आमलाकी एकादशी', nameEn: 'Amlaki', date: 'Mar 2026' },
    { id: 6, nameHi: 'पापमोचिनी एकादशी', nameEn: 'Papmochani', date: 'Apr 2026' },
  ];

  const toggleVrat = (id: number) => {
    setCompletedVrats((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const progress = Math.round((completedVrats.length / ekadashis.length) * 100);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">verified</span>
          </span>
          <div>
            <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'एकादशी व्रत संकल्प व प्रगति ट्रैकर', 'Ekadashi Vrat Commitment Tracker')}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'वर्षभर के एकादशी व्रतों का अनुष्ठान रिकॉर्ड', 'Track your yearly Ekadashi fast observances')}
            </p>
          </div>
        </div>
        <span className="font-mono tabular-nums text-xs font-bold text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/20">
          {progress}% Completed
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {ekadashis.map((e) => {
          const isDone = completedVrats.includes(e.id);
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => toggleVrat(e.id)}
              className={`p-3 rounded-xl border text-left flex flex-col justify-between gap-1.5 transition-all ${
                isDone
                  ? 'border-purple-500/50 bg-purple-500/10 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 shadow-2xs'
                  : 'border-light-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface'
              } motion-reduce:transition-none`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono tabular-nums text-[10px] font-semibold opacity-75">{e.date}</span>
                <span className={`material-symbols-outlined text-[16px] ${isDone ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400'}`} aria-hidden="true">
                  {isDone ? 'check_box' : 'check_box_outline_blank'}
                </span>
              </div>
              <div className="font-bold text-xs">
                {isEn ? e.nameEn : e.nameHi}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
