/** My Universe के नए पन्ने, माँगने पर ही खुलते हैं: आने वाला, मेरा आसमान, आज का पंचांग, लोग और दिन, खेल, डायरी, समय के औज़ार, खोज, ध्यान। सब फ़ोन पर ही। */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Mic, Trash2, X } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { LIFE_EVENT_RULES, loadLifeEvents } from '../../lib/birthTimeFromEvents';
import { gocharAny } from '../../lib/bookRules';
import { cityAtLocal, cityAtUtc } from '../../lib/cityTime';
import { DhyanaSoundscapeEngine, type SoundscapeId } from '../../lib/dhyanaSoundscape';
import { NAKSHATRA_NAMES_EN, NAKSHATRA_NAMES_HI, PLANET_NAMES_EN, PLANET_NAMES_HI, RASHI_NAMES_EN, RASHI_NAMES_HI } from '../../lib/jyotishCore';
import { dirWord } from '../../lib/pointSky';
import { tonight } from '../../lib/skyEvents';
import { dashaNow, dayStrength, hits, sadeSati, type Natal, type Person } from '../../lib/skyMine';
import { meetings, moonriseOn, nextChange, nextEvents, nextShowers, retroOf, SHOWERS, sunReturn, tithiAt, WANDERERS, type Next } from '../../lib/skyNext';
import { addMoment, bestScore, diaryAdd, diaryAll, diaryDrop, doneGoal, dropMoment, goalDays, goalOf, loadMoments, putScore, type Entry } from '../../lib/skyStore';
import { cn } from '../../lib/utils';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import type { PlanetKey } from '../../lib/vedicKundali';
import { tithiNameHi, type PanchangData } from '../../lib/vedicPanchang';
import { HORA_WORKS } from '../../lib/horaWorks';
import type { BalaQuality } from '../../lib/muhuratRules';
import { Pills, useSay } from '../app/kit';
import type { Pick } from './draw';
import type { Words } from './Extras';
import { GROUPS, plain, THINGS } from './things';

const DAY = 86400000;
const RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
const SKY_RING = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC93C]';
const BTN = cn('inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line bg-sheet px-3 text-base font-bold text-text disabled:opacity-50', RING);
const MAIN = cn('inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-sun px-4 text-lg font-bold text-sun-fg disabled:opacity-50', RING);
const INPUT = cn('min-h-[48px] w-full rounded-xl border border-line bg-sheet px-3 text-lg text-text', RING);
const PANEL = 'absolute inset-x-3 bottom-3 z-20 mx-auto max-w-[480px] rounded-[20px] border border-white/[0.14] bg-[#0A1024]/[0.93] px-3.5 py-3 text-white shadow-[0_10px_36px_rgba(0,0,0,.55)] mb-[env(safe-area-inset-bottom)]';
const pName = (k: PlanetKey, isEn: boolean) => (isEn ? PLANET_NAMES_EN : PLANET_NAMES_HI)[k];
const rName = (i: number, isEn: boolean) => (isEn ? RASHI_NAMES_EN[i].split(' ')[0] : RASHI_NAMES_HI[i]);
const nName = (i: number, isEn: boolean) => (isEn ? NAKSHATRA_NAMES_EN : NAKSHATRA_NAMES_HI)[i];
const TITHI_EN = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
export const tithiWord = (n: number, isEn: boolean) => (!isEn ? tithiNameHi(n) : n === 15 ? 'Purnima' : n === 30 ? 'Amavasya' : `${n < 15 ? 'Shukla' : 'Krishna'} ${TITHI_EN[(n - 1) % 15]}`);

/** आसमान में क्या दिखाना है: पल, किस ओर, और साथ में क्या */
export interface Show { t: number; pick: Pick | null; shower?: number; loop?: { key: PlanetKey; from: number; to: number }; note?: string }
const Item: React.FC<{ title: string; sub: string; onClick: () => void }> = ({ title, sub, onClick }) => (
  <li><button type="button" data-item onClick={onClick} className={cn('flex min-h-[56px] w-full items-center gap-3 py-2 text-left', RING)}>
    <span className="min-w-0 flex-1"><strong className="block text-lg font-bold leading-snug">{title}</strong><span className="block text-base leading-snug text-dim">{sub}</span></span>
    <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
  </button></li>
);

