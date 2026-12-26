import React, { useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { askAbout, checkCount, keyOf, loadChecks, saveCheck, type CheckAnswer } from '../../lib/dayCheck';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useSay } from '../app/kit';
import { useTodayLines } from '../simple/SimpleToday';

/** रात को एक सवाल: आज ऐप ने जो कहा, वह सही निकला या नहीं */
export const DayCheckCard: React.FC<{ now: Date; city: CityLocation; moonRashi: number | null }> = ({ now, city, moonRashi }) => {
  const { isEn, say, num } = useSay();
  const { profile, activeProfileId } = useUserProfile();
  const who = profile.isDefault ? `rashi-${moonRashi}` : activeProfileId;
  const [, again] = useState(0);
  const list = loadChecks(who);
  const [held, setHeld] = useState<Date | null>(null);
  const day = held ?? askAbout(now, list);
  const lines = useTodayLines(moonRashi, day ?? now, city);
  if (!day || !lines) return null;
  const line = lines.good[0] ?? lines.care[0];
  if (!line) return null;
  const done = list.find((x) => x.date === keyOf(day));
  const today = day.toDateString() === now.toDateString();
  const count = checkCount(list, now);
  const answer = (a: CheckAnswer) => {
    triggerHaptic('light');
    setHeld(day);
    saveCheck({ who, date: keyOf(day), answer: a });
    again((n) => n + 1);
  };
  return (
    <section data-day-check className="rounded-2xl border border-line bg-sheet p-4 text-text">
      <h2 className="text-xl font-bold leading-snug">{today ? say('क्या आज यह सही निकला?', 'Did this come true today?') : say('क्या कल यह सही निकला?', 'Did this come true yesterday?')}</h2>
      <p className="mt-1 text-lg leading-snug">{isEn ? line.en : line.hi}</p>
      <div role="group" aria-label={say('जवाब', 'Answer')} className="mt-3 grid grid-cols-3 gap-2">
        {([['yes', say('हाँ', 'Yes')], ['part', say('थोड़ा', 'Partly')], ['no', say('नहीं', 'No')]] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={done?.answer === id} onClick={() => answer(id)} className={cn('min-h-[50px] rounded-xl border text-lg font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', done?.answer === id ? 'border-solid bg-solid text-solid-fg' : 'border-line bg-tint text-text')}>{label}</button>
        ))}
      </div>
      {count.total > 0 && (
        <p role="status" className="mt-3 text-base leading-snug">
          {num(count.total < 5
            ? say(`${count.total} दिन का जवाब मिला। 5 दिन के बाद बताएँगे कितनी बार सही निकला।`, `${count.total} ${count.total === 1 ? 'day' : 'days'} answered. After 5 you will see how often it was right.`)
            : say(`पिछले 30 दिन: ${count.total} में से ${count.yes} दिन सही, ${count.part} दिन थोड़ा।`, `Last 30 days: right on ${count.yes} of ${count.total}, partly on ${count.part}.`))}
        </p>
      )}
    </section>
  );
};
