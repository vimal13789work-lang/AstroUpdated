import { readGochar } from '../../lib/timeReading';
import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { isHidden } from '../../data/unverifiedFeatures';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { daySkyKundali } from '../../lib/daySky';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';
import { summarizeYogas } from '../../lib/yogaSummary';
import { BigButton, Panel, useSay } from '../app/kit';
import { ReverseChartCard } from '../common/ReverseChartCard';
import { RashiEmblem } from '../gold/art';
import { Sign, Stage } from '../look/groups';

/** चक्र को पहले दिखाने वाली थीमें: जिनमें सीधे खाने और तालिकाएँ हैं */
export const useChartFirst = (): boolean => {
  const { look } = useAppSettings();
  return look?.stage === 'square' || look?.stage === 'strip' || look?.stage === 'frame';
};

/** राशि, लग्न, नक्षत्र: एक नज़र में कौन */
export const WhoAmI: React.FC<{ onBirth: () => void }> = ({ onBirth }) => {
  const { isEn, say } = useSay();
  const { look, goldLook } = useAppSettings();
  const { profile, kundali } = useUserProfile();
  const chartFirst = useChartFirst();
  const moon = kundali.planets.find((p) => p.key === 'moon')!;
  const rashi = (i: number) => (isEn ? RASHI_NAMES_EN[i] : RASHI_NAMES_HI[i]);
  const yes = (v: boolean) => (v ? say('हाँ', 'Yes') : say('नहीं', 'No'));
  const facts = [
    [say('चन्द्र राशि', 'Moon sign'), rashi(moon.rashiIndex)],
    [say('लग्न', 'Lagna'), rashi(kundali.lagnaRashiIndex)],
    [say('नक्षत्र', 'Nakshatra'), moon.nakshatraNameHi],
    [say('साढ़ेसाती', 'Sade Sati'), yes(kundali.sadeSati.present)],
    [say('मांगलिक', 'Manglik'), yes(kundali.manglik.present)],
  ];
  const edit = (
    <button type="button" onClick={onBirth} aria-label={say(`${profile.name} का जन्म विवरण बदलें`, `Change ${profile.name}'s birth details`)} className="min-h-[44px] rounded-xl border border-line bg-tint px-3 text-base font-semibold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">{say('बदलें', 'Edit')}</button>
  );
  const cell = ([k, v]: string[]) => <div key={k} className="min-w-0 px-2 py-2 max-[350px]:px-1"><dt className="text-[0.875rem] leading-snug text-dim">{k}</dt><dd className="break-words text-lg font-bold leading-snug">{v}</dd></div>;
  const sign = goldLook ? <RashiEmblem rashi={moon.rashiIndex} className="h-[min(33vw,136px)] w-[min(33vw,136px)]" /> : look && !chartFirst && look.stage !== 'poster' ? <div className="w-[min(33vw,136px)]"><Stage look={look} fill={moon.rashiIndex} size="max-w-[136px]"><Sign rashi={moon.rashiIndex} className="h-11 w-11 text-sun" /></Stage></div> : null;

  if (look?.stage === 'poster')
    return (
      <section data-who className="text-text">
        <Stage look={look} fill={moon.rashiIndex}>
          <Sign rashi={moon.rashiIndex} className="h-[84px] w-[84px]" />
          <p className="mt-2 text-[2rem] font-extrabold leading-snug">{facts[0][1]}</p>
          <p className="text-lg font-semibold">{facts[0][0]}</p>
        </Stage>
        <dl className="mt-2 grid grid-cols-2 gap-2">{facts.slice(1).map(([k, v]) => <div key={k} className="rounded-2xl border border-line bg-sheet px-3 py-2"><dt className="text-[0.875rem] text-dim">{k}</dt><dd className="text-lg font-bold leading-snug">{v}</dd></div>)}</dl>
        <div className="mt-2 text-right">{edit}</div>
      </section>
    );
  if (sign)
    return (
      <section data-who className="flex items-center gap-3 rounded-2xl border border-line bg-sheet p-2.5 text-text">
        <div className="shrink-0">{sign}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1 pl-2"><dl className="min-w-0"><dt className="text-[0.875rem] text-dim">{facts[0][0]}</dt><dd className="text-2xl font-bold leading-snug text-sun">{facts[0][1]}</dd></dl>{edit}</div>
          <dl className="grid grid-cols-2">{facts.slice(1).map(cell)}</dl>
        </div>
        <span className="sr-only">{profile.name}</span>
      </section>
    );
  return (
    <section data-who className="rounded-2xl border border-line bg-sheet text-text">
      <dl className="grid grid-cols-3 divide-x divide-line">{facts.slice(0, 3).map(cell)}</dl>
      <div className="flex items-center divide-x divide-line border-t border-line">{facts.slice(3).map((f) => <dl key={f[0]} className="flex-1">{cell(f)}</dl>)}<div className="shrink-0 px-2">{edit}</div></div>
    </section>
  );
};