/* ------------------------------ आने वाला ------------------------------ */
type Kind = 'all' | 'fest' | 'planet' | 'meteor';
interface Row { at: number; kind: Exclude<Kind, 'all'>; title: string; sub: string; show: Show }
export const Upcoming: React.FC<{ ms: number; city: CityLocation; words: Words; natalSun: number | null; onShow: (s: Show) => void }> = ({ ms, city, words, natalSun, onShow }) => {
  const { isEn, say, num } = useSay();
  const [kind, setKind] = useState<Kind>('all');
  const [rows, setRows] = useState<Row[]>([]);
  const [span, setSpan] = useState(1);
  const [busy, setBusy] = useState(true);
  const when = (t: number) => `${words.day(t)}, ${words.hour(t)}`;
  const festRows = (from: number, days: number, only?: RegExp): Row[] => {
    const l = new Date(from + cityAtUtc(city, from).tzOffset * 3600000);
    return getUpcomingVedicFestivals(new Date(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()), city, days).filter((e) => !only || only.test(e.titleHi)).map((e) => {
      const d = e.date;
      const noon = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) - cityAtLocal(city, d.getFullYear(), d.getMonth() + 1, d.getDate()).tzOffset * 3600000;
      const rise = /संकष्टी|संकट|सकट|करवा/.test(e.titleHi) ? moonriseOn(noon, city) : null;
      if (rise) return { at: rise.at, kind: 'fest' as const, title: e.titleHi, sub: num(say(`${words.day(noon)}। चाँद ${words.hour(rise.at)} पर ${dirWord(rise.az, false)} में उगेगा`, `${words.day(noon)}. Moonrise ${words.hour(rise.at)}, ${dirWord(rise.az, true)}`)), show: { t: rise.at + 40 * 60000, pick: { kind: 'planet' as const, key: 'moon' as const }, note: say('चाँद उगने के 40 मिनट बाद का आसमान', 'The sky 40 minutes after moonrise') } };
      const night = noon + 8.5 * 3600000;
      return { at: noon, kind: 'fest' as const, title: e.titleHi, sub: num(say(`${words.day(noon)}, उस रात का आसमान`, `${words.day(noon)}, the sky that night`)), show: { t: night, pick: null, note: `${e.titleHi}, ${words.day(night)}` } };
    });
  };
  useEffect(() => {
    // हर हिस्सा अलग टुकड़े में, ताकि फ़ोन अटके नहीं
    let on = true;
    const parts: (() => Row[])[] = [
      () => {
        const out: Row[] = [];
        const s = nextChange('sun', ms, 30, 33);
        if (s) out.push({ at: s.at, kind: 'planet', title: say(`${rName(s.to, false)} संक्रांति`, `Sun enters ${rName(s.to, true)}`), sub: num(when(s.at)), show: { t: s.at, pick: { kind: 'planet', key: 'sun' }, note: say(`सूरज ठीक इसी पल ${rName(s.to, false)} राशि की रेखा पार कर रहा है`, `The Sun crosses into ${rName(s.to, true)} at this very moment`) } });
        if (natalSun !== null) { const t = sunReturn(natalSun, ms); out.push({ at: t, kind: 'planet', title: say('आपके सूरज की वापसी', 'Your solar return'), sub: num(say(`${when(t)}। सूरज जन्म वाले अंश पर`, `${when(t)}. The Sun is back at its birth degree`)), show: { t, pick: { kind: 'planet', key: 'sun' }, note: say('सूरज ठीक वहीं, जहाँ आपके जन्म पर था', 'The Sun exactly where it was at your birth') } }); }
        return out;
      },
      () => WANDERERS.flatMap((key) => {
        const r = retroOf(key, ms);
        return r ? [{ at: Math.max(ms, r.from), kind: 'planet' as const, title: say(`${pName(key, false)} वक्री`, `${pName(key, true)} retrograde`), sub: num(say(`${r.from <= ms ? 'अभी चल रहा, ' : ''}${words.day(r.from)} से ${words.day(r.to)}। आसमान में बनता फंदा देखें`, `${r.from <= ms ? 'Now, ' : ''}${words.day(r.from)} to ${words.day(r.to)}. See the loop it makes`)), show: { t: r.from - 25 * DAY, pick: { kind: 'planet' as const, key }, loop: { key, from: r.from - 45 * DAY, to: r.to + 45 * DAY }, note: say('नारंगी हिस्सा उल्टी चाल है', 'The orange part is the backward motion') } }] : [];
      }),
      () => meetings(ms, 300).filter((m) => m.seen).map((m) => ({ at: m.at, kind: 'planet' as const, title: say(`${pName(m.a, false)} और ${pName(m.b, false)} पास-पास`, `${pName(m.a, true)} near ${pName(m.b, true)}`), sub: num(say(`${when(m.at)}। सिर्फ़ ${m.gap.toFixed(1)}° दूर`, `${when(m.at)}. Only ${m.gap.toFixed(1)}° apart`)), show: { t: m.at, pick: { kind: 'planet' as const, key: m.b } } })),
      () => nextShowers(ms, city).map((s) => { const q = SHOWERS[s.i]; return { at: s.best, kind: 'meteor' as const, title: say(`${q.hi} उल्का वर्षा`, `${q.en} meteor shower`), sub: num(say(`${when(s.best)}, ${dirWord(s.az, false)} में। अँधेरी जगह से घंटे में ${q.rate} तक${s.moon > 0.5 ? '; इस बार चाँद की रोशनी में कम' : ''}`, `${when(s.best)}, ${dirWord(s.az, true)}. Up to ${q.rate} an hour from a dark place${s.moon > 0.5 ? '; fewer this time, the Moon is bright' : ''}`)), show: { t: s.best, pick: null, shower: s.i, note: say('उल्काएँ इसी जगह से निकलती लगेंगी', 'The meteors seem to come from this spot') } }; }),
      () => festRows(ms, 30),
    ];
    setRows([]);
    setBusy(true);
    let i = 0;
    const step = () => {
      if (!on) return;
      const got = parts[i++]();
      setRows((old) => [...old, ...got].sort((a, b) => a.at - b.at));
      if (i < parts.length) window.setTimeout(step, 30); else setBusy(false);
    };
    const t = window.setTimeout(step, 60);
    return () => { on = false; window.clearTimeout(t); };
  }, [ms, city.id, isEn, natalSun]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = () => {
    setBusy(true);
    window.setTimeout(() => { const got = festRows(ms + span * 30 * DAY, 30); setRows((old) => [...old, ...got].sort((a, b) => a.at - b.at)); setSpan(span + 1); setBusy(false); }, 40);
  };
  const toKarwa = () => {
    setBusy(true);
    window.setTimeout(() => {
      const y = new Date(ms).getUTCFullYear();
      const hit = [y, y + 1].flatMap((q) => festRows(Date.UTC(q, 9, 5), 45, /करवा/)).find((r) => r.at > ms);
      setBusy(false);
      if (hit) onShow(hit.show);
    }, 40);
  };
  const list = rows.filter((r) => kind === 'all' || r.kind === kind);
  return (
    <div data-upcoming className="flex flex-col gap-3">
      <Pills onSheet label={say('किस तरह का', 'Kind')} value={kind} onChange={setKind} items={[{ id: 'all', label: say('सब', 'All') }, { id: 'fest', label: say('त्योहार', 'Festivals') }, { id: 'planet', label: say('ग्रह', 'Planets') }, { id: 'meteor', label: say('उल्का', 'Meteors') }]} />
      <ul className="divide-y divide-line">{list.map((r) => <Item key={`${r.title}${r.at}`} title={r.title} sub={r.sub} onClick={() => onShow(r.show)} />)}</ul>
      {busy && <p role="status" className="text-base text-dim">{say('गिन रहे हैं…', 'Working it out…')}</p>}
      {(kind === 'all' || kind === 'fest') && !busy && <div className="grid grid-cols-2 gap-2"><button type="button" onClick={more} className={BTN}>{say('और 30 दिन', '30 more days')}</button><button type="button" data-karwa onClick={toKarwa} className={BTN}>{say('करवा चौथ का चाँद', 'Karwa Chauth Moon')}</button></div>}
      {(kind === 'all' || kind === 'meteor') && <p className="text-[0.9375rem] leading-snug text-dim">{say('उल्का वर्षा की तारीखें: इंटरनेशनल मीटियर ऑर्गनाइज़ेशन, कैलेंडर 2027। असली गिनती बादल और रोशनी पर निर्भर है।', 'Meteor dates: International Meteor Organization, 2027 calendar. What you see depends on cloud and light.')}</p>}
    </div>
  );
};

