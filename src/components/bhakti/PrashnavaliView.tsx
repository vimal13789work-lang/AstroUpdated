import { NoBookNote } from '../common/NoBookNote';
import React, { useMemo, useState } from 'react';
import {
  resolveHanumanPrashna,
  type HanumanPrashnaOutcome,
  type PrashnaTone,
} from '../../data/prashnavaliData';
import type { ShalakaVerse } from '../../lib/ramShalaka';
import { RamShalakaBoard } from '../bhavishya/RamShalakaBoard';
import { PanchangData, resolveActiveHora } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { emitLocalMutation } from '../../lib/syncEvents';

const STORAGE_PRASHNA_LOG_KEY = 'astropi_prashna_history_v1';

interface PrashnaHistoryItem {
  id: string;
  system: 'ram-shalaka' | 'hanuman';
  question: string;
  cellOrNumber: string;
  titleOrChaupai: string;
  tone: PrashnaTone;
  toneLabel: string;
  chandraRashiHi: string;
  horaHi: string;
  createdAtIso: string;
}

function loadHistory(): PrashnaHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRASHNA_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: PrashnaHistoryItem[]): void {
  try {
    localStorage.setItem(STORAGE_PRASHNA_LOG_KEY, JSON.stringify(items.slice(0, 15)));
    emitLocalMutation();
  } catch {
    // ignore quota error
  }
}

function getToneClasses(tone: PrashnaTone): { badge: string; border: string } {
  switch (tone) {
    case 'ati-shubh':
      return {
        badge: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 border-emerald-500/30',
        border: 'border-emerald-500/35 bg-emerald-500/5',
      };
    case 'shubh':
      return {
        badge: 'text-teal-700 dark:text-teal-300 bg-teal-500/12 border-teal-500/30',
        border: 'border-teal-500/35 bg-teal-500/5',
      };
    case 'madhyam':
      return {
        badge: 'text-amber-700 dark:text-amber-300 bg-amber-500/12 border-amber-500/30',
        border: 'border-amber-500/35 bg-amber-500/5',
      };
    case 'dhairya':
      return {
        badge: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/12 border-indigo-500/30',
        border: 'border-indigo-500/35 bg-indigo-500/5',
      };
  }
}

interface PrashnavaliViewProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

