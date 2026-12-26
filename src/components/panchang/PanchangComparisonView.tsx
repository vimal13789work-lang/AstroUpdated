import { daySkyKundali } from '../../lib/daySky';
import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import {
  calculateVedicPanchang,
  formatDateFullHi,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import { calculateVedicKundali } from '../../lib/vedicKundali';
import { computeTarabala } from '../../lib/dailyRashifal';
import { evaluateChandrabala } from '../../lib/multiPersonMuhurat';
import { skyAt } from '../../lib/muhuratRules';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';

interface PanchangComparisonViewProps {
  selectedDate: Date;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onInspectDate: (date: Date) => void;
}

function toInputDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseInputDateStr(str: string, fallback: Date): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return fallback;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12, 0, 0);
  return Number.isNaN(dt.getTime()) ? fallback : dt;
}

export const PanchangComparisonView: React.FC<PanchangComparisonViewProps> = ({
  selectedDate,
  city,
  languageMode,
  onInspectDate,
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali } = useUserProfile();

  const [dateAStr, setDateAStr] = useState<string>(() => toInputDateStr(selectedDate));
  const [dateBStr, setDateBStr] = useState<string>(() => {
    if (profile.birthDateStr && /^\d{4}-\d{2}-\d{2}$/.test(profile.birthDateStr)) {
      return profile.birthDateStr;
    }
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + 1);
    return toInputDateStr(next);
  });

  const dateA = useMemo(() => parseInputDateStr(dateAStr, selectedDate), [dateAStr, selectedDate]);
  const dateB = useMemo(() => parseInputDateStr(dateBStr, selectedDate), [dateBStr, selectedDate]);

  const panchangA = useMemo(() => calculateVedicPanchang(dateA, city), [dateA, city]);
  const panchangB = useMemo(() => calculateVedicPanchang(dateB, city), [dateB, city]);

  const transitA = useMemo(
    () =>
      daySkyKundali(dateA, city, 'Date A'),
    [dateA, city]
  );
  const transitB = useMemo(
    () =>
      daySkyKundali(dateB, city, 'Date B'),
    [dateB, city]
  );

  const natalMoon = kundali.planets.find((p) => p.key === 'moon');
  const natalNakIdx = natalMoon?.nakshatraIndex ?? 0;
  const natalRashiIdx = natalMoon?.rashiIndex ?? 0;

  const personalA = useMemo(
    () => ({
      tara: computeTarabala(natalNakIdx, panchangA.moonLongitude),
      chandra: evaluateChandrabala(natalRashiIdx, skyAt(panchangA, panchangA.sunriseMinutes)),
    }),
    [natalNakIdx, natalRashiIdx, panchangA]
  );

  const personalB = useMemo(
    () => ({
      tara: computeTarabala(natalNakIdx, panchangB.moonLongitude),
      chandra: evaluateChandrabala(natalRashiIdx, skyAt(panchangB, panchangB.sunriseMinutes)),
    }),
    [natalNakIdx, natalRashiIdx, panchangB]
  );

  const applyPreset = (preset: 'birth' | 'tomorrow' | 'month' | 'year') => {
    const base = new Date(selectedDate);
    setDateAStr(toInputDateStr(base));
    if (preset === 'birth' && profile.birthDateStr) {
      setDateBStr(profile.birthDateStr);
      return;
    }
    const target = new Date(base);
    if (preset === 'tomorrow') target.setDate(target.getDate() + 1);
    else if (preset === 'month') target.setDate(target.getDate() + 30);
    else target.setFullYear(target.getFullYear() + 1);
    setDateBStr(toInputDateStr(target));
  };

  const getLimb = (p: typeof panchangA, key: string) =>
    p.limbs.find((l) => l.key === key)?.nameHi ?? '—';

  const comparisonRows: {
    labelHi: string;
    labelEn: string;
    valA: string;
    valB: string;
  }[] = [
    {
      labelHi: 'तिथि व पक्ष',
      labelEn: 'Tithi & Paksha',
      valA: `${panchangA.pakshaHi} ${getLimb(panchangA, 'tithi')}`,
      valB: `${panchangB.pakshaHi} ${getLimb(panchangB, 'tithi')}`,
    },
    {
      labelHi: 'वार',
      labelEn: 'Weekday (Vara)',
      valA: panchangA.weekdayHi,
      valB: panchangB.weekdayHi,
    },
    {
      labelHi: 'नक्षत्र',
      labelEn: 'Nakshatra',
      valA: getLimb(panchangA, 'nakshatra'),
      valB: getLimb(panchangB, 'nakshatra'),
    },
    {
      labelHi: 'योग व करण',
      labelEn: 'Yoga & Karana',
      valA: `${getLimb(panchangA, 'yoga')} · ${getLimb(panchangA, 'karana')}`,
      valB: `${getLimb(panchangB, 'yoga')} · ${getLimb(panchangB, 'karana')}`,
    },
    {
      labelHi: 'सूर्य व चन्द्र राशि',
      labelEn: 'Sun & Moon Rashi',
      valA: `${panchangA.suryaRashiHi} / ${panchangA.chandraRashiHi}`,
      valB: `${panchangB.suryaRashiHi} / ${panchangB.chandraRashiHi}`,
    },
    {
      labelHi: 'सूर्योदय / सूर्यास्त',
      labelEn: 'Sunrise / Sunset',
      valA: `${formatTimeShortHi(panchangA.sunriseMinutes)} – ${formatTimeShortHi(panchangA.sunsetMinutes)}`,
      valB: `${formatTimeShortHi(panchangB.sunriseMinutes)} – ${formatTimeShortHi(panchangB.sunsetMinutes)}`,
    },
    {
      labelHi: 'चन्द्र प्रकाश',
      labelEn: 'Moon Illumination',
      valA: `${Math.round(panchangA.moonIllumination)}%`,
      valB: `${Math.round(panchangB.moonIllumination)}%`,
    },
    {
      labelHi: 'अयन व ऋतु',
      labelEn: 'Ayana & Ritu',
      valA: `${panchangA.ayanaHi} · ${panchangA.rituHi}`,
      valB: `${panchangB.ayanaHi} · ${panchangB.rituHi}`,
    },
    {
      labelHi: 'आपका ताराबल',
      labelEn: 'Your Tarabala',
      valA: personalA.tara.nameHi,
      valB: personalB.tara.nameHi,
    },
    {
      labelHi: 'आपका चन्द्रबल',
      labelEn: 'Your Chandrabala',
      valA: isEn ? personalA.chandra.labelEn : personalA.chandra.labelHi,
      valB: isEn ? personalB.chandra.labelEn : personalB.chandra.labelHi,
    },
  ];

  const planetDiffRows = useMemo(() => {
    return transitA.planets.map((pA) => {
      const pB = transitB.planets.find((p) => p.key === pA.key) ?? pA;
      const rashiChanged = pA.rashiIndex !== pB.rashiIndex;
      const retroChanged = pA.isRetrograde !== pB.isRetrograde;
      const houseFromMoonA = ((pA.rashiIndex - natalRashiIdx + 12) % 12) + 1;
      const houseFromMoonB = ((pB.rashiIndex - natalRashiIdx + 12) % 12) + 1;

      return {
        key: pA.key,
        nameHi: pA.nameHi,
        symbol: pA.symbol,
        rashiA: `${pA.rashiNameHi} (${pA.degreeFormatted})${pA.isRetrograde ? ' वक्री' : ''}`,
        rashiB: `${pB.rashiNameHi} (${pB.degreeFormatted})${pB.isRetrograde ? ' वक्री' : ''}`,
        houseFromMoonA,
        houseFromMoonB,
        rashiChanged,
        retroChanged,
      };
    });
  }, [transitA.planets, transitB.planets, natalRashiIdx]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Date Controls */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'पंचांग व ग्रह गोचर तुलना (काल-यात्रा विश्लेषण)',
                'Panchang & Gochar Time-Travel Comparison'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {pickLang(
                languageMode,
                'किन्हीं भी दो तिथियों (जैसे आज बनाम जन्म तिथि, या दो शुभ तिथियाँ) के पंचांग, ताराबल और नवग्रह गोचर की सीधी तुलना करें।',
                'Compare any two dates side by side — inspect Panchang limbs, personal Tarabala/Chandrabala, and planetary Rashi shifts.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('birth')}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
            >
              {pickLang(languageMode, 'आज बनाम जन्मदिन', 'Today vs Birth')}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('tomorrow')}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
            >
              {pickLang(languageMode, 'आज बनाम कल', 'Today vs +1d')}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('month')}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
            >
              {pickLang(languageMode, '+३० दिन', '+30 Days')}
            </button>
            <button
              type="button"
              onClick={() => applyPreset('year')}
              className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
            >
              {pickLang(languageMode, '+१ वर्ष', '+1 Year')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex items-end gap-2">
            <label className="flex-1 flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{pickLang(languageMode, 'तिथि A (आधार)', 'Date A (Primary)')}</span>
              <input aria-label="Select date"
                type="date"
                value={dateAStr}
                onChange={(e) => setDateAStr(e.target.value)}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
            <button
              type="button"
              onClick={() => onInspectDate(dateA)}
              className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
            >
              {pickLang(languageMode, 'खोलें', 'Open')}
            </button>
          </div>

          <div className="flex items-end gap-2">
            <label className="flex-1 flex flex-col gap-1 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{pickLang(languageMode, 'तिथि B (तुलना)', 'Date B (Compare)')}</span>
              <input aria-label="Select date"
                type="date"
                value={dateBStr}
                onChange={(e) => setDateBStr(e.target.value)}
                className="min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
            <button
              type="button"
              onClick={() => onInspectDate(dateB)}
              className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
            >
              {pickLang(languageMode, 'खोलें', 'Open')}
            </button>
          </div>
        </div>

        {/* Plain-Language Comparison Summary */}
        <div className="rounded-xl border border-light-primary/25 dark:border-dark-primary/25 bg-light-primary/5 dark:bg-dark-primary/10 px-3.5 py-2.5 text-xs leading-relaxed">
          <p className="text-light-on-surface dark:text-dark-on-surface">
            <strong className="text-light-primary dark:text-dark-primary">
              {pickLang(languageMode, 'आम भाषा में तुलना निष्कर्ष: ', 'Plain Comparison Takeaway: ')}
            </strong>
            {pickLang(
              languageMode,
              `${dateAStr} पर आपका ताराबल "${personalA.tara.nameHi}" व चन्द्रबल "${personalA.chandra.labelHi}" है, जबकि ${dateBStr} पर "${personalB.tara.nameHi}" व "${personalB.chandra.labelHi}" है। कुल ${planetDiffRows.filter((p) => p.rashiChanged).length} ग्रहों की राशि बदली है।`,
              `On ${dateAStr}, your Tarabala is "${personalA.tara.nameHi}" and Chandrabala is "${personalA.chandra.labelEn}"; on ${dateBStr}, it shifts to "${personalB.tara.nameHi}" and "${personalB.chandra.labelEn}" with ${planetDiffRows.filter((p) => p.rashiChanged).length} planetary sign changes.`
            )}
          </p>
          <p className="mt-1 font-medium text-emerald-800 dark:text-emerald-300">
            {pickLang(
              languageMode,
              'दैनिक उपयोग: शुभ व महत्वपूर्ण कामों (यात्रा, मीटिंग, आरंभ) के लिए वह तिथि चुनें जहाँ ताराबल व चन्द्रबल दोनों अनुकूल हों।',
              'Daily Use: Pick the date with stronger personal Tarabala and Chandrabala for important talks, launches, or travel.'
            )}
          </p>
        </div>
      </section>

      {/* Side-by-Side Panchang Matrix */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
        <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          {pickLang(languageMode, 'पंचांग तुलना तालिका', 'Panchang Side-by-Side Matrix')}
        </h3>
        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Vedic Panchang schedule table" className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  {pickLang(languageMode, 'अंग / मानदंड', 'Panchang Limb')}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {formatDateFullHi(dateA)}
                </th>
                <th scope="col" className="py-2.5 pl-3 font-semibold">
                  {formatDateFullHi(dateB)}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {comparisonRows.map((row) => {
                const same = row.valA === row.valB;
                return (
                  <tr key={row.labelEn}>
                    <td className="py-2.5 pr-3 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      {isEn ? row.labelEn : row.labelHi}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      {row.valA}
                    </td>
                    <td
                      className={`py-2.5 pl-3 font-mono tabular-nums ${
                        same
                          ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          : 'font-semibold text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {row.valB}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Navagraha Gochar Diff */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(
              languageMode,
              'नवग्रह गोचर राशि व भाव अंतर',
              'Navagraha Gochar Shift Comparison'
            )}
          </h3>
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'चन्द्र राशि से भाव गणना:', 'Houses from Janma Rashi:')}{' '}
            {kundali.avakahada.janmaRashiHi}
          </span>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Vedic Panchang schedule table" className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="py-2.5 pr-3 font-semibold">
                  {pickLang(languageMode, 'ग्रह', 'Planet')}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {dateAStr}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {dateBStr}
                </th>
                <th scope="col" className="py-2.5 pl-3 font-semibold">
                  {pickLang(languageMode, 'परिवर्तन स्थिति', 'Transit Diff')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
              {planetDiffRows.map((p) => (
                <tr key={p.key}>
                  <td className="py-2.5 pr-3 font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                    {p.symbol} {p.nameHi}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {p.rashiA} · {p.houseFromMoonA}वाँ
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                    {p.rashiB} · {p.houseFromMoonB}वाँ
                  </td>
                  <td className="py-2.5 pl-3 whitespace-nowrap">
                    {p.rashiChanged ? (
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {pickLang(languageMode, 'राशि परिवर्तन', 'Sign Changed')}
                      </span>
                    ) : p.retroChanged ? (
                      <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                        {pickLang(languageMode, 'गति परिवर्तन', 'Motion Changed')}
                      </span>
                    ) : (
                      <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {pickLang(languageMode, 'समान राशि', 'Same Sign')}
                      </span>
                    )}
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
