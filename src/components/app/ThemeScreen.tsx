import React from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useAppSettings, type TextScaleOption } from '../../context/AppSettingsContext';
import { LOOKS, type Look } from '../../themes';
import { ACCENT_PALETTES, triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { useKundaliTheme } from '../common/ThemeEngine';
import { Switch } from '../ui';
import { RashiEmblem } from '../gold/art';
import { ZodiacWheel } from '../look/parts';
import { ThemeMaker } from './ThemeMaker';
import { BackButton, Pills, SunArc, useSay } from './kit';

/** थीम का नमूना उसी के अपने रंगों में, चाहे अभी कोई और थीम चालू हो */
export const LookCard: React.FC<{ look: Look; on: boolean; onPick: () => void; className?: string }> = ({ look, on, onPick, className }) => {
  const { isEn, say } = useSay();
  const c = look.colors;
  const style = { '--app-card': c.card, '--app-sun': c.accent, '--app-sun-fg': c.onAccent, '--app-text': c.text, backgroundColor: c.page, borderColor: on ? c.accent : c.line, color: c.text, borderRadius: look.radius } as React.CSSProperties;
  return (
    <button type="button" data-palette={look.id} aria-pressed={on} onClick={onPick} style={style} className={cn('flex min-h-[104px] w-full items-center gap-3 border-2 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', className)}>
      <span className="w-20 shrink-0"><ZodiacWheel fill={3}>{null}</ZodiacWheel></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xl font-semibold leading-snug" style={look.heading === 'serif' ? { fontFamily: "'Tiro Devanagari Hindi'", fontWeight: 400 } : undefined}>{isEn ? look.en : look.hi}</span>
        <span className="block text-[0.9375rem] leading-snug" style={{ color: c.dim }}>{isEn ? look.noteEn : look.noteHi}</span>
        {on && <span className="mt-0.5 block text-[0.9375rem] font-semibold" style={{ color: c.accent }}>{say('अभी यही चालू है', 'In use now')}</span>}
      </span>
    </button>
  );
};

/** थीम: कुंडली के रंग, हाथ से चुने रंग, लाइट/डार्क, अक्षर। ऊपर का नमूना उसी पल बदलता है। */
export const ThemeScreen: React.FC<{ onBack: () => void; onAddBirth: () => void }> = ({ onBack, onAddBirth }) => {
  const { isEn, say } = useSay();
  const s = useAppSettings();
  const chart = useKundaliTheme();
  const auto = s.autoTheme && chart !== null;
  const light = s.followSystemTheme ? 'phone' : s.themeMode;

  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 pt-4 text-text">
      <header className="mb-3 flex items-center gap-1">
        <BackButton onClick={onBack} />
        <h1 className="text-[1.625rem] font-bold">{say('थीम', 'Theme')}</h1>
      </header>

      {!s.look && <div aria-hidden="true" className="mb-4 overflow-hidden rounded-2xl border border-line bg-tint">
        <div className="bg-ink px-5 pt-4 text-white">
          <SunArc from={360} to={1080} bad={[]} good={[{ start: 640, end: 760 }]} mark={690} badColor="#000" label="">
            <span className="text-3xl font-extrabold leading-tight">{say('नमस्ते', 'Hello')}</span>
          </SunArc>
        </div>
        <div className="flex gap-2 p-4">
          <span className="flex-1 rounded-xl bg-solid py-2.5 text-center font-bold text-solid-fg">{say('आज', 'Today')}</span>
          <span className="flex-1 rounded-xl bg-sun py-2.5 text-center font-bold text-sun-fg">{say('पूछें', 'Ask')}</span>
          <span className="flex-1 rounded-xl bg-sheet py-2.5 text-center font-bold text-text">{say('मैं', 'Me')}</span>
        </div>
      </div>}

      <div className="flex flex-col gap-4">
        {LOOKS.map((l) => <LookCard key={l.id} look={l} on={s.look?.id === l.id} onPick={() => { triggerHaptic('medium'); s.setAccentPalette(l.id); }} />)}
        <ThemeMaker />
        <section className="rounded-2xl border border-line bg-sheet p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{say('मेरी कुंडली के रंग', 'Colours from my chart')}</h2>
            <Switch checked={auto} disabled={!chart} onCheckedChange={(on) => s.setAutoTheme(on)} aria-label={say('मेरी कुंडली के रंग', 'Colours from my chart')} />
          </div>
          {chart ? (
            <>
              <div className="my-2.5 flex gap-2" aria-hidden="true">
                {chart.swatches.map((c) => <span key={c} className="h-9 w-9 rounded-full" style={{ backgroundColor: c }} />)}
              </div>
              <p className="text-base leading-snug">{isEn ? chart.reasonEn : chart.reasonHi}</p>
            </>
          ) : (
            <button type="button" onClick={onAddBirth} className="mt-2 min-h-[44px] rounded-xl bg-sun px-5 text-base font-bold text-sun-fg">
              {say('जन्म विवरण जोड़ें', 'Add birth details')}
            </button>
          )}
        </section>

        <button
          type="button"
          data-palette="gold"
          aria-pressed={s.goldLook}
          onClick={() => {
            triggerHaptic('medium');
            s.setAccentPalette('gold');
          }}
          className={cn('gold-sky flex min-h-[132px] items-center gap-4 rounded-2xl border-2 px-4 text-left text-[#F8F5EC] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', s.goldLook ? 'border-[#E8D49A]' : 'border-[#6E6040]')}
        >
          <RashiEmblem rashi={8} className="h-24 w-24 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-2xl font-semibold leading-snug">{say('स्वर्ण रात', 'Golden night')}</span>
            <span className="block text-base leading-snug text-[#D8D2C2]">{say('काला और सुनहरा, अपने अलग रूप में। हमेशा रात वाला रंग।', 'Black and gold with its own look. Always dark.')}</span>
            {s.goldLook && <span className="mt-1 block text-base font-bold text-[#E8D49A]">{say('अभी यही चालू है', 'In use now')}</span>}
          </span>
        </button>

        <section className="rounded-2xl border border-line bg-sheet p-4">
          <h2 className="mb-3 text-xl font-bold">{say('या खुद चुनें', 'Or choose one')}</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {ACCENT_PALETTES.filter((p) => p.id !== 'gold' && !LOOKS.some((l) => l.id === p.id)).map((p) => {
              const on = !auto && s.accentPalette === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  data-palette={p.id}
                  aria-pressed={on}
                  onClick={() => {
                    triggerHaptic('light');
                    s.setAccentPalette(p.id);
                  }}
                  className={cn('flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-xl border-[3px] px-1 text-center text-base font-semibold leading-tight', on ? 'border-solid' : 'border-transparent bg-tint')}
                >
                  <span className="relative h-10 w-10 overflow-hidden rounded-full" style={{ backgroundColor: p.swatchLight }} aria-hidden="true">
                    <span className="absolute inset-y-0 right-0 w-1/2" style={{ backgroundColor: p.swatchDark }} />
                    {on && <Check className="absolute inset-0 m-auto h-6 w-6 text-white drop-shadow-[0_0_3px_rgba(0,0,0,0.9)]" />}
                  </span>
                  {isEn ? p.labelEn : p.labelHi}
                </button>
              );
            })}
          </div>
        </section>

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
