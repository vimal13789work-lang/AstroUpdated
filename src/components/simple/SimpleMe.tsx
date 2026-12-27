import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { isHidden } from '../../data/unverifiedFeatures';
import { useUserProfile } from '../../context/UserProfileContext';
import { antarFal } from '../../lib/dashaFal';
import { gocharFrom } from '../../lib/bookRules';
import { daySkyKundali } from '../../lib/daySky';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { summarizeYogas } from '../../lib/yogaSummary';
import type { PlanetKey } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { BigButton, useSay } from '../app/kit';
import { useAppSettings } from '../../context/AppSettingsContext';
import { DashaCards } from '../gold/DashaCards';
import { ZodiacWheel } from '../look/parts';
import { RashiEmblem, SIGN } from '../gold/art';
import { YearBanner } from '../plus/PlusShelf';
import { BirthTimeNotice } from '../common/BirthTimeNotice';
import { ReverseChartCard } from '../common/ReverseChartCard';

const HEAD = 'bg-ink px-5 pb-[22px] pt-[calc(1.25rem+env(safe-area-inset-top))] text-white';

const Sign: React.FC<{ rashi: number }> = ({ rashi }) => <svg viewBox="0 0 100 100" className="h-[88px] w-[88px]" aria-hidden="true"><path d={SIGN[rashi]} fill="none" stroke="var(--app-sun)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export const SimpleMe: React.FC<{ now: Date; city: CityLocation; moonRashi: number | null; onRashi: () => void; onBirth: () => void; onOpenPro: () => void; onDasha: () => void }> = ({ now, city, moonRashi, onRashi, onBirth, onOpenPro, onDasha }) => {
  const { isEn, say } = useSay();
  const { profile, kundali, dasha, yogasReport } = useUserProfile();
  const { goldLook, look } = useAppSettings();
  const dateKey = now.toDateString();
  const rashi = (i: number) => (isEn ? RASHI_NAMES_EN[i] : RASHI_NAMES_HI[i]);

  const result = useMemo(() => {
    if (profile.isDefault) return null;
    const moon = kundali.planets.find((p) => p.key === 'moon')!;
    const lords = [dasha.activeMahadasha.planet.key, dasha.activeAntardasha.planet.key] as PlanetKey[];
    const goodTransit = gocharFrom(moon.rashiIndex, daySkyKundali(now, city)).filter((r) => r.fal.tone === 'good').map((r) => r.fal.planet as PlanetKey);
    const best = summarizeYogas(yogasReport, kundali, { dashaLords: lords, goodTransit }, 99).top.find((r) => r.yoga.nature === 'auspicious' && r.yoga.plain?.effectHi);
    return { moon, best: best?.yoga.plain ?? null, now: antarFal(lords[0], lords[1]) };
  }, [profile.isDefault, kundali, dasha, yogasReport, city, dateKey]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!result)
    return (
      <div data-simple-me>
        <section className={cn(HEAD, goldLook && 'gold-sky text-center')}>
          {goldLook && moonRashi !== null && <RashiEmblem rashi={moonRashi} className="mx-auto h-52 w-52" />}
          {look && <div className="mb-3"><ZodiacWheel className="max-w-[240px]" fill={moonRashi}>{moonRashi !== null && <Sign rashi={moonRashi} />}</ZodiacWheel></div>}
          <h1 className="text-[1.75rem] font-extrabold leading-snug text-white">{say('मेरी कुंडली', 'My chart')}</h1>
          <p className="mt-1 text-lg">{say('जन्म की तारीख, समय और जगह डालें। नतीजा यहीं दिखेगा।', 'Add your birth date, time and place. Your result will show here.')}</p>
          <BigButton look="sun" className="mt-4" onClick={onBirth}>{say('जन्म विवरण जोड़ें', 'Add birth details')}</BigButton>
        </section>
        <div className="flex flex-col gap-3 px-5 py-[18px]">
          <button type="button" onClick={onRashi} className="flex min-h-[64px] items-center justify-between rounded-xl bg-tint px-5 text-left text-lg text-text">
            <span>{say('राशि', 'Rashi')}: <strong className="font-bold">{moonRashi === null ? say('चुनें', 'Choose') : rashi(moonRashi)}</strong></span>
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          {!isHidden('reverse-chart') && <ReverseChartCard />}
        </div>
      </div>
    );

  const facts = [
    [say('राशि', 'Rashi'), rashi(result.moon.rashiIndex)],
    [say('लग्न', 'Lagna'), rashi(kundali.lagnaRashiIndex)],
    [say('नक्षत्र', 'Nakshatra'), result.moon.nakshatraNameHi],
  ];
  const good = result.now?.tone === 'good';
  return (
    <div data-simple-me>
      {look ? (
        <section className="relative px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-center text-text">
          <button type="button" onClick={onBirth} className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-10 min-h-[44px] rounded-2xl border border-line bg-sheet px-3.5 text-[0.9375rem] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun">{say('बदलें', 'Change')}</button>
          <ZodiacWheel className="max-w-[236px]" fill={result.moon.rashiIndex}><Sign rashi={result.moon.rashiIndex} /></ZodiacWheel>
          <h1 className="mt-2 break-words text-2xl font-semibold leading-snug">{profile.name}</h1>
          <p className="text-base text-sun">{say('चन्द्र राशि', 'Moon sign')}: {facts[0][1]}</p>
          <dl className="mt-2.5 grid grid-cols-4 divide-x divide-line rounded-2xl border border-line bg-sheet py-2">
            {[...facts.slice(1), [say('साढ़ेसाती', 'Sade Sati'), kundali.sadeSati.present ? say('हाँ', 'Yes') : say('नहीं', 'No')], [say('मांगलिक', 'Manglik'), kundali.manglik.present ? say('हाँ', 'Yes') : say('नहीं', 'No')]].map(([k, v]) => <div key={k} className="min-w-0 px-1"><dt className="text-[0.8125rem] leading-snug text-dim">{k}</dt><dd className="break-words text-[0.9375rem] font-semibold leading-snug">{v}</dd></div>)}
          </dl>
        </section>
      ) : goldLook ? (
        <section className="gold-sky relative px-4 pb-7 pt-[calc(1rem+env(safe-area-inset-top))] text-center text-text">
          <button type="button" onClick={onBirth} className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] min-h-[44px] rounded-full border border-[#8A7038] bg-black/40 px-4 text-base font-semibold text-sun focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{say('बदलें', 'Change')}</button>
          <RashiEmblem rashi={result.moon.rashiIndex} className="mx-auto mt-6 h-[min(64vw,250px)] w-[min(64vw,250px)]" />
          <p className="mt-1 text-lg font-semibold text-sun">{say('चन्द्र राशि', 'Moon sign')}: {facts[0][1]}</p>
          <h1 className="break-words text-[2rem] font-semibold leading-snug text-text">{profile.name}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {facts.slice(1).map(([k, v]) => <div key={k} className="rounded-2xl border border-line bg-black/45 px-3 py-2.5"><dt className="text-[0.9375rem] text-dim">{k}</dt><dd className="text-xl font-semibold leading-snug">{v}</dd></div>)}
          </dl>
        </section>
      ) : (
        <section className={HEAD}>
          <div className="flex items-center justify-between gap-3">
            <h1 className="min-w-0 break-words text-[1.75rem] font-extrabold leading-snug text-white">{profile.name}</h1>
            <button type="button" onClick={onBirth} className="min-h-[44px] shrink-0 rounded-xl bg-ink-soft px-[18px] text-base font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{say('बदलें', 'Change')}</button>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {facts.map(([k, v]) => <div key={k}><dt className="text-[0.9375rem]">{k}</dt><dd className="text-xl font-bold leading-snug">{v}</dd></div>)}
          </dl>
        </section>
      )}
      <div className={cn('flex flex-col pb-4 pt-[18px]', look ? 'gap-2.5 px-3 !pt-3' : goldLook ? 'gap-4 px-4' : 'gap-3 px-5')}>
        <BirthTimeNotice />
        {look && result.best && (
          <section className="rounded-2xl border border-line border-l-[3px] border-l-sun bg-sheet px-3 py-2.5 text-text">
            <h2 className="text-[0.9375rem] font-medium text-sun">{say('आपकी सबसे बड़ी खूबी', 'Your biggest strength')}</h2>
            <p className="text-lg font-medium leading-snug">{isEn ? result.best.effectEn : result.best.effectHi}</p>
          </section>
        )}
        {!look && result.best && (
          <section className="flex min-h-[140px] flex-col justify-between gap-3 rounded-2xl bg-sun px-5 pb-5 pt-[18px] text-sun-fg">
            <h2 className="text-lg font-bold">{say('आपकी सबसे बड़ी खूबी', 'Your biggest strength')}</h2>
            <p className="text-2xl font-bold leading-snug">{isEn ? result.best.effectEn : result.best.effectHi}</p>
          </section>
        )}
        {!goldLook && !look && <section className={cn('rounded-2xl px-5 pb-[18px] pt-4', result.now ? (good ? 'border border-go/35 bg-go-soft text-go-text' : 'border border-stop/35 bg-stop-soft text-stop-text') : 'bg-tint text-text')}>
          <h2 className="text-lg font-bold">{say('अभी का दौर', 'Your phase now')}</h2>
          <p className="mt-0.5 text-lg font-semibold leading-snug">
            {result.now ? (isEn ? result.now.en : result.now.hi) : say('इस दौर पर ग्रंथ एकमत नहीं हैं, इसलिए कोई नतीजा नहीं दिखाया।', 'The texts do not agree on this phase, so no result is shown.')}
          </p>
        </section>}
        {!look && <div className="grid grid-cols-2 gap-2.5">
          {[[say('साढ़ेसाती', 'Sade Sati'), kundali.sadeSati.present], [say('मांगलिक', 'Manglik'), kundali.manglik.present]].map(([k, v]) => (
            <div key={String(k)} className="rounded-xl border border-line bg-sheet px-4 py-3 text-text">
              <p className="text-base">{k}</p>
              <p className="text-[1.625rem] font-extrabold leading-snug">{v ? say('हाँ', 'Yes') : say('नहीं', 'No')}</p>
            </div>
          ))}
        </div>}
        {look && <DashaCards now={now} onOpen={onDasha} />}
        <YearBanner now={now} always />
        {goldLook && <DashaCards now={now} onOpen={onDasha} />}
        <BigButton look="soft" onClick={onOpenPro}>{say('पूरी कुंडली प्रो में देखें', 'See the full chart in Pro')}<ChevronRight className="h-5 w-5" aria-hidden="true" /></BigButton>
      </div>
    </div>
  );
};
