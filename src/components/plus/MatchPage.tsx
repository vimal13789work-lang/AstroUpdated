import { LostPointsList } from '../common/LostPointsList';
import { Why } from '../common/Why';
import React, { useMemo, useState } from 'react';
import { Share2 } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import { cityOf, makeHash, readHash, type MatchLink, type MatchPerson } from '../../lib/matchLink';
import { cn } from '../../lib/utils';
import { BigButton, Panel, Pills, useSay } from '../app/kit';
import { CitySheet } from '../app/CitySheet';
import { AddBirth, PlusPage } from './parts';

type Side = 'boy' | 'girl';
const FIELD = 'h-[52px] w-full min-w-0 rounded-xl border-2 border-line bg-sheet px-3.5 text-lg text-text outline-none focus:border-solid';
const KOOTA_EN: Record<string, string> = { varna: 'Varna', vashya: 'Vashya', tara: 'Tara', yoni: 'Yoni', 'graha-maitri': 'Graha Maitri', gana: 'Gana', bhakoot: 'Bhakoot', nadi: 'Nadi' };

const PersonForm: React.FC<{ start: MatchPerson; button: string; onDone: (p: MatchPerson) => void }> = ({ start, button, onDone }) => {
  const { isEn, say } = useSay();
  const [p, setP] = useState(start);
  const [pick, setPick] = useState(false);
  const city = cityOf(p.cityId);
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); onDone({ ...p, name: p.name.trim() }); }}>
      <label className="flex flex-col gap-1 text-base font-semibold">{say('नाम', 'Name')}<input required maxLength={40} autoComplete="given-name" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} className={FIELD} /></label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex min-w-0 flex-col gap-1 text-base font-semibold">{say('जन्म तारीख', 'Birth date')}<input required type="date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={p.date} onChange={(e) => setP({ ...p, date: e.target.value })} className={FIELD} /></label>
        <label className="flex min-w-0 flex-col gap-1 text-base font-semibold">{say('जन्म समय', 'Birth time')}<input required type="time" value={p.time} onChange={(e) => setP({ ...p, time: e.target.value })} className={FIELD} /></label>
      </div>
      <div className="flex flex-col gap-1 text-base font-semibold"><span>{say('जन्म की जगह', 'Birth place')}</span><button type="button" onClick={() => setPick(true)} className={cn(FIELD, 'text-left')}>{(isEn ? city.nameEn ?? city.nameHi : city.nameHi)}</button></div>
      <BigButton look="sun" type="submit">{button}</BigButton>
      <CitySheet open={pick} onClose={() => setPick(false)} city={city} onPick={(c: CityLocation) => setP({ ...p, cityId: c.id })} />
    </form>
  );
};

