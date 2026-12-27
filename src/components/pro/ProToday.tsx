import React, { useMemo, useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState } from '../../lib/appRouter';
import { gocharFrom, type GocharFal } from '../../lib/bookRules';
import { daySkyKundali } from '../../lib/daySky';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import { clockWord, dayAnswer, nowAnswer } from '../../lib/simpleDay';
import type { PlanetKey } from '../../lib/vedicKundali';
import type { PanchangData } from '../../lib/vedicPanchang';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useJapCounter } from '../../hooks/useJapCounter';
import { DashaCards } from '../gold/DashaCards';
import { FestivalBlock } from '../gold/FestivalBlock';
import { GoldHeading, LotusMark } from '../gold/art';
import { DayHero, hasHero, useHead } from '../look/DayHero';
import type { ResultRow } from '../look/groups';
import { DayTimes } from '../app/DayTimes';
import { SkyCard } from '../app/SkyCard';
import { BigButton, Panel, TileGrid, ToneTag, useSay } from '../app/kit';
import { PlusShelf, YearBanner } from '../plus/PlusShelf';
import { cn } from '../../lib/utils';
import { dayLabel } from '../simple/SimpleToday';
import { ResultSheet, type ResultDetail } from './ResultSheet';

const ORDER = ['moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
export const gocharDetail = (fal: GocharFal, isEn: boolean, num: (v: string | number) => string): ResultDetail => {
  const p = fal.planet as PlanetKey;
  const name = isEn ? PLANET_NAMES_EN[p] : PLANET_NAMES_HI[p];
  return {
    title: isEn ? `${name} transit` : `${name} का गोचर`,
    tone: fal.tone,
    result: isEn ? fal.en : fal.hi,
    why: isEn ? `${name} is now in house ${fal.house} counted from your Moon sign.` : num(`आपकी चन्द्र राशि से गिनने पर ${name} अभी भाव ${fal.house} में है।`),
    source: [isEn ? `Brihat Samhita, part 2, 57.${fal.verse}` : num(`बृहत्संहिता, भाग 2, 57.${fal.verse}`)],
  };
};

export const NowStrip: React.FC<{ panchang: PanchangData; minute: number | null }> = ({ panchang, minute }) => {
  const { isEn, say, num } = useSay();
  const day = useMemo(() => dayAnswer(panchang), [panchang]);
  const from = panchang.sunriseMinutes;
  const to = Math.max(panchang.sunsetMinutes, ...day.bad.filter((s) => s.start < panchang.sunsetMinutes).map((s) => s.end), 1200);
  const part = (m: number) => `${Math.min(100, Math.max(0, ((m - from) / (to - from)) * 100))}%`;
  const span = (s: { start: number; end: number }) => ({ left: part(s.start), width: `calc(${part(s.end)} - ${part(s.start)})` });
  const at = minute === null ? null : nowAnswer(day, minute);
  const running = at?.state === 'stop' ? panchang.ashubhKaals.filter((k) => k.quality !== 'samanya' && minute! >= k.startMinutes && minute! < k.endMinutes).sort((a, b) => b.endMinutes - a.endMinutes)[0] : null;
  const word = !at
    ? day.best ? say('सबसे अच्छा समय', 'Best time') : say('साफ़ अच्छा समय नहीं', 'No clear good time')
    : at.state === 'stop' ? say(`रुकिए, ${running?.nameHi.replace(/ \(.*\)/, '').replace(/ काल$/, '')} है`, 'Wait, a time to avoid') : at.state === 'go' ? say('शुरू करें, अच्छा समय', 'Go ahead, a good time') : say('सामान्य समय', 'A normal time');
  const right = !at ? (day.best ? num(clockWord(day.best.start, isEn)) : '') : at.until === null ? '' : num(say(`${clockWord(at.until, false)} तक`, `until ${clockWord(at.until, true)}`));
  return (
    <div data-now-strip={at?.state ?? 'other-day'} className="flex flex-col gap-2 text-white">
      <div className="flex items-baseline justify-between gap-3">
        <strong className="text-[1.375rem] font-bold leading-snug">{word}</strong>
        <span className="shrink-0 text-base">{right}</span>
      </div>
      <div aria-hidden="true" className="relative h-6">
        <div className="absolute inset-x-0 top-2 h-2 rounded-sm bg-white/25" />
        {day.bad.filter((s) => s.end > from && s.start < to).map((s) => <div key={s.start} className="absolute top-2 h-2 rounded-sm bg-stop-lit" style={span(s)} />)}
        {day.good.map((s) => <div key={s.start} className="absolute top-2 h-2 rounded-sm bg-go-lit" style={span(s)} />)}
        {minute !== null && minute >= from && minute <= to && <div className="absolute top-0 h-6 w-6 -translate-x-1/2 rounded-full border-[3px] border-ink bg-sun" style={{ left: part(minute) }} />}
      </div>
    </div>
  );
};

export const ProToday: React.FC<{
  panchang: PanchangData;
  date: Date;
  minute: number | null;
  city: CityLocation;
  onGo: (patch: Partial<AppRouteState>) => void;
  onAddBirth: () => void;
  onChat: () => void;
  onShare: () => void;
}> = ({ panchang, date, minute, city, onGo, onAddBirth, onChat, onShare }) => {
  const { isEn, say, num } = useSay();
  const { profile, kundali, dasha } = useUserProfile();
  const { goldLook, look } = useAppSettings();
  const { japCount } = useJapCounter();
  const [detail, setDetail] = useState<ResultDetail | null>(null);
  const moon = kundali.planets.find((p) => p.key === 'moon')!.rashiIndex;
  const rows = useMemo(
    () => (profile.isDefault ? [] : gocharFrom(moon, daySkyKundali(date, city)).map((r) => r.fal).sort((a, b) => ORDER.indexOf(a.planet) - ORDER.indexOf(b.planet))),
    [profile.isDefault, moon, date, city],
  );
  const head = useHead(panchang, minute);
  const pickRows = (tone: 'good' | 'care') => rows.filter((r) => r.tone === tone).slice(0, 2).map((r) => (isEn ? r.en : r.hi));
  const resultRows: ResultRow[] = [{ id: 'good', title: say('अच्छा', 'Good'), good: true, lines: pickRows('good') }, { id: 'care', title: say('संभलकर', 'Careful'), good: false, lines: pickRows('care') }].filter((r) => r.lines.length > 0);
  const limb = (key: string) => panchang.limbs.find((l) => l.key === key);
  const till = (m?: number | null) => (m ? num(say(`${clockWord(m, false)} तक`, `until ${clockWord(m, true)}`)) : '');
  const facts = [
    { k: say('तिथि', 'Tithi'), v: limb('tithi')?.nameHi, n: till(limb('tithi')?.endTimeMinutes) },
    { k: say('नक्षत्र', 'Nakshatra'), v: limb('nakshatra')?.nameHi, n: till(limb('nakshatra')?.endTimeMinutes) },
    { k: say('योग', 'Yoga'), v: limb('yoga')?.nameHi, n: till(limb('yoga')?.endTimeMinutes) },
  ];
  const [maha, antar] = [dasha.activeMahadasha.planet, dasha.activeAntardasha.planet];
  const name = (p: { key: string; nameHi: string }) => (isEn ? PLANET_NAMES_EN[p.key as PlanetKey] : p.nameHi);

  return (
    <div data-pro-today data-stack className="flex flex-col gap-4">
      {look && hasHero(look) && (
        <div data-pro-hero className={cn('-mx-4', look.home !== 'story' && '-mt-2')}>
          <DayHero look={look} panchang={panchang} date={date} minute={minute} head={head} when={minute === null ? num(dayLabel(date, isEn)) : num(clockWord(minute, isEn))} results={resultRows} onTime={() => onGo({ activeTab: 'panchang', panchangSubView: 'muhurat' })} onSky={() => onGo({ activeTab: 'observatory' })} />
        </div>
      )}
      {!look && <SkyCard date={date} city={city} onOpen={() => onGo({ activeTab: 'observatory' })} />}
      <DayTimes full panchang={panchang} date={date} minute={minute} title={say('मुहूर्त', 'Muhurat')} onAll={() => onGo({ activeTab: 'panchang', panchangSubView: 'muhurat' })} />
      <div className="grid grid-cols-2 gap-2">
        {facts.map((x) => (
          <button key={x.k} type="button" onClick={() => onGo({ activeTab: 'panchang' })} className="rounded-xl border border-line bg-sheet px-3.5 py-2.5 text-left text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
            <span className="block text-[0.9375rem] text-dim">{x.k}</span>
            <strong className="block text-xl font-bold leading-snug">{x.v}</strong>
            <span className="block text-[0.9375rem] text-dim">{x.n}</span>
          </button>
        ))}
        <button type="button" onClick={() => (profile.isDefault ? onAddBirth() : onGo({ activeTab: 'kundali', kundaliSubView: 'dasha-now' }))} className="rounded-xl bg-sun px-3.5 py-2.5 text-left text-sun-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-solid">
          <span className="block text-[0.9375rem]">{say('दशा', 'Dasha')}</span>
          <strong className="block text-xl font-bold leading-snug">{profile.isDefault ? say('जन्म विवरण जोड़ें', 'Add birth details') : say(`${name(maha)} में ${name(antar)}`, `${name(antar)} in ${name(maha)}`)}</strong>
          {!profile.isDefault && <span className="block text-[0.9375rem]">{say('देखें', 'See')}</span>}
        </button>
      </div>

      {profile.isDefault ? (
        <Panel title={say('आप पर ग्रहों का असर', 'Planets and you')}>
          <p className="mb-3 text-lg leading-snug">{say('यह आपकी चन्द्र राशि से गिना जाता है। जन्म विवरण डालें।', 'This is counted from your Moon sign. Add your birth details.')}</p>
          <BigButton onClick={onAddBirth}>{say('जन्म विवरण जोड़ें', 'Add birth details')}</BigButton>
        </Panel>
      ) : (
        <Panel title={say('आप पर ग्रहों का असर', 'Planets and you')}>
          <ul>
            {rows.map((fal) => (
              <li key={fal.planet}>
                <button type="button" onClick={() => setDetail(gocharDetail(fal, isEn, num))} className="flex min-h-[54px] w-full items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
                  <span className="w-[70px] shrink-0 text-lg font-bold">{isEn ? PLANET_NAMES_EN[fal.planet as PlanetKey] : PLANET_NAMES_HI[fal.planet as PlanetKey]}</span>
                  <span className="min-w-0 flex-1 text-base leading-snug">{isEn ? fal.en : fal.hi}</span>
                  <ToneTag tone={fal.tone} />
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {look && <SkyCard date={date} city={city} onOpen={() => onGo({ activeTab: 'observatory' })} />}
      <YearBanner now={new Date()} />
      <PlusShelf ids={['work', 'match', 'family', 'alerts']} />

      {(goldLook || look) && (
        <>
          {!profile.isDefault && <DashaCards now={date} onOpen={() => onGo({ activeTab: 'kundali', kundaliSubView: 'dasha-now' })} />}
          <FestivalBlock date={date} city={city} />
          <GoldHeading>{say('आज का जप', 'Japa for today')}</GoldHeading>
          <button type="button" onClick={() => onGo({ activeTab: 'sadhana' })} className="flex min-h-[80px] items-center gap-3.5 rounded-2xl border border-line bg-sheet px-4 text-left text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
            {goldLook && <LotusMark className="h-12 w-12 shrink-0" />}
            <span className="min-w-0 flex-1"><span className="block text-lg font-semibold leading-snug">{say('माला शुरू करें', 'Start your mala')}</span><span className="block text-base text-dim">{num(say(`${japCount % 108} / 108`, `${japCount % 108} / 108`))}</span></span>
            <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-sun text-sun"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
          </button>
        </>
      )}

      <BigButton look="solid" onClick={onChat}><MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />{say('ज्योतिषी से पूछें', 'Ask the astrologer')}</BigButton>
      <TileGrid
        cols={2}
        items={[{ id: 'dash', label: say('मेरा डैशबोर्ड', 'My dashboard') }, { id: 'share', label: say('शेयर कार्ड', 'Share card') }]}
        onPick={(id) => (id === 'share' ? onShare() : onGo({ activeTab: 'home', hub: false }))}
      />
      <ResultSheet detail={detail} onClose={() => setDetail(null)} />
    </div>
  );
};
