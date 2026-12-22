import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Clock, Sparkles, ChevronDown, ChevronUp, Sun, Moon, Info, Compass } from 'lucide-react';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { calculateVedicGhatiClock, VedicMuhurat30Item } from '../../lib/vedicGhatiClock';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';

interface VedicGhatiClockCardProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  className?: string;
  onSelectTime?: (minutes: number) => void;
}

const QUALITY_COLOR_MAP: Record<string, { bg: string; text: string; border: string; pill: string }> = {
  'ati-shubh': {
    bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-300/80 dark:border-emerald-500/40',
    pill: 'bg-emerald-600 text-white shadow-emerald-500/25',
  },
  shubh: {
    bg: 'bg-teal-500/10 dark:bg-teal-500/20',
    text: 'text-teal-700 dark:text-teal-300',
    border: 'border-teal-300/80 dark:border-teal-500/40',
    pill: 'bg-teal-600 text-white shadow-teal-500/25',
  },
  samanya: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/20',
    text: 'text-amber-800 dark:text-amber-300',
    border: 'border-amber-300/80 dark:border-amber-500/40',
    pill: 'bg-amber-600 text-white shadow-amber-500/25',
  },
  ashubh: {
    bg: 'bg-rose-500/10 dark:bg-rose-500/20',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-300/80 dark:border-rose-500/40',
    pill: 'bg-rose-600 text-white shadow-rose-500/25',
  },
};

