import React from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import { antarFal, dashaFal } from '../../lib/dashaFal';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import { MONTH_NAME } from '../simple/SimpleToday';
import { useAppSettings } from '../../context/AppSettingsContext';
import { GoldHeading } from './art';

/** अभी की महादशा और अन्तर्दशा: कितनी बीती, कितनी बाकी, एक पंक्ति का नतीजा */
export const DashaCards: React.FC<{ now: Date; onOpen: () => void }> = ({ now, onOpen }) => {
  const { isEn, say, num } = useSay();
  const { goldLook } = useAppSettings();
  const { kundali, dasha } = useUserProfile();
  const maha = dasha.activeMahadasha;
  const antar = dasha.activeAntardasha;
  const [mk, ak] = [maha.planet.key as PlanetKey, antar.planet.key as PlanetKey];
  const mahaLine = dashaFal(kundali, mk).lines[0]?.line;
  const antarLine = antarFal(mk, ak);
  const month = (d: Date) => num(`${MONTH_NAME[d.getMonth()][isEn ? 1 : 0]} ${d.getFullYear()}`);
  const left = (end: Date) => {
    const months = Math.max(0, Math.round((end.getTime() - now.getTime()) / (30.44 * 86400000)));
    const [y, m] = [Math.floor(months / 12), months % 12];
    return num(isEn ? `${y ? `${y}y ` : ''}${m || !y ? `${m}m ` : ''}left` : `${y ? `${y} साल ` : ''}${m || !y ? `${m} माह ` : ''}बाकी`);
  };
  const cards = [
    { k: say('महादशा', 'Mahadasha'), p: mk, a: maha.startDate, z: maha.endDate, text: mahaLine ? (isEn ? mahaLine.en : mahaLine.hi) : '' },
    { k: say('अन्तर्दशा', 'Antardasha'), p: ak, a: antar.startDate, z: antar.endDate, text: antarLine ? (isEn ? antarLine.en : antarLine.hi) : say('इस पर ग्रंथ एकमत नहीं हैं।', 'The texts do not agree on this.') },
  ];
  if (!goldLook)
    return (
      <section data-gold-dasha className="flex flex-col gap-2">
        <GoldHeading>{say('आपकी दशा', 'Your planet periods')}</GoldHeading>
        <button type="button" onClick={onOpen} className="divide-y divide-line rounded-2xl border border-line bg-sheet text-left text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun">
          {cards.map((c) => {
            const done = Math.min(100, Math.max(0, ((now.getTime() - c.a.getTime()) / (c.z.getTime() - c.a.getTime())) * 100));
            return (
              <span key={c.k} className="block px-3 py-2.5">
                <span className="flex items-baseline justify-between gap-3"><span><strong className="text-lg font-semibold">{isEn ? PLANET_NAMES_EN[c.p] : PLANET_NAMES_HI[c.p]}</strong> <span className="text-[0.9375rem] text-dim">{c.k}</span></span><span className="text-[0.9375rem] text-dim">{left(c.z)}</span></span>
                <span aria-hidden="true" className="my-1.5 block h-1 overflow-hidden rounded-sm bg-tint"><span className="block h-full bg-sun" style={{ width: `${Math.max(2, done)}%` }} /></span>
                <span className="flex justify-between text-[0.875rem] text-dim"><span>{month(c.a)}</span><span>{num(say(`${Math.round(done)}% बीती`, `${Math.round(done)}% done`))}</span><span>{month(c.z)}</span></span>
                {c.text && <span className="mt-1 block text-base leading-snug">{c.text}</span>}
              </span>
            );
          })}
        </button>
      </section>
    );
  return (
    <section data-gold-dasha className="flex flex-col gap-4">
      <GoldHeading hint={say('कार्ड बाएँ खिसकाएँ', 'Slide the cards')}>{say('आपकी दशा', 'Your planet periods')}</GoldHeading>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
        {cards.map((c) => {
          const done = Math.min(100, Math.max(0, ((now.getTime() - c.a.getTime()) / (c.z.getTime() - c.a.getTime())) * 100));
          return (
            <button key={c.k} type="button" onClick={onOpen} className={cn('flex w-[84%] max-w-[380px] shrink-0 snap-center flex-col rounded-2xl border border-line bg-sheet p-4 text-left text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sun')}>
              <span className="text-[0.9375rem] font-semibold text-sun">{c.k}</span>
              <span className="mt-1 flex w-full items-center justify-between gap-3">
                <strong className="text-2xl font-semibold leading-snug">{isEn ? PLANET_NAMES_EN[c.p] : PLANET_NAMES_HI[c.p]}</strong>
                <span className="gold-metal shrink-0 rounded-full px-3 py-1 text-[0.9375rem] font-bold leading-snug text-sun-fg">{left(c.z)}</span>
              </span>
              <span aria-hidden="true" className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-tint"><span className="block h-full rounded-full bg-[#E8D49A]" style={{ width: `${Math.max(3, done)}%` }} /></span>
              <span className="mt-1.5 flex w-full justify-between gap-2 text-[0.875rem] text-dim"><span>{month(c.a)}</span><span>{num(say(`${Math.round(done)}% बीती`, `${Math.round(done)}% done`))}</span><span>{month(c.z)}</span></span>
              {c.text && <span className="mt-3 text-lg leading-snug">{c.text}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
};
