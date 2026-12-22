import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import type { PlainReading, PlainTone } from '../../lib/plainReading';

interface PlainMeaningProps {
  /** Always the engine's own `result.plain`; screens never write this text. */
  reading: PlainReading | null | undefined;
  className?: string;
}

const TONE_CLASS: Record<PlainTone, string> = {
  good: 'border-l-emerald-600 dark:border-l-emerald-400',
  mixed: 'border-l-amber-500 dark:border-l-amber-400',
  care: 'border-l-rose-600 dark:border-l-rose-400',
};

/** तकनीकी विश्लेषण के नीचे उसी नतीजे का आम भाषा में मतलब। */
export const PlainMeaning: React.FC<PlainMeaningProps> = ({ reading, className = '' }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  if (!reading) return null;
  const isEn = languageMode === 'en';
  const fmt = (v: string) => formatDigits(v, numeralStyle);

  return (
    <div
      role="note"
      data-plain-meaning={reading.tone}
      className={`w-full rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 border-l-4 ${TONE_CLASS[reading.tone]} bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-3 py-2.5 flex flex-col gap-1 text-[13px] leading-relaxed font-body font-normal normal-case text-left whitespace-normal text-light-on-surface dark:text-dark-on-surface ${className}`}
    >
      <strong className="text-xs font-bold">{isEn ? 'In simple words' : 'आसान भाषा में'}</strong>
      <span>{fmt(isEn ? reading.meaningEn : reading.meaningHi)}</span>
      <span>
        <strong className="font-semibold">{isEn ? 'Effect on you: ' : 'आप पर असर: '}</strong>
        {fmt(isEn ? reading.effectEn : reading.effectHi)}
      </span>
      <span>
        <strong className="font-semibold">{isEn ? 'What to do: ' : 'क्या करें: '}</strong>
        {fmt(isEn ? reading.actionEn : reading.actionHi)}
      </span>
    </div>
  );
};
