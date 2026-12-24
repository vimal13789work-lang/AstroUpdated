import { useUserProfile } from '../../context/UserProfileContext';
import { dayNumberAndColor } from '../../lib/bhavishyaVidyaEngine';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Compass, Copy, Hash, Palette, Sparkles } from 'lucide-react';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { playGentleBell, triggerHaptic } from '../../lib/uxEnhancements';

interface DailyVedicLuckStripProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

interface WeekdayFortuneMeta {
  planetEn: string;
  planetHi: string;
  colorEn: string;
  colorHi: string;
  swatchHex: string;
  swatchRingHex: string;
  numbers: number[];
  bestDirEn: string;
  bestDirHi: string;
  mantra: string;
}

const WEEKDAY_FORTUNE: WeekdayFortuneMeta[] = [
  {
    planetEn: 'Surya (Sun)',
    planetHi: 'सूर्य देव',
    colorEn: 'Saffron & Gold',
    colorHi: 'केसरिया व सुनहरा',
    swatchHex: '#f97316',
    swatchRingHex: '#fbbf24',
    numbers: [1, 3, 9],
    bestDirEn: 'East & North-East',
    bestDirHi: 'पूर्व व ईशान',
    mantra: 'ॐ घृणि सूर्याय नमः',
  },
  {
    planetEn: 'Chandra (Moon)',
    planetHi: 'चन्द्र देव',
    colorEn: 'Pearl White & Silver',
    colorHi: 'श्वेत व चाँदी',
    swatchHex: '#e2e8f0',
    swatchRingHex: '#38bdf8',
    numbers: [2, 6, 7],
    bestDirEn: 'North-West & South',
    bestDirHi: 'वायव्य व दक्षिण',
    mantra: 'ॐ सों सोमाय नमः',
  },
  {
    planetEn: 'Mangal (Mars)',
    planetHi: 'मंगल देव',
    colorEn: 'Vermilion & Coral',
    colorHi: 'सिंदूरी व मूंगा लाल',
    swatchHex: '#ef4444',
    swatchRingHex: '#fb923c',
    numbers: [3, 6, 9],
    bestDirEn: 'South & East',
    bestDirHi: 'दक्षिण व पूर्व',
    mantra: 'ॐ अं अंगारकाय नमः',
  },
  {
    planetEn: 'Budha (Mercury)',
    planetHi: 'बुध देव',
    colorEn: 'Emerald Green',
    colorHi: 'पन्ना हरा',
    swatchHex: '#10b981',
    swatchRingHex: '#34d399',
    numbers: [5, 6, 8],
    bestDirEn: 'East & South-West',
    bestDirHi: 'पूर्व व नैऋत्य',
    mantra: 'ॐ बुं बुधाय नमः',
  },
  {
    planetEn: 'Guru (Jupiter)',
    planetHi: 'बृहस्पति देव',
    colorEn: 'Turmeric Yellow',
    colorHi: 'पीला व हल्दी स्वर्ण',
    swatchHex: '#eab308',
    swatchRingHex: '#f59e0b',
    numbers: [3, 5, 9],
    bestDirEn: 'North-East & North',
    bestDirHi: 'ईशान व उत्तर',
    mantra: 'ॐ बृं बृहस्पतये नमः',
  },
  {
    planetEn: 'Shukra (Venus)',
    planetHi: 'शुक्र देव',
    colorEn: 'Rose Pink & Ivory',
    colorHi: 'गुलाबी व क्रीम',
    swatchHex: '#ec4899',
    swatchRingHex: '#f472b6',
    numbers: [2, 6, 8],
    bestDirEn: 'South-East & North',
    bestDirHi: 'आग्नेय व उत्तर',
    mantra: 'ॐ शुं शुक्राय नमः',
  },
  {
    planetEn: 'Shani (Saturn)',
    planetHi: 'शनि देव',
    colorEn: 'Royal Indigo & Slate',
    colorHi: 'नीला व स्लेटी',
    swatchHex: '#4f46e5',
    swatchRingHex: '#818cf8',
    numbers: [4, 7, 8],
    bestDirEn: 'West & South',
    bestDirHi: 'पश्चिम व दक्षिण',
    mantra: 'ॐ शं शनैश्चराय नमः',
  },
];

