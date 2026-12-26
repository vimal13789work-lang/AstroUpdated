import React, { useMemo, useState } from 'react';
import {
  HANUMAN_QUESTIONS,
  HANUMAN_SOURCE,
  HANUMAN_TONE_LABEL,
  hanumanNameEn,
  type PrashnaTone,
} from '../../data/prashnavaliData';
import { isHidden } from '../../data/unverifiedFeatures';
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
  /** सेटिंग के पॉपअप में सिर्फ़ हनुमान ज्योतिष */
  hanumanOnly?: boolean;
}

export const PrashnavaliView: React.FC<PrashnavaliViewProps> = ({
  panchang,
  languageMode,
  hanumanOnly = false,
}) => {
  const isEn = languageMode === 'en';
  const [oracleMode, setOracleMode] = useState<'ram-shalaka' | 'hanuman'>(hanumanOnly ? 'hanuman' : 'ram-shalaka');
  const showHanuman = !isHidden('hanuman-jyotish');
  const [question, setQuestion] = useState('');
  const [hanumanQid, setHanumanQid] = useState(HANUMAN_QUESTIONS[0].id);
  const [hanumanCell, setHanumanCell] = useState<number | null>(null);
  const [history, setHistory] = useState<PrashnaHistoryItem[]>(() => loadHistory());

  const shownHistory = history.filter((h) => (hanumanOnly ? h.system === 'hanuman' : showHanuman || h.system !== 'hanuman'));

  const currentHora = useMemo(() => {
    const now = new Date();
    const mins = now.getHours() * 60 + now.getMinutes();
    return resolveActiveHora(panchang, mins).activeHora;
  }, [panchang]);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');

  const hanumanQuestion = HANUMAN_QUESTIONS.find((q) => q.id === hanumanQid) ?? HANUMAN_QUESTIONS[0];
  const hanumanOutcome = hanumanCell === null ? null : hanumanQuestion.cells[hanumanCell];
  const hanumanTone = (o: { tone: keyof typeof HANUMAN_TONE_LABEL }): PrashnaTone => (o.tone === 'unclear' ? 'madhyam' : o.tone);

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

  const pickHanumanCell = (cell: number) => {
    const outcome = hanumanQuestion.cells[cell];
    setHanumanCell(cell);
    appendLog({
      system: 'hanuman',
      question: question.trim() || (isEn ? hanumanQuestion.en : hanumanQuestion.hi),
      cellOrNumber: isEn ? hanumanNameEn(outcome.name) : outcome.name,
      titleOrChaupai: isEn ? outcome.en : outcome.hi,
      tone: hanumanTone(outcome),
      toneLabel: HANUMAN_TONE_LABEL[outcome.tone][isEn ? 1 : 0],
      chandraRashiHi: panchang.chandraRashiHi,
      horaHi: currentHora.rulingPlanetHi ?? currentHora.nameHi,
    });
  };

  const handleRandomDraw = () => pickHanumanCell(Math.floor(Math.random() * hanumanQuestion.cells.length));

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Oracle Switcher */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              {hanumanOnly
                ? pickLang(languageMode, 'हनुमान ज्योतिष', 'Hanuman Jyotish', 'Hanuman Prashnavali')
                : showHanuman
                  ? pickLang(languageMode, 'श्री रामचरितमानस और हनुमान ज्योतिष', 'Ramcharitmanas & Hanuman Jyotish', 'Ram Shalaka & Hanuman Prashnavali')
                  : pickLang(languageMode, 'श्री रामचरितमानस', 'Ramcharitmanas', 'Ram Shalaka')}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {oracleMode === 'ram-shalaka'
                ? pickLang(languageMode, 'श्री राम शलाका प्रश्नावली (१५×१५)', 'Sri Ram Shalaka Matrix (15×15)', 'Sri Ram Shalaka Prashnavali')
                : pickLang(languageMode, 'श्री हनुमान ज्योतिष प्रश्न चक्र', 'Sri Hanuman Jyotish Prashna Chakra', 'Sri Hanuman Prashnavali')}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {panchang.chandraRashiHi} · {tithiLimb?.nameHi ?? ''} ·{' '}
              {isEn ? 'Hora:' : 'वर्तमान होरा:'} {currentHora.rulingPlanetHi ?? currentHora.nameHi}
            </p>
          </div>

          {showHanuman && !hanumanOnly && (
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
              {isEn ? 'Hanuman Jyotish' : 'हनुमान ज्योतिष'}
            </button>
          </div>
          )}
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
                : 'ऐच्छिक: मन में अपना स्पष्ट प्रश्न सोचें या यहाँ लिखें, फिर ईश्वर का स्मरण कर एक अक्षर या अंक चुनें...'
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
              <label className="flex flex-col gap-1.5 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>{isEn ? '1. Choose your question' : '१. अपना सवाल चुनें'}</span>
                <select
                  value={hanumanQid}
                  onChange={(e) => {
                    setHanumanQid(e.target.value);
                    setHanumanCell(null);
                  }}
                  className="min-h-[44px] px-3 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  {HANUMAN_QUESTIONS.map((q) => (
                    <option key={q.id} value={q.id}>
                      {isEn ? q.en : q.hi}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? '2. Remember Sri Hanuman, close your eyes and touch any one cell.'
                  : '२. श्री हनुमान जी का स्मरण करें, आँखें मूँदें और किसी एक खाने पर उँगली रखें।'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {hanumanQuestion.cells.map((c, i) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={hanumanCell === i}
                    onClick={() => pickHanumanCell(i)}
                    className={`min-h-[52px] rounded-xl text-sm font-bold border transition-colors motion-reduce:transition-none ${
                      hanumanCell === i
                        ? 'bg-orange-600 text-white border-transparent'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-orange-500'
                    }`}
                  >
                    {isEn ? hanumanNameEn(c.name) : c.name}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Book: ${HANUMAN_SOURCE.en}. The book’s chapters on death, illness, pregnancy, children, war and prison are left out on purpose.`
                  : `किताब: ${HANUMAN_SOURCE.hi}। मृत्यु, बीमारी, गर्भ, संतान, युद्ध और जेल वाले अध्याय जान-बूझकर नहीं लिए।`}
              </p>
            </div>
          )}
        </div>

        {/* Right Outcome & Prashna History */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {oracleMode === 'ram-shalaka' ? null : hanumanOutcome ? (
            <article className={`rounded-2xl border p-5 flex flex-col gap-3.5 ${getToneClasses(hanumanTone(hanumanOutcome)).border}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-orange-700 dark:text-orange-300">
                  {isEn ? `${hanumanNameEn(hanumanOutcome.name)}’s saying` : `${hanumanOutcome.name} का वचन`}
                </span>
                <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${getToneClasses(hanumanTone(hanumanOutcome)).badge}`}>
                  {HANUMAN_TONE_LABEL[hanumanOutcome.tone][isEn ? 1 : 0]}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? hanumanQuestion.en : hanumanQuestion.hi}
              </p>
              <h3 className="font-headline text-xl font-bold leading-snug text-light-on-surface dark:text-dark-on-surface">
                {isEn ? hanumanOutcome.en : hanumanOutcome.hi}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'A traditional omen, not a promise. Decide with facts too.' : 'यह पारंपरिक शकुन है, पक्का वादा नहीं। फ़ैसला तथ्य देखकर ही लें।'}
              </p>
            </article>
          ) : (
            <div className="rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 text-center flex flex-col gap-2">
              <span className="material-symbols-outlined text-3xl text-orange-600 dark:text-orange-400" aria-hidden="true">
                brightness_7
              </span>
              <div className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Touch one cell' : 'एक खाना छुएँ'}
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn
                  ? 'The saying of the name you touch is the answer.'
                  : 'जिस नाम पर उँगली पड़े, उसी का वचन उत्तर है।'}
              </p>
            </div>
          )}

          {/* Recent Prashna Journal */}
          {shownHistory.length > 0 && (
            <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-title text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Recent Prashna Log' : 'हालिया प्रश्नावली अभिलेख'}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const rest = history.filter((h) => !shownHistory.includes(h));
                    setHistory(rest);
                    saveHistory(rest);
                  }}
                  className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error transition-colors"
                >
                  {isEn ? 'Clear Log' : 'इतिहास मिटाएँ'}
                </button>
              </div>
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto overscroll-contain">
                {shownHistory.slice(0, 6).map((item) => (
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
