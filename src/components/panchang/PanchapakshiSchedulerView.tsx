import React, { useMemo, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { NAKSHATRA_NAMES_HI } from '../../lib/vedicKundali';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  PakshiIntentFilter,
  buildPanchapakshiSchedule,
} from '../../lib/panchapakshi';

interface PanchapakshiSchedulerViewProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
}

const INTENT_TABS: { id: PakshiIntentFilter; labelHi: string; labelEn: string }[] = [
  { id: 'all', labelHi: 'सभी प्रहर', labelEn: 'All Yamas' },
  { id: 'focus', labelHi: 'गहन एकाग्रता व निर्णय', labelEn: 'Deep Focus' },
  { id: 'dialogue', labelHi: 'संवाद व बैठक', labelEn: 'Dialogue & Meetings' },
  { id: 'routine', labelHi: 'दैनिक व रचनात्मक कार्य', labelEn: 'Routine & Creative' },
  { id: 'rest', labelHi: 'विश्राम व ध्यान', labelEn: 'Rest & Reflection' },
];

export const PanchapakshiSchedulerView: React.FC<PanchapakshiSchedulerViewProps> = ({
  panchang,
  nowMinutes,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { kundali } = useUserProfile();

  const natalMoon = kundali.planets.find((p) => p.key === 'moon');
  const natalSun = kundali.planets.find((p) => p.key === 'sun');
  const defaultNakIdx = natalMoon?.nakshatraIndex ?? 0;
  const defaultBirthIsShukla = useMemo(() => {
    if (!natalMoon || !natalSun) return true;
    const diff = ((natalMoon.siderealLon - natalSun.siderealLon) % 360 + 360) % 360;
    return diff < 180;
  }, [natalMoon, natalSun]);

  const [useCustomOverride, setUseCustomOverride] = useState(false);
  const [customNakIdx, setCustomNakIdx] = useState(defaultNakIdx);
  const [customBirthShukla, setCustomBirthShukla] = useState(defaultBirthIsShukla);
  const [intentFilter, setIntentFilter] = useState<PakshiIntentFilter>('all');

  const activeNakIdx = useCustomOverride ? customNakIdx : defaultNakIdx;
  const activeBirthShukla = useCustomOverride ? customBirthShukla : defaultBirthIsShukla;

  const schedule = useMemo(
    () =>
      buildPanchapakshiSchedule({
        panchang,
        janmaNakshatraIndex: activeNakIdx,
        birthIsShukla: activeBirthShukla,
        nowMinutes,
      }),
    [panchang, activeNakIdx, activeBirthShukla, nowMinutes]
  );

  const filteredSlots = useMemo(
    () => schedule.slots.filter((s) => s.activity.intentMatch.includes(intentFilter)),
    [schedule.slots, intentFilter]
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Top Overview */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'पंचपक्षी शास्त्र — दैनिक कार्य-समय व ऊर्जा दर्शक',
                'Panchapakshi Shastra — Daily Energy Micro-Scheduler'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {pickLang(
                languageMode,
                'आपके जन्म नक्षत्र और पक्ष के आधार पर पंचपक्षी अवस्थाएँ (शासन, भोजन, गमन, निद्रा, मरण) और वर्तमान होरा के साथ दिन-रात्रि के १० याम।',
                'Maps your birth bird’s 5 classical states (Rule, Eat, Walk, Sleep, Stillness) across today’s 5 Day & 5 Night Yamas overlaid with live Hora.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setUseCustomOverride((v) => !v)}
            className="px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
          >
            {useCustomOverride
              ? pickLang(languageMode, 'मेरी कुंडली पर लौटें', 'Use My Kundali')
              : pickLang(languageMode, 'अन्य नक्षत्र जाँचें', 'Test Other Nakshatra')}
          </button>
        </div>

        {useCustomOverride && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{pickLang(languageMode, 'जन्म नक्षत्र', 'Janma Nakshatra')}</span>
              <select aria-label="Select option"
                value={customNakIdx}
                onChange={(e) => setCustomNakIdx(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface"
              >
                {NAKSHATRA_NAMES_HI.map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{pickLang(languageMode, 'जन्म पक्ष', 'Birth Paksha')}</span>
              <select aria-label="Select option"
                value={customBirthShukla ? 'shukla' : 'krishna'}
                onChange={(e) => setCustomBirthShukla(e.target.value === 'shukla')}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="shukla">{pickLang(languageMode, 'शुक्ल पक्ष', 'Shukla Paksha')}</option>
                <option value="krishna">{pickLang(languageMode, 'कृष्ण पक्ष', 'Krishna Paksha')}</option>
              </select>
            </label>
          </div>
        )}

        {/* Birth Bird & Live Current Yama Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="p-4 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface dark:bg-dark-surface flex flex-col gap-1">
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'आपका जन्म पक्षी', 'Your Natal Pakshi')} ·{' '}
              {NAKSHATRA_NAMES_HI[activeNakIdx]} ({activeBirthShukla ? 'शुक्ल' : 'कृष्ण'})
            </span>
            <span className="text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? schedule.userBird.nameEn : schedule.userBird.nameHi}
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? schedule.userBird.elementEn : schedule.userBird.elementHi} ·{' '}
              {isEn ? schedule.userBird.natureEn : schedule.userBird.natureHi}
            </span>
          </div>

          <div className="p-4 rounded-lg border border-emerald-500/40 bg-light-surface dark:bg-dark-surface flex flex-col gap-1">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {pickLang(languageMode, 'वर्तमान सक्रिय याम', 'Active Yama Right Now')} ·{' '}
              <span className="font-mono tabular-nums">{schedule.currentSlot.timeRangeLabel}</span>
            </span>
            <span className="text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? schedule.currentSlot.activity.nameEn
                : schedule.currentSlot.activity.nameHi}{' '}
              <span className="font-mono tabular-nums text-sm">
                ({schedule.currentSlot.activity.strengthPct}%)
              </span>
            </span>
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'होरा:', 'Hora:')} {schedule.currentSlot.horaPlanetHi} ·{' '}
              {isEn
                ? schedule.currentSlot.activity.bestForEn
                : schedule.currentSlot.activity.bestForHi}
            </span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {pickLang(
            languageMode,
            `आज दिन का शासक पक्षी ${schedule.dayRulingBird.nameHi}, रात का ${schedule.nightRulingBird.nameHi}।${schedule.isUserBirdDyingToday ? ' आज आपके पक्षी का कमज़ोर वार है, इसलिए अच्छे याम भी थोड़े हल्के मानें।' : ''} स्रोत: डॉ. पुलिप्पाणि की पंच पक्षी पुस्तक (1993), जो पुराने तमिल श्लोकों पर बनी है।`,
            `Ruling bird today: ${schedule.dayRulingBird.nameEn} by day, ${schedule.nightRulingBird.nameEn} by night.${schedule.isUserBirdDyingToday ? ' This is a weak weekday for your bird, so take even good Yamas a little lightly.' : ''} Source: Dr Pulippani’s Pancha Pakshi manual (1993), based on old Tamil verses.`
          )}
        </p>

        {/* Plain-Language & Daily Work Implementation for Current Bird Yama */}
        <div className="rounded-lg border border-emerald-600/25 dark:border-emerald-400/25 bg-emerald-50/60 dark:bg-emerald-950/20 p-3.5 text-xs leading-relaxed flex flex-col gap-1">
          <span className="font-bold text-emerald-800 dark:text-emerald-300">
            {pickLang(
              languageMode,
              'अभी काम व जीवन में कैसे उपयोग करें',
              'In Plain Words · How to Use This Bird State Right Now'
            )}
          </span>
          <p className="text-light-on-surface dark:text-dark-on-surface">
            {schedule.currentSlot.activity.strengthPct >= 75
              ? pickLang(
                  languageMode,
                  `इस समय आपका जन्म पक्षी (${schedule.userBird.nameHi}) उच्च ऊर्जा अवस्था (${schedule.currentSlot.activity.nameHi} · ${schedule.currentSlot.activity.strengthPct}%) में है—यानी निर्णय, फ़ोन कॉल, मीटिंग और महत्वपूर्ण पहल में सहज सफलता मिलेगी।`,
                  `Your birth bird (${schedule.userBird.nameEn}) is in a high-energy state (${schedule.currentSlot.activity.nameEn} · ${schedule.currentSlot.activity.strengthPct}%)—handle key talks, launches, and hard focus tasks right now.`
                )
              : schedule.currentSlot.activity.strengthPct >= 50
                ? pickLang(
                    languageMode,
                    `अभी ${schedule.currentSlot.activity.nameHi} याम (${schedule.currentSlot.activity.strengthPct}%) में मध्यम व स्थिर गति है—रोज़मर्रा के काम, यात्रा, फ़ॉलो-अप व टीम समन्वय के लिए श्रेष्ठ।`,
                    `Your ${schedule.currentSlot.activity.nameEn} Yama (${schedule.currentSlot.activity.strengthPct}%) gives steady cruising speed—great for execution, errands, and teamwork.`
                  )
                : pickLang(
                    languageMode,
                    `अभी ${schedule.currentSlot.activity.nameHi} विश्राम याम (${schedule.currentSlot.activity.strengthPct}%) है—नए जोखिम या बहस टालकर पढ़ने, योजना बनाने व शांत आराम के लिए उपयोग करें।`,
                    `Your ${schedule.currentSlot.activity.nameEn} Yama (${schedule.currentSlot.activity.strengthPct}%) is a low-tide recovery phase—defer tough debates and favor quiet planning or rest.`
                  )}
          </p>
        </div>
      </section>

      {/* Filter & 10-Yama Timeline */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            {INTENT_TABS.map((tab) => {
              const active = intentFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setIntentFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? tab.labelEn : tab.labelHi}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {panchang.pakshaHi} · {panchang.weekdayHi}
          </span>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Panchapakshi Scheduler View data table" className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  {pickLang(languageMode, 'याम व समय', 'Yama & Time')}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {pickLang(languageMode, 'पक्षी अवस्था', 'State')}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">
                  {pickLang(languageMode, 'ऊर्जा', 'Strength')}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {pickLang(languageMode, 'होरा', 'Hora')}
                </th>
                <th scope="col" className="py-2.5 pl-3 font-semibold">
                  {pickLang(languageMode, 'उपयुक्त कार्य', 'Recommended Activity')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {filteredSlots.map((slot) => (
                <tr
                  key={slot.id}
                  className={
                    slot.isCurrent
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 font-medium'
                      : 'hover:bg-light-surface-container/50 dark:hover:bg-dark-surface-container/40'
                  }
                >
                  <td className="py-3 pr-3 whitespace-nowrap">
                    <div className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      {slot.timeRangeLabel}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {slot.period === 'day'
                        ? pickLang(languageMode, `दिन याम ${slot.yamaIndex}`, `Day Yama ${slot.yamaIndex}`)
                        : pickLang(languageMode, `रात्रि याम ${slot.yamaIndex}`, `Night Yama ${slot.yamaIndex}`)}
                      {slot.isCurrent ? pickLang(languageMode, ' · अभी सक्रिय', ' · Now') : ''}
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={`font-semibold ${
                        slot.activity.tier === 'peak'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : slot.activity.tier === 'good'
                          ? 'text-sky-700 dark:text-sky-400'
                          : slot.activity.tier === 'moderate'
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isEn ? slot.activity.nameEn : slot.activity.nameHi}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {slot.activity.strengthPct}%
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {slot.horaPlanetHi}
                  </td>
                  <td className="py-3 pl-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? slot.activity.bestForEn : slot.activity.bestForHi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
