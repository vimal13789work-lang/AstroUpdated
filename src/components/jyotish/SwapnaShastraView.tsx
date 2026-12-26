import { isDreamHidden } from '../../data/unverifiedFeatures';
import { KundaliLinkStrip } from '../common/KundaliLinkStrip';
import { PlainMeaning } from '../common/PlainMeaning';
import { plainDreamSymbol } from '../../lib/plainReading';
import React, { useMemo, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  DREAM_PRAHARA_META,
  DREAM_SYMBOLS,
  DreamPraharaId,
  DreamToneId,
  SwapnaAiInterpretation,
  SwapnaJournalEntry,
  deleteSwapnaJournalEntry,
  loadSwapnaJournal,
  saveSwapnaJournalEntry,
  updateSwapnaEntryAi,
} from '../../lib/swapnaShastra';
import { generateOfflineSwapnaInterpretation } from '../../lib/offlineClientEngine';

interface SwapnaShastraViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
}

const TONE_OPTIONS: { id: DreamToneId; labelHi: string; labelEn: string }[] = [
  { id: 'peaceful', labelHi: 'शांत व प्रसन्न', labelEn: 'Peaceful' },
  { id: 'vivid', labelHi: 'स्पष्ट व सजीव', labelEn: 'Vivid' },
  { id: 'mystical', labelHi: 'गूढ़ व प्रतीकात्मक', labelEn: 'Symbolic / Mystical' },
  { id: 'intense', labelHi: 'तीव्र या बेचैन', labelEn: 'Intense / Restless' },
  { id: 'uncertain', labelHi: 'अस्पष्ट / खंडित', labelEn: 'Fragmented' },
];

