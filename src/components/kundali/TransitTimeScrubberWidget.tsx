import { appNow } from '../../lib/cityTime';
import React, { useState } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface TransitTimeScrubberWidgetProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  languageMode: AppLanguageMode;
}

export const TransitTimeScrubberWidget: React.FC<TransitTimeScrubberWidgetProps> = ({
  selectedDate,
  onSelectDate,
  languageMode,
}) => {
  const [dayOffset, setDayOffset] = useState<number>(0);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setDayOffset(val);
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + val);
    onSelectDate(newDate);
  };

  const handleResetToday = () => {
    setDayOffset(0);
    onSelectDate(appNow());
  };

  const currentScrubbedDate = new Date(selectedDate);
  currentScrubbedDate.setDate(currentScrubbedDate.getDate() + dayOffset);

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-light-primary dark:text-dark-primary uppercase tracking-wider">
            {pickLang(languageMode, 'गोचर समय स्क्रबर', 'Transit Time Scrubber')}
          </span>
          <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'आकाशीय चाल व ग्रह स्थिति सिमुलेशन', 'Simulate Planetary Motion & House Ingresses')}
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="font-mono tabular-nums text-xs font-bold px-3 py-1.5 rounded-lg bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary">
            {currentScrubbedDate.toLocaleDateString(languageMode === 'en' ? 'en-US' : 'hi-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
            {dayOffset !== 0 && ` (${dayOffset > 0 ? `+${dayOffset}d` : `${dayOffset}d`})`}
          </div>
          {dayOffset !== 0 && (
            <button
              type="button"
              onClick={handleResetToday}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-light-surface-container-high dark:bg-dark-surface-container hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {pickLang(languageMode, 'आज पर लौटें', 'Reset Today')}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <input aria-label="Adjust slider in Transit Time Scrubber Widget"
          type="range"
          min="-15"
          max="15"
          step="1"
          value={dayOffset}
          onChange={handleSliderChange}
          className="w-full accent-emerald-600 cursor-pointer h-2 bg-light-outline-variant dark:bg-dark-outline-variant rounded-lg"
        />
        <div className="flex justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>-15 {pickLang(languageMode, 'दिन', 'Days')}</span>
          <span>{pickLang(languageMode, 'वर्तमान तिथि (0)', 'Today (0)')}</span>
          <span>+15 {pickLang(languageMode, 'दिन', 'Days')}</span>
        </div>
      </div>
    </div>
  );
};