/* ------------------------------ मेरा आसमान ------------------------------ */
const Q = (q: BalaQuality, isEn: boolean) => ({ shubh: ['अच्छा', 'good'], madhyam: ['सामान्य', 'neutral'], sanyam: ['कमज़ोर', 'weak'] })[q][isEn ? 1 : 0];
const toneOf = { shubh: 'bg-[#1E8E5A]', madhyam: 'bg-[#B98500]', sanyam: 'bg-[#B3323A]' };
export const MySky: React.FC<{ me: Person; natal: Natal & { lons: Record<PlanetKey, number> }; lons: Record<PlanetKey, number>; rising: number; ms: number; words: Words; onShow: (s: Show) => void; onBirth: () => void; onWall: () => void }> = ({ me, natal, lons, rising, ms, words, onShow, onBirth, onWall }) => {
  const { isEn, say, num } = useSay();
  const slot = Math.floor(ms / 600000) * 600000;
  const d = useMemo(() => dashaNow(me, slot), [me, slot]);
  const sat = useMemo(() => sadeSati(natal.moonRashi, lons.saturn, slot), [natal.moonRashi, slot]); // eslint-disable-line react-hooks/exhaustive-deps
  const back = useMemo(() => sunReturn(natal.lons.sun, slot), [natal, slot]);
  const day = dayStrength(natal, lons);
  const near = hits(natal.lons, lons).filter((h) => h.now !== 'moon').slice(0, 5);
  const fal = gocharAny('saturn', sat.house);
  const go = (key: PlanetKey) => onShow({ t: ms, pick: { kind: 'planet', key } });
  const card = 'rounded-xl border border-line bg-sheet p-3 text-left';
  return (
    <div data-mysky className="flex flex-col gap-2.5 text-lg leading-snug">
      <div className="grid grid-cols-2 gap-2.5">
        {([[say('चंद्रबल', 'Moon strength'), day.moon, say(`चाँद आपकी राशि से ${day.house}वें`, `Moon in house ${day.house} from your sign`)], [say('ताराबल', 'Star strength'), day.tara, say(`आपके नक्षत्र से तारा ${day.star}`, `Star ${day.star} from your nakshatra`)]] as [string, BalaQuality, string][]).map(([t, q, sub]) => (
          <button key={t} type="button" onClick={() => go('moon')} className={cn(card, RING)}><span className="block text-base text-dim">{t}</span><span className="flex items-center gap-2 font-bold"><span className={cn('h-3 w-3 rounded-full', toneOf[q])} aria-hidden="true" />{Q(q, isEn)}</span><span className="block text-[0.9375rem] text-dim">{num(sub)}</span></button>
        ))}
      </div>
      <button type="button" onClick={() => go(d.maha)} className={cn(card, RING)}><b>{say(`${pName(d.maha, false)} की महादशा, ${pName(d.antar, false)} की अंतर्दशा`, `${pName(d.maha, true)} mahadasha, ${pName(d.antar, true)} antardasha`)}</b><span className="block text-base text-dim">{num(say(`अंतर्दशा ${words.day(d.until, true)} तक। आसमान में इन दोनों के चारों ओर घेरा है।`, `Antardasha until ${words.day(d.until, true)}. Both have a ring in the sky.`))}</span></button>
      <button type="button" onClick={() => go('saturn')} className={cn(card, RING)}>
        <b>{sat.on ? say(`साढ़ेसाती चल रही है, भाग ${sat.part}`, `Sade Sati is on, part ${sat.part}`) : say('साढ़ेसाती अभी नहीं', 'No Sade Sati now')}</b>
        <span className="block text-base text-dim">{num(say(`शनि आपकी चंद्र राशि से ${sat.house}वें, उसके बीच से ${Math.abs(Math.round(sat.away))}° ${sat.away < 0 ? 'पीछे' : 'आगे'}।`, `Saturn is in house ${sat.house} from your Moon sign, ${Math.abs(Math.round(sat.away))}° ${sat.away < 0 ? 'behind' : 'past'} its middle.`))}{sat.change && ` ${num(sat.on ? say(`शनि राशि बदलेगा: ${words.day(sat.change, true)}।`, `Saturn changes sign on ${words.day(sat.change, true)}.`) : say(`अगली शुरुआत ${words.day(sat.change, true)}।`, `Next one starts ${words.day(sat.change, true)}.`))}`}</span>
        <span className="mt-1 block text-base">{isEn ? fal.en : fal.hi}</span>
      </button>
      <div className={card}><b>{say('जन्म के ग्रह के पास', 'Close to a birth planet')}</b>
        {near.length ? <ul className="mt-1 text-base">{near.map((h) => <li key={h.now + h.natal}><button type="button" onClick={() => go(h.now)} className={cn('min-h-[44px] w-full text-left', RING)}>{num(say(`आज का ${pName(h.now, false)}, जन्म के ${pName(h.natal, false)} से ${h.gap.toFixed(1)}°`, `Today’s ${pName(h.now, true)}, ${h.gap.toFixed(1)}° from birth ${pName(h.natal, true)}`))}</button></li>)}</ul> : <span className="block text-base text-dim">{say('अभी 2° के अंदर कोई नहीं।', 'None within 2° now.')}</span>}
      </div>
      <button type="button" onClick={() => onShow({ t: back, pick: { kind: 'planet', key: 'sun' } })} className={cn(card, RING)}><b>{say('सूरज आपके जन्म के अंश पर', 'The Sun at your birth degree')}</b><span className="block text-base text-dim">{num(`${words.day(back, true)}, ${words.hour(back)}`)}</span></button>
      <p className="text-base text-dim">{num(say(`अभी पूरब में ${rName(Math.floor(rising / 30), false)} लग्न उग रहा है, ${Math.floor(rising % 30)}°। आसमान में गुलाबी निशान। खोखले छोटे गोले आपके जन्म के ग्रह हैं।`, `${rName(Math.floor(rising / 30), true)} is rising in the east now, ${Math.floor(rising % 30)}°: the pink mark. Small hollow circles are your birth planets.`))}</p>
      <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => onShow({ t: ms, pick: { kind: 'nak', i: natal.nak } })} className={BTN}>{say('मेरा नक्षत्र', 'My star')}</button><button type="button" onClick={onBirth} className={BTN}>{say('जन्म का आकाश', 'Birth sky')}</button></div>
      <button type="button" data-wall onClick={onWall} className={MAIN}>{say('फ़ोन का वॉलपेपर बनाएँ', 'Make a phone wallpaper')}</button>
      <p className="text-[0.9375rem] text-dim">{say('चंद्रबल और ताराबल मुहूर्त चिन्तामणि से, शनि का फल बृहत्संहिता से। पास आने का कोई फल नहीं लिखा, सिर्फ़ दूरी है।', 'Moon and star strength from Muhurta Chintamani, Saturn’s result from Brihat Samhita. Closeness is shown as distance only.')}</p>
    </div>
  );
};

