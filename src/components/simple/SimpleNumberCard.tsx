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

/** आज की तारीख के सारे अंकों का जोड़, 1 से 9 तक */
const dateNumber = (d: Date): number => {
  const sum = `${d.getDate()}${d.getMonth() + 1}${d.getFullYear()}`.split('').reduce((a, c) => a + Number(c), 0);
  return ((sum - 1) % 9) + 1;
};

/** आज का अंक और रंग: जन्म तारीख और आज की तारीख से, हर दिन बदलता है */
export const SimpleNumberCard: React.FC<{ today: Date }> = ({ today }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { profile } = useUserProfile();
  const isEn = languageMode === 'en';
  const [typed, setTyped] = useState(loadTypedDob);
  const dob = profile.isDefault ? typed : profile.birthDateStr;

  const data = useMemo(() => {
    // जन्म तारीख न हो तो भी डिब्बा दिखे: आज की तारीख का अंक, जो सबके लिए एक है
    if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(dob)) return { mulank: null, bhagyank: null, dayNumber: dateNumber(today) };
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
      <div className="flex items-stretch gap-3">
        <div
          data-day-color
          className="shrink-0 w-[92px] min-h-[76px] flex flex-col items-center justify-center rounded-lg border border-black/20 dark:border-white/30 py-2 px-1 text-center"
          style={{ backgroundColor: DAY_NUMBER_COLOR[data.dayNumber].hex, color: DAY_NUMBER_COLOR[data.dayNumber].ink }}
        >
          <span className="text-4xl font-bold leading-none tabular-nums">{formatDigits(data.dayNumber, numeralStyle)}</span>
          <span className="mt-1 text-sm font-bold leading-tight">{DAY_NUMBER_COLOR[data.dayNumber].name[isEn ? 1 : 0]}</span>
        </div>
        <p data-day-result className="flex-1 min-w-0 self-center text-[0.9375rem] leading-relaxed text-foreground">
          {formatDigits(EASY_DAY_NUMBER[data.dayNumber][isEn ? 1 : 0], numeralStyle)}
        </p>
      </div>
      <p className="text-xs leading-snug text-foreground/80">
        {data.mulank === null || data.bhagyank === null
          ? isEn
            ? 'This is the number of today’s date, the same for everyone. Add your birth date to see your own.'
            : 'यह आज की तारीख का अंक है, जो सबके लिए एक है। अपना अंक देखने के लिए जन्म तारीख डालें।'
          : formatDigits(
              isEn
                ? `Birth number ${data.mulank} · Destiny number ${data.bhagyank}`
                : `आपका मूलांक ${data.mulank} · भाग्यांक ${data.bhagyank}`,
              numeralStyle,
            )}
      </p>
    </section>
  );
};
