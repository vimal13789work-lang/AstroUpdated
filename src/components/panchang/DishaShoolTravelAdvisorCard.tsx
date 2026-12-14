import React from 'react';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';

interface DishaShoolTravelAdvisorCardProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

export const DishaShoolTravelAdvisorCard: React.FC<DishaShoolTravelAdvisorCardProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const weekdayIdx = panchang.weekdayIndex; // 0=Sun..6=Sat

  const rahuKaalWindow = panchang.ashubhKaals.find((w) => w.nameHi.includes('राहु'));
  const rahuKaalStr = rahuKaalWindow
    ? `${formatTimeShortHi(rahuKaalWindow.startMinutes)} – ${formatTimeShortHi(rahuKaalWindow.endMinutes)}`
    : 'दिन का आठवाँ भाग';

  return (
    <article className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 md:p-6 flex flex-col gap-4 shadow-sm">
      <header className="flex items-start justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-rose-500 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              explore
            </span>
          </span>
          <div>
            <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              {isEn ? 'Disha Shool & Travel Safety Navigator' : 'दिशा शूल एवं यात्रा मुहूर्त सलाहकार'}
            </div>
            <h3 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Daily Disha Shool & Direction Guide' : 'दैनिक दिशा शूल एवं यात्रा दिशा निर्देश'}
            </h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              {panchang.weekdayHi} · {panchang.limbs.find((l) => l.key === 'tithi')?.nameHi} · {panchang.limbs.find((l) => l.key === 'nakshatra')?.nameHi}
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Disha Shool Box */}
        <div className="p-4 rounded-xl border border-rose-500/40 bg-gradient-to-br from-rose-500/[0.08] to-rose-500/[0.02] dark:from-rose-950/30 dark:to-rose-900/10 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wide">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">block</span>
            <span>{isEn ? 'Disha Shool (Forbidden Direction)' : 'दिशा शूल (वर्जित दिशा)'}</span>
          </div>
          <div className="font-headline text-xl font-bold text-rose-700 dark:text-rose-300">
            {panchang.dishaShoolHi}
          </div>
          <p className="text-xs text-rose-900/80 dark:text-rose-200/80 leading-relaxed">
            {panchang.dishaShoolRemedyHi}
          </p>
        </div>

        {/* Rahu Kaal & Travel Safety */}
        <div className="p-4 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/[0.08] to-amber-500/[0.02] dark:from-amber-950/30 dark:to-amber-900/10 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">schedule</span>
            <span>{isEn ? 'Rahu Kaal & Safe Travel Windows' : 'राहुकाल एवं सुरक्षित यात्रा काल'}</span>
          </div>
          <div className="font-mono tabular-nums text-sm text-amber-800 dark:text-amber-300 font-bold">
            {rahuKaalStr}
          </div>
          <p className="text-xs text-amber-950/80 dark:text-amber-200/80 leading-relaxed">
            {isEn
              ? 'Avoid starting long journeys during Rahu Kaal. Prioritize Abhijit Muhurat or Choghadiya Shubh/Amrit windows.'
              : 'राहुकाल के दौरान लंबी यात्रा या नए कार्य का शुभारंभ टालें। इसके बजाय अभिजित मुहूर्त या शुभ/अमृत चौघड़िया का चयन करें।'}
          </p>
        </div>
      </div>

      {/* Cardinal Direction Summary */}
      <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
        <h4 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface uppercase tracking-wide">
          {isEn ? 'Cardinal Direction Summary for Today' : 'आज के लिए चारों दिशाओं के यात्रा सुझाव'}
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {[
            { id: 'east', en: 'East (पूर्व)', hi: 'पूर्व (East)', match: 'पूर्व' },
            { id: 'west', en: 'West (पश्चिम)', hi: 'पश्चिम (West)', match: 'पश्चिम' },
            { id: 'north', en: 'North (उत्तर)', hi: 'उत्तर (North)', match: 'उत्तर' },
            { id: 'south', en: 'South (दक्षिण)', hi: 'दक्षिण (South)', match: 'दक्षिण' },
          ].map((dir) => {
            const isForbidden = panchang.dishaShoolHi.includes(dir.match);
            return (
              <div
                key={dir.id}
                className={`p-3 rounded-xl border transition-all ${
                  isForbidden
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                } motion-reduce:transition-none`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs">{isEn ? dir.en : dir.hi}</span>
                  <span
                    className={`material-symbols-outlined text-[15px] ${
                      isForbidden ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                   aria-hidden="true">
                    {isForbidden ? 'cancel' : 'check_circle'}
                  </span>
                </div>
                <span className="text-[11px] font-semibold block">
                  {isForbidden
                    ? (isEn ? 'Disha Shool (Avoid)' : 'दिशा शूल (वर्जित)')
                    : (isEn ? 'Safe for Travel' : 'यात्रा हेतु शुभ')}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
};
