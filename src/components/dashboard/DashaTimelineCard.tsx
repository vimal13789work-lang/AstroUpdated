import { getPreferredScrollBehavior } from '../../lib/uxEnhancements';
import React, { useMemo, useState } from 'react';
import {
  DashaPlanetKey,
  DashaPlanetMeta,
  VimshottariResult,
  formatShortHindiDate,
} from '../../lib/vimshottariDasha';
import { KundaliData } from '../../lib/vedicKundali';
import { AppLanguageMode } from '../../lib/i18n';
import { AntardashaTransitionAlertInfo } from '../../lib/antardashaTransitionAlert';
import { WorkspaceTabId } from '../../types/navigation';

export interface DashaTimelineCardProps {
  dasha: VimshottariResult;
  kundali?: KundaliData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  onNavigate?: (tab: WorkspaceTabId) => void;
  onOpenShareStudio?: () => void;
  transitionAlert?: AntardashaTransitionAlertInfo | null;
  isAlertPreviewActive?: boolean;
  onToggleTransitionAlertPreview?: () => void;
  className?: string;
}

export type TimelineHorizonMode = '12m' | '24m' | 'activeMaha';

export interface TimelineMilestone {
  id: string;
  kind: 'active_now' | 'antar_shift' | 'maha_shift';
  date: Date;
  dateStrHi: string;
  dateStrEn: string;
  daysUntil: number;
  countdownHi: string;
  countdownEn: string;
  fromMahaPlanet: DashaPlanetMeta;
  toMahaPlanet: DashaPlanetMeta;
  fromAntarPlanet?: DashaPlanetMeta;
  toAntarPlanet: DashaPlanetMeta;
  titleHi: string;
  titleEn: string;
  psychologicalShiftHi: string;
  psychologicalShiftEn: string;
  mindsetThemeHi: string;
  mindsetThemeEn: string;
  preparationTipHi: string;
  preparationTipEn: string;
  mantraHi: string;
  progressPct?: number;
  isWithin12Months: boolean;
}

