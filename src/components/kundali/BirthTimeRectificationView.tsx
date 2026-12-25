import React, { useMemo, useState } from 'react';
import { calculateVedicKundali } from '../../lib/vedicKundali';
import { calculateVimshottariDasha } from '../../lib/vimshottariDasha';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { LifeEventsBirthTimeCard } from './LifeEventsBirthTimeCard';

function shiftDateAndTime(
  birthDateStr: string,
  birthTimeStr: string,
  offsetMinutes: number
): { dateStr: string; timeStr: string } {
  const [y, m, d] = birthDateStr.split('-').map(Number);
  const [hh, mm] = birthTimeStr.split(':').map(Number);
  const base = new Date(y || 1995, (m || 8) - 1, d || 15, hh || 0, mm || 0, 0, 0);
  const shifted = new Date(base.getTime() + offsetMinutes * 60000);
  const sy = shifted.getFullYear();
  const sm = String(shifted.getMonth() + 1).padStart(2, '0');
  const sd = String(shifted.getDate()).padStart(2, '0');
  const shh = String(shifted.getHours()).padStart(2, '0');
  const smm = String(shifted.getMinutes()).padStart(2, '0');
  return {
    dateStr: `${sy}-${sm}-${sd}`,
    timeStr: `${shh}:${smm}`,
  };
}

interface BoundaryEvent {
  offsetMinutes: number;
  kind: 'd1' | 'd9';
  fromHi: string;
  toHi: string;
}

interface BirthTimeRectificationViewProps {
  selectedDate: Date;
  languageMode: AppLanguageMode;
}

