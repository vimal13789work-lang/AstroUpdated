import { appNow } from '../../lib/cityTime';
import React, { useMemo, useState } from 'react';
import {
  ANUSHTHAN_MANTRA_PRESETS,
  type AnushthanPlan,
  computeAnushthanMetrics,
  formatIsoDateLocal,
  loadAnushthanPlans,
  saveAnushthanPlans,
} from '../../lib/anushthanPlanner';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface AnushthanPlannerViewProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

const DURATION_OPTIONS = [9, 11, 21, 40, 48] as const;
const TARGET_OPTIONS = [1100, 11000, 24000, 108000] as const;

export const AnushthanPlannerView: React.FC<AnushthanPlannerViewProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [plans, setPlans] = useState<AnushthanPlan[]>(() => loadAnushthanPlans());
  const [activePlanId, setActivePlanId] = useState<string>(
    () => loadAnushthanPlans()[0]?.id ?? ''
  );
  const [showCreateForm, setShowCreateForm] = useState<boolean>(
    () => loadAnushthanPlans().length === 0
  );

  // Create form state
  const [presetId, setPresetId] = useState<string>('gayatri');
  const [customTitle, setCustomTitle] = useState(ANUSHTHAN_MANTRA_PRESETS[0].titleHi);
  const [customMantra, setCustomMantra] = useState(ANUSHTHAN_MANTRA_PRESETS[0].mantraText);
  const [durationDays, setDurationDays] = useState<number>(40);
  const [targetTotalCount, setTargetTotalCount] = useState<number>(24000);
  const [startDateStr, setStartDateStr] = useState<string>(() => formatIsoDateLocal(appNow()));
  const [sankalpNote, setSankalpNote] = useState('');
  const [customAddCount, setCustomAddCount] = useState('108');

  const todayKey = useMemo(() => formatIsoDateLocal(appNow()), []);
  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) ?? plans[0] ?? null,
    [plans, activePlanId]
  );

  const metrics = useMemo(
    () => (activePlan ? computeAnushthanMetrics(activePlan, appNow()) : null),
    [activePlan]
  );

  const handleSelectPreset = (id: string) => {
    setPresetId(id);
    if (id === 'custom') {
      setCustomTitle('');
      setCustomMantra('');
      return;
    }
    const preset = ANUSHTHAN_MANTRA_PRESETS.find((p) => p.id === id);
    if (preset) {
      setCustomTitle(isEn ? preset.titleEn : preset.titleHi);
      setCustomMantra(preset.mantraText);
      setDurationDays(preset.recommendedDays);
      setTargetTotalCount(preset.recommendedTarget);
    }
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const titleHi = customTitle.trim() || (isEn ? 'Sacred Anushthan' : 'साधना अनुष्ठान');
    const mantraText = customMantra.trim() || 'ॐ';
    const safeDays = Math.max(1, Math.min(365, Math.round(durationDays)));
    const safeTarget = Math.max(108, Math.round(targetTotalCount));

    const newPlan: AnushthanPlan = {
      id: `anu-${Date.now()}`,
      titleHi,
      mantraText,
      durationDays: safeDays,
      targetTotalCount: safeTarget,
      startDateStr,
      sankalpNote: sankalpNote.trim(),
      dailyLogs: {},
      createdAtIso: new Date().toISOString(),
    };

    const next = [newPlan, ...plans];
    setPlans(next);
    saveAnushthanPlans(next);
    setActivePlanId(newPlan.id);
    setShowCreateForm(false);
    setSankalpNote('');
  };

  const handleLogJapa = (delta: number) => {
    if (!activePlan || delta === 0) return;
    const next = plans.map((p) => {
      if (p.id !== activePlan.id) return p;
      const current = p.dailyLogs[todayKey] ?? 0;
      return {
        ...p,
        dailyLogs: {
          ...p.dailyLogs,
          [todayKey]: Math.max(0, current + delta),
        },
      };
    });
    setPlans(next);
    saveAnushthanPlans(next);
  };

  const handleDeletePlan = (id: string) => {
    const next = plans.filter((p) => p.id !== id);
    setPlans(next);
    saveAnushthanPlans(next);
    if (activePlanId === id) {
      setActivePlanId(next[0]?.id ?? '');
    }
    if (next.length === 0) {
      setShowCreateForm(true);
    }
  };

  const previewDailyQuota = Math.ceil(
    Math.max(108, targetTotalCount) / Math.max(1, durationDays)
  );
  const previewDailyMalas = Math.ceil(previewDailyQuota / 108);

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Plan Switcher */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              {pickLang(
                languageMode,
                'संकल्पित जप अनुष्ठान व मण्डल साधना ट्रैकर',
                'Vow-Based Japa Anushthan & Mandala Planner',
                'Anushthan & Purashcharan Tracker'
              )}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(
                languageMode,
                '४०-दिवसीय अनुष्ठान व पुरश्चरण योजना',
                '40-Day Anushthan & Mandala Japa Planner',
                'Anushthan & Mandala Japa Planner'
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:opacity-95 transition-opacity self-start md:self-auto"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {showCreateForm ? 'close' : 'add'}
            </span>
            <span>
              {showCreateForm
                ? isEn
                  ? 'Cancel'
                  : 'बंद करें'
                : isEn
                  ? 'New Anushthan Vow'
                  : 'नया अनुष्ठान संकल्प'}
            </span>
          </button>
        </div>

        {/* Existing Anushthan Tabs */}
        {plans.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {plans.map((p) => {
              const isSelected = activePlan?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePlanId(p.id);
                    setShowCreateForm(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {p.titleHi} · {p.durationDays}d
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Create New Anushthan Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreatePlan}
          className="rounded-2xl border border-amber-500/35 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4"
        >
          <h3 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Take a New Anushthan Sankalp' : 'नया अनुष्ठान संकल्प प्रारंभ करें'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Mantra / Path Template' : 'मंत्र या पाठ चुनें'}
              </span>
              <select aria-label="Select option"
                value={presetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
              >
                {ANUSHTHAN_MANTRA_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isEn ? p.titleEn : p.titleHi}
                  </option>
                ))}
                <option value="custom">
                  {isEn ? 'Custom Mantra / Path' : 'कस्टम मंत्र / स्तोत्र'}
                </option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Anushthan Title' : 'अनुष्ठान का नाम'}
              </span>
              <input aria-label="Input in Anushthan Planner View"
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={isEn ? 'e.g. 40-Day Gayatri Mandala' : 'जैसे: ४०-दिवसीय गायत्री साधना'}
                className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1.5 md:col-span-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Mantra Text' : 'संकल्पित मंत्र'}
              </span>
              <input aria-label="Input in Anushthan Planner View"
                type="text"
                required
                value={customMantra}
                onChange={(e) => setCustomMantra(e.target.value)}
                className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Duration (Days)' : 'अवधि (दिन)'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DURATION_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationDays(d)}
                    className={`px-3 py-1.5 rounded-lg font-mono tabular-nums font-bold border ${
                      durationDays === d
                        ? 'bg-amber-600 text-white border-transparent'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
                <input aria-label="Enter numeric value"
                  type="number"
                  min={1}
                  max={365}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value) || 40)}
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Total Japa Count Target' : 'कुल जप लक्ष्य'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTargetTotalCount(t)}
                    className={`px-2.5 py-1.5 rounded-lg font-mono tabular-nums font-bold border ${
                      targetTotalCount === t
                        ? 'bg-amber-600 text-white border-transparent'
                        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                    }`}
                  >
                    {t.toLocaleString('en-IN')}
                  </button>
                ))}
                <input aria-label="Enter numeric value"
                  type="number"
                  min={108}
                  step={108}
                  value={targetTotalCount}
                  onChange={(e) => setTargetTotalCount(Number(e.target.value) || 1080)}
                  className="w-28 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums"
                />
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Start Date' : 'प्रारंभ तिथि'}
              </span>
              <input aria-label="Select date"
                type="date"
                value={startDateStr}
                onChange={(e) => setStartDateStr(e.target.value)}
                className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Personal Intention (Optional)' : 'संकल्प उद्देश्य (ऐच्छिक)'}
              </span>
              <input aria-label="Enter note"
                type="text"
                value={sankalpNote}
                onChange={(e) => setSankalpNote(e.target.value)}
                placeholder={
                  isEn
                    ? 'Peace, mental clarity, family well-being...'
                    : 'मानसिक शांति, आरोग्य व पारिवारिक कल्याण...'
                }
                className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
              />
            </label>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Daily Commitment: ${previewDailyQuota.toLocaleString('en-IN')} Japa (~${previewDailyMalas} Malas/day for ${durationDays} days)`
                : `दैनिक कोटा: प्रतिदिन ${previewDailyQuota.toLocaleString('en-IN')} जप (~${previewDailyMalas} माला प्रतिदिन, ${durationDays} दिन)`}
            </span>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              {isEn ? 'Begin Anushthan' : 'संकल्प प्रारंभ करें'}
            </button>
          </div>
        </form>
      )}

      {/* Active Anushthan Tracker */}
      {activePlan && metrics && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 Cols: Live Progress, Check-in & Mandala Calendar */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                    {activePlan.startDateStr} → {metrics.endDateStr} · {activePlan.durationDays}{' '}
                    {isEn ? 'Days' : 'दिवस'}
                  </div>
                  <h3 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {activePlan.titleHi}
                  </h3>
                  <p className="text-sm font-semibold text-light-primary dark:text-dark-primary mt-1">
                    “{activePlan.mantraText}”
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeletePlan(activePlan.id)}
                  className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error px-2.5 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant transition-colors"
                >
                  {isEn ? 'Delete' : 'हटाएँ'}
                </button>
              </div>

              {/* Overall Completion Bar */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between text-xs font-mono tabular-nums">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {metrics.completedCount.toLocaleString('en-IN')} /{' '}
                    {activePlan.targetTotalCount.toLocaleString('en-IN')}{' '}
                    {isEn ? 'Japa' : 'जप'} ({metrics.completedMalas}/{metrics.targetMalas}{' '}
                    {isEn ? 'Malas' : 'माला'})
                  </span>
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    {metrics.percentComplete}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-orange-600 transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${metrics.percentComplete}%` }}
                  />
                </div>
              </div>

              {/* Pace Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container">
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? "Today's Target" : 'आज का आवश्यक लक्ष्य'}
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {metrics.requiredDailyToday.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                    ~{metrics.requiredMalasToday} {isEn ? 'Malas' : 'माला'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container">
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Logged Today' : 'आज पूर्ण जप'}
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {metrics.todayLoggedCount.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                    {Math.floor(metrics.todayLoggedCount / 108)} {isEn ? 'Malas' : 'माला'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container">
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Remaining Days' : 'शेष दिवस'}
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {metrics.remainingDays}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                    {isEn ? `Day ${metrics.elapsedDays}/${activePlan.durationDays}` : `दिन ${metrics.elapsedDays}/${activePlan.durationDays}`}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container">
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Pace Status' : 'गति स्थिति'}
                  </div>
                  <div
                    className={`text-sm font-bold mt-0.5 ${
                      metrics.paceStatus === 'completed' || metrics.paceStatus === 'ahead'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : metrics.paceStatus === 'catch-up'
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {metrics.paceStatus === 'completed'
                      ? isEn
                        ? 'Purashcharan Complete'
                        : 'संकल्प पूर्ण!'
                      : metrics.paceStatus === 'ahead'
                        ? isEn
                          ? 'Ahead of Pace'
                          : 'लक्ष्य से आगे'
                        : metrics.paceStatus === 'catch-up'
                          ? isEn
                            ? 'Catch-Up Needed'
                            : 'अतिरिक्त जप अपेक्षित'
                          : isEn
                            ? 'On Track'
                            : 'नियमित गति'}
                  </div>
                </div>
              </div>

              {/* Quick Check-in Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                  {isEn ? 'Log Japa:' : 'आज का जप जोड़ें:'}
                </span>
                {[11, 108, 540, 1080].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleLogJapa(amt)}
                    className="px-3 min-h-[36px] rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-mono font-bold tabular-nums text-amber-900 dark:text-amber-200 transition-colors"
                  >
                    +{amt} {amt >= 108 ? `(${amt / 108}M)` : ''}
                  </button>
                ))}
                <div className="flex items-center gap-1.5 w-full sm:w-auto sm:ml-auto">
                  <input aria-label="Enter numeric value"
                    type="number"
                    min={1}
                    value={customAddCount}
                    onChange={(e) => setCustomAddCount(e.target.value)}
                    className="flex-1 sm:flex-none w-24 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-mono tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => handleLogJapa(Number(customAddCount) || 0)}
                    className="px-3.5 min-h-[36px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    {isEn ? 'Add' : 'जोड़ें'}
                  </button>
                </div>
              </div>
            </article>

            {/* Visual Day-by-Day Mandala Grid */}
            <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <h4 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Mandala Day-by-Day Grid' : 'दैनिक अनुष्ठान मण्डल तालिका'}
                </h4>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                  {isEn ? `Quota: ${metrics.baseDailyQuota}/day` : `नियमित कोटा: ${metrics.baseDailyQuota}/दिन`}
                </span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                {metrics.dayGrid.map((cell) => (
                  <div
                    key={cell.dayNumber}
                    title={`${cell.dateStr} · ${cell.loggedCount} Japa`}
                    className={`p-2 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 font-mono tabular-nums ${
                      cell.metQuota
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                        : cell.loggedCount > 0
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                          : cell.isToday
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary ring-1 ring-light-primary/50'
                            : 'border-light-outline-variant/50 dark:border-dark-outline-variant/50 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 text-light-on-surface-variant'
                    }`}
                  >
                    <span className="text-[10px] font-bold">D{cell.dayNumber}</span>
                    <span className="text-[11px] font-semibold">
                      {cell.loggedCount > 0 ? cell.loggedCount : cell.isFuture ? '·' : '0'}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </div>

          {/* Right 5 Cols: Live Panchang Sankalp Text & Completion Card */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <article className="rounded-2xl border border-amber-500/35 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {isEn ? "Today's Panchang Sankalp Anchor" : 'आज का पंचांग संकल्प पाठ'}
              </div>
              <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface font-medium">
                {isEn
                  ? `Om Vishnave Namah. On this sacred ${panchang.weekdayHi}, Vikram Samvat ${panchang.vikramSamvat}, ${panchang.purnimantaMonthHi} ${panchang.pakshaHi} ${tithiLimb?.nameHi ?? ''}, ${nakshatraLimb?.nameHi ?? ''} Nakshatra in ${panchang.city.nameHi}, I offer today's ${metrics.requiredDailyToday} Japa (${metrics.requiredMalasToday} Malas) of "${activePlan.titleHi}" with steady devotion.`
                  : `ॐ विष्णवे नमः। अद्य विक्रम संवत् ${panchang.vikramSamvat}, ${panchang.purnimantaMonthHi} मासे, ${panchang.pakshaHi}, ${tithiLimb?.nameHi ?? ''} तिथौ, ${panchang.weekdayHi}वासरे, ${nakshatraLimb?.nameHi ?? ''} नक्षत्रे, ${panchang.city.nameHi} क्षेत्रे मम "${activePlan.titleHi}" अनुष्ठान सिद्ध्यर्थं अद्य ${metrics.requiredDailyToday} संख्याक (${metrics.requiredMalasToday} माला) मंत्र जपं अहं करिष्ये।`}
              </p>
              {activePlan.sankalpNote && (
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <strong>{isEn ? 'Intention: ' : 'उद्देश्य: '}</strong>
                  {activePlan.sankalpNote}
                </div>
              )}
            </article>

            {metrics.paceStatus === 'completed' && (
              <article className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">verified</span>
                  <span>
                    {isEn ? 'Purashcharan Milestone Reached!' : 'अनुष्ठान संकल्प पूर्ण!'}
                  </span>
                </div>
                <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn
                    ? `You have completed ${metrics.completedCount.toLocaleString('en-IN')} Japa (${metrics.completedMalas} Malas). Traditional completion concludes with a quiet Dashansh (10%) Havan, Tarpan, or simple charity.`
                    : `आपने ${metrics.completedCount.toLocaleString('en-IN')} मंत्र जप (${metrics.completedMalas} माला) सफलतापूर्वक पूर्ण कर लिए हैं। शास्त्रीय परंपरा अनुसार समापन पर दशांश हवन, तर्पण अथवा सात्विक अन्न-जल दान श्रेयस्कर माना गया है।`}
                </p>
              </article>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