/* ------------------------------ आज का पंचांग, आसमान में ------------------------------ */
export const PanchSheet: React.FC<{ ms: number; panch: PanchangData; hora: PlanetKey | null; lons: Record<PlanetKey, number>; at: (min: number) => number; words: Words; onShow: (s: Show) => void }> = ({ ms, panch, hora, lons, at, words, onShow }) => {
  const { isEn, say, num } = useSay();
  const slot = Math.floor(ms / 60000) * 60000;
  const nak = useMemo(() => nextChange('moon', slot, 360 / 27, 3), [slot]);
  const angle = (lons.moon - lons.sun + 360) % 360;
  const t = tithiAt(ms);
  const left = nak ? Math.max(0, Math.round((nak.at - ms) / 60000)) : 0;
  const rahu = panch.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const abhi = panch.shubhMuhurats.find((w) => w.id === 'abhijit');
  const work = hora && HORA_WORKS.find((w) => w.planetHi === ({ sun: 'सूर्य', moon: 'चन्द्र', mars: 'मंगल', mercury: 'बुध', jupiter: 'बृहस्पति', venus: 'शुक्र', saturn: 'शनि' } as Record<string, string>)[hora]);
  const go = (key: PlanetKey, time = ms) => onShow({ t: time, pick: { kind: 'planet', key } });
  const span = (w: { startMinutes: number; endMinutes: number }) => num(say(`${words.hour(at(w.startMinutes))} से ${words.hour(at(w.endMinutes))}`, `${words.hour(at(w.startMinutes))} to ${words.hour(at(w.endMinutes))}`));
  return (
    <div data-panch>
      <ul className="divide-y divide-line">
        <Item title={say(`तिथि: ${tithiWord(t, false)}`, `Tithi: ${tithiWord(t, true)}`)} sub={num(say(`चाँद सूरज से ${angle.toFixed(0)}° आगे। हर 12° पर नई तिथि।`, `The Moon is ${angle.toFixed(0)}° ahead of the Sun. Every 12° is a new tithi.`))} onClick={() => go('moon')} />
        {nak && <Item title={say(`चाँद ${nName(nak.from, false)} में`, `Moon in ${nName(nak.from, true)}`)} sub={num(say(`${Math.floor(left / 60)} घंटे ${left % 60} मिनट बाद ${nName(nak.to, false)} में (${words.hour(nak.at)})`, `Enters ${nName(nak.to, true)} in ${Math.floor(left / 60)} h ${left % 60} min (${words.hour(nak.at)})`))} onClick={() => onShow({ t: nak.at + 180000, pick: { kind: 'planet', key: 'moon' } })} />}
        {hora && <Item title={say(`अभी ${pName(hora, false)} की होरा`, `Hora of ${pName(hora, true)} now`)} sub={work ? (isEn ? work.bestForEn : work.bestForHi) : ''} onClick={() => go(hora)} />}
        {rahu && <Item title={say('राहु काल', 'Rahu Kaal')} sub={`${span(rahu)}. ${say('आसमान में सूरज के रास्ते का लाल हिस्सा', 'The red part of the Sun’s path')}`} onClick={() => go('sun', at((rahu.startMinutes + rahu.endMinutes) / 2))} />}
        {abhi && <Item title={say('अभिजीत मुहूर्त', 'Abhijit Muhurat')} sub={`${span(abhi)}. ${say('सूरज सबसे ऊपर; रास्ते का हरा हिस्सा', 'The Sun at its highest; the green part')}`} onClick={() => go('sun', at((abhi.startMinutes + abhi.endMinutes) / 2))} />}
      </ul>
      <p className="mt-2 text-base leading-snug text-dim">{say('छूते ही आसमान में वही पल दिखेगा और "पंचांग" परत चालू हो जाएगी।', 'Tap one to see that moment in the sky; the Panchang layer turns on.')}</p>
    </div>
  );
};

/* ------------------------------ लोग और दिन ------------------------------ */
const localMs = (city: CityLocation, date: string, time: string): number | null => {
  const [y, m, d] = date.split('-').map(Number);
  const [h, n] = time.split(':').map(Number);
  if (![y, m, d, h, n].every(Number.isFinite) || y < 1700 || y > 2300) return null;
  const at = new Date(Date.UTC(2000, m - 1, d, h, n));
  at.setUTCFullYear(y);
  return at.getTime() - cityAtLocal(city, y, m, d, h * 60 + n).tzOffset * 3600000;
};
const wall = (city: CityLocation, ms: number) => new Date(ms + cityAtUtc(city, ms).tzOffset * 3600000).toISOString();
export const PeopleDays: React.FC<{ people: Person[]; profileId: string; city: CityLocation; words: Words; onPerson: (p: Person) => void; onShow: (s: Show) => void }> = ({ people, profileId, city, words, onPerson, onShow }) => {
  const { isEn, say, num } = useSay();
  const [list, setList] = useState(loadMoments);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('20:00');
  const life = useMemo(() => loadLifeEvents(profileId).flatMap((e) => { const t = localMs(city, e.when.length === 7 ? `${e.when}-15` : e.when, '20:00'); return t === null ? [] : [{ ...e, t }]; }), [profileId, city]);
  const t = date ? localMs(city, date, time) : null;
  const see = (ms: number, note: string) => onShow({ t: ms, pick: null, note });
  return (
    <div data-people className="flex flex-col gap-3">
      <h3 className="text-xl font-bold">{say('किसके जन्म का आसमान?', 'Whose birth sky?')}</h3>
      {people.length ? <div className="flex flex-wrap gap-2">{people.map((p) => <button key={p.id} type="button" data-person onClick={() => onPerson(p)} className={BTN}>{p.name}</button>)}</div> : <p className="text-base text-dim">{say('कुंडली में परिवार के लोग जोड़ें, वे यहाँ दिखेंगे।', 'Add family members in Kundali and they will show here.')}</p>}
      <h3 className="text-xl font-bold">{say('खास दिन', 'Special days')}</h3>
      {(life.length > 0 || list.length > 0) && <ul className="divide-y divide-line">
        {life.map((e) => <Item key={e.id} title={LIFE_EVENT_RULES[e.type][isEn ? 'en' : 'hi']} sub={num(words.day(e.t, true))} onClick={() => see(e.t, `${LIFE_EVENT_RULES[e.type][isEn ? 'en' : 'hi']}, ${words.day(e.t, true)}`)} />)}
        {list.map((m) => <li key={m.id} className="flex items-center"><button type="button" data-moment onClick={() => see(m.ms, `${m.name}, ${words.day(m.ms, true)}`)} className={cn('min-h-[56px] min-w-0 flex-1 py-2 text-left', RING)}><strong className="block text-lg leading-snug">{m.name}</strong><span className="block text-base text-dim">{num(`${words.day(m.ms, true)}, ${words.hour(m.ms)}`)}</span></button><button type="button" aria-label={say(`${m.name} हटाएँ`, `Remove ${m.name}`)} onClick={() => setList(dropMoment(m.id))} className={cn('flex h-12 w-12 items-center justify-center rounded-full', RING)}><Trash2 className="h-5 w-5" aria-hidden="true" /></button></li>)}
      </ul>}
      <form className="flex flex-col gap-2 rounded-xl border border-line p-3" onSubmit={(e) => { e.preventDefault(); if (t === null || !name.trim()) return; setList(addMoment(name, t)); setName(''); setDate(''); }}>
        <label className="text-base font-semibold">{say('दिन का नाम', 'Name of the day')}<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={say('जैसे: हमारी शादी', 'e.g. Our wedding')} className={INPUT} /></label>
        <div className="grid grid-cols-2 gap-2"><label className="min-w-0 text-base font-semibold">{say('तारीख', 'Date')}<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={INPUT} /></label><label className="min-w-0 text-base font-semibold">{say('समय', 'Time')}<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={INPUT} /></label></div>
        <button type="submit" disabled={t === null || !name.trim()} className={BTN}>{say('यह दिन जोड़ें', 'Add this day')}</button>
      </form>
    </div>
  );
};