const PLANET_EN_NAMES: Record<DashaPlanetKey, string> = {
  sun: 'Sun (Surya)',
  moon: 'Moon (Chandra)',
  mars: 'Mars (Mangal)',
  mercury: 'Mercury (Budha)',
  jupiter: 'Jupiter (Guru)',
  venus: 'Venus (Shukra)',
  saturn: 'Saturn (Shani)',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

const PLANET_PSYCHOLOGY_THEMES: Record<
  DashaPlanetKey,
  {
    themeHi: string;
    themeEn: string;
    mindsetHi: string;
    mindsetEn: string;
    preparationHi: string;
    preparationEn: string;
  }
> = {
  sun: {
    themeHi: 'आत्मबल, सत्यनिष्ठा, अधिकार और स्पष्ट उद्देश्य',
    themeEn: 'Sovereign clarity, self-identity, and purposeful leadership',
    mindsetHi: 'निर्णयों में स्पष्टता और व्यक्तिगत दायित्व स्वीकारने की मानसिकता',
    mindsetEn: 'Executive focus and unapologetic personal ownership',
    preparationHi: 'प्रातःकालीन सूर्य प्रकाश लें और संवाद में अहंकार के स्थान पर विनम्रता का अभ्यास करें।',
    preparationEn: 'Ground in early sunlight; practice conscious humility in high-stakes conversations.',
  },
  moon: {
    themeHi: 'भावनात्मक संवेदनशीलता, आत्मीयता व मानसिक पोषण',
    themeEn: 'Emotional attunement, intuitive depth, and restorative nurture',
    mindsetHi: 'पारिवारिक सौहार्द, अंतर्ज्ञान और आंतरिक शांति की खोज',
    mindsetEn: 'Empathic attunement and inner psychological sanctuary',
    preparationHi: 'रात्रि में शांत श्वास अभ्यास करें और भावनात्मक उतार-चढ़ाव में बड़े निर्णय २४ घंटे टालें।',
    preparationEn: 'Prioritize restorative sleep; allow emotional waves to settle before locking major plans.',
  },
  mars: {
    themeHi: 'साहस, संकल्प-शक्ति, सीमा-निर्धारण और तीव्र कर्म',
    themeEn: 'Kinetic drive, firm boundaries, and decisive momentum',
    mindsetHi: 'कठिन चुनौतियों का निडर सामना और लंबित कार्यों को गति देने की ऊर्जा',
    mindsetEn: 'High-drive execution and fearlessness toward constructive friction',
    preparationHi: 'नियमित व्यायाम से ऊर्जा को संतुलित रखें और वाद-विवाद में तीखे उत्तर देने से बचें।',
    preparationEn: 'Channel excess adrenaline through physical training; pause 5 seconds before reactive replies.',
  },
  mercury: {
    themeHi: 'विवेक, विश्लेषण, संवाद-कौशल और नवीन ज्ञान-अर्जन',
    themeEn: 'Intellectual agility, articulate communication, and strategic learning',
    mindsetHi: 'जिज्ञासा, व्यापारिक सूझबूझ और विचारों को व्यवस्थित करने की प्रवृत्ति',
    mindsetEn: 'Analytical synthesis, crisp expression, and adaptable curiosity',
    preparationHi: 'विचारों को लिखकर स्पष्ट करें और अत्यधिक सोचने (overthinking) के चक्र से बचें।',
    preparationEn: 'Prune mental clutter onto paper; avoid spinning small ambiguities into analysis paralysis.',
  },
  jupiter: {
    themeHi: 'प्रज्ञा, धर्मनिष्ठा, उच्च जीवन-दृष्टि और नैतिक विस्तार',
    themeEn: 'Philosophical wisdom, mentorship, and values-led expansion',
    mindsetHi: 'दीर्घकालिक आशावाद, मार्गदर्शन और समाजोपयोगी निर्णय-क्षमता',
    mindsetEn: 'Expansive perspective, generous guidance, and ethical grounding',
    preparationHi: 'स्वाध्याय (सार्थक ग्रंथों का अध्ययन) करें और अति-आशावाद में व्यावहारिक सीमाओं की अनदेखी न करें।',
    preparationEn: 'Invest 15 minutes in foundational study; anchor big visions with realistic checkpoints.',
  },
  venus: {
    themeHi: 'सौंदर्य बोध, संबंधों की मधुरता, कला व सात्विक सामंजस्य',
    themeEn: 'Relational resonance, aesthetic craft, and joyful harmony',
    mindsetHi: 'पारस्परिक कृतज्ञता, रचनात्मक विस्तार और संतुलित जीवन-सुख',
    mindsetEn: 'Collaborative grace, creative appreciation, and relational warmth',
    preparationHi: 'परिवेश को स्वच्छ व सुंदर रखें और सुख-सुविधाओं के लोभ में प्राथमिक कर्तव्यों को न टालें।',
    preparationEn: 'Refine your work sanctuary; guard against passive comfort eroding necessary discipline.',
  },
  saturn: {
    themeHi: 'अनुशासन, धैर्य, कर्म-शुद्धि और स्थायी संरचना निर्माण',
    themeEn: 'Patient mastery, realistic endurance, and durable foundations',
    mindsetHi: 'क्रमबद्ध परिश्रम, यथार्थवादी दृष्टिकोण और परिपक्व उत्तरदायित्व',
    mindsetEn: 'Stoic resilience, grounded realism, and long-range focus',
    preparationHi: 'कठिन कार्यों को छोटे दैनिक चरणों में बाँटें और निराशावादी सोच से बचें।',
    preparationEn: 'Deconstruct massive goals into tiny daily micro-habits; resist harsh self-criticism.',
  },
  rahu: {
    themeHi: 'नवीन क्षितिज, अपरंपरागत प्रयोग और तीव्र रूपांतरण',
    themeEn: 'Unorthodox exploration, bold ambition, and transformative novelty',
    mindsetHi: 'पारंपरिक सीमाओं से बाहर सोचने और नए आयाम तलाशने की तीव्र ललक',
    mindsetEn: 'Frontier thinking, rapid adaptability, and hungry innovation',
    preparationHi: 'दैनिक दिनचर्या को स्थिर रखें, भ्रामक सूचनाओं से बचें और नए निर्णयों को तथ्यों से परखें।',
    preparationEn: 'Enforce predictable sleep cycles; sanity-check speculative leaps with ground facts.',
  },
  ketu: {
    themeHi: 'अंतर्मुखी चिंतन, वैराग्य, अनासक्ति और सूक्ष्म बोध',
    themeEn: 'Contemplative stillness, detached discernment, and spiritual pruning',
    mindsetHi: 'सतही कोलाहल से मुक्ति, आंतरिक सत्य की खोज और आध्यात्मिक एकाग्रता',
    mindsetEn: 'Penetrating depth perception, essentialist simplicity, and quiet focus',
    preparationHi: 'प्रतिदिन १० मिनट मौन ध्यान करें और एकांत चाहने पर अपनों को सहजता से सूचित रखें।',
    preparationEn: 'Prune non-essential obligations; gently communicate when you need quiet space.',
  },
};

function formatCountdown(days: number, isEn: boolean): string {
  if (days <= 0) return isEn ? 'Active Now' : 'वर्तमान में सक्रिय';
  if (days === 1) return isEn ? 'Tomorrow' : 'कल';
  if (days < 30) return isEn ? `In ${days} days` : `${days} दिन बाद`;
  const months = Math.floor(days / 30.437);
  const remDays = Math.round(days - months * 30.437);
  if (months === 1) {
    return isEn
      ? remDays > 0 ? `In 1 mo ${remDays}d` : 'In 1 month'
      : remDays > 0 ? `१ माह ${remDays} दिन बाद` : '१ माह बाद';
  }
  if (remDays > 5) {
    return isEn ? `In ~${months} months` : `लगभग ${months} माह बाद`;
  }
  return isEn ? `In ${months} months` : `${months} माह बाद`;
}

export const DashaTimelineCard: React.FC<DashaTimelineCardProps> = ({
  dasha,
  kundali,
  selectedDate,
  languageMode,
  onNavigate,
  onOpenShareStudio,
  transitionAlert,
  isAlertPreviewActive = false,
  onToggleTransitionAlertPreview,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [horizon, setHorizon] = useState<TimelineHorizonMode>('12m');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const baseMs = useMemo(() => {
    const d = new Date(selectedDate);
    d.setHours(12, 0, 0, 0);
    return d.getTime();
  }, [selectedDate]);

  // Compute all upcoming milestones across active & subsequent Mahadashas
  const allMilestones = useMemo<TimelineMilestone[]>(() => {
    const list: TimelineMilestone[] = [];
    const oneYearMs = baseMs + 365.25 * 24 * 60 * 60 * 1000;
    const twoYearsMs = baseMs + 2 * 365.25 * 24 * 60 * 60 * 1000;

    const activeMaha = dasha.activeMahadasha;
    const activeAntar = dasha.activeAntardasha;

    // 1. Current Active Baseline Milestone
    const activeStartDay = new Date(activeAntar.startDate);
    const activeEndDay = new Date(activeAntar.endDate);
    const activeDaysRemain = Math.max(
      0,
      Math.round((activeEndDay.getTime() - baseMs) / (24 * 60 * 60 * 1000))
    );

    const activePsy = PLANET_PSYCHOLOGY_THEMES[activeAntar.planet.key];
    const activeMahaPsy = PLANET_PSYCHOLOGY_THEMES[activeMaha.planet.key];

    list.push({
      id: `active-${activeMaha.planet.key}-${activeAntar.planet.key}`,
      kind: 'active_now',
      date: activeStartDay,
      dateStrHi: formatShortHindiDate(activeStartDay),
      dateStrEn: activeStartDay.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      daysUntil: 0,
      countdownHi: `${activeDaysRemain} दिन शेष (${formatShortHindiDate(activeEndDay)} तक)`,
      countdownEn: `${activeDaysRemain}d remaining (until ${activeEndDay.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})`,
      fromMahaPlanet: activeMaha.planet,
      toMahaPlanet: activeMaha.planet,
      toAntarPlanet: activeAntar.planet,
      titleHi: `वर्तमान: ${activeMaha.planet.nameHi} महादशा · ${activeAntar.planet.nameHi} अन्तर्दशा`,
      titleEn: `Active: ${PLANET_EN_NAMES[activeMaha.planet.key]} / ${PLANET_EN_NAMES[activeAntar.planet.key]} Period`,
      psychologicalShiftHi: `वर्तमान मानसिक स्थिति मुख्य रूप से ${activeAntar.planet.nameHi} के प्रभाव से “${activePsy.mindsetHi}” पर केंद्रित है, जिसकी दीर्घकालिक पृष्ठभूमि “${activeMahaPsy.themeHi}” है।`,
      psychologicalShiftEn: `Your daily cognitive posture is guided by ${PLANET_EN_NAMES[activeAntar.planet.key]}'s drive for ${activePsy.mindsetEn.toLowerCase()}, within the macro current of ${activeMahaPsy.themeEn.toLowerCase()}.`,
      mindsetThemeHi: activePsy.themeHi,
      mindsetThemeEn: activePsy.themeEn,
      preparationTipHi: activePsy.preparationHi,
      preparationTipEn: activePsy.preparationEn,
      mantraHi: activeAntar.planet.mantraHi,
      progressPct: Math.round(activeAntar.progressPct),
      isWithin12Months: true,
    });

    // 2. Discover Upcoming Transitions chronologically
    const activeMahaIdx = dasha.mahadashas.findIndex(
      (m) =>
        m.planet.key === activeMaha.planet.key &&
        m.startDate.getTime() === activeMaha.startDate.getTime()
    );

    let previousAntar = activeAntar.planet;
    let previousMaha = activeMaha.planet;

    // Scan through active Mahadasha and next Mahadashas
    for (let mIdx = Math.max(0, activeMahaIdx); mIdx < dasha.mahadashas.length; mIdx++) {
      const maha = dasha.mahadashas[mIdx];
      const isNewMaha = mIdx > activeMahaIdx;

      for (const antar of maha.antardashas) {
        const startMs = antar.startDate.getTime();
        // Skip antardashas that already started before or at reference date
        if (startMs <= baseMs) {
          previousAntar = antar.planet;
          previousMaha = maha.planet;
          continue;
        }

        const daysUntil = Math.max(0, Math.round((startMs - baseMs) / (24 * 60 * 60 * 1000)));
        const isMahaSandhi =
          isNewMaha &&
          antar.startDate.getTime() === maha.startDate.getTime();

        const toPsy = PLANET_PSYCHOLOGY_THEMES[antar.planet.key];
        const fromPsy = PLANET_PSYCHOLOGY_THEMES[previousAntar.key];

        const dateStrHi = formatShortHindiDate(antar.startDate);
        const dateStrEn = antar.startDate.toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });

        const isWithin12 = startMs <= oneYearMs;

        const titleHi = isMahaSandhi
          ? `महादशा परिवर्तन: ${previousMaha.nameHi} → ${maha.planet.nameHi}`
          : `अन्तर्दशा संधि: ${previousAntar.nameHi} → ${antar.planet.nameHi}`;

        const titleEn = isMahaSandhi
          ? `Major Mahadasha Transition: ${PLANET_EN_NAMES[previousMaha.key]} → ${PLANET_EN_NAMES[maha.planet.key]}`
          : `Antardasha Shift: ${PLANET_EN_NAMES[previousAntar.key]} → ${PLANET_EN_NAMES[antar.planet.key]}`;

        const psychologicalShiftHi = isMahaSandhi
          ? `${previousMaha.nameHi} के ${previousMaha.years} वर्षीय काल की परिपक्वता के बाद ${maha.planet.nameHi} महादशा का प्रारंभ जीवन के मूल सिद्धांतों में गहरा परिवर्तन लाएगा। आपकी चेतना “${fromPsy.themeHi}” से विस्तृत होकर “${toPsy.themeHi}” की ओर अग्रसर होगी।`
          : `मानसिक प्रवाह ${previousAntar.nameHi} के “${fromPsy.mindsetHi}” से निकलकर ${antar.planet.nameHi} के “${toPsy.mindsetHi}” की ओर रूपांतरित होगा।`;

        const psychologicalShiftEn = isMahaSandhi
          ? `Concluding a ${previousMaha.years}-year chapter of ${PLANET_EN_NAMES[previousMaha.key]} and stepping into ${PLANET_EN_NAMES[maha.planet.key]}'s cycle. Your psychic core pivots from ${fromPsy.themeEn.toLowerCase()} to ${toPsy.themeEn.toLowerCase()}.`
          : `Your cognitive lens shifts from ${PLANET_EN_NAMES[previousAntar.key]}'s emphasis on ${fromPsy.mindsetEn.toLowerCase()} toward ${PLANET_EN_NAMES[antar.planet.key]}'s drive for ${toPsy.mindsetEn.toLowerCase()}.`;

        list.push({
          id: `trans-${maha.planet.key}-${antar.planet.key}-${antar.startDate.getTime()}`,
          kind: isMahaSandhi ? 'maha_shift' : 'antar_shift',
          date: antar.startDate,
          dateStrHi,
          dateStrEn,
          daysUntil,
          countdownHi: formatCountdown(daysUntil, false),
          countdownEn: formatCountdown(daysUntil, true),
          fromMahaPlanet: previousMaha,
          toMahaPlanet: maha.planet,
          fromAntarPlanet: previousAntar,
          toAntarPlanet: antar.planet,
          titleHi,
          titleEn,
          psychologicalShiftHi,
          psychologicalShiftEn,
          mindsetThemeHi: toPsy.themeHi,
          mindsetThemeEn: toPsy.themeEn,
          preparationTipHi: toPsy.preparationHi,
          preparationTipEn: toPsy.preparationEn,
          mantraHi: antar.planet.mantraHi,
          isWithin12Months: isWithin12,
        });

        previousAntar = antar.planet;
        previousMaha = maha.planet;

        // If beyond 2 years, stop accumulating to keep data fast & tight
        if (startMs > twoYearsMs && list.length >= 5) {
          break;
        }
      }

      if (maha.endDate.getTime() > twoYearsMs && list.length >= 5) {
        break;
      }
    }

    return list;
  }, [dasha, baseMs]);

  // Filter milestones based on selected horizon
  const visibleMilestones = useMemo(() => {
    if (horizon === '12m') {
      const within12 = allMilestones.filter((m) => m.isWithin12Months);
      // Guarantee at least current + next 1 upcoming transition even if next is beyond 12m
      if (within12.length <= 1 && allMilestones.length > 1) {
        return allMilestones.slice(0, 2);
      }
      return within12;
    }
    if (horizon === '24m') {
      return allMilestones.slice(0, 5);
    }
    // activeMaha: all antardashas of the current Mahadasha
    return allMilestones.filter(
      (m) =>
        m.kind === 'active_now' ||
        m.toMahaPlanet.key === dasha.activeMahadasha.planet.key
    );
  }, [allMilestones, horizon, dasha.activeMahadasha.planet.key]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const within12Count = allMilestones.filter((m) => m.isWithin12Months && m.kind !== 'active_now').length;

  return (
    <article
      aria-label={isEn ? 'Vedic Dasha Timeline' : 'दशा १२-माह समयरेखा'}
      className={`rounded-2xl border border-violet-300/80 dark:border-violet-700/80 bg-gradient-to-br from-violet-500/10 via-white to-amber-500/10 dark:from-violet-950/45 dark:via-dark-surface-container-low dark:to-amber-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden transition-all ${className} motion-reduce:transition-none`}
    >
      {/* Decorative celestial background aura */}
      <div
        className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-gradient-to-br from-indigo-500/15 via-purple-500/15 to-amber-500/15 blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Header Row */}
      <header className="flex flex-col gap-2 relative z-10">
        <div className="flex items-start gap-2.5">
          <span
            className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 via-indigo-600 to-amber-500 text-white flex items-center justify-center font-bold shadow-sm shadow-violet-500/25 shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">timeline</span>
          </span>

          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-indigo-900/80 dark:text-indigo-200/90">
              <span className="font-semibold text-violet-700 dark:text-violet-300">
                {isEn ? 'Dasha Timeline' : 'दशा संक्रमण समयरेखा'}
              </span>
              <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
                ·
              </span>
              <span>
                {isEn ? 'Next 12 Months' : 'आगामी १२ माह'}:{' '}
                <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                  {within12Count} {isEn ? (within12Count === 1 ? 'Shift' : 'Shifts') : 'संधि काल'}
                </strong>
              </span>
            </div>

            <h2 className="font-headline text-base sm:text-lg font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn ? 'Upcoming Psychological Shifts & Transitions' : 'आगामी महादशा व अन्तर्दशा परिवर्तन'}
            </h2>
          </div>
        </div>

        {/* Horizon Filter Switcher */}
        <div
          role="tablist"
          aria-label={isEn ? 'Timeline Horizon' : 'समय सीमा'}
          className="inline-flex flex-wrap p-0.5 rounded-xl bg-violet-100/70 dark:bg-violet-950/60 border border-violet-200/70 dark:border-violet-800/60 self-start text-[11px] font-semibold gap-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={horizon === '12m'}
            onClick={() => setHorizon('12m')}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${
              horizon === '12m'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white'
            } motion-reduce:transition-none`}
          >
            {isEn ? '12 Months' : '१२ माह'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={horizon === '24m'}
            onClick={() => setHorizon('24m')}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${
              horizon === '24m'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white'
            } motion-reduce:transition-none`}
          >
            {isEn ? '24 Months' : '२४ माह'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={horizon === 'activeMaha'}
            onClick={() => setHorizon('activeMaha')}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${
              horizon === 'activeMaha'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-violet-800 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Active Mahadasha' : 'सक्रिय महादशा'}
          </button>
        </div>
      </header>

      {/* Main Vertical Timeline Container */}
      <div className="relative z-10 pl-1">
        {/* Continuous Spine Line */}
        <div
          className="absolute left-4.5 top-3 bottom-4 w-0.5 bg-gradient-to-b from-violet-500 via-indigo-400 to-amber-300 dark:from-violet-400 dark:via-indigo-700 dark:to-amber-800 rounded-full"
          aria-hidden="true"
        />

        <div className="flex flex-col gap-2.5">
          {visibleMilestones.map((m) => {
            const isExpanded = expandedId === m.id;
            const isActive = m.kind === 'active_now';
            const isMaha = m.kind === 'maha_shift';

            return (
              <div key={m.id} className="relative flex items-start gap-2.5 group">
                {/* Node on the Timeline Spine */}
                <div
                  className={`relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border-2 transition-all ${
                    isActive
                      ? 'bg-gradient-to-tr from-violet-600 to-indigo-600 border-violet-200 dark:border-violet-400 text-white shadow-sm shadow-violet-500/30'
                      : isMaha
                        ? 'bg-gradient-to-tr from-amber-500 to-orange-500 border-amber-200 dark:border-amber-400 text-white shadow-sm shadow-amber-500/25'
                        : 'bg-white dark:bg-dark-surface-container border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                  } motion-reduce:transition-none`}
                  aria-hidden="true"
                >
                  {isActive ? (
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">adjust</span>
                  ) : isMaha ? (
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">stars</span>
                  ) : (
                    <span className="text-sm select-none">{m.toAntarPlanet.symbol}</span>
                  )}
                </div>

                {/* Milestone Detail Card */}
                <div
                  onClick={() => toggleExpand(m.id)}
                  className={`flex-1 min-w-0 rounded-xl p-3 transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-white/90 dark:bg-dark-surface-container/90 border-violet-300/90 dark:border-violet-700/80 shadow-xs'
                      : isMaha
                        ? 'bg-amber-500/10 dark:bg-amber-950/35 border-amber-300/80 dark:border-amber-700/60 hover:bg-amber-500/15'
                        : 'bg-white/75 dark:bg-dark-surface-container/70 border-indigo-200/80 dark:border-indigo-800/60 hover:bg-white/95 dark:hover:bg-dark-surface-container'
                  } motion-reduce:transition-none`}
                >
                  {/* Card Header Row: Date / Status & Countdown */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-mono tabular-nums text-indigo-900/80 dark:text-indigo-200/90">
                      <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                        {isEn ? m.dateStrEn : m.dateStrHi}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? m.countdownEn : m.countdownHi}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isMaha && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300/50 dark:border-amber-700/50">
                          {isEn ? 'Major Mahadasha Shift' : 'प्रमुख महादशा संधि'}
                        </span>
                      )}
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border border-indigo-300/50 dark:border-indigo-700/50">
                          {isEn ? 'Running Phase' : 'सक्रिय चरण'}
                        </span>
                      )}
                      <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-indigo-600 transition-colors" aria-hidden="true">
                        {isExpanded ? 'expand_less' : 'expand_more'}
                      </span>
                    </div>
                  </div>

                  {/* Title & Planetary Shift */}
                  <h3 className="font-headline text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {isEn ? m.titleEn : m.titleHi}
                  </h3>

                  {/* Progress Bar for Active Phase */}
                  {isActive && typeof m.progressPct === 'number' && (
                    <div className="mt-1.5 mb-1.5 flex flex-col gap-1 max-w-md">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span>{isEn ? 'Antardasha Elapsed' : 'अन्तर्दशा पूर्णता'}</span>
                        <span className="font-bold">{m.progressPct}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-amber-500 transition-all motion-reduce:transition-none"
                          style={{ width: `${Math.max(4, Math.min(100, m.progressPct))}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Concise Human-Readable Psychological Shift Summary */}
                  <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug mt-1 font-medium">
                    {isEn ? m.psychologicalShiftEn : m.psychologicalShiftHi}
                  </p>

                  {/* Active Phase Deep Detail Expansion Trigger */}
                  {isActive && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const el = document.getElementById('home-dasha-psychology');
                          if (el) {
                            el.scrollIntoView({ behavior: getPreferredScrollBehavior() });
                          }
                          window.dispatchEvent(new CustomEvent('astropi:expand-dasha-detail'));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/90 dark:bg-indigo-950/60 text-[11px] font-semibold text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors shadow-2xs"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          psychology
                        </span>
                        <span>{isEn ? 'Expand Deep Dasha Detail ↑' : 'गहन दशा मनोविज्ञान विश्लेषण खोलें ↑'}</span>
                      </button>
                    </div>
                  )}

                  {/* Expandable Psychological Nuance & Preparation */}
                  {isExpanded && (
                    <div className="mt-2.5 pt-2.5 border-t border-indigo-100 dark:border-indigo-900/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-indigo-500/8 dark:bg-indigo-950/40 border border-indigo-300/70 dark:border-indigo-800/60 flex flex-col gap-1">
                        <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">psychology</span>
                          <span>{isEn ? 'Mindset & Cognitive Focus' : 'मानसिक विषय व चेतना'}</span>
                        </span>
                        <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
                          {isEn ? m.mindsetThemeEn : m.mindsetThemeHi}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-lg bg-amber-500/10 dark:bg-amber-950/40 border border-amber-300/70 dark:border-amber-800/60 flex flex-col gap-1">
                        <span className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">self_improvement</span>
                          <span>{isEn ? 'Preparation & Grounding' : 'तैयारी व मानसिक संतुलन'}</span>
                        </span>
                        <p className="text-amber-950 dark:text-amber-100 leading-snug font-medium">
                          {isEn ? m.preparationTipEn : m.preparationTipHi}
                        </p>
                      </div>

                      <div className="sm:col-span-2 p-2 rounded-lg bg-purple-500/10 dark:bg-purple-950/35 border border-purple-300/70 dark:border-purple-800/50 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-purple-900 dark:text-purple-300">
                            {isEn ? 'Transition Peace Mantra:' : 'संधि शांति मंत्र:'}
                          </span>
                          <span className="font-mono tabular-nums text-purple-950 dark:text-purple-100 font-medium">
                            {m.mantraHi}
                          </span>
                        </div>
                        <span className="text-[11px] text-purple-800/80 dark:text-purple-300/80">
                          {isEn ? `Deity: ${m.toAntarPlanet.deityHi}` : `आराध्य: ${m.toAntarPlanet.deityHi}`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Strip */}
      <footer className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-2.5 text-xs relative z-10">
        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {transitionAlert && !transitionAlert.isWithinWindow
            ? isEn
              ? `7-day Transition Alert armed for ${transitionAlert.incomingShortEn} (${transitionAlert.eventDateStrEn}).`
              : `${transitionAlert.incomingAntar.nameHi} अन्तर्दशा से ७ दिन पूर्व संधि अलर्ट (${transitionAlert.eventDateStrHi}) स्वतः सक्रिय होगा।`
            : isEn
              ? 'Transitions derived from Parashari Vimshottari 120-year system based on your birth Nakshatra.'
              : 'पराशरी विंशोत्तरी दशा चक्र (जन्म नक्षत्र भोग्य दशा) पर आधारित समय-सारणी।'}
        </span>

        <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto shrink-0">
          {transitionAlert && onToggleTransitionAlertPreview && (
            <button
              type="button"
              onClick={onToggleTransitionAlertPreview}
              className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                notifications_active
              </span>
              <span>
                {transitionAlert.isWithinWindow
                  ? isEn
                    ? 'Show 7-Day Alert'
                    : '७-दिन अलर्ट दिखाएँ'
                  : isAlertPreviewActive
                    ? isEn
                      ? 'Close Alert Preview'
                      : 'अलर्ट पूर्वावलोकन बंद करें'
                    : isEn
                      ? 'Preview 7-Day Alert'
                      : '७-दिन अलर्ट पूर्वावलोकन'}
              </span>
            </button>
          )}

          {onOpenShareStudio && (
            <button
              type="button"
              onClick={onOpenShareStudio}
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              title={isEn ? 'Generate shareable image' : 'शेयर करने योग्य कार्ड बनाएँ'}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                auto_awesome_mosaic
              </span>
              <span>{isEn ? 'Share Dasha Image' : 'दशा शेयर कार्ड'}</span>
            </button>
          )}

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('kundali')}
              className="inline-flex items-center gap-1 font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors group"
            >
              <span>{isEn ? 'Full Visual Dasha Calendar' : 'विस्तृत दशा कैलेंडर देखें'}</span>
              <span
                className="material-symbols-outlined text-[15px] group-hover:translate-x-0.5 transition-transform motion-reduce:transition-none"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </button>
          )}
        </div>
      </footer>
    </article>
  );
};
