import { isHidden } from '../../data/unverifiedFeatures';
import { INDIAN_CITIES } from '../../data/indianCities';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useState, useMemo } from 'react';
import { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode } from '../../lib/i18n';
import {
  calculateVedicKundali,
  KundaliData,
  NAKSHATRA_NAMES_HI,
  RASHI_NAMES_HI,
} from '../../lib/vedicKundali';
import { PanchangData } from '../../lib/vedicPanchang';
import {
  evaluateKundaliGocharTiming,
  TIMING_ACTIVITIES,
  TimingActivityId,
  TimingHorizonId,
} from '../../lib/kundaliTimingEngine';

interface KundaliGocharTimingViewProps {
  kundali: KundaliData;
  panchang: PanchangData;
  selectedDate: Date;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onSelectDate?: (date: Date) => void;
}

export const KundaliGocharTimingView: React.FC<KundaliGocharTimingViewProps> = ({
  kundali,
  panchang,
  selectedDate,
  city,
  languageMode,
  onSelectDate,
}) => {
  const isEn = languageMode === 'en';
  const { savedProfiles, activeProfileId } = useUserProfile();

  const [selectedActivity, setSelectedActivity] = useState<TimingActivityId>('purchase_land');
  const [selectedHorizon, setSelectedHorizon] = useState<TimingHorizonId>('now');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [copiedMantra, setCopiedMantra] = useState<boolean>(false);

  const nativeMoon = useMemo(() => {
    return kundali.planets.find((p) => p.key === 'moon');
  }, [kundali.planets]);

  // Available partner profiles from Family Vault
  const partnerProfiles = useMemo(() => {
    return savedProfiles.filter((p) => p.id !== activeProfileId);
  }, [savedProfiles, activeProfileId]);

  const partnerChart = useMemo(() => {
    if (!selectedPartnerId) return undefined;
    const prof = savedProfiles.find((p) => p.id === selectedPartnerId);
    if (!prof) return undefined;
    return calculateVedicKundali({
      name: prof.name,
      birthDateStr: prof.birthDateStr,
      birthTimeStr: prof.birthTimeStr,
      // साथी की कुंडली उसके अपने जन्म स्थान से, आज के शहर से नहीं
      city: INDIAN_CITIES.find((c) => c.id === prof.cityId) ?? city,
    });
  }, [selectedPartnerId, savedProfiles, city]);

  const partnerName = useMemo(() => {
    if (!selectedPartnerId) return undefined;
    const prof = savedProfiles.find((p) => p.id === selectedPartnerId);
    return prof?.name;
  }, [selectedPartnerId, savedProfiles]);

  const evaluation = useMemo(() => {
    return evaluateKundaliGocharTiming({
      nativeChart: kundali,
      panchang,
      selectedDate,
      city,
      activityId: selectedActivity,
      horizon: selectedHorizon,
      partnerChart,
      partnerName,
    });
  }, [kundali, panchang, selectedDate, city, selectedActivity, selectedHorizon, partnerChart, partnerName]);

  const activeActivityMeta = useMemo(() => {
    return TIMING_ACTIVITIES.find((a) => a.id === selectedActivity) || TIMING_ACTIVITIES[0];
  }, [selectedActivity]);

  const handleCopyMantra = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMantra(true);
      window.setTimeout(() => setCopiedMantra(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const horizons: { id: TimingHorizonId; labelHi: string; labelEn: string; icon: string }[] = [
    { id: 'now', labelHi: 'अभी इस समय (Live)', labelEn: 'Right Now (Live)', icon: 'bolt' },
    { id: 'today', labelHi: 'आज के श्रेष्ठ काल', labelEn: 'Today’s Windows', icon: 'schedule' },
    { id: 'week', labelHi: 'इस सप्ताह (७ दिन)', labelEn: 'This Week', icon: 'date_range' },
    { id: 'month', labelHi: 'आगामी ३० दिवस', labelEn: 'Next 30 Days', icon: 'calendar_month' },
    { id: 'quarter', labelHi: 'आगामी ९० दिवस (दीर्घकालीन)', labelEn: 'Next 90 Days', icon: 'event_repeat' },
  ];

  return (
    <div className="flex flex-col gap-5 w-full pb-10">
      {/* Header Banner */}
      <section className="rounded-2xl border border-indigo-200/90 dark:border-indigo-800/80 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-amber-500/10 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md mt-0.5">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">alarm_on</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline text-lg sm:text-xl font-bold text-indigo-950 dark:text-indigo-100">
                {isEn
                  ? 'Kundali & Grah Gochar Timing Navigator'
                  : 'कुंडली व ग्रह गोचर कार्य मुहूर्त निर्णय'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-900 dark:text-indigo-200 border border-indigo-300/60 dark:border-indigo-700/60">
                {isEn ? 'Personalized Astro-Decision' : 'व्यक्तिगत ग्रह योग'}
              </span>
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              {isEn
                ? `Real-time alignment for ${kundali.name || 'Native'} (${nativeMoon ? RASHI_NAMES_HI[nativeMoon.rashiIndex] : 'कर्क'} Moon · ${nativeMoon ? NAKSHATRA_NAMES_HI[nativeMoon.nakshatraIndex] : 'पुष्य'} Nakshatra). Evaluates land, vehicles, career, risks, family starts and partnerships.`
                : `${kundali.name || 'जातक'} (${nativeMoon ? RASHI_NAMES_HI[nativeMoon.rashiIndex] : 'कर्क'} राशि · ${nativeMoon ? NAKSHATRA_NAMES_HI[nativeMoon.nakshatraIndex] : 'पुष्य'} नक्षत्र) हेतु भूमि, फ्लैट, वाहन, व्यापार, वित्तीय जोखिम, करियर व साझेदारी निर्णय इंजन।`}
            </p>
          </div>
        </div>

        {/* Quick Context Summary Chips */}
        <div className="flex flex-wrap md:flex-col items-start md:items-end gap-1.5 text-xs shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-dark-surface-container border border-indigo-200/80 dark:border-indigo-800/60 font-semibold text-indigo-900 dark:text-indigo-200 inline-flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">location_on</span>
            <span>{city.nameHi || city.nameEn || 'दिल्ली'}</span>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-dark-surface-container border border-indigo-200/80 dark:border-indigo-800/60 font-semibold text-indigo-900 dark:text-indigo-200 inline-flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">calendar_today</span>
            <span>{selectedDate.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </span>
        </div>
      </section>

      {/* 9 Major Life Activities Selection Grid (Auto-arranges across 1, 2, or 3 lines) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">touch_app</span>
            <span>{isEn ? 'Select Life Activity to Evaluate:' : 'जाँच हेतु कार्य / निर्णय चुनें:'}</span>
          </span>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {TIMING_ACTIVITIES.length} {isEn ? 'major categories' : 'प्रमुख श्रेणियाँ'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-2">
          {TIMING_ACTIVITIES.map((act) => {
            const active = selectedActivity === act.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedActivity(act.id)}
                className={`p-2.5 rounded-xl border text-left flex flex-col justify-between gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-indigo-600 to-purple-700 text-white shadow-md border-transparent ring-2 ring-indigo-400/40'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container border-light-outline-variant/70 dark:border-dark-outline-variant/70 hover:border-indigo-400 dark:hover:border-indigo-600 text-light-on-surface dark:text-dark-on-surface'
                } motion-reduce:transition-none`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]" aria-hidden="true">{act.icon}</span>
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-white/25 text-white'
                        : 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {isEn ? `House ${act.primaryHouse}` : `${act.primaryHouse}वाँ भाव`}
                  </span>
                </div>

                <div>
                  <div className="font-bold text-xs sm:text-[13px] leading-tight line-clamp-1">
                    {isEn ? act.titleEn : act.titleHi}
                  </div>
                  <div
                    className={`text-[10.5px] line-clamp-1 mt-0.5 ${
                      active ? 'text-indigo-100' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {isEn ? act.subtitleEn : act.subtitleHi}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Time Horizon Selection Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        <div className="flex items-center gap-1.5 flex-wrap py-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1 shrink-0 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">timelapse</span>
            <span>{isEn ? 'Horizon:' : 'समय सीमा:'}</span>
          </span>
          {horizons.map((h) => {
            const active = selectedHorizon === h.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => setSelectedHorizon(h.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-2xs font-bold'
                    : 'border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-white dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                } motion-reduce:transition-none`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{h.icon}</span>
                <span>{isEn ? h.labelEn : h.labelHi}</span>
              </button>
            );
          })}
        </div>

        {/* Partner / Spouse Selector (Contextual for partnership or spouse venture) */}
        {(selectedActivity === 'start_with_spouse' || selectedActivity === 'partnership_venture') && partnerProfiles.length > 0 && (
          <div className="flex items-center gap-1.5 shrink-0 bg-purple-50 dark:bg-purple-950/30 p-1.5 rounded-xl border border-purple-200 dark:border-purple-800">
            <span className="text-[11px] font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1 pl-1">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">group</span>
              <span>{isEn ? 'Synergy Partner:' : 'संयुक्त कुंडली:'}</span>
            </span>
            <select aria-label="Select profile"
              value={selectedPartnerId}
              onChange={(e) => setSelectedPartnerId(e.target.value)}
              className="text-xs font-semibold px-2 py-1 rounded-lg border border-purple-300 dark:border-purple-700 bg-white dark:bg-dark-surface-container text-purple-950 dark:text-purple-100"
            >
              <option value="">{isEn ? 'None (Only Native)' : 'केवल मुख्य जातक'}</option>
              {partnerProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.relationHi || 'साथी'})
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* Main Real-Time Verdict Card */}
      <section
        className={`rounded-2xl border p-4 sm:p-6 shadow-sm transition-all flex flex-col gap-4 ${
          evaluation.verdict === 'favorable'
            ? 'border-emerald-300 dark:border-emerald-700 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-emerald-500/10'
            : evaluation.verdict === 'moderate'
              ? 'border-amber-300 dark:border-amber-700 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-amber-500/10'
              : 'border-rose-300 dark:border-rose-700 bg-gradient-to-br from-rose-500/10 via-orange-500/5 to-rose-500/10'
        } motion-reduce:transition-none`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md ${
                evaluation.verdict === 'favorable'
                  ? 'bg-emerald-600'
                  : evaluation.verdict === 'moderate'
                    ? 'bg-amber-600'
                    : 'bg-rose-600'
              }`}
            >
              <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
                {evaluation.verdict === 'favorable'
                  ? 'check_circle'
                  : evaluation.verdict === 'moderate'
                    ? 'hourglass_top'
                    : 'warning'}
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                    evaluation.verdict === 'favorable'
                      ? 'bg-emerald-600 text-white'
                      : evaluation.verdict === 'moderate'
                        ? 'bg-amber-600 text-white'
                        : 'bg-rose-600 text-white'
                  }`}
                >
                  {isEn ? evaluation.verdictTitleEn : evaluation.verdictTitleHi}
                </span>
                <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {activeActivityMeta.titleHi} ({horizons.find((h) => h.id === selectedHorizon)?.labelHi})
                </span>
              </div>

              <h3 className="font-headline text-lg sm:text-xl font-extrabold text-light-on-surface dark:text-dark-on-surface mt-1">
                {isEn ? evaluation.verdictTitleEn : evaluation.verdictTitleHi}
              </h3>
              <p className="text-xs sm:text-sm text-light-on-surface/90 dark:text-dark-on-surface/90 mt-1 max-w-2xl leading-relaxed">
                {isEn ? evaluation.verdictDescriptionEn : evaluation.verdictDescriptionHi}
              </p>
              <PlainMeaning reading={evaluation.plain} />
            </div>
          </div>

          {/* Astro Compatibility Score Circle */}
          <div className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white/90 dark:bg-dark-surface-container border border-light-outline-variant/80 dark:border-dark-outline-variant/70 shrink-0 self-start sm:self-auto min-w-[120px] shadow-2xs">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Astro Score' : 'गोचर अनुकूलता'}
            </span>
            <div className="flex items-baseline gap-0.5 my-0.5">
              <span
                className={`font-headline text-3xl font-extrabold tabular-nums ${
                  evaluation.verdict === 'favorable'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : evaluation.verdict === 'moderate'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {evaluation.overallScore}
              </span>
              <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant">/ १००</span>
            </div>
            <span className="text-[10px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {evaluation.overallScore >= 75
                ? isEn ? 'Highly Favorable' : 'अत्यंत अनुकूल'
                : evaluation.overallScore >= 50
                  ? isEn ? 'Moderate' : 'मध्यम स्थिति'
                  : isEn ? 'Wait for Window' : 'प्रतीक्षा करें'}
            </span>
          </div>
        </div>

        {/* Partner Synergy Banner if active */}
        {evaluation.partnerSynergy && (
          <div className="rounded-xl border border-purple-300 dark:border-purple-700 bg-purple-50/80 dark:bg-purple-950/40 p-3 flex items-start gap-3">
            <span className="material-symbols-outlined text-purple-600 dark:text-purple-400 text-[22px] shrink-0 mt-0.5" aria-hidden="true">
              handshake
            </span>
            <div className="text-xs">
              <div className="font-bold text-purple-950 dark:text-purple-100 flex items-center gap-2">
                <span>
                  {isEn ? `Dual-Chart Synergy with ${evaluation.partnerSynergy.partnerName}:` : `${evaluation.partnerSynergy.partnerName} के साथ संयुक्त तालमेल:`}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-purple-600 text-white font-mono tabular-nums text-[10px] font-bold">
                  {evaluation.partnerSynergy.jointScore} / 100
                </span>
              </div>
              <p className="text-purple-900/90 dark:text-purple-200/90 mt-0.5 leading-relaxed">
                {isEn ? evaluation.partnerSynergy.synergyVerdictEn : evaluation.partnerSynergy.synergyVerdictHi}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Triple Astrological Pillars Breakdown Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Pillar 1: Kundali House & Lord Analysis */}
        <div className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 flex flex-col gap-2.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
              <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[18px]" aria-hidden="true">
                grid_view
              </span>
              <span>{isEn ? '1. Natal House Alignment' : '१. जन्मकुंडली भाव स्थिति'}</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/80 text-indigo-900 dark:text-indigo-200">
              {evaluation.kundaliHouseFactor.houseNumber}वाँ भाव
            </span>
          </div>

          <div className="text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Governing Sign:' : 'भाव राशि:'}</span>
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">{evaluation.kundaliHouseFactor.houseRashiHi}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'House Lord:' : 'भाव स्वामी:'}</span>
              <span className="font-bold text-indigo-700 dark:text-indigo-300">
                {isEn ? evaluation.kundaliHouseFactor.houseLordEn : evaluation.kundaliHouseFactor.houseLordHi}
              </span>
            </div>
            <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container/60 dark:bg-dark-surface-container-high/60 p-2.5 rounded-xl leading-relaxed mt-1">
              {isEn ? evaluation.kundaliHouseFactor.analysisEn : evaluation.kundaliHouseFactor.analysisHi}
            </p>
          </div>
        </div>

        {/* Pillar 2: Tarabala & Chandrabala */}
        <div className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 flex flex-col gap-2.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900 dark:text-purple-200">
              <span className="material-symbols-outlined text-purple-600 dark:text-purple-400 text-[18px]" aria-hidden="true">
                stars
              </span>
              <span>{isEn ? '2. Tarabala & Chandrabala' : '२. ताराबल व चंद्रबल'}</span>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                evaluation.tarabala.isFavorable && evaluation.chandrabala.isFavorable
                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
              }`}
            >
              {evaluation.tarabala.isFavorable && evaluation.chandrabala.isFavorable
                ? isEn ? 'Favorable' : 'शुभ संचरण'
                : isEn ? 'Mixed' : 'मध्यम प्रभाव'}
            </span>
          </div>

          <div className="text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Tarabala Phase:' : 'तारा स्थिति:'}</span>
              <span className="font-bold text-light-on-surface dark:text-dark-on-surface">{evaluation.tarabala.taraNameHi}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Chandrabala House:' : 'चंद्रबल भाव:'}</span>
              <span className="font-bold text-purple-700 dark:text-purple-300">
                {evaluation.chandrabala.houseDistance}वाँ भाव ({evaluation.chandrabala.isFavorable ? 'शुभ' : 'सावधानी'})
              </span>
            </div>
            <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant bg-light-surface-container/60 dark:bg-dark-surface-container-high/60 p-2.5 rounded-xl leading-relaxed mt-1">
              {evaluation.tarabala.descriptionHi} {evaluation.chandrabala.descriptionHi}
            </p>
          </div>
        </div>

        {/* Pillar 3: Real-Time Panchang Factors */}
        <div className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 flex flex-col gap-2.5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
              <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[18px]" aria-hidden="true">
                schedule
              </span>
              <span>{isEn ? '3. Live Panchang Timing' : '३. पंचांग अंग व काल'}</span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200">
              {panchang.weekdayHi}
            </span>
          </div>

          <div className="text-xs space-y-1.5">
            {evaluation.panchangHighlights.map((ph, idx) => (
              <div key={idx} className="flex items-center justify-between gap-1 text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? ph.limbEn : ph.limbHi}:</span>
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate max-w-[140px] text-right">
                  {ph.valueHi}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Advanced Classical Parashari Engine Breakdown (Shadbala, Dasha, Vedha, Muhurat Yogas & Score Matrix) */}
      {evaluation.advancedMetrics && (
        <section className="rounded-2xl border border-indigo-200/90 dark:border-indigo-800/80 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[20px]" aria-hidden="true">
                analytics
              </span>
              <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'Advanced Parashari Engine Diagnostics'
                  : 'उच्च-स्तरीय पाराशरी गणना विश्लेषण (षड्बल · दशा · वेध · कक्ष्या)'}
              </h4>
            </div>
            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              {isEn
                ? '100% Calculated · BPHS + Muhurta Chintamani'
                : 'पूर्णतः गणितीय · बृहत् पाराशर व मुहूर्त चिंतामणि'}
            </span>
          </div>

          {/* 3-Column Classical Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {/* Dasha Resonance */}
            <div className="p-3 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-950 dark:text-indigo-100">
                  {isEn ? 'Active Vimshottari Dasha' : 'सक्रिय विंशोत्तरी दशा'}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded font-mono tabular-nums text-[10px] font-extrabold ${
                    evaluation.advancedMetrics.dashaResonance.scoreDelta >= 0
                      ? 'bg-emerald-600 text-white'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {evaluation.advancedMetrics.dashaResonance.scoreDelta >= 0 ? '+' : ''}
                  {evaluation.advancedMetrics.dashaResonance.scoreDelta}
                </span>
              </div>
              <div className="font-bold text-indigo-800 dark:text-indigo-200">
                {isEn
                  ? `${evaluation.advancedMetrics.dashaResonance.mahadashaEn} MD · ${evaluation.advancedMetrics.dashaResonance.antardashaEn} AD`
                  : `${evaluation.advancedMetrics.dashaResonance.mahadashaHi} महादशा · ${evaluation.advancedMetrics.dashaResonance.antardashaHi} अन्तर्दशा`}
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn
                  ? evaluation.advancedMetrics.dashaResonance.verdictEn
                  : evaluation.advancedMetrics.dashaResonance.verdictHi}
              </p>
            </div>

            {/* Shadbala & SAV Strength */}
            <div className="p-3 rounded-xl border border-purple-200/70 dark:border-purple-800/60 bg-purple-50/40 dark:bg-purple-950/20 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-950 dark:text-purple-100">
                  {isEn ? '6-Fold Shadbala & SAV' : 'षड्बल (रूप) व सर्वाष्टकवर्ग'}
                </span>
                <span className="px-1.5 py-0.5 rounded font-mono tabular-nums text-[10px] font-bold bg-purple-600 text-white">
                  SAV {evaluation.advancedMetrics.shadbalaHighlights.primaryHouseSavBindus}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'House Lord Shadbala:' : 'भावेश षड्बल:'}
                </span>
                <span className="font-bold text-purple-900 dark:text-purple-200 tabular-nums">
                  {evaluation.advancedMetrics.shadbalaHighlights.houseLordRupas} /{' '}
                  {evaluation.advancedMetrics.shadbalaHighlights.houseLordRequiredRupas} {isEn ? 'Rupas' : 'रूप'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Ishta / Kashta Phala:' : 'इष्ट / कष्ट फल:'}
                </span>
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {evaluation.advancedMetrics.shadbalaHighlights.houseLordIshta} /{' '}
                  {evaluation.advancedMetrics.shadbalaHighlights.houseLordKashta}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Peak Chart Graha:' : 'सर्वाधिक बली ग्रह:'}
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {isEn
                    ? evaluation.advancedMetrics.shadbalaHighlights.strongestPlanetEn
                    : evaluation.advancedMetrics.shadbalaHighlights.strongestPlanetHi}{' '}
                  ({evaluation.advancedMetrics.shadbalaHighlights.strongestRupas}R)
                </span>
              </div>
            </div>

            {/* Functional Roles & Badhakesh */}
            <div className="p-3 rounded-xl border border-amber-200/70 dark:border-amber-800/60 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-950 dark:text-amber-100">
                  {isEn ? 'Functional Roles & Vedha' : 'कार्यात्मक भूमिका व वेध स्थिति'}
                </span>
                <span className="px-1.5 py-0.5 rounded font-mono tabular-nums text-[10px] font-bold bg-amber-600 text-white">
                  {evaluation.advancedMetrics.kakshyaBinduActiveCount}/6 {isEn ? 'Kakshya' : 'कक्ष्या'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Yogakaraka:' : 'लग्न योगकारक:'}
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {isEn
                    ? evaluation.advancedMetrics.functionalContext.yogakarakaEn
                    : evaluation.advancedMetrics.functionalContext.yogakarakaHi}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? `Badhakesh (H${evaluation.advancedMetrics.functionalContext.badhakaHouse}):` : `बाधकेश (${evaluation.advancedMetrics.functionalContext.badhakaHouse}वाँ भाव):`}
                </span>
                <span className="font-bold text-rose-700 dark:text-rose-300">
                  {isEn
                    ? evaluation.advancedMetrics.functionalContext.badhakeshEn
                    : evaluation.advancedMetrics.functionalContext.badhakeshHi}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Gochar Vedha:' : 'गोचर वेध अवरोध:'}
                </span>
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {evaluation.advancedMetrics.vedhaBlockedCount > 0
                    ? isEn
                      ? `${evaluation.advancedMetrics.vedhaBlockedCount} obstructed`
                      : `${evaluation.advancedMetrics.vedhaBlockedCount} बाधित`
                    : isEn
                      ? 'Clear (No Vedha)'
                      : 'वेध-मुक्त'}
                  {evaluation.advancedMetrics.vipreetReliefCount > 0
                    ? isEn
                      ? ` · ${evaluation.advancedMetrics.vipreetReliefCount} Vipreet relief`
                      : ` · ${evaluation.advancedMetrics.vipreetReliefCount} विपरीत रक्षा`
                    : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Special Muhurat Yogas / Doshas Row */}
          {evaluation.advancedMetrics.specialMuhuratYogas.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {evaluation.advancedMetrics.specialMuhuratYogas.map((my) => (
                <div
                  key={my.id}
                  className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 ${
                    my.kind === 'auspicious-yoga'
                      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                      : 'border-rose-300 dark:border-rose-700 bg-rose-50/70 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
                  }`}
                >
                  <span className="font-extrabold">
                    {my.kind === 'auspicious-yoga' ? '✦' : '▲'} {isEn ? my.nameEn : my.nameHi}
                  </span>
                  <span className="font-mono tabular-nums text-[10.5px] font-bold opacity-85">
                    ({my.scoreDelta > 0 ? `+${my.scoreDelta}` : my.scoreDelta})
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Transparent Multi-Factor Score Contribution Table */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
            {evaluation.advancedMetrics.scoreBreakdown.map((sb, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl bg-light-surface-container/60 dark:bg-dark-surface-container-high/60 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col justify-between gap-1 text-[11px]"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface leading-tight">
                    {isEn ? sb.labelEn : sb.labelHi}
                  </span>
                  <span
                    className={`font-mono tabular-nums font-extrabold text-xs shrink-0 ${
                      sb.delta > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : sb.delta < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-light-on-surface-variant'
                    }`}
                  >
                    {sb.delta > 0 ? `+${sb.delta}` : sb.delta}
                  </span>
                </div>
                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                  {isEn ? sb.detailEn : sb.detailHi}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Planetary Transits (Grah Gochar) Matrix for the Activity */}
      <section className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[20px]" aria-hidden="true">
              public
            </span>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Grah Gochar Influences on this Decision' : 'इस निर्णय पर ग्रह गोचर का प्रत्यक्ष प्रभाव'}
            </h4>
          </div>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Houses calculated from Natal Moon' : 'चंद्र राशि से गोचर भाव स्थिति'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {evaluation.gocharAlignments.map((g) => (
            <div
              key={g.planetKey}
              className={`p-3 rounded-xl border text-xs flex flex-col gap-1.5 ${
                g.isFavorableForActivity
                  ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20'
                  : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-white/70 dark:bg-dark-surface-container-low'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-light-on-surface dark:text-dark-on-surface">
                  <span className="w-2 h-2 rounded-full bg-indigo-600" />
                  <span>{isEn ? g.planetNameEn : g.planetNameHi}</span>
                  <span className="text-[10px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    ({g.transitRashiHi})
                  </span>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                    g.isFavorableForActivity
                      ? 'bg-emerald-600 text-white'
                      : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant'
                  }`}
                >
                  {g.transitHouseFromMoon}वाँ भाव
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                {typeof g.bavBindus === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold tabular-nums ${
                      g.bavBindus >= 5
                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                        : g.bavBindus <= 2
                          ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200'
                          : 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-200'
                    }`}
                  >
                    BAV {g.bavBindus}/8
                  </span>
                )}
                {g.kakshyaLordHi && (
                  <span
                    className={`px-1.5 py-0.5 rounded font-semibold ${
                      g.hasKakshyaBindu
                        ? 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200'
                        : 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant'
                    }`}
                  >
                    {isEn
                      ? `${g.kakshyaLordEn} K${g.kakshyaNumber}${g.hasKakshyaBindu ? ' ✓' : ''}`
                      : `${g.kakshyaLordHi} कक्ष्या${g.hasKakshyaBindu ? ' ✓' : ''}`}
                  </span>
                )}
                {g.vedhaStatus === 'obstructed' && (
                  <span className="px-1.5 py-0.5 rounded font-bold bg-rose-600 text-white">
                    {isEn ? 'Vedha Blocked' : 'वेध बाधित'}
                  </span>
                )}
                {g.vedhaStatus === 'vipreet-relief' && (
                  <span className="px-1.5 py-0.5 rounded font-bold bg-amber-600 text-white">
                    {isEn ? 'Vipreet Relief' : 'विपरीत वेध रक्षा'}
                  </span>
                )}
                {g.isTransitRetrograde && (
                  <span className="px-1.5 py-0.5 rounded font-bold bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200">
                    {isEn ? 'Retro' : 'वक्री'}
                  </span>
                )}
                {g.isTransitCombust && (
                  <span className="px-1.5 py-0.5 rounded font-bold bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200">
                    {isEn ? 'Combust' : 'अस्त'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn ? g.effectNoteEn : g.effectNoteHi}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Best Time Windows Today */}
      <section className="rounded-2xl border border-amber-200/90 dark:border-amber-800/80 bg-gradient-to-r from-amber-50/70 via-orange-50/40 to-amber-50/70 dark:from-amber-950/25 dark:via-dark-surface-container dark:to-amber-950/25 p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-950 dark:text-amber-100 font-bold text-xs sm:text-sm">
            <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[20px]" aria-hidden="true">
              wb_sunny
            </span>
            <span>{isEn ? 'Recommended Peak Muhurat Slots Today:' : 'आज के अनुशंसित सर्वश्रेष्ठ समय अंतराल:'}</span>
          </div>
          <span className="text-[11px] text-amber-900/80 dark:text-amber-200/80">
            {evaluation.bestTimeSlotsToday.length} {isEn ? 'windows' : 'शुभ मुहूर्त काल'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {evaluation.bestTimeSlotsToday.map((slot) => (
            <div
              key={slot.id}
              className="p-3 rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-white/95 dark:bg-dark-surface-container text-xs flex flex-col justify-between gap-2 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-extrabold text-amber-950 dark:text-amber-100 text-xs truncate">
                    {isEn ? slot.titleEn : slot.titleHi}
                  </span>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-amber-600 text-white tabular-nums">
                    {slot.score}%
                  </span>
                </div>
                <div className="text-amber-800 dark:text-amber-300 font-mono tabular-nums font-bold text-xs mt-1">
                  ⏰ {slot.timeRange}
                </div>
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                {isEn ? slot.guidanceEn : slot.guidanceHi}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Horizon Outlook: Day-by-Day Forecast (Week, Month or Quarter) */}
      <section className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
        <div className="flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[20px]" aria-hidden="true">
              date_range
            </span>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Upcoming Days Outlook for "${activeActivityMeta.titleEn}"`
                : `"${activeActivityMeta.titleHi}" हेतु आगामी दिनों का गोचर दृश्य`}
            </h4>
          </div>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {evaluation.horizonForecast.length} {isEn ? 'days analyzed' : 'दिनों का पूर्वानुमान'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {evaluation.horizonForecast.map((hf) => {
            const isSelected = selectedDate.toDateString() === hf.date.toDateString();
            return (
              <div
                key={hf.dateKey}
                onClick={() => onSelectDate?.(hf.date)}
                className={`p-2.5 rounded-xl border text-center flex flex-col justify-between gap-1.5 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 ring-2 ring-indigo-500/40'
                    : hf.verdict === 'favorable'
                      ? 'border-emerald-300/80 dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 hover:border-emerald-500'
                      : hf.verdict === 'moderate'
                        ? 'border-amber-200 dark:border-amber-800 bg-amber-50/30 dark:bg-amber-950/20 hover:border-amber-400'
                        : 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-white/60 dark:bg-dark-surface-container-low'
                } motion-reduce:transition-none`}
              >
                <div>
                  <div className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    {hf.date.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' })}
                  </div>
                  <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {hf.dayLabelHi}
                  </div>
                </div>

                <div
                  className={`text-base font-extrabold tabular-nums my-0.5 ${
                    hf.verdict === 'favorable'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : hf.verdict === 'moderate'
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {hf.score}%
                </div>

                <div className="text-[9.5px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {hf.nakshatraHi}
                </div>

                <span
                  className={`px-1 py-0.5 rounded text-[10px] font-bold uppercase ${
                    hf.verdict === 'favorable'
                      ? 'bg-emerald-600 text-white'
                      : hf.verdict === 'moderate'
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                        : 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200'
                  }`}
                >
                  {hf.verdict === 'favorable' ? 'उत्तम' : hf.verdict === 'moderate' ? 'मध्यम' : 'वर्जित'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Most Beneficial Planet According to Kundali for This Activity */}
      <section className="rounded-2xl border border-indigo-200/90 dark:border-indigo-800/80 bg-gradient-to-br from-indigo-50/80 via-white to-amber-50/60 dark:from-indigo-950/35 dark:via-dark-surface-container dark:to-amber-950/20 p-4 sm:p-5 flex flex-col gap-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-indigo-200/70 dark:border-indigo-800/50 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-sm">
              {evaluation.mostBeneficialPlanet.symbol}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Most Beneficial Planet in Your Kundali:' : 'आपकी कुंडली के अनुसार सर्वाधिक लाभकारी ग्रह:'}{' '}
                  <span className="text-indigo-700 dark:text-indigo-300">
                    {isEn ? evaluation.mostBeneficialPlanet.nameEn : evaluation.mostBeneficialPlanet.nameHi}
                  </span>
                </h4>
                {evaluation.mostBeneficialPlanet.isYogakaraka && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white">
                    {isEn ? 'Yogakaraka' : 'योगकारक ग्रह'}
                  </span>
                )}
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {isEn ? evaluation.mostBeneficialPlanet.roleSummaryEn : evaluation.mostBeneficialPlanet.roleSummaryHi}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-dark-surface-container border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold text-indigo-900 dark:text-indigo-200 shrink-0 self-start sm:self-auto">
            {kundali.lagnaRashiNameHi} {isEn ? 'Lagna' : 'लग्न'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white/85 dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">auto_awesome</span>
              <span>{isEn ? 'Natal Kundali Position' : 'जन्मकुंडली में स्थिति'}</span>
            </span>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? evaluation.mostBeneficialPlanet.natalPlacementSummaryEn : evaluation.mostBeneficialPlanet.natalPlacementSummaryHi}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/85 dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">orbit</span>
              <span>{isEn ? 'Live Gochar Support' : 'वर्तमान गोचर प्रभाव'}</span>
            </span>
            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? evaluation.mostBeneficialPlanet.currentGocharStatusEn : evaluation.mostBeneficialPlanet.currentGocharStatusHi}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {!isHidden('day-number-color') && (
          <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50">
            <span className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300 block">
              {isEn ? 'Colour for this task' : 'इस काम के लिए रंग'}
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? evaluation.mostBeneficialPlanet.favorableColorEn : evaluation.mostBeneficialPlanet.favorableColorHi}
            </span>
          </div>
          )}
          {!isHidden('vastu-lagna') && (
          <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50">
            <span className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300 block">
              {isEn ? 'Lucky Direction' : 'शुभ दिशा'}
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? evaluation.mostBeneficialPlanet.favorableDirectionEn : evaluation.mostBeneficialPlanet.favorableDirectionHi}
            </span>
          </div>
          )}
          {!isHidden('gemstones') && (
          <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50">
            <span className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300 block">
              {isEn ? 'Gem / Metal' : 'रत्न / धातु'}
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface line-clamp-1">
              {isEn ? evaluation.mostBeneficialPlanet.favorableGemstoneOrMetalEn : evaluation.mostBeneficialPlanet.favorableGemstoneOrMetalHi}
            </span>
          </div>
          )}
          <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/50">
            <span className="text-[10px] font-bold uppercase text-indigo-800 dark:text-indigo-300 block">
              {isEn ? 'Beej Mantra' : 'बीज मंत्र'}
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface font-serif text-[11px]">
              {evaluation.mostBeneficialPlanet.favorableMantraHi}
            </span>
          </div>
        </div>

        <p className="text-xs text-indigo-950 dark:text-indigo-100 bg-indigo-100/70 dark:bg-indigo-900/40 px-3 py-2 rounded-xl leading-relaxed flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-indigo-700 dark:text-indigo-300 shrink-0" aria-hidden="true">tips_and_updates</span>
          <span>{isEn ? evaluation.mostBeneficialPlanet.activationGuidanceEn : evaluation.mostBeneficialPlanet.activationGuidanceHi}</span>
        </p>
      </section>

      {/* Deep Reasoning & Expected Effects Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: Why This Verdict? (Astrological Reasoning) */}
        <div className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[20px]" aria-hidden="true">psychology</span>
              <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Astrological Reasoning (Why Now?)' : 'ज्योतिषीय कारण एवं आधार विश्लेषण'}
              </h4>
            </div>
            <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200">
              {isEn ? 'Root Factors' : 'मुख्य कारण'}
            </span>
          </div>

          <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface bg-light-surface-container/70 dark:bg-dark-surface-container-high/70 p-3 rounded-xl leading-relaxed">
            {isEn ? evaluation.detailedReason.headlineEn : evaluation.detailedReason.headlineHi}
          </p>

          <ul className="space-y-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {(isEn ? evaluation.detailedReason.keyDriversEn : evaluation.detailedReason.keyDriversHi).map((driver, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[15px] text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" aria-hidden="true">arrow_right</span>
                <span className="leading-relaxed">{driver}</span>
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-2.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 space-y-1.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <div>
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Natal House & Lord: ' : 'जन्मकुंडली भाव व स्वामी: '}
              </strong>
              {isEn ? evaluation.detailedReason.houseAndLordFactorEn : evaluation.detailedReason.houseAndLordFactorHi}
            </div>
            <div>
              <strong className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Transit Trigger: ' : 'गोचर प्रेरक: '}
              </strong>
              {isEn ? evaluation.detailedReason.transitTriggerEn : evaluation.detailedReason.transitTriggerHi}
            </div>
          </div>
        </div>

        {/* Card 2: Expected Effects (Positive Outcomes vs Risks) */}
        <div className="rounded-2xl border border-light-outline-variant/80 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-emerald-600 dark:text-emerald-400 text-[20px]" aria-hidden="true">monitoring</span>
              <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Expected Effects & Risk Radar' : 'संभावित प्रभाव, लाभ व जोखिम'}
              </h4>
            </div>
            <span className="text-[10.5px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
              {isEn ? 'Impact Forecast' : 'फल कथन'}
            </span>
          </div>

          <div className="flex flex-col gap-3 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-800/60">
              <div className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5 mb-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">trending_up</span>
                <span>{isEn ? 'Favorable Outcomes & Gains' : 'शुभ प्रभाव व संभावित लाभ'}</span>
              </div>
              <ul className="space-y-1.5 text-emerald-950/90 dark:text-emerald-100/90">
                {(isEn ? evaluation.expectedEffects.positiveGainsEn : evaluation.expectedEffects.positiveGainsHi).map((gain, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓</span>
                    <span className="leading-relaxed">{gain}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-800/60">
              <div className="font-bold text-rose-900 dark:text-rose-200 flex items-center gap-1.5 mb-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">gpp_maybe</span>
                <span>{isEn ? 'Potential Friction & Pitfalls' : 'संभावित अवरोध व सावधानी क्षेत्र'}</span>
              </div>
              <ul className="space-y-1.5 text-rose-950/90 dark:text-rose-100/90">
                {(isEn ? evaluation.expectedEffects.risksAndPitfallsEn : evaluation.expectedEffects.risksAndPitfallsHi).map((risk, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-rose-600 dark:text-rose-400 font-bold">!</span>
                    <span className="leading-relaxed">{risk}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Remedies & Essential Precautions Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Vedic Remedies (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20 p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-amber-200/70 dark:border-amber-800/50 pb-2">
            <div className="flex items-center gap-2 text-amber-950 dark:text-amber-100 font-bold text-sm sm:text-base">
              <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[20px]" aria-hidden="true">auto_fix_high</span>
              <span>{isEn ? 'Tailored Vedic Remedies (Upaya)' : 'कार्य सिद्धि हेतु विशेष वैदिक उपाय'}</span>
            </div>
            <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              {evaluation.remediesList.length} {isEn ? 'remedies' : 'उपाय'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {evaluation.remediesList.map((rem, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-white/95 dark:bg-dark-surface-container border border-amber-200/80 dark:border-amber-800/60 flex flex-col gap-1 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold text-amber-950 dark:text-amber-100">
                  <span className="material-symbols-outlined text-[16px] text-amber-600 dark:text-amber-400" aria-hidden="true">{rem.icon}</span>
                  <span>{isEn ? rem.titleEn : rem.titleHi}</span>
                </div>
                <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? rem.descEn : rem.descHi}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Essential Precautions (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-rose-200/90 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20 p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-rose-200/70 dark:border-rose-800/50 pb-2">
            <div className="flex items-center gap-2 text-rose-950 dark:text-rose-100 font-bold text-sm sm:text-base">
              <span className="material-symbols-outlined text-rose-600 dark:text-rose-400 text-[20px]" aria-hidden="true">shield</span>
              <span>{isEn ? 'Essential Precautions' : 'आवश्यक सावधानियाँ (परहेज)'}</span>
            </div>
            <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-300">
              {evaluation.precautionsList.length} {isEn ? 'checks' : 'नियम'}
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {evaluation.precautionsList.map((pre, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-white/95 dark:bg-dark-surface-container border border-rose-200/80 dark:border-rose-800/60 flex items-start gap-2.5 text-xs"
              >
                <span className="material-symbols-outlined text-[18px] text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true">{pre.icon}</span>
                <div>
                  <div className="font-bold text-rose-950 dark:text-rose-100">
                    {isEn ? pre.titleEn : pre.titleHi}
                  </div>
                  <p className="text-[11.5px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mt-0.5">
                    {isEn ? pre.descEn : pre.descHi}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Classical Jyotish & Muhurat Scripture References */}
      <section className="rounded-2xl border border-light-outline-variant/90 dark:border-dark-outline-variant/80 bg-light-surface-container-lowest dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[20px]" aria-hidden="true">menu_book</span>
            <h4 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Classical Jyotish & Muhurat Shastra References' : 'शास्त्रीय ग्रंथ प्रमाण एवं सूत्र संदर्भ'}
            </h4>
          </div>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Authentic Scriptural Basis' : 'प्रामाणिक वैदिक ग्रंथ आधार'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {evaluation.classicalReferences.map((ref, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 flex flex-col justify-between gap-2 text-xs"
            >
              <div>
                <div className="font-bold text-indigo-950 dark:text-indigo-100 text-xs">
                  {isEn ? ref.textNameEn : ref.textNameHi}
                </div>
                <div className="text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300 mt-0.5">
                  {isEn ? ref.chapterOrContextEn : ref.chapterOrContextHi}
                </div>
                {ref.shlokaSanskrit && (
                  <p className="font-serif italic text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50/70 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg border border-amber-200/50 dark:border-amber-800/40 mt-2 leading-relaxed">
                    “{ref.shlokaSanskrit}”
                  </p>
                )}
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 leading-relaxed">
                  {isEn ? ref.meaningEn : ref.meaningHi}
                </p>
              </div>
              <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-800/40 text-[10.5px] font-semibold text-indigo-900 dark:text-indigo-200">
                ✓ {isEn ? ref.ruleApplicationEn : ref.ruleApplicationHi}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Spiritual Alignment & Sankalp Mantra Card */}
      <section className="rounded-2xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/60 dark:bg-teal-950/30 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">spa</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-900 dark:text-teal-200">
                {isEn ? 'Spiritual Alignment & Sankalp Mantra:' : 'कार्य सिद्धि हेतु संकल्प व इष्ट मंत्र:'}
              </span>
              <span className="text-[11px] font-semibold text-teal-800 dark:text-teal-300 bg-teal-100 dark:bg-teal-900/60 px-2 py-0.5 rounded-full">
                अधिष्ठाता: {evaluation.remedyAndSankalp.deityHi}
              </span>
            </div>
            <p className="font-serif text-sm font-semibold text-teal-950 dark:text-teal-100 mt-1">
              {evaluation.remedyAndSankalp.sankalpMantraHi}
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              💡 {isEn ? evaluation.remedyAndSankalp.practicalTipEn : evaluation.remedyAndSankalp.practicalTipHi}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCopyMantra(evaluation.remedyAndSankalp.sankalpMantraHi)}
          className="shrink-0 px-3.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-dark-surface-container text-xs font-bold text-teal-900 dark:text-teal-200 hover:bg-teal-100/60 transition-colors inline-flex items-center gap-1.5 self-start md:self-auto min-h-[36px]"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {copiedMantra ? 'check' : 'content_copy'}
          </span>
          <span>{copiedMantra ? (isEn ? 'Copied' : 'कॉपी हुआ') : (isEn ? 'Copy Mantra' : 'मंत्र कॉपी करें')}</span>
        </button>
      </section>
    </div>
  );
};