/* ------------------------------ समय के औज़ार ------------------------------ */
export const TimeTools: React.FC<{ ms: number; city: CityLocation; words: Words; onTime: (t: number) => void; onShow: (s: Show) => void }> = ({ ms, city, words, onTime, onShow }) => {
  const { isEn, say, num } = useSay();
  const slot = Math.floor(ms / 60000) * 60000;
  const list = useMemo(() => nextEvents(slot, city), [slot, city]);
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(false), [slot]);
  const iso = wall(city, slot);
  const title = (e: Next): string => {
    const p = pName(e.key, isEn);
    if (e.kind === 'rise') return say(`${p} उगेगा`, `${p} rises`);
    if (e.kind === 'set') return say(`${p} डूबेगा`, `${p} sets`);
    if (e.kind === 'nak') return say(`चाँद ${nName(e.to!, false)} में`, `Moon enters ${nName(e.to!, true)}`);
    if (e.kind === 'sign') return say(`${p} ${rName(e.to!, false)} राशि में`, `${p} enters ${rName(e.to!, true)}`);
    return e.kind === 'full' ? say('पूर्णिमा', 'Full moon') : say('अमावस्या', 'New moon');
  };
  return (
    <div data-time-tools className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="min-w-0 text-base font-semibold">{say('तारीख', 'Date')}<input type="date" data-date-pick min="1700-01-01" max="2299-12-31" value={iso.slice(0, 10)} onChange={(e) => { const t = localMs(city, e.target.value, iso.slice(11, 16)); if (t !== null) onTime(t); }} className={INPUT} /></label>
        <label className="min-w-0 text-base font-semibold">{say('समय', 'Time')}<input type="time" value={iso.slice(11, 16)} onChange={(e) => { const t = localMs(city, iso.slice(0, 10), e.target.value); if (t !== null) onTime(t); }} className={INPUT} /></label>
      </div>
      <h3 className="text-xl font-bold">{say('अगली घटना पर जाएँ', 'Jump to the next event')}</h3>
      <div className="flex flex-wrap gap-2">{list.map((e) => <button key={e.id} type="button" data-next={e.id} onClick={() => onShow({ t: e.kind === 'nak' || e.kind === 'sign' ? e.at + 180000 : e.at, pick: { kind: 'planet', key: e.key } })} className={cn('min-h-[52px] rounded-xl border border-line bg-sheet px-3 py-1 text-left text-base font-bold leading-tight', RING)}>{title(e)}<span className="block font-medium text-dim">{num(`${words.day(e.at)}, ${words.hour(e.at)}`)}</span></button>)}</div>
      <button type="button" data-keep disabled={saved} onClick={() => { addMoment(num(`${words.day(slot, true)}, ${words.hour(slot)}`), slot); setSaved(true); }} className={BTN}>{saved ? say('सहेज लिया: "लोग और दिन" में', 'Saved in “People and days”') : say('यह पल सहेजें', 'Save this moment')}</button>
    </div>
  );
};

