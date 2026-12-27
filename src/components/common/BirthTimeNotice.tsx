import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { TIME_TRUST, type TimeTrust, birthOptions, dashaDoubt, timeEffect } from '../../lib/birthTimeTrust';
import { formatDigits } from '../../lib/numeralUtils';
import { RASHI_NAMES_EN, RASHI_NAMES_HI, RASHI_LORD_KEY, PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import { bhaveshFal } from '../../lib/bhavesh';

/** `kp`: केपी में कुछ मिनट से ही भाव बदलते हैं, इसलिए चेतावनी हमेशा और पहले */
export const BirthTimeNotice: React.FC<{ kind?: 'chart' | 'dasha' | 'kp' }> = ({ kind = 'chart' }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { profile, kundali, updateProfile } = useUserProfile();
  const isEn = languageMode === 'en';
  const say = (hi: string, en: string) => (isEn ? en : hi);
  const num = (v: string | number) => formatDigits(v, numeralStyle);
  const [open, setOpen] = useState(false);
  const trust = profile.isDefault ? null : profile.timeTrust ?? null;
  const effect = timeEffect(kundali, trust);
  const changes = effect.lagnaMayChange || effect.navamshaMayChange;
  const options = useMemo(() => (open && changes ? birthOptions(kundali, trust) : []), [open, changes, kundali, trust]);
  if (profile.isDefault) return null;

  const box = 'rounded-xl border px-4 py-3 text-base leading-snug';
  if (!trust)
    return (
      <section data-birth-time-ask className={`${box} border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface`}>
        <h2 className="font-bold">{say('आपका जन्म समय कितना पक्का है?', 'How sure is your birth time?')}</h2>
        {kind === 'kp' && <p className="mt-1">{say('केपी में 4 मिनट के फ़र्क से भी जवाब बदल सकता है।', 'In KP even a 4-minute difference can change the answer.')}</p>}
        <div className="mt-2 flex flex-col gap-1.5">
          {(Object.keys(TIME_TRUST) as TimeTrust[]).map((t) => (
            <button key={t} type="button" onClick={() => updateProfile({ timeTrust: t })} className="min-h-[48px] rounded-lg border border-current/25 px-3 text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current">
              {say(TIME_TRUST[t].hi, TIME_TRUST[t].en)}
            </button>
          ))}
        </div>
      </section>
    );

  const doubt = kind === 'dasha' ? dashaDoubt(kundali, trust) : null;
  const lines: string[] = [];
  if (kind === 'kp' && trust !== 'exact')
    lines.push(say('पहले यह पढ़ें: आपका जन्म समय पक्का नहीं है। केपी में 4 मिनट में ही भाव का उप-स्वामी बदल जाता है, इसलिए नीचे का जवाब पक्का नहीं माना जा सकता।', 'Read this first: your birth time is not certain. In KP the sub lord of a house can change within 4 minutes, so the answer below cannot be taken as firm.'));
  else if (doubt && trust !== 'exact')
    lines.push(
      doubt.nakshatraMayChange
        ? say('इतने फ़र्क में आपका जन्म नक्षत्र ही बदल सकता है, और तब दशा का पूरा क्रम बदल जाता है। समय पक्का करना ज़रूरी है।', 'With this much doubt your birth star itself may change, and then the whole dasha order changes. Please confirm the time.')
        : say(`जन्म समय के फ़र्क से यहाँ की हर तारीख ${num(doubt.days)} दिन तक आगे-पीछे हो सकती है।`, `Because of the birth-time doubt, every date here may be off by up to ${doubt.days} days.`),
    );
  if (effect.noteHi && kind !== 'kp') lines.push(say(effect.noteHi, effect.noteEn!));
  if (!lines.length) return null;

  return (
    <section role="note" data-birth-time-notice={kind} className={`${box} border-amber-600/50 bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100`}>
      {lines.map((l) => <p key={l} className="[&+p]:mt-1.5">{l}</p>)}
      {changes && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="mt-1 min-h-[48px] font-bold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current">
          {open ? say('बंद करें', 'Close') : say('दोनों नतीजे साथ देखें', 'See both results side by side')}
        </button>
      )}
      {open && (
        <div data-birth-options className="mt-1 grid grid-cols-2 gap-2">
          {options.map((o) => {
            const lord = RASHI_LORD_KEY[o.lagna] as keyof typeof PLANET_NAMES_HI;
            const row = bhaveshFal(o.kundali)[0];
            return (
              <div key={`${o.lagna}-${o.navamsha}`} className="rounded-lg border border-current/25 p-2.5">
                <strong className="block">{o.minutes === 0 ? say(`आपका समय ${num(o.time)}`, `Your time ${o.time}`) : say(`${num(Math.abs(o.minutes))} मिनट ${o.minutes < 0 ? 'पहले' : 'बाद'} (${num(o.time)})`, `${Math.abs(o.minutes)} min ${o.minutes < 0 ? 'earlier' : 'later'} (${o.time})`)}</strong>
                <span className="block">{say('लग्न', 'Lagna')}: {isEn ? RASHI_NAMES_EN[o.lagna] : RASHI_NAMES_HI[o.lagna]}</span>
                <span className="block">{say('नवांश लग्न', 'Navamsha Lagna')}: {isEn ? RASHI_NAMES_EN[o.navamsha] : RASHI_NAMES_HI[o.navamsha]}</span>
                {options.some((x) => x.lagna !== options[0].lagna) && row && (
                  <span className="mt-1 block text-[0.9375rem]">{say(`लग्न के स्वामी ${PLANET_NAMES_HI[lord]} भाव ${num(row.house)} में: ${row.hi ?? 'ग्रंथ एकमत नहीं।'}`, `Lagna lord ${PLANET_NAMES_EN[lord]} in house ${row.house}: ${row.en ?? 'the texts disagree.'}`)}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
