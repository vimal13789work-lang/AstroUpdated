import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { CityLocation } from '../../data/indianCities';
import { formatDigits } from '../../lib/numeralUtils';
import {
  EASY_PRASHNA_TOPICS,
  calculatePrashnaKundali,
  easyPrashnaTiming,
  type PrashnaReading,
} from '../../lib/varshaphalAndPrashna';

const TONE = {
  good: 'bg-emerald-700 text-white',
  mixed: 'bg-amber-500 text-stone-900',
  care: 'bg-rose-700 text-white',
} as const;

/** प्रश्न कुंडली: विषय छूते ही उसी पल के ग्रहों से जवाब। इंजन एडवांस मोड वाला ही है। */
export const SimplePrashnaCard: React.FC<{ city: CityLocation }> = ({ city }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const [reading, setReading] = useState<PrashnaReading | null>(null);
  const plain = reading?.plain;

  const rows = reading && plain
    ? [
        { id: 'effect', name: isEn ? 'Meaning' : 'मतलब', text: isEn ? plain.effectEn : plain.effectHi, tone: 'text-emerald-700 dark:text-emerald-300' },
        { id: 'action', name: isEn ? 'What to do' : 'क्या करें', text: isEn ? plain.actionEn : plain.actionHi, tone: 'text-amber-800 dark:text-amber-300' },
        { id: 'when', name: isEn ? 'By when' : 'कब तक', text: easyPrashnaTiming(reading, isEn), tone: 'text-foreground' },
      ]
    : [];

  return (
    <section data-simple-prashna className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 min-h-[36px]">
        <h2 className="text-base font-bold text-foreground whitespace-nowrap">{isEn ? 'Prashna Kundali' : 'प्रश्न कुंडली'}</h2>
        <span className="text-xs text-foreground/75 text-right">
          {isEn ? 'Think of your question, then tap its topic' : 'मन में सवाल सोचें, फिर विषय दबाएँ'}
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {EASY_PRASHNA_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={reading?.topic.id === t.id}
            onClick={() => setReading(calculatePrashnaKundali({ topicId: t.id, city, moment: new Date() }))}
            className={`min-h-[44px] px-1 rounded-full border text-[13px] font-semibold ${
              reading?.topic.id === t.id
                ? 'border-amber-600 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                : 'border-border text-foreground hover:bg-muted'
            }`}
          >
            {isEn ? t.en : t.hi}
          </button>
        ))}
      </div>
      {reading && plain && (
        <div aria-live="polite">
          <p className={`rounded-lg px-3 py-2 text-sm font-bold flex items-center justify-between gap-2 ${TONE[plain.tone]}`}>
            <span>{fmt(isEn ? plain.meaningEn : plain.meaningHi)}</span>
            <span className="tabular-nums shrink-0">{fmt(reading.verdictScore)}%</span>
          </p>
          <ul className="flex flex-col divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="py-2 last:pb-0 flex gap-2.5 text-[13px] leading-snug">
                <span className={`w-[72px] shrink-0 font-bold ${r.tone}`}>{r.name}</span>
                <span className="text-foreground">{fmt(r.text)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-foreground/75">
            {isEn ? `From the planets at ${reading.castTimeStr}, ${city.nameEn ?? city.nameHi}.` : fmt(`${reading.castTimeStr} बजे, ${city.nameHi} के ग्रहों से।`)}
            {reading.topic.id === 'health' && (isEn ? ' For any illness, follow your doctor.' : ' बीमारी में डॉक्टर की सलाह ही मानें।')}
          </p>
        </div>
      )}
    </section>
  );
};
