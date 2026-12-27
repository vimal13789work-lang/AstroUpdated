import { appNow } from '../../lib/cityTime';
import React, { useState } from 'react';
import { isHidden } from '../../data/unverifiedFeatures';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { formatDateParam } from '../../lib/appRouter';
import {
  VRAT_DEFINITIONS,
  VratDefinition,
  loadVratLogs,
  saveVratLog,
  deleteVratLog,
  VratLogEntry,
} from '../../lib/vratLibrary';

interface VratRemindersViewProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
  /** true: व्रत की विधि, सामग्री और मंत्र (सिर्फ़ पॉपअप) */
  showGuide?: boolean;
}

export const VratRemindersView: React.FC<VratRemindersViewProps> = ({
  panchang,
  languageMode,
  showGuide = !isHidden('vrat-guide'),
}) => {
  const isEn = languageMode === 'en';

  const [selectedVratId, setSelectedVratId] = useState<string>(VRAT_DEFINITIONS[0].id);
  const [vratLogs, setVratLogs] = useState<VratLogEntry[]>(() => loadVratLogs());
  const [customNote, setCustomNote] = useState('');
  const [targetDateKey, setTargetDateKey] = useState<string>(() => formatDateParam(appNow()));

  const activeVrat: VratDefinition =
    VRAT_DEFINITIONS.find((v) => v.id === selectedVratId) ?? VRAT_DEFINITIONS[0];

  // Detect upcoming fast based on Panchang Tithi or weekday
  const tithiName = panchang.limbs.find((l) => l.key === 'tithi')?.nameHi || '';
  const isEkadashiToday = tithiName.includes('एकादशी');
  const isPurnimaToday = tithiName.includes('पूर्णिमा');
  const isAmavasyaToday = tithiName.includes('अमावस्या');
  const isTrayodashiToday = tithiName.includes('त्रयोदशी');
  const isChaturthiToday = tithiName.includes('चतुर्थी');

  const handleLogVrat = (status: 'active' | 'completed') => {
    const updated = saveVratLog({
      vratId: activeVrat.id,
      dateKey: targetDateKey,
      titleHi: activeVrat.titleHi,
      status,
      sankalpNote: customNote.trim() || `${activeVrat.deityHi} प्रीत्यर्थ व्रत संकल्प`,
    });
    setVratLogs(updated);
    setCustomNote('');
  };

  const handleDeleteLog = (id: string) => {
    setVratLogs(deleteVratLog(id));
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Today's Vrat Alert Banner */}
      <section className="rounded-xl border border-light-secondary/40 dark:border-dark-secondary/40 bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
              {isEn ? 'Vrat & Fasting Intelligence' : 'व्रत, उपवास एवं संकल्प अनुस्मारक'}
            </div>
            <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {isEn ? 'Automatic Vrat & Tithi Radar' : 'आज की तिथि एवं व्रत अलर्ट'}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {panchang.city.nameHi} · {panchang.purnimantaMonthHi} {panchang.pakshaHi} · {tithiName} · {panchang.weekdayHi}
            </p>
          </div>
          <span className="material-symbols-outlined text-2xl text-light-secondary dark:text-dark-secondary" aria-hidden="true">
            event_upcoming
          </span>
        </div>

        {/* Live Status Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              isEkadashiToday
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">star</span>
            <span>{isEkadashiToday ? (isEn ? 'Ekadashi Today!' : 'आज एकादशी व्रत है!') : (isEn ? 'Ekadashi Next' : 'एकादशी (शीघ्र)')}</span>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              isTrayodashiToday
                ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">brightness_medium</span>
            <span>{isTrayodashiToday ? (isEn ? 'Pradosh Today!' : 'आज प्रदोष व्रत है!') : (isEn ? 'Pradosh Next' : 'प्रदोष (शीघ्र)')}</span>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              isChaturthiToday
                ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">flare</span>
            <span>{isChaturthiToday ? (isEn ? 'Sankashti Today!' : 'आज संकष्टी चतुर्थी है!') : (isEn ? 'Sankashti Next' : 'संकष्टी (शीघ्र)')}</span>
          </div>

          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              isPurnimaToday
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">dark_mode</span>
            <span>{isPurnimaToday ? (isEn ? 'Purnima Today!' : 'आज पूर्णिमा व्रत है!') : (isEn ? 'Purnima Next' : 'पूर्णिमा (शीघ्र)')}</span>
          </div>
        </div>
      </section>

      {/* Main 12-Column Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Vrat Selector & Logs (4 cols) */}
        <div className={`${showGuide ? 'lg:col-span-4' : 'lg:col-span-12'} flex flex-col gap-4`}>
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Select a fast' : 'व्रत चुनें'}
            </h3>
            <div className="flex flex-col gap-2">
              {VRAT_DEFINITIONS.map((vrat) => {
                const active = vrat.id === activeVrat.id;
                return (
                  <button
                    key={vrat.id}
                    type="button"
                    onClick={() => setSelectedVratId(vrat.id)}
                    className={`text-left p-3.5 rounded-xl border transition-colors ${
                      active
                        ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {vrat.titleHi}
                    </div>
                    <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                      {vrat.frequencyHi}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Digital Vrat Sankalp & History Log */}
          <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'My Vrat Sankalp & History' : 'मेरे व्रत संकल्प एवं इतिहास'}
            </h3>
            
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Fast Date' : 'व्रत तिथि'}
                </span>
                <input aria-label="Select date"
                  type="date"
                  value={targetDateKey}
                  onChange={(e) => setTargetDateKey(e.target.value)}
                  className="min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 text-xs text-light-on-surface dark:text-dark-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Personal Sankalp Note (Optional)' : 'संकल्प उद्देश्य / व्यक्तिगत नोट'}
                </span>
                <input aria-label="उदा. पारिवारिक सुख-शांति हेतु निर्जल/फलाहार व्रत"
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="उदा. पारिवारिक सुख-शांति हेतु निर्जल/फलाहार व्रत"
                  className="min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 text-xs text-light-on-surface dark:text-dark-on-surface"
                />
              </label>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleLogVrat('active')}
                  className="flex-1 py-2 rounded-lg bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary text-xs font-semibold hover:opacity-95"
                >
                  {isEn ? 'Start Fast (Sankalp)' : 'व्रत संकल्प लें'}
                </button>
                <button
                  type="button"
                  onClick={() => handleLogVrat('completed')}
                  className="flex-1 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95"
                >
                  {isEn ? 'Mark Completed' : 'पूर्ण हुआ'}
                </button>
              </div>
            </div>

            {/* Log History */}
            {vratLogs.length > 0 && (
              <div className="flex flex-col gap-2 mt-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant max-h-56 overflow-y-auto overscroll-contain">
                <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Logged Fasts' : 'सहेजे गए व्रत लॉग'}
                </div>
                {vratLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {log.titleHi}
                      </div>
                      <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                        {log.dateKey} · {log.sankalpNote}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error shrink-0 transition-colors"
                      aria-label="Delete log"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Details & Guidelines (8 cols) */}
        {showGuide && <div className="lg:col-span-8 flex flex-col gap-5">
          <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-6 flex flex-col gap-5">
            <header className="border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
              <div className="text-xs font-semibold text-light-secondary dark:text-dark-secondary">
                {activeVrat.deityHi} · {activeVrat.frequencyHi}
              </div>
              <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-1">
                {activeVrat.titleHi}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {activeVrat.subtitleHi}
              </p>
            </header>

            {/* Significance */}
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xs font-semibold uppercase text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Spiritual Significance' : 'व्रत का आध्यात्मिक महत्व'}
              </h3>
              <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                {activeVrat.significanceHi}
              </p>
            </div>

            {/* Timing / Vidhi Tip */}
            <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface">
              <span className="font-semibold text-light-primary dark:text-dark-primary">
                {isEn ? 'Timing & Observance: ' : 'समय व नियम: '}
              </span>
              {activeVrat.timingTipHi}
            </div>

            {/* Rules / Steps */}
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-semibold uppercase text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Fasting Rules & Guidelines' : 'व्रत के नियम एवं चरण'}
              </h3>
              <ul className="flex flex-col gap-1.5 list-disc pl-4 text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {activeVrat.rulesHi.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>

            {/* Pooja Samagri Checklist */}
            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="text-xs font-semibold uppercase text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Required Pooja Samagri' : 'पूजन सामग्री सूची'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {activeVrat.poojaSamagriHi.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[15px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                      check_circle
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mantras */}
            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="text-xs font-semibold uppercase text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Recommended Mantras During Fast' : 'व्रत के दौरान जपणीय मंत्र'}
              </h3>
              <div className="flex flex-col gap-2">
                {activeVrat.mantrasHi.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-medium text-light-primary dark:text-dark-primary font-mono tabular-nums"
                  >
                    {m}
                  </div>
                ))}
              </div>
            </div>
          </article>
        </div>}
      </section>
    </div>
  );
};
