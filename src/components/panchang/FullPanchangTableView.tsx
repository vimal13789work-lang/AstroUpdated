import { plainPanchangDay, plainShareLines } from '../../lib/plainReading';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import {
  PanchangData,
  QualityLevel,
  formatCoordsHi,
  formatDegreesHi,
  formatDurationHi,
  formatLimbCountdownLabel,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratEventCategoryId,
  buildMonthlyMuhuratSearchData,
  scheduleIdlePanchangPrefetch,
} from '../../lib/vedicMuhuratCalendar';
import {
  buildDayMuhuratsIcsContent,
  buildMuhuratEntriesIcsContent,
  downloadIcsFile,
} from '../../lib/icsExporter';
import { downloadDailyPanchangReport } from '../../lib/panchangReportExporter';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface FullPanchangTableViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  onShiftDate: (deltaDays: number) => void;
  onResetToday: () => void;
  onOpenMuhuratCalendar: (category?: MuhuratEventCategoryId) => void;
  languageMode: AppLanguageMode;
  onOpenShareStudio?: () => void;
}

function qualityTextTone(quality: QualityLevel): string {
  if (quality === 'ati-shubh' || quality === 'shubh') {
    return 'text-light-tertiary dark:text-dark-tertiary';
  }
  if (quality === 'ashubh') {
    return 'text-light-error dark:text-dark-error';
  }
  return 'text-light-secondary dark:text-dark-secondary';
}

