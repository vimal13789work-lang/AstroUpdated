import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { DAY_NUMBER_COLOR, EASY_DAY_NUMBER, calculateGanitiyaNumerology, calculatePersonalCycle } from '../../lib/bhavishyaVidyaEngine';
import { formatDigits } from '../../lib/numeralUtils';

const STORAGE_SIMPLE_DOB_KEY = 'astropi_simple_dob_v1';

const loadTypedDob = (): string => {
  try {
    return localStorage.getItem(STORAGE_SIMPLE_DOB_KEY) ?? '';
  } catch {
    return '';
  }
};

const ROWS = [
  { key: 'day', hi: 'आज का हाल', en: 'Your day', tone: 'text-emerald-700 dark:text-emerald-300' },
  { key: 'care', hi: 'किससे संभलें', en: 'Be careful', tone: 'text-rose-700 dark:text-rose-300' },
  { key: 'advice', hi: 'क्या करें', en: 'What to do', tone: 'text-amber-800 dark:text-amber-300' },
] as const;

/** आज का अंक और रंग: जन्म तारीख और आज की तारीख से, हर दिन बदलता है */
export const SimpleNumberCard: React.FC<{ today: Date }> = ({ today }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { profile } = useUserProfile();
  const isEn = languageMode === 'en';
  const [typed, setTyped] = useState(loadTypedDob);
  const dob = profile.isDefault ? typed : profile.birthDateStr;

  const data = useMemo(() => {
    if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(dob)) return null;
    const num = calculateGanitiyaNumerology(dob, '', today.getFullYear());
    return { mulank: num.mulank, bhagyank: num.bhagyank, dayNumber: calculatePersonalCycle(dob, today).personalDay };
  }, [dob, today]);

  const onType = (value: string) => {
    setTyped(value);
    try {
      localStorage.setItem(STORAGE_SIMPLE_DOB_KEY, value);
    } catch {
      // ignore
    }
  };

  return (
    <section data-simple-number className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 min-h-[36px]">
        <h2 className="text-base font-bold text-foreground whitespace-nowrap">{isEn ? 'Number and colour for today' : 'आज का अंक और रंग'}</h2>
        {profile.isDefault && (
          <label className="flex items-center gap-2 text-xs font-semibold text-foreground/75">
            <span className="whitespace-nowrap">{isEn ? 'Birth date' : 'जन्म तारीख'}</span>
            <input
              type="date"
              value={typed}
              min="1900-01-01"
              onChange={(e) => onType(e.target.value)}
              className="min-w-0 h-11 px-2 rounded-lg border border-border bg-background text-sm text-foreground"
            />
          </label>
        )}
      </div>
      {data && (
        <div className="flex gap-3">
          <div className="shrink-0 w-[92px] flex flex-col gap-1.5">
            <div
              data-day-color
              className="flex-1 min-h-[76px] flex flex-col items-center justify-center rounded-lg border border-black/20 dark:border-white/30 py-2 px-1 text-center"
              style={{ backgroundColor: DAY_NUMBER_COLOR[data.dayNumber].hex, color: DAY_NUMBER_COLOR[data.dayNumber].ink }}
            >
              <span className="text-4xl font-bold leading-none tabular-nums">{formatDigits(data.dayNumber, numeralStyle)}</span>
              <span className="mt-1 text-sm font-bold leading-tight">{DAY_NUMBER_COLOR[data.dayNumber].name[isEn ? 1 : 0]}</span>
            </div>
            <p className="text-xs leading-snug text-center text-foreground/80">
              {isEn ? 'Birth' : 'मूलांक'} <b>{formatDigits(data.mulank, numeralStyle)}</b>
              <br />
              {isEn ? 'Destiny' : 'भाग्यांक'} <b>{formatDigits(data.bhagyank, numeralStyle)}</b>
            </p>
          </div>
          <ul className="flex-1 min-w-0 flex flex-col divide-y divide-border">
            {ROWS.map((r) => (
              <li key={r.key} className="py-1.5 first:pt-0 last:pb-0 text-sm leading-snug">
                <span className={`font-bold ${r.tone}`}>{isEn ? r.en : r.hi}: </span>
                <span className="text-foreground">{EASY_DAY_NUMBER[data.dayNumber][r.key][isEn ? 1 : 0]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
