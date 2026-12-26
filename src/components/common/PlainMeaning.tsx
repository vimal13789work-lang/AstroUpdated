import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import type { PlainReading, PlainTone } from '../../lib/plainReading';
import { fetchAutoPlain, peekAutoPlain } from '../../lib/autoPlainClient';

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
export const PlainMeaning: React.FC<PlainMeaningProps> = ({ reading: engineReading, className = '' }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const isEn = languageMode === 'en';
  const auto = engineReading?.auto;
  const [ask, setAsk] = useState<'idle' | 'busy' | 'failed'>('idle');

  // नई तरह के नतीजे का मतलब इंजन खुद बना देता है। AI को कुछ तभी जाता है जब
  // पढ़ने वाला खुद बटन दबाए (निजता नीति, AI सुविधाएँ)।
  const explainMore = async () => {
    if (!auto) return;
    setAsk('busy');
    setAsk((await fetchAutoPlain(auto, isEn)) ? 'idle' : 'failed');
  };

  const reading = (auto && peekAutoPlain(auto, isEn)) || engineReading;
  if (!reading) return null;
  const fmt = (v: string) => formatDigits(v, numeralStyle);

  return (
    <div
      role="note"
      data-plain-meaning={reading.tone}
      className={`w-full rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 border-l-4 ${TONE_CLASS[reading.tone]} bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-3 py-2.5 flex flex-col gap-1 text-[13px] leading-relaxed font-body font-normal normal-case text-left whitespace-normal text-light-on-surface dark:text-dark-on-surface ${className}`}
    >
      <strong className="text-xs font-bold">{isEn ? 'In simple words' : 'आसान भाषा में'}</strong>
      <span>{fmt(isEn ? reading.meaningEn : reading.meaningHi)}</span>
      {([
        [isEn ? 'Result: ' : 'फल: ', isEn ? reading.effectEn : reading.effectHi],
        [isEn ? 'What to do: ' : 'क्या करें: ', isEn ? reading.actionEn : reading.actionHi],
      ] as const).map(([label, text]) => text && (
        <span key={label}>
          <strong className="font-semibold">{label}</strong>
          {fmt(text)}
        </span>
      ))}
      {reading.auto && (
        <button
          type="button"
          onClick={() => void explainMore()}
          disabled={ask === 'busy'}
          className="self-start min-h-[44px] text-xs font-semibold underline underline-offset-4 text-light-primary dark:text-dark-primary disabled:opacity-60"
        >
          {ask === 'busy'
            ? isEn ? 'Explaining…' : 'समझा रहे हैं…'
            : ask === 'failed'
              ? isEn ? 'Not available now. Try again' : 'अभी नहीं हो सका। फिर कोशिश करें'
              : isEn ? 'Explain more with AI' : 'AI से और विस्तार में समझें'}
        </button>
      )}
    </div>
  );
};