export const DailyVedicLuckStrip: React.FC<DailyVedicLuckStripProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [copiedMantra, setCopiedMantra] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const meta = useMemo(
    () => WEEKDAY_FORTUNE[panchang.weekdayIndex] ?? WEEKDAY_FORTUNE[0],
    [panchang.weekdayIndex]
  );

  // सिंपल मोड वाला ही "आज का अंक और रंग"; वार का रंग अलग नाम से
  const { profile } = useUserProfile();
  const day = useMemo(
    () => dayNumberAndColor(profile.isDefault ? null : profile.birthDateStr, panchang.date),
    [profile.isDefault, profile.birthDateStr, panchang.date]
  );

  const handleCopyMantra = async () => {
    triggerHaptic('light');
    playGentleBell();
    try {
      await navigator.clipboard.writeText(meta.mantra);
      setCopiedMantra(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setCopiedMantra(false);
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      aria-label={isEn ? "Today's Lucky Colors, Numbers, Direction & Mantra" : 'आज का शुभ रंग, अंक, दिशा व मंत्र'}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
    >
      {/* 1. Lucky Color */}
      <div className="rounded-2xl border border-orange-200/80 dark:border-indigo-500/30 bg-white/90 dark:bg-[#141831]/90 px-4 py-3 flex items-center gap-3 shadow-xs">
        <span
          className="h-10 w-10 rounded-xl shrink-0 border-2 shadow-inner flex items-center justify-center"
          style={{
            backgroundColor: day.color.hex,
            borderColor: meta.swatchRingHex,
            color: day.color.ink,
          }}
          aria-hidden="true"
        >
          <Palette className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Lucky Color Today' : 'आज का शुभ रंग'}
          </div>
          <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
            {day.color.name[isEn ? 1 : 0]}
          </div>
          <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {isEn ? `Weekday colour: ${meta.colorEn}` : `वार का रंग: ${meta.colorHi}`}
          </div>
        </div>
      </div>

      {/* 2. Lucky Numbers */}
      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-white/90 dark:bg-[#141831]/90 px-4 py-3 flex items-center gap-3 shadow-xs">
        <span
          className="h-10 w-10 rounded-xl shrink-0 bg-gradient-to-tr from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-xs"
          aria-hidden="true"
        >
          <Hash className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Number for today' : 'आज का अंक'}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="inline-flex items-center justify-center h-6 w-6 rounded-lg bg-emerald-500/15 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-mono tabular-nums text-xs font-extrabold">
              {day.number}
            </span>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {day.personal ? (isEn ? 'from your birth date' : 'आपकी जन्म तारीख से') : isEn ? 'same for everyone' : 'सबके लिए'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Favorable Direction vs Disha Shool */}
      <div className="rounded-2xl border border-sky-200/80 dark:border-sky-500/30 bg-white/90 dark:bg-[#141831]/90 px-4 py-3 flex items-center gap-3 shadow-xs">
        <span
          className="h-10 w-10 rounded-xl shrink-0 bg-gradient-to-tr from-sky-500 to-indigo-500 text-white flex items-center justify-center shadow-xs"
          aria-hidden="true"
        >
          <Compass className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Best Direction' : 'शुभ यात्रा दिशा'}
          </div>
          <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
            {isEn ? meta.bestDirEn : meta.bestDirHi}
          </div>
          <div className="text-[11px] text-rose-700 dark:text-rose-300 truncate">
            {isEn ? `Shool: ${panchang.dishaShoolHi}` : `दिशा शूल: ${panchang.dishaShoolHi}`}
          </div>
        </div>
      </div>

      {/* 4. Today's 1-Tap Beej Mantra */}
      <button
        type="button"
        onClick={() => void handleCopyMantra()}
        className="rounded-2xl border border-amber-200/90 dark:border-amber-500/35 bg-gradient-to-br from-amber-50/85 via-white to-orange-50/70 dark:from-amber-950/35 dark:via-[#141831] dark:to-orange-950/25 px-4 py-3 flex items-center justify-between gap-2.5 text-left shadow-xs hover:border-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        title={isEn ? 'Tap to copy today mantra & chime gentle bell' : 'आज का मंत्र कॉपी करने व घंटी बजाने हेतु टैप करें'}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="h-10 w-10 rounded-xl shrink-0 bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs"
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {isEn ? "Today's Quick Mantra" : 'आज का त्वरित मंत्र'}
            </div>
            <div className="font-headline text-xs sm:text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {meta.mantra}
            </div>
          </div>
        </div>
        <span className="shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true">
          {copiedMantra ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
        </span>
      </button>
    </section>
  );
};
