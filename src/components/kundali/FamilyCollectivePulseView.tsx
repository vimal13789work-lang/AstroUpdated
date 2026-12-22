import { PlainMeaning } from '../common/PlainMeaning';
import { plainFamilyDay, type PlainReading } from '../../lib/plainReading';
import React, { useMemo } from 'react';
import { DEFAULT_CITY, INDIAN_CITIES } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { calculateVedicKundali } from '../../lib/vedicKundali';
import { calculateVimshottariDasha } from '../../lib/vimshottariDasha';
import { calculateVedicPanchang, formatDateFullHi } from '../../lib/vedicPanchang';
import { computeTarabala } from '../../lib/dailyRashifal';
import { evaluateChandrabala } from '../../lib/multiPersonMuhurat';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { KundaliSubViewId } from '../../types/navigation';

interface FamilyCollectivePulseViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  onNavigateSubView: (subView: KundaliSubViewId) => void;
  onOpenAddMember: () => void;
  onOpen3DSynastry?: () => void;
}

interface MemberPulseItem {
  id: string;
  name: string;
  relationHi: string;
  lagnaHi: string;
  rashiHi: string;
  nakshatraHi: string;
  tarabalaNameHi: string;
  tarabalaQuality: 'shubh' | 'madhyam' | 'sanyam';
  chandrabalaLabelHi: string;
  chandrabalaLabelEn: string;
  chandrabalaQuality: 'shubh' | 'madhyam' | 'sanyam';
  mahadashaHi: string;
  antardashaHi: string;
  antardashaEndStrHi: string;
  daysToNextAntar: number;
  nextAntarHi: string | null;
  sadeSatiLabelHi: string;
  sadeSatiLabelEn: string;
  isShaniActive: boolean;
  plain: PlainReading;
  nextJanmaNakshatraDateStrHi: string;
  daysToJanmaNakshatra: number;
}

