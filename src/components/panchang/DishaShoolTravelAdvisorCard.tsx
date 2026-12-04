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
    <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
        <div>
          <div className="text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'Disha Shool & Travel Safety Navigator' : 'दिशा शूल एवं यात्रा मुहूर्त सलाहकार'}
          </div>
          <h3 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
            {isEn ? 'Daily Disha Shool & Direction Guide' : 'दैनिक दिशा शूल एवं यात्रा दिशा निर्देश'}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {panchang.weekdayHi} · {panchang.limbs.find((l) => l.key === 'tithi')?.nameHi} · {panchang.limbs.find((l) => l.key === 'nakshatra')?.nameHi}
          </p>
        </div>
        <span className="material-symbols-outlined text-2xl text-light-secondary dark:text-dark-secondary" aria-hidden="true">
          explore
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Disha Shool Box */}
        <div className="p-4 rounded-xl border border-light-error/30 dark:border-dark-error/30 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-light-error dark:text-dark-error uppercase">
            <span className="material-symbols-outlined text-[16px]">block</span>
            <span>{isEn ? 'Disha Shool (Forbidden Direction)' : 'दिशा शूल (वर्जित दिशा)'}</span>
          </div>
          <div className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
            {panchang.dishaShoolHi}
          </div>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {panchang.dishaShoolRemedyHi}
          </p>
        </div>

        {/* Rahu Kaal & Travel Safety */}
        <div className="p-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-light-primary dark:text-dark-primary uppercase">
            <span className="material-symbols-outlined text-[16px]">schedule</span>
            <span>{isEn ? 'Rahu Kaal & Safe Travel Windows' : 'राहुकाल एवं सुरक्षित यात्रा काल'}</span>
          </div>
          <div className="font-mono text-xs text-light-on-surface dark:text-dark-on-surface font-semibold">
            {rahuKaalStr}
          </div>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn
              ? 'Avoid starting long journeys during Rahu Kaal. Prioritize Abhijit Muhurat or Choghadiya Shubh/Amrit windows.'
              : 'राहुकाल के दौरान लंबी यात्रा या नए कार्य का शुभारंभ टालें। इसके बजाय अभिजित मुहूर्त या शुभ/अमृत चौघड़िया का चयन करें।'}
          </p>
        </div>
      </div>

      {/* Cardinal Direction Summary */}
      <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
        <h4 className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface uppercase">
          {isEn ? 'Cardinal Direction Summary for Today' : 'आज के लिए दिशा एवं यात्रा सुझाव'}
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="font-semibold text-light-tertiary dark:text-dark-tertiary block">
              {isEn ? 'East (पूर्व)' : 'पूर्व (East)'}
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-[11px]">
              {panchang.dishaShoolHi.includes('पूर्व') ? (isEn ? 'Disha Shool (Avoid)' : 'दिशा शूल (वर्जित)') : (isEn ? 'Generally Safe' : 'सामान्यतः शुभ')}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="font-semibold text-light-tertiary dark:text-dark-tertiary block">
              {isEn ? 'West (पश्चिम)' : 'पश्चिम (West)'}
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-[11px]">
              {panchang.dishaShoolHi.includes('पश्चिम') ? (isEn ? 'Disha Shool (Avoid)' : 'दिशा शूल (वर्जित)') : (isEn ? 'Generally Safe' : 'सामान्यतः शुभ')}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="font-semibold text-light-tertiary dark:text-dark-tertiary block">
              {isEn ? 'North (उत्तर)' : 'उत्तर (North)'}
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-[11px]">
              {panchang.dishaShoolHi.includes('उत्तर') ? (isEn ? 'Disha Shool (Avoid)' : 'दिशा शूल (वर्जित)') : (isEn ? 'Generally Safe' : 'सामान्यतः शुभ')}
            </span>
          </div>

          <div className="p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
            <span className="font-semibold text-light-tertiary dark:text-dark-tertiary block">
              {isEn ? 'South (दक्षिण)' : 'दक्षिण (South)'}
            </span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-[11px]">
              {panchang.dishaShoolHi.includes('दक्षिण') ? (isEn ? 'Disha Shool (Avoid)' : 'दिशा शूल (वर्जित)') : (isEn ? 'Generally Safe' : 'सामान्यतः शुभ')}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};