export const SwapnaShastraView: React.FC<SwapnaShastraViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { kundali, dasha } = useUserProfile();

  const [entries, setEntries] = useState<SwapnaJournalEntry[]>(() => loadSwapnaJournal());
  const [title, setTitle] = useState('');
  const [narrative, setNarrative] = useState('');
  const [prahara, setPrahara] = useState<DreamPraharaId>('brahma-muhurta');
  const [tone, setTone] = useState<DreamToneId>('vivid');
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(['clear-water']);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPrahara, setFilterPrahara] = useState<DreamPraharaId | 'all'>('all');

  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const dateKey = useMemo(() => {
    const y = selectedDate.getFullYear();
    const m = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const d = String(selectedDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [selectedDate]);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');

  const selectedPraharaMeta = useMemo(
    () => DREAM_PRAHARA_META.find((p) => p.id === prahara) ?? DREAM_PRAHARA_META[0],
    [prahara]
  );

  const selectedSymbolMetas = useMemo(
    () => DREAM_SYMBOLS.filter((s) => selectedSymbols.includes(s.id)),
    [selectedSymbols]
  );

  const toggleSymbol = (id: string) => {
    setSelectedSymbols((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length >= 4
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const handleSaveDream = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !narrative.trim()) return;
    const cleanTitle =
      title.trim() ||
      (selectedSymbolMetas[0]
        ? isEn
          ? selectedSymbolMetas[0].labelEn
          : selectedSymbolMetas[0].labelHi
        : isEn
        ? 'Recorded Dream'
        : 'स्वप्न विवरण');

    const updated = saveSwapnaJournalEntry({
      dateKey,
      title: cleanTitle,
      narrative: narrative.trim(),
      prahara,
      tone,
      symbolIds: selectedSymbols,
      tithiHi: tithiLimb?.nameHi ?? '',
      nakshatraHi: nakshatraLimb?.nameHi ?? '',
      pakshaHi: panchang.pakshaHi,
      chandraRashiHi: panchang.chandraRashiHi,
      mahadashaHi: dasha.activeMahadasha.planet.nameHi,
      antardashaHi: dasha.activeAntardasha.planet.nameHi,
    });
    setEntries(updated);
    setTitle('');
    setNarrative('');
    setAiError(null);
  };

  const handleRequestAiInterpretation = async (entry: SwapnaJournalEntry) => {
    setAiLoadingId(entry.id);
    setAiError(null);
    // Instant offline computation on static hosting or offline networks
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const localInterp = generateOfflineSwapnaInterpretation({
        entry,
        kundali,
        isEn,
      });
      setEntries(updateSwapnaEntryAi(entry.id, localInterp));
      setAiLoadingId(null);
      return;
    }

    const timeoutCtrl = new AbortController();
    const timer = window.setTimeout(() => timeoutCtrl.abort(), 8000);

    try {
      const symbolNames = entry.symbolIds
        .map((id) => DREAM_SYMBOLS.find((s) => s.id === id))
        .filter(Boolean)
        .map((s) => (isEn ? s!.labelEn : s!.labelHi));
      const praharaMeta = DREAM_PRAHARA_META.find((p) => p.id === entry.prahara);

      const response = await fetch('/api/swapna-interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: timeoutCtrl.signal,
        body: JSON.stringify({
          title: entry.title,
          narrative: entry.narrative,
          praharaLabel: isEn ? praharaMeta?.nameEn : praharaMeta?.nameHi,
          tone: entry.tone,
          symbols: symbolNames,
          tithiHi: entry.tithiHi,
          nakshatraHi: entry.nakshatraHi,
          pakshaHi: entry.pakshaHi,
          chandraRashiHi: entry.chandraRashiHi,
          mahadashaHi: entry.mahadashaHi,
          antardashaHi: entry.antardashaHi,
          lagnaHi: kundali.lagnaRashiNameHi,
          languageMode: isEn ? 'en' : 'hi',
        }),
      });
      window.clearTimeout(timer);
      const data = (await response.json()) as {
        interpretation?: SwapnaAiInterpretation;
        error?: string;
      };
      if (!response.ok || !data.interpretation) {
        throw new Error('Unavailable');
      }
      setEntries(updateSwapnaEntryAi(entry.id, data.interpretation));
    } catch {
      // Offline Classical Swapna Shastra interpretation
      const localInterp = generateOfflineSwapnaInterpretation({
        entry,
        kundali,
        isEn,
      });
      setEntries(updateSwapnaEntryAi(entry.id, localInterp));
    } finally {
      window.clearTimeout(timer);
      setAiLoadingId(null);
    }
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (filterPrahara !== 'all' && item.prahara !== filterPrahara) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.narrative.toLowerCase().includes(q) ||
        item.nakshatraHi.toLowerCase().includes(q) ||
        item.tithiHi.toLowerCase().includes(q)
      );
    });
  }, [entries, filterPrahara, searchQuery]);

  return (
    <div className="flex flex-col gap-6">
        <KundaliLinkStrip />
      <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {pickLang(
          languageMode,
          'शुभ और सावधानी वाले सपने प्रश्नमार्ग अध्याय 31 से; किस पहर का सपना कब फलता है, यह पाराशर संहिता से। अच्छा सपना बुरे के बाद आए तो अच्छा ही माना जाता है। सावधानी वाले सपने पर दान, जप या पूजा कही गई है।',
          'Good and cautionary dreams are from Prasna Marga ch. 31; when each watch bears fruit is from Parashara Samhita. A good dream that follows a bad one prevails. For a cautionary dream the text suggests charity, japa or worship.'
        )}
      </p>
      {/* Header Summary */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'स्वप्न शास्त्र — वैदिक स्वप्न दैनंदिनी व प्रतीक विश्लेषण',
                'Swapna Shastra — Vedic Dream Journal & Symbol Lens'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {pickLang(
                languageMode,
                'स्वप्न का प्रहर, तिथि, चन्द्र नक्षत्र और सक्रिय दशा के साथ स्वप्न अभिलिखित करें — पारंपरिक स्वप्न शास्त्र और शांत व्यावहारिक मनोविज्ञान का समन्वय।',
                'Record dreams with exact Prahara, Tithi, Moon Nakshatra, and active Dasha — blending classical Swapna Shastra symbolism with grounded behavioural reflection.'
              )}
            </p>
          </div>
          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums shrink-0">
            {tithiLimb?.nameHi} · {nakshatraLimb?.nameHi} · {panchang.chandraRashiHi}
          </div>
        </div>
      </section>

      {/* Two-Column Split: Composer + Classical Prahara & Symbol Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Log New Dream */}
        <form
          onSubmit={handleSaveDream}
          className="lg:col-span-7 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'नया स्वप्न दर्ज करें', 'Record a Dream')}
            </h3>
            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {dateKey}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{pickLang(languageMode, 'स्वप्न शीर्षक', 'Dream Title')}</span>
              <input aria-label="Input in Swapna Shastra View"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={pickLang(
                  languageMode,
                  'जैसे: शांत नदी और मंदिर की सीढ़ियाँ',
                  'e.g., Calm river & temple steps'
                )}
                className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>{pickLang(languageMode, 'स्वप्न का प्रहर (समय)', 'Night Watch (Prahara)')}</span>
              <select aria-label="Select option"
                value={prahara}
                onChange={(e) => setPrahara(e.target.value as DreamPraharaId)}
                className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              >
                {DREAM_PRAHARA_META.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isEn ? `${p.nameEn} (${p.timeRangeEn})` : `${p.nameHi}`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'मानसिक भाव (स्वप्न अनुभव)', 'Emotional Tone')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TONE_OPTIONS.map((opt) => {
                const active = tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTone(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? opt.labelEn : opt.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(
                languageMode,
                'मुख्य प्रतीक चुनें (अधिकतम ४)',
                'Select Key Symbols (up to 4)'
              )}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DREAM_SYMBOLS.filter((x) => !isDreamHidden(x.id)).map((sym) => {
                const active = selectedSymbols.includes(sym.id);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => toggleSymbol(sym.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-indigo-400'
                    }`}
                  >
                    {isEn ? sym.labelEn : sym.labelHi}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{pickLang(languageMode, 'स्वप्न विवरण (वैकल्पिक)', 'Dream Notes (optional)')}</span>
            <textarea aria-label="Text entry in Swapna Shastra View"
              rows={3}
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              placeholder={pickLang(
                languageMode,
                'जो दृश्य, व्यक्ति, रंग या संवाद याद हों उन्हें संक्षेप में लिखें...',
                'Briefly note the imagery, setting, or feeling you remember upon waking...'
              )}
              className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-sky-500/40"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'दशा संदर्भ:', 'Dasha context:')}{' '}
              {dasha.activeMahadasha.planet.nameHi}–{dasha.activeAntardasha.planet.nameHi}
            </span>
            <button
              type="submit"
              disabled={!title.trim() && !narrative.trim()}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {pickLang(languageMode, 'स्वप्न सहेजें', 'Save Dream Entry')}
            </button>
          </div>
        </form>

        {/* Right: Instant Classical Swapna Shastra Reference */}
        <aside className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <span className="text-xs font-medium text-sky-600 dark:text-sky-400">
              {pickLang(languageMode, 'तात्कालिक प्रहर विवेचन', 'Immediate Prahara Lens')}
            </span>
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? selectedPraharaMeta.nameEn : selectedPraharaMeta.nameHi}
            </h3>
            <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? selectedPraharaMeta.timeRangeEn : selectedPraharaMeta.timeRangeHi} ·{' '}
              {isEn
                ? selectedPraharaMeta.classicalManifestEn
                : selectedPraharaMeta.classicalManifestHi}
            </p>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mt-1">
              {isEn
                ? selectedPraharaMeta.reliabilityNoteEn
                : selectedPraharaMeta.reliabilityNoteHi}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
              {pickLang(languageMode, 'चयनित प्रतीकों का फल', 'Selected Symbol Meanings')}
            </h4>
            {selectedSymbolMetas.length === 0 ? (
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(
                  languageMode,
                  'प्रतीकों का अर्थ देखने के लिए बाईं ओर से कोई प्रतीक चुनें।',
                  'Choose one or more symbols on the left to inspect classical meanings.'
                )}
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
                {selectedSymbolMetas.map((sym) => (
                  <div key={sym.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? sym.labelEn : sym.labelHi}
                      </span>
                      <span
                        className={`font-medium ${
                          sym.auspiciousLean === 'shubh'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : sym.auspiciousLean === 'caution'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {sym.auspiciousLean === 'shubh'
                          ? pickLang(languageMode, 'शुभ संकेत', 'Auspicious')
                          : sym.auspiciousLean === 'caution'
                          ? pickLang(languageMode, 'सजगता संकेत', 'Mindful Cue')
                          : pickLang(languageMode, 'चिंतन संकेत', 'Reflective')}
                      </span>
                    </div>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? sym.classicalMeaningEn : sym.classicalMeaningHi}
                    </p>
                    <p className="text-xs text-light-on-surface dark:text-dark-on-surface">
                      {pickLang(languageMode, 'ऐप की सलाह:', 'App’s advice:')}{' '}
                      {isEn ? sym.behaviourCueEn : sym.behaviourCueHi}
                    </p>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pickLang(languageMode, 'स्रोत:', 'Source:')} {isEn ? sym.sourceEn : sym.sourceHi}
                    </p>
                    <PlainMeaning reading={plainDreamSymbol(sym)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Saved Dream Journal + Optional Gemini AI Interpretation */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div>
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'अभिलिखित स्वप्न संग्रह', 'Dream Journal History')}{' '}
              <span className="font-mono tabular-nums text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ({entries.length})
              </span>
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              inputMode="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchQuery('');
              }}
              aria-label={pickLang(languageMode, 'स्वप्न संग्रह में खोजें', 'Search recorded dreams')}
              placeholder={pickLang(languageMode, 'खोजें (शीर्षक, नक्षत्र)...', 'Search dreams...')}
              className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
            />
            <select
              value={filterPrahara}
              onChange={(e) => setFilterPrahara(e.target.value as DreamPraharaId | 'all')}
              aria-label={pickLang(languageMode, 'प्रहर फ़िल्टर', 'Filter by Prahara')}
              className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-xs text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">{pickLang(languageMode, 'सभी प्रहर', 'All Praharas')}</option>
              {DREAM_PRAHARA_META.map((p) => (
                <option key={p.id} value={p.id}>
                  {isEn ? p.nameEn : p.nameHi}
                </option>
              ))}
            </select>
          </div>
        </div>

        {aiError && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300"
          >
            {aiError}
          </div>
        )}

        {filteredEntries.length === 0 ? (
          <div className="py-8 text-center text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {entries.length === 0
              ? pickLang(
                  languageMode,
                  'अभी कोई स्वप्न दर्ज नहीं है। ऊपर फॉर्म से अपना पहला स्वप्न सहेजें।',
                  'No dreams logged yet. Use the form above to record your first dream with Panchang coordinates.'
                )
              : pickLang(
                  languageMode,
                  'खोज मानदंड से मेल खाने वाला कोई स्वप्न नहीं मिला।',
                  'No dream entries match your current filter.'
                )}
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-light-outline-variant/70 dark:divide-dark-outline-variant/70">
            {filteredEntries.map((entry) => {
              const pMeta = DREAM_PRAHARA_META.find((p) => p.id === entry.prahara);
              const symNames = entry.symbolIds
                .map((id) => DREAM_SYMBOLS.find((s) => s.id === id))
                .filter(Boolean)
                .map((s) => (isEn ? s!.labelEn : s!.labelHi));

              return (
                <article key={entry.id} className="py-4 first:pt-1 last:pb-1 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <h4 className="text-sm sm:text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {entry.title}
                      </h4>
                      <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                        {entry.dateKey} · {isEn ? pMeta?.nameEn : pMeta?.nameHi} · {entry.tithiHi} ·{' '}
                        {entry.nakshatraHi} · {entry.mahadashaHi}–{entry.antardashaHi}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRequestAiInterpretation(entry)}
                        disabled={aiLoadingId === entry.id}
                        className="px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        {aiLoadingId === entry.id
                          ? pickLang(languageMode, 'विवेचन जारी...', 'Interpreting...')
                          : entry.aiInterpretation
                          ? pickLang(languageMode, 'पुनः व्याख्या', 'Refresh Insight')
                          : pickLang(languageMode, 'गहन स्वप्न व्याख्या', 'Deep Interpretation')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEntries(deleteSwapnaJournalEntry(entry.id))}
                        aria-label={pickLang(languageMode, 'हटाएँ', 'Delete entry')}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        {pickLang(languageMode, 'हटाएँ', 'Delete')}
                      </button>
                    </div>
                  </div>

                  {entry.narrative && (
                    <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                      {entry.narrative}
                    </p>
                  )}

                  {symNames.length > 0 && (
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pickLang(languageMode, 'प्रतीक:', 'Symbols:')} {symNames.join(' · ')}
                    </div>
                  )}

                  {entry.aiInterpretation && (
                    <div className="mt-1 pt-3 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-sky-700 dark:text-sky-300">
                          {entry.aiInterpretation.headline}
                        </span>
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {entry.aiInterpretation.classicalLens}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                          {pickLang(languageMode, 'दशा व चन्द्र संपर्क', 'Dasha & Moon Context')}
                        </span>
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {entry.aiInterpretation.dashaMoonLink}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {pickLang(languageMode, 'मनोवैज्ञानिक दृष्टि', 'Psychological Reflection')}
                        </span>
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {entry.aiInterpretation.psychologicalReflection}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                          {pickLang(languageMode, 'सौम्य व्यावहारिक अभ्यास', 'Gentle Daily Practice')}
                        </span>
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {entry.aiInterpretation.gentleAction}
                        </p>
                      </div>
                      <div className="sm:col-span-full">
                        <PlainMeaning reading={entry.aiInterpretation.plain} />
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