export const PrashnavaliView: React.FC<PrashnavaliViewProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [oracleMode, setOracleMode] = useState<'ram-shalaka' | 'hanuman'>('ram-shalaka');
  const [question, setQuestion] = useState('');
  const [selectedHanumanNum, setSelectedHanumanNum] = useState<number | null>(null);
  const [history, setHistory] = useState<PrashnaHistoryItem[]>(() => loadHistory());

  const currentHora = useMemo(() => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    return resolveActiveHora(panchang, mins).activeHora;
  }, [panchang]);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');

  const hanumanOutcome: HanumanPrashnaOutcome | null = useMemo(() => {
    if (selectedHanumanNum === null) return null;
    return resolveHanumanPrashna(selectedHanumanNum);
  }, [selectedHanumanNum]);

  const appendLog = (item: Omit<PrashnaHistoryItem, 'id' | 'createdAtIso'>) => {
    const entry: PrashnaHistoryItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtIso: new Date().toISOString(),
    };
    const next = [entry, ...history].slice(0, 15);
    setHistory(next);
    saveHistory(next);
  };

  const logShalaka = (cell: number, v: ShalakaVerse) =>
    appendLog({
      system: 'ram-shalaka',
      question: question.trim() || (isEn ? 'Silent contemplation' : 'मौन संकल्प प्रश्न'),
      cellOrNumber: `${Math.floor(cell / 15) + 1}:${(cell % 15) + 1}`,
      titleOrChaupai: v.text,
      tone: v.answer === 'good' ? 'shubh' : 'madhyam',
      toneLabel: isEn ? v.en : v.hi,
      chandraRashiHi: panchang.chandraRashiHi,
      horaHi: currentHora.rulingPlanetHi ?? currentHora.nameHi,
    });

  const handleSelectHanumanNumber = (num: number) => {
    setSelectedHanumanNum(num);
    const outcome = resolveHanumanPrashna(num);
    appendLog({
      system: 'hanuman',
      question: question.trim() || (isEn ? 'Silent contemplation' : 'मौन संकल्प प्रश्न'),
      cellOrNumber: `#${num}`,
      titleOrChaupai: isEn ? outcome.titleEn : outcome.titleHi,
      tone: outcome.tone,
      toneLabel: isEn ? outcome.toneLabelEn : outcome.toneLabelHi,
      chandraRashiHi: panchang.chandraRashiHi,
      horaHi: currentHora.rulingPlanetHi ?? currentHora.nameHi,
    });
  };

  const handleRandomDraw = () => handleSelectHanumanNumber(Math.floor(Math.random() * 49) + 1);

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Oracle Switcher */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              {pickLang(
                languageMode,
                'श्री रामचरितमानस एवं संकटमोचन प्रश्नावली',
                'Ramcharitmanas & Sankatmochan Prashnavali',
                'Ram Shalaka & Hanuman Prashnavali'
              )}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {oracleMode === 'ram-shalaka'
                ? pickLang(languageMode, 'श्री राम शलाका प्रश्नावली (१५×१५)', 'Sri Ram Shalaka Matrix (15×15)', 'Sri Ram Shalaka Prashnavali')
                : pickLang(languageMode, 'श्री हनुमान प्रश्नावली चक्र (१–४९)', 'Sri Hanuman Prashnavali Wheel (1–49)', 'Sri Hanuman Prashnavali')}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {panchang.chandraRashiHi} · {tithiLimb?.nameHi ?? ''} ·{' '}
              {isEn ? 'Hora:' : 'वर्तमान होरा:'} {currentHora.rulingPlanetHi ?? currentHora.nameHi}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOracleMode('ram-shalaka')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                oracleMode === 'ram-shalaka'
                  ? 'bg-amber-600 text-white border-transparent'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Ram Shalaka (15×15)' : 'राम शलाका (१५×१५)'}
            </button>
            <button
              type="button"
              onClick={() => setOracleMode('hanuman')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                oracleMode === 'hanuman'
                  ? 'bg-orange-600 text-white border-transparent'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Hanuman Chakra (1–49)' : 'हनुमान प्रश्नावली (१–४९)'}
            </button>
          </div>
        </div>

        {/* Sankalp / Question Bar */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input aria-label="Input in Prashnavali View"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              isEn
                ? 'Optional: Write your sincere question in mind, then close eyes and select a cell...'
                : 'ऐच्छिक: मन में अपना स्पष्ट प्रश्न सोचें या यहाँ लिखें, फिर श्रीराम/हनुमान स्मरण कर एक अक्षर या अंक चुनें...'
            }
            className="flex-1 min-h-[42px] px-3.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-amber-500"
          />
          {oracleMode === 'hanuman' && (
          <button
            type="button"
            onClick={handleRandomDraw}
            className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white text-xs font-bold whitespace-nowrap hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>{isEn ? 'Intuitive Pick' : 'संकल्प से स्वतः चुनें'}</span>
          </button>
          )}
        </div>
      </section>

      {/* Main Interactive Board + Outcome */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5">
          {oracleMode === 'ram-shalaka' ? (
            <RamShalakaBoard isEn={isEn} onPick={logShalaka} />
          ) : (
            <div className="flex flex-col gap-4">
              <NoBookNote
                isEn={isEn}
                hi="1 से 49 अंकों वाली यह प्रश्नावली प्रचलित है, पर किसी छपी किताब में नहीं मिली। उत्तर ऐप के अपने शब्द हैं, और 49 अंकों पर सात ही उत्तर बारी-बारी आते हैं।"
                en="This 1 to 49 oracle is popular, but we have not found it in a printed book. The answers are the app’s own, and seven answers repeat across the 49 numbers."
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  {isEn
                    ? 'Focus on Sri Hanuman and select a sacred number from 1 to 49.'
                    : 'श्री हनुमान जी का ध्यान कर १ से ४९ के मध्य कोई भी एक पवित्र अंक चुनें।'}
                </span>
                {selectedHanumanNum !== null && (
                  <button
                    type="button"
                    onClick={() => setSelectedHanumanNum(null)}
                    className="text-orange-700 dark:text-orange-300 font-semibold hover:underline shrink-0"
                  >
                    {isEn ? 'Reset' : 'रीसेट'}
                  </button>
                )}
              </div>

              {/* 7x7 Hanuman Prashna Grid inside sacred Chakra framing */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {Array.from({ length: 49 }, (_, i) => i + 1).map((num) => {
                  const active = selectedHanumanNum === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSelectHanumanNumber(num)}
                      className={`aspect-square min-h-[38px] rounded-xl font-mono text-sm sm:text-base font-bold tabular-nums transition-all border ${
                        active
                          ? 'bg-gradient-to-br from-orange-600 to-amber-600 text-white border-transparent scale-105 shadow-md'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-orange-500 hover:bg-orange-500/10'
                      } motion-reduce:transition-none`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Outcome & Prashna History */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {oracleMode === 'ram-shalaka' ? null : hanumanOutcome ? (
            <article
              className={`rounded-2xl border p-5 flex flex-col gap-3.5 ${
                getToneClasses(hanumanOutcome.tone).border
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold tabular-nums text-orange-700 dark:text-orange-300">
                  {isEn ? `Number #${selectedHanumanNum}` : `अंक #${selectedHanumanNum}`}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                    getToneClasses(hanumanOutcome.tone).badge
                  }`}
                >
                  {isEn ? hanumanOutcome.toneLabelEn : hanumanOutcome.toneLabelHi}
                </span>
              </div>

              <h3 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? hanumanOutcome.titleEn : hanumanOutcome.titleHi}
              </h3>

              <blockquote className="text-sm font-semibold text-amber-800 dark:text-amber-200 leading-relaxed">
                “{hanumanOutcome.verseHi}”
              </blockquote>

              <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? hanumanOutcome.guidanceEn : hanumanOutcome.guidanceHi}
              </p>

              <div className="p-3 rounded-xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/80 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs">
                <span className="font-semibold text-orange-700 dark:text-orange-300">
                  {isEn ? 'Suggested Upaya: ' : 'सरल उपाय: '}
                </span>
                <span className="text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? hanumanOutcome.remedyEn : hanumanOutcome.remedyHi}
                </span>
              </div>
            </article>
          ) : (
            <div className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 text-center flex flex-col gap-2">
              <span className="material-symbols-outlined text-3xl text-orange-600 dark:text-orange-400" aria-hidden="true">
                brightness_7
              </span>
              <div className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Select a Number (1–49)' : 'श्री हनुमान चक्र से एक अंक चुनें'}
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn
                  ? 'Pick a number intuitively from 1 to 49 to receive Sankatmochan guidance and a practical Upaya.'
                  : 'संकटमोचन हनुमान जी का स्मरण कर १ से ४९ में से कोई एक अंक चुनें।'}
              </p>
            </div>
          )}

          {/* Recent Prashna Journal */}
          {history.length > 0 && (
            <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-title text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Recent Prashna Log' : 'हालिया प्रश्नावली अभिलेख'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    saveHistory([]);
                  }}
                  className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error transition-colors"
                >
                  {isEn ? 'Clear Log' : 'इतिहास मिटाएँ'}
                </button>
              </div>
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto overscroll-contain">
                {history.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-xs flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {item.question}
                      </span>
                      <span className="font-mono text-[10px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                        {item.cellOrNumber}
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-800 dark:text-amber-200 line-clamp-1">
                      {item.titleOrChaupai}
                    </div>
                    <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {item.toneLabel} · {item.chandraRashiHi} · {item.horaHi}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
