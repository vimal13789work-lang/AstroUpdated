import React, { useEffect, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { CityLocation } from '../../data/indianCities';
import { formatDigits } from '../../lib/numeralUtils';
import {
  EASY_PRASHNA_TOPICS,
  calculatePrashnaKundali,
  prashnaSpeed,
  prashnaValidity,
  type PrashnaReading,
  type PrashnaTopicId,
  type PrashnaValidity,
} from '../../lib/varshaphalAndPrashna';

const STORAGE_KEY = 'astropi_simple_prashna_v1';

interface Answer extends PrashnaValidity {
  reading: PrashnaReading;
}
type Answers = Partial<Record<PrashnaTopicId, Answer>>;
interface SavedAsk {
  topicId: PrashnaTopicId;
  cityId: string;
  atMs: number;
}

const ask = (topicId: PrashnaTopicId, city: CityLocation, atMs: number): Answer => {
  const reading = calculatePrashnaKundali({ topicId, city, moment: new Date(atMs) });
  return { reading, ...prashnaValidity(reading, city) };
};

/** पेज दोबारा खुले तो भी, समय बाकी हो तो वही जवाब */
function restore(city: CityLocation): { answers: Answers; open: PrashnaTopicId | null } {
  const answers: Answers = {};
  let open: PrashnaTopicId | null = null;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as SavedAsk[];
    for (const s of saved) {
      const known = EASY_PRASHNA_TOPICS.some((t) => t.id === s.topicId);
      if (!known || s.cityId !== city.id || !(s.atMs <= Date.now()) || Date.now() - s.atMs > 4 * 3_600_000) continue;
      const a = ask(s.topicId, city, s.atMs);
      if (a.untilMs < Date.now()) continue;
      answers[s.topicId] = a;
      open = s.topicId;
    }
  } catch {
    // ignore
  }
  return { answers, open };
}

const CHOICES = [
  { id: 'yes', hi: 'हाँ', en: 'Yes', on: 'bg-emerald-700 text-white' },
  { id: 'maybe', hi: 'शायद, देर से', en: 'Maybe, later', on: 'bg-amber-400 text-stone-900' },
  { id: 'no', hi: 'अभी नहीं', en: 'Not now', on: 'bg-rose-700 text-white' },
] as const;

const choiceOf = (level: PrashnaReading['verdictLevel']) => (level === 'wait' ? 'no' : level === 'delayed' ? 'maybe' : 'yes');

/** प्रश्न कुंडली: विषय छूते ही उसी पल के ग्रहों से जवाब; अगला लग्न आने तक वही जवाब रहता है। इंजन एडवांस मोड वाला ही है। */
export const SimplePrashnaCard: React.FC<{ city: CityLocation }> = ({ city }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const isEn = languageMode === 'en';
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const [{ answers, open }, setState] = useState(() => restore(city));
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => setState(restore(city)), [city]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  const onTopic = (topicId: PrashnaTopicId) => {
    const t = Date.now();
    setNow(t);
    const old = answers[topicId];
    const next: Answers = old && old.untilMs >= t ? answers : { ...answers, [topicId]: ask(topicId, city, t) };
    setState({ answers: next, open: topicId });
    try {
      const list = (Object.values(next) as Answer[])
        .map((a): SavedAsk => ({ topicId: a.reading.topic.id, cityId: city.id, atMs: a.reading.castAt.getTime() }))
        .sort((a, b) => Number(a.topicId === topicId) - Number(b.topicId === topicId));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const answer = open ? answers[open] : undefined;
  const reading = answer?.reading;
  const plain = reading?.plain;
  const expired = Boolean(answer && answer.untilMs < now);
  const choice = reading ? choiceOf(reading.verdictLevel) : null;

  const rows =
    reading && plain
      ? [
          { id: 'effect', name: isEn ? 'Meaning' : 'मतलब', text: isEn ? `${plain.meaningEn} ${plain.effectEn}` : `${plain.meaningHi} ${plain.effectHi}`, tone: 'text-emerald-700 dark:text-emerald-300' },
          { id: 'action', name: isEn ? 'What to do' : 'क्या करें', text: isEn ? plain.actionEn : plain.actionHi, tone: 'text-amber-800 dark:text-amber-300' },
          { id: 'when', name: isEn ? 'By when' : 'कब तक', text: prashnaSpeed(reading, isEn), tone: 'text-foreground' },
          { id: 'why', name: isEn ? 'Why' : 'क्यों', text: reading.ruling.main[isEn ? 1 : 0], tone: 'text-foreground' },
        ].filter((r) => r.text.trim())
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
            aria-pressed={open === t.id}
            onClick={() => onTopic(t.id)}
            className={`min-h-[44px] px-1 rounded-full border text-sm font-semibold ${
              open === t.id
                ? 'border-theme-600 bg-theme-500/15 text-theme-900 dark:text-theme-200'
                : 'border-border text-foreground hover:bg-muted'
            }`}
          >
            {isEn ? t.en : t.hi}
          </button>
        ))}
      </div>
      {answer && reading && plain && (
        <div aria-live="polite" className={expired ? 'opacity-60' : ''}>
          <ul className="grid grid-cols-3 rounded-lg overflow-hidden border border-border divide-x divide-border text-center text-sm font-bold">
            {CHOICES.map((c) => (
              <li key={c.id} aria-current={choice === c.id} className={`py-2 px-1 ${choice === c.id ? c.on : 'bg-muted/50 text-foreground/70 font-semibold'}`}>
                {isEn ? c.en : c.hi}
              </li>
            ))}
          </ul>
          <ul className="flex flex-col divide-y divide-border">
            {rows.map((r) => (
              <li key={r.id} className="py-2 flex gap-2.5 text-sm leading-snug">
                <span className={`w-[72px] shrink-0 font-bold ${r.tone}`}>{r.name}</span>
                <span className="text-foreground">{fmt(r.text)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {answer && reading && (
        <p data-prashna-validity className="rounded-lg bg-muted/60 px-3 py-2 text-xs leading-snug text-foreground">
          {expired
            ? isEn
              ? `This answer was good until ${answer.untilStr}. Tap the topic to ask again.`
              : fmt(`यह जवाब ${answer.untilStr} बजे तक का था। दोबारा पूछने के लिए विषय दबाएँ।`)
            : isEn
              ? `Asked at ${reading.castTimeStr}. This answer stays the same until ${answer.untilStr}.`
              : fmt(`${reading.castTimeStr} बजे पूछा। यही जवाब ${answer.untilStr} बजे तक रहेगा।`)}
          {reading.topic.id === 'health' && (isEn ? ' For any illness, follow your doctor.' : ' बीमारी में डॉक्टर की सलाह ही मानें।')}
        </p>
      )}
    </section>
  );
};
