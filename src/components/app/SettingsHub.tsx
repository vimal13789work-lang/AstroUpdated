import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { CityLocation } from '../../data/indianCities';
import { UNVERIFIED_FEATURES } from '../../data/unverifiedFeatures';
import { LANGUAGE_MODE_META, type AppLanguageMode } from '../../lib/i18n';
import { ACCENT_PALETTES } from '../../lib/uxEnhancements';
import type { SettingsSubViewId } from '../../lib/appRouter';
import { openPlus } from '../../lib/plus';
import { cn } from '../../lib/utils';
import { KundaliAddModal } from '../kundali/KundaliAddModal';
import { CitySheet } from './CitySheet';
import { setSwipeOn, useSwipeOn } from '../../lib/gesturePrefs';
import { Switch } from '../ui';
import { BackButton, BigButton, BottomSheet, Row, useSay } from './kit';

export interface SettingsHubProps {
  mode: 'simple' | 'pro';
  onMode: (mode: 'simple' | 'pro') => void;
  onBack: () => void;
  city: CityLocation;
  onCity: (city: CityLocation) => void;
  onOpen: (view: SettingsSubViewId) => void;
  onOpenUnverified: () => void;
  /** सिर्फ़ प्रो में: शेयर कार्ड, व्हाट्सऐप, शब्दकोश... */
  extra?: { label: string; onClick: () => void }[];
}

/** सेटिंग का पहला पन्ना, दोनों मोड में एक ही */
export const SettingsHub: React.FC<SettingsHubProps> = ({ mode, onMode, onBack, city, onCity, onOpen, onOpenUnverified, extra = [] }) => {
  const { isEn, say, num } = useSay();
  const { languageMode, setLanguageMode, accentPalette, autoTheme, look } = useAppSettings();
  const { profile, savedProfiles, activeProfileId, selectFamilyProfile } = useUserProfile();
  const [sheet, setSheet] = useState<'city' | 'language' | 'people' | null>(null);
  const [birthForm, setBirthForm] = useState<'single' | 'edit' | null>(null);
  const close = () => setSheet(null);
  const swipe = useSwipeOn();

  const palette = ACCENT_PALETTES.find((p) => p.id === accentPalette);
  const themeName = look ? (isEn ? look.en : look.hi) : accentPalette === 'gold' && !autoTheme ? say('स्वर्ण रात', 'Golden night') : autoTheme && !profile.isDefault ? say('कुंडली से', 'From chart') : isEn ? palette?.labelEn : palette?.labelHi;
  const modes = [
    { id: 'simple', title: say('सरल', 'Simple'), text: say('सिर्फ़ आख़िरी नतीजा।', 'Only the final result.') },
    { id: 'pro', title: say('प्रो', 'Pro'), text: say('नतीजा, वजह और ग्रंथ। सारी विद्याएँ।', 'Result, reason and source. Every vidya.') },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-[640px] px-5 pb-8 pt-4 text-text">
      <header className="mb-3 flex items-center gap-1">
        <BackButton onClick={onBack} />
        <h1 className="text-[1.625rem] font-bold">{say('सेटिंग', 'Settings')}</h1>
      </header>

      <div role="group" aria-label={say('मोड', 'Mode')} className="mb-4 grid grid-cols-2 gap-2.5">
        {modes.map((m) => {
          const on = m.id === mode;
          return (
            <button key={m.id} type="button" data-mode={m.id} aria-pressed={on} onClick={() => onMode(m.id)} className={cn('flex min-h-[132px] flex-col items-start justify-start rounded-2xl border p-[18px] text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun', on ? 'border-solid bg-solid text-solid-fg' : 'border-line bg-sheet text-text')}>
              <span className="block text-[1.625rem] font-extrabold leading-tight">{m.title}</span>
              <span className="mt-1 block text-lg leading-snug">{m.text}</span>
              {on && <span className="mt-2 block text-base font-bold">{say('अभी यही चालू है', 'In use now')}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-sheet px-5 py-1.5">
        <Row label={say('थीम', 'Theme')} value={themeName} onClick={() => onOpen('theme')} />
        <label data-swipe-setting className="flex min-h-[54px] items-center justify-between gap-3 text-lg font-semibold leading-snug">
          {say('स्वाइप से टैब बदलें', 'Swipe to change tabs')}
          <Switch checked={swipe} onCheckedChange={setSwipeOn} aria-label={say('स्वाइप से टैब बदलें', 'Swipe to change tabs')} />
        </label>
        <Row label={say('भाषा', 'Language')} value={LANGUAGE_MODE_META[languageMode].nativeLabel} onClick={() => setSheet('language')} />
        <Row label={say('शहर', 'City')} value={isEn ? city.nameEn ?? city.nameHi : city.nameHi} onClick={() => setSheet('city')} />
        <Row label={say('कुंडलियाँ', 'Charts')} value={profile.isDefault ? say('जोड़ें', 'Add') : profile.name} onClick={() => setSheet('people')} />
        <Row label={say('समय की सूचना', 'Time alerts')} onClick={() => openPlus('alerts')} />
        <Row label={say('बैकअप और ऑफ़लाइन', 'Backup and offline')} onClick={() => onOpen('data-pwa')} />
        <Row label={say('गणना और बाकी सेटिंग', 'Calculation and more')} onClick={() => onOpen('general')} />
        <Row label={say('अनवेरिफ़ाइड फीचर्स', 'Unverified features')} value={num(UNVERIFIED_FEATURES.filter((x) => !x.approved).length)} onClick={onOpenUnverified} />
      </div>

      {extra.length > 0 && (
        <div className="mt-4 flex flex-col divide-y divide-line rounded-2xl border border-line bg-sheet px-5 py-1.5">
          {extra.map((x) => <Row key={x.label} label={x.label} onClick={x.onClick} />)}
        </div>
      )}

      <CitySheet open={sheet === 'city'} onClose={close} city={city} onPick={onCity} />

      <BottomSheet open={sheet === 'language'} onClose={close} title={say('भाषा', 'Language')}>
        {(['hi', 'hinglish', 'en'] as AppLanguageMode[]).map((id) => (
          <BigButton key={id} look={languageMode === id ? 'solid' : 'soft'} aria-pressed={languageMode === id} onClick={() => { setLanguageMode(id); close(); }}>
            {LANGUAGE_MODE_META[id].nativeLabel}
          </BigButton>
        ))}
      </BottomSheet>

      <BottomSheet open={sheet === 'people'} onClose={close} title={say('किसकी कुंडली?', 'Whose chart?')}>
        {savedProfiles.map((p) => (
          <BigButton key={p.id} look={p.id === activeProfileId ? 'solid' : 'soft'} aria-pressed={p.id === activeProfileId} onClick={() => { selectFamilyProfile(p.id); close(); }}>
            {p.name || p.relationHi}
          </BigButton>
        ))}
        <BigButton look="sun" onClick={() => { close(); setBirthForm(profile.isDefault ? 'single' : 'edit'); }}>
          {profile.isDefault ? say('जन्म विवरण जोड़ें', 'Add birth details') : say('बदलें या नया जोड़ें', 'Edit or add new')}
        </BigButton>
      </BottomSheet>

      {birthForm && <KundaliAddModal isOpen initialMode={birthForm} languageMode={languageMode} onClose={() => setBirthForm(null)} hideMatchmaking={mode === 'simple'} />}
    </div>
  );
};
