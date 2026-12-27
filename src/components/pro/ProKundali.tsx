import { readGochar } from '../../lib/timeReading';
import { appNow } from '../../lib/cityTime';
import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppRouteState } from '../../lib/appRouter';
import { bhaveshFal } from '../../lib/bhavesh';
import { daySkyKundali } from '../../lib/daySky';
import { BOOK_NAME, grahaBhavaFal } from '../../lib/grahaBhava';
import { PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';
import { Pills, TileGrid, ToneTag, useSay } from '../app/kit';
import { BirthTimeNotice } from '../common/BirthTimeNotice';
import { ChartStylePick, HouseChart, type ChartHouse } from './HouseChart';
import { goTo, useTiles } from './ProPanchang';
import { ResultSheet, type ResultDetail } from './ResultSheet';
import { DashaCards } from '../gold/DashaCards';
import { NoBirth, Strength, WhoAmI, useChartFirst } from '../hub/KundaliMe';
import { SeeAll } from '../hub/SeeAll';
import { gocharDetail } from '../hub/TodayMore';
import { YearBanner } from '../plus/PlusShelf';

type View = 'lagna' | 'navamsha' | 'gochar';
const HOUSE_WORD = ['', 'पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा', 'सातवाँ', 'आठवाँ', 'नौवाँ', 'दसवाँ', 'ग्यारहवाँ', 'बारहवाँ'];

export const ProKundali: React.FC<{ date: Date; city: CityLocation; moonRashi: number | null; onGo: (p: Partial<AppRouteState>) => void; onAddBirth: () => void }> = ({ date, city, moonRashi, onGo, onAddBirth }) => {
  const { isEn, say, num } = useSay();
  const { profile, kundali } = useUserProfile();
  const [view, setView] = useState<View>('lagna');
  const [detail, setDetail] = useState<ResultDetail | null>(null);
  const planetName = (k: PlanetKey) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k]);
  const rashiName = (i: number) => (isEn ? RASHI_NAMES_EN[i] : RASHI_NAMES_HI[i]);

  const moon = kundali.planets.find((p) => p.key === 'moon')!.rashiIndex;
  const sky = useMemo(() => daySkyKundali(date, city), [date, city]);
  const first = view === 'lagna' ? kundali.lagnaRashiIndex : view === 'navamsha' ? kundali.navamshaLagnaRashiIndex : moon;
  const houses = useMemo((): ChartHouse[] => {
    const source = view === 'gochar' ? sky.planets : kundali.planets;
    return Array.from({ length: 12 }, (_, i) => {
      const rashi = (first + i) % 12;
      return {
        rashiNumber: rashi + 1,
        planets: source.filter((p) => (view === 'navamsha' ? p.navamshaRashiIndex : p.rashiIndex) === rashi).map((p) => ({ key: p.key, shortHi: p.shortHi, retro: p.isRetrograde, degree: p.degreeInRashi })),
      };
    });
  }, [view, first, sky, kundali]);

  // सबसे ज़्यादा ग्रहों वाला भाव पहले खुला मिले
  const busiest = houses.reduce((b, h, i) => (h.planets.length > houses[b].planets.length ? i : b), 0) + 1;
  const [chosen, setChosen] = useState<{ view: View; id: string; house: number } | null>(null);
  const house = chosen && chosen.view === view && chosen.id === `${kundali.birthDateStr}${kundali.birthTimeStr}` ? chosen.house : busiest;
  const here = houses[house - 1];

  const falOf = useMemo(() => new Map(grahaBhavaFal(kundali).map((f) => [f.planet, f])), [kundali]);
  const lordRow = useMemo(() => bhaveshFal(kundali)[house - 1], [kundali, house]);
  const gochar = useMemo(() => (view === 'gochar' ? readGochar(moon, sky).map((r) => r.fal) : []), [view, moon, sky]);
  const houseTitle = say(`${HOUSE_WORD[house]} भाव, ${rashiName(here.rashiNumber - 1)}`, `House ${house}, ${rashiName(here.rashiNumber - 1)}`);

  const source = view === 'gochar' ? sky.planets : kundali.planets;
  const degreeOf = (k: PlanetKey) => num(source.find((p) => p.key === k)!.degreeFormatted);
  const lines = here.planets.map((p) => {
    if (view === 'gochar') {
      const fal = gochar.find((g) => g.planet === p.key);
      return { key: p.key, tone: fal?.tone ?? null, text: fal ? (isEn ? fal.en : fal.hi) : '', open: fal ? () => setDetail(gocharDetail(fal, isEn, num)) : null };
    }
    const fal = view === 'lagna' ? falOf.get(p.key) : undefined;
    if (!fal?.row) return { key: p.key, tone: null, text: view === 'lagna' ? say('ग्रंथ एकमत नहीं, इसलिए नतीजा नहीं।', 'The texts disagree, so no result.') : '', open: null };
    const row = fal.row;
    return {
      key: p.key,
      tone: fal.tone,
      text: isEn ? fal.en : fal.hi,
      open: () =>
        setDetail({
          title: say(`${planetName(p.key)}, ${HOUSE_WORD[house]} भाव में`, `${planetName(p.key)} in house ${house}`),
          tone: fal.tone,
          result: isEn ? fal.en : fal.hi,
          why: say(`आपकी कुंडली में ${planetName(p.key)} ${HOUSE_WORD[house]} भाव में, ${rashiName(here.rashiNumber - 1)} राशि में है।`, `In your chart ${planetName(p.key)} is in house ${house}, in ${rashiName(here.rashiNumber - 1)}.`),
          source: row.books.map((b) => {
            const verse = b === 'PD' ? ` 8.${row.verse}` : b === 'SV' && row.svVerse ? ` 30.${row.svVerse}` : '';
            return `${BOOK_NAME[b][isEn ? 1 : 0]}${num(verse)}`;
          }),
        }),
    };
  });

  const chartTiles = useTiles('chart');
  const timeTiles = useTiles('time');
  const matchTiles = useTiles('match', 'learn');

  const chartFirst = useChartFirst();
  const openDasha = () => onGo({ activeTab: 'kundali', kundaliSubView: 'dasha-now' });
  const chart = (
    <>
        <Pills<View> label={say('चक्र', 'Chart')} value={view} onChange={setView} items={[{ id: 'lagna', label: say('लग्न', 'Lagna') }, { id: 'navamsha', label: say('नवांश', 'Navamsha') }, { id: 'gochar', label: say('गोचर', 'Transit') }]} />
        <HouseChart houses={houses} active={house} onPick={(h) => setChosen({ view, id: `${kundali.birthDateStr}${kundali.birthTimeStr}`, house: h })} label={say('कुंडली चक्र, कोई भाव छुएँ', 'Chart, tap a house')} lagnaDegree={view === 'lagna' ? kundali.lagnaDegreeInRashi : undefined} />
        <ChartStylePick />
        <p className="-mt-1 text-center text-base leading-snug text-dim">
          {view === 'navamsha'
            ? say('अंश जन्म कुंडली (D1) के हैं।', 'Degrees are from the birth chart (D1).')
            : view === 'gochar'
              ? say('अंश उस दिन के सूर्योदय के हैं।', 'Degrees are at sunrise that day.')
              : say('ग्रह के साथ उसका अंश लिखा है।', 'Each planet is shown with its degree.')}
          {houses.some((h) => h.planets.some((p) => p.retro && p.key !== 'rahu' && p.key !== 'ketu')) && say(' * वक्री ग्रह', ' * Retrograde')}
        </p>
        <section aria-live="polite" className="rounded-2xl border border-line bg-sheet px-4 py-3.5 text-text">
          <h2 className="text-xl font-bold leading-snug">{houseTitle}</h2>
          {view === 'gochar' && <p className="text-base">{say('चन्द्र राशि से गिनती', 'Counted from the Moon sign')}</p>}
          <ul>
            {lines.map((l) => (
              <li key={l.key}>
                <button type="button" disabled={!l.open} onClick={l.open ?? undefined} className="flex min-h-[52px] w-full items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun">
                  <span className="w-[72px] shrink-0 text-lg font-bold leading-snug">{planetName(l.key)}<span className="block text-[0.9375rem] font-medium text-dim">{degreeOf(l.key)}</span></span>
                  <span className="min-w-0 flex-1 text-base leading-snug">{l.text}</span>
                  {l.tone && <ToneTag tone={l.tone} />}
                </button>
              </li>
            ))}
            {lines.length === 0 && <li className="py-1.5 text-base">{say('इस भाव में कोई ग्रह नहीं है।', 'No planet is in this house.')}</li>}
          </ul>
          {view === 'lagna' && lordRow && (
            <p className="mt-1.5 border-t border-line pt-2.5 text-base leading-snug">
              <strong className="font-bold">{say(`इस भाव के स्वामी ${planetName(lordRow.planet)}, ${HOUSE_WORD[lordRow.house]} भाव में:`, `Its lord ${planetName(lordRow.planet)} is in house ${lordRow.house}:`)}</strong> {isEn ? lordRow.en : lordRow.hi} <span className="whitespace-nowrap text-[0.9375rem]">({say('बृ.पा.हो.शा.', 'BPHS')} {num(`24.${lordRow.verse}`)})</span>
            </p>
          )}
        </section>
    </>
  );
  const pages = (
    <SeeAll id="kundali" label={say('पूरा देखें: सारे चक्र, योग, मिलान', 'See all: charts, yogas, matching')}>
      {() => (
        <>
          <h2 className="mt-1 text-xl font-bold text-text">{say('मेरी कुंडली', 'My chart')}</h2>
          <TileGrid items={chartTiles} onPick={goTo(onGo)} />
          <h2 className="mt-1 text-xl font-bold text-text">{say('दशा और समय', 'Dasha and time')}</h2>
          <TileGrid items={timeTiles} onPick={goTo(onGo)} />
          <h2 className="mt-1 text-xl font-bold text-text">{say('मिलान, नाम और सवाल', 'Matching, names and questions')}</h2>
          <TileGrid items={matchTiles} onPick={goTo(onGo)} />
        </>
      )}
    </SeeAll>
  );

  return (
    <div data-pro-kundali data-stack className="flex flex-col gap-3">
      {profile.isDefault ? (
        <>
          <NoBirth moonRashi={moonRashi} onBirth={onAddBirth} onRashi={() => onGo({ activeTab: 'rashi' })} />
          <SeeAll id="sample" label={say('नमूना कुंडली देखें', 'See a sample chart')}>{() => <><p className="text-base leading-snug text-text">{say('यह सिर्फ़ नमूना है, आपकी कुंडली नहीं।', 'This is only a sample, not your chart.')}</p>{chart}</>}</SeeAll>
        </>
      ) : (
        <>
          {!chartFirst && <WhoAmI onBirth={onAddBirth} />}
          {!chartFirst && <Strength date={date} city={city} />}
          {chart}
          {chartFirst && <WhoAmI onBirth={onAddBirth} />}
          {chartFirst && <Strength date={date} city={city} />}
          <DashaCards now={appNow()} onOpen={openDasha} />
          <BirthTimeNotice />
          <YearBanner now={appNow()} always />
        </>
      )}
      {pages}
      <ResultSheet detail={detail} onClose={() => setDetail(null)} />
    </div>
  );
};
