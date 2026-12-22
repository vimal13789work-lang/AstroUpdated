import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import { CityLocation } from '../../data/indianCities';
import { AppLanguageMode } from '../../lib/i18n';
import {
  buildMonthlyCosmicTrend,
  CosmicTrendWindowMode,
  MonthlyCosmicDayPoint,
  RashiElementKey,
} from '../../lib/monthlyCosmicTrend';
import { KundaliData } from '../../lib/vedicKundali';
import { QualityLevel } from '../../lib/vedicPanchang';
import { WorkspaceTabId } from '../../types/navigation';

export interface MonthlyCosmicTrendCardProps {
  selectedDate: Date;
  city: CityLocation;
  kundali?: KundaliData;
  languageMode: AppLanguageMode;
  onShiftDate: (deltaDays: number) => void;
  onNavigate?: (tab: WorkspaceTabId) => void;
  onOpenShareStudio?: () => void;
  className?: string;
}

type TrendDisplayMode = 'chart' | 'matrix';

const ELEMENT_SPAN_CLASSES: Record<RashiElementKey, string> = {
  fire: 'bg-amber-500/12 dark:bg-amber-500/18 border-amber-400/45 dark:border-amber-500/40 text-amber-950 dark:text-amber-100',
  earth:
    'bg-emerald-500/12 dark:bg-emerald-500/18 border-emerald-400/45 dark:border-emerald-500/40 text-emerald-950 dark:text-emerald-100',
  air: 'bg-sky-500/12 dark:bg-sky-500/18 border-sky-400/45 dark:border-sky-500/40 text-sky-950 dark:text-sky-100',
  water:
    'bg-indigo-500/12 dark:bg-indigo-500/18 border-indigo-400/45 dark:border-indigo-500/40 text-indigo-950 dark:text-indigo-100',
};

const QUALITY_BAR_CLASS: Record<QualityLevel, string> = {
  'ati-shubh': 'bg-emerald-500 dark:bg-emerald-400',
  shubh: 'bg-teal-500 dark:bg-teal-400',
  samanya: 'bg-slate-400 dark:bg-slate-500',
  ashubh: 'bg-rose-500 dark:bg-rose-400',
};

const QUALITY_TEXT_CLASS: Record<QualityLevel, string> = {
  'ati-shubh': 'text-emerald-700 dark:text-emerald-300',
  shubh: 'text-teal-700 dark:text-teal-300',
  samanya: 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
  ashubh: 'text-rose-700 dark:text-rose-300',
};

function getQualityLabel(q: QualityLevel, isEn: boolean): string {
  switch (q) {
    case 'ati-shubh':
      return isEn ? 'Highly Auspicious' : 'अति शुभ';
    case 'shubh':
      return isEn ? 'Auspicious' : 'शुभ';
    case 'samanya':
      return isEn ? 'Balanced' : 'सामान्य';
    case 'ashubh':
      return isEn ? 'Mindful Caution' : 'सावधानी (रिक्ता/तीक्ष्ण)';
  }
}

function diffWholeDays(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12, 0, 0, 0).getTime();
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate(), 12, 0, 0, 0).getTime();
  return Math.round((b - a) / 86400000);
}

