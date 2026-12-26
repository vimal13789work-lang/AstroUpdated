import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { INDIAN_CITIES } from '../../data/indianCities';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { calculateVedicKundali, NAKSHATRA_NAMES_HI, RASHI_NAMES_HI } from '../../lib/vedicKundali';
import {
  MUHURAT_EVENT_CATEGORIES,
  MuhuratEventCategoryId,
} from '../../lib/vedicMuhuratCalendar';
import {
  MuhuratParticipant,
  findMultiPersonMuhurats,
} from '../../lib/multiPersonMuhurat';
import { buildMuhuratEntriesIcsContent, downloadIcsFile } from '../../lib/icsExporter';
import type { CityLocation } from '../../data/indianCities';

interface PersonalMuhuratFinderViewProps {
  selectedDate: Date;
  city: CityLocation;
  languageMode: AppLanguageMode;
  onInspectDate: (date: Date) => void;
}

export const PersonalMuhuratFinderView: React.FC<PersonalMuhuratFinderViewProps> = ({
  selectedDate,
  city,
  languageMode,
  onInspectDate,
}) => {
  const isEn = languageMode === 'en';
  const { savedProfiles, activeProfileId } = useUserProfile();

  const [category, setCategory] = useState<MuhuratEventCategoryId>('griha-pravesh');
  const [horizonDays, setHorizonDays] = useState<number>(90);
  const [onlyAllAligned, setOnlyAllAligned] = useState<boolean>(false);
  const [selectedProfileIds, setSelectedProfileIds] = useState<string[]>(() =>
    activeProfileId ? [activeProfileId] : savedProfiles[0] ? [savedProfiles[0].id] : []
  );

  // दूसरा व्यक्ति चुनते ही मुहूर्त भी उसी का
  useOnChartChange(() => {
    if (activeProfileId) setSelectedProfileIds([activeProfileId]);
  });

  // Optional custom guest participant (for someone not yet saved in Family Vault)
  const [includeGuest, setIncludeGuest] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestNakIdx, setGuestNakIdx] = useState(3); // Rohini default
  const [guestRashiIdx, setGuestRashiIdx] = useState(1); // Vrishabha default

  const vaultParticipants = useMemo(() => {
    return savedProfiles.map((prof) => {
      const birthCity = INDIAN_CITIES.find((c) => c.id === prof.cityId) ?? city;
      const chart = calculateVedicKundali({
        name: prof.name,
        birthDateStr: prof.birthDateStr,
        birthTimeStr: prof.birthTimeStr,
        city: birthCity,
      });
      const moon = chart.planets.find((p) => p.key === 'moon');
      return {
        id: prof.id,
        name: prof.name || (isEn ? 'Native' : 'जातक'),
        relationHi: prof.relationHi,
        janmaNakshatraIndex: moon?.nakshatraIndex ?? 0,
        janmaRashiIndex: moon?.rashiIndex ?? 0,
      };
    });
  }, [savedProfiles, city, isEn]);

  const activeParticipants: MuhuratParticipant[] = useMemo(() => {
    const selected = vaultParticipants
      .filter((p) => selectedProfileIds.includes(p.id))
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        name: p.name,
        janmaNakshatraIndex: p.janmaNakshatraIndex,
        janmaRashiIndex: p.janmaRashiIndex,
      }));
    if (includeGuest && selected.length < 4) {
      selected.push({
        id: 'custom-guest',
        name: guestName.trim() || (isEn ? 'Guest' : 'अतिथि'),
        janmaNakshatraIndex: guestNakIdx,
        janmaRashiIndex: guestRashiIdx,
      });
    }
    return selected;
  }, [
    vaultParticipants,
    selectedProfileIds,
    includeGuest,
    guestName,
    guestNakIdx,
    guestRashiIdx,
    isEn,
  ]);

  const toggleProfileId = (id: string) => {
    setSelectedProfileIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const results = useMemo(() => {
    const raw = findMultiPersonMuhurats({
      startDate: selectedDate,
      city,
      category,
      horizonDays,
      participants: activeParticipants,
    });
    return onlyAllAligned ? raw.filter((r) => r.allAligned) : raw;
  }, [selectedDate, city, category, horizonDays, activeParticipants, onlyAllAligned]);

  const activeCategoryMeta = useMemo(
    () => MUHURAT_EVENT_CATEGORIES.find((c) => c.id === category) ?? MUHURAT_EVENT_CATEGORIES[0],
    [category]
  );

  const handleExportIcs = () => {
    if (results.length === 0) return;
    const topEntries = results.slice(0, 20).map((r) => ({
      ...r.entry,
      categoryLabelHi: `${activeCategoryMeta.labelHi}${isHidden('own-scores') ? '' : ` (${r.collectiveScore}%)`}`,
      summaryHi: `${r.entry.summaryHi}\nव्यक्तिगत समन्वय: ${r.participantDetails
        .map((d) => `${d.participantName}: ${d.tarabala.nameHi}, ${d.chandrabalaLabelHi}`)
        .join(' | ')}`,
    }));
    const ics = buildMuhuratEntriesIcsContent(
      topEntries,
      city.nameHi,
      `${activeCategoryMeta.labelHi} — व्यक्तिगत ताराबल मुहूर्त`
    );
    downloadIcsFile(ics, `personal-muhurat-${category}-${city.id}.ics`);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Controls */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'व्यक्तिगत व सामूहिक मुहूर्त खोजक (ताराबल + चन्द्रबल)',
                'Personalised Multi-Person Muhurat Finder'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {pickLang(
                languageMode,
                '१ से ४ सदस्यों की जन्म-राशि व जन्म-नक्षत्र चुनें — पंचांग शुभ मुहूर्त के साथ प्रत्येक व्यक्ति का ताराबल और चन्द्रबल एक साथ जाँचें।',
                'Select 1–4 participants to cross-check classical Panchang Muhurats with individual Tarabala and Chandrabala alignment.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportIcs}
            disabled={results.length === 0}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            {pickLang(languageMode, 'शीर्ष तिथियाँ (.ics) निर्यात', 'Export Top Dates (.ics)')}
          </button>
        </div>

        {/* Deep Kundali Timing Recommendation Link */}
        {!isHidden('timing-navigator') && (
        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[22px] shrink-0" aria-hidden="true">
              alarm_on
            </span>
            <span className="text-xs text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Looking for birth chart & planetary transit decisions on Land, Flat, Car, Electronics, Risk or Career?'
                : 'क्या आप भूमि, फ्लैट, वाहन, इलेक्ट्रॉनिक्स, वित्तीय जोखिम या करियर वृद्धि के लिए गोचर निर्णय चाहते हैं?'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              window.history.pushState(null, '', '/kundali/timing-muhurat');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>{isEn ? 'Open Kundali Timing Hub' : 'कुंडली गोचर निर्णय'}</span>
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_forward</span>
          </button>
        </div>
        )}

        {/* Event Category & Horizon Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <label className="md:col-span-5 flex flex-col gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{pickLang(languageMode, 'शुभ कार्य / संस्कार चुनें', 'Event Category')}</span>
            <select aria-label="Select filter mode"
              value={category}
              onChange={(e) => setCategory(e.target.value as MuhuratEventCategoryId)}
              className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface"
            >
              {MUHURAT_EVENT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {isEn ? `${cat.englishLabel} (${cat.shortLabelHi})` : cat.labelHi}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-4 flex flex-col gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{pickLang(languageMode, 'खोज अवधि', 'Search Horizon')}</span>
            <select aria-label="Select day"
              value={horizonDays}
              onChange={(e) => setHorizonDays(Number(e.target.value))}
              className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface"
            >
              <option value={30}>{pickLang(languageMode, 'आगामी ३० दिन', 'Next 30 Days')}</option>
              <option value={60}>{pickLang(languageMode, 'आगामी ६० दिन', 'Next 60 Days')}</option>
              <option value={90}>{pickLang(languageMode, 'आगामी ९० दिन', 'Next 90 Days')}</option>
              <option value={180}>{pickLang(languageMode, 'आगामी ६ माह', 'Next 6 Months')}</option>
            </select>
          </label>

          <div className="md:col-span-3 flex items-end">
            <label className="flex items-center gap-2 text-xs font-medium text-light-on-surface dark:text-dark-on-surface cursor-pointer py-2">
              <input aria-label="Toggle option in Personal Muhurat Finder View"
                type="checkbox"
                checked={onlyAllAligned}
                onChange={(e) => setOnlyAllAligned(e.target.checked)}
                className="rounded border-light-outline-variant dark:border-dark-outline-variant"
              />
              <span>
                {pickLang(
                  languageMode,
                  'केवल १००% अनुकूल तिथियाँ',
                  'Only 100% Aligned Dates'
                )}
              </span>
            </label>
          </div>
        </div>

        {/* Participant Selector */}
        <div className="flex flex-col gap-2.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                'प्रतिभागी चुनें (१ से ४ सदस्य)',
                'Select Participants (1 to 4)'
              )}
            </span>
            <button
              type="button"
              onClick={() => setIncludeGuest((v) => !v)}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {includeGuest
                ? pickLang(languageMode, 'अतिथि नक्षत्र हटाएँ', 'Remove Custom Guest')
                : pickLang(languageMode, '+ अन्य व्यक्ति (नक्षत्र चुनें)', '+ Add Custom Guest')}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {vaultParticipants.map((vp) => {
              const active = selectedProfileIds.includes(vp.id);
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => toggleProfileId(vp.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-left ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-emerald-400'
                  }`}
                >
                  <span>{vp.name}</span>
                  <span className="opacity-80">
                    {' '}
                    · {NAKSHATRA_NAMES_HI[vp.janmaNakshatraIndex]} /{' '}
                    {RASHI_NAMES_HI[vp.janmaRashiIndex]}
                  </span>
                </button>
              );
            })}
          </div>

          {includeGuest && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <input aria-label="Enter name"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={pickLang(languageMode, 'अतिथि का नाम', 'Guest name')}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
              />
              <select
                value={guestNakIdx}
                onChange={(e) => setGuestNakIdx(Number(e.target.value))}
                aria-label={pickLang(languageMode, 'अतिथि जन्म नक्षत्र', 'Guest Nakshatra')}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
              >
                {NAKSHATRA_NAMES_HI.map((n, idx) => (
                  <option key={n} value={idx}>
                    {n}
                  </option>
                ))}
              </select>
              <select
                value={guestRashiIdx}
                onChange={(e) => setGuestRashiIdx(Number(e.target.value))}
                aria-label={pickLang(languageMode, 'अतिथि जन्म राशि', 'Guest Rashi')}
                className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
              >
                {RASHI_NAMES_HI.map((r, idx) => (
                  <option key={r} value={idx}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Ranked Results */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? activeCategoryMeta.englishLabel : activeCategoryMeta.labelHi} ·{' '}
            <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              {results.length} {pickLang(languageMode, 'उपयुक्त तिथियाँ', 'Matching Dates')}
            </span>
          </div>
          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {city.nameHi} · {isEn ? activeCategoryMeta.subtitleHi : activeCategoryMeta.classicalBasisHi}
          </div>
        </div>

        {results.length === 0 ? (
          <div className="py-10 text-center text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(
              languageMode,
              'चयनित अवधि व सभी सदस्यों के लिए कोई पूर्णतः अनुकूल तिथि नहीं मिली। कृपया अवधि बढ़ाएँ या फ़िल्टर हटाएँ।',
              'No dates matched in this window. Try extending the search horizon or turning off the 100% alignment filter.'
            )}
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-light-outline-variant/70 dark:divide-dark-outline-variant/70">
            {results.slice(0, 30).map((item) => (
              <article
                key={item.entry.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                        {item.entry.dateStrHi} ({item.entry.weekdayHi})
                      </h3>
                      <span
                        className={`text-xs font-semibold ${
                          item.allAligned
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.hasAnySanyam
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {item.allAligned
                          ? pickLang(languageMode, '· सर्व-सदस्य अनुकूल', '· All Aligned')
                          : item.hasAnySanyam
                          ? pickLang(languageMode, '· मिश्रित (सावधानी)', '· Mixed Alignment')
                          : pickLang(languageMode, '· शुभ मध्यम', '· Good Alignment')}
                      </span>
                    </div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                      {item.entry.regionalMonthHi} {item.entry.pakshaHi} {item.entry.tithiNameHi} ·{' '}
                      {item.entry.nakshatraNameHi} · {item.entry.yogaNameHi} योग
                      {item.entry.specialYogaHi ? ` · ${item.entry.specialYogaHi}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {!isHidden('own-scores') && (
                    <div className="text-right">
                      <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {item.collectiveScore}%
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {pickLang(languageMode, 'सामूहिक बल', 'Alignment')}
                      </div>
                    </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectDate(item.entry.date)}
                      className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors whitespace-nowrap"
                    >
                      {pickLang(languageMode, 'पंचांग देखें', 'Inspect Day')}
                    </button>
                  </div>
                </div>

                {/* Time Window & Rahu Kaal */}
                <div className="text-xs text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                  {pickLang(languageMode, 'शुभ समय:', 'Window:')}{' '}
                  <span className="font-semibold">
                    {item.entry.primaryWindowLabelHi} ({item.entry.primaryWindowRangeHi})
                  </span>
                  {item.entry.secondaryWindowRangeHi
                    ? ` · ${item.entry.secondaryWindowLabelHi} (${item.entry.secondaryWindowRangeHi})`
                    : ''}{' '}
                  ·{' '}
                  <span className="text-rose-600 dark:text-rose-400">
                    {pickLang(languageMode, 'राहुकाल:', 'Rahu Kaal:')} {item.entry.rahuKaalRangeHi}
                  </span>
                </div>

                <PlainMeaning reading={item.plain} />

                {/* Participant Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {item.participantDetails.map((pd) => (
                    <div
                      key={pd.participantId}
                      className="px-3 py-2 rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface dark:bg-dark-surface flex flex-col gap-0.5 text-xs"
                    >
                      <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {pd.participantName}
                      </span>
                      <span
                        className={
                          pd.tarabala.quality === 'shubh'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : pd.tarabala.quality === 'madhyam'
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {pd.tarabala.nameHi}
                      </span>
                      <span
                        className={
                          pd.chandrabalaQuality === 'shubh'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : pd.chandrabalaQuality === 'madhyam'
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }
                      >
                        {isEn ? pd.chandrabalaLabelEn : pd.chandrabalaLabelHi}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
