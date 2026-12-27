import { readGochar } from '../../lib/timeReading';
import React, { useMemo } from 'react';
import { ChevronRight, UserPlus } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile, type SavedFamilyProfile } from '../../context/UserProfileContext';
import { INDIAN_CITIES, type CityLocation } from '../../data/indianCities';
import {  type GocharFal } from '../../lib/bookRules';
import { daySkyKundali } from '../../lib/daySky';
import { RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { calculateVedicKundali } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { BigButton, ToneTag, useSay } from '../app/kit';
import { PlusPage } from './parts';

export interface FamilyLine { p: SavedFamilyProfile; rashi: number; fal: GocharFal }
/** हर व्यक्ति की एक पंक्ति: आज के चन्द्रमा का फल, जो रोज़ के नतीजे में भी सबसे पहले आता है */
export function familyLines(people: readonly SavedFamilyProfile[], date: Date, city: CityLocation): FamilyLine[] {
  const sky = daySkyKundali(date, city);
  return people.filter((p) => !p.isDefault).map((p) => {
    const home = INDIAN_CITIES.find((c) => c.id === p.cityId) ?? city;
    const rashi = calculateVedicKundali({ name: p.name, birthDateStr: p.birthDateStr, birthTimeStr: p.birthTimeStr, city: home, referenceDate: date }).planets.find((x) => x.key === 'moon')!.rashiIndex;
    return { p, rashi, fal: readGochar(rashi, sky).find((r) => r.fal.planet === 'moon')!.fal };
  });
}

export const FamilyPage: React.FC<{ now: Date; city: CityLocation; onClose: () => void; onBirth: () => void }> = ({ now, city, onClose, onBirth }) => {
  const { isEn, say } = useSay();
  const { goldLook } = useAppSettings();
  const { savedProfiles, activeProfileId, selectFamilyProfile } = useUserProfile();
  const day = now.toDateString();
  const lines = useMemo(() => familyLines(savedProfiles, now, city), [savedProfiles, day, city]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <PlusPage gold={goldLook} title={say('आज सबका दिन', 'Everyone today')} hint={say('हर किसी की एक पंक्ति। नाम छुएँ तो उसकी कुंडली खुलेगी।', 'One line each. Tap a name to open that chart.')} onClose={onClose}>
      {lines.length === 0 && <p className="text-lg leading-snug">{say('अभी कोई नहीं जुड़ा। अपना या घर के किसी का जन्म विवरण डालें।', 'No one is added yet. Add birth details for yourself or a family member.')}</p>}
      <ul className="flex flex-col gap-2.5" data-family>
        {lines.map(({ p, rashi, fal }) => (
          <li key={p.id}>
            <button type="button" aria-pressed={p.id === activeProfileId} onClick={() => { selectFamilyProfile(p.id); onClose(); }} className={cn('flex w-full flex-col gap-1.5 rounded-2xl border bg-sheet px-4 py-3.5 text-left text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', p.id === activeProfileId ? 'border-solid' : 'border-line')}>
              <span className="flex w-full items-center gap-2">
                <strong className="min-w-0 break-words text-xl font-bold leading-snug">{p.name || p.relationHi}</strong>
                <span className="min-w-0 flex-1 truncate text-base text-dim">{isEn ? RASHI_NAMES_EN[rashi] : RASHI_NAMES_HI[rashi]}</span>
                <ToneTag tone={fal.tone} />
              </span>
              <span className="flex w-full items-center gap-2 text-lg leading-snug"><span className="flex-1">{isEn ? fal.en : fal.hi}</span><ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" /></span>
            </button>
          </li>
        ))}
      </ul>
      <BigButton look={lines.length ? 'soft' : 'sun'} onClick={onBirth}><UserPlus className="h-5 w-5" aria-hidden="true" />{say('किसी को जोड़ें', 'Add someone')}</BigButton>
    </PlusPage>
  );
};