export const MonthlyCosmicTrendCard: React.FC<MonthlyCosmicTrendCardProps> = ({
  selectedDate,
  city,
  kundali,
  languageMode,
  onShiftDate,
  onNavigate,
  onOpenShareStudio,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [windowMode, setWindowMode] = useState<CosmicTrendWindowMode>('forward30');
  const [displayMode, setDisplayMode] = useState<TrendDisplayMode>('chart');

  const anchorDateKey = `${selectedDate.getFullYear()}-${selectedDate.getMonth()}-${selectedDate.getDate()}`;
  const natalMoonIdx = kundali?.planets.find((p) => p.key === 'moon')?.rashiIndex ?? -1;

  const trend = useMemo(
    () => buildMonthlyCosmicTrend(selectedDate, city, kundali, windowMode, 30),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [anchorDateKey, city.id, natalMoonIdx, windowMode]
  );

  const [inspectedIdx, setInspectedIdx] = useState<number>(trend.selectedDayIndex);

  useEffect(() => {
    setInspectedIdx(trend.selectedDayIndex);
  }, [trend.selectedDayIndex, anchorDateKey, windowMode]);

  const inspectedDay: MonthlyCosmicDayPoint =
    trend.days[inspectedIdx] ?? trend.days[trend.selectedDayIndex] ?? trend.days[0];

  // Build SVG path geometry across 30 aligned columns (viewBox 900 x 132)
  const svgGeometry = useMemo(() => {
    const W = 900;
    const H = 132;
    const topPad = 18;
    const bottomY = 114;
    const plotH = bottomY - topPad;
    const n = trend.days.length;

    const coords = trend.days.map((d, idx) => {
      const x = ((idx + 0.5) / n) * W;
      const y = bottomY - (d.moonIllumination / 100) * plotH;
      return { x, y, day: d };
    });

    const lineD = coords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const areaD =
      coords.length > 0
        ? `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${bottomY} L ${coords[0].x.toFixed(1)} ${bottomY} Z`
        : '';

    return { W, H, topPad, bottomY, coords, lineD, areaD };
  }, [trend.days]);

  const inspectedCoord = svgGeometry.coords[inspectedDay.dayIndex] ?? svgGeometry.coords[0];
  const deltaFromSelected = diffWholeDays(selectedDate, inspectedDay.date);

  const nextPurnima = trend.purnimaDays[0] ?? null;
  const nextAmavasya = trend.amavasyaDays[0] ?? null;
  const nextEkadashi = trend.ekadashiDays[0] ?? null;
  const nextSankranti = trend.sankrantiDays[0] ?? null;

  return (
    <article
      aria-label={isEn ? 'Monthly Cosmic Trend' : 'मासिक ब्रह्मांडीय प्रवृत्ति'}
      className={`rounded-2xl border border-sky-300/80 dark:border-sky-800/70 bg-gradient-to-br from-sky-500/10 via-white to-indigo-500/10 dark:from-sky-950/40 dark:via-dark-surface-container-low dark:to-indigo-950/35 p-3.5 sm:p-4 shadow-sm flex flex-col gap-3 ${className}`}
    >
      {/* Header Row */}
      <header className="flex flex-col gap-2 pb-2.5 border-b border-sky-200/70 dark:border-sky-800/60">
        <div className="flex items-start gap-2.5">
          <span
            className="w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-600 via-indigo-600 to-amber-500 text-white flex items-center justify-center shadow-sm shadow-sky-500/25 shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">calendar_month</span>
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-sky-900/80 dark:text-sky-200/90">
              <span className="font-semibold text-sky-700 dark:text-sky-300">
                {isEn ? 'Monthly Cosmic Trend' : 'मासिक ब्रह्मांडीय प्रवृत्ति'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {isEn ? trend.rangeLabelEn : trend.rangeLabelHi}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {trend.rashiChangeCount}{' '}
                {isEn ? 'Moon Shifts' : 'चन्द्र राशि परिवर्तन'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {trend.nakshatraChangeCount}{' '}
                {isEn ? 'Nakshatra' : 'नक्षत्र परिवर्तन'}
              </span>
            </div>

            <h2 className="font-headline text-base sm:text-lg font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn
                ? '30-Day Tithi, Rashi & Nakshatra Horizon'
                : '३०-दिवसीय तिथि, राशि व नक्षत्र गोचर क्षितिज'}
            </h2>
          </div>
        </div>

        {/* Segmented Horizon & View Switchers */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="tablist"
            aria-label={isEn ? '30-Day Window Range' : '३०-दिवसीय अवधि'}
            className="inline-flex p-0.5 rounded-lg border border-sky-200/80 dark:border-sky-800/70 bg-sky-100/60 dark:bg-sky-950/60 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={windowMode === 'forward30'}
              onClick={() => setWindowMode('forward30')}
              className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap transition-colors ${
                windowMode === 'forward30'
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'text-sky-800 dark:text-sky-200 hover:text-sky-950 dark:hover:text-white'
              }`}
            >
              {isEn ? 'Next 30 Days' : 'आगामी ३० दिन'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={windowMode === 'centered30'}
              onClick={() => setWindowMode('centered30')}
              className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap transition-colors ${
                windowMode === 'centered30'
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'text-sky-800 dark:text-sky-200 hover:text-sky-950 dark:hover:text-white'
              }`}
            >
              {isEn ? '±15 Days' : '±१५ दिन संदर्भ'}
            </button>
          </div>

          <div
            role="tablist"
            aria-label={isEn ? 'Visualization Format' : 'प्रदर्शन प्रकार'}
            className="inline-flex p-0.5 rounded-lg border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-100/60 dark:bg-indigo-950/60 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={displayMode === 'chart'}
              onClick={() => setDisplayMode('chart')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold whitespace-nowrap transition-colors ${
                displayMode === 'chart'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-indigo-800 dark:text-indigo-200 hover:text-indigo-950 dark:hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                ssid_chart
              </span>
              <span>{isEn ? 'Trend Chart' : 'प्रवृत्ति ग्राफ़'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={displayMode === 'matrix'}
              onClick={() => setDisplayMode('matrix')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold whitespace-nowrap transition-colors ${
                displayMode === 'matrix'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-indigo-800 dark:text-indigo-200 hover:text-indigo-950 dark:hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                grid_view
              </span>
              <span>{isEn ? '30-Day Grid' : '३०-दिवसीय ग्रिड'}</span>
            </button>
          </div>

          {onOpenShareStudio && (
            <button
              type="button"
              onClick={onOpenShareStudio}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-300 dark:border-sky-700 bg-white/80 dark:bg-dark-surface-container text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                auto_awesome_mosaic
              </span>
              <span>{isEn ? 'Share' : 'शेयर कार्ड'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Key 30-Day Anchors Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pb-2.5 border-b border-sky-200/60 dark:border-sky-800/50">
        <button
          type="button"
          onClick={() => nextPurnima && setInspectedIdx(nextPurnima.dayIndex)}
          disabled={!nextPurnima}
          className="text-left px-2.5 py-1.5 rounded-lg border border-amber-300/80 dark:border-amber-700/70 bg-amber-500/10 dark:bg-amber-950/35 hover:border-amber-500 transition-colors disabled:opacity-60"
        >
          <span className="block text-[10px] font-semibold text-amber-900 dark:text-amber-300">
            {isEn ? 'Full Moon (Purnima)' : 'पूर्णिमा (पूर्ण चन्द्र)'}
          </span>
          <strong className="font-mono tabular-nums text-xs font-bold text-amber-800 dark:text-amber-200 mt-0.5 block truncate">
            {nextPurnima
              ? isEn
                ? `${nextPurnima.dateLabelEn} · ${nextPurnima.chandraRashiEn}`
                : `${nextPurnima.dateLabelHi} · ${nextPurnima.chandraRashiHi}`
              : isEn
                ? 'Outside 30d span'
                : '३० दिन से परे'}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => nextAmavasya && setInspectedIdx(nextAmavasya.dayIndex)}
          disabled={!nextAmavasya}
          className="text-left px-2.5 py-1.5 rounded-lg border border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-500/10 dark:bg-indigo-950/35 hover:border-indigo-500 transition-colors disabled:opacity-60"
        >
          <span className="block text-[10px] font-semibold text-indigo-900 dark:text-indigo-300">
            {isEn ? 'New Moon (Amavasya)' : 'अमावस्या (नव चन्द्र)'}
          </span>
          <strong className="font-mono tabular-nums text-xs font-bold text-indigo-800 dark:text-indigo-200 mt-0.5 block truncate">
            {nextAmavasya
              ? isEn
                ? `${nextAmavasya.dateLabelEn} · ${nextAmavasya.chandraRashiEn}`
                : `${nextAmavasya.dateLabelHi} · ${nextAmavasya.chandraRashiHi}`
              : isEn
                ? 'Outside 30d span'
                : '३० दिन से परे'}
          </strong>
        </button>

        <button
          type="button"
          onClick={() =>
            nextEkadashi
              ? setInspectedIdx(nextEkadashi.dayIndex)
              : nextSankranti && setInspectedIdx(nextSankranti.dayIndex)
          }
          className="text-left px-2.5 py-1.5 rounded-lg border border-emerald-300/80 dark:border-emerald-700/70 bg-emerald-500/10 dark:bg-emerald-950/35 hover:border-emerald-500 transition-colors"
        >
          <span className="block text-[10px] font-semibold text-emerald-900 dark:text-emerald-300 truncate">
            {nextSankranti
              ? isEn
                ? 'Sankranti & Ekadashi'
                : 'सूर्य संक्रांति व एकादशी'
              : isEn
                ? 'Ekadashi Vrat'
                : 'आगामी एकादशी व्रत'}
          </span>
          <strong className="font-mono tabular-nums text-xs font-bold text-emerald-800 dark:text-emerald-200 mt-0.5 block truncate">
            {nextSankranti
              ? isEn
                ? `${nextSankranti.dateLabelEn} · ${nextSankranti.suryaRashiEn}`
                : `${nextSankranti.dateLabelHi} · ${nextSankranti.suryaRashiHi}`
              : nextEkadashi
                ? isEn
                  ? `${nextEkadashi.dateLabelEn} (${trend.ekadashiDays.length}x)`
                  : `${nextEkadashi.dateLabelHi} (${trend.ekadashiDays.length} बार)`
                : '—'}
          </strong>
        </button>

        <div className="px-2.5 py-1.5 rounded-lg border border-sky-300/80 dark:border-sky-700/70 bg-sky-500/10 dark:bg-sky-950/35">
          <span className="block text-[10px] font-semibold text-sky-900 dark:text-sky-300 truncate">
            {trend.hasNatalMoon
              ? isEn
                ? `Chandrabala (${trend.natalMoonRashiHi})`
                : `चन्द्रबल अनुकूल (${trend.natalMoonRashiHi})`
              : isEn
                ? 'Shubh Panchang Days'
                : 'शुभ पंचांग दिवस'}
          </span>
          <strong className="font-mono tabular-nums text-xs font-bold text-sky-800 dark:text-sky-200 mt-0.5 block">
            {trend.hasNatalMoon
              ? `${trend.favorableChandrabalaCount} / 30 ${isEn ? 'days' : 'दिन'}`
              : `${trend.auspiciousDaysCount} / 30 ${isEn ? 'days' : 'दिन'}`}
          </strong>
        </div>
      </div>

      <PlainMeaning reading={trend.plain} />

      {/* Main Visualization Zone */}
      {displayMode === 'chart' ? (
        <div className="flex flex-col gap-3">
          {/* Legend Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-3 h-0.5 bg-amber-600 dark:bg-amber-400 inline-block" />
                <span>{isEn ? 'Lunar Illumination (0–100%)' : 'चन्द्र कला प्रकाश (०–१००%)'}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <span>○ {isEn ? 'Purnima' : 'पूर्णिमा'}</span>
                <span>● {isEn ? 'Amavasya' : 'अमावस्या'}</span>
                <span>◈ {isEn ? 'Ekadashi' : 'एकादशी'}</span>
                {trend.hasNatalMoon && <span>★ {isEn ? 'Strong Moon' : 'शुभ चन्द्रबल'}</span>}
              </span>
            </div>
            <span className="font-medium">
              {isEn ? 'Hover or click any day to inspect' : 'विवरण देखने हेतु किसी भी दिन पर क्लिक करें'}
            </span>
          </div>

          <div className="sm:hidden flex items-center justify-end gap-1 text-[10px] font-medium text-sky-700 dark:text-sky-300">
            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">swipe</span>
            <span>{isEn ? 'Swipe 30-day timeline horizontally' : '३०-दिवसीय रेखा देखने हेतु दाएँ-बाएँ खिसकाएँ'}</span>
          </div>

          {/* Synchronized 30-Day Multi-Track Canvas (scroll-safe on small screens) */}
          <div
            tabIndex={0}
            aria-label={
              isEn
                ? '30-day lunar horizon track. Use left and right arrow keys to inspect each day.'
                : '३०-दिवसीय चन्द्र क्षितिज। दिन बदलने हेतु बाएँ-दाएँ तीर कुंजी दबाएँ।'
            }
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                setInspectedIdx((i) => Math.min(trend.days.length - 1, i + 1));
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setInspectedIdx((i) => Math.max(0, i - 1));
              } else if (e.key === 'Home') {
                e.preventDefault();
                setInspectedIdx(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                setInspectedIdx(trend.days.length - 1);
              }
            }}
            className="overflow-x-auto pb-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary overscroll-x-contain"
          >
            <div className="min-w-[780px] flex flex-col gap-2 select-none">
              {/* Row 1: 30-Day Date Ruler */}
              <div className="grid grid-cols-[96px_1fr] items-center gap-2">
                <span className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Date' : 'दिनांक'}
                </span>
                <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-0">
                  {trend.days.map((d) => {
                    const isInspected = d.dayIndex === inspectedDay.dayIndex;
                    const showMonthLabel = d.dayIndex === 0 || d.dayNum === 1;
                    return (
                      <button
                        key={d.dateKey}
                        type="button"
                        onMouseEnter={() => setInspectedIdx(d.dayIndex)}
                        onFocus={() => setInspectedIdx(d.dayIndex)}
                        onClick={() => setInspectedIdx(d.dayIndex)}
                        title={isEn ? d.dateLabelEn : d.dateLabelHi}
                        className={`min-w-0 min-h-0 flex flex-col items-center justify-center py-1 rounded text-[10px] font-mono tabular-nums transition-colors ${
                          isInspected
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-bold'
                            : d.isSelectedDate
                              ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                        }`}
                      >
                        <span className="leading-none text-[10px] opacity-80">
                          {showMonthLabel ? (isEn ? d.monthShortEn : d.monthShortHi) : (isEn ? d.weekdayShortEn[0] : d.weekdayShortHi[0])}
                        </span>
                        <span className="leading-tight mt-0.5">{d.dayNum}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 2: Lunar Illumination & Tithi Wave SVG */}
              <div className="grid grid-cols-[96px_1fr] items-stretch gap-2">
                <div className="flex flex-col justify-between py-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Lunar Curve' : 'चन्द्र कला'}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums">100%</span>
                  <span className="font-mono text-[10px] tabular-nums">50%</span>
                  <span className="font-mono text-[10px] tabular-nums">0%</span>
                </div>

                <div className="rounded-xl border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 overflow-hidden relative">
                  <svg
                    viewBox={`0 0 ${svgGeometry.W} ${svgGeometry.H}`}
                    preserveAspectRatio="none"
                    className="w-full h-[108px] block cursor-crosshair"
                    role="img"
                    aria-label={
                      isEn
                        ? '30-day lunar illumination and Tithi phase chart'
                        : '३०-दिवसीय चन्द्र कला व तिथि ग्राफ़'
                    }
                  >
                    <defs>
                      <linearGradient id="astropiMonthlyLunarFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#d97706" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#d97706" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Reference Gridlines (100%, 50%, 0%) */}
                    <line
                      x1="0"
                      y1={svgGeometry.topPad}
                      x2={svgGeometry.W}
                      y2={svgGeometry.topPad}
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="3 4"
                    />
                    <line
                      x1="0"
                      y1={(svgGeometry.topPad + svgGeometry.bottomY) / 2}
                      x2={svgGeometry.W}
                      y2={(svgGeometry.topPad + svgGeometry.bottomY) / 2}
                      stroke="currentColor"
                      strokeOpacity="0.1"
                      strokeDasharray="3 4"
                    />
                    <line
                      x1="0"
                      y1={svgGeometry.bottomY}
                      x2={svgGeometry.W}
                      y2={svgGeometry.bottomY}
                      stroke="currentColor"
                      strokeOpacity="0.14"
                    />

                    {/* Selected Anchor Vertical Marker */}
                    {svgGeometry.coords[trend.selectedDayIndex] && (
                      <line
                        x1={svgGeometry.coords[trend.selectedDayIndex].x}
                        y1={4}
                        x2={svgGeometry.coords[trend.selectedDayIndex].x}
                        y2={svgGeometry.H - 4}
                        stroke="#f59e0b"
                        strokeOpacity="0.45"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* Area & Primary Curve */}
                    <path d={svgGeometry.areaD} fill="url(#astropiMonthlyLunarFill)" />
                    <path
                      d={svgGeometry.lineD}
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />

                    {/* Inspected Day Crosshair */}
                    {inspectedCoord && (
                      <line
                        x1={inspectedCoord.x}
                        y1={0}
                        x2={inspectedCoord.x}
                        y2={svgGeometry.H}
                        stroke="#4f46e5"
                        strokeWidth="1.5"
                        strokeOpacity="0.65"
                      />
                    )}

                    {/* Milestones + Daily Dots + Interactive Hit Rects */}
                    {svgGeometry.coords.map((pt) => {
                      const isInspected = pt.day.dayIndex === inspectedDay.dayIndex;
                      const isMilestone =
                        pt.day.isPurnima ||
                        pt.day.isAmavasya ||
                        pt.day.isEkadashi ||
                        pt.day.isSuryaSankranti;
                      const colWidth = svgGeometry.W / trend.days.length;
                      const rectX = pt.day.dayIndex * colWidth;

                      return (
                        <g key={pt.day.dateKey}>
                          {isMilestone && (
                            <text
                              x={pt.x}
                              y={Math.max(12, pt.y - 8)}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="700"
                              fill={
                                pt.day.isPurnima
                                  ? '#d97706'
                                  : pt.day.isAmavasya
                                    ? '#6366f1'
                                    : '#059669'
                              }
                            >
                              {pt.day.isPurnima
                                ? '○'
                                : pt.day.isAmavasya
                                  ? '●'
                                  : pt.day.isEkadashi
                                    ? '◈'
                                    : '☀'}
                            </text>
                          )}

                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isInspected ? 4.8 : isMilestone ? 3.5 : 2.1}
                            fill={
                              isInspected
                                ? '#4f46e5'
                                : pt.day.isShukla
                                  ? '#d97706'
                                  : '#6366f1'
                            }
                            stroke={isInspected ? '#ffffff' : 'none'}
                            strokeWidth={isInspected ? 1.5 : 0}
                          />

                          <rect
                            x={rectX}
                            y={0}
                            width={colWidth}
                            height={svgGeometry.H}
                            fill="transparent"
                            onMouseEnter={() => setInspectedIdx(pt.day.dayIndex)}
                            onClick={() => setInspectedIdx(pt.day.dayIndex)}
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Row 3: Tithi 30-Day Strip */}
              <div className="grid grid-cols-[96px_1fr] items-center gap-2">
                <span className="text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Tithi' : 'तिथि क्रम'}
                </span>
                <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-0.5">
                  {trend.days.map((d) => {
                    const isInspected = d.dayIndex === inspectedDay.dayIndex;
                    return (
                      <button
                        key={`t-${d.dateKey}`}
                        type="button"
                        onMouseEnter={() => setInspectedIdx(d.dayIndex)}
                        onClick={() => setInspectedIdx(d.dayIndex)}
                        title={`${isEn ? d.tithiNameEn : d.tithiNameHi} · ${getQualityLabel(d.tithiQuality, isEn)}`}
                        className={`min-w-0 min-h-0 flex flex-col items-center justify-between py-1 rounded border text-[10px] font-mono tabular-nums transition-colors ${
                          isInspected
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 dark:bg-dark-primary/20 font-bold text-light-on-surface dark:text-dark-on-surface'
                            : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/50'
                        }`}
                      >
                        <span
                          className={`w-full h-1 rounded-t-sm ${QUALITY_BAR_CLASS[d.tithiQuality]}`}
                          aria-hidden="true"
                        />
                        <span className="mt-0.5 leading-none">
                          {d.isPurnima ? 'P' : d.isAmavasya ? 'A' : d.tithiDayInPaksha}
                        </span>
                        <span className="text-[10px] opacity-75 leading-none mt-0.5">
                          {d.isShukla ? (isEn ? 'S' : 'शु') : isEn ? 'K' : 'कृ'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Chandra Rashi (Moon Sign) Contiguous Swimlane */}
              <div className="grid grid-cols-[96px_1fr] items-center gap-2">
                <span className="text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Moon Rashi' : 'चन्द्र राशि'}
                </span>
                <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-0.5">
                  {trend.rashiSpans.map((span) => {
                    const containsInspected =
                      inspectedDay.dayIndex >= span.startIndex &&
                      inspectedDay.dayIndex <= span.endIndex;
                    return (
                      <button
                        key={span.id}
                        type="button"
                        style={{ gridColumn: `span ${span.spanDays} / span ${span.spanDays}` }}
                        onClick={() => setInspectedIdx(span.startIndex)}
                        title={`${isEn ? span.rashiEn : span.rashiHi} (${span.spanDays}d)`}
                        className={`min-w-0 min-h-0 h-8 px-1 rounded border flex items-center justify-center gap-1 text-[11px] font-semibold truncate transition-all ${
                          ELEMENT_SPAN_CLASSES[span.element]
                        } ${
                          containsInspected
                            ? 'ring-2 ring-light-primary dark:ring-dark-primary ring-offset-1 ring-offset-light-surface-container-lowest dark:ring-offset-dark-surface-container-low'
                            : 'opacity-90 hover:opacity-100'
                        } motion-reduce:transition-none`}
                      >
                        <span aria-hidden="true">{span.symbol}</span>
                        <span className="truncate">
                          {span.spanDays >= 2
                            ? isEn
                              ? span.rashiShortEn
                              : span.rashiHi
                            : ''}
                        </span>
                        {span.isChandrabalaFavorable && span.spanDays >= 2 && (
                          <span className="text-[10px]" aria-label={isEn ? 'Strong Moon' : 'शुभ चन्द्रबल'}>
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 5: Nakshatra Transition Cadence */}
              <div className="grid grid-cols-[96px_1fr] items-center gap-2">
                <span className="text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Nakshatra' : 'नक्षत्र'}
                </span>
                <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-0.5">
                  {trend.days.map((d) => {
                    const isInspected = d.dayIndex === inspectedDay.dayIndex;
                    return (
                      <button
                        key={`n-${d.dateKey}`}
                        type="button"
                        onMouseEnter={() => setInspectedIdx(d.dayIndex)}
                        onClick={() => setInspectedIdx(d.dayIndex)}
                        title={`${isEn ? d.nakshatraNameEn : d.nakshatraNameHi} · ${
                          isEn ? d.nakshatraLordEn : d.nakshatraLordHi
                        }`}
                        className={`min-w-0 min-h-0 py-1.5 px-0.5 rounded border text-center transition-colors overflow-hidden ${
                          isInspected
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary/12 dark:bg-dark-primary/20 text-light-on-surface dark:text-dark-on-surface font-bold'
                            : d.isNakshatraChange
                              ? 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container/80 dark:bg-dark-surface-container/70 text-light-on-surface dark:text-dark-on-surface'
                              : 'border-dashed border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        <span className="block text-[10px] leading-tight truncate">
                          {isEn ? d.nakshatraShortEn : d.nakshatraShortHi}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* View Mode B: 30-Day Detailed Matrix Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
          {trend.days.map((d) => {
            const isInspected = d.dayIndex === inspectedDay.dayIndex;
            return (
              <button
                key={`mat-${d.dateKey}`}
                type="button"
                onClick={() => setInspectedIdx(d.dayIndex)}
                className={`text-left p-2.5 rounded-xl border transition-colors flex flex-col gap-1 ${
                  isInspected
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/15'
                    : d.isSelectedDate
                      ? 'border-amber-500/60 bg-amber-500/8 dark:bg-amber-500/12'
                      : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 hover:border-light-primary/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? d.dateLabelEn : d.dateLabelHi}
                  </span>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? d.weekdayShortEn : d.weekdayShortHi}
                  </span>
                </div>

                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {isEn ? d.tithiShortEn : d.tithiShortHi} · {d.chandraRashiSymbol}{' '}
                  {isEn ? d.chandraRashiShortEn : d.chandraRashiHi}
                </div>

                <div className="flex items-center justify-between gap-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="truncate">
                    {isEn ? d.nakshatraNameEn : d.nakshatraNameHi}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {Math.round(d.moonIllumination)}%
                  </span>
                </div>

                {d.specialTagHi && (
                  <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 truncate">
                    {isEn ? d.specialTagEn : d.specialTagHi}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Inspected Day Deep-Dive Footer Panel */}
      <section
        aria-label={isEn ? 'Selected Day Cosmic Breakdown' : 'चयनित दिवस का पंचांग विवरण'}
        className="rounded-xl border border-sky-300/70 dark:border-sky-800/70 bg-white/75 dark:bg-dark-surface-container/70 p-3 flex flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-200/60 dark:border-sky-800/50">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `${inspectedDay.dateLabelEn} · ${inspectedDay.weekdayShortEn}`
                : `${inspectedDay.dateLabelHi} · ${inspectedDay.weekdayHi}`}
            </span>
            <span aria-hidden="true" className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              ·
            </span>
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {inspectedDay.hinduMonthHi} · {isEn ? inspectedDay.pakshaEn : inspectedDay.pakshaHi}
            </span>
            {inspectedDay.specialTagHi && (
              <>
                <span aria-hidden="true" className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ·
                </span>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  {isEn ? inspectedDay.specialTagEn : inspectedDay.specialTagHi}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInspectedIdx((i) => Math.max(0, i - 1))}
              disabled={inspectedDay.dayIndex <= 0}
              aria-label={isEn ? 'Inspect previous day' : 'पिछला दिन देखें'}
              className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:border-light-primary disabled:opacity-40 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <button
              type="button"
              onClick={() => setInspectedIdx((i) => Math.min(trend.days.length - 1, i + 1))}
              disabled={inspectedDay.dayIndex >= trend.days.length - 1}
              aria-label={isEn ? 'Inspect next day' : 'अगला दिन देखें'}
              className="w-8 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:border-light-primary disabled:opacity-40 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
            {deltaFromSelected !== 0 ? (
              <button
                type="button"
                onClick={() => onShiftDate(deltaFromSelected)}
                className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-90 whitespace-nowrap transition-opacity"
              >
                <span>{isEn ? 'Switch Dashboard to Day' : 'डैशबोर्ड इस तिथि पर ले जाएँ'}</span>
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            ) : (
              onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('panchang')}
                  className="inline-flex items-center gap-1 px-3 h-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/8 dark:hover:bg-dark-primary/8 whitespace-nowrap transition-colors"
                >
                  <span>{isEn ? 'Full Day Panchang' : 'संपूर्ण पंचांग'}</span>
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    open_in_new
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {/* 3 Hairline-Separated Inspection Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 divide-y sm:divide-y-0 sm:divide-x divide-sky-200/60 dark:divide-sky-800/50 text-xs">
          {/* Column 1: Tithi & Lunar Illumination */}
          <div className="flex flex-col gap-1 pt-2 md:pt-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Tithi & Illumination' : 'तिथि एवं चन्द्र कला'}
              </span>
              <span className={`font-semibold ${QUALITY_TEXT_CLASS[inspectedDay.tithiQuality]}`}>
                {getQualityLabel(inspectedDay.tithiQuality, isEn)}
              </span>
            </div>
            <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? inspectedDay.tithiNameEn : inspectedDay.tithiNameHi}
            </div>
            <div className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {Math.round(inspectedDay.moonIllumination)}% {isEn ? 'lit' : 'प्रकाश'}
              {inspectedDay.tithiEndFormatted
                ? ` · ${isEn ? 'Ends' : 'समाप्त'} ${inspectedDay.tithiEndFormatted}`
                : ''}
            </div>
          </div>

          {/* Column 2: Chandra & Surya Rashi */}
          <div className="flex flex-col gap-1 pt-3 md:pt-0 md:pl-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Moon & Sun Rashi' : 'चन्द्र व सूर्य राशि'}
              </span>
              {inspectedDay.chandrabalaHouse !== undefined && (
                <span
                  className={`font-semibold ${
                    inspectedDay.isChandrabalaFavorable
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {isEn
                    ? `Natal H${inspectedDay.chandrabalaHouse} · ${
                        inspectedDay.isChandrabalaFavorable ? 'Favorable' : 'Gentle'
                      }`
                    : `जन्म से ${inspectedDay.chandrabalaHouse}वाँ · ${
                        inspectedDay.isChandrabalaFavorable ? 'चन्द्रबल शुभ' : 'संयम'
                      }`}
                </span>
              )}
            </div>
            <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {inspectedDay.chandraRashiSymbol}{' '}
              {isEn
                ? `${inspectedDay.chandraRashiEn} Moon`
                : `${inspectedDay.chandraRashiHi} चन्द्र`}
              {inspectedDay.isRashiChange && (
                <span className="ml-1.5 text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                  ({isEn ? 'Ingress' : 'राशि प्रवेश'})
                </span>
              )}
            </div>
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `${inspectedDay.rashiElementEn} Element · Sun in ${inspectedDay.suryaRashiEn}`
                : `${inspectedDay.rashiElementHi} तत्व · सूर्य ${inspectedDay.suryaRashiHi} में`}
            </div>
          </div>

          {/* Column 3: Nakshatra & Yoga */}
          <div className="flex flex-col gap-1 pt-3 md:pt-0 md:pl-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Nakshatra & Yoga' : 'नक्षत्र एवं योग'}
              </span>
              <span className={`font-semibold ${QUALITY_TEXT_CLASS[inspectedDay.nakshatraQuality]}`}>
                {isEn ? inspectedDay.nakshatraLordEn : `${inspectedDay.nakshatraLordHi} स्वामी`}
              </span>
            </div>
            <div className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? inspectedDay.nakshatraNameEn : inspectedDay.nakshatraNameHi} ·{' '}
              <span className="font-medium text-xs">{inspectedDay.yogaNameHi}</span>
            </div>
            <div className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {inspectedDay.nakshatraEndFormatted
                ? `${isEn ? 'Ends' : 'समाप्त'} ${inspectedDay.nakshatraEndFormatted} · `
                : ''}
              {isEn ? 'Sun' : 'सूर्य'} {inspectedDay.sunriseFormatted}–{inspectedDay.sunsetFormatted}
            </div>
          </div>
        </div>
      </section>
    </article>
  );
};
