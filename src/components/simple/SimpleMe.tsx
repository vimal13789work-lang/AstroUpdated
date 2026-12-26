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
import { BirthTimeNotice } from '../common/BirthTimeNotice';
import { ReverseChartCard } from '../common/ReverseChartCard';

const HEAD = 'bg-ink px-5 pb-[22px] pt-[calc(1.25rem+env(safe-area-inset-top))] text-white';

export const SimpleMe: React.FC<{ now: Date; city: CityLocation; moonRashi: number | null; onRashi: () => void; onBirth: () => void; onOpenPro: () => void }> = ({ now, city, moonRashi, onRashi, onBirth, onOpenPro }) => {
  const { isEn, say } = useSay();
  const { profile, kundali, dasha, yogasReport } = useUserProfile();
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
        <section className={HEAD}>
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
      <section className={HEAD}>
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 break-words text-[1.75rem] font-extrabold leading-snug text-white">{profile.name}</h1>
          <button type="button" onClick={onBirth} className="min-h-[44px] shrink-0 rounded-xl bg-ink-soft px-[18px] text-base font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{say('बदलें', 'Change')}</button>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {facts.map(([k, v]) => <div key={k}><dt className="text-[0.9375rem]">{k}</dt><dd className="text-xl font-bold leading-snug">{v}</dd></div>)}
        </dl>
      </section>
      <div className="flex flex-col gap-3 px-5 pb-4 pt-[18px]">
        <BirthTimeNotice />
        {result.best && (
          <section className="flex min-h-[140px] flex-col justify-between gap-3 rounded-2xl bg-sun px-5 pb-5 pt-[18px] text-sun-fg">
            <h2 className="text-lg font-bold">{say('आपकी सबसे बड़ी खूबी', 'Your biggest strength')}</h2>
            <p className="text-2xl font-bold leading-snug">{isEn ? result.best.effectEn : result.best.effectHi}</p>
          </section>
        )}
        <section className={cn('rounded-2xl px-5 pb-[18px] pt-4', result.now ? (good ? 'border border-go/35 bg-go-soft text-go-text' : 'border border-stop/35 bg-stop-soft text-stop-text') : 'bg-tint text-text')}>
          <h2 className="text-lg font-bold">{say('अभी का दौर', 'Your phase now')}</h2>
          <p className="mt-0.5 text-lg font-semibold leading-snug">
            {result.now ? (isEn ? result.now.en : result.now.hi) : say('इस दौर पर ग्रंथ एकमत नहीं हैं, इसलिए कोई नतीजा नहीं दिखाया।', 'The texts do not agree on this phase, so no result is shown.')}
          </p>
        </section>
        <div className="grid grid-cols-2 gap-2.5">
          {[[say('साढ़ेसाती', 'Sade Sati'), kundali.sadeSati.present], [say('मांगलिक', 'Manglik'), kundali.manglik.present]].map(([k, v]) => (
            <div key={String(k)} className="rounded-xl border border-line bg-sheet px-4 py-3 text-text">
              <p className="text-base">{k}</p>
              <p className="text-[1.625rem] font-extrabold leading-snug">{v ? say('हाँ', 'Yes') : say('नहीं', 'No')}</p>
            </div>
          ))}
        </div>
        <BigButton look="soft" onClick={onOpenPro}>{say('पूरी कुंडली प्रो में देखें', 'See the full chart in Pro')}<ChevronRight className="h-5 w-5" aria-hidden="true" /></BigButton>
      </div>
    </div>
  );
};