const Result: React.FC<{ boy: MatchPerson; girl: MatchPerson; onShare: () => void; onNew: () => void }> = ({ boy, girl, onShare, onNew }) => {
  const { isEn, say, num } = useSay();
  const r = useMemo(() => {
    const input = (p: MatchPerson) => ({ name: p.name, birthDateStr: p.date, birthTimeStr: p.time, city: cityOf(p.cityId) });
    return calculateAshtakootaMilan(input(boy), input(girl));
  }, [boy, girl]);
  const tone = r.plain?.tone ?? 'mixed';
  const color = tone === 'good' ? '#0E8A55' : tone === 'care' ? '#D32F5B' : 'var(--app-sun)';
  const len = 2 * Math.PI * 78;
  return (
    <>
      <section data-match-result className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-sheet px-4 py-5 text-center text-text">
        <h2 className="break-words text-xl font-bold leading-snug">{boy.name} {say('और', 'and')} {girl.name}</h2>
        <LostPointsList report={r} />
        <svg viewBox="0 0 180 180" className="h-48 w-48" role="img" aria-label={num(say(`36 में से ${r.totalObtained} गुण`, `${r.totalObtained} of 36 points`))}>
          <circle cx="90" cy="90" r="78" fill="none" stroke="var(--app-tint)" strokeWidth="13" />
          <circle cx="90" cy="90" r="78" fill="none" stroke={color} strokeWidth="13" strokeLinecap="round" strokeDasharray={`${(r.totalObtained / 36) * len} ${len}`} transform="rotate(-90 90 90)" />
          <text x="90" y="99" textAnchor="middle" fill="currentColor" fontSize="54" fontWeight="800">{num(r.totalObtained)}</text>
          <text x="90" y="128" textAnchor="middle" fill="currentColor" fontSize="19">{num(say('36 में से', 'out of 36'))}</text>
        </svg>
        {r.plain && <><p className="text-xl font-bold leading-snug">{num(isEn ? r.plain.meaningEn : r.plain.meaningHi)}</p><p className="text-lg leading-snug">{isEn ? r.plain.effectEn : r.plain.effectHi}</p></>}
        {r.manglikComparison.plain && <p className="mt-1 w-full rounded-xl bg-tint px-3 py-2.5 text-lg leading-snug">{isEn ? r.manglikComparison.plain.meaningEn : r.manglikComparison.plain.meaningHi}</p>}
      </section>
      <Panel title={say('आठ गुण', 'The eight points')}>
        <ul className="grid gap-2.5 pt-1">
          {r.kootas.map((k) => (
            <li key={k.id} className="grid grid-cols-[6.5rem_1fr_3.2rem] items-center gap-2.5 text-base">
              <span className="font-semibold leading-tight">{isEn ? KOOTA_EN[k.id] : k.nameHi.replace(/ \(.*/, '').replace(/ कूट$/, '')}{k.status === 'parihar' && <span className="block text-[0.875rem] font-medium text-dim">{say('दोष कट गया', 'Cancelled')}</span>}</span>
              <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-tint"><span className="block h-full rounded-full" style={{ width: `${(k.obtained / k.maxPoints) * 100}%`, background: k.status === 'dosh' ? '#D32F5B' : '#0E8A55' }} /></span>
              <span className="text-right tabular-nums">{num(`${k.obtained}/${k.maxPoints}`)}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <Why of="milan" />
      <BigButton look="solid" onClick={onShare}><Share2 className="h-5 w-5" aria-hidden="true" />{say('यह नतीजा भेजें', 'Send this result')}</BigButton>
      <BigButton look="soft" onClick={onNew}>{say('नया मिलान', 'New match')}</BigButton>
      <p className="text-center text-base leading-snug text-dim">{say('यह शादी के लिए पारंपरिक गुण मिलान है। फ़ैसला मिलकर और बात करके लें।', 'This is the traditional marriage match. Meet and talk before you decide.')}</p>
    </>
  );
};

export const MatchPage: React.FC<{ city: CityLocation; onClose: () => void; onBirth: () => void }> = ({ city, onClose, onBirth }) => {
  const { say } = useSay();
  const { goldLook } = useAppSettings();
  const { profile } = useUserProfile();
  const [bad] = useState(() => /^#[mr]=/.test(window.location.hash) && !readHash(window.location.hash));
  const [pair, setPair] = useState<MatchLink>(() => readHash(window.location.hash) ?? { boy: null, girl: null });
  const [side, setSide] = useState<Side>('boy');
  const [here, setHere] = useState(false);
  const [note, setNote] = useState('');

  // विवरण पते की पट्टी और इतिहास में न रहे
  React.useEffect(() => {
    if (/^#[mr]=/.test(window.location.hash)) window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}#plus-match`);
  }, []);

  const me: MatchPerson | null = profile.isDefault ? null : { name: profile.name.trim() || say('मैं', 'Me'), date: profile.birthDateStr, time: profile.birthTimeStr.slice(0, 5), cityId: profile.cityId };
  const blank: MatchPerson = { name: '', date: '', time: '', cityId: city.id };
  const sender = pair.boy ?? pair.girl;
  const missing: Side = pair.boy ? 'girl' : 'boy';

  const send = async (link: MatchLink, text: string) => {
    const url = `${window.location.origin}/${makeHash(link)}`;
    setNote('');
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text} ${url}`);
      setNote(say('लिंक कॉपी हो गया। किसी भी चैट में चिपकाएँ।', 'Link copied. Paste it in any chat.'));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote(say('लिंक नहीं बना। दोबारा कोशिश करें।', 'Could not share the link. Please try again.'));
    }
  };
  const reset = () => {
    setPair({ boy: null, girl: null });
    setHere(false);
    setNote('');
  };

  let body: React.ReactNode;
  if (pair.boy && pair.girl) {
    const { boy, girl } = pair;
    body = <Result boy={boy} girl={girl} onNew={reset} onShare={() => void send(pair, say(`${boy.name} और ${girl.name} का मिलान देखें:`, `See the match for ${boy.name} and ${girl.name}:`))} />;
  } else if (sender)
    body = (
      <Panel title={say(`${sender.name} के साथ मिलान`, `Match with ${sender.name}`)}>
        <p className="mb-3 text-lg leading-snug">{missing === 'girl' ? say('लड़की का जन्म विवरण भरें। नतीजा तुरंत दिखेगा।', 'Fill in the bride’s birth details to see the result.') : say('लड़के का जन्म विवरण भरें। नतीजा तुरंत दिखेगा।', 'Fill in the groom’s birth details to see the result.')}</p>
        <PersonForm key={missing} start={here || !me || me.name === sender.name ? blank : me} button={say('मिलान देखें', 'See the match')} onDone={(p) => { setPair({ ...pair, [missing]: p }); document.querySelector('[data-plus]')?.scrollTo(0, 0); }} />
      </Panel>
    );
  else if (!me)
    body = (
      <Panel>
        <p className="mb-3 text-lg leading-snug">{say('पहले अपना जन्म विवरण डालें।', 'Add your own birth details first.')}</p>
        <AddBirth onClick={onBirth} />
      </Panel>
    );
  else
    body = (
      <>
        <Panel title={say('आप', 'You')}>
          <p className="mb-2.5 break-words text-lg">{me.name}</p>
          <Pills onSheet label={say('आप', 'You')} value={side} onChange={setSide} items={[{ id: 'boy', label: say('लड़का', 'Groom') }, { id: 'girl', label: say('लड़की', 'Bride') }]} />
        </Panel>
        <BigButton look="sun" onClick={() => void send({ boy: side === 'boy' ? me : null, girl: side === 'girl' ? me : null }, say('हमारा गुण मिलान देखें। अपना जन्म विवरण भरें:', 'See how our charts match. Fill in your birth details:'))}><Share2 className="h-5 w-5" aria-hidden="true" />{say('साथी को लिंक भेजें', 'Send your partner a link')}</BigButton>
        <BigButton look="soft" onClick={() => { setHere(true); setPair({ boy: side === 'boy' ? me : null, girl: side === 'girl' ? me : null }); }}>{say('दोनों का विवरण यहीं भरूँगा', 'Fill in both here')}</BigButton>
        <p className="text-base leading-snug text-dim">{say('लिंक में आपका नाम, जन्म तारीख, समय और जगह रहती है, इसलिए सिर्फ़ उसी को भेजें जिस पर भरोसा हो। यह हमारे सर्वर पर नहीं जाती।', 'The link carries your name, birth date, time and place, so send it only to someone you trust. It is not sent to our server.')}</p>
      </>
    );
  return (
    <PlusPage gold={goldLook} title={say('लिंक से मिलान', 'Match by link')} hint={say('एक लिंक भेजें, दोनों नतीजा देखें।', 'Send one link and both see the result.')} onClose={onClose}>
      {bad && <p role="alert" className="rounded-2xl border border-line bg-tint p-4 text-lg leading-snug">{say('यह लिंक अधूरा है। भेजने वाले से दोबारा मँगाएँ।', 'This link is incomplete. Ask for it again.')}</p>}
      {body}
      {note && <p role="status" className="text-center text-lg">{note}</p>}
    </PlusPage>
  );
};
