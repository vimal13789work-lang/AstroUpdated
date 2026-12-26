import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  GrahanKind,
  evaluateGrahanCatalog,
  scanVakriRetrogradeWindows,
} from '../../lib/grahanAndVakri';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { RASHI_NAMES_EN } from '../../lib/observatory3d';
import { RASHI_NAMES_HI } from '../../lib/vedicKundali';

interface GrahanVakriTrackerViewProps {
  selectedDate: Date;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onInspectDate: (date: Date) => void;
}

export const GrahanVakriTrackerView: React.FC<GrahanVakriTrackerViewProps> = ({
  selectedDate,
  city,
  languageMode,
  onInspectDate,
}) => {
  const { kundali } = useUserProfile();
  const isEn = languageMode === 'en';

  const [sectionTab, setSectionTab] = useState<'grahan' | 'vakri'>('grahan');
  const [kindFilter, setKindFilter] = useState<'all' | GrahanKind>('all');
  const [onlyVisibleHere, setOnlyVisibleHere] = useState<boolean>(false);

  const grahanEvents = useMemo(
    () => evaluateGrahanCatalog(selectedDate, city, kundali),
    [selectedDate, city, kundali]
  );

  const filteredGrahans = useMemo(() => {
    return grahanEvents.filter((ev) => {
      if (kindFilter !== 'all' && ev.kind !== kindFilter) return false;
      if (onlyVisibleHere && ev.visibility === 'outside-india') return false;
      return true;
    });
  }, [grahanEvents, kindFilter, onlyVisibleHere]);

  const vakriWindows = useMemo(
    () => scanVakriRetrogradeWindows(selectedDate, city, kundali),
    [selectedDate, city, kundali]
  );

  const activeVakriCount = vakriWindows.filter((w) => w.isCurrentlyActive).length;
  const natalMoonRashi =
    kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-mono tabular-nums text-light-secondary dark:text-dark-secondary">
            {pickLang(
              languageMode,
              `स्थानीय सूतक व वक्री गोचर · ${city.nameHi} · जन्म राशि: ${RASHI_NAMES_HI[natalMoonRashi]}`,
              `Local Sutak & Retrogrades · ${city.nameEn} · Janma Rashi: ${RASHI_NAMES_EN[natalMoonRashi]}`
            )}
          </div>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
            {pickLang(
              languageMode,
              'सूर्य-चन्द्र ग्रहण, सूतक काल व वक्री ग्रह दर्शक',
              'Solar & Lunar Eclipses (Grahan) + Vakri Retrograde Tracker'
            )}
          </h1>
        </div>

        {/* Mode Toggle */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container shrink-0"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'grahan'}
            onClick={() => setSectionTab('grahan')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
              sectionTab === 'grahan'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {pickLang(
              languageMode,
              `ग्रहण व सूतक (${grahanEvents.length})`,
              `Grahan & Sutak (${grahanEvents.length})`
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sectionTab === 'vakri'}
            onClick={() => setSectionTab('vakri')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
              sectionTab === 'vakri'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
            }`}
          >
            {pickLang(
              languageMode,
              `वक्री ग्रह चक्र (${activeVakriCount} सक्रिय)`,
              `Vakri Retrogrades (${activeVakriCount} Active)`
            )}
          </button>
        </div>
      </header>

      {sectionTab === 'grahan' ? (
        <div className="flex flex-col gap-5">
          {/* Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', hi: 'सभी ग्रहण', en: 'All Eclipses' },
                  { id: 'surya', hi: 'सूर्य ग्रहण', en: 'Solar (Surya)' },
                  { id: 'chandra', hi: 'चन्द्र ग्रहण', en: 'Lunar (Chandra)' },
                ] as const
              ).map((f) => {
                const active = kindFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setKindFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? f.en : f.hi}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-pressed={onlyVisibleHere}
              onClick={() => setOnlyVisibleHere((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                onlyVisibleHere
                  ? 'bg-amber-600 text-white border-transparent'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                visibility
              </span>
              <span>
                {isEn
                  ? 'Only visible in my city'
                  : 'केवल मेरे शहर में दिखने वाले'}
              </span>
            </button>
          </div>

          {/* Grahan Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredGrahans.map((ev) => {
              const toneClass =
                ev.personalTone === 'shubh'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : ev.personalTone === 'madhyam'
                    ? 'text-sky-700 dark:text-sky-400'
                    : 'text-amber-700 dark:text-amber-400';

              return (
                <article
                  key={ev.id}
                  className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? ev.dateFormattedEn : ev.dateFormattedHi} ·{' '}
                        {ev.daysUntil === 0
                          ? isEn
                            ? 'Today'
                            : 'आज'
                          : ev.daysUntil > 0
                            ? isEn
                              ? `In ${ev.daysUntil}d`
                              : `${ev.daysUntil} दिन शेष`
                            : isEn
                              ? `${Math.abs(ev.daysUntil)}d ago`
                              : `${Math.abs(ev.daysUntil)} दिन पूर्व`}
                      </div>
                      <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {ev.kind === 'surya' ? '☉ ' : '☽ '}
                        {isEn ? ev.subTypeEn : ev.subTypeHi}
                      </h2>
                    </div>

                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        ev.sutakApplicable
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {ev.sutakApplicable
                        ? isEn
                          ? 'Sutak Active'
                          : 'सूतक मान्य'
                        : isEn
                          ? 'No Local Sutak'
                          : 'सूतक मान्य नहीं'}
                    </span>
                  </div>

                  {/* Timings Grid */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-xs">
                    <div>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                        {isEn ? 'Sparsh (Start)' : 'स्पर्श (आरंभ)'}
                      </span>
                      <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {ev.sparshLocalStr}
                      </strong>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                        {isEn ? 'Madhya (Peak)' : 'मध्य (परम)'}
                      </span>
                      <strong className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                        {ev.madhyaLocalStr}
                      </strong>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                        {isEn ? 'Moksha (End)' : 'मोक्ष (समाप्ति)'}
                      </span>
                      <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {ev.mokshaLocalStr}
                      </strong>
                    </div>
                  </div>

                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-col gap-1">
                    <div>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? 'Sutak Kaal: ' : 'सूतक प्रारंभ: '}
                      </strong>
                      <span className="font-mono tabular-nums">
                        {ev.sutakStartLocalStr
                          ? `${ev.sutakStartLocalStr} (${city.nameHi})`
                          : isEn
                            ? 'Not applicable locally'
                            : 'यहाँ सूतक लागू नहीं'}
                      </span>
                    </div>
                    <div>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? 'Sidereal Zone: ' : 'राशि व नक्षत्र: '}
                      </strong>
                      <span>
                        {isEn
                          ? `${ev.rashiNameEn} · ${ev.nakshatraNameHi}`
                          : `${ev.rashiNameHi} राशि · ${ev.nakshatraNameHi} नक्षत्र`}
                      </span>
                    </div>
                    <div>{isEn ? ev.regionNoteEn : ev.regionNoteHi}</div>
                  </div>

                  {/* Personal Natal Moon Rashi Impact */}
                  <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-1.5">
                    <div className={`text-xs font-bold ${toneClass}`}>
                      {isEn ? ev.personalLabelEn : ev.personalLabelHi}
                    </div>
                    {ev.sutakApplicable && (
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {isEn ? 'Four yamas before a solar eclipse and three before a lunar one; for children and the old, one yama.' : 'सूतक सूर्य ग्रहण से चार याम और चन्द्र ग्रहण से तीन याम पहले; बच्चों और बुज़ुर्गों के लिए एक याम।'}{' '}
                        {isEn ? ev.personalGuidanceEn : ev.personalGuidanceHi}
                      </p>
                    )}
                    <PlainMeaning reading={ev.plain} />
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-medium text-light-primary dark:text-dark-primary">
                        {ev.mantraHi}
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectDate(ev.peakDate)}
                        className="px-3 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
                      >
                        {isEn ? 'Open Panchang Date' : 'पंचांग में खोलें'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* Vakri (Retrograde) Timeline & Natal House Impact */
        <div className="flex flex-col gap-4">
          <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Scanning Mercury, Venus, Mars, Jupiter & Saturn across the next 365 days using Lahiri Sidereal velocities. Each card maps which Natal Lagna & Moon house is revisited.'
              : 'लाहिड़ी निरयण गणना से आगामी ३६५ दिनों में बुध, शुक्र, मंगल, गुरु व शनि के वक्री (Retrograde) काल तथा आपकी कुंडली के प्रभावित भाव।'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vakriWindows.map((w) => {
              const startStr = w.startDate.toLocaleDateString(
                isEn ? 'en-US' : 'hi-IN',
                { day: 'numeric', month: 'short', year: 'numeric' }
              );
              const endStr = w.endDate.toLocaleDateString(
                isEn ? 'en-US' : 'hi-IN',
                { day: 'numeric', month: 'short', year: 'numeric' }
              );

              return (
                <article
                  key={w.id}
                  className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {startStr} → {endStr} · {w.durationDays}{' '}
                        {isEn ? 'days' : 'दिन'}
                      </div>
                      <h2 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {w.symbol} {isEn ? `${w.planetNameEn} Retrograde` : `${w.planetNameHi} वक्री काल`}
                      </h2>
                    </div>

                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        w.isCurrentlyActive
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-light-primary dark:text-dark-primary'
                      }`}
                    >
                      {w.isCurrentlyActive
                        ? isEn
                          ? 'Active Now'
                          : 'वर्तमान में वक्री'
                        : isEn
                          ? `In ${w.daysUntilStart}d`
                          : `${w.daysUntilStart} दिन बाद`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-xs">
                    <div>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                        {isEn ? 'Transit Sign & Nakshatra' : 'गोचर राशि व नक्षत्र'}
                      </span>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? w.rashiNameEn : w.rashiNameHi} · {w.nakshatraNameHi}
                      </strong>
                    </div>
                    <div>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block text-[11px]">
                        {isEn ? 'Natal Chart Axis' : 'कुंडली प्रभावित भाव'}
                      </span>
                      <strong className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                        {isEn
                          ? `Lagna H${w.natalHouseFromLagna} · Moon H${w.natalHouseFromMoon}`
                          : `लग्न भाव ${w.natalHouseFromLagna} · चन्द्र भाव ${w.natalHouseFromMoon}`}
                      </strong>
                    </div>
                  </div>

                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? w.guidanceEn : w.guidanceHi}
                  </p>
                  <PlainMeaning reading={w.plain} />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => onInspectDate(w.startDate)}
                      className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
                    >
                      {isEn ? 'Inspect Retrograde Start' : 'आरंभ तिथि पंचांग देखें'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
