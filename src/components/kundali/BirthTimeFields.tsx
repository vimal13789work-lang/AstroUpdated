import React, { useEffect, useMemo, useState } from 'react';
import { clockShiftAtBirth } from '../../lib/cityTime';
import { clockToGhati, ghatiToClock } from '../../lib/ghatiPal';

const INPUT =
  'w-full min-h-[44px] px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface';
const LABEL = 'text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant';

const showDate = (d: string) => d.split('-').reverse().join('-');
const partHi = (h: number) => (h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात');
const showTime = (t: string, isEn: boolean) => {
  const [h, m] = t.split(':').map(Number);
  const s = `${h % 12 || 12}:${String(m).padStart(2, '0')}`;
  return isEn ? `${s} ${h < 12 ? 'AM' : 'PM'}` : `${partHi(h)} ${s} बजे`;
};

/** उस तारीख को वहाँ की घड़ी मानक समय से अलग थी तो बताएँ, ताकि कोई खुद घटाकर दोबारा न डाले */
const ClockShiftNote: React.FC<{ isEn: boolean; cityId: string; date: string; time: string }> = ({ isEn, cityId, date, time }) => {
  const shift = date ? clockShiftAtBirth(cityId, date, time || '12:00') : 0;
  if (Math.abs(shift) < 0.01) return null;
  const mins = Math.round(Math.abs(shift) * 60);
  const gapHi = mins === 60 ? 'एक घंटा' : `${mins} मिनट`;
  return (
    <span role="note" data-clock-shift={shift} className="text-xs font-medium text-amber-800 dark:text-amber-300">
      {isEn
        ? `Clocks there were ${mins} minutes ${shift > 0 ? 'ahead' : 'behind'} on that date. We adjust for it; enter the time as the clock showed it.`
        : `उस तारीख को वहाँ घड़ी ${gapHi} ${shift > 0 ? 'आगे' : 'पीछे'} थी। हिसाब हम कर लेंगे, आप वही समय डालें जो घड़ी में था।`}
    </span>
  );
};

/**
 * जन्म की तारीख और समय: घड़ी से, या पुरानी कुंडली में लिखे घटी-पल से।
 * बाहर हमेशा घड़ी वाली तारीख और समय ही जाता है, इसलिए आगे के सब इंजन वही रहते हैं।
 */
export const BirthTimeFields: React.FC<{
  isEn: boolean;
  cityId: string;
  date: string;
  time: string;
  onChange: (date: string, time: string) => void;
}> = ({ isEn, cityId, date, time, onChange }) => {
  const [byGhati, setByGhati] = useState(false);
  const [paperDate, setPaperDate] = useState('');
  const [ghati, setGhati] = useState('');
  const [pal, setPal] = useState('');
  const [vipal, setVipal] = useState('');
  const [from, setFrom] = useState<'sunrise' | 'sunset'>('sunrise');
  const [after, setAfter] = useState(false);

  const result = useMemo(
    () =>
      byGhati && paperDate && ghati !== '' && pal !== ''
        ? ghatiToClock({ cityId, dateStr: paperDate, ghati: Number(ghati), pal: Number(pal), vipal: Number(vipal || 0), from, dateIsAfterMidnight: after })
        : null,
    [byGhati, cityId, paperDate, ghati, pal, vipal, from, after]
  );

  // घटी-पल या शहर बदलते ही घड़ी का समय फिर से बने; अधूरा हो तो समय खाली, ताकि पुराना समय सेव न हो
  const outDate = result?.dateStr ?? '';
  const outTime = result?.timeStr ?? '';
  useEffect(() => {
    if (byGhati && (outDate !== date || outTime !== time)) onChange(outDate, outTime);
  }, [byGhati, outDate, outTime, date, time, onChange]);

  const openGhati = () => {
    if (byGhati) return;
    const g = date && time ? clockToGhati(cityId, date, time) : null;
    setPaperDate(date);
    setGhati(g ? String(g.ghati) : '');
    setPal(g ? String(g.pal) : '');
    setVipal('');
    setFrom('sunrise');
    setAfter(Boolean(g?.afterMidnight));
    setByGhati(true);
  };
  const openClock = () => {
    // अधूरा छोड़ा हो तो कम से कम तारीख बनी रहे
    if (byGhati && !result && paperDate) onChange(paperDate, '');
    setByGhati(false);
  };

  const tab = (active: boolean, label: string, onClick: () => void, id: string) => (
    <button
      type="button"
      role="tab"
      data-time-tab={id}
      aria-selected={active}
      onClick={onClick}
      className={`min-h-[44px] px-2 rounded-lg text-xs font-semibold transition-colors ${
        active
          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
      }`}
    >
      {label}
    </button>
  );
  const num = (label: string, value: string, set: (v: string) => void, required: boolean, id: string) => (
    <label className="flex flex-col gap-1 min-w-0">
      <span className={LABEL}>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={59}
        step={1}
        required={required}
        value={value}
        data-ghati-field={id}
        onChange={(e) => set(e.target.value)}
        className={INPUT}
      />
    </label>
  );

  return (
    <div className="sm:col-span-2 flex flex-col gap-3" data-birth-time>
      <div
        role="tablist"
        aria-label={isEn ? 'How is the birth time written?' : 'जन्म समय किस तरह लिखा है?'}
        className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant"
      >
        {tab(!byGhati, isEn ? 'Clock time' : 'घड़ी का समय', openClock, 'clock')}
        {tab(byGhati, isEn ? 'Ghati-Pal (old kundali)' : 'घटी-पल (पुरानी कुंडली)', openGhati, 'ghati')}
      </div>

      {!byGhati ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className={LABEL}>{isEn ? 'Birth Date *' : 'जन्म तिथि *'}</span>
            <input aria-label="Select date" type="date" value={date} onChange={(e) => onChange(e.target.value, time)} required className={INPUT} />
          </label>
          <label className="flex flex-col gap-1">
            <span className={LABEL}>{isEn ? 'Birth Time *' : 'जन्म समय *'}</span>
            <input aria-label="Select time" type="time" value={time} onChange={(e) => onChange(date, e.target.value)} required className={INPUT} />
          </label>
          <div className="sm:col-span-2 empty:hidden">
            <ClockShiftNote isEn={isEn} cityId={cityId} date={date} time={time} />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className={LABEL}>{isEn ? 'Date written on the paper *' : 'कागज़ पर लिखी जन्म तारीख *'}</span>
            <input aria-label="Date on paper" type="date" value={paperDate} onChange={(e) => setPaperDate(e.target.value)} required className={INPUT} />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {num(isEn ? 'Ghati (Ghadi) *' : 'घटी (घड़ी) *', ghati, setGhati, true, 'ghati')}
            {num(isEn ? 'Pal *' : 'पल *', pal, setPal, true, 'pal')}
            {num(isEn ? 'Vipal' : 'विपल', vipal, setVipal, false, 'vipal')}
          </div>
          <label className="flex flex-col gap-1">
            <span className={LABEL}>{isEn ? 'Counted from' : 'कब से गिना है'}</span>
            <select value={from} onChange={(e) => setFrom(e.target.value as 'sunrise' | 'sunset')} data-ghati-from className={INPUT}>
              <option value="sunrise">{isEn ? 'Sunrise (Ishtakaal, most common)' : 'सूर्योदय से (इष्टकाल, ज़्यादातर यही)'}</option>
              <option value="sunset">{isEn ? 'Sunset (night ghati)' : 'सूर्यास्त से (रात्रि गत घटी)'}</option>
            </select>
          </label>
          {(result?.crossesMidnight || after) && (
            <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer text-xs text-light-on-surface dark:text-dark-on-surface">
              <input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} className="w-5 h-5 shrink-0" data-ghati-after />
              <span>
                {isEn
                  ? 'The birth was after midnight and the paper already shows the next day’s date'
                  : 'जन्म आधी रात के बाद का है और कागज़ पर तारीख अगले दिन की ही लिखी है'}
              </span>
            </label>
          )}
          <p
            role="status"
            data-ghati-result={result ? `${result.dateStr} ${result.timeStr}` : ''}
            className="rounded-lg px-3 py-2 text-xs bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
          >
            {result ? (
              <>
                <strong className="block text-sm">
                  {isEn ? 'Clock time: ' : 'घड़ी का समय: '}
                  {showDate(result.dateStr)}, {showTime(result.timeStr, isEn)}
                </strong>
                {isEn
                  ? `Counted from ${from === 'sunrise' ? 'sunrise' : 'sunset'} on ${showDate(result.baseDateStr)} at ${showTime(result.baseTimeStr, true)}. The paper’s panchang may differ by a few minutes.`
                  : `उस जगह ${showDate(result.baseDateStr)} को ${from === 'sunrise' ? 'सूर्योदय' : 'सूर्यास्त'} ${showTime(result.baseTimeStr, false)} था, वहीं से गिना है। कागज़ वाले पंचांग से कुछ मिनट का फ़र्क हो सकता है।`}
                {clockShiftAtBirth(cityId, result.dateStr, result.timeStr) > 0 &&
                  (isEn ? ' (Clocks there were set ahead on that date; this is the clock’s time.)' : ' (उस तारीख को वहाँ घड़ी आगे की हुई थी, यह उसी घड़ी का समय है।)')}
              </>
            ) : isEn ? (
              'Enter ghati and pal (0 to 59). The birth city below must be right, because sunrise depends on it.'
            ) : (
              'घटी और पल भरें (0 से 59)। नीचे जन्म स्थान सही चुनें, क्योंकि सूर्योदय उसी से निकलता है।'
            )}
          </p>
        </div>
      )}
    </div>
  );
};
