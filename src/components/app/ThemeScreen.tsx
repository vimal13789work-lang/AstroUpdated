import React from 'react';
import { Check, Monitor, Moon, Pipette, Sun } from 'lucide-react';
import { useAppSettings, type TextScaleOption } from '../../context/AppSettingsContext';
import { LOOKS, type Look } from '../../themes';
import { COLORS } from '../../themes/colors';
import { choicesOf, idOf, lookVars, paint, type Choices } from '../../themes/looks';
import { chartTones } from '../../lib/kundaliTheme';
import { ACCENT_PALETTES, triggerHaptic, type AccentPaletteId } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useKundaliTheme } from '../common/ThemeEngine';
import { Switch } from '../ui';
import { ThemeSketch } from './ThemeSketch';
import { ThemeMaker } from './ThemeMaker';
import { BackButton, Pills, useSay } from './kit';

/** थीम का नमूना उसी के अपने रंगों में, चाहे अभी कोई और थीम चालू हो */
export const LookCard: React.FC<{ look: Look; on: boolean; onPick: () => void; className?: string }> = ({ look, on, onPick, className }) => {
  const { isEn, say } = useSay();
  const c = look.colors;
  const style = { '--app-card': c.card, '--app-sun': c.accent, '--app-sun-fg': c.onAccent, '--app-text': c.text, '--app-line': c.line, '--story-1': lookVars(look, false)['--story-1'], backgroundColor: c.page, borderColor: on ? c.accent : c.line, color: c.text, borderRadius: look.radius } as React.CSSProperties;
  return (
    <button type="button" data-theme-card={look.base ?? look.id} aria-pressed={on} onClick={onPick} style={style} className={cn('flex min-h-[104px] w-full items-center gap-3 border-2 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', className)}>
      <ThemeSketch id={look.base ?? look.id} className="h-[92px] w-[52px] shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-semibold leading-snug" style={look.heading === 'serif' ? { fontFamily: "'Tiro Devanagari Hindi'", fontWeight: 400 } : undefined}>{isEn ? look.en : look.hi}</span>
        <span className="block text-[0.9375rem] leading-snug" style={{ color: c.dim }}>{isEn ? look.noteEn : look.noteHi}</span>
        {on && <span className="mt-0.5 block text-[0.9375rem] font-semibold" style={{ color: c.accent }}>{say('अभी यही चालू है', 'In use now')}</span>}
      </span>
    </button>
  );
};

const OLD_COLORS = ACCENT_PALETTES.filter((p) => p.id !== 'gold' && !LOOKS.some((l) => l.id === p.id));