/* ------------------------------ खेल ------------------------------ */
export type Level = 'planet' | 'rashi' | 'nak' | 'star';
export const LEVELS: { id: Level; hi: string; en: string }[] = [{ id: 'planet', hi: 'ग्रह', en: 'Planets' }, { id: 'rashi', hi: 'राशि', en: 'Signs' }, { id: 'nak', hi: 'नक्षत्र', en: 'Nakshatras' }, { id: 'star', hi: 'तारे', en: 'Stars' }];
/** आज का लक्ष्य: आज रात सच में दिखने वाली चीज़ */
export function todayGoal(noon: number, city: CityLocation, upNaks: number[]): Pick | null {
  const list: Pick[] = [...tonight(noon, city).map((t): Pick => ({ kind: 'planet', key: t.key })), ...upNaks.map((i): Pick => ({ kind: 'nak', i }))];
  return goalOf(Math.floor(noon / DAY), list);
}
export const Games: React.FC<{ goal: Pick | null; day: string; seen: string[]; onGo: (p: Pick) => void; onQuiz: (l: Level) => void; onFind: () => void; onList: () => void }> = ({ goal, day, seen, onGo, onQuiz, onFind, onList }) => {
  const { isEn, say, num } = useSay();
  const [done, setDone] = useState(goalDays);
  const naks = seen.filter((x) => x.startsWith('n')).length;
  const planets = seen.length - naks;
  const badges: [string, string, number, number][] = [['सातों ग्रह', 'All seven planets', planets, 7], ['9 नक्षत्र', '9 nakshatras', naks, 9], ['18 नक्षत्र', '18 nakshatras', naks, 18], ['पूरे 27 नक्षत्र', 'All 27 nakshatras', naks, 27], ['7 दिन के लक्ष्य', '7 daily goals', done.length, 7], ['30 दिन के लक्ष्य', '30 daily goals', done.length, 30]];
  const name = goal && (goal.kind === 'planet' ? pName(goal.key, isEn) : goal.kind === 'nak' ? nName(goal.i, isEn) : '');
  const today = done.includes(day);
  return (
    <div data-games className="flex flex-col gap-4">
      {goal && <section className="rounded-xl border border-line bg-tint p-3"><h3 className="text-xl font-bold leading-snug">{say(`आज का लक्ष्य: ${name} ढूँढें`, `Today’s goal: find ${name}`)}</h3><p className="text-base text-dim">{num(say(`अब तक ${done.length} दिन पूरे`, `${done.length} days done so far`))}</p><div className="mt-2 grid grid-cols-2 gap-2"><button type="button" onClick={() => onGo(goal)} className={BTN}>{say('दिखाएँ', 'Show me')}</button><button type="button" data-goal disabled={today} onClick={() => setDone(doneGoal(day))} className={BTN}>{today ? say('हो गया ✓', 'Done ✓') : say('देख लिया', 'I saw it')}</button></div></section>}
      <section><h3 className="text-xl font-bold">{say('पहचानो', 'Name it')}</h3><div className="mt-2 grid grid-cols-2 gap-2">{LEVELS.map((l) => <button key={l.id} type="button" data-level={l.id} onClick={() => onQuiz(l.id)} className={cn(BTN, 'min-h-[60px] flex-col gap-0')}>{isEn ? l.en : l.hi}<span className="text-[0.9375rem] font-medium text-dim">{num(say(`सबसे अच्छा ${bestScore(l.id)}/5`, `best ${bestScore(l.id)}/5`))}</span></button>)}</div></section>
      <section><h3 className="text-xl font-bold">{say('ढूँढो: 30 सेकंड', 'Find it: 30 seconds')}</h3><p className="text-base leading-snug text-dim">{num(say(`नाम आएगा, आसमान वहाँ घुमाएँ। सबसे अच्छा: ${bestScore('find')}`, `A name comes up; turn the sky to it. Best: ${bestScore('find')}`))}</p><button type="button" data-find-start onClick={onFind} className={cn(MAIN, 'mt-2 w-full')}>{say('शुरू करें', 'Start')}</button></section>
      <section><h3 className="text-xl font-bold">{say('बैज', 'Badges')}</h3><ul className="mt-1 flex flex-col gap-1.5">{badges.map(([hi, en, n, all]) => <li key={en} className="flex items-center gap-3 text-base"><span aria-hidden="true" className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg font-bold', n >= all ? 'bg-sun text-sun-fg' : 'bg-tint text-dim')}>{n >= all ? '★' : '☆'}</span><span className="flex-1 font-semibold">{say(hi, en)}</span><span className="text-dim">{num(`${Math.min(n, all)}/${all}`)}</span></li>)}</ul><button type="button" onClick={onList} className={cn(BTN, 'mt-2 w-full')}>{say('देखी हुई चीज़ों की सूची', 'List of what I have seen')}</button></section>
    </div>
  );
};


export const FindGame: React.FC<{ bank: Pick[]; nameOf: (p: Pick) => string; off: (p: Pick) => number; hint: (p: Pick) => string; phone: boolean; onEnd: () => void; onHit: () => void }> = ({ bank, nameOf, off, hint, phone, onEnd, onHit }) => {
  const { say, num } = useSay();
  const [left, setLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [i, setI] = useState(0);
  const [wait, setWait] = useState(0);
  const [fresh, setFresh] = useState(false);
  const order = useRef<Pick[]>([]);
  if (!order.current.length) order.current = [...bank].sort(() => Math.random() - 0.5);
  const p = order.current[i % order.current.length];
  const acts = useRef({ off, onHit });
  acts.current = { off, onHit };
  const over = left <= 0;
  useEffect(() => {
    if (over) return;
    const end = Date.now() + left * 1000;
    const t = window.setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 200);
    return () => window.clearInterval(t);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (over) return;
    const from = Date.now();
    setWait(0);
    const t = window.setInterval(() => {
      if (acts.current.off(p) < 9) { acts.current.onHit(); setScore((s) => s + 1); setI((q) => q + 1); } else setWait(Date.now() - from);
    }, 120);
    return () => window.clearInterval(t);
  }, [i, over]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (over) setFresh(putScore('find', score)); }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section data-find-game className={PANEL} aria-label={say('ढूँढो', 'Find it')}>
      <div className="flex items-start justify-between gap-2">
        {over ? <p className="text-lg font-bold">{num(say(`${score} मिले!${fresh ? ' नया रिकॉर्ड।' : ` सबसे अच्छा ${bestScore('find')}।`}`, `${score} found!${fresh ? ' A new best.' : ` Best ${bestScore('find')}.`}`))}</p>
          : <p aria-live="polite" className="text-lg font-bold leading-snug"><span className="text-[#FFC93C]">{nameOf(p)}</span> {say(phone ? 'की ओर फ़ोन घुमाएँ' : 'को बीच में लाएँ', phone ? ': turn the phone to it' : ': bring it to the centre')}<span className="block text-base font-medium text-[#CFD8F5]">{wait > 5000 ? hint(p) : num(say(`मिले: ${score}`, `Found: ${score}`))}</span></p>}
        <div className="flex items-center"><b className="text-2xl tabular-nums" aria-label={say('बचे सेकंड', 'Seconds left')}>{num(left)}</b><button type="button" onClick={onEnd} aria-label={say('बंद करें', 'Close')} className={cn('-mr-2 flex h-11 w-11 items-center justify-center rounded-full', SKY_RING)}><X className="h-5 w-5" aria-hidden="true" /></button></div>
      </div>
      {over && <button type="button" onClick={() => { order.current = []; setScore(0); setI(0); setFresh(false); setLeft(30); }} className={cn('mt-2 min-h-[44px] w-full rounded-full bg-[#FFC93C] px-5 text-base font-bold text-[#141B4D]', SKY_RING)}>{say('फिर खेलें', 'Play again')}</button>}
    </section>
  );
};

/* ------------------------------ आसमान डायरी ------------------------------ */
export const Diary: React.FC<{ ms: number; place: string; words: Words; onShow: (s: Show) => void; snap: () => Promise<Blob | null> }> = ({ ms, place, words, onShow, snap }) => {
  const { say, num } = useSay();
  const [list, setList] = useState<Entry[] | null>(null);
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [bad, setBad] = useState(false);
  const [sure, setSure] = useState<number | null>(null);
  const load = () => diaryAll().then(setList, () => { setList([]); setBad(true); });
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const urls = useMemo(() => new Map((list ?? []).flatMap((e) => (e.photo ? [[e.id, URL.createObjectURL(e.photo)] as const] : []))), [list]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const own = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (own) URL.revokeObjectURL(own); }, [own]);
  /** बड़ी तस्वीर छोटी करके रखें */
  const shrink = async (f: File) => {
    const img = await createImageBitmap(f).catch(() => null);
    if (!img) return setBad(true);
    const k = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    [c.width, c.height] = [Math.round(img.width * k), Math.round(img.height * k)];
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => setPhoto(b), 'image/jpeg', 0.85);
  };
  const save = async () => {
    try { await diaryAdd({ ms, place, note: note.trim().slice(0, 1000), photo }); setNote(''); setPhoto(null); setBad(false); await load(); } catch { setBad(true); }
  };
  return (
    <div data-diary className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-xl border border-line p-3">
        <label className="text-base font-semibold">{num(`${words.day(ms, true)}, ${words.hour(ms)}, ${place}`)}<textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} placeholder={say('आज आसमान में क्या देखा?', 'What did you see in the sky?')} className={cn(INPUT, 'py-2')} /></label>
        {own && <img src={own} alt={say('चुनी हुई फ़ोटो', 'Chosen photo')} className="max-h-40 self-start rounded-lg" />}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => void snap().then((b) => b && setPhoto(b))} className={BTN}>{say('यह आसमान जोड़ें', 'Add this sky')}</button>
          <label className={cn(BTN, 'cursor-pointer focus-within:ring-4 focus-within:ring-sun')}>{say('अपनी फ़ोटो', 'My photo')}<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void shrink(f); e.target.value = ''; }} /></label>
        </div>
        <button type="button" data-diary-save disabled={!note.trim() && !photo} onClick={() => void save()} className={MAIN}>{say('डायरी में लिखें', 'Write in the diary')}</button>
        {bad && <p role="alert" className="text-base font-semibold">{say('यह सहेजा नहीं गया। फ़ोन में जगह देखें, या ब्राउज़र का प्राइवेट मोड बंद करें।', 'This was not saved. Check storage, or leave private browsing.')}</p>}
      </div>
      {list?.length === 0 && !bad && <p className="text-base text-dim">{say('अभी कुछ नहीं लिखा। डायरी सिर्फ़ इसी फ़ोन में रहती है।', 'Nothing yet. The diary stays on this phone only.')}</p>}
      <ul className="flex flex-col gap-3">{(list ?? []).map((e) => (
        <li key={e.id} data-entry className="rounded-xl border border-line p-3">
          <p className="text-base font-bold">{num(`${words.day(e.ms, true)}, ${words.hour(e.ms)}`)} <span className="font-medium text-dim">{e.place}</span></p>
          {urls.get(e.id) && <img src={urls.get(e.id)} alt="" className="mt-2 max-h-60 rounded-lg" />}
          {e.note && <p className="mt-1 whitespace-pre-wrap break-words text-lg leading-snug">{e.note}</p>}
          <div className="mt-2 grid grid-cols-2 gap-2"><button type="button" onClick={() => onShow({ t: e.ms, pick: null, note: words.day(e.ms, true) })} className={BTN}>{say('वही आसमान', 'That sky')}</button><button type="button" onClick={() => { if (sure !== e.id) return setSure(e.id); void diaryDrop(e.id).then(load, () => setBad(true)); }} className={BTN}>{sure === e.id ? say('पक्का हटाएँ?', 'Really remove?') : say('हटाएँ', 'Remove')}</button></div>
        </li>
      ))}</ul>
    </div>
  );
};

