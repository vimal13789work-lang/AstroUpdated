import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { WHY, type BookView, type Pair, type WhyId, type WhyRule } from '../../lib/why';

/** किताबों के अलग मत, नाम से, साथ-साथ */
export const TwoViews: React.FC<{ views: readonly BookView[]; title?: Pair }> = ({ views, title }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const l = languageMode === 'en' ? 1 : 0;
  const num = (v: string) => formatDigits(v, numeralStyle);
  return (
    <div data-two-views className="flex flex-col gap-1.5">
      <strong>{title ? title[l] : ['यहाँ किताबें अलग बोलती हैं', 'Here the books differ'][l]}</strong>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {views.map((v) => (
          <li key={v.by[1]} className={`rounded-lg border p-2.5 ${v.used ? 'border-current/60' : 'border-dashed border-current/35'}`}>
            <span className="block font-semibold">{num(v.by[l])}</span>
            <span className="block">{num(v.says[l])}</span>
            {v.used && <span className="block text-[0.875rem] opacity-80">{['ऐप यही मानता है', 'The app follows this'][l]}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

/** हर नतीजे के नीचे "क्यों?": नियम, आपकी कुंडली की स्थिति और किताब */
export const Why: React.FC<{ of: WhyId | WhyRule; chart?: string | null; className?: string }> = ({ of, chart, className = '' }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const l = languageMode === 'en' ? 1 : 0;
  const num = (v: string) => formatDigits(v, numeralStyle);
  const [open, setOpen] = useState(false);
  const w: WhyRule = typeof of === 'string' ? WHY[of] : of;
  return (
    <div data-why className={`text-base leading-snug text-light-on-surface dark:text-dark-on-surface ${className}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="min-h-[48px] rounded-full border border-light-outline-variant px-4 font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current dark:border-dark-outline-variant">
        {['क्यों?', 'Why?'][l]}
      </button>
      {open && (
        <dl className="mt-2 flex flex-col gap-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3.5 dark:border-dark-outline-variant dark:bg-dark-surface-container">
          <div><dt className="font-bold">{['नियम', 'Rule'][l]}</dt><dd>{num(w.rule[l])}</dd></div>
          {chart && <div><dt className="font-bold">{['आपके यहाँ', 'In your case'][l]}</dt><dd>{num(chart)}</dd></div>}
          <div><dt className="font-bold">{['किताब', 'Book'][l]}</dt><dd>{num(w.book[l])}</dd></div>
          {w.views && <TwoViews views={w.views} />}
        </dl>
      )}
    </div>
  );
};
