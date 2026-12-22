import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PanchangData,
  calculateVedicPanchang,
  formatDegreesHi,
  formatTimeHi,
} from '../../lib/vedicPanchang';
import {
  OfflineAstronomyFactData,
  OfflineAstronomyTopic,
  buildOfflineAstronomyFact,
} from '../../lib/offlineContentGenerators';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface ChandraScienceViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
}

function getMoonPhaseLabel(angle: number, isEn: boolean): string {
  if (angle < 12 || angle >= 348) return isEn ? 'New Moon (Amavasya)' : 'अमावस्या (नवचन्द्र)';
  if (angle < 78) return isEn ? 'Waxing Crescent' : 'शुक्ल बालचन्द्र';
  if (angle < 102) return isEn ? 'First Quarter' : 'शुक्ल अष्टमी (अर्धचन्द्र)';
  if (angle < 168) return isEn ? 'Waxing Gibbous' : 'शुक्ल वर्धमान चन्द्र';
  if (angle < 192) return isEn ? 'Full Moon (Purnima)' : 'पूर्णिमा (पूर्णचन्द्र)';
  if (angle < 258) return isEn ? 'Waning Gibbous' : 'कृष्ण क्षीयमाण चन्द्र';
  if (angle < 282) return isEn ? 'Last Quarter' : 'कृष्ण अष्टमी (अर्धचन्द्र)';
  return isEn ? 'Waning Crescent' : 'कृष्ण अंतिम कला';
}