/* ------------------------------ लिखकर या बोलकर खोज ------------------------------ */
interface Found { pick: Pick; name: string; sub: string; key: string }
const ALSO: Partial<Record<PlanetKey, string>> = { sun: 'surya suraj ravi सूरज रवि', moon: 'chandra chand chaand som चाँद सोम', mars: 'mangal मंगल', mercury: 'budh बुध', jupiter: 'guru brihaspati गुरु बृहस्पति', venus: 'shukra शुक्र', saturn: 'shani शनि', rahu: 'rahu', ketu: 'ketu' };
export function findAll(q: string): Found[] {
  const want = plain(q);
  if (!want) return [];
  const all: (Found & { words: string[] })[] = [
    ...(Object.keys(PLANET_NAMES_HI) as PlanetKey[]).map((k) => ({ pick: { kind: 'planet' as const, key: k }, key: k, name: PLANET_NAMES_HI[k], sub: PLANET_NAMES_EN[k], words: [PLANET_NAMES_HI[k], PLANET_NAMES_EN[k], ...(ALSO[k] ?? '').split(' ')] })),
    ...NAKSHATRA_NAMES_HI.map((h, i) => ({ pick: { kind: 'nak' as const, i }, key: `n${i}`, name: h, sub: NAKSHATRA_NAMES_EN[i], words: [h, NAKSHATRA_NAMES_EN[i]] })),
    ...RASHI_NAMES_HI.map((h, i) => ({ pick: { kind: 'rashi' as const, i }, key: `r${i}`, name: h, sub: RASHI_NAMES_EN[i], words: [h, ...RASHI_NAMES_EN[i].split(/[ ()]+/)] })),
    ...THINGS.map((t) => ({ pick: { kind: 'thing' as const, id: t.id }, key: t.id, name: t.hi, sub: t.en, words: [t.hi, t.en, ...t.hi.split(/[ ()]+/)] })),
    { pick: { kind: 'thing' as const, id: 'dubhe' }, key: 'saptarshi', name: 'सप्तर्षि', sub: 'Big Dipper', words: ['सप्तर्षि', 'saptarshi', 'saptrishi', 'big dipper'] },
    ...GROUPS.map((g) => ({ pick: { kind: 'thing' as const, id: g.id }, key: g.id, name: g.hi, sub: g.en, words: [g.hi, g.en] })),
  ];
  const score = (w: string) => { const p = plain(w); return !p ? 0 : p === want ? 3 : p.startsWith(want) ? 2 : want.length > 2 && p.includes(want) ? 1 : 0; };
  return all.map((f) => ({ f, s: Math.max(...f.words.map(score)) })).filter((x) => x.s).sort((a, b) => b.s - a.s).slice(0, 8).map(({ f: { words: _, ...f } }) => f);
}
interface Hearer { lang: string; processLocally?: boolean; onresult: ((e: { results: { transcript: string }[][] }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; abort: () => void }
type HearerClass = { new (): Hearer; available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string> };
export const FindBox: React.FC<{ onGo: (p: Pick) => void; children: React.ReactNode }> = ({ onGo, children }) => {
  const { isEn, say } = useSay();
  const [q, setQ] = useState('');
  /** आवाज़ सिर्फ़ तब, जब फ़ोन बिना इंटरनेट पहचान सके */
  const [ear, setEar] = useState<HearerClass | null>(null);
  const [on, setOn] = useState(false);
  const live = useRef<Hearer | null>(null);
  const lang = isEn ? 'en-IN' : 'hi-IN';
  useEffect(() => {
    let alive = true;
    const C = (window as unknown as { SpeechRecognition?: HearerClass }).SpeechRecognition;
    void C?.available?.({ langs: [lang], processLocally: true }).then((a) => { if (alive && a === 'available') setEar(() => C); }, () => undefined);
    return () => { alive = false; live.current?.abort(); };
  }, [lang]);
  const hear = () => {
    if (!ear) return;
    const r = new ear();
    live.current = r;
    r.lang = lang;
    r.processLocally = true;
    r.onresult = (e) => setQ(e.results[0][0].transcript);
    r.onend = r.onerror = () => setOn(false);
    setOn(true);
    try { r.start(); } catch { setOn(false); }
  };
  const list = findAll(q);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2"><input type="search" data-find-text value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && list[0]) onGo(list[0].pick); }} placeholder={say('नाम लिखें: मंगल, ध्रुव, rohini', 'Type a name: Mars, Polaris, Rohini')} aria-label={say('नाम लिखें', 'Type a name')} className={INPUT} />{ear && <button type="button" data-mic aria-pressed={on} onClick={hear} aria-label={say('बोलकर खोजें', 'Search by voice')} className={cn(BTN, on && 'bg-solid text-solid-fg')}><Mic className="h-5 w-5" aria-hidden="true" /></button>}</div>
      {q.trim() ? (list.length ? <ul data-found className="divide-y divide-line">{list.map((f) => <Item key={f.key} title={isEn ? f.sub : f.name} sub={isEn ? f.name : f.sub} onClick={() => onGo(f.pick)} />)}</ul> : <p className="text-lg">{say('यह नाम नहीं मिला। दूसरी तरह लिखकर देखें।', 'No match. Try another spelling.')}</p>) : children}
    </div>
  );
};

/* ------------------------------ ध्यान ------------------------------ */
export const Calm: React.FC<{ onEnd: () => void }> = ({ onEnd }) => {
  const { say } = useSay();
  const [sound, setSound] = useState<SoundscapeId>('om-chanting');
  const [show, setShow] = useState(true);
  const engine = useRef<DhyanaSoundscapeEngine | null>(null);
  useEffect(() => {
    const e = (engine.current ??= new DhyanaSoundscapeEngine());
    e.start(sound, 0.45);
    return () => e.stop();
  }, [sound]);
  useEffect(() => {
    const away = () => { if (document.hidden) setSound('off'); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); engine.current?.stop(); };
  }, []);
  useEffect(() => { if (!show) return; const t = window.setTimeout(() => setShow(false), 6000); return () => window.clearTimeout(t); }, [show, sound]);
  return (
    <div data-calm className="absolute inset-0 z-20" onClick={() => setShow(true)}>
      <div className={cn('absolute inset-x-3 bottom-4 mx-auto flex max-w-[480px] items-center gap-1 rounded-full bg-[#0A1024]/80 p-1 text-white transition-opacity duration-700 motion-reduce:transition-none', !show && 'pointer-events-none opacity-0 focus-within:opacity-100')}>
        {([['om-chanting', say('ॐ', 'Om')], ['temple-bell', say('घंटी', 'Bell')], ['river-flow', say('नदी', 'River')], ['off', say('मौन', 'Silent')]] as [SoundscapeId, string][]).map(([id, t]) => <button key={id} type="button" data-sound={id} aria-pressed={sound === id} onClick={() => setSound(id)} className={cn('min-h-[44px] flex-1 rounded-full px-2 text-base', SKY_RING, sound === id ? 'bg-white/20 font-bold text-[#FFC93C]' : '')}>{t}</button>)}
        <button type="button" data-calm-end onClick={(e) => { e.stopPropagation(); onEnd(); }} aria-label={say('बंद करें', 'Close')} className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', SKY_RING)}><X className="h-5 w-5" aria-hidden="true" /></button>
      </div>
    </div>
  );
};

