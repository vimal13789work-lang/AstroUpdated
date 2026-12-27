import { Why } from '../common/Why';
import { WEEKDAY_DEITY } from '../../lib/dailyTimingIntelligence';
import { isHidden } from '../../data/unverifiedFeatures';
import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildKaryaAkaryaChecklist,
  computeDailyLuckyAlignment,
  computeLiveWindowCountdown,
  computeTarabalaAndChandrabala,
  downloadMuhuratWindowsIcs,
  evaluatePanchakaAndBhadra,
  resolveHoraGuide,
} from '../../lib/dailyTimingIntelligence';
import { formatDigits } from '../../lib/numeralUtils';
import { formatTimeShortHi, type PanchangData } from '../../lib/vedicPanchang';
import { buildDailyLaymanAndLalKitabGuide } from '../../lib/lalKitabDeepEngine';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';

interface DailyTimingSuitePanelProps {
  panchang: PanchangData;
  selectedDate: Date;
  nowMinutes: number;
}

export const DailyTimingSuitePanel: React.FC<DailyTimingSuitePanelProps> = ({
  panchang,
  selectedDate,
  nowMinutes,
}) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { kundali, dasha } = useUserProfile();
  const { showToast } = useToast();
  const isEn = languageMode === 'en';

  const [selectedHoraIdx, setSelectedHoraIdx] = useState<number>(0);
  const [horaTab, setHoraTab] = useState<'day' | 'night'>('day');

  const { tarabala, chandrabala } = useMemo(
    () => computeTarabalaAndChandrabala(kundali, panchang),
    [kundali, panchang]
  );
  const pbReport = useMemo(() => evaluatePanchakaAndBhadra(panchang), [panchang]);
  const live = useMemo(
    () => computeLiveWindowCountdown(panchang, nowMinutes),
    [panchang, nowMinutes]
  );
  const lucky = useMemo(
    () => computeDailyLuckyAlignment(panchang, kundali),
    [panchang, kundali]
  );
  const { planet, deity } = WEEKDAY_DEITY[panchang.weekdayIndex % 7];
  const checklist = useMemo(
    () => buildKaryaAkaryaChecklist(tarabala, chandrabala, pbReport, panchang),
    [tarabala, chandrabala, pbReport, panchang]
  );
  const dailyLaymanGuide = useMemo(
    () => buildDailyLaymanAndLalKitabGuide(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );

  // Daylight progress math
  const daylightPct = useMemo(() => {
    const dur = Math.max(1, panchang.sunsetMinutes - panchang.sunriseMinutes);
    if (nowMinutes <= panchang.sunriseMinutes) return 0;
    if (nowMinutes >= panchang.sunsetMinutes) return 100;
    return Math.round(((nowMinutes - panchang.sunriseMinutes) / dur) * 100);
  }, [panchang, nowMinutes]);

  const dinmanaStr = `${Math.floor(panchang.dayDurationMinutes / 60)}h ${Math.round(
    panchang.dayDurationMinutes % 60
  )}m`;
  const ratrimanaStr = `${Math.floor(panchang.nightDurationMinutes / 60)}h ${Math.round(
    panchang.nightDurationMinutes % 60
  )}m`;

  const activeHoraList = horaTab === 'day' ? panchang.dayHoras : panchang.nightHoras;
  const inspectedHora = activeHoraList[selectedHoraIdx] ?? activeHoraList[0] ?? null;
  const inspectedHoraGuide = inspectedHora ? resolveHoraGuide(inspectedHora.nameHi) : null;

  const d = (val: string | number) => formatDigits(val, numeralStyle);

  const handleExportIcs = () => {
    const count = downloadMuhuratWindowsIcs(panchang, selectedDate);
    if (count > 0) {
      showToast(
        isEn
          ? `Exported ${count} auspicious Muhurat reminders (.ics)`
          : `${count} शुभ मुहूर्त कैलेंडर रिमाइंडर (.ics) डाउनलोड हुए`,
        { tone: 'success' }
      );
    }
  };

  const handleCopyLucky = async () => {
    const text = isHidden('day-number-color')
      ? isEn
        ? `${planet[1]}: ${deity[1]}`
        : `${planet[0]}: ${deity[0]}`
      : isEn
      ? `Today's Vedic Alignment (${panchang.city.nameEn}): Color ${lucky.colorEn} · Direction ${lucky.directionEn} · Number ${lucky.number}`
      : `आज का शुभ संयोग (${panchang.city.nameHi}): रंग ${lucky.colorHi} · दिशा ${lucky.directionHi} · अंक ${lucky.number}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(isEn ? 'Daily lucky alignment copied' : 'आज का शुभ संयोग कॉपी हुआ', {
        tone: 'success',
      });
    } catch {
      // ignore
    }
  };

  return (
    <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-5">
      {/* Header + 1-Click .ics Muhurat Export */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 pb-3.5">
        <div className="min-w-0">
          <h3 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Live Muhurat, Tarabala & 24-Hora Intelligence'
              : 'लाइव मुहूर्त, व्यक्तिगत ताराबल व २४-होरा मार्गदर्शिका'}
          </h3>
          <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Personalized to ${kundali.name || 'your chart'} (${kundali.avakahada.janmaNakshatraHi}) · ${panchang.city.nameEn}`
              : `${kundali.name || 'आपकी कुंडली'} (${kundali.avakahada.janmaNakshatraHi}) के अनुसार · ${panchang.city.nameHi}`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportIcs}
          className="px-3 py-1.5 rounded border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 text-label-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            event_available
          </span>
          <span>{isEn ? 'Export Muhurat (.ics)' : 'मुहूर्त कैलेंडर (.ics)'}</span>
        </button>
      </div>

      {/* Row 1: Live Hora & Choghadiya Countdown + Daylight Progress Meter */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3 flex flex-col gap-1">
          <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Active Planetary Hora' : 'वर्तमान ग्रह होरा'}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {live.activeHora?.nameHi ?? '—'}
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-light-primary dark:text-dark-primary whitespace-nowrap">
              {d(live.horaRemainingMins)}m {isEn ? 'left' : 'शेष'}
            </span>
          </div>
          {live.activeHora && (
            <span className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {formatTimeShortHi(live.activeHora.startMinutes)} –{' '}
              {formatTimeShortHi(live.activeHora.endMinutes)}
            </span>
          )}
        </div>

        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3 flex flex-col gap-1">
          <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {live.activeChoghadiya ? (isEn ? 'Active Choghadiya' : 'वर्तमान चौघड़िया') : isEn ? 'Next good muhurta' : 'अगला शुभ मुहूर्त'}
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {live.activeChoghadiya?.nameHi ?? live.nextShubhWindow?.nameHi ?? (isEn ? 'None left today' : 'आज और नहीं')}
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-light-primary dark:text-dark-primary whitespace-nowrap">
              {live.activeChoghadiya
                ? `${d(live.choghadiyaRemainingMins)}m ${isEn ? 'left' : 'शेष'}`
                : live.nextShubhWindow && formatTimeShortHi(live.nextShubhWindow.startMinutes)}
            </span>
          </div>
          {live.activeChoghadiya && live.nextShubhWindow && (
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
              {isEn ? 'Next Shubh:' : 'अगला शुभ:'} {live.nextShubhWindow.nameHi} (
              {formatTimeShortHi(live.nextShubhWindow.startMinutes)})
            </span>
          )}
        </div>

        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{isEn ? 'Solar Daylight Arc' : 'सूर्य दिनमान प्रगति'}</span>
            <span className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface">
              {d(daylightPct)}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
            <div
              className="h-full bg-amber-600 dark:bg-amber-400 transition-transform motion-reduce:transition-none"
              style={{ width: `${daylightPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {isEn ? 'Day' : 'दिनमान'}: {d(dinmanaStr)}
            </span>
            <span>
              {isEn ? 'Night' : 'रात्रि'}: {d(ratrimanaStr)}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Personal Tarabala, Chandrabala, Panchaka & Bhadra Vaas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-body-xs">
        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Personal Tarabala' : 'व्यक्तिगत ताराबल'}
            </span>
            <span
              className={`font-mono tabular-nums font-semibold ${
                tarabala.tone === 'good'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : tarabala.tone === 'caution'
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-light-primary dark:text-dark-primary'
              }`}
            >
              {tarabala.tone === 'good' ? '●' : tarabala.tone === 'caution' ? '▲' : '◆'}{' '}
              {d(tarabala.taraIndex)}/9
            </span>
          </div>
          <div className="font-headline text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? tarabala.taraNameEn : tarabala.taraNameHi}
          </div>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            {isEn ? tarabala.guidanceEn : tarabala.guidanceHi}
          </p>
        </div>

        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Chandrabala' : 'चन्द्रबल स्थिति'}
            </span>
            <span
              className={`font-mono tabular-nums font-semibold ${
                chandrabala.tone === 'good'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : chandrabala.tone === 'caution'
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-light-primary dark:text-dark-primary'
              }`}
            >
              {chandrabala.tone === 'good' ? '●' : chandrabala.tone === 'caution' ? '▲' : '◆'} H
              {d(chandrabala.houseFromMoon)}
            </span>
          </div>
          <div className="font-headline text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? chandrabala.labelEn : chandrabala.labelHi}
          </div>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            {isEn ? chandrabala.guidanceEn : chandrabala.guidanceHi}
          </p>
          <Why of="bala" chart={isEn ? `Moon in house ${chandrabala.houseFromMoon} from your birth sign; star ${tarabala.taraNameEn}.` : `चन्द्र आपकी जन्म राशि से ${chandrabala.houseFromMoon}वाँ; तारा: ${tarabala.taraNameHi}।`} />
        </div>

        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Panchaka Check' : 'पंचक विचार'}
            </span>
            <span
              className={`font-semibold ${
                pbReport.panchakaActive
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {pbReport.panchakaActive ? '▲ Active' : '● Clear'}
            </span>
          </div>
          <div className="font-headline text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? pbReport.panchakaNameEn : pbReport.panchakaNameHi}
          </div>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            {isEn ? pbReport.panchakaAdviceEn : pbReport.panchakaAdviceHi}
          </p>
        </div>

        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Bhadra Vaas' : 'भद्रा वास विचार'}
            </span>
            <span
              className={`font-semibold ${
                pbReport.bhadraSafe
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              {pbReport.bhadraSafe ? '● Safe' : '▲ Caution'}
            </span>
          </div>
          <div className="font-headline text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? pbReport.bhadraVaasEn : pbReport.bhadraVaasHi}
          </div>
          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
            {isEn ? pbReport.bhadraAdviceEn : pbReport.bhadraAdviceHi}
          </p>
        </div>
      </div>

      {/* Row 3: Interactive 24-Hora Day Planner Matrix */}
      <div className="flex flex-col gap-2.5 pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Interactive 24-Hora Task Planner' : '24 होरा और उनके काम'}
            </h4>
            <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Touch a planetary hour to see the works named for it (Muhurta Chintamani 1.56, 2.2-8).'
                : 'होरा छुएँ और देखें कि उसमें कौन से काम कहे गए हैं (मुहूर्त चिन्तामणि 1.56, 2.2-8)।'}
            </p>
          </div>

          <div className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container text-xs">
            <button
              type="button"
              onClick={() => {
                setHoraTab('day');
                setSelectedHoraIdx(0);
              }}
              className={`px-2.5 py-1 rounded whitespace-nowrap shrink-0 ${
                horaTab === 'day'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? 'Day Horas (12)' : 'दिन होरा (१२)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setHoraTab('night');
                setSelectedHoraIdx(0);
              }}
              className={`px-2.5 py-1 rounded whitespace-nowrap shrink-0 ${
                horaTab === 'night'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? 'Night Horas (12)' : 'रात्रि होरा (१२)'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5">
          {activeHoraList.map((h, idx) => {
            const isSelected = idx === selectedHoraIdx;
            const isNow =
              live.activeHora &&
              live.activeHora.startMinutes === h.startMinutes &&
              live.activeHora.nameHi === h.nameHi;
            return (
              <button
                key={`${h.nameHi}-${idx}`}
                type="button"
                onClick={() => setSelectedHoraIdx(idx)}
                className={`p-2 rounded border text-left transition-colors flex flex-col gap-0.5 ${
                  isSelected
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                    : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 hover:border-light-primary'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  <span className="truncate">{h.nameHi}</span>
                  {isNow && (
                    <span className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                      ●
                    </span>
                  )}
                </div>
                <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {formatTimeShortHi(h.startMinutes)}–{formatTimeShortHi(h.endMinutes)}
                </span>
              </button>
            );
          })}
        </div>

        {inspectedHora && inspectedHoraGuide && (
          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 p-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-body-xs">
            <div>
              <span className="font-semibold text-emerald-800 dark:text-emerald-300 block mb-0.5">
                ● {isEn ? `Best in ${inspectedHoraGuide.planetEn}` : `${inspectedHoraGuide.planetHi} में श्रेष्ठ कार्य`} (
                <span className="font-mono tabular-nums">
                  {formatTimeShortHi(inspectedHora.startMinutes)}–
                  {formatTimeShortHi(inspectedHora.endMinutes)}
                </span>
                )
              </span>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? inspectedHoraGuide.bestForEn : inspectedHoraGuide.bestForHi}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Row 4: Daily Lucky Alignment + Practical Karya-Akarya Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-body-xs">
        <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-headline text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Deity of today’s planet' : 'आज के वार के ग्रह का देवता'}
            </h4>
            <button
              type="button"
              onClick={handleCopyLucky}
              className="text-[11px] font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'Copy' : 'कॉपी करें'}
            </button>
          </div>
          {!isHidden('day-number-color') && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {isEn ? 'Color' : 'शुभ रंग'}
              </span>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block shrink-0 border border-black/15"
                  style={{ backgroundColor: lucky.colorHex }}
                  aria-hidden="true"
                />
                {isEn ? lucky.colorEn : lucky.colorHi}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                {isEn ? 'Direction & Number' : 'दिशा व शुभांक'}
              </span>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                {isEn ? lucky.directionEn : lucky.directionHi} · #{d(lucky.number)}
              </span>
            </div>
          </div>
          )}
          <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              {isEn ? 'Parashara 3.18; Brihat Jataka 2.5' : 'पाराशर 3.18; बृहज्जातक 2.5'}
            </span>
            <span className="font-headline text-body-sm text-light-primary dark:text-dark-primary">
              {isEn ? `${planet[1]}: ${deity[1]}` : `${planet[0]}: ${deity[0]}`}
            </span>
          </div>
        </div>

        <div className="lg:col-span-2 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <h4 className="font-title text-label-md font-semibold text-emerald-800 dark:text-emerald-300 mb-1.5">
              ● {isEn ? 'Recommended Today (Karya)' : 'आज क्या करें (शुभ कार्य)'}
            </h4>
            <ul className="space-y-1.5 text-light-on-surface dark:text-dark-on-surface">
              {(isEn ? checklist.dosEn : checklist.dosHi).map((item, i) => (
                <li key={i} className="leading-snug flex items-start gap-1.5">
                  <span className="text-emerald-700 dark:text-emerald-400 shrink-0">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-title text-label-md font-semibold text-amber-800 dark:text-amber-300 mb-1.5">
              ▲ {isEn ? 'Precautions Today (Akarya)' : 'आज क्या टालें (सावधानियाँ)'}
            </h4>
            <ul className="space-y-1.5 text-light-on-surface dark:text-dark-on-surface">
              {(isEn ? checklist.dontsEn : checklist.dontsHi).map((item, i) => (
                <li key={i} className="leading-snug flex items-start gap-1.5">
                  <span className="text-amber-700 dark:text-amber-300 shrink-0">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Today's Plain-Spoken Layman Life Narration & Lal Kitab Weekday Pocket Charm */}
      {!isHidden('daily-guide') && <LaymanAnalysisVerdictStrip bundle={dailyLaymanGuide} compact />}
    </section>
  );
};
