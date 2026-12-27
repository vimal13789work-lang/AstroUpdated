import React, { useMemo, useState } from 'react';
import { ArrowUp, ChevronRight, ShieldAlert, Sparkles, UserRound } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { clock, clockWord, dayAnswer, nowAnswer, vedicDayAt } from '../../lib/simpleDay';
import { calculateVedicPanchang, type PanchangData } from '../../lib/vedicPanchang';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { DayTimes } from '../app/DayTimes';
import { useSay } from '../app/kit';
import { SHORT_MONTH } from '../pro/ProPanchang';
import { SHORT_DAY, dayLabel, useTodayLines } from '../simple/SimpleToday';
import { NoUser } from '../hub/NoUser';
import { DayCheckCard } from '../plus/DayCheckCard';
import { PlusShelf, YearBanner } from '../plus/PlusShelf';
import { FestivalBlock } from './FestivalBlock';
import { GoldHeading, GoldLine, LotusMark } from './art';

const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';

/** स्वर्ण रात का पहला पन्ना। नतीजे वही, रूप अलग। */
export const GoldToday: React.FC<{
  now: Date;
  city: CityLocation;
  moonRashi: number | null;
  onCity: () => void;
  onSettings: () => void;
  onTime: () => void;
  onAsk: () => void;
  onBirth: () => void;
  more: (panchang: PanchangData, date: Date) => React.ReactNode;
}> = ({ now, city, moonRashi, onCity, onSettings, onTime, onAsk, onBirth, more }) => {
  const { isEn, say, num } = useSay();
  const { profile } = useUserProfile();
  const dateKey = now.toDateString();
  const [choice, setChoice] = useState<{ key: string; offset: number }>({ key: dateKey, offset: 0 });
  const offset = choice.key === dateKey ? choice.offset : 0;
  const date = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12), [dateKey, offset]); // eslint-disable-line react-hooks/exhaustive-deps
  const dayPanchang = useMemo(() => calculateVedicPanchang(date, city), [date, city]);
  const civil = now.getHours() * 60 + now.getMinutes();
  const minuteKey = Math.floor(now.getTime() / 60000);
  const live = useMemo(() => vedicDayAt(now, city), [minuteKey, city]); // eslint-disable-line react-hooks/exhaustive-deps
  const answer = useMemo(() => nowAnswer(dayAnswer(live.panchang), live.minute), [live]);
  const best = useMemo(() => dayAnswer(dayPanchang).best, [dayPanchang]);
  const lines = useTodayLines(moonRashi, date, city);

  const until = answer.until === null ? '' : num(clockWord(answer.until, isEn));
  const head =
    offset > 0
      ? best
        ? { state: 'day', color: 'text-text', word: num(`${clock(best.start)} ${say('से', 'to')} ${clock(best.end)}`), text: say(`${clockWord(best.start, false).split(' ')[0]} का यह समय सबसे अच्छा है`, `The best time, in the ${clockWord(best.start, true).endsWith('AM') ? 'morning' : 'afternoon'}`) }
        : { state: 'day', color: 'text-text', word: say('साफ़ समय नहीं', 'No clear time'), text: say('इस दिन नया काम टालें', 'Avoid new work this day') }
      : answer.state === 'stop'
        ? { state: 'stop', color: 'text-stop-lit', word: say('अभी रुकिए', 'Wait for now'), text: say(`नया काम ${until} के बाद शुरू करें`, `Start new work after ${until}`) }
        : answer.state === 'go'
          ? { state: 'go', color: 'text-go-lit', word: say('शुरू करें', 'Go ahead'), text: say(`अच्छा समय ${until} तक है`, `A good time until ${until}`) }
          : { state: 'plain', color: 'text-text', word: say('सामान्य समय', 'A normal time'), text: until ? say(`${until} तक कोई रोक नहीं`, `Nothing to avoid until ${until}`) : say('आगे कोई रोक नहीं', 'Nothing to avoid') };
  const hour = now.getHours();
  const greet = hour < 4 || hour >= 20 ? say('शुभ रात्रि', 'Good night') : hour < 12 ? say('सुप्रभात', 'Good morning') : hour < 16 ? say('नमस्ते', 'Good afternoon') : say('शुभ संध्या', 'Good evening');
  const name = profile.isDefault ? '' : profile.name.trim().split(/\s+/)[0];
  const cityName = isEn ? city.nameEn ?? city.nameHi : city.nameHi;

  return (
    <div data-simple-today data-gold-today>
      <section data-now={head.state} className="gold-sky px-4 pb-7 pt-[calc(1rem+env(safe-area-inset-top))] text-center text-text">
        <div className="flex items-center justify-between gap-3 text-left">
          <div className="min-w-0">
            <p className="text-base leading-snug text-dim">{greet}</p>
            {name ? <p className="truncate text-2xl font-semibold leading-snug">{name}</p> : <NoUser onAdd={onBirth} />}
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <button type="button" onClick={onCity} className={cn('min-h-[44px] max-w-[42vw] truncate rounded-full border border-[#8A7038] bg-black/40 px-4 text-base font-semibold text-sun', RING)}>{cityName.split(' (')[0]}</button>
            <button type="button" onClick={onSettings} aria-label={say('सेटिंग', 'Settings')} className={cn('flex h-12 w-12 items-center justify-center rounded-full border border-line bg-black/40', RING)}><UserRound className="h-6 w-6" aria-hidden="true" /></button>
          </div>
        </div>

        <div role="group" aria-label={say('दिन चुनें', 'Choose a day')} className="mt-5 grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((i) => {
            const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
            const on = i === offset;
            return (
              <button key={i} type="button" aria-pressed={on} onClick={() => { triggerHaptic('light'); setChoice({ key: dateKey, offset: i }); }} className={cn('flex min-h-[78px] min-w-0 flex-col items-center justify-center rounded-xl border py-1.5 leading-tight', RING, on ? 'gold-glow border-[#E8D49A] text-text' : 'border-line bg-black/40 text-dim')}>
                <span className="text-[0.875rem]">{i === 0 ? say('आज', 'Today') : i === 1 ? say('कल', 'Tmrw') : SHORT_MONTH[d.getMonth()][isEn ? 1 : 0]}</span>
                <strong className="text-xl font-bold text-text">{num(d.getDate())}</strong>
                <span className="text-[0.875rem]">{SHORT_DAY[d.getDay()][isEn ? 1 : 0]}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-7 text-base font-medium text-sun">{offset === 0 ? num(say(`अभी, ${clockWord(civil, false)}`, `Now, ${clockWord(civil, true)}`)) : num(dayLabel(date, isEn))}</p>
        <h1 className={cn('text-[clamp(2.125rem,11vw,3rem)] font-semibold leading-[1.3]', head.color)}>{head.word}</h1>
        <p className="mx-auto max-w-[19rem] text-lg leading-snug">{num(head.text)}</p>
        <button type="button" onClick={onTime} className={cn('mt-2 inline-flex min-h-[44px] items-center gap-1 rounded-full px-4 text-lg font-semibold text-sun', RING)}>{say('अच्छा समय देखें', 'See good times')}<ChevronRight className="h-5 w-5" aria-hidden="true" /></button>

        <button type="button" onClick={onAsk} className={cn('gold-glow mt-3 flex min-h-[72px] w-full items-center gap-3 rounded-full border border-[#B79B57] py-2 pl-2.5 pr-2.5 text-left', RING)}>
          <LotusMark className="h-[52px] w-[52px] shrink-0" />
          <span className="min-w-0 flex-1 text-lg leading-snug">{say('मेरे सितारे क्या कहते हैं?', 'What do my stars say?')}</span>
          <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full border border-line bg-black/50"><ArrowUp className="h-6 w-6" aria-hidden="true" /></span>
        </button>
      </section>
      <GoldLine />

      <div className="flex flex-col gap-5 px-4 pb-6 pt-4">
        <GoldHeading hint={num(dayLabel(date, isEn))}>{say('आज के मुहूर्त', 'Muhurat').replace('आज', offset === 0 ? 'आज' : offset === 1 ? 'कल' : 'इस दिन')}</GoldHeading>
        <DayTimes panchang={dayPanchang} date={date} minute={offset === 0 ? civil : null} title="" onAll={onTime} />

        {lines && lines.good.length + lines.care.length > 0 && (
          <>
            <GoldHeading>{offset === 0 ? say('आज का नतीजा', 'Your result today') : say('इस दिन का नतीजा', 'Your result this day')}</GoldHeading>
            <div className="flex flex-col gap-3">
              {([['good', lines.good, Sparkles, say('अच्छा रहेगा', 'Going well'), say('बढ़त', 'Rising'), 'bg-go text-white'], ['care', lines.care, ShieldAlert, say('संभलकर', 'Be careful'), say('ध्यान दें', 'Watch'), 'bg-stop text-white']] as const).filter(([, l]) => l.length > 0).map(([id, list, Icon, title, tag, color]) => (
                <div key={id} data-result={id} className="rounded-2xl border border-line bg-sheet p-4 text-text">
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="gold-metal flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sun-fg"><Icon className="h-6 w-6" /></span>
                    <h3 className="min-w-0 flex-1 text-xl font-semibold leading-snug">{title}</h3>
                    <span className={cn('shrink-0 rounded-full px-3 py-1 text-[0.9375rem] font-bold leading-snug', color)}>{tag}</span>
                  </div>
                  {list.map((l) => <p key={l.planet} className="mt-2.5 text-lg leading-snug">{isEn ? l.en : l.hi}</p>)}
                </div>
              ))}
            </div>
          </>
        )}
        {more(dayPanchang, date)}
        <DayCheckCard now={now} city={city} moonRashi={moonRashi} />
        <YearBanner now={now} />
        <PlusShelf ids={['work', 'family', 'alerts']} />
        <FestivalBlock date={date} city={city} />
        <p className="pt-1 text-center text-[0.9375rem] leading-snug text-dim">{say('यह पारंपरिक ज्योतिष पर आधारित मार्गदर्शन है।', 'This is guidance based on traditional astrology.')}</p>
      </div>
    </div>
  );
};