export const FullPanchangTableView: React.FC<FullPanchangTableViewProps> = ({
  panchang,
  selectedDate,
  onShiftDate,
  onResetToday,
  onOpenMuhuratCalendar,
  languageMode,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali, dasha } = useUserProfile();
  const [ceremonyFilter, setCeremonyFilter] = useState<'all' | 'vivah' | 'griha-pravesh' | 'vahan-sampatti'>('all');
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'png' | null>(null);
  const [copiedTable, setCopiedTable] = useState(false);

  useEffect(() => {
    scheduleIdlePanchangPrefetch(selectedDate, panchang.city, 3);
  }, [selectedDate, panchang.city]);

  // Pull upcoming ceremony Muhurat highlights for current + next month
  const upcomingCeremonies = useMemo(() => {
    const m1 = buildMonthlyMuhuratSearchData(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      panchang.city
    );
    const nextMonthDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1);
    const m2 = buildMonthlyMuhuratSearchData(
      nextMonthDate.getFullYear(),
      nextMonthDate.getMonth(),
      panchang.city
    );
    const combined = [...m1.allEntries, ...m2.allEntries].filter(
      (e) => e.date.getTime() >= new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()).getTime()
    );

    const catMap = new Map(MUHURAT_EVENT_CATEGORIES.map((c) => [c.id, c]));

    const filtered = combined.filter((entry) => {
      if (ceremonyFilter === 'all') {
        return (
          entry.category === 'vivah' ||
          entry.category === 'griha-pravesh' ||
          entry.category === 'vahan-sampatti' ||
          entry.category === 'vyapar-arambh'
        );
      }
      if (ceremonyFilter === 'vahan-sampatti') {
        return entry.category === 'vahan-sampatti' || entry.category === 'vyapar-arambh';
      }
      return entry.category === ceremonyFilter;
    });

    // Pick top 3 distinct dates/categories for clean 3-column preview strip
    const picked: typeof filtered = [];
    const seen = new Set<string>();
    for (const item of filtered) {
      const key = ceremonyFilter === 'all' ? item.category : item.dateKey;
      if (!seen.has(key)) {
        seen.add(key);
        picked.push(item);
      }
      if (picked.length >= 3) break;
    }

    return picked.map((entry) => ({
      entry,
      categoryMeta: catMap.get(entry.category),
    }));
  }, [selectedDate, panchang.city, ceremonyFilter]);

  const handleDownloadReport = async (format: 'pdf' | 'png') => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      await downloadDailyPanchangReport(panchang, format, {
        userName: profile.name,
        lagnaRashiNameHi: kundali.lagnaRashiNameHi,
        janmaRashiHi: kundali.avakahada.janmaRashiHi,
        janmaNakshatraHi: kundali.avakahada.janmaNakshatraHi,
        activeMahadashaHi: dasha.activeMahadasha.planet.nameHi,
        activeAntardashaHi: dasha.activeAntardasha.planet.nameHi,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportDayIcs = () => {
    const ics = buildDayMuhuratsIcsContent(
      panchang.date,
      panchang.city.nameHi,
      panchang.shubhMuhurats
    );
    const slug = `${panchang.date.getFullYear()}-${String(panchang.date.getMonth() + 1).padStart(2, '0')}-${String(panchang.date.getDate()).padStart(2, '0')}`;
    downloadIcsFile(ics, `surya-panchang-${slug}.ics`);
  };

  const handleCopyTableSummary = async () => {
    const cityLabel = isEn ? panchang.city.nameEn || panchang.city.nameHi : panchang.city.nameHi;
    const limbsText = panchang.limbs
      .map((l) => {
        const ends =
          l.endTimeMinutes !== null
            ? formatTimeShortHi(l.endTimeMinutes)
            : isEn
              ? 'Full Day'
              : 'संपूर्ण दिन';
        return `• ${l.labelHi}: ${l.nameHi} (${ends})`;
      })
      .join('\n');
    const summary = isEn
      ? `Surya Panchang — ${panchang.date.toLocaleDateString('en-IN')} (${cityLabel})\nSamvat: ${panchang.vikramSamvat} | Sunrise: ${formatTimeShortHi(panchang.sunriseMinutes)} | Sunset: ${formatTimeShortHi(panchang.sunsetMinutes)}\n${limbsText}`
      : `सूर्य पंचांग — ${panchang.dateStrHi} (${panchang.weekdayHi}, ${cityLabel})\nविक्रम संवत् ${panchang.vikramSamvat} | सूर्योदय: ${formatTimeShortHi(panchang.sunriseMinutes)} | सूर्यास्त: ${formatTimeShortHi(panchang.sunsetMinutes)}\n${limbsText}`;
    try {
      await navigator.clipboard.writeText(
        [summary, ...plainShareLines(plainPanchangDay(panchang), isEn)].join('\n')
      );
      setCopiedTable(true);
      window.setTimeout(() => setCopiedTable(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Date & Astronomical Metadata Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            {pickLang(languageMode, 'विक्रम संवत्', 'Vikram Samvat')} {panchang.vikramSamvat}
            {' · '}
            {pickLang(languageMode, 'शक संवत्', 'Shaka Samvat')} {panchang.shakaSamvat}
            {' · '}
            {panchang.primaryMonthHi ?? panchang.purnimantaMonthHi} ({panchang.pakshaHi}) · {panchang.rituHi}
            {panchang.elevationMeters && panchang.elevationMeters > 0
              ? ` · ${panchang.elevationMeters}m`
              : ''}
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl lg:text-4xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'संपूर्ण पंचांग तालिका (पञ्चाङ्ग)', 'Full 5-Limbs Panchang Table')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onShiftDate(-1)}
            className="px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors whitespace-nowrap"
          >
            ← {pickLang(languageMode, 'पिछला दिन', 'Prev Day')}
          </button>
          <button
            type="button"
            onClick={onResetToday}
            className="px-3.5 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            {pickLang(languageMode, 'आज', 'Today')} · {panchang.dateStrHi}
          </button>
          <button
            type="button"
            onClick={() => onShiftDate(1)}
            className="px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors whitespace-nowrap"
          >
            {pickLang(languageMode, 'अगला दिन', 'Next Day')} →
          </button>
        </div>
      </section>

      {/* Sun / Moon Rise & Set + Astronomical Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1">
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'सूर्योदय · सूर्यास्त', 'Sunrise · Sunset')}
          </span>
          <span className="font-mono text-base sm:text-lg font-semibold tabular-nums text-light-secondary dark:text-dark-secondary">
            {formatTimeShortHi(panchang.sunriseMinutes)} – {formatTimeShortHi(panchang.sunsetMinutes)}
          </span>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'दिनमान:', 'Day:')} {formatDurationHi(panchang.dayDurationMinutes)}
          </span>
        </div>

        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1">
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'चन्द्रोदय · चन्द्रास्त', 'Moonrise · Moonset')}
          </span>
          <span className="font-mono text-base sm:text-lg font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {panchang.moonriseMinutes !== null ? formatTimeShortHi(panchang.moonriseMinutes) : '—'}
            {' · '}
            {panchang.moonsetMinutes !== null ? formatTimeShortHi(panchang.moonsetMinutes) : '—'}
          </span>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
            {pickLang(languageMode, 'चन्द्र प्रकाश:', 'Illum:')} {Math.round(panchang.moonIllumination)}%
          </span>
        </div>

        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1">
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'सूर्य व चन्द्र राशि', 'Sun & Moon Rashi')}
          </span>
          <span className="text-base sm:text-lg font-semibold text-light-primary dark:text-dark-primary">
            {panchang.suryaRashiHi} · {panchang.chandraRashiHi}
          </span>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
            {pickLang(languageMode, 'लाहिड़ी अयनांश:', 'Lahiri:')} {formatDegreesHi(panchang.ayanamsa)}
          </span>
        </div>

        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-1">
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'दिशा शूल · अयन', 'Disha Shool · Ayana')}
          </span>
          <span className="text-base sm:text-lg font-semibold text-light-tertiary dark:text-dark-tertiary">
            {panchang.dishaShoolHi} · {panchang.ayanaHi}
          </span>
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
            {panchang.chandraNivasHi} · {panchang.agniVaasHi}
          </span>
        </div>
      </section>

      {/* Detailed 5-Limbs Panchang Table */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'पंचांग के पाँच अंग (सविस्तार तालिका)', 'Detailed 5-Limbs Panchang Table')}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? panchang.city.nameEn : panchang.city.nameHi} ({formatCoordsHi(panchang.city.lat, panchang.city.lon)}) · {pickLang(languageMode, 'पूर्णिमान्त:', 'Purnimanta:')} {panchang.purnimantaMonthHi} · {pickLang(languageMode, 'अमान्त:', 'Amanta:')} {panchang.amantaMonthHi}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyTableSummary}
              className={`inline-flex items-center gap-1 px-3 min-h-[36px] rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                copiedTable
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
              title={pickLang(languageMode, '५-अंग पंचांग सारांश कॉपी करें', 'Copy 5-Limbs Panchang Summary')}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {copiedTable ? 'check' : 'content_copy'}
              </span>
              <span>
                {copiedTable
                  ? pickLang(languageMode, 'कॉपी हुआ', 'Copied')
                  : pickLang(languageMode, 'कॉपी', 'Copy')}
              </span>
            </button>
            {onOpenShareStudio && (
              <button
                type="button"
                onClick={onOpenShareStudio}
                className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg border border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary text-xs font-semibold hover:bg-light-primary/20 dark:hover:bg-dark-primary/20 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                title={pickLang(languageMode, 'विजुअल शेयर कार्ड स्टूडियो खोलें', 'Open Visual Share Card Studio')}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">auto_awesome_mosaic</span>
                <span>{pickLang(languageMode, 'सोशल कार्ड', 'Social Card')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleExportDayIcs}
              className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">calendar_add_on</span>
              <span>.ics</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadReport('pdf')}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap disabled:opacity-50 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">picture_as_pdf</span>
              <span>{exportingFormat === 'pdf' ? '...' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownloadReport('png')}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1 px-3 min-h-[36px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">image</span>
              <span>{exportingFormat === 'png' ? '...' : 'PNG'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-x-auto overscroll-x-contain">
          <table aria-label="Vedic Panchang schedule table" className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="px-5 py-3 font-medium whitespace-nowrap">
                  {pickLang(languageMode, 'अंग (Limb)', 'Limb (अंग)')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium">
                  {pickLang(languageMode, 'वर्तमान मान व मार्गदर्शन', 'Current Value & Guidance')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium whitespace-nowrap">
                  {pickLang(languageMode, 'देवता / स्वामी', 'Deity / Lord')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium whitespace-nowrap">
                  {pickLang(languageMode, 'श्रेणी', 'Quality')}
                </th>
                <th scope="col" className="px-5 py-3 font-medium text-right whitespace-nowrap">
                  {pickLang(languageMode, 'समाप्ति समय', 'Ends At')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-xs sm:text-sm">
              {panchang.limbs.map((limb, idx) => (
                <tr key={limb.key}>
                  <td className="px-5 py-3.5 align-top whitespace-nowrap font-medium text-light-on-surface dark:text-dark-on-surface">
                    {idx + 1}. {limb.labelHi}
                  </td>
                  <td className="px-5 py-3.5 align-top min-w-[240px]">
                    <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {limb.nameHi}
                      <span className="font-normal text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1.5">
                        ({limb.subInfoHi})
                      </span>
                    </div>
                    {limb.nextNameHi && (
                      <div className="text-[11px] text-light-secondary dark:text-dark-secondary mt-0.5">
                        {pickLang(languageMode, 'तत्पश्चात्:', 'Next:')} {limb.nextNameHi}
                        {limb.key === 'karana' && panchang.karanaSecondEndMinutes !== null
                          ? ` (${formatTimeShortHi(panchang.karanaSecondEndMinutes)} तक)`
                          : ''}
                      </div>
                    )}
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-relaxed">
                      {limb.guidanceHi}
                    </p>
                    <PlainMeaning reading={limb.plain} />
                  </td>
                  <td className="px-5 py-3.5 align-top whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <div>{limb.deityHi}</div>
                    <div className="text-[11px]">{limb.lordHi}</div>
                  </td>
                  <td className="px-5 py-3.5 align-top whitespace-nowrap">
                    <div className={`font-semibold text-xs ${qualityTextTone(limb.quality)}`}>
                      {limb.qualityLabelHi}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {limb.natureHi}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 align-top text-right whitespace-nowrap font-mono tabular-nums font-medium text-light-on-surface dark:text-dark-on-surface">
                    <div>
                      {limb.endTimeMinutes !== null
                        ? formatTimeShortHi(limb.endTimeMinutes)
                        : pickLang(languageMode, 'संपूर्ण दिन', 'Full Day')}
                    </div>
                    {(() => {
                      const countdown = formatLimbCountdownLabel(
                        limb,
                        panchang.sunriseMinutes,
                        isEn
                      );
                      if (!countdown) return null;
                      return (
                        <div className="text-[11px] font-sans font-normal text-light-secondary dark:text-dark-secondary mt-0.5">
                          {countdown}
                        </div>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Complete Auspicious & Inauspicious Windows Table */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <h3 className="font-title text-base font-semibold text-light-tertiary dark:text-dark-tertiary">
            {pickLang(languageMode, 'आज के शुभ मुहूर्त (कार्य सिद्धि)', 'Auspicious Periods Today')}
          </h3>
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-xs sm:text-sm">
            {panchang.shubhMuhurats.map((w) => (
              <div key={w.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">{w.nameHi}</div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{w.subtitleHi}</div>
                </div>
                <span className="font-mono tabular-nums font-medium text-light-tertiary dark:text-dark-tertiary whitespace-nowrap">
                  {formatTimeShortHi(w.startMinutes)} – {formatTimeShortHi(w.endMinutes)}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <h3 className="font-title text-base font-semibold text-light-error dark:text-dark-error">
            {pickLang(languageMode, 'अशुभ एवं सावधानी काल', 'Inauspicious / Caution Periods')}
          </h3>
          <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant text-xs sm:text-sm">
            {panchang.ashubhKaals.map((w) => (
              <div key={w.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">{w.nameHi}</div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{w.subtitleHi}</div>
                </div>
                <span className="font-mono tabular-nums font-medium text-light-error dark:text-dark-error whitespace-nowrap">
                  {formatTimeShortHi(w.startMinutes)} – {formatTimeShortHi(w.endMinutes)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <strong className="text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, `दिशा शूल (${panchang.dishaShoolHi}):`, `Disha Shool (${panchang.dishaShoolHi}):`)}
            </strong>{' '}
            {panchang.dishaShoolRemedyHi}
          </div>
        </article>
      </section>

      {/* Vedic Muhurat Calendar Quick Ceremony Preview Strip */}
      <section className="flex flex-col gap-4 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'आगामी संस्कार व शुभ मुहूर्त', 'Upcoming Ceremony Muhurats')}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                `${panchang.city.nameHi} के स्थानीय सूर्योदय पर आधारित आगामी शुभ तिथियाँ`,
                `Computed for ${panchang.city.nameEn} local sunrise & Kharmas/Chaturmas exclusions`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Ceremony Filters">
            {(
              [
                { id: 'all', hi: 'सभी', en: 'All' },
                { id: 'vivah', hi: 'विवाह', en: 'Vivah' },
                { id: 'griha-pravesh', hi: 'गृह प्रवेश', en: 'Griha Pravesh' },
                { id: 'vahan-sampatti', hi: 'वाहन / व्यापार', en: 'Vahan / Business' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                aria-pressed={ceremonyFilter === btn.id}
                onClick={() => setCeremonyFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  ceremonyFilter === btn.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {isEn ? btn.en : btn.hi}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onOpenMuhuratCalendar(ceremonyFilter === 'all' ? undefined : ceremonyFilter)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
            >
              {pickLang(languageMode, 'पूरा १२-माह कैलेंडर →', 'Full 12-Month Calendar →')}
            </button>
          </div>
        </div>

        {upcomingCeremonies.length === 0 ? (
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 text-center text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(
              languageMode,
              'वर्तमान व आगामी माह में चातुर्मास/खरमास के कारण इस संस्कार हेतु मुहूर्त उपलब्ध नहीं हैं — १२-माह कैलेंडर में आगे के महीने देखें।',
              'No dates in this 2-month window due to Kharmas/Chaturmas — open the 12-Month Calendar to explore upcoming months.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {upcomingCeremonies.map(({ entry, categoryMeta }) => (
              <article
                key={entry.id}
                className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-light-primary dark:text-dark-primary">
                      {isEn ? categoryMeta?.englishLabel ?? entry.category : categoryMeta?.labelHi ?? entry.category}
                    </span>
                    <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {entry.dateKey}
                    </span>
                  </div>
                  <h3 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {entry.dateStrHi} · {entry.weekdayHi}
                  </h3>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {entry.nakshatraNameHi} नक्षत्र · {entry.tithiNameHi} · {entry.primaryWindowLabelHi} ({entry.primaryWindowRangeHi})
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const ics = buildMuhuratEntriesIcsContent(
                      [
                        {
                          ...entry,
                          categoryLabelHi: categoryMeta?.labelHi ?? entry.category,
                        },
                      ],
                      panchang.city.nameHi,
                      categoryMeta?.labelHi ?? 'शुभ मुहूर्त'
                    );
                    downloadIcsFile(ics, `muhurat-${entry.id}.ics`);
                  }}
                  className="w-full min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary transition-colors"
                >
                  + {pickLang(languageMode, 'कैलेंडर में जोड़ें (.ics)', 'Add to Calendar (.ics)')}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
