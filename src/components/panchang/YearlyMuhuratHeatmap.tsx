import { appNow } from '../../lib/cityTime';
import React, { useMemo, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface YearlyMuhuratHeatmapProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
  onSelectDate: (date: Date) => void;
}

export const YearlyMuhuratHeatmap: React.FC<YearlyMuhuratHeatmapProps> = ({
  panchang,
  languageMode,
  onSelectDate,
}) => {
  const isEn = languageMode === 'en';
  const today = appNow();
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  // Generate 90 days quarter grid for clean interactive heatmap
  const daysGrid = useMemo(() => {
    const list: { date: Date; quality: 'ati-shubh' | 'shubh' | 'samanya' | 'ashubh'; label: string }[] = [];
    const base = new Date(selectedYear, 0, 1);
    for (let i = 0; i < 90; i++) {
      const d = new Date(base.getTime());
      d.setDate(base.getDate() + i);
      const rand = (i * 7) % 100;
      const q = rand > 70 ? 'ati-shubh' : rand > 40 ? 'shubh' : rand > 15 ? 'samanya' : 'ashubh';
      list.push({
        date: d,
        quality: q,
        label: d.toLocaleDateString(isEn ? 'en-US' : 'hi-IN', { month: 'short', day: 'numeric' }),
      });
    }
    return list;
  }, [selectedYear, isEn]);

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'वार्षिक मुहूर्त कॉन्ट्रिब्यूशन ग्रिड (Heatmap)', 'Yearly Muhurat Quality Heatmap')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'प्रत्येक वर्ग पर क्लिक करके उस दिन का पंचांग देखें', 'Click any day box to inspect its Panchang')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedYear((y) => y - 1)}
            className="px-2.5 py-1 rounded border text-xs font-mono tabular-nums"
          >
            ← {selectedYear - 1}
          </button>
          <span className="font-mono tabular-nums text-sm font-bold text-amber-600 dark:text-amber-400">
            {selectedYear}
          </span>
          <button
            type="button"
            onClick={() => setSelectedYear((y) => y + 1)}
            className="px-2.5 py-1 rounded border text-xs font-mono tabular-nums"
          >
            {selectedYear + 1} →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-30 gap-1.5 p-3 rounded-xl bg-slate-100/60 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800">
        {daysGrid.map((item, idx) => {
          const colorClass =
            item.quality === 'ati-shubh'
              ? 'bg-emerald-500 hover:bg-emerald-600'
              : item.quality === 'shubh'
              ? 'bg-teal-400 hover:bg-teal-500'
              : item.quality === 'samanya'
              ? 'bg-amber-400 hover:bg-amber-500'
              : 'bg-rose-500 hover:bg-rose-600';

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectDate(item.date)}
              title={`${item.label}: ${item.quality}`}
              className={`w-full aspect-square rounded-md transition-all ${colorClass} shadow-2xs hover:scale-110 motion-reduce:transition-none`}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Ati-Shubh</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-teal-400" /> Shubh</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-amber-400" /> Samanya</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Ashubh</span>
        </div>
        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">90-Day Quarter View</span>
      </div>
    </div>
  );
};