export const VedicGhatiClockCard: React.FC<VedicGhatiClockCardProps> = ({
  panchang,
  nowMinutes,
  languageMode,
  className,
  onSelectTime,
}) => {
  const isEn = languageMode === 'en';
  const prefersReducedMotion = useReducedMotion();
  const [showAllMuhurats, setShowAllMuhurats] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'day' | 'night' | 'shubh'>('all');

  const ghatiState = useMemo(
    () => calculateVedicGhatiClock(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const activeQual = QUALITY_COLOR_MAP[ghatiState.activeMuhurat.quality] || QUALITY_COLOR_MAP.samanya;

  const filteredMuhurats = useMemo(() => {
    return ghatiState.allMuhurats.filter((m) => {
      if (filterType === 'day') return m.isDay;
      if (filterType === 'night') return !m.isDay;
      if (filterType === 'shubh') return m.quality === 'ati-shubh' || m.quality === 'shubh';
      return true;
    });
  }, [ghatiState.allMuhurats, filterType]);

  return (
    <article
      className={cn(
        'rounded-2xl border border-amber-200/90 dark:border-amber-500/30 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/50 dark:from-[#141829] dark:via-[#111424] dark:to-[#1a1c30] p-4 sm:p-5 shadow-xs transition-shadow hover:shadow-md relative overflow-hidden',
        className
      )}
      aria-label={isEn ? 'Vedic Ghati-Pal Clock and 30 Muhurats' : 'वैदिक घटी-पल काल एवं ३० मुहूर्त'}
    >
      {/* Background Decorative Solar/Lunar Radial Glow */}
      <div
        className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-gradient-to-br from-amber-400/15 via-orange-500/10 to-transparent blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Top Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-amber-200/60 dark:border-amber-500/20 relative z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-xs">
            <Clock className="w-4 h-4 animate-spin-slow motion-reduce:animate-none" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
              <span>{isEn ? 'Vedic Ghati-Pal & Ishta Kaal' : 'वैदिक घटी-पल एवं इष्ट काल'}</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 uppercase tracking-wider font-mono">
                {isEn ? '60 Ghati Cycle' : '६० घटी चक्र'}
              </span>
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `1 Ghati = 24 Mins · 1 Pal = 24 Secs · ${ghatiState.praharNameEn}`
                : `१ घटी = २४ मिनट · १ पल = २४ सेकंड · ${ghatiState.praharNameHi}`}
            </p>
          </div>
        </div>

        {/* Live Modern Clock Reference */}
        <div className="flex items-center gap-2 text-xs tabular-nums font-mono font-bold px-2.5 py-1 rounded-xl bg-white/80 dark:bg-dark-surface-container/80 border border-amber-200/60 dark:border-amber-500/20">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
          <span className="text-light-on-surface dark:text-dark-on-surface">
            {formatTimeShortHi(nowMinutes)}
          </span>
          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-sans font-normal">
            ({isEn ? 'Device Time' : 'वर्तमान समय'})
          </span>
        </div>
      </div>

      {/* Main Clock Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 my-4 relative z-10">
        {/* Left: Ishta Kaal Digital Meter (7 cols) */}
        <div className="sm:col-span-7 rounded-xl border border-amber-200/70 dark:border-amber-500/25 bg-white/90 dark:bg-[#161a2e] p-3.5 flex flex-col justify-between gap-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              {isEn ? 'Ishta Kaal (Elapsed since Sunrise)' : 'इष्ट काल (सूर्योदय से बीता काल)'}
            </span>
            <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
              {ghatiState.ishtaTotalDecimalGhati.toFixed(2)} {isEn ? 'Ghatis' : 'घटी'}
            </span>
          </div>

          {/* Large Numerals for Ghati, Pal, Vipala */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-300/50 dark:border-amber-500/30 py-2 px-1">
              <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-amber-950 dark:text-amber-100">
                {ghatiState.ishtaGhati}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {isEn ? 'Ghati (घटी)' : 'घटी'}
              </div>
              <div className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {ghatiState.ishtaGhati * 24} {isEn ? 'min' : 'मि.'}
              </div>
            </div>

            <div className="rounded-xl bg-orange-500/10 dark:bg-orange-500/15 border border-orange-300/50 dark:border-orange-500/30 py-2 px-1">
              <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-orange-950 dark:text-orange-100">
                {ghatiState.ishtaPala}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-800 dark:text-orange-300">
                {isEn ? 'Pal (पल)' : 'पल'}
              </div>
              <div className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {(ghatiState.ishtaPala * 24) / 60} {isEn ? 'min' : 'मि.'}
              </div>
            </div>

            <div className="rounded-xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-300/50 dark:border-rose-500/30 py-2 px-1">
              <div className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-rose-950 dark:text-rose-100">
                {ghatiState.ishtaVipala}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300">
                {isEn ? 'Vipala (विपल)' : 'विपल'}
              </div>
              <div className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {ghatiState.ishtaVipala * 0.4} {isEn ? 'sec' : 'से.'}
              </div>
            </div>
          </div>

          {/* Dina-Maan & Ratri-Maan Mini Footer */}
          <div className="pt-2 border-t border-amber-200/50 dark:border-dark-outline-variant/40 flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
            <span className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Sun className="w-3 h-3 text-amber-500" />
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Dina-Maan:' : 'दिनमान:'}
              </strong>{' '}
              {ghatiState.dinamaanGhati} घटी {ghatiState.dinamaanPala} पल
            </span>
            <span className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Moon className="w-3 h-3 text-indigo-400" />
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Ratri-Maan:' : 'रात्रिमान:'}
              </strong>{' '}
              {ghatiState.ratrimaanGhati} घटी {ghatiState.ratrimaanPala} पल
            </span>
          </div>
        </div>

        {/* Right: Active Muhurat (1 of 30) (5 cols) */}
        <div
          className={cn(
            'sm:col-span-5 rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 shadow-2xs',
            activeQual.bg,
            activeQual.border
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? `Muhurat #${ghatiState.activeMuhurat.index}/30` : `मुहूर्त #${ghatiState.activeMuhurat.index}/३०`}
                </span>
                <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs', activeQual.pill)}>
                  {isEn ? ghatiState.activeMuhurat.qualityLabelEn : ghatiState.activeMuhurat.qualityLabelHi}
                </span>
              </div>
              <h4 className="text-base sm:text-lg font-black text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {isEn ? ghatiState.activeMuhurat.nameEn : ghatiState.activeMuhurat.nameHi}
              </h4>
            </div>

            <div className="text-right text-[11px] font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface">
              {formatTimeShortHi(ghatiState.activeMuhurat.startMinutes)} –{' '}
              {formatTimeShortHi(ghatiState.activeMuhurat.endMinutes)}
            </div>
          </div>

          {/* Deity and Guidance */}
          <div className="text-xs space-y-1">
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Presiding Deity:' : 'अधिष्ठाता देव:'}
              </strong>{' '}
              {isEn ? ghatiState.activeMuhurat.deityEn : ghatiState.activeMuhurat.deityHi}
            </div>
            <p className="text-[11px] leading-relaxed text-light-on-surface dark:text-dark-on-surface line-clamp-2">
              {isEn ? ghatiState.activeMuhurat.guidanceEn : ghatiState.activeMuhurat.guidanceHi}
            </p>
            <PlainMeaning reading={ghatiState.activeMuhurat.plain} />
          </div>

          {/* Progress Bar & Countdown */}
          <div>
            <div className="flex items-center justify-between text-[10px] font-mono font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              <span>{isEn ? 'Window Progress' : 'मुहूर्त प्रगति'}</span>
              <span>
                {ghatiState.remainingMinutesInMuhurat > 0
                  ? isEn
                    ? `${ghatiState.remainingMinutesInMuhurat}m remaining`
                    : `${ghatiState.remainingMinutesInMuhurat} मिनट शेष`
                  : isEn
                  ? 'Completing'
                  : 'समाप्ति'}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <motion.div
                className={cn('h-full rounded-full', activeQual.pill)}
                style={{ width: `${ghatiState.progressPercentInMuhurat}%` }}
                initial={prefersReducedMotion ? false : { width: 0 }}
                animate={{ width: `${ghatiState.progressPercentInMuhurat}%` }}
                transition={{ duration: 0.6 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Button for Full 30-Muhurat Table */}
      <div className="flex items-center justify-between pt-1 relative z-10">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setShowAllMuhurats((prev) => !prev);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-200 transition-colors cursor-pointer py-1"
        >
          <span>
            {showAllMuhurats
              ? isEn
                ? 'Hide 30 Vedic Muhurats Schedule'
                : '३० वैदिक मुहूर्त तालिका छुपाएँ'
              : isEn
              ? 'View Full Schedule of All 30 Vedic Muhurats'
              : 'समस्त ३० वैदिक मुहूर्त तालिका देखें'}
          </span>
          {showAllMuhurats ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {ghatiState.nextMuhurat && (
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline">
            {isEn ? 'Next:' : 'अगला:'}{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {isEn ? ghatiState.nextMuhurat.nameEn : ghatiState.nextMuhurat.nameHi}
            </strong>{' '}
            ({formatTimeShortHi(ghatiState.nextMuhurat.startMinutes)})
          </span>
        )}
      </div>

      {/* Expandable 30 Muhurats Table */}
      {showAllMuhurats && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-3 pt-3 border-t border-amber-200/60 dark:border-amber-500/20 relative z-10"
        >
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto no-scrollbar py-0.5 overscroll-x-contain">
            <span className="text-[10px] uppercase tracking-wide font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
              {isEn ? 'Filter:' : 'फ़िल्टर:'}
            </span>
            {(
              [
                { id: 'all', en: 'All 30', hi: 'सभी ३०' },
                { id: 'day', en: '15 Day (दिवा)', hi: '१५ दिवा मुहूर्त' },
                { id: 'night', en: '15 Night (रात्रि)', hi: '१५ रात्रि मुहूर्त' },
                { id: 'shubh', en: 'Auspicious Only', hi: 'केवल शुभ / अति-शुभ' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setFilterType(f.id);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer',
                  filterType === f.id
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'bg-white/80 dark:bg-dark-surface-container border border-amber-200/60 dark:border-dark-outline-variant/40 text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/30'
                )}
              >
                {isEn ? f.en : f.hi}
              </button>
            ))}
          </div>

          {/* Table Container */}
          <div className="max-h-72 overflow-y-auto no-scrollbar rounded-xl border border-amber-200/70 dark:border-amber-500/20 bg-white/95 dark:bg-[#121526]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-amber-50/95 dark:bg-[#191d33] border-b border-amber-200/60 dark:border-dark-outline-variant/40 z-10 text-[10px] uppercase font-bold text-amber-950 dark:text-amber-200">
                <tr>
                  <th className="py-2 px-2.5">#</th>
                  <th className="py-2 px-2.5">{isEn ? 'Muhurat & Deity' : 'मुहूर्त व देवता'}</th>
                  <th className="py-2 px-2.5">{isEn ? 'Time Window' : 'समयावधि'}</th>
                  <th className="py-2 px-2.5">{isEn ? 'Quality' : 'गुण / प्रभाव'}</th>
                  <th className="py-2 px-2.5 hidden md:table-cell">{isEn ? 'Vedic Guidance' : 'मार्गदर्शन'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100 dark:divide-white/5">
                {filteredMuhurats.map((m) => {
                  const isActive = m.index === ghatiState.activeMuhurat.index;
                  const q = QUALITY_COLOR_MAP[m.quality];
                  return (
                    <tr
                      key={m.index}
                      className={cn(
                        'transition-colors',
                        isActive
                          ? 'bg-amber-100/70 dark:bg-amber-950/40 font-bold'
                          : 'hover:bg-amber-50/40 dark:hover:bg-white/2'
                      )}
                    >
                      <td className="py-2 px-2.5 font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isActive && <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 mr-1 animate-ping" />}
                        {m.index}
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? m.nameEn : m.nameHi}
                        </div>
                        <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? m.deityEn : m.deityHi}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 font-mono tabular-nums whitespace-nowrap text-[11px]">
                        {formatTimeShortHi(m.startMinutes)} – {formatTimeShortHi(m.endMinutes)}
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold inline-block', q.pill)}>
                          {isEn ? m.qualityLabelEn : m.qualityLabelHi}
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hidden md:table-cell">
                        {isEn ? m.guidanceEn : m.guidanceHi}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </article>
  );
};
