import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { AppLanguageMode } from '../../lib/i18n';
import { PLANET_NAMES_EN } from '../../lib/jyotishCore';
import { formatDigits } from '../../lib/numeralUtils';
import type { DashaPlanetMeta, VimshottariResult } from '../../lib/vimshottariDasha';

interface D3DashaCollapsibleTreeProps {
  dasha: VimshottariResult;
  languageMode: AppLanguageMode;
}

/** दशा वृक्ष: आपकी असली महादशाएँ, चालू महादशा की अंतर्दशाएँ और चालू अंतर्दशा की प्रत्यंतर्दशाएँ */
export const D3DashaCollapsibleTree: React.FC<D3DashaCollapsibleTreeProps> = ({ dasha, languageMode }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string) => formatDigits(v, numeralStyle);
  const name = (p: DashaPlanetMeta) => (isEn ? PLANET_NAMES_EN[p.key] : p.nameHi);
  const span = (a: Date, b: Date) => {
    const f = (d: Date) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    return fmt(`${f(a)} ${isEn ? 'to' : 'से'} ${f(b)}`);
  };
  const row = (label: string, dates: string, active: boolean) => (
    <span
      className={`inline-flex flex-wrap items-center gap-x-2 rounded-lg border px-2.5 py-1.5 text-sm ${
        active
          ? 'border-theme-600 bg-theme-500/15 font-bold text-foreground'
          : 'border-border bg-card font-medium text-foreground'
      }`}
    >
      {label}
      <span className="text-xs font-normal tabular-nums text-foreground/75">{dates}</span>
      {active && <span className="rounded bg-yellow-400 px-1 text-xs font-extrabold text-black">{isEn ? 'now' : 'अभी'}</span>}
    </span>
  );
  const branch = 'ml-3 mt-1.5 space-y-1.5 border-l-2 border-border pl-4';

  return (
    <div data-dasha-tree className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm space-y-3">
      <div>
        <h3 className="font-headline font-bold text-base text-foreground">{isEn ? 'Your dasha tree' : 'आपका दशा वृक्ष'}</h3>
        <p className="text-xs text-foreground/75">
          {isEn
            ? 'Mahadasha, then antardasha, then pratyantar. The highlighted path is running now.'
            : 'महादशा, उसके अंदर अंतर्दशा, उसके अंदर प्रत्यंतर। रंगी हुई शाखा अभी चल रही है।'}
        </p>
      </div>
      <ul className="space-y-1.5">
        {dasha.mahadashas.map((m) => (
          <li key={`${m.planet.key}-${m.startDate.getTime()}`}>
            {row(`${name(m.planet)} ${isEn ? 'Mahadasha' : 'महादशा'}`, span(m.startDate, m.endDate), m.isActive)}
            {m.isActive && (
              <ul className={branch}>
                {m.antardashas.map((a) => (
                  <li key={`${a.planet.key}-${a.startDate.getTime()}`}>
                    {row(`${name(a.planet)} ${isEn ? 'Antardasha' : 'अंतर्दशा'}`, span(a.startDate, a.endDate), a.isActive)}
                    {a.isActive && (
                      <ul className={branch}>
                        {dasha.activePratyantardashas.map((p) => (
                          <li key={`${p.planet.key}-${p.startDate.getTime()}`}>
                            {row(`${name(p.planet)} ${isEn ? 'Pratyantar' : 'प्रत्यंतर'}`, span(p.startDate, p.endDate), p.isActive)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
