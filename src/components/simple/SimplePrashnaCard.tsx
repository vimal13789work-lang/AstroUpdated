import React, { useEffect, useState } from 'react';
import { Briefcase, CircleHelp, Coins, Heart, HeartPulse, Plane, type LucideIcon } from 'lucide-react';
import { Stage, Tiles } from '../look/groups';
import { TILES } from '../look/groupsTen';
import { LotusMark } from '../gold/art';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { CityLocation } from '../../data/indianCities';
import { formatDigits } from '../../lib/numeralUtils';
import { clockWord } from '../../lib/simpleDay';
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

const CHOICES = {
  yes: { hi: 'हाँ', en: 'Yes', color: 'bg-go text-white' },
  maybe: { hi: 'शायद', en: 'Maybe', color: 'bg-sun text-sun-fg' },
  no: { hi: 'अभी नहीं', en: 'Not now', color: 'bg-stop text-white' },
} as const;

const choiceOf = (level: PrashnaReading['verdictLevel']) => (level === 'wait' ? 'no' : level === 'delayed' ? 'maybe' : 'yes');

/** स्वर्ण रात में हर विषय का निशान */
const TOPIC_ICON: Partial<Record<PrashnaTopicId, LucideIcon>> = { career: Briefcase, wealth: Coins, marriage: Heart, travel: Plane, health: HeartPulse };

/** प्रश्न कुंडली: विषय छूते ही उसी पल के ग्रहों से जवाब; अगला लग्न आने तक वही जवाब रहता है। इंजन एडवांस मोड वाला ही है। */
export const SimplePrashnaCard: React.FC<{ city: CityLocation }> = ({ city }) => {
  const { languageMode, numeralStyle, goldLook, look } = useAppSettings();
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
  const choice = reading ? CHOICES[choiceOf(reading.verdictLevel)] : null;
  const [uh, um] = (answer?.untilStr ?? '0:0').split(':').map(Number);
  const untilText = clockWord(uh * 60 + um, isEn);
  const speed = reading ? prashnaSpeed(reading, isEn).replace(/ *\([^)]*\)/g, '') : '';

  return (
    <section data-simple-prashna className="flex flex-col gap-3.5">
      {goldLook && !answer && <LotusMark className="mx-auto h-32 w-32 drop-shadow-[0_0_26px_rgba(217,185,108,0.45)]" />}
      <h1 className="text-[1.4375rem] font-extrabold leading-snug text-text [[data-look=gold]_&]:text-center">{isEn ? 'Think of your question, then tap its topic' : 'मन में सवाल सोचें, फिर विषय छुएँ'}</h1>
      {look && TILES[look.tile] ? <Tiles look={look} on={open ?? undefined} onPick={(id) => { const t = EASY_PRASHNA_TOPICS.find((x) => x.id === id); if (t) onTopic(t.id); }} items={EASY_PRASHNA_TOPICS.map((t) => ({ id: t.id, label: isEn ? t.en : t.hi, icon: React.createElement(TOPIC_ICON[t.id] ?? CircleHelp, { className: 'h-6 w-6 shrink-0', strokeWidth: 1.6, 'aria-hidden': true }) }))} /> : <div className="grid grid-cols-3 gap-2">
        {EASY_PRASHNA_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={open === t.id}
            onClick={() => onTopic(t.id)}
            className={`${look ? 'flex min-h-[76px] flex-col items-center justify-center gap-1.5' : goldLook ? 'flex min-h-[104px] flex-col items-center justify-center gap-2' : 'min-h-[52px]'} rounded-xl px-1 text-[1.0625rem] font-semibold leading-tight focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun ${open === t.id ? 'bg-solid text-solid-fg' : 'border border-line bg-sheet text-text'}`}
          >
            {(goldLook || look) && React.createElement(TOPIC_ICON[t.id] ?? CircleHelp, { className: look ? `h-6 w-6 ${open === t.id ? '' : 'text-sun'}` : 'h-8 w-8', strokeWidth: 1.5, 'aria-hidden': true })}
            {isEn ? t.en : t.hi}
          </button>
        ))}
      </div>}
      {look && answer && reading && plain && choice && (
        <div aria-live="polite" data-answer={choiceOf(reading.verdictLevel)} className={expired ? 'opacity-60' : ''}>
          <Stage look={look} size="max-w-[300px]" fill={reading.prashnaKundali.lagnaRashiIndex}>
            <p className="text-[0.9375rem] leading-snug text-dim">{EASY_PRASHNA_TOPICS.find((t) => t.id === reading.topic.id)?.[isEn ? 'en' : 'hi']}</p>
            <p className={`look-serif whitespace-nowrap font-semibold leading-[1.3] ${choice.hi.length > 5 ? 'text-[1.75rem]' : 'text-[2.625rem]'} ${choice === CHOICES.yes ? 'text-go-lit' : choice === CHOICES.no ? 'text-stop-lit' : 'text-sun'}`}>{isEn ? choice.en : choice.hi}</p>
          </Stage>
          <p className="mt-2 text-center text-lg font-semibold leading-snug">{fmt(isEn ? plain.meaningEn : plain.meaningHi)}</p>
          {speed && <p className="mt-0.5 text-center text-base leading-snug text-dim">{speed}</p>}
        </div>
      )}
      {!look && answer && reading && plain && choice && (
        <div aria-live="polite" data-answer={choiceOf(reading.verdictLevel)} className={`flex min-h-[180px] flex-col justify-end rounded-2xl px-6 pb-6 pt-5 ${choice.color} ${expired ? 'opacity-60' : ''}`}>
          <p className="text-[clamp(2.75rem,15vw,4.5rem)] font-extrabold leading-[1.3]" style={{ fontStretch: '120%' }}>{isEn ? choice.en : choice.hi}</p>
          <p className="text-[1.375rem] font-semibold leading-snug">{fmt(isEn ? plain.meaningEn : plain.meaningHi)}</p>
          {speed && <p className="mt-1 text-lg leading-snug">{speed}</p>}
        </div>
      )}
      {answer && reading && (
        <p data-prashna-validity className={`text-base leading-snug ${look ? 'text-center text-dim' : 'text-text'}`}>
          {expired
            ? isEn ? 'This answer is over. Tap the topic to ask again.' : 'इस जवाब का समय निकल गया। दोबारा पूछने के लिए विषय छुएँ।'
            : isEn ? `The answer stays the same until ${untilText}.` : fmt(`${untilText} तक यही जवाब रहेगा।`)}
          {reading.topic.id === 'health' && (isEn ? ' For any illness, follow your doctor.' : ' बीमारी में डॉक्टर की सलाह ही मानें।')}
        </p>
      )}
    </section>
  );
};
