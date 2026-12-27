import { readGochar } from '../../lib/timeReading';
import React, { useMemo, useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import { useJapCounter } from '../../hooks/useJapCounter';
import type { AppRouteState } from '../../lib/appRouter';
import {  type GocharFal } from '../../lib/bookRules';
import { daySkyKundali } from '../../lib/daySky';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';
import type { PanchangData } from '../../lib/vedicPanchang';
import { BigButton, Panel, TileGrid, ToneTag, useSay } from '../app/kit';
import { DashaCards } from '../gold/DashaCards';
import { GoldHeading } from '../gold/art';
import { Facts } from '../look/groups';
import { useLook } from '../look/parts';
import { useLimbs } from '../pro/ProPanchang';
import { ResultSheet, type ResultDetail } from '../pro/ResultSheet';
import { SeeAll } from './SeeAll';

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

interface Props {
  panchang: PanchangData;
  date: Date;
  city: CityLocation;
  moonRashi: number | null;
  onGo: (patch: Partial<AppRouteState>) => void;
  onChat: () => void;
  onShare: () => void;
}

const Inside: React.FC<Props> = ({ panchang, date, city, moonRashi, onGo, onChat, onShare }) => {
  const { isEn, say, num } = useSay();
  const look = useLook();
  const { profile } = useUserProfile();
  const { japCount } = useJapCounter();
  const [detail, setDetail] = useState<ResultDetail | null>(null);
  const rows = useMemo(
    () => (moonRashi === null ? [] : readGochar(moonRashi, daySkyKundali(date, city)).map((r) => r.fal).sort((a, b) => ORDER.indexOf(a.planet) - ORDER.indexOf(b.planet))),
    [moonRashi, date, city],
  );
  const limbs = useLimbs(panchang);
  return (
    <>
      <GoldHeading>{say('पंचांग', 'Panchang')}</GoldHeading>
      {look ? (
        look.facts === 'rows' ? <Panel><Facts look={look} items={limbs} from={panchang.sunriseMinutes} /></Panel> : <Facts look={look} items={limbs} from={panchang.sunriseMinutes} />
      ) : (
        <dl className="grid grid-cols-2 gap-2">
          {limbs.map((x, i) => <div key={x.k} className={`rounded-xl border border-line bg-sheet px-3.5 py-2.5 text-text ${i === 0 && limbs.length % 2 ? 'col-span-2' : ''}`}><dt className="text-[0.9375rem] text-dim">{x.k}</dt><dd className="text-xl font-bold leading-snug">{x.v}</dd><dd className="text-[0.9375rem] text-dim">{x.note}</dd></div>)}
        </dl>
      )}
      <BigButton look="soft" onClick={() => onGo({ activeTab: 'panchang' })}>{say('पूरा पंचांग खोलें', 'Open the full Panchang')}</BigButton>
      {rows.length > 0 && (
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
      {!profile.isDefault && <DashaCards now={date} onOpen={() => onGo({ activeTab: 'kundali', kundaliSubView: 'dasha-now' })} />}
      <button type="button" data-jap onClick={() => onGo({ activeTab: 'sadhana' })} className="flex min-h-[64px] items-center gap-3.5 rounded-2xl border border-line bg-sheet px-4 py-2 text-left text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
        <span className="min-w-0 flex-1"><span className="block text-lg font-semibold leading-snug">{say('आज का जप', 'Japa for today')}</span><span className="block text-base text-dim">{num(`${japCount % 108} / 108`)}</span></span>
        <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-sun text-sun"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
      </button>
      <BigButton look="solid" onClick={onChat}><MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />{say('ज्योतिषी से पूछें', 'Ask the astrologer')}</BigButton>
      <TileGrid
        cols={2}
        items={[{ id: 'dash', label: say('मेरा डैशबोर्ड', 'My dashboard') }, { id: 'share', label: say('शेयर कार्ड', 'Share card') }]}
        onPick={(id) => (id === 'share' ? onShare() : onGo({ activeTab: 'home', hub: false }))}
      />
      <ResultSheet detail={detail} onClose={() => setDetail(null)} />
    </>
  );
};

/** आज के पन्ने की गहराई: पंचांग के अंग, ग्रहों का असर, दशा, जप */
export const TodayMore: React.FC<Props> = (p) => {
  const { say } = useSay();
  return <SeeAll id="today" label={say('पूरा देखें: पंचांग, ग्रह, दशा', 'See all: Panchang, planets, dasha')}>{() => <Inside {...p} />}</SeeAll>;
};
