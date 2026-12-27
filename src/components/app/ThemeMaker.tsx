import React, { useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { LOOKS } from '../../themes';
import { MAX_MINE, RADII, choicesOf, codeOf, findLook, loadMine, myLook, readCode, saveMine, type Choices } from '../../themes/looks';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { BigButton, BottomSheet, Pills, useSay } from './kit';
import { LookCard } from './ThemeScreen';

const COLORS = ['#F08A45', '#EBC777', '#5FCB9A', '#5BB8E8', '#8FA2FF', '#C49BFF', '#F48FB1', '#F47C6C'];

/** अपनी थीम: आधार, रंग, कोने, अक्षर और खाली जगह। बदलते ही पूरा ऐप उसी में दिखता है। */
export const ThemeMaker: React.FC = () => {
  const { say } = useSay();
  const s = useAppSettings();
  const [mine, setMine] = useState(loadMine);
  const [open, setOpen] = useState(false);
  const [before, setBefore] = useState(s.accentPalette);
  const [wasAuto, setWasAuto] = useState(false);
  const [draft, setDraft] = useState<Choices>(() => choicesOf(LOOKS[0]));
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');

  const keep = (list: string[]) => { setMine(list); saveMine(list); };
  const show = (c: Choices) => { setDraft(c); s.setAccentPalette(`my-${codeOf(c)}`); };
  const start = () => {
    setBefore(s.accentPalette);
    setWasAuto(s.autoTheme);
    setNote('');
    setOpen(true);
    const now = s.look;
    // अपनी थीम चालू हो तो उसी से, नहीं तो चालू थीम के रंग से शुरू
    show((now && readCode(now.id.replace(/^my-/, ''))) ?? choicesOf(LOOKS.find((l) => l.id === now?.id) ?? LOOKS[0]));
  };
  const cancel = () => { setOpen(false); s.setAccentPalette(before); if (wasAuto) s.setAutoTheme(true); };
  const save = () => { triggerHaptic('medium'); keep([codeOf(draft), ...mine.filter((x) => x !== codeOf(draft))].slice(0, MAX_MINE)); setOpen(false); };
  const add = () => {
    const c = readCode(code);
    if (!c) return setNote(say('यह कोड सही नहीं है। पूरा कोड चिपकाएँ।', 'That code is not right. Paste the whole code.'));
    keep([codeOf(c), ...mine.filter((x) => x !== codeOf(c))].slice(0, MAX_MINE));
    s.setAccentPalette(`my-${codeOf(c)}`);
    setCode('');
    setNote(say('थीम जुड़ गई।', 'Theme added.'));
  };
  const copy = (c: string) => navigator.clipboard.writeText(c).then(() => setNote(say('कोड कॉपी हो गया।', 'Code copied.')), () => setNote(`${say('कोड', 'Code')}: ${c}`));
  const icon = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun';
  const drop = (c: string) => { keep(mine.filter((x) => x !== c)); if (s.accentPalette === `my-${c}`) s.setAccentPalette(findLook(readCode(c)!.base)!.id as (typeof LOOKS)[number]['id']); };

  return (
    <section data-theme-maker className="flex flex-col gap-3 rounded-2xl border border-line bg-sheet p-4 text-text">
      <h2 className="text-xl font-bold">{say('अपनी थीम', 'Your own theme')}</h2>
      {mine.map((c) => {
        const look = myLook(c)!;
        return (
          <div key={c} className="flex items-center gap-2">
            <LookCard look={look} on={s.look?.id === look.id} onPick={() => s.setAccentPalette(`my-${c}`)} className="min-w-0 flex-1" />
            <div className="flex flex-col gap-2">
              <button type="button" onClick={() => copy(c)} aria-label={say('थीम का कोड कॉपी करें', 'Copy the theme code')} className={icon}><Copy className="h-5 w-5" aria-hidden="true" /></button>
              <button type="button" onClick={() => drop(c)} aria-label={say('थीम हटाएँ', 'Remove theme')} className={icon}><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
            </div>
          </div>
        );
      })}
      <BigButton look={mine.length ? 'soft' : 'solid'} onClick={start}>{say('नई थीम बनाएँ', 'Make a theme')}</BigButton>
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value)} aria-label={say('थीम का कोड', 'Theme code')} placeholder={say('थीम का कोड चिपकाएँ', 'Paste a theme code')} className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-tint px-3 text-base outline-none placeholder:text-dim focus:border-solid" />
        <button type="submit" disabled={!code.trim()} className="min-h-[48px] shrink-0 rounded-xl border border-line bg-tint px-4 text-base font-semibold disabled:opacity-50">{say('जोड़ें', 'Add')}</button>
      </form>
      {note && <p role="status" className="text-base leading-snug">{note}</p>}

      <BottomSheet open={open} onClose={cancel} title={say('अपनी थीम बनाएँ', 'Make your theme')} hint={say('जो चुनेंगे, रंग और आकार यहीं तुरंत दिखेगा।', 'Your choice shows right here at once.')}>
        <div className="flex flex-col gap-3">
          <Pills onSheet label={say('आधार', 'Base')} value={draft.base} onChange={(base) => show({ ...choicesOf(LOOKS.find((l) => l.id === base)!) })} items={LOOKS.map((l) => ({ id: l.id, label: say(l.hi, l.en) }))} />
          <div role="group" aria-label={say('रंग', 'Colour')} className="grid grid-cols-9 gap-1.5">
            {COLORS.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={draft.color === c} onClick={() => show({ ...draft, color: c })} style={{ backgroundColor: c }} className={cn('h-11 min-w-0 rounded-lg border-2', draft.color === c ? 'border-text' : 'border-transparent')} />)}
            <label className="relative h-11 min-w-0 overflow-hidden rounded-lg border-2 border-line bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]"><span className="sr-only">{say('कोई और रंग', 'Any colour')}</span><input type="color" value={draft.color} onChange={(e) => show({ ...draft, color: e.target.value.toUpperCase() })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" /></label>
          </div>
          <Pills onSheet label={say('कोने', 'Corners')} value={String(draft.radius)} onChange={(r) => show({ ...draft, radius: Number(r) })} items={RADII.map((r, i) => ({ id: String(r), label: [say('सीधे कोने', 'Square'), say('हल्के गोल', 'Soft'), say('गोल', 'Round')][i] }))} />
          <Pills onSheet label={say('शीर्षक के अक्षर', 'Heading letters')} value={draft.heading} onChange={(heading) => show({ ...draft, heading })} items={[{ id: 'sans', label: say('सादे अक्षर', 'Plain') }, { id: 'serif', label: say('किताबी अक्षर', 'Bookish') }]} />
          <Pills onSheet label={say('खाली जगह', 'Spacing')} value={draft.space} onChange={(space) => show({ ...draft, space })} items={[{ id: 'tight', label: say('कम जगह', 'Tight') }, { id: 'normal', label: say('खुली जगह', 'Roomy') }]} />
          <BigButton onClick={save}>{say('थीम सेव करें', 'Save theme')}</BigButton>
        </div>
      </BottomSheet>
    </section>
  );
};
