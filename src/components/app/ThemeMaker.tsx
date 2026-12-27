import React, { useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { chartTones } from '../../lib/kundaliTheme';
import type { Look } from '../../themes';
import { MAX_MINE, RADII, choicesOf, codeOf, idOf, loadMine, myLook, paint, readCode, saveMine, type Choices } from '../../themes/looks';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { useKundaliTheme } from '../common/ThemeEngine';
import { BigButton, Pills, useSay } from './kit';
import { LookCard } from './ThemeScreen';

/** थीम और रंग के मेल पर बारीक बदलाव, और उस मेल को सेव करना या कोड से दूसरे फ़ोन पर ले जाना */
export const ThemeMaker: React.FC<{ look: Look; change: (patch: Partial<Choices>) => void }> = ({ look, change }) => {
  const { say } = useSay();
  const s = useAppSettings();
  const chart = useKundaliTheme();
  const [mine, setMine] = useState(loadMine);
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const c = choicesOf(look);
  const here = codeOf(c);

  const keep = (list: string[]) => { setMine(list); saveMine(list); };
  const put = (x: string) => keep([x, ...mine.filter((y) => y !== x)].slice(0, MAX_MINE));
  const add = () => {
    const got = readCode(code);
    if (!got) return setNote(say('यह कोड सही नहीं है। पूरा कोड चिपकाएँ।', 'That code is not right. Paste the whole code.'));
    put(codeOf(got));
    s.setAccentPalette(idOf(got));
    setCode('');
    setNote(say('थीम जुड़ गई।', 'Theme added.'));
  };
  const copy = (x: string) => navigator.clipboard.writeText(x).then(() => setNote(say('कोड कॉपी हो गया।', 'Code copied.')), () => setNote(`${say('कोड', 'Code')}: ${x}`));
  const icon = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';

  return (
    <section data-theme-maker className="flex flex-col gap-2.5 rounded-2xl border border-line bg-sheet p-4 text-text">
      <h2 className="text-xl font-bold">{say('बारीक बदलाव', 'Fine tuning')}</h2>
      <Pills onSheet label={say('कोने', 'Corners')} value={String(RADII.reduce((a, b) => (Math.abs(b - c.radius) < Math.abs(a - c.radius) ? b : a)))} onChange={(r) => change({ radius: Number(r) })} items={RADII.map((r, i) => ({ id: String(r), label: [say('सीधे कोने', 'Square'), say('हल्के गोल', 'Soft'), say('गोल', 'Round')][i] }))} />
      <Pills onSheet label={say('शीर्षक के अक्षर', 'Heading letters')} value={c.heading} onChange={(heading) => change({ heading })} items={[{ id: 'sans', label: say('सादे अक्षर', 'Plain') }, { id: 'serif', label: say('किताबी अक्षर', 'Bookish') }]} />
      <Pills onSheet label={say('खाली जगह', 'Spacing')} value={c.space} onChange={(space) => change({ space })} items={[{ id: 'tight', label: say('कम जगह', 'Tight') }, { id: 'normal', label: say('खुली जगह', 'Roomy') }]} />
      <h2 className="mt-1 text-xl font-bold">{say('सेव की हुई थीम', 'Saved themes')}</h2>
      {mine.map((x) => {
        const saved = paint(myLook(x)!, chart ? chartTones(chart) : null);
        return (
          <div key={x} className="flex items-center gap-2">
            <LookCard look={saved} on={here === x} onPick={() => { triggerHaptic('light'); s.setAccentPalette(idOf(readCode(x)!)); }} className="min-w-0 flex-1" />
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => copy(x)} aria-label={say('थीम का कोड कॉपी करें', 'Copy the theme code')} className={icon}><Copy className="h-5 w-5" aria-hidden="true" /></button>
              <button type="button" onClick={() => keep(mine.filter((y) => y !== x))} aria-label={say('थीम हटाएँ', 'Remove theme')} className={icon}><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
            </div>
          </div>
        );
      })}
      {!mine.includes(here) && <BigButton onClick={() => { triggerHaptic('medium'); put(here); setNote(''); }}>{say('अभी वाली थीम और रंग सेव करें', 'Save this theme and colour')}</BigButton>}
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} aria-label={say('थीम का कोड', 'Theme code')} placeholder={say('थीम का कोड चिपकाएँ', 'Paste a theme code')} className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-tint px-3 text-base outline-none placeholder:text-dim focus:border-solid" />
        <button type="submit" disabled={!code.trim()} className="min-h-[48px] shrink-0 rounded-xl border border-line bg-tint px-4 text-base font-semibold disabled:opacity-50">{say('जोड़ें', 'Add')}</button>
      </form>
      {note && <p role="status" className="text-base leading-snug">{note}</p>}
    </section>
  );
};
