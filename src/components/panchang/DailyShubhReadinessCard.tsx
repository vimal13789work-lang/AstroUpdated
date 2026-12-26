import { PlainMeaning } from '../common/PlainMeaning';
import { plainReadiness, plainShareLines } from '../../lib/plainReading';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Briefcase,
  Check,
  Compass,
  Copy,
  Flame,
  MessageCircle,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  PanchangData,
  TimeWindow,
  formatTimeShortHi,
  inspectMomentOfDay,
} from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { triggerHaptic } from '../../lib/uxEnhancements';

interface DailyShubhReadinessCardProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onExploreMuhurat?: () => void;
}

type PlanIntentId = 'work' | 'travel' | 'purchase' | 'talk' | 'pooja';

interface WavePoint {
  minute: number;
  timeLabel: string;
  score: number;
  windowName: string;
  qualityLabel: string;
  isRahu: boolean;
  isAbhijit: boolean;
}

function qualityToBaseScore(q: TimeWindow['quality']): number {
  if (q === 'ati-shubh') return 92;
  if (q === 'shubh') return 78;
  if (q === 'samanya') return 58;
  return 28;
}

function clampScore(v: number): number {
  return Math.max(18, Math.min(98, Math.round(v)));
}

function formatHourTick(min: number): string {
  const norm = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${ampm}`;
}

export const DailyShubhReadinessCard: React.FC<DailyShubhReadinessCardProps> = ({
  panchang,
  nowMinutes,
  languageMode,
  onExploreMuhurat,
}) => {
  const isEn = languageMode === 'en';
  const [selectedIntent, setSelectedIntent] = useState<PlanIntentId>('work');
  const [copiedIntent, setCopiedIntent] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const moment = useMemo(
    () => inspectMomentOfDay(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const rahuWin = useMemo(
    () => panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal') ?? panchang.ashubhKaals[0] ?? null,
    [panchang.ashubhKaals]
  );

  const abhijitWin = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'abhijit') ?? panchang.shubhMuhurats[0] ?? null,
    [panchang.shubhMuhurats]
  );

  const amritOrShubhWins = useMemo(() => {
    const all = [...panchang.unverifiedChoghadiya.day, ...panchang.unverifiedChoghadiya.night].filter(
      (w) => w.quality === 'ati-shubh' || w.quality === 'shubh'
    );
    return all.sort((a, b) => a.startMinutes - b.startMinutes);
  }, [panchang.unverifiedChoghadiya.day, panchang.unverifiedChoghadiya.night]);

  // Deterministic, astronomically-grounded 24h energy wave for Recharts AreaChart
  const energyWave: WavePoint[] = useMemo(() => {
    const combined = [...panchang.unverifiedChoghadiya.day, ...panchang.unverifiedChoghadiya.night]
      .filter((w) => w.startMinutes < 1440)
      .sort((a, b) => a.startMinutes - b.startMinutes);

    const pts: WavePoint[] = combined.map((w) => {
      const mid = Math.min(1435, Math.round((w.startMinutes + Math.min(w.endMinutes, 1440)) / 2));
      const inRahu = Boolean(rahuWin && mid >= rahuWin.startMinutes && mid <= rahuWin.endMinutes);
      const inAbhijit = Boolean(
        abhijitWin && mid >= abhijitWin.startMinutes && mid <= abhijitWin.endMinutes
      );
      let score = qualityToBaseScore(w.quality);
      if (inAbhijit) score = Math.min(98, score + 16);
      if (inRahu) score = Math.min(26, score - 24);
      return {
        minute: mid,
        timeLabel: `${formatTimeShortHi(w.startMinutes)}–${formatTimeShortHi(w.endMinutes)}`,
        score,
        windowName: inAbhijit
          ? `${w.nameHi} + ${isEn ? 'Abhijit' : 'अभिजीत'}`
          : inRahu
            ? `${w.nameHi} (${isEn ? 'Rahu Kaal' : 'राहुकाल'})`
            : w.nameHi,
        qualityLabel: inRahu
          ? isEn
            ? 'Avoid New Starts'
            : 'नया कार्य टालें'
          : inAbhijit
            ? isEn
              ? 'Peak Auspicious'
              : 'सर्वोत्तम शुभ'
            : w.qualityLabelHi,
        isRahu: inRahu,
        isAbhijit: inAbhijit,
      };
    });

    if (abhijitWin) {
      const aMid = Math.round((abhijitWin.startMinutes + abhijitWin.endMinutes) / 2);
      if (!pts.some((p) => Math.abs(p.minute - aMid) < 25)) {
        pts.push({
          minute: aMid,
          timeLabel: `${formatTimeShortHi(abhijitWin.startMinutes)}–${formatTimeShortHi(abhijitWin.endMinutes)}`,
          score: 96,
          windowName: isEn ? 'Abhijit Muhurat' : 'अभिजीत मुहूर्त',
          qualityLabel: isEn ? 'Peak Auspicious' : 'सर्वोत्तम शुभ',
          isRahu: false,
          isAbhijit: true,
        });
      }
    }

    if (rahuWin) {
      const rMid = Math.round((rahuWin.startMinutes + rahuWin.endMinutes) / 2);
      if (!pts.some((p) => Math.abs(p.minute - rMid) < 25)) {
        pts.push({
          minute: rMid,
          timeLabel: `${formatTimeShortHi(rahuWin.startMinutes)}–${formatTimeShortHi(rahuWin.endMinutes)}`,
          score: 22,
          windowName: isEn ? 'Rahu Kaal' : 'राहुकाल',
          qualityLabel: isEn ? 'Caution Window' : 'सावधानी काल',
          isRahu: true,
          isAbhijit: false,
        });
      }
    }

    return pts.sort((a, b) => a.minute - b.minute);
  }, [panchang.unverifiedChoghadiya.day, panchang.unverifiedChoghadiya.night, rahuWin, abhijitWin, isEn]);

  // Domain Readiness Scores (0-100) anchored in live Panchang factors
  const scores = useMemo(() => {
    const tithiMod = panchang.isShuklaPaksha ? 6 : 0;
    const isRikta = [4, 9, 14, 19, 24, 29].includes(panchang.tithiNumber);
    const tithiBonus = isRikta ? -10 : 8;
    const goodChogRatio =
      panchang.unverifiedChoghadiya.day.filter((w) => w.quality === 'ati-shubh' || w.quality === 'shubh')
        .length / Math.max(1, panchang.unverifiedChoghadiya.day.length);
    const liveMomentBonus =
      moment.overallQuality === 'ati-shubh'
        ? 10
        : moment.overallQuality === 'shubh'
          ? 6
          : moment.overallQuality === 'ashubh'
            ? -8
            : 0;

    const work = clampScore(64 + tithiBonus + goodChogRatio * 20 + liveMomentBonus);
    const travel = clampScore(60 + tithiMod + goodChogRatio * 18 + (panchang.weekdayIndex === 4 || panchang.weekdayIndex === 5 ? 8 : 2));
    const finance = clampScore(62 + (panchang.isShuklaPaksha ? 10 : 2) + (isRikta ? -12 : 8) + goodChogRatio * 14);
    const peace = clampScore(72 + (panchang.moonIllumination > 55 ? 8 : 4) + (moment.overallQuality !== 'ashubh' ? 8 : 0));
    const overall = clampScore((work + travel + finance + peace) / 4);

    return { overall, work, travel, finance, peace };
  }, [panchang, moment.overallQuality]);

  const verdict = useMemo(() => {
    if (scores.overall >= 78) {
      return {
        labelEn: 'Excellent Flow',
        labelHi: 'उत्कृष्ट शुभ दिन',
        color: '#10b981',
        badgeCls:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
      };
    }
    if (scores.overall >= 62) {
      return {
        labelEn: 'Auspicious Day',
        labelHi: 'शुभ व अनुकूल',
        color: '#f59e0b',
        badgeCls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-400/40',
      };
    }
    return {
      labelEn: 'Mindful Pacing',
      labelHi: 'संयमित गति',
      color: '#f43f5e',
      badgeCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40',
    };
  }, [scores.overall]);

  // Intent-specific actionable guidance
  const intentGuidance = useMemo(() => {
    const nextShubh =
      amritOrShubhWins.find((w) => w.endMinutes > nowMinutes) ??
      amritOrShubhWins[0] ??
      abhijitWin;
    const bestWin =
      selectedIntent === 'work' || selectedIntent === 'purchase'
        ? abhijitWin ?? nextShubh
        : selectedIntent === 'pooja'
          ? panchang.shubhMuhurats.find((w) => w.id === 'brahma') ??
            panchang.shubhMuhurats.find((w) => w.id === 'godhuli') ??
            nextShubh
          : nextShubh;

    const bestRange = bestWin
      ? `${formatTimeShortHi(bestWin.startMinutes)} – ${formatTimeShortHi(bestWin.endMinutes)}`
      : isEn
        ? 'Morning Sunrise Hour'
        : 'प्रातःकाल सूर्योदय वेला';
    const bestTitle = bestWin ? bestWin.nameHi : isEn ? 'Shubh Muhurat' : 'शुभ मुहूर्त';
    const avoidRange = rahuWin
      ? `${formatTimeShortHi(rahuWin.startMinutes)} – ${formatTimeShortHi(rahuWin.endMinutes)}`
      : '—';

    const tips: Record<PlanIntentId, { en: string; hi: string }> = {
      work: {
        en: 'Launch tasks, send proposals, or sign key agreements during the golden window above for smoother momentum.',
        hi: 'नए प्रोजेक्ट, अनुबंध हस्ताक्षर या महत्वपूर्ण निर्णय उपरोक्त शुभ काल में प्रारंभ करना अधिक सफल रहेगा।',
      },
      travel: {
        en: `Disha Shool is in ${panchang.dishaShoolHi}. If traveling that way, follow the simple remedy: ${panchang.dishaShoolRemedyHi}.`,
        hi: `आज दिशा शूल ${panchang.dishaShoolHi} में है। उस दिशा में प्रस्थान आवश्यक हो तो उपाय करें: ${panchang.dishaShoolRemedyHi}।`,
      },
      purchase: {
        en: 'Favor Amrit/Labh Choghadiya or Abhijit for buying electronics, vehicles, or gold; skip payments during Rahu Kaal.',
        hi: 'वाहन, स्वर्ण या बड़े उपकरणों की खरीदारी अभिजीत या लाभ/अमृत चौघड़िया में करें; राहुकाल में बड़ा भुगतान टालें।',
      },
      talk: {
        en: 'Clear, empathetic conversations thrive in Shubh/Labh windows. Keep sensitive negotiations outside Rahu Kaal.',
        hi: 'महत्वपूर्ण पारिवारिक या व्यावसायिक वार्ता शुभ/लाभ वेला में करें। संवेदनशील चर्चा राहुकाल में न छेड़ें।',
      },
      pooja: {
        en: `Light a diya during ${bestTitle}. Chanting your weekday Beej mantra deepens mental clarity today.`,
        hi: `${bestTitle} में दीप प्रज्वलित कर वार-अनुसार बीज मंत्र का जप करने से मानसिक शांति व संकल्प सिद्धि मिलती है।`,
      },
    };

    return {
      bestTitle,
      bestRange,
      avoidRange,
      tip: isEn ? tips[selectedIntent].en : tips[selectedIntent].hi,
    };
  }, [selectedIntent, amritOrShubhWins, abhijitWin, rahuWin, nowMinutes, panchang, isEn]);

  const handleCopyGuidance = async () => {
    triggerHaptic('light');
    const summary = isEn
      ? `AstroPI Shubh Readiness: ${scores.overall}/100 (${verdict.labelEn})\nBest Window: ${intentGuidance.bestTitle} (${intentGuidance.bestRange})\nAvoid (Rahu Kaal): ${intentGuidance.avoidRange}\nTip: ${intentGuidance.tip}`
      : `AstroPI शुभता स्कोर: ${scores.overall}/100 (${verdict.labelHi})\nसर्वोत्तम समय: ${intentGuidance.bestTitle} (${intentGuidance.bestRange})\nटालें (राहुकाल): ${intentGuidance.avoidRange}\nसुझाव: ${intentGuidance.tip}`;
    try {
      await navigator.clipboard.writeText(
        [summary, ...plainShareLines(plainReadiness(scores), isEn)].join('\n')
      );
      setCopiedIntent(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedIntent(false);
      }, 1800);
    } catch {
      // Ignore clipboard denial silently
    }
  };

  const radialData = useMemo(
    () => [{ name: 'Readiness', value: scores.overall, fill: verdict.color }],
    [scores.overall, verdict.color]
  );

  const domainBars = [
    {
      id: 'work',
      labelEn: 'Work & Deals',
      labelHi: 'कार्य व व्यापार',
      val: scores.work,
      barCls: 'from-indigo-500 to-violet-500',
    },
    {
      id: 'travel',
      labelEn: 'Travel & Disha',
      labelHi: 'यात्रा व दिशा',
      val: scores.travel,
      barCls: 'from-sky-500 to-teal-500',
    },
    {
      id: 'finance',
      labelEn: 'Buying & Wealth',
      labelHi: 'खरीदारी व वित्त',
      val: scores.finance,
      barCls: 'from-amber-500 to-orange-500',
    },
    {
      id: 'peace',
      labelEn: 'Peace & Focus',
      labelHi: 'शांति व एकाग्रता',
      val: scores.peace,
      barCls: 'from-emerald-500 to-teal-500',
    },
  ];

  const intents: { id: PlanIntentId; icon: React.ReactNode; en: string; hi: string }[] = [
    { id: 'work', icon: <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />, en: 'Start Work', hi: 'नया कार्य' },
    { id: 'travel', icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />, en: 'Travel', hi: 'यात्रा' },
    { id: 'purchase', icon: <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />, en: 'Buy Gold / Car', hi: 'खरीदारी' },
    { id: 'talk', icon: <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />, en: 'Important Talk', hi: 'महत्वपूर्ण बात' },
    { id: 'pooja', icon: <Flame className="h-3.5 w-3.5" aria-hidden="true" />, en: 'Pooja / Mantra', hi: 'पूजा व ध्यान' },
  ];

  return (
    <section
      aria-label={isEn ? 'Daily Shubh Readiness & 24-Hour Cosmic Energy Wave' : 'दैनिक शुभता स्कोर व २४-घंटे ऊर्जा तरंग'}
      className="rounded-3xl border border-orange-200/80 dark:border-indigo-500/30 bg-white/95 dark:bg-[#11152C]/95 shadow-md overflow-hidden"
    >
      {/* Card Header */}
      <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-orange-100/80 dark:border-indigo-500/20 flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-amber-50/70 via-white to-emerald-50/50 dark:from-[#161B38] dark:via-[#11152C] dark:to-[#11242B]/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-9 w-9 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-rose-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {isEn ? "Today's Shubh Readiness & 24h Energy Wave" : 'आज की शुभता ऊर्जा व २४-घंटे मुहूर्त तरंग'}
            </h2>
            <p className="text-[11px] sm:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {isEn
                ? 'Plain-language cosmic timing radar — hover the curve or pick a plan below'
                : 'सरल भाषा में आज का शुभ समय रडार — ग्राफ़ पर टैप करें या नीचे अपनी योजना चुनें'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${verdict.badgeCls}`}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: verdict.color }}
              aria-hidden="true"
            />
            <span>{isEn ? verdict.labelEn : verdict.labelHi}</span>
          </span>
        </div>
      </div>

      <div className="px-4 sm:px-5 pt-4">
        <PlainMeaning reading={plainReadiness(scores)} />
      </div>

      {/* Main Two-Column Visualization: Radial Readiness Ring + 24h Interactive Energy AreaChart */}
      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left: Oura-style Radial Gauge + 4 Domain Bars */}
        <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
          <div className="relative w-36 h-36 shrink-0" aria-label={`Shubh readiness score ${scores.overall} out of 100`}>
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="72%"
                outerRadius="100%"
                barSize={12}
                data={radialData}
                startAngle={90}
                endAngle={-270}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar
                  background={{ fill: 'rgba(148, 163, 184, 0.18)' }}
                  dataKey="value"
                  cornerRadius={10}
                  isAnimationActive={false}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-mono tabular-nums text-3xl font-extrabold text-light-on-surface dark:text-dark-on-surface leading-none">
                {scores.overall}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {isEn ? 'Shubh Score' : 'शुभता स्कोर'}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full flex flex-col gap-2.5">
            {domainBars.map((d) => (
              <div key={d.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? d.labelEn : d.labelHi}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {d.val}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${d.barCls}`}
                    style={{ width: `${d.val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Interactive 24-Hour Shubh Energy Wave (Recharts AreaChart) */}
        <div className="lg:col-span-7 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? '24-Hour Auspiciousness Wave (Choghadiya · Abhijit · Rahu Kaal)' : '२४-घंटे शुभता तरंग (चौघड़िया · अभिजीत · राहुकाल)'}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-light-primary dark:text-dark-primary font-semibold">
              {isEn ? `Now: ${formatTimeShortHi(nowMinutes)}` : `अभी: ${formatTimeShortHi(nowMinutes)}`}
            </span>
          </div>

          <div className="h-44 sm:h-48 w-full rounded-2xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={energyWave} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="astropiShubhWaveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                    <stop offset="55%" stopColor="#f59e0b" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="minute"
                  type="number"
                  domain={[0, 1440]}
                  ticks={[0, 360, 720, 1080, 1440]}
                  tickFormatter={formatHourTick}
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis domain={[0, 100]} ticks={[25, 60, 95]} tick={false} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as WavePoint;
                    return (
                      <div className="rounded-xl border border-orange-200 dark:border-indigo-500/40 bg-white/95 dark:bg-[#141831]/95 px-3 py-2 shadow-xl text-xs">
                        <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
                          {pt.windowName}
                        </div>
                        <div className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                          {pt.timeLabel}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-3">
                          <span
                            className={`font-semibold ${
                              pt.isRahu
                                ? 'text-rose-600 dark:text-rose-400'
                                : pt.score >= 75
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-300'
                            }`}
                          >
                            {pt.qualityLabel}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface">
                            {pt.score}/100
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine
                  x={Math.max(0, Math.min(1440, nowMinutes))}
                  stroke="#ea580c"
                  strokeDasharray="3 3"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fill="url(#astropiShubhWaveFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Intent Strip: "What are you planning today?" */}
      <div className="px-4 sm:px-5 pb-4 sm:pb-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'What are you planning today? Tap for best time:' : 'आज आप क्या करने की योजना बना रहे हैं? सर्वोत्तम समय जानें:'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {intents.map((item) => {
              const active = selectedIntent === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic('light');
                    setSelectedIntent(item.id);
                    setCopiedIntent(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 ${
                    active
                      ? 'bg-gradient-to-r from-rose-600 to-orange-500 text-white border-transparent shadow-sm'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-orange-400 dark:hover:border-amber-400'
                  }`}
                >
                  {item.icon}
                  <span>{isEn ? item.en : item.hi}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plain-Language Instant Answer Banner */}
        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-500/30 bg-gradient-to-r from-emerald-50/75 via-amber-50/40 to-rose-50/45 dark:from-emerald-950/30 dark:via-[#141831] dark:to-rose-950/25 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Best Window:' : 'सर्वोत्तम समय:'}</span>
                <span className="font-mono tabular-nums">
                  {intentGuidance.bestTitle} ({intentGuidance.bestRange})
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Avoid (Rahu Kaal):' : 'टालें (राहुकाल):'}</span>
                <span className="font-mono tabular-nums">{intentGuidance.avoidRange}</span>
              </span>
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {intentGuidance.tip}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyGuidance()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {copiedIntent ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedIntent ? (isEn ? 'Copied' : 'कॉपी हुआ') : isEn ? 'Copy Window' : 'समय कॉपी'}</span>
            </button>

            {onExploreMuhurat && (
              <button
                type="button"
                onClick={onExploreMuhurat}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span>{isEn ? 'Full Muhurat' : 'संपूर्ण मुहूर्त'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