/** योगों में से सबसे काम का एक, आसान शब्दों में */
export const Strength: React.FC<{ date: Date; city: CityLocation }> = ({ date, city }) => {
  const { isEn, say } = useSay();
  const { look, goldLook } = useAppSettings();
  const { kundali, dasha, yogasReport } = useUserProfile();
  const best = useMemo(() => {
    const moon = kundali.planets.find((p) => p.key === 'moon')!;
    const dashaLords = [dasha.activeMahadasha.planet.key, dasha.activeAntardasha.planet.key] as PlanetKey[];
    const goodTransit = readGochar(moon.rashiIndex, daySkyKundali(date, city)).filter((r) => r.fal.tone === 'good').map((r) => r.fal.planet as PlanetKey);
    return summarizeYogas(yogasReport, kundali, { dashaLords, goodTransit }, 99).top.find((r) => r.yoga.nature === 'auspicious' && r.yoga.plain?.effectHi)?.yoga.plain ?? null;
  }, [kundali, dasha, yogasReport, date, city]);
  if (!best) return null;
  return (
    <section data-strength className="rounded-2xl border border-line border-l-[3px] border-l-sun bg-sheet px-3 py-2.5 text-text">
      <h2 className={`text-[0.9375rem] font-medium ${look || goldLook ? 'text-sun' : 'text-dim'}`}>{say('आपकी सबसे बड़ी खूबी', 'Your biggest strength')}</h2>
      <p className="text-lg font-medium leading-snug">{isEn ? best.effectEn : best.effectHi}</p>
    </section>
  );
};

/** जन्म विवरण न हो तो: जोड़ने का एक बटन, और राशि */
export const NoBirth: React.FC<{ moonRashi: number | null; onBirth: () => void; onRashi: () => void }> = ({ moonRashi, onBirth, onRashi }) => {
  const { isEn, say } = useSay();
  const { look, goldLook } = useAppSettings();
  return (
    <>
      {goldLook && moonRashi !== null && <RashiEmblem rashi={moonRashi} className="mx-auto h-44 w-44" />}
      {look && moonRashi !== null && <Stage look={look} fill={moonRashi} size="max-w-[190px]"><Sign rashi={moonRashi} className="h-16 w-16 text-sun" /></Stage>}
      <Panel>
        <p className="mb-3 text-lg leading-snug">{say('जन्म की तारीख, समय और जगह डालें। आपकी कुंडली और नतीजा यहीं दिखेगा।', 'Add your birth date, time and place. Your chart and results will show here.')}</p>
        <BigButton onClick={onBirth}>{say('जन्म विवरण जोड़ें', 'Add birth details')}</BigButton>
      </Panel>
      <button type="button" onClick={onRashi} className="flex min-h-[60px] items-center justify-between rounded-xl border border-line bg-sheet px-4 text-left text-lg text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
        <span>{say('राशि', 'Rashi')}: <strong className="font-bold">{moonRashi === null ? say('चुनें', 'Choose') : isEn ? RASHI_NAMES_EN[moonRashi] : RASHI_NAMES_HI[moonRashi]}</strong></span>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
      {!isHidden('reverse-chart') && <ReverseChartCard />}
    </>
  );
};
