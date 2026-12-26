import React, { useMemo, useRef, useState, useCallback } from 'react';
import {
  PanchangData,
  QualityLevel,
  TimeWindow,
  formatTimeShortHi,
  inspectMomentOfDay,
} from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface DayRibbonTimelineProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onSelectTime?: (minutes: number) => void;
}

function format24h(minutes: number): string {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getQualityColor(quality: QualityLevel): {
  bg: string;
  activeBg: string;
  border: string;
  badgeBg: string;
  text: string;
  chipText: string;
} {
  switch (quality) {
    case 'ati-shubh':
    case 'shubh':
      return {
        bg: 'bg-emerald-500/20 hover:bg-emerald-500/30 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25',
        activeBg: 'bg-emerald-500/35 dark:bg-emerald-500/25',
        border: 'border-emerald-500/25 dark:border-emerald-500/20',
        badgeBg: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200',
        text: 'text-emerald-700 dark:text-emerald-300',
        chipText: 'text-emerald-800 dark:text-emerald-200',
      };
    case 'samanya':
      return {
        bg: 'bg-amber-400/15 hover:bg-amber-400/25 dark:bg-amber-400/10 dark:hover:bg-amber-400/20',
        activeBg: 'bg-amber-400/30 dark:bg-amber-400/20',
        border: 'border-amber-500/20 dark:border-amber-500/15',
        badgeBg: 'bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-200',
        text: 'text-amber-700 dark:text-amber-300',
        chipText: 'text-amber-800 dark:text-amber-200',
      };
    case 'ashubh':
      return {
        bg: 'bg-rose-500/18 hover:bg-rose-500/28 dark:bg-rose-500/12 dark:hover:bg-rose-500/22',
        activeBg: 'bg-rose-500/30 dark:bg-rose-500/22',
        border: 'border-rose-500/25 dark:border-rose-500/15',
        badgeBg: 'bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-200',
        text: 'text-rose-700 dark:text-rose-300',
        chipText: 'text-rose-800 dark:text-rose-200',
      };
  }
}

export const DayRibbonTimeline: React.FC<DayRibbonTimelineProps> = ({
  panchang,
  nowMinutes,
  languageMode,
  onSelectTime,
}) => {
  const isEn = languageMode === 'en';
  const [scrubMinutes, setScrubMinutes] = useState<number | null>(null);
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  const inspectedMinutes = scrubMinutes ?? nowMinutes;
  const isScrubbing = scrubMinutes !== null;

  const moment = useMemo(
    () => inspectMomentOfDay(panchang, inspectedMinutes),
    [panchang, inspectedMinutes]
  );

  // Combine day and night Choghadiyas into chronological order
  const allChoghadiyas = useMemo(() => {
    const chog = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
    const list = chog.length ? chog : [...panchang.shubhMuhurats, ...panchang.ashubhKaals];
    return list.sort((a, b) => a.startMinutes - b.startMinutes);
  }, [panchang]);
  const hasChog = panchang.dayChoghadiya.length > 0;

  // Major Special Kaals for overlay markers
  const rahuKaal = useMemo(
    () => panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal'),
    [panchang.ashubhKaals]
  );
  const abhijit = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'abhijit'),
    [panchang.shubhMuhurats]
  );
  const brahma = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'brahma'),
    [panchang.shubhMuhurats]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!ribbonRef.current) return;
    const rect = ribbonRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const fraction = x / rect.width;
    const mins = Math.round(fraction * 1440);
    setScrubMinutes(mins);
    onSelectTime?.(mins);
  }, [onSelectTime]);

  const handleResetToNow = () => {
    setScrubMinutes(null);
    onSelectTime?.(nowMinutes);
  };

  const needlePercent = useMemo(() => {
    return ((inspectedMinutes % 1440) / 1440) * 100;
  }, [inspectedMinutes]);

  const liveNowPercent = useMemo(() => {
    return ((nowMinutes % 1440) / 1440) * 100;
  }, [nowMinutes]);

  return (
    <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-4 md:p-5 shadow-sm space-y-4">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              linear_scale
            </span>
          </span>
          <div>
            <h3 className="font-headline font-semibold text-sm md:text-base text-light-on-surface dark:text-dark-on-surface">
              {isEn ? '24-Hour Muhurat Day Ribbon' : '24-घंटे मुहूर्त समय-रेखा'}
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Color-coded auspicious & inauspicious windows across the day'
                : 'दिन-रात के शुभ, सामान्य व अशुभ पहरों का दृश्य अवलोकन'}
            </p>
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          {isScrubbing && (
            <button
              type="button"
              onClick={handleResetToNow}
              className="px-2.5 py-1 text-xs rounded-full bg-light-primary/10 text-light-primary dark:text-dark-primary font-medium hover:bg-light-primary/20 dark:hover:bg-dark-primary/20 transition-colors flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">refresh</span>
              <span>{isEn ? 'Reset to Now' : 'वर्तमान समय पर लौटें'}</span>
            </button>
          )}

          <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums px-2.5 py-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-semibold">
            <span className="material-symbols-outlined text-[14px] text-amber-500" aria-hidden="true">schedule</span>
            <span>{formatTimeShortHi(inspectedMinutes)}</span>
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
              ({format24h(inspectedMinutes)})
            </span>
          </div>
        </div>
      </div>

      {/* Inspected Moment Live Status Card */}
      <div
        className={`rounded-xl border p-3 md:p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          moment.overallQuality === 'ati-shubh' || moment.overallQuality === 'shubh'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-100'
            : moment.overallQuality === 'ashubh'
            ? 'bg-rose-500/10 border-rose-500/30 text-rose-950 dark:text-rose-100'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-950 dark:text-amber-100'
        } motion-reduce:transition-none`}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                moment.overallQuality === 'ashubh'
                  ? 'bg-rose-500'
                  : moment.overallQuality === 'samanya'
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
            />
            <span className="font-semibold text-xs md:text-sm">
              {isEn ? 'Inspected Moment:' : 'चयनित समय स्थिति:'}{' '}
              <span className="font-bold underline decoration-dotted">
                {moment.overallLabelHi}
              </span>
            </span>
            {isScrubbing && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 font-medium">
                {isEn ? 'Preview' : 'पूर्वावलोकन'}
              </span>
            )}
          </div>
          <p className="text-xs opacity-90 leading-relaxed">
            {moment.summaryHi}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs shrink-0 font-medium">
          {moment.activeChoghadiya && (
            <div className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 flex items-center gap-1.5">
              <span className="text-[10px] opacity-75">{isEn ? 'Choghadiya:' : 'चौघड़िया:'}</span>
              <span className="font-bold">{moment.activeChoghadiya.nameHi}</span>
            </div>
          )}
          {moment.activeHora && (
            <div className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/10 flex items-center gap-1.5">
              <span className="text-[10px] opacity-75">{isEn ? 'Hora:' : 'होरा:'}</span>
              <span className="font-bold">{moment.activeHora.nameHi}</span>
            </div>
          )}
        </div>
      </div>

      {/* Clean Chronological Choghadiya Grid Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant px-1 font-medium">
          <span>{hasChog ? (isEn ? 'Chronological Choghadiya Sequence (24h)' : 'क्रमबद्ध चौघड़िया चरण (दिन व रात्रि)') : isEn ? 'Good and avoid times today' : 'आज के शुभ और वर्जित समय'}</span>
          <span className="font-mono tabular-nums text-[11px]">{isEn ? 'Click any block to inspect' : 'किसी भी समय-खंड पर क्लिक करें'}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2">
          {allChoghadiyas.map((chog, idx) => {
            const startClamped = Math.max(0, Math.min(1440, chog.startMinutes));
            const isSelected = inspectedMinutes >= startClamped && inspectedMinutes <= chog.endMinutes;
            const styleTone = getQualityColor(chog.quality);

            return (
              <button
                key={`${chog.id}-${idx}`}
                type="button"
                onClick={() => {
                  setScrubMinutes(chog.startMinutes);
                  onSelectTime?.(chog.startMinutes);
                }}
                className={`p-2.5 rounded-xl border text-left flex flex-col justify-between gap-1 transition-all ${
                  isSelected
                    ? 'ring-2 ring-amber-500 shadow-md ' + styleTone.activeBg + ' ' + styleTone.border
                    : styleTone.bg + ' ' + styleTone.border + ' hover:shadow'
                } motion-reduce:transition-none`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-bold ${styleTone.chipText}`}>
                    {chog.nameHi}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${chog.quality === 'ati-shubh' || chog.quality === 'shubh' ? 'bg-emerald-500' : chog.quality === 'ashubh' ? 'bg-rose-500' : 'bg-amber-500'}`} />
                </div>

                <div className="space-y-0.5 font-mono tabular-nums text-[10px]">
                  <div className="text-light-on-surface dark:text-dark-on-surface font-semibold">
                    {formatTimeShortHi(chog.startMinutes)}
                  </div>
                  <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-[10px]">
                    {chog.qualityLabelHi}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend & Quick Anchors */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
            <span>{hasChog ? (isEn ? 'Shubh / Amrit (Auspicious)' : 'शुभ / अमृत / लाभ') : isEn ? 'Good' : 'शुभ'}</span>
          </span>
          <span className="flex items-center gap-1.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
            <span>{hasChog ? (isEn ? 'Char / Udveg (Neutral)' : 'चर / चंचल') : isEn ? 'Ordinary' : 'सामान्य'}</span>
          </span>
          <span className="flex items-center gap-1.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
            <span>{hasChog ? (isEn ? 'Rog / Kaal / Rahu (Avoid)' : 'रोग / काल / राहुकाल') : isEn ? 'Avoid' : 'वर्जित'}</span>
          </span>
        </div>

        {/* Quick jump buttons */}
        <div className="flex items-center gap-1 text-[11px]">
          {brahma && (
            <button
              type="button"
              onClick={() => {
                setScrubMinutes(brahma.startMinutes);
                onSelectTime?.(brahma.startMinutes);
              }}
              className="px-2 py-0.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-primary dark:text-dark-primary font-medium transition-colors"
            >
              {isEn ? 'Brahma' : 'ब्रह्म'}
            </button>
          )}
          {abhijit && (
            <button
              type="button"
              onClick={() => {
                setScrubMinutes(abhijit.startMinutes);
                onSelectTime?.(abhijit.startMinutes);
              }}
              className="px-2 py-0.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-emerald-600 dark:text-emerald-400 font-medium transition-colors"
            >
              {isEn ? 'Abhijit' : 'अभिजीत'}
            </button>
          )}
          {rahuKaal && (
            <button
              type="button"
              onClick={() => {
                setScrubMinutes(rahuKaal.startMinutes);
                onSelectTime?.(rahuKaal.startMinutes);
              }}
              className="px-2 py-0.5 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-rose-600 dark:text-rose-400 font-medium transition-colors"
            >
              {isEn ? 'Rahu Kaal' : 'राहुकाल'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
