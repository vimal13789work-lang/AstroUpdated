import React, { useEffect, useMemo, useState } from 'react';
import { type LucideIcon, BookOpen, BriefcaseBusiness, CalendarPlus, Flame, Plane, Stethoscope, Store } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { planBestUpcomingMuhurats, type MuhuratDecisionCategory, type PlannedMuhuratOption } from '../../lib/muhuratPlanner';
import { remind } from '../../lib/remind';
import { clockWord } from '../../lib/simpleDay';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { BigButton, useSay } from '../app/kit';
import { dayLabel } from '../simple/SimpleToday';
import { AddBirth, PlusPage } from './parts';

/** हर काम उसी वर्ग में जिसका नियम किताब से है; वाहन का मुहूर्त अलग वर्ग है, इसलिए यहाँ लेन-देन में नहीं मिलाया */
const WORKS = [
  { id: 'interview', hi: 'इंटरव्यू', en: 'Interview', icon: BriefcaseBusiness, cat: 'vyapar' },
  { id: 'business', hi: 'काम या डील', en: 'Work or deal', icon: Store, cat: 'vyapar' },
  { id: 'travel', hi: 'यात्रा', en: 'Travel', icon: Plane, cat: 'yatra' },
  { id: 'study', hi: 'पढ़ाई या कोर्स', en: 'Study or course', icon: BookOpen, cat: 'vidya' },
  { id: 'health', hi: 'इलाज', en: 'Treatment', icon: Stethoscope, cat: 'medical' },
  { id: 'puja', hi: 'पूजा', en: 'Puja', icon: Flame, cat: 'puja' },
] as const satisfies readonly { id: string; hi: string; en: string; icon: LucideIcon; cat: MuhuratDecisionCategory }[];
const DAYS = 30;

export const WorkPage: React.FC<{ now: Date; city: CityLocation; onClose: () => void; onBirth: () => void }> = ({ now, city, onClose, onBirth }) => {
  const { isEn, say, num } = useSay();
  const { goldLook } = useAppSettings();
  const { profile, kundali } = useUserProfile();
  const [workId, setWorkId] = useState<string | null>(null);
  const [result, setResult] = useState<{ key: string; list: PlannedMuhuratOption[] } | null>(null);
  const work = WORKS.find((w) => w.id === workId) ?? null;
  const today = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12), [now.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = work ? `${work.cat}-${today.toDateString()}-${city.id}-${kundali.birthDateStr}` : '';
  const minute = now.getHours() * 60 + now.getMinutes();

  useEffect(() => {
    if (!work || profile.isDefault || result?.key === key) return;
    // पहले "देख रहे हैं" दिखे, फिर 30 दिन की गिनती
    const t = window.setTimeout(() => {
      const list = planBestUpcomingMuhurats({ startDate: today, city, kundali, category: work.cat, daysAhead: DAYS });
      setResult({ key, list });
    }, 40);
    return () => window.clearTimeout(t);
  }, [key, profile.isDefault]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = result?.key === key ? result.list : null;
  // सिर्फ़ वे समय जिनमें दिन और लग्न दोनों इस काम के हों, और जो बीत न गए हों
  const best = (ready ?? []).filter((o) => o.dayFits && o.lagnaPure && !(o.date.toDateString() === today.toDateString() && o.endMinutes <= minute)).slice(0, 3);

  return (
    <PlusPage gold={goldLook} title={say('मेरे काम का मुहूर्त', 'Best time for my work')} hint={num(say(`काम चुनें। अगले ${DAYS} दिन के सबसे अच्छे 3 समय मिलेंगे।`, `Pick your work and get the best 3 times in the next ${DAYS} days.`))} onClose={onClose}>
      <div className="grid grid-cols-3 gap-2">
        {WORKS.map((w) => (
          <button key={w.id} type="button" data-work={w.id} aria-pressed={w.id === workId} onClick={() => { triggerHaptic('light'); setWorkId(w.id); }} className={cn('flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2 text-center text-base font-semibold leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', w.id === workId ? 'border-solid bg-solid text-solid-fg' : 'border-line bg-sheet text-text')}>
            <w.icon className="h-6 w-6" aria-hidden="true" />
            {isEn ? w.en : w.hi}
          </button>
        ))}
      </div>
      {profile.isDefault ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-sheet p-4">
          <p className="text-lg leading-snug">{say('आपके लिए अच्छा समय आपकी जन्म राशि और लग्न से निकलता है।', 'Your best time is worked out from your birth sign and Lagna.')}</p>
          <AddBirth onClick={onBirth} />
        </section>
      ) : !work ? null : !ready ? (
        <p role="status" className="py-6 text-center text-lg">{num(say(`${DAYS} दिन देख रहे हैं…`, `Checking ${DAYS} days…`))}</p>
      ) : best.length === 0 ? (
        <p role="status" className="rounded-2xl border border-line bg-sheet p-4 text-lg leading-snug">{num(say(`अगले ${DAYS} दिन में इस काम का पूरा शुद्ध समय नहीं मिला। कुछ दिन बाद फिर देखें।`, `No fully clean time for this work in the next ${DAYS} days. Check again in a few days.`))}</p>
      ) : (
        <ol className="flex flex-col gap-3" data-work-result>
          {best.map((o, i) => (
            <li key={o.id} className={cn('rounded-2xl border p-4', i === 0 ? 'border-go/40 bg-go-soft text-go-text' : 'border-line bg-sheet text-text')}>
              <p className="text-base font-bold">{i === 0 ? say('सबसे अच्छा', 'Best') : num(say(`विकल्प ${i + 1}`, `Option ${i + 1}`))}</p>
              <p className="text-2xl font-bold leading-snug">{num(dayLabel(o.date, isEn))}</p>
              <p className="text-xl font-semibold leading-snug">{num(say(`${clockWord(o.startMinutes, false)} से ${clockWord(o.endMinutes, false)}`, `${clockWord(o.startMinutes, true)} to ${clockWord(o.endMinutes, true)}`))}</p>
              <BigButton look={i === 0 ? 'solid' : 'soft'} className="mt-3" onClick={() => remind(o.date, { start: Math.round(o.startMinutes), end: Math.round(o.endMinutes) }, `${isEn ? work.en : work.hi}: ${say('अच्छा समय', 'good time')}`)}>
                <CalendarPlus className="h-5 w-5" aria-hidden="true" />{say('कैलेंडर में याद लगाएँ', 'Add a reminder')}
              </BigButton>
            </li>
          ))}
        </ol>
      )}
    </PlusPage>
  );
};