export const BirthTimeRectificationView: React.FC<BirthTimeRectificationViewProps> = ({
  selectedDate,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { profile, birthCity, kundali, dasha, updateProfile, activeProfileId } = useUserProfile();

  const [offsetMinutes, setOffsetMinutes] = useState<number>(0);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const shifted = useMemo(
    () => shiftDateAndTime(profile.birthDateStr, profile.birthTimeStr, offsetMinutes),
    [profile.birthDateStr, profile.birthTimeStr, offsetMinutes]
  );

  const candidateKundali = useMemo(() => {
    if (offsetMinutes === 0) return kundali;
    return calculateVedicKundali({
      name: profile.name || 'Native',
      birthDateStr: shifted.dateStr,
      birthTimeStr: shifted.timeStr,
      city: birthCity,
      referenceDate: selectedDate,
    });
  }, [offsetMinutes, kundali, profile.name, shifted, birthCity, selectedDate]);

  const candidateDasha = useMemo(() => {
    if (offsetMinutes === 0) return dasha;
    return calculateVimshottariDasha(
      {
        birthDateStr: shifted.dateStr,
        birthTimeStr: shifted.timeStr,
        cityId: birthCity.id,
        cityNameHi: birthCity.nameHi,
        tzOffset: birthCity.tzOffset,
        isDefault: Boolean(profile.isDefault),
      },
      selectedDate
    );
  }, [offsetMinutes, dasha, shifted, birthCity, profile.isDefault, selectedDate]);

  // Scan -30..+30 minute window for exact D1 Lagna & D9 Navamsha Lagna transitions
  const boundaryEvents = useMemo<BoundaryEvent[]>(() => {
    const events: BoundaryEvent[] = [];
    let prevD1 = -1;
    let prevD1Name = '';
    let prevD9 = -1;
    let prevD9Name = '';

    for (let off = -30; off <= 30; off++) {
      const dt = shiftDateAndTime(profile.birthDateStr, profile.birthTimeStr, off);
      const k = calculateVedicKundali({
        name: profile.name || 'Scan',
        birthDateStr: dt.dateStr,
        birthTimeStr: dt.timeStr,
        city: birthCity,
        referenceDate: selectedDate,
      });

      if (prevD1 !== -1 && k.lagnaRashiIndex !== prevD1) {
        events.push({
          offsetMinutes: off,
          kind: 'd1',
          fromHi: prevD1Name,
          toHi: k.lagnaRashiNameHi,
        });
      }
      if (prevD9 !== -1 && k.navamshaLagnaRashiIndex !== prevD9) {
        events.push({
          offsetMinutes: off,
          kind: 'd9',
          fromHi: prevD9Name,
          toHi: k.navamshaLagnaRashiNameHi,
        });
      }
      prevD1 = k.lagnaRashiIndex;
      prevD1Name = k.lagnaRashiNameHi;
      prevD9 = k.navamshaLagnaRashiIndex;
      prevD9Name = k.navamshaLagnaRashiNameHi;
    }
    return events;
  }, [profile.birthDateStr, profile.birthTimeStr, profile.name, birthCity, selectedDate]);

  const d1Changed = candidateKundali.lagnaRashiIndex !== kundali.lagnaRashiIndex;
  const d9Changed =
    candidateKundali.navamshaLagnaRashiIndex !== kundali.navamshaLagnaRashiIndex;
  const moonPadaChanged =
    candidateKundali.avakahada.janmaPada !== kundali.avakahada.janmaPada ||
    candidateKundali.avakahada.janmaNakshatraHi !== kundali.avakahada.janmaNakshatraHi;
  const dashaChanged =
    candidateDasha.activeMahadasha.planet.key !== dasha.activeMahadasha.planet.key ||
    candidateDasha.activeAntardasha.planet.key !== dasha.activeAntardasha.planet.key ||
    candidateDasha.activePratyantardasha.planet.key !==
      dasha.activePratyantardasha.planet.key;

  const handleApplyRectified = () => {
    updateProfile({
      birthDateStr: shifted.dateStr,
      birthTimeStr: shifted.timeStr,
    });
    setAppliedBanner(
      isEn
        ? `Updated active profile birth time to ${shifted.dateStr} · ${shifted.timeStr}`
        : `सक्रिय कुंडली का जन्म समय ${shifted.dateStr} · ${shifted.timeStr} पर अपडेट हो गया।`
    );
    setOffsetMinutes(0);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Offset Controls */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {pickLang(
                languageMode,
                'जन्म-समय शुद्धि व लग्न/नवांश संधि अन्वेषक (±३० मिनट)',
                'Birth-Time Rectification & Ascendant Cusp Explorer (±30 min)',
                'Janam Samay Shuddhi Explorer'
              )}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(
                languageMode,
                'जन्म-समय शुद्धि सहायक',
                'Birth-Time Rectification Explorer',
                'Birth-Time Rectification Explorer'
              )}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {isEn
                ? `Testing sensitivity around ${profile.birthDateStr} ${profile.birthTimeStr} (${birthCity.nameHi})`
                : `मूल जन्म समय ${profile.birthDateStr} · ${profile.birthTimeStr} (${birthCity.nameHi}) के आसपास सूक्ष्म परीक्षण`}
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'Candidate:' : 'परीक्षण समय:'}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/35 text-sm font-bold text-indigo-800 dark:text-indigo-200">
              {shifted.dateStr} · {shifted.timeStr} ({offsetMinutes > 0 ? `+${offsetMinutes}` : offsetMinutes}m)
            </span>
          </div>
        </div>

        {/* Plain-Language Birth Time Guide */}
        <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 px-3.5 py-2.5 text-xs leading-relaxed">
          <p className="text-light-on-surface dark:text-dark-on-surface">
            <strong className="text-indigo-700 dark:text-indigo-300">
              {isEn ? 'In Plain Words: ' : 'आम भाषा में अर्थ: '}
            </strong>
            {isEn
              ? 'Birth time accuracy matters most when a house cusp (Lagna or Navamsha) changes within a few minutes. Even a 4–6 minute shift can change personality traits (D1) or relationship/inner-strength charts (D9).'
              : 'जन्म समय की सटीकता तब सबसे महत्वपूर्ण होती है जब कुछ ही मिनटों में लग्न (D1) या नवांश (D9) बदल रहा हो। केवल ४–६ मिनट के अंतर से स्वभाव (लग्न) या विवाह/आंतरिक बल (नवांश) बदल सकता है।'}
          </p>
          <p className="mt-1 text-emerald-800 dark:text-emerald-300 font-medium">
            {isEn
              ? 'Daily Use: Tap any shift chip below or adjust ±1m to check if your chart stays steady or flips.'
              : 'उपयोग कैसे करें: नीचे ±१ मिनट बदलकर देखें कि आपका लग्न व नवांश स्थिर है या बदल रहा है; यदि बदलता है तो अपने जीवन के वास्तविक स्वभाव से मिलाकर सही समय सेव करें।'}
          </p>
        </div>

        {/* Interactive Slider + Stepper Buttons */}
        <div className="flex flex-col gap-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              -30m
            </span>
            <input
              type="range"
              min={-30}
              max={30}
              step={1}
              value={offsetMinutes}
              onChange={(e) => {
                setOffsetMinutes(Number(e.target.value));
                setAppliedBanner(null);
              }}
              aria-label={isEn ? 'Birth time offset minutes' : 'जन्म समय अंतर मिनट'}
              className="flex-1 h-6 sm:h-auto accent-indigo-600 cursor-pointer"
            />
            <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              +30m
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[-5, -1, 0, 1, 5].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => {
                    setAppliedBanner(null);
                    setOffsetMinutes((prev) =>
                      step === 0 ? 0 : Math.max(-30, Math.min(30, prev + step))
                    );
                  }}
                  className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-mono font-bold tabular-nums hover:bg-indigo-500/10 transition-colors"
                >
                  {step === 0
                    ? isEn
                      ? 'Reset 0m'
                      : 'मूल 0m'
                    : step > 0
                      ? `+${step}m`
                      : `${step}m`}
                </button>
              ))}
            </div>

            {offsetMinutes !== 0 && (
              <button
                type="button"
                onClick={handleApplyRectified}
                className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  check
                </span>
                <span>
                  {isEn
                    ? `Apply ${shifted.timeStr} to Profile`
                    : `${shifted.timeStr} को कुंडली में सेव करें`}
                </span>
              </button>
            )}
          </div>

          {appliedBanner && (
            <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              {appliedBanner}
            </div>
          )}
        </div>
      </section>

      <LifeEventsBirthTimeCard
        key={`${activeProfileId}|${profile.birthDateStr}|${profile.birthTimeStr}`}
        profileId={activeProfileId}
        birthDateStr={profile.birthDateStr}
        birthTimeStr={profile.birthTimeStr}
        city={birthCity}
        isEn={isEn}
        onTry={(off) => {
          setAppliedBanner(null);
          setOffsetMinutes(off);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Cusp & Boundary Transitions */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Ascendant (D1) & Navamsha (D9) Boundary Transitions Within ±30 Minutes'
              : '±३० मिनट के भीतर लग्न (D1) व नवांश (D9) परिवर्तन बिंदु'}
          </h3>
          <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {boundaryEvents.length} {isEn ? 'Shifts Detected' : 'संधि बिंदु'}
          </span>
        </div>

        {boundaryEvents.length === 0 ? (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Both D1 Lagna and D9 Navamsha Lagna remain steady across the entire ±30 minute window — indicating a stable birth chart.'
              : '±३० मिनट के पूरे अंतराल में लग्न (D1) और नवांश लग्न (D9) दोनों स्थिर हैं — आपकी कुंडली की समय संवेदनशीलता सुरक्षित है।'}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {boundaryEvents.map((ev, idx) => (
              <button
                key={`${ev.kind}-${ev.offsetMinutes}-${idx}`}
                type="button"
                onClick={() => setOffsetMinutes(ev.offsetMinutes)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium text-left transition-colors ${
                  offsetMinutes === ev.offsetMinutes
                    ? 'bg-indigo-600 text-white border-transparent'
                    : ev.kind === 'd1'
                      ? 'border-rose-500/35 bg-rose-500/10 text-rose-900 dark:text-rose-200 hover:bg-rose-500/20'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20'
                }`}
              >
                <div className="font-mono font-bold tabular-nums">
                  {ev.kind === 'd1' ? 'D1 Lagna' : 'D9 Navamsha'} ·{' '}
                  {ev.offsetMinutes > 0 ? `+${ev.offsetMinutes}m` : `${ev.offsetMinutes}m`}
                </div>
                <div className="text-[11px] opacity-90">
                  {ev.fromHi} → {ev.toHi}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Side-by-Side Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Baseline */}
        <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
            {isEn ? 'Current Saved Profile (0m)' : 'वर्तमान सहेजा गया समय (0m)'}
          </div>
          <div className="font-mono text-sm font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
            {profile.birthDateStr} · {profile.birthTimeStr}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">D1 {isEn ? 'Lagna' : 'लग्न'}</dt>
              <dd className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums mt-0.5">
                {kundali.lagnaRashiNameHi} · {kundali.avakahada.lagnaDegreeFormatted}
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">D9 {isEn ? 'Navamsha' : 'नवांश लग्न'}</dt>
              <dd className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {kundali.navamshaLagnaRashiNameHi}
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Lagna Nakshatra' : 'लग्न नक्षत्र'}</dt>
              <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {kundali.lagnaNakshatraHi} · {isEn ? 'Pada' : 'पद'} {kundali.lagnaPada}
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Moon Nakshatra' : 'चन्द्र नक्षत्र'}</dt>
              <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {kundali.avakahada.janmaNakshatraHi} · {isEn ? 'Pada' : 'पद'} {kundali.avakahada.janmaPada}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Active Dasha Axis' : 'सक्रिय दशा'}</dt>
              <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {dasha.activeMahadasha.planet.nameHi} / {dasha.activeAntardasha.planet.nameHi} /{' '}
                {dasha.activePratyantardasha.planet.nameHi}
              </dd>
            </div>
          </dl>
        </article>

        {/* Candidate */}
        <article className="rounded-2xl border border-indigo-500/40 bg-indigo-500/5 p-5 flex flex-col gap-3">
          <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
            {isEn ? 'Rectified Candidate' : 'संभावित शुद्ध समय'} ({offsetMinutes > 0 ? `+${offsetMinutes}m` : `${offsetMinutes}m`})
          </div>
          <div className="font-mono text-sm font-bold tabular-nums text-indigo-800 dark:text-indigo-200">
            {shifted.dateStr} · {shifted.timeStr}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-indigo-500/20">
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">D1 {isEn ? 'Lagna' : 'लग्न'}</dt>
              <dd
                className={`font-bold text-sm font-mono tabular-nums mt-0.5 ${
                  d1Changed
                    ? 'text-rose-700 dark:text-rose-300'
                    : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {candidateKundali.lagnaRashiNameHi} · {candidateKundali.avakahada.lagnaDegreeFormatted}
                {d1Changed && (isEn ? ' (Flipped)' : ' (बदला)')}
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">D9 {isEn ? 'Navamsha' : 'नवांश लग्न'}</dt>
              <dd
                className={`font-bold text-sm mt-0.5 ${
                  d9Changed
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {candidateKundali.navamshaLagnaRashiNameHi}
                {d9Changed && (isEn ? ' (Flipped)' : ' (बदला)')}
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Lagna Nakshatra' : 'लग्न नक्षत्र'}</dt>
              <dd className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {candidateKundali.lagnaNakshatraHi} · {isEn ? 'Pada' : 'पद'} {candidateKundali.lagnaPada}
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Moon Nakshatra' : 'चन्द्र नक्षत्र'}</dt>
              <dd
                className={`font-semibold mt-0.5 ${
                  moonPadaChanged
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {candidateKundali.avakahada.janmaNakshatraHi} · {isEn ? 'Pada' : 'पद'}{' '}
                {candidateKundali.avakahada.janmaPada}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? 'Active Dasha Axis' : 'सक्रिय दशा'}</dt>
              <dd
                className={`font-semibold mt-0.5 ${
                  dashaChanged
                    ? 'text-indigo-700 dark:text-indigo-300'
                    : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {candidateDasha.activeMahadasha.planet.nameHi} /{' '}
                {candidateDasha.activeAntardasha.planet.nameHi} /{' '}
                {candidateDasha.activePratyantardasha.planet.nameHi}
                {dashaChanged && (isEn ? ' (Shifted)' : ' (सूक्ष्म परिवर्तन)')}
              </dd>
            </div>
          </dl>
        </article>
      </section>
    </div>
  );
};