/* ------------------------------ नक्षत्र की कथा ------------------------------ */
export const Story: React.FC<{ nak: number; onSay: (t: string) => void }> = ({ nak, onSay }) => {
  const { isEn, say } = useSay();
  const [text, setText] = useState<{ title: string; body: string[] } | null>(null);
  useEffect(() => {
    let on = true;
    void import('../../data/vedicKathaLibrary').then((m) => {
      const e = m.VEDIC_KATHA_ENTRIES.find((x) => x.category === 'nakshatra' && x.nakshatraIndex === nak);
      if (on && e) setText({ title: (isEn ? e.titleEn : e.titleHi).replace(/^[\d०-९]+\.\s*/, ''), body: e.storyHi });
    }, () => undefined);
    return () => { on = false; };
  }, [nak, isEn]);
  if (!text) return null;
  return (
    <details data-story className="border-t border-white/[0.12] px-3.5 py-1">
      <summary className={cn('flex min-h-[44px] cursor-pointer items-center text-base font-bold text-[#FFC93C]', SKY_RING)}>{say('इस नक्षत्र की कथा', 'Story of this nakshatra (in Hindi)')}</summary>
      <p className="font-bold">{text.title}</p>
      {text.body.map((p) => <p key={p.slice(0, 24)} lang="hi" className="mt-1.5 text-[0.9375rem] leading-[1.55]">{p}</p>)}
      <button type="button" data-story-say onClick={() => onSay(text.body.join(' '))} className={cn('mt-2 min-h-[44px] rounded-full bg-white/[0.12] px-4 text-base font-semibold', SKY_RING)}>{say('कथा सुनें', 'Listen')}</button>
    </details>
  );
};

/* ------------------------------ दूर की चीज़ें, पास से ------------------------------ */
/** कृत्तिका के असली तारे: RA, Dec, चमक */
const KRITTIKA: [number, number, number][] = [[56.87, 24.11, 2.8], [57.29, 24.05, 3.6], [56.22, 24.11, 3.7], [56.46, 24.37, 3.9], [56.58, 23.95, 4.1], [56.3, 24.47, 4.3], [57.3, 24.14, 5], [56.2, 24.29, 5.4], [56.29, 24.84, 5.7], [56.48, 24.55, 5.8]];
export const DeepView: React.FC<{ id: string }> = ({ id }) => {
  const { say } = useSay();
  if (id === 'pleiades') return (
    <figure data-deep={id}><svg viewBox="0 0 360 200" className="w-full bg-black" role="img" aria-label={say('कृत्तिका के तारे, पास से', 'The Pleiades, close up')}>
      <defs><radialGradient id="kr"><stop offset="0" stopColor="#9CC4FF" stopOpacity=".55" /><stop offset="1" stopColor="#5B8CFF" stopOpacity="0" /></radialGradient></defs>
      {KRITTIKA.map(([ra, de, m]) => { const [x, y] = [180 - (ra - 56.75) * 0.913 * 190, 104 - (de - 24.2) * 190]; return <g key={`${ra}${de}`}>{m < 4.4 && <circle cx={x} cy={y} r={42 - m * 6} fill="url(#kr)" />}<circle cx={x} cy={y} r={7.2 - m} fill="#EAF2FF" /></g>; })}
    </svg><figcaption className="px-3.5 pt-2 text-[0.8125rem] leading-snug text-[#AEB9DE]">{say('तारों की जगह और चमक असली; नीला धुआँ चित्र है।', 'Star places and brightness are real; the blue haze is drawn.')}</figcaption></figure>
  );
  if (id !== 'andromeda' && id !== 'orionneb') return null;
  const galaxy = id === 'andromeda';
  return (
    <figure data-deep={id}><svg viewBox="0 0 360 200" className="w-full bg-black" role="img" aria-label={galaxy ? say('एंड्रोमेडा आकाशगंगा का चित्र', 'Drawing of the Andromeda Galaxy') : say('ओरायन नीहारिका का चित्र', 'Drawing of the Orion Nebula')}>
      <defs>
        <radialGradient id="ga"><stop offset="0" stopColor="#FFF3D6" /><stop offset=".12" stopColor="#F3DCB0" stopOpacity=".85" /><stop offset=".5" stopColor="#8C8FC4" stopOpacity=".4" /><stop offset="1" stopColor="#40508F" stopOpacity="0" /></radialGradient>
        <radialGradient id="ne"><stop offset="0" stopColor="#FFF" /><stop offset=".15" stopColor="#F2B8D8" stopOpacity=".85" /><stop offset=".55" stopColor="#B0528F" stopOpacity=".4" /><stop offset="1" stopColor="#4A3A8F" stopOpacity="0" /></radialGradient>
      </defs>
      {Array.from({ length: 60 }, (_, i) => <circle key={i} cx={(i * 97) % 360} cy={(i * 61) % 200} r={0.5 + (i % 3) * 0.35} fill="#fff" opacity={0.35 + (i % 4) * 0.12} />)}
      {galaxy ? <g transform="translate(180 100) rotate(-35)"><ellipse rx="165" ry="44" fill="url(#ga)" /><path d="M-130 12C-60 34 60 34 130 12M-110-8C-50-26 60-26 112-6" fill="none" stroke="#15122A" strokeOpacity=".55" strokeWidth="5" /><ellipse cx="38" cy="38" rx="13" ry="6" fill="#E7DDC8" opacity=".55" /><circle cx="-24" cy="-20" r="4" fill="#E7DDC8" opacity=".6" /></g>
        : <g transform="translate(180 100)"><ellipse rx="140" ry="84" fill="url(#ne)" /><path d="M-90 20C-50-40 10-60 70-36C30-30 6-12-6 8C-34 6-60 14-90 20Z" fill="#F7C6DC" opacity=".22" /><circle r="2.500" fill="#fff" /><circle cx="6" cy="-4" r="2" fill="#fff" /><circle cx="-5" cy="-5" r="1.700" fill="#fff" /><circle cx="2" cy="7" r="1.600" fill="#fff" /></g>}
    </svg><figcaption className="px-3.5 pt-2 text-[0.8125rem] leading-snug text-[#AEB9DE]">{say('यह चित्र है, फ़ोटो नहीं। आँख से सिर्फ़ धुंधला धब्बा दिखता है।', 'A drawing, not a photo. To the eye it is only a faint smudge.')}</figcaption></figure>
  );
};
