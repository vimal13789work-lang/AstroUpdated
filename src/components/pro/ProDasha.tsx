import React from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState } from '../../lib/appRouter';
import { readDasha } from '../../lib/timeReading';
import { dashaDoubt } from '../../lib/birthTimeTrust';
import { BOOK_NAME } from '../../lib/grahaBhava';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';
import { cn } from '../../lib/utils';
import { BigButton, Panel, TileGrid, useSay } from '../app/kit';
import { BirthTimeNotice } from '../common/BirthTimeNotice';
import { ResultBlocks } from './ResultSheet';

/** दशा का एक पन्ना: अभी कौन सी, उसका नतीजा, वजह और ग्रंथ */
export const ProDasha: React.FC<{ onGo: (p: Partial<AppRouteState>) => void; onAddBirth: () => void }> = ({ onGo, onAddBirth }) => {
  const { isEn, say, num } = useSay();
  const { profile, kundali, dasha } = useUserProfile();
  const name = (k: string) => (isEn ? PLANET_NAMES_EN[k as PlanetKey] : PLANET_NAMES_HI[k as PlanetKey]);
  if (profile.isDefault)
    return (
      <Panel>
        <p className="mb-3 text-lg leading-snug">{say('दशा जन्म के समय से गिनी जाती है। पहले जन्म विवरण डालें।', 'Dasha is counted from the time of birth. Add your birth details first.')}</p>
        <BigButton look="sun" onClick={onAddBirth}>{say('जन्म विवरण जोड़ें', 'Add birth details')}</BigButton>
      </Panel>
    );

  const read = readDasha(kundali, dasha);
  const { maha, antar, antarFal: fal, relation } = read;
  const doubt = dashaDoubt(kundali, profile.timeTrust);
  const list = dasha.mahadashas;
  const at = list.findIndex((m) => m === dasha.activeMahadasha || (m.planet.key === maha && m.startDate <= dasha.activeAntardasha.startDate && m.endDate >= dasha.activeAntardasha.endDate));
  const near = [list[at - 1], list[at], list[at + 1]].filter(Boolean);
  const place = kundali.planets.find((p) => p.key === antar)!;
  const mahaLines = read.mahaFal.lines;
  // समय पक्का न हो तो तारीख के साथ "± इतने दिन"
  const off = doubt && profile.timeTrust !== 'exact' ? say(` (± ${doubt.days} दिन)`, ` (± ${doubt.days} days)`) : '';
  const when = (d: Date) => num(`${d.toLocaleDateString(isEn ? 'en-IN' : 'hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}${off}`);
  const why = [
    say(`${name(maha)} की महादशा में ${name(antar)} की अन्तर्दशा ${when(dasha.activeAntardasha.endDate)} तक है।`, `${name(antar)} sub-period of ${name(maha)} runs until ${when(dasha.activeAntardasha.endDate)}.`),
    say(`${name(antar)} आपके भाव ${num(place.house)} में, ${RASHI_NAMES_HI[place.rashiIndex]} राशि में है।`, `${name(antar)} is in your house ${place.house}, in ${RASHI_NAMES_EN[place.rashiIndex]}.`),
    relation ? say(`वह ${name(maha)} से ${num(relation.count)}वें स्थान पर है, जो ${relation.good ? 'सहयोग का' : 'तनाव का'} स्थान है (फलदीपिका ${num('20.29')})।`, `It is ${relation.count} places from ${name(maha)}, a place of ${relation.good ? 'support' : 'strain'} (Phaladeepika 20.29).`) : '',
  ].filter(Boolean).join(' ');

  return (
    <div data-pro-dasha className="flex flex-col gap-3">
      <div className="flex gap-1.5 rounded-2xl bg-ink p-3 text-white">
        {near.map((m) => {
          const on = m === near.find((x) => x.planet.key === maha);
          return (
            <div key={m.planet.key} className={cn('min-w-0 rounded-xl px-3 py-2.5 leading-tight', on ? 'flex-[1.7] bg-sun text-sun-fg' : 'flex-1 bg-ink-soft')}>
              <strong className="block text-lg font-bold">{name(m.planet.key)}</strong>
              <span className="text-[0.9375rem]">{num(on ? say(`${m.startDate.getFullYear()} से ${m.endDate.getFullYear()}`, `${m.startDate.getFullYear()} to ${m.endDate.getFullYear()}`) : say(`${m.endDate.getFullYear()} तक`, `until ${m.endDate.getFullYear()}`))}</span>
            </div>
          );
        })}
      </div>
      <BirthTimeNotice kind="dasha" />
      <ResultBlocks
        detail={{
          tone: read.tone,
          result: fal ? (isEn ? fal.en : fal.hi) : say('इस जोड़ी पर ग्रंथ एकमत नहीं हैं, इसलिए कोई नतीजा नहीं।', 'The texts do not agree on this pair, so there is no result.'),
          why,
          source: fal ? ([['sv', 'SV'], ['jp', 'JP'], ['hs', 'HS'], ['pd', 'PD']] as const).filter(([k]) => fal[k]).map(([k, code]) => `${BOOK_NAME[code][isEn ? 1 : 0]} ${num(fal[k]!)}`) : [],
        }}
      />
      {mahaLines.length > 0 && (
        <Panel title={say(`${name(maha)} की पूरी महादशा`, `The whole ${name(maha)} period`)}>
          {mahaLines.map(({ line, ref }) => (
            <p key={line.hi} className="text-lg leading-snug">{isEn ? line.en : line.hi} <span className="text-[0.9375rem]">({say('फलदीपिका', 'Phaladeepika')} {num(ref.pd)})</span></p>
          ))}
        </Panel>
      )}
      <TileGrid
        cols={2}
        items={[{ id: 'dasha-calendar', label: say('दशा कैलेंडर', 'Dasha calendar') }, { id: 'dasha-tree', label: say('दशा वृक्ष', 'Dasha tree') }, { id: 'gochar-dasha', label: say('गोचर और दशा', 'Gochar and dasha') }, { id: 'varshaphal-prashna', label: say('वर्षफल', 'Yearly chart') }]}
        onPick={(id) => onGo({ activeTab: 'kundali', kundaliSubView: id as AppRouteState['kundaliSubView'] })}
      />
    </div>
  );
};