/** थीम = पन्नों का ढाँचा; रंग अलग से, हर थीम पर। दोनों का मेल याद रहता है। */
export const ThemeScreen: React.FC<{ onBack: () => void; onAddBirth: () => void }> = ({ onBack, onAddBirth }) => {
  const { isEn, say } = useSay();
  const s = useAppSettings();
  const chart = useKundaliTheme();
  const tones = chart ? chartTones(chart) : null;
  const light = s.followSystemTheme ? 'phone' : s.themeMode;
  const look = s.look;
  /** अभी का रंग, थीम बदलने पर साथ जाता है */
  const color = look ? look.color ?? 'own' : s.autoTheme ? 'kundali' : s.goldLook ? 'own' : s.accentPalette === 'classic' ? 'own' : s.accentPalette;
  const change = (patch: Partial<Choices>) => { triggerHaptic('light'); if (look) s.setAccentPalette(idOf({ ...choicesOf(look), ...patch })); };
  const pickLook = (l: (typeof LOOKS)[number]) => { triggerHaptic('medium'); s.setAccentPalette(idOf({ ...choicesOf(l), color })); };
  const pickOld = () => {
    triggerHaptic('medium');
    s.setAccentPalette(OLD_COLORS.some((p) => p.id === color) ? (color as AccentPaletteId) : 'classic');
    if (color === 'kundali') s.setAutoTheme(true);
  };
  const pickColor = (id: string) => {
    if (look) return change({ color: id });
    triggerHaptic('light');
    if (id === 'kundali') s.setAutoTheme(true);
    else s.setAccentPalette(id as AccentPaletteId);
  };
  const old = !look && !s.goldLook;
  const swatches = look
    ? [{ id: 'own', name: say('थीम का अपना', "Theme's own"), a: LOOKS.find((l) => l.id === (look.base ?? look.id))!.colors.page, b: LOOKS.find((l) => l.id === (look.base ?? look.id))!.colors.accent }, ...COLORS.filter((c) => c.id !== (look.base ?? look.id)).map((c) => { const p = paint({ ...look, color: c.id }, null).colors; return { id: c.id, name: isEn ? c.en : c.hi, a: p.raised, b: p.accent }; })]
    : OLD_COLORS.map((p) => ({ id: p.id as string, name: isEn ? p.labelEn : p.labelHi, a: p.swatchLight, b: p.swatchDark }));
  const now = old && color === 'own' ? 'classic' : color;
  const cards: { id: string; name: string; note: string; on: boolean; pick: () => void; style?: React.CSSProperties; className?: string; ink?: string }[] = [
    ...LOOKS.map((l) => {
      const p = paint({ ...l, color }, tones);
      const on = (look?.base ?? look?.id) === l.id;
      return { id: l.id, name: isEn ? l.en : l.hi, note: isEn ? l.noteEn : l.noteHi, on, pick: () => pickLook(l), style: { '--app-card': p.colors.card, '--app-sun': p.colors.accent, '--story-1': lookVars(p, false)['--story-1'], backgroundColor: p.colors.page, borderColor: on ? p.colors.accent : p.colors.line, color: p.colors.text } as React.CSSProperties };
    }),
    { id: 'gold', name: say('स्वर्ण रात', 'Golden night'), note: say('सोने की नक़्क़ाशी, बीच में उठा हुआ टैब। रंग हमेशा सुनहरा।', 'Gold ornaments and a raised middle tab. Always golden.'), on: s.goldLook, pick: () => { triggerHaptic('medium'); s.setAccentPalette('gold'); }, className: cn('gold-sky text-[#F8F5EC]', s.goldLook ? 'border-[#E8D49A]' : 'border-[#6E6040]'), ink: '#E8D49A' },
    { id: 'classic', name: say('सादी', 'Classic'), note: say('सूरज का रास्ता और रंगीन पंक्तियाँ। दिन और रात, दोनों रोशनी में।', "The sun's path and coloured rows. In light or dark."), on: old, pick: pickOld, className: cn('bg-sheet', old ? 'border-solid' : 'border-line') },
  ];
  const current = cards.find((c) => c.on) ?? cards[0];

  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 pt-4 text-text">
      <header className="mb-3 flex items-center gap-1">
        <BackButton onClick={onBack} />
        <h1 className="text-[1.625rem] font-bold">{say('थीम और रंग', 'Theme and colour')}</h1>
      </header>

      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-2.5">
          <div><h2 className="text-xl font-bold">{say('थीम', 'Theme')}</h2><p className="text-base leading-snug text-dim">{say('पन्ने कैसे दिखें, क्या कहाँ रहे', 'How pages are laid out')}</p></div>
          <div className="grid grid-cols-3 gap-2">
            {cards.map((c) => (
              <button key={c.id} type="button" data-theme-card={c.id} aria-pressed={c.on} onClick={c.pick} style={c.style} className={cn('flex min-w-0 flex-col items-center gap-1.5 rounded-xl border-2 px-1 pb-2 pt-2.5 text-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', c.className)}>
                <span style={c.ink ? { color: c.ink } : undefined}><ThemeSketch id={c.id} className="h-[106px] w-[60px]" /></span>
                <strong className="flex min-h-[2.4em] items-center text-[0.9375rem] font-semibold leading-tight">{c.name}</strong>
              </button>
            ))}
          </div>
          <p role="status" className="text-base leading-snug"><strong className="font-semibold">{current.name}:</strong> {current.note}</p>
        </section>

        {!s.goldLook && <section data-colors className="flex flex-col gap-3 rounded-2xl border border-line bg-sheet p-4">
          <div><h2 className="text-xl font-bold">{say('रंग', 'Colour')}</h2><p className="text-base leading-snug text-dim">{say('थीम वही रहेगी, सिर्फ़ रंग बदलेगा', 'Only the colour changes, not the theme')}</p></div>
          {chart ? (
            <button type="button" data-color="kundali" aria-pressed={now === 'kundali'} onClick={() => pickColor('kundali')} className={cn('rounded-xl border-2 bg-tint p-3 text-left', now === 'kundali' ? 'border-solid' : 'border-transparent')}>
              <span className="flex items-center gap-3"><span className="flex -space-x-2" aria-hidden="true">{chart.swatches.map((c) => <span key={c} className="h-8 w-8 rounded-full border-2 border-sheet" style={{ backgroundColor: c }} />)}</span><strong className="flex-1 text-lg font-semibold leading-snug">{say('मेरी कुंडली के रंग', 'Colours from my chart')}</strong>{now === 'kundali' && <Check className="h-6 w-6" aria-hidden="true" />}</span>
              <span className="mt-1.5 block text-[0.9375rem] leading-snug">{isEn ? chart.reasonEn : chart.reasonHi}</span>
            </button>
          ) : (
            <button type="button" onClick={onAddBirth} className="min-h-[48px] rounded-xl bg-tint px-3 text-left text-base font-semibold">{say('कुंडली के रंग चाहिए? जन्म विवरण जोड़ें', 'Want colours from your chart? Add birth details')}</button>
          )}
          <div className="grid grid-cols-3 gap-2">
            {swatches.map((c) => (
              <button key={c.id} type="button" data-color={c.id} aria-pressed={now === c.id} onClick={() => pickColor(c.id)} className={cn('flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 bg-tint px-1 text-center text-[0.9375rem] font-medium leading-tight', now === c.id ? 'border-solid' : 'border-transparent')}>
                <span className="relative h-9 w-9 overflow-hidden rounded-full border border-line" style={{ backgroundColor: c.a }} aria-hidden="true"><span className="absolute inset-y-0 right-0 w-1/2" style={{ backgroundColor: c.b }} />{now === c.id && <Check className="absolute inset-0 m-auto h-5 w-5 text-white drop-shadow-[0_0_3px_rgba(0,0,0,0.9)]" />}</span>
                {c.name}
              </button>
            ))}
          </div>
          {look && (
            <label className={cn('relative flex min-h-[48px] items-center gap-3 rounded-xl border-2 bg-tint px-3 text-base font-medium', color.startsWith('#') ? 'border-solid' : 'border-transparent')}>
              <Pipette className="h-5 w-5" aria-hidden="true" /><span className="flex-1">{say('अपनी पसंद का कोई भी रंग', 'Any colour you like')}</span>
              <span className="h-7 w-7 rounded-full border border-line" style={{ background: color.startsWith('#') ? color : 'conic-gradient(red,yellow,lime,cyan,blue,magenta,red)' }} aria-hidden="true" />
              <input type="color" value={color.startsWith('#') ? color : '#F08A45'} onChange={(e) => change({ color: e.target.value.toUpperCase() })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          )}
        </section>}

        {look && <ThemeMaker look={look} change={change} />}

        {!s.goldLook && !s.look && <section className="rounded-2xl border border-line bg-sheet p-4">
          <h2 className="mb-3 text-xl font-bold">{say('रोशनी', 'Brightness')}</h2>
          <div role="group" aria-label={say('रोशनी', 'Brightness')} className="grid grid-cols-3 gap-2">
            {([['light', Sun, 'दिन', 'Light'], ['dark', Moon, 'रात', 'Dark'], ['phone', Monitor, 'फ़ोन जैसी', 'As phone']] as const).map(([id, Icon, hi, en]) => (
              <button
                key={id}
                type="button"
                data-light={id}
                aria-pressed={light === id}
                onClick={() => (id === 'phone' ? s.setFollowSystemTheme(true) : s.setThemeMode(id))}
                className={cn('flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl text-base font-semibold', light === id ? 'bg-solid text-solid-fg' : 'bg-tint text-text')}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {say(hi, en)}
              </button>
            ))}
          </div>
        </section>}

        <section className="rounded-2xl border border-line bg-sheet p-4">
          <h2 className="mb-3 text-xl font-bold">{say('अक्षर का आकार', 'Text size')}</h2>
            <Pills<TextScaleOption>
              onSheet
              label={say('अक्षर का आकार', 'Text size')}
              value={s.textScale}
              onChange={s.setTextScale}
              items={[{ id: '100', label: say('सामान्य', 'Normal') }, { id: '112.5', label: say('बड़ा', 'Large') }, { id: '125', label: say('बहुत बड़ा', 'Largest') }]}
            />
          <label className="mt-3 flex min-h-[44px] items-center justify-between gap-3 text-lg font-semibold">
            {say('ज़्यादा साफ़ रंग', 'High contrast')}
            <Switch checked={s.highContrast} onCheckedChange={s.toggleHighContrast} aria-label={say('ज़्यादा साफ़ रंग', 'High contrast')} />
          </label>
          <label className="flex min-h-[44px] items-center justify-between gap-3 text-lg font-semibold">
            {say('कम एनीमेशन', 'Less motion')}
            <Switch checked={s.reducedMotion} onCheckedChange={s.toggleReducedMotion} aria-label={say('कम एनीमेशन', 'Less motion')} />
          </label>
        </section>
      </div>
    </div>
  );
};