const MoonDiscSvg: React.FC<{ phaseAngle: number; illumination: number }> = ({
  phaseAngle,
  illumination,
}) => {
  // Compute accurate illuminated terminator rx from phase angle (0=New, 180=Full)
  const r = 64;
  const cx = 80;
  const cy = 80;
  const rad = (phaseAngle * Math.PI) / 180;
  const cosPhase = Math.cos(rad); // +1 at New, 0 at Quarter, -1 at Full
  const rx = Math.abs(cosPhase) * r;
  const isWaxing = phaseAngle <= 180;

  // Sweep flags for outer limb and terminator ellipse
  let pathD = '';
  if (illumination <= 1) {
    pathD = '';
  } else if (illumination >= 99) {
    pathD = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  } else if (isWaxing) {
    // Right half illuminated; terminator curves right if < 90deg, left if > 90deg
    const innerSweep = phaseAngle < 90 ? 0 : 1;
    pathD = `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx.toFixed(
      2
    )} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
  } else {
    // Left half illuminated; terminator curves right if < 270deg, left if > 270deg
    const innerSweep = phaseAngle < 270 ? 1 : 0;
    pathD = `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${rx.toFixed(
      2
    )} ${r} 0 0 ${innerSweep} ${cx} ${cy - r} Z`;
  }

  return (
    <svg
      viewBox="0 0 160 160"
      className="w-40 h-40"
      role="img"
      aria-label={`Lunar phase ${illumination}% illuminated`}
    >
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="currentColor"
        className="text-light-surface-container-high dark:text-dark-surface-container-high"
      />
      {pathD && (
        <path
          d={pathD}
          fill="currentColor"
          className="text-light-secondary dark:text-dark-secondary"
        />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-light-outline-variant dark:text-dark-outline-variant"
      />
    </svg>
  );
};

const ASTRO_TOPICS: { id: OfflineAstronomyTopic; labelHi: string; labelEn: string }[] = [
  { id: 'auto', labelHi: 'आज का विषय', labelEn: 'Daily Focus' },
  { id: 'ayanamsa', labelHi: 'अयनांश व अयन', labelEn: 'Ayanamsa' },
  { id: 'solstice', labelHi: 'उत्तरायण / दक्षिणायन', labelEn: 'Solstice' },
  { id: 'equinox', labelHi: 'विषुव (Equinox)', labelEn: 'Equinox' },
  { id: 'eclipse', labelHi: 'ग्रहण विज्ञान', labelEn: 'Eclipses' },
];

export const ChandraScienceView: React.FC<ChandraScienceViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [topic, setTopic] = useState<OfflineAstronomyTopic>('auto');
  const [aiFact, setAiFact] = useState<OfflineAstronomyFactData | null>(null);
  const [factLoading, setFactLoading] = useState(false);
  const [factError, setFactError] = useState<string | null>(null);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const lunarAgeDays = ((panchang.moonPhaseAngle / 360) * 29.5306).toFixed(1);

  // 30-day Lunar Illumination Curve (-14 to +15 days) + next Ekadashi / Purnima / Amavasya
  const lunarCycle = useMemo(() => {
    const series: {
      dayLabel: string;
      fullDate: string;
      illumination: number;
      tithiHi: string;
      pakshaHi: string;
      isSelected: boolean;
    }[] = [];

    let nextEkadashi = '—';
    let nextPurnima = '—';
    let nextAmavasya = '—';

    for (let offset = -14; offset <= 15; offset++) {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() + offset);
      const p = offset === 0 ? panchang : calculateVedicPanchang(d, panchang.city);
      const dayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(
        d.getMonth() + 1
      ).padStart(2, '0')}`;
      const tLimb = p.limbs.find((l) => l.key === 'tithi');

      series.push({
        dayLabel,
        fullDate: p.dateStrHi,
        illumination: Math.round(p.moonIllumination),
        tithiHi: tLimb?.nameHi ?? '',
        pakshaHi: p.pakshaHi,
        isSelected: offset === 0,
      });

      if (offset > 0) {
        if (nextEkadashi === '—' && (p.tithiNumber === 11 || p.tithiNumber === 26)) {
          nextEkadashi = dayLabel;
        }
        if (nextPurnima === '—' && p.tithiNumber === 15) {
          nextPurnima = dayLabel;
        }
        if (nextAmavasya === '—' && p.tithiNumber === 30) {
          nextAmavasya = dayLabel;
        }
      }
    }

    // Scan a few extra days if Purnima/Amavasya wasn't in +15 window
    for (let offset = 16; offset <= 30 && (nextEkadashi === '—' || nextPurnima === '—' || nextAmavasya === '—'); offset++) {
      const d = new Date(selectedDate);
      d.setDate(d.getDate() + offset);
      const p = calculateVedicPanchang(d, panchang.city);
      const dayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(
        d.getMonth() + 1
      ).padStart(2, '0')}`;
      if (nextEkadashi === '—' && (p.tithiNumber === 11 || p.tithiNumber === 26)) {
        nextEkadashi = dayLabel;
      }
      if (nextPurnima === '—' && p.tithiNumber === 15) {
        nextPurnima = dayLabel;
      }
      if (nextAmavasya === '—' && p.tithiNumber === 30) {
        nextAmavasya = dayLabel;
      }
    }

    const todayLabel = `${String(selectedDate.getDate()).padStart(2, '0')}/${String(
      selectedDate.getMonth() + 1
    ).padStart(2, '0')}`;

    return { series, todayLabel, nextEkadashi, nextPurnima, nextAmavasya };
  }, [panchang, selectedDate]);

  const offlineFact = useMemo(
    () => buildOfflineAstronomyFact(panchang, topic),
    [panchang, topic]
  );

  const displayedFact = aiFact ?? offlineFact;

  const handleSelectTopic = (nextTopic: OfflineAstronomyTopic) => {
    setTopic(nextTopic);
    setAiFact(null);
    setFactError(null);
  };

  const handleRefreshAiAstronomy = async () => {
    if (factLoading) return;
    setFactLoading(true);
    setFactError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const startOfYear = new Date(selectedDate.getFullYear(), 0, 0);
      const dayOfYear = Math.floor(
        (selectedDate.getTime() - startOfYear.getTime()) / 86400000
      );
      const res = await fetch('/api/astronomy-fact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          topic,
          dateStrHi: panchang.dateStrHi,
          dayOfYear,
          ayanaHi: panchang.ayanaHi,
          rituHi: panchang.rituHi,
          suryaRashiHi: panchang.suryaRashiHi,
          chandraRashiHi: panchang.chandraRashiHi,
          pakshaHi: panchang.pakshaHi,
          ayanamsaStrHi: formatDegreesHi(panchang.ayanamsa),
          moonIllumination: panchang.moonIllumination,
          refresh: true,
        }),
      });
      window.clearTimeout(timeoutId);
      const data = (await res.json()) as {
        fact?: OfflineAstronomyFactData;
        error?: string;
      };
      if (!res.ok || !data.fact) {
        setFactError(
          data.error ||
            pickLang(
              languageMode,
              'ऑफ़लाइन खगोल सार प्रदर्शित है।',
              'Showing offline Vedic astronomy synthesis.'
            )
        );
      } else {
        setAiFact(data.fact);
      }
    } catch {
      setFactError(
        pickLang(
          languageMode,
          'नेटवर्क ऑफ़लाइन है — स्थानीय खगोल ज्ञान सक्रिय है।',
          'Offline mode — deterministic Vedic astronomy content is active.'
        )
      );
    } finally {
      setFactLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: Chandra Science Visualizer (5 cols) + 30-Day Lunar Curve (7 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-5">
          <header className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                {panchang.pakshaHi} · {tithiLimb?.nameHi}
              </div>
              <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, 'चन्द्र कला विज्ञान', 'Chandra Science')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {getMoonPhaseLabel(panchang.moonPhaseAngle, isEn)}
              </p>
            </div>
            <span className="font-mono tabular-nums text-lg font-bold text-light-secondary dark:text-dark-secondary shrink-0">
              {Math.round(panchang.moonIllumination)}% {isEn ? 'Lit' : 'दीप्त'}
            </span>
          </header>

          <div className="flex items-center justify-center py-2">
            <MoonDiscSvg
              phaseAngle={panchang.moonPhaseAngle}
              illumination={panchang.moonIllumination}
            />
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
            <div>
              <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'चन्द्र आयु', 'Lunar Age')}
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {lunarAgeDays} {isEn ? 'Days' : 'दिन'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'चन्द्र राशि / नक्षत्र', 'Moon Sign / Star')}
              </div>
              <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {panchang.chandraRashiHi} · {nakshatraLimb?.nameHi}
              </div>
            </div>
            <div>
              <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'चन्द्रोदय / चन्द्रास्त', 'Moonrise / Moonset')}
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {panchang.moonriseMinutes !== null ? formatTimeHi(panchang.moonriseMinutes) : '—'}
                {' / '}
                {panchang.moonsetMinutes !== null ? formatTimeHi(panchang.moonsetMinutes) : '—'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'आगामी एकादशी', 'Next Ekadashi')}
              </div>
              <div className="font-mono tabular-nums text-sm font-semibold text-light-primary dark:text-dark-primary">
                {lunarCycle.nextEkadashi}
              </div>
            </div>
          </div>
        </article>

        {/* 30-Day Illumination & Lunar Milestones */}
        <article className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col justify-between gap-4">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-light-tertiary dark:text-dark-tertiary">
                {pickLang(languageMode, '३०-दिवसीय शुक्ल–कृष्ण चन्द्र वक्र', '30-Day Lunar Illumination Cycle')}
              </div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {pickLang(languageMode, 'मासिक चन्द्र कला गति', 'Monthly Waxing & Waning Curve')}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'पूर्णिमा', 'Purnima')}:{' '}
                </span>
                <span className="font-mono tabular-nums font-semibold text-light-secondary dark:text-dark-secondary">
                  {lunarCycle.nextPurnima}
                </span>
              </div>
              <div>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'अमावस्या', 'Amavasya')}:{' '}
                </span>
                <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {lunarCycle.nextAmavasya}
                </span>
              </div>
            </div>
          </header>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={lunarCycle.series}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="moonGlowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#855400" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#855400" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="dayLabel" tick={{ fontSize: 11 }} interval={4} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: unknown) => [
                    `${value}%`,
                    pickLang(languageMode, 'चन्द्र दीप्ति', 'Illumination'),
                  ]}
                  labelFormatter={(label, payload) => {
                    const row = payload?.[0]?.payload as
                      | { tithiHi?: string; pakshaHi?: string }
                      | undefined;
                    return row
                      ? `${label} · ${row.pakshaHi ?? ''} ${row.tithiHi ?? ''}`
                      : String(label);
                  }}
                />
                <ReferenceLine
                  x={lunarCycle.todayLabel}
                  stroke="#6E091C"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="illumination"
                  stroke="#855400"
                  strokeWidth={2}
                  fill="url(#moonGlowGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'निरयण सूर्य', 'Sidereal Sun')}
              </span>
              <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                {formatDegreesHi(panchang.sunLongitude)}
              </span>
            </div>
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'निरयण चन्द्र', 'Sidereal Moon')}
              </span>
              <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
                {formatDegreesHi(panchang.moonLongitude)}
              </span>
            </div>
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'चित्रापक्ष अयनांश', 'Lahiri Ayanamsa')}
              </span>
              <span className="font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                {formatDegreesHi(panchang.ayanamsa)}
              </span>
            </div>
            <div>
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {pickLang(languageMode, 'अयन व ऋतु', 'Ayana & Ritu')}
              </span>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {panchang.ayanaHi} · {panchang.rituHi}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Row 2: Vedic Khagol / Astronomy Explorer */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
              {pickLang(languageMode, 'वैदिक खगोल व सिद्धान्त ज्योतिष', 'Vedic Astronomy & Siddhanta Khagol')}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {displayedFact.headlineHi}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto overscroll-x-contain">
              {ASTRO_TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTopic(t.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    topic === t.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {isEn ? t.labelEn : t.labelHi}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRefreshAiAstronomy}
              disabled={factLoading}
              className="px-3.5 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              {factLoading
                ? pickLang(languageMode, 'लोड हो रहा है...', 'Refreshing...')
                : pickLang(languageMode, 'AI खगोल व्याख्या', 'Deepen Fact')}
            </button>
          </div>
        </header>

        {factError && (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {factError}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 flex flex-col gap-3 text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            <p>{displayedFact.factBodyHi}</p>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'वैदिक संदर्भ:', 'Vedic Connection:')}
              </strong>{' '}
              {displayedFact.vedicConnectionHi}
            </p>
            <PlainMeaning reading={displayedFact.plain} />
          </div>

          <div className="lg:col-span-4 pt-4 lg:pt-0 lg:pl-5 border-t lg:border-t-0 lg:border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-3">
            <div>
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {displayedFact.keyMetricLabelHi}
              </div>
              <div className="font-mono tabular-nums text-xl font-bold text-light-secondary dark:text-dark-secondary mt-0.5">
                {displayedFact.keyMetricValueHi}
              </div>
            </div>
            <div className="text-xs text-light-tertiary dark:text-dark-tertiary leading-relaxed">
              <strong className="block mb-0.5">
                {pickLang(languageMode, 'आकाश अवलोकन सुझाव', 'Sky Observation Tip')}
              </strong>
              {displayedFact.observeTipHi}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