export const FamilyCollectivePulseView: React.FC<FamilyCollectivePulseViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
  onNavigateSubView,
  onOpenAddMember,
  onOpen3DSynastry,
}) => {
  const isEn = languageMode === 'en';
  const {
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    selectPartnerProfile,
  } = useUserProfile();

  const transitSaturnRashiIdx = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    const transitChart = calculateVedicKundali({
      name: 'Gochar',
      birthDateStr: `${y}-${m}-${d}`,
      birthTimeStr: '12:00',
      city: panchang.city,
    });
    return transitChart.planets.find((p) => p.key === 'saturn')?.rashiIndex ?? 10;
  }, [selectedDate, panchang.city]);

  // Precompute next 29 days Moon Nakshatra indices so we can detect Janma Nakshatra returns quickly
  const upcomingMoonNakshatras = useMemo(() => {
    const list: { dayOffset: number; date: Date; nakshatraIdx: number }[] = [];
    for (let offset = 0; offset <= 29; offset++) {
      const dt = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + offset
      );
      const p = offset === 0 ? panchang : calculateVedicPanchang(dt, panchang.city);
      const normLon = ((p.moonLongitude % 360) + 360) % 360;
      const nakIdx = Math.floor(normLon / (360 / 27)) % 27;
      list.push({ dayOffset: offset, date: dt, nakshatraIdx: nakIdx });
    }
    return list;
  }, [selectedDate, panchang]);

  const memberPulses: MemberPulseItem[] = useMemo(() => {
    return savedProfiles.map((prof) => {
      const birthCity = INDIAN_CITIES.find((c) => c.id === prof.cityId) ?? DEFAULT_CITY;
      const chart = calculateVedicKundali({
        name: prof.name,
        birthDateStr: prof.birthDateStr,
        birthTimeStr: prof.birthTimeStr,
        city: birthCity,
      });
      const moon = chart.planets.find((p) => p.key === 'moon');
      const natalMoonNakIdx = moon?.nakshatraIndex ?? 0;
      const natalMoonRashiIdx = moon?.rashiIndex ?? 0;

      const dasha = calculateVimshottariDasha(
        {
          birthDateStr: prof.birthDateStr,
          birthTimeStr: prof.birthTimeStr,
          cityId: birthCity.id,
          cityNameHi: birthCity.nameHi,
          tzOffset: birthCity.tzOffset,
          isDefault: Boolean(prof.isDefault),
        },
        selectedDate
      );

      const tarabala = computeTarabala(natalMoonNakIdx, panchang.moonLongitude);
      const chandra = evaluateChandrabala(natalMoonRashiIdx, panchang.moonLongitude);

      const shaniHouse = ((transitSaturnRashiIdx - natalMoonRashiIdx + 12) % 12) + 1;
      let sadeSatiLabelHi = 'सामान्य शनि गोचर';
      let sadeSatiLabelEn = 'No Sade Sati';
      let isShaniActive = false;
      if (shaniHouse === 12) {
        sadeSatiLabelHi = 'साढ़ेसाती (प्रथम चरण)';
        sadeSatiLabelEn = 'Sade Sati (Phase 1)';
        isShaniActive = true;
      } else if (shaniHouse === 1) {
        sadeSatiLabelHi = 'साढ़ेसाती (शिखर चरण)';
        sadeSatiLabelEn = 'Sade Sati (Peak Phase)';
        isShaniActive = true;
      } else if (shaniHouse === 2) {
        sadeSatiLabelHi = 'साढ़ेसाती (अंतिम चरण)';
        sadeSatiLabelEn = 'Sade Sati (Phase 3)';
        isShaniActive = true;
      } else if (shaniHouse === 4 || shaniHouse === 8) {
        sadeSatiLabelHi = `शनि ढैया (${shaniHouse}वाँ भाव)`;
        sadeSatiLabelEn = `Shani Dhaiyya (${shaniHouse}th Moon)`;
        isShaniActive = true;
      }

      const daysToNextAntar = Math.max(
        0,
        Math.ceil(
          (dasha.activeAntardasha.endDate.getTime() - selectedDate.getTime()) / 86400000
        )
      );

      const antarList = dasha.activeMahadasha.antardashas;
      const curIdx = antarList.findIndex((a) => a.isActive);
      const nextAntar = curIdx >= 0 && curIdx + 1 < antarList.length ? antarList[curIdx + 1] : null;

      const foundReturn =
        upcomingMoonNakshatras.find((u) => u.nakshatraIdx === natalMoonNakIdx) ??
        upcomingMoonNakshatras[0];

      return {
        id: prof.id,
        name: prof.name || (isEn ? 'Native' : 'जातक'),
        relationHi: prof.relationHi,
        lagnaHi: chart.lagnaRashiNameHi,
        rashiHi: chart.avakahada.janmaRashiHi,
        nakshatraHi: chart.avakahada.janmaNakshatraHi,
        tarabalaNameHi: tarabala.nameHi,
        tarabalaQuality: tarabala.quality,
        chandrabalaLabelHi: chandra.labelHi,
        chandrabalaLabelEn: chandra.labelEn,
        chandrabalaQuality: chandra.quality,
        mahadashaHi: dasha.activeMahadasha.planet.nameHi,
        antardashaHi: dasha.activeAntardasha.planet.nameHi,
        antardashaEndStrHi: dasha.activeAntardasha.endStrHi,
        daysToNextAntar,
        nextAntarHi: nextAntar ? nextAntar.planet.nameHi : null,
        sadeSatiLabelHi,
        sadeSatiLabelEn,
        isShaniActive,
        plain: plainFamilyDay({
          starQuality: tarabala.quality,
          moonQuality: chandra.quality,
          saturnActive: isShaniActive,
        }),
        nextJanmaNakshatraDateStrHi: formatDateFullHi(foundReturn.date),
        daysToJanmaNakshatra: foundReturn.dayOffset,
      };
    });
  }, [
    savedProfiles,
    selectedDate,
    panchang,
    transitSaturnRashiIdx,
    upcomingMoonNakshatras,
    isEn,
  ]);

  const shubhTodayCount = memberPulses.filter(
    (m) => m.tarabalaQuality === 'shubh' && m.chandrabalaQuality === 'shubh'
  ).length;
  const shaniActiveCount = memberPulses.filter((m) => m.isShaniActive).length;
  const upcomingTransitions = useMemo(() => {
    const items: {
      memberId: string;
      memberName: string;
      daysAway: number;
      titleHi: string;
      titleEn: string;
      detailHi: string;
      detailEn: string;
    }[] = [];

    for (const m of memberPulses) {
      items.push({
        memberId: m.id,
        memberName: m.name,
        daysAway: m.daysToJanmaNakshatra,
        titleHi: `${m.name} — जन्म नक्षत्र दिवस (${m.nakshatraHi})`,
        titleEn: `${m.name} — Janma Nakshatra Return (${m.nakshatraHi})`,
        detailHi: m.nextJanmaNakshatraDateStrHi,
        detailEn: m.nextJanmaNakshatraDateStrHi,
      });

      if (m.daysToNextAntar <= 90 && m.nextAntarHi) {
        items.push({
          memberId: m.id,
          memberName: m.name,
          daysAway: m.daysToNextAntar,
          titleHi: `${m.name} — ${m.mahadashaHi} में ${m.nextAntarHi} अन्तर्दशा आरंभ`,
          titleEn: `${m.name} — ${m.mahadashaHi} / ${m.nextAntarHi} Antardasha Begins`,
          detailHi: `समाप्ति: ${m.antardashaEndStrHi}`,
          detailEn: `Transition: ${m.antardashaEndStrHi}`,
        });
      }
    }

    items.sort((a, b) => a.daysAway - b.daysAway);
    return items;
  }, [memberPulses]);

  return (
    <div className="flex flex-col gap-6">
      {/* Summary Header */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'पारिवारिक कुंडली समूह व सामूहिक गोचर नाड़ी',
                'Family Kundali Vault & Collective Transit Pulse'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                'परिवार के सभी सहेजे गए सदस्यों का दैनिक ताराबल, चन्द्रबल, साढ़ेसाती और आगामी दशा परिवर्तन एक ही पटल पर देखें।',
                'Monitor daily Tarabala, Chandrabala, Sade Sati, and upcoming Dasha transitions across all saved family profiles.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddMember}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            {pickLang(languageMode, '+ परिवार सदस्य जोड़ें', '+ Add Family Profile')}
          </button>
        </div>

        {/* Collective Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface dark:bg-dark-surface">
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'कुल सहेजी कुंडलियाँ', 'Saved Profiles')}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {memberPulses.length}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface dark:bg-dark-surface">
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'आज पूर्ण शुभ बल', 'Peak Alignment Today')}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
              {shubhTodayCount}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface dark:bg-dark-surface">
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'साढ़ेसाती / ढैया सक्रिय', 'Shani Transit Active')}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-0.5">
              {shaniActiveCount}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface dark:bg-dark-surface">
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'आज का गोचर चन्द्र', 'Today Transit Moon')}
            </div>
            <div className="text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-1">
              {panchang.chandraRashiHi} · {panchang.limbs[2]?.nameHi}
            </div>
          </div>
        </div>
      </section>

      {/* Member Comparison Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {memberPulses.map((m) => {
          const isCurrent = m.id === activeProfileId;
          return (
            <article
              key={m.id}
              className={`rounded-xl border p-5 flex flex-col gap-3 transition-colors ${
                isCurrent
                  ? 'border-indigo-500/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
              }`}
            >
              <div className="flex items-start justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2.5">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                      {m.name}
                    </h3>
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      · {m.relationHi}
                    </span>
                    {isCurrent && (
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        · {pickLang(languageMode, 'सक्रिय', 'Active')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {m.lagnaHi} {pickLang(languageMode, 'लग्न', 'Lagna')} · {m.rashiHi}{' '}
                    {pickLang(languageMode, 'राशि', 'Rashi')} · {m.nakshatraHi}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'आज का ताराबल', 'Today Tarabala')}
                  </span>
                  <span
                    className={`font-semibold ${
                      m.tarabalaQuality === 'shubh'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : m.tarabalaQuality === 'madhyam'
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {m.tarabalaNameHi}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'आज का चन्द्रबल', 'Today Chandrabala')}
                  </span>
                  <span
                    className={`font-semibold ${
                      m.chandrabalaQuality === 'shubh'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : m.chandrabalaQuality === 'madhyam'
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isEn ? m.chandrabalaLabelEn : m.chandrabalaLabelHi}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'विंशोत्तरी दशा', 'Active Dasha')}
                  </span>
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {m.mahadashaHi} / {m.antardashaHi}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {pickLang(languageMode, 'शनि गोचर स्थिति', 'Shani Status')}
                  </span>
                  <span
                    className={`font-semibold ${
                      m.isShaniActive
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? m.sadeSatiLabelEn : m.sadeSatiLabelHi}
                  </span>
                </div>
              </div>

              <PlainMeaning reading={m.plain} />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {pickLang(languageMode, 'जन्म नक्षत्र:', 'Janma Nakshatra:')}{' '}
                  {m.daysToJanmaNakshatra === 0
                    ? pickLang(languageMode, 'आज!', 'Today!')
                    : `${m.daysToJanmaNakshatra}d`}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      selectFamilyProfile(m.id);
                      onNavigateSubView('overview');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                  >
                    {pickLang(languageMode, 'कुंडली खोलें', 'Open Chart')}
                  </button>
                  {!isCurrent && (
                    <>
                      {onOpen3DSynastry && (
                        <button
                          type="button"
                          onClick={() => {
                            selectPartnerProfile(m.id);
                            onOpen3DSynastry();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-indigo-500/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-500/10 transition-colors whitespace-nowrap"
                        >
                          {pickLang(languageMode, '३D युति', '3D Sync')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          selectPartnerProfile(m.id);
                          onNavigateSubView('compatibility');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        {pickLang(languageMode, 'गुण मिलान', 'Match')}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Upcoming Family Milestones */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
        <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
          {pickLang(
            languageMode,
            'आगामी पारिवारिक नक्षत्र दिवस व दशा परिवर्तन',
            'Upcoming Family Nakshatra Returns & Dasha Shifts'
          )}
        </h3>
        <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
          {upcomingTransitions.map((ev, idx) => (
            <div
              key={`${ev.memberId}-${idx}`}
              className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? ev.titleEn : ev.titleHi}
                </span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? ev.detailEn : ev.detailHi}
                </span>
              </div>
              <span className="font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-300">
                {ev.daysAway === 0
                  ? pickLang(languageMode, 'आज', 'Today')
                  : pickLang(languageMode, `${ev.daysAway} दिन शेष`, `In ${ev.daysAway}d`)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
