import { PlainMeaning } from '../common/PlainMeaning';
import { buildComprehensiveDashaAnalysis } from '../../lib/vedicDashaPsychology';
import { getPreferredScrollBehavior } from '../../lib/uxEnhancements';
import React, { useEffect, useMemo, useState } from 'react';
import {
  DashaPlanetKey,
  VimshottariResult,
  buildDashaBhuktiGuidance,
  formatShortHindiDate,
} from '../../lib/vimshottariDasha';
import { KundaliData, KundaliPlanetPosition } from '../../lib/vedicKundali';
import { AppLanguageMode } from '../../lib/i18n';
import { WorkspaceTabId } from '../../types/navigation';
import { ExpandableDashaDetailView } from './ExpandableDashaDetailView';

export interface DashaPsychologyInsightCardProps {
  dasha: VimshottariResult;
  kundali: KundaliData;
  selectedDate?: Date;
  languageMode: AppLanguageMode;
  onNavigate?: (tab: WorkspaceTabId) => void;
  onOpenShareStudio?: () => void;
  className?: string;
}

const PLANET_NAME_EN_MAP: Record<DashaPlanetKey, string> = {
  sun: 'Sun (Surya)',
  moon: 'Moon (Chandra)',
  mars: 'Mars (Mangal)',
  mercury: 'Mercury (Budha)',
  jupiter: 'Jupiter (Guru)',
  venus: 'Venus (Shukra)',
  saturn: 'Saturn (Shani)',
  rahu: 'Rahu (North Node)',
  ketu: 'Ketu (South Node)',
};

const PLANET_PSYCHOLOGY_EN: Record<
  DashaPlanetKey,
  {
    archetype: string;
    coreDrive: string;
    cognitiveStrength: string;
    stressWatchout: string;
    groundingPractice: string;
  }
> = {
  sun: {
    archetype: 'Sovereign Purpose & Identity',
    coreDrive: 'Seeking authentic self-expression, clear leadership, and alignment with personal truth.',
    cognitiveStrength: 'Decisive clarity, steady personal accountability, and natural executive focus.',
    stressWatchout: 'Defensive pride or impatience when others do not move at your pace.',
    groundingPractice: 'Absorb early morning sunlight for 10 minutes; practice conscious humility in conversations.',
  },
  moon: {
    archetype: 'Emotional Receptivity & Attunement',
    coreDrive: 'Deepened sensitivity, nurturing domestic connection, and seeking emotional equilibrium.',
    cognitiveStrength: 'Intuitive empathy, emotional intelligence, and empathetic pattern recognition.',
    stressWatchout: 'Overthinking minor emotional shifts or making major commitments while mood-depleted.',
    groundingPractice: 'Delay major decisions by 24 hours when emotionally charged; take soothing evening breathwork.',
  },
  mars: {
    archetype: 'Kinetic Drive & Courageous Boundaries',
    coreDrive: 'Channelling raw willpower into tangible accomplishments, physical initiative, and firm boundaries.',
    cognitiveStrength: 'Fearless problem confrontation, high energy execution, and swift task momentum.',
    stressWatchout: 'Impulsive irritability, speaking sharply in debates, or burning through physical reserves.',
    groundingPractice: 'Discharge kinetic tension through structured exercise; pause 5 seconds before replying under tension.',
  },
  mercury: {
    archetype: 'Analytical Synthesis & Intellectual Agility',
    coreDrive: 'Exploring new concepts, refining communicative precision, and organizing complex systems.',
    cognitiveStrength: 'Sharp analytical problem-solving, witty adaptability, and clear written expression.',
    stressWatchout: 'Analysis paralysis, cognitive restlessness, or overcomplicating straightforward situations.',
    groundingPractice: 'Journal thoughts into 3 concise bullet points; spend time barefoot in nature to ground the mental chatter.',
  },
  jupiter: {
    archetype: 'Wisdom, Mentorship & Ethical Expansion',
    coreDrive: 'Elevating life perspective, seeking philosophical truth, ethical growth, and giving guidance.',
    cognitiveStrength: 'Big-picture strategic discernment, generous optimism, and values-aligned decision making.',
    stressWatchout: 'Overpromising timelines out of boundless enthusiasm or overlooking granular operational details.',
    groundingPractice: 'Read 15 minutes of foundational wisdom literature; anchor big ideas with concrete daily checklists.',
  },
  venus: {
    archetype: 'Aesthetic Refinement & Relational Harmony',
    coreDrive: 'Cultivating emotional resonance, creative refinement, mutual appreciation, and beauty in daily life.',
    cognitiveStrength: 'Diplomatic grace, creative synthesis, and the ability to build joyful rapport.',
    stressWatchout: 'Avoiding necessary confrontations to maintain superficial harmony, or succumbing to passive indulgence.',
    groundingPractice: 'Practice direct yet warm honesty; maintain a clutter-free, beautiful sanctuary for your creative work.',
  },
  saturn: {
    archetype: 'Endurance, Realism & Structural Mastery',
    coreDrive: 'Building durable foundations through patient discipline, ethical duty, and long-term perseverance.',
    cognitiveStrength: 'Stoic resilience, realistic risk assessment, and unmatched staying power under pressure.',
    stressWatchout: 'Excessive self-criticism, cynical pessimism, or feeling isolated under the weight of responsibilities.',
    groundingPractice: 'Break heavy burdens into tiny repeatable micro-habits; acknowledge incremental daily wins.',
  },
  rahu: {
    archetype: 'Unorthodox Innovation & Ambitious Exploration',
    coreDrive: 'Breaking conventional boundaries, exploring frontier domains, and accelerating personal transformation.',
    cognitiveStrength: 'Bold out-of-the-box thinking, swift pattern absorption, and fearlessness toward the unfamiliar.',
    stressWatchout: 'Information overload, chasing illusory shortcuts, or feeling chronic mental agitation.',
    groundingPractice: 'Strictly limit digital noise and doom-scrolling; ground routines with predictable wake and sleep hours.',
  },
  ketu: {
    archetype: 'Subtle Discernment & Contemplative Liberation',
    coreDrive: 'Pruning unnecessary external noise, spiritual introspection, and seeking genuine inner stillness.',
    cognitiveStrength: 'Penetrating depth perception, non-attachment to ego drama, and acute spiritual intuition.',
    stressWatchout: 'Silent self-isolation, sudden emotional apathy, or neglecting practical social obligations.',
    groundingPractice: 'Practice 10 minutes of silent meditation daily; gently communicate with loved ones when you need quiet space.',
  },
};

const HOUSE_PSYCHOLOGY_THEMES: Record<
  number,
  {
    nameHi: string;
    nameEn: string;
    domainHi: string;
    domainEn: string;
  }
> = {
  1: {
    nameHi: 'प्रथम भाव (तनु)',
    nameEn: '1st House (Tanu)',
    domainHi: 'आत्म-पहचान, व्यक्तिगत ऊर्जा और नई जीवन दिशा',
    domainEn: 'Core identity, vitality, and personal agency',
  },
  2: {
    nameHi: 'द्वितीय भाव (धन)',
    nameEn: '2nd House (Dhana)',
    domainHi: 'आत्म-सम्मान, वाणी, मूल्यबोध और संसाधन सुरक्षा',
    domainEn: 'Self-worth, authentic speech, and resource stability',
  },
  3: {
    nameHi: 'तृतीय भाव (सहज)',
    nameEn: '3rd House (Sahaja)',
    domainHi: 'साहस, मानसिक गति, पहल और संप्रेषण क्षमता',
    domainEn: 'Courage, cognitive velocity, and communication drive',
  },
  4: {
    nameHi: 'चतुर्थ भाव (सुख)',
    nameEn: '4th House (Sukha)',
    domainHi: 'आंतरिक सुख, भावनात्मक आधार, मातृत्व और मानसिक शांति',
    domainEn: 'Emotional foundation, psychological refuge, and inner peace',
  },
  5: {
    nameHi: 'पंचम भाव (बुद्धि)',
    nameEn: '5th House (Buddhi)',
    domainHi: 'सृजनात्मक प्रज्ञा, मौलिक विचार और आनंदमय अंतर्ज्ञान',
    domainEn: 'Creative intellect, intuitive joy, and expressive spark',
  },
  6: {
    nameHi: 'षष्ठ भाव (रिपु)',
    nameEn: '6th House (Ripu)',
    domainHi: 'चुनौती समाधान, अनुशासित कर्मयोग और मानसिक लचीलापन',
    domainEn: 'Problem resolution, daily discipline, and crisis resilience',
  },
  7: {
    nameHi: 'सप्तम भाव (जाया)',
    nameEn: '7th House (Jaya)',
    domainHi: 'पारस्परिक सामंजस्य, सहयोगात्मक समझ और संबंधों का दर्पण',
    domainEn: 'Relational balance, shared empathy, and interpersonal mirror',
  },
  8: {
    nameHi: 'अष्टम भाव (रंध्र)',
    nameEn: '8th House (Randhra)',
    domainHi: 'मनोवैज्ञानिक रूपांतरण, गुप्त सत्य और गहन आंतरिक अन्वेषण',
    domainEn: 'Psychological alchemy, shadow integration, and depth discovery',
  },
  9: {
    nameHi: 'नवम भाव (धर्म)',
    nameEn: '9th House (Dharma)',
    domainHi: 'उच्च जीवन-दृष्टि, मूल्य-आधारित सोच, गुरु-मार्गदर्शन व ज्ञान',
    domainEn: 'Guiding wisdom, ethical worldview, and philosophical purpose',
  },
  10: {
    nameHi: 'दशम भाव (कर्म)',
    nameEn: '10th House (Karma)',
    domainHi: 'सामाजिक उत्तरदायित्व, नेतृत्व, कार्य-प्रतिष्ठा और लक्ष्य-निष्ठा',
    domainEn: 'Vocation, public accountability, and purposeful authority',
  },
  11: {
    nameHi: 'एकादश भाव (लाभ)',
    nameEn: '11th House (Labha)',
    domainHi: 'दीर्घकालिक आकांक्षाएँ, मित्र-सद्भाव और सामूहिक प्रभाव',
    domainEn: 'Aspirational horizon, collective ideals, and collaborative gains',
  },
  12: {
    nameHi: 'द्वादश भाव (मोक्ष)',
    nameEn: '12th House (Moksha)',
    domainHi: 'अचेतन मन का विश्राम, आध्यात्मिक समर्पण और एकांत चिंतन',
    domainEn: 'Subconscious release, spiritual recharge, and contemplative stillness',
  },
};

export const DashaPsychologyInsightCard: React.FC<DashaPsychologyInsightCardProps> = ({
  dasha,
  kundali,
  languageMode,
  onNavigate,
  onOpenShareStudio,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [activeTab, setActiveTab] = useState<'overview' | 'shadows' | 'grounding'>('overview');
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Listen for external trigger to expand Dasha detail (e.g. from timeline or other cards)
  useEffect(() => {
    const handleExternalExpand = () => setIsExpanded(true);
    window.addEventListener('astropi:expand-dasha-detail', handleExternalExpand);
    return () => window.removeEventListener('astropi:expand-dasha-detail', handleExternalExpand);
  }, []);

  const maha = dasha.activeMahadasha.planet;
  const antar = dasha.activeAntardasha.planet;

  const plainDasha = useMemo(() => buildComprehensiveDashaAnalysis(dasha, kundali).plain, [dasha, kundali]);

  // Compute classical Dasha-Bhukti guidance & synthesis
  const guidance = useMemo(() => buildDashaBhuktiGuidance(maha, antar), [maha, antar]);

  // Natal placements of Maha and Antar lords in user's birth chart
  const mahaNatal = useMemo<KundaliPlanetPosition | undefined>(
    () => kundali.planets.find((p) => p.key === maha.key),
    [kundali.planets, maha.key]
  );
  const antarNatal = useMemo<KundaliPlanetPosition | undefined>(
    () => kundali.planets.find((p) => p.key === antar.key),
    [kundali.planets, antar.key]
  );

  const mahaHouseTheme = mahaNatal ? HOUSE_PSYCHOLOGY_THEMES[mahaNatal.house] : null;
  const antarHouseTheme = antarNatal ? HOUSE_PSYCHOLOGY_THEMES[antarNatal.house] : null;

  const mahaEn = PLANET_PSYCHOLOGY_EN[maha.key];
  const antarEn = PLANET_PSYCHOLOGY_EN[antar.key];

  // Synthesis combining macro life cycle (Mahadasha) and micro mental trigger (Antardasha)
  const synthesisSummary = useMemo(() => {
    if (isEn) {
      if (maha.key === antar.key) {
        return `You are in the pure self-subperiod of ${PLANET_NAME_EN_MAP[maha.key]}. The ${mahaEn.archetype} archetype is operating at full intensity, inviting you to embody ${mahaEn.coreDrive.toLowerCase()} ${
          mahaHouseTheme
            ? `This macro cycle is fundamentally anchored in your natal ${mahaHouseTheme.nameEn} (${mahaHouseTheme.domainEn}).`
            : ''
        }`;
      }
      return `${PLANET_NAME_EN_MAP[maha.key]} sets your long-range psychological terrain of ${mahaEn.archetype.toLowerCase()}, while ${PLANET_NAME_EN_MAP[antar.key]} acts as your current active cognitive trigger. ${antarEn.coreDrive} ${
        mahaHouseTheme && antarHouseTheme
          ? `Your natal chart connects your ${mahaHouseTheme.nameEn} (${mahaHouseTheme.domainEn}) with your ${antarHouseTheme.nameEn} (${antarHouseTheme.domainEn}).`
          : ''
      }`;
    }

    if (maha.key === antar.key) {
      return `${maha.nameHi} की स्व-अन्तर्दशा में आपका मन सीधे “${maha.mahadashaThemeHi}” के केंद्रीय सत्य से जुड़ा है। ${
        mahaHouseTheme
          ? `आपकी जन्म कुंडली में यह प्रभाव मुख्य रूप से आपके ${mahaHouseTheme.nameHi} (${mahaHouseTheme.domainHi}) के माध्यम से व्यक्त हो रहा है।`
          : ''
      } यह समय बाहरी व्याकुलता छोड़कर अपने मूल संकल्पों को सुदृढ़ करने का श्रेष्ठ अवसर है।`;
    }

    return `${maha.nameHi} महादशा आपके भीतर दीर्घकालिक रूप से “${maha.mahadashaThemeHi}” की पृष्ठभूमि बना रही है, जबकि वर्तमान ${antar.nameHi} अन्तर्दशा दैनिक जीवन में “${antar.antardashaNuanceHi}” की चेतना को जाग्रत करती है। ${
      mahaHouseTheme && antarHouseTheme
        ? `आपकी जन्म कुंडली के अनुसार यह संयोग आपके ${mahaHouseTheme.nameHi} (${mahaHouseTheme.domainHi}) और ${antarHouseTheme.nameHi} (${antarHouseTheme.domainHi}) के बीच एक सजीव मनोवैज्ञानिक संवाद स्थापित करता है।`
        : ''
    }`;
  }, [isEn, maha, antar, mahaEn, antarEn, mahaHouseTheme, antarHouseTheme]);

  // Antardasha progress metrics
  const progressPct = Math.round(dasha.activeAntardasha.progressPct);
  const endFormatted = useMemo(() => {
    if (isEn) {
      return dasha.activeAntardasha.endDate.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      });
    }
    return formatShortHindiDate(dasha.activeAntardasha.endDate);
  }, [dasha.activeAntardasha.endDate, isEn]);

  // Harmony badge metadata
  const harmonyInfo = useMemo(() => {
    switch (guidance.harmonyTier) {
      case 'self':
        return {
          label: isEn ? 'Swabhukti · Pure Alignment' : 'स्व-अन्तर्दशा · पूर्ण तादात्म्य',
          borderClass: 'border-amber-300 dark:border-amber-700/80',
          textClass: 'text-amber-800 dark:text-amber-300',
          bgClass: 'bg-amber-500/10 dark:bg-amber-500/15',
        };
      case 'harmonious':
        return {
          label: isEn ? 'Harmonious Flow · Natural Resonance' : 'मित्र संयोग · सहज मानसिक तालमेल',
          borderClass: 'border-emerald-300 dark:border-emerald-700/80',
          textClass: 'text-emerald-800 dark:text-emerald-300',
          bgClass: 'bg-emerald-500/10 dark:bg-emerald-500/15',
        };
      case 'balanced':
        return {
          label: isEn ? 'Balanced Dynamic · Constructive Synergy' : 'सम संबंध · संतुलित ऊर्जा',
          borderClass: 'border-sky-300 dark:border-sky-700/80',
          textClass: 'text-sky-800 dark:text-sky-300',
          bgClass: 'bg-sky-500/10 dark:bg-sky-500/15',
        };
      case 'sensitive':
      default:
        return {
          label: isEn ? 'Transformative Polarity · High Growth' : 'संवेदनशील रूपांतरण · सजगता आवश्यक',
          borderClass: 'border-indigo-300 dark:border-indigo-700/80',
          textClass: 'text-indigo-800 dark:text-indigo-300',
          bgClass: 'bg-indigo-500/10 dark:bg-indigo-500/15',
        };
    }
  }, [guidance.harmonyTier, isEn]);

  const handleCopyInsight = () => {
    const textToCopy = isEn
      ? `AstroPI Dasha Psychology (${PLANET_NAME_EN_MAP[maha.key]} / ${PLANET_NAME_EN_MAP[antar.key]} Dasha)\n\n${synthesisSummary}\n\n• Cognitive Strength: ${antarEn.cognitiveStrength}\n• Stress Blindspot: ${antarEn.stressWatchout}\n• Daily Grounding Anchor: ${antarEn.groundingPractice}`
      : `AstroPI दशा मनोविज्ञान (${maha.nameHi} महादशा / ${antar.nameHi} अन्तर्दशा)\n\n${synthesisSummary}\n\n• संज्ञानात्मक बल: ${guidance.positiveBehaviourHi.join(' ')}\n• मानसिक सावधानी: ${guidance.behaviourWatchoutsHi.join(' ')}\n• दैनिक मानसिक लंगर: ${guidance.emotionalGroundingHi}`;

    navigator.clipboard?.writeText(textToCopy).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    });
  };

  return (
    <article
      aria-label={isEn ? 'Dasha Psychology and Mental Rhythm Insight' : 'दशा मनोविज्ञान एवं आंतरिक चेतना अंतर्दृष्टि'}
      className={`rounded-2xl border border-indigo-300/80 dark:border-indigo-700/80 bg-gradient-to-br from-indigo-500/10 via-white to-amber-500/10 dark:from-indigo-950/45 dark:via-dark-surface-container-low dark:to-amber-950/30 p-3.5 sm:p-4 shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden transition-all ${className} motion-reduce:transition-none`}
    >
      {/* Decorative celestial background ambient aura */}
      <div
        className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-gradient-to-br from-indigo-500/15 via-purple-500/15 to-amber-500/15 blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Top Header Row: Icon, Macro/Micro Badges, Harmony Tier */}
      <header className="flex flex-col gap-2 relative z-10">
        <div className="flex items-start gap-2.5">
          <span
            className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 via-purple-600 to-fuchsia-600 text-white flex items-center justify-center font-bold shadow-sm shadow-indigo-500/25 shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">psychology</span>
          </span>

          <div className="flex flex-col gap-0.5">
            {/* Clean unboxed metadata with bullet separators */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-900/80 dark:text-indigo-200/90">
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                {isEn ? 'Vedic Dasha Psychology' : 'दशा मनोविज्ञान एवं चेतना'}
              </span>
              <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
                ·
              </span>
              <span>
                {isEn ? 'Mahadasha' : 'महादशा'}:{' '}
                <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? PLANET_NAME_EN_MAP[maha.key] : maha.nameHi}
                </strong>
              </span>
              <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
                /
              </span>
              <span>
                {isEn ? 'Antardasha' : 'अन्तर्दशा'}:{' '}
                <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? PLANET_NAME_EN_MAP[antar.key] : antar.nameHi}
                </strong>
              </span>
            </div>

            <h2 className="font-headline text-base sm:text-lg font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn
                ? `${mahaEn.archetype} × ${antarEn.archetype}`
                : `${maha.nameHi} महादशा में ${antar.nameHi} का मनोवैज्ञानिक प्रभाव`}
            </h2>
          </div>
        </div>

        {/* Harmony Status indicator & Copy Action */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${harmonyInfo.borderClass} ${harmonyInfo.bgClass} ${harmonyInfo.textClass}`}
          >
            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>{harmonyInfo.label}</span>
          </span>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            title={
              isExpanded
                ? (isEn ? 'Collapse detailed analysis' : 'विस्तृत विश्लेषण समेटें')
                : (isEn ? 'Reveal deeper psychological analysis' : 'गहन मनोवैज्ञानिक विश्लेषण खोलें')
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all shadow-2xs whitespace-nowrap ${
              isExpanded
                ? 'bg-indigo-600 text-white border-indigo-700 shadow-indigo-500/20'
                : 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/90 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
            } motion-reduce:transition-none`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {isExpanded ? 'unfold_less' : 'cognition'}
            </span>
            <span>
              {isExpanded
                ? (isEn ? 'Collapse Detail' : 'विश्लेषण समेटें')
                : (isEn ? 'Deep Detail' : 'गहन विश्लेषण')}
            </span>
          </button>

          {onOpenShareStudio && (
            <button
              type="button"
              onClick={onOpenShareStudio}
              title={isEn ? 'Generate & Export Visual Share Card' : 'विजुअल शेयर कार्ड तैयार करें'}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200/80 dark:border-indigo-800/80 bg-white/80 dark:bg-dark-surface-container text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors shadow-2xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                auto_awesome_mosaic
              </span>
              <span>{isEn ? 'Share' : 'शेयर कार्ड'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyInsight}
            title={isEn ? 'Copy psychological summary' : 'मनोवैज्ञानिक सार कॉपी करें'}
            className="w-7 h-7 rounded-lg border border-indigo-200/80 dark:border-indigo-800/80 bg-white/80 dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {copied ? 'done' : 'content_copy'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Human-Readable Executive Insight (Clickable Card Trigger) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsExpanded((prev) => !prev);
          }
        }}
        title={
          isExpanded
            ? (isEn ? 'Click to collapse detailed Vedic analysis' : 'गहन वैदिक विश्लेषण समेटने के लिए क्लिक करें')
            : (isEn ? 'Click to reveal deeper psychological analysis' : 'गहन मनोवैज्ञानिक विश्लेषण खोलने के लिए क्लिक करें')
        }
        className="relative z-10 bg-white/75 dark:bg-dark-surface-container/70 hover:bg-white/95 dark:hover:bg-dark-surface-container border border-indigo-200/80 dark:border-indigo-800/60 hover:border-indigo-400 dark:hover:border-indigo-600 rounded-xl p-3 flex flex-col gap-2 shadow-2xs transition-all cursor-pointer group motion-reduce:transition-none"
      >
        <p className="text-xs sm:text-[13px] leading-relaxed text-light-on-surface dark:text-dark-on-surface font-medium">
          {synthesisSummary}
        </p>
      <PlainMeaning reading={plainDasha} />

        {/* Natal Chart House Anchors (Vedic Profile Integration) */}
        {(mahaNatal || antarNatal) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-indigo-100 dark:border-indigo-900/50 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {mahaNatal && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                  {isEn ? `${PLANET_NAME_EN_MAP[maha.key]} (Maha Lord):` : `${maha.nameHi} (महादशा नाथ):`}
                </span>
                <span className="font-mono tabular-nums">
                  {isEn ? `House ${mahaNatal.house}` : `भाव ${mahaNatal.house}`}
                </span>
                <span>·</span>
                <span>{mahaNatal.rashiNameHi}</span>
                {mahaHouseTheme && (
                  <span className="text-light-on-surface/75 dark:text-dark-on-surface/75 hidden sm:inline">
                    ({isEn ? mahaHouseTheme.domainEn : mahaHouseTheme.domainHi})
                  </span>
                )}
              </div>
            )}

            {antarNatal && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                  {isEn ? `${PLANET_NAME_EN_MAP[antar.key]} (Antar Lord):` : `${antar.nameHi} (अन्तर्दशा नाथ):`}
                </span>
                <span className="font-mono tabular-nums">
                  {isEn ? `House ${antarNatal.house}` : `भाव ${antarNatal.house}`}
                </span>
                <span>·</span>
                <span>{antarNatal.rashiNameHi}</span>
                {antarHouseTheme && (
                  <span className="text-light-on-surface/75 dark:text-dark-on-surface/75 hidden sm:inline">
                    ({isEn ? antarHouseTheme.domainEn : antarHouseTheme.domainHi})
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Expansion Affordance Strip */}
        <div className="pt-2 border-t border-indigo-100/70 dark:border-indigo-900/40 flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          <span className="inline-flex items-center gap-1.5 group-hover:underline">
            <span className="material-symbols-outlined text-[16px] transition-transform group-hover:scale-110 motion-reduce:transition-none" aria-hidden="true">
              {isExpanded ? 'expand_less' : 'psychology_alt'}
            </span>
            <span>
              {isExpanded
                ? (isEn ? 'Hide deeper psychological analysis ↑' : 'गहन मनोवैज्ञानिक विश्लेषण छिपाएँ ↑')
                : (isEn ? 'Click to reveal deeper Vedic psychological analysis ↓' : 'गहन वैदिक मनोविज्ञान विश्लेषण खोलें ↓')}
            </span>
          </span>
          <span className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline">
            {isEn ? 'Antahkarana · Tattva · Guna · Remedies' : 'अन्तःकरण · पंचतत्व · त्रिगुण · सत्त्वावजय'}
          </span>
        </div>
      </div>

      {/* Interactive Segmented Selector for Psychological Dimensions */}
      <div className="flex flex-col gap-2.5 relative z-10">
        <div
          role="tablist"
          aria-label={isEn ? 'Psychological Insight Sections' : 'मनोवैज्ञानिक आयाम चयन'}
          className="flex flex-wrap p-0.5 rounded-xl bg-indigo-100/70 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 self-start text-[11px] font-semibold gap-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Mindset & Drive' : 'मनोभाव व प्रेरक शक्ति'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'shadows'}
            onClick={() => setActiveTab('shadows')}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'shadows'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Strengths & Blindspots' : 'संज्ञानात्मक बल व छाया'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'grounding'}
            onClick={() => setActiveTab('grounding')}
            className={`px-2.5 py-1 rounded-lg whitespace-nowrap transition-all ${
              activeTab === 'grounding'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white'
            } motion-reduce:transition-none`}
          >
            {isEn ? 'Grounding & Mantra' : 'दैनिक मानसिक लंगर'}
          </button>
        </div>

        {/* Tab Content 1: Overview */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl border border-sky-300/70 dark:border-sky-800/60 bg-sky-500/8 dark:bg-sky-950/35 flex flex-col gap-1 shadow-2xs">
              <span className="font-semibold text-sky-900 dark:text-sky-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-sky-600 dark:text-sky-400" aria-hidden="true">
                  tune
                </span>
                <span>{isEn ? 'Cognitive Operating Tone' : 'सक्रिय संज्ञानात्मक स्वर'}</span>
              </span>
              <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
                {isEn ? antarEn.coreDrive : guidance.behaviourSummaryHi}
              </p>
            </div>

            <div className="p-2.5 rounded-xl border border-violet-300/70 dark:border-violet-800/60 bg-violet-500/8 dark:bg-violet-950/35 flex flex-col gap-1 shadow-2xs">
              <span className="font-semibold text-violet-900 dark:text-violet-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-violet-600 dark:text-violet-400" aria-hidden="true">
                  work_history
                </span>
                <span>{isEn ? 'Vocational & Decision Pace' : 'व्यावहारिक निर्णय शैली'}</span>
              </span>
              <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-snug font-medium">
                {isEn ? guidance.professionalOutlookHi : guidance.professionalOutlookHi}
              </p>
            </div>
          </div>
        )}

        {/* Tab Content 2: Strengths & Shadow Traps */}
        {activeTab === 'shadows' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-500/10 dark:bg-emerald-950/40 flex flex-col gap-1 shadow-2xs">
              <div className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                  check_circle
                </span>
                <span>{isEn ? 'Cognitive Asset (Superpower)' : 'सक्रिय मानसिक शक्ति'}</span>
              </div>
              <p className="text-emerald-950 dark:text-emerald-100 leading-snug font-medium">
                {isEn ? antarEn.cognitiveStrength : guidance.positiveBehaviourHi.join(' ')}
              </p>
            </div>

            <div className="p-2.5 rounded-xl border border-rose-300/80 dark:border-rose-800/60 bg-rose-500/10 dark:bg-rose-950/40 flex flex-col gap-1 shadow-2xs">
              <div className="font-bold text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-rose-600 dark:text-rose-400" aria-hidden="true">
                  warning
                </span>
                <span>{isEn ? 'Stress Blindspot (Watch Out)' : 'मानसिक छाया व सावधानी'}</span>
              </div>
              <p className="text-rose-950 dark:text-rose-100 leading-snug font-medium">
                {isEn ? antarEn.stressWatchout : guidance.behaviourWatchoutsHi.join(' ')}
              </p>
            </div>
          </div>
        )}

        {/* Tab Content 3: Grounding & Mantra */}
        {activeTab === 'grounding' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl border border-amber-300/80 dark:border-amber-800/60 bg-amber-500/10 dark:bg-amber-950/40 flex flex-col gap-1 shadow-2xs">
              <div className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                  self_improvement
                </span>
                <span>{isEn ? 'Daily Mindset Grounding' : 'दैनिक मानसिक संतुलन अभ्यास'}</span>
              </div>
              <p className="text-amber-950 dark:text-amber-100 leading-snug font-medium">
                {isEn ? antarEn.groundingPractice : guidance.emotionalGroundingHi}
              </p>
            </div>

            <div className="p-2.5 rounded-xl border border-purple-300/80 dark:border-purple-800/60 bg-purple-500/10 dark:bg-purple-950/40 flex flex-col gap-1 shadow-2xs">
              <div className="font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-purple-600 dark:text-purple-400" aria-hidden="true">
                  sound_sampler
                </span>
                <span>
                  {isEn
                    ? `${PLANET_NAME_EN_MAP[antar.key]} Peace Mantra`
                    : `${antar.nameHi} शांति बीज मंत्र`}
                </span>
              </div>
              <p className="font-mono tabular-nums text-purple-950 dark:text-purple-100 text-xs leading-snug font-medium">
                {antar.mantraHi}
              </p>
              <span className="text-[11px] text-purple-800/80 dark:text-purple-300/80">
                {isEn
                  ? `Deity: ${antar.deityHi} · Element: ${antar.elementHi}`
                  : `आराध्य: ${antar.deityHi} · तत्व: ${antar.elementHi}`}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Dasha Detail View (Unfolds smoothly when active) */}
      {isExpanded && (
        <div className="relative z-10 pt-1 transition-all motion-reduce:transition-none">
          <ExpandableDashaDetailView
            dasha={dasha}
            kundali={kundali}
            languageMode={languageMode}
            onClose={() => setIsExpanded(false)}
            onOpenShareStudio={onOpenShareStudio}
          />
        </div>
      )}

      {/* Footer Progress Strip & Deep Dive Navigation */}
      <footer className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-800/60 flex flex-wrap items-center justify-between gap-2.5 text-xs relative z-10">
        <div className="flex flex-col gap-1 sm:max-w-xs w-full">
          <div className="flex items-center justify-between font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>
              {isEn ? 'Antardasha Elapsed' : 'अन्तर्दशा व्यतीत'}: <strong>{progressPct}%</strong>
            </span>
            <span>
              {isEn ? `Until ${endFormatted}` : `${endFormatted} तक`}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500 transition-all duration-500 motion-reduce:transition-none"
              style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {isExpanded ? 'unfold_less' : 'cognition'}
            </span>
            <span>
              {isExpanded
                ? (isEn ? 'Collapse Detail ↑' : 'गहन विश्लेषण समेटें ↑')
                : (isEn ? 'Expand Dasha Detail ↓' : 'गहन दशा विवरण खोलें ↓')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('home-dasha-timeline');
              if (el) {
                el.scrollIntoView({ behavior: getPreferredScrollBehavior() });
              } else if (onNavigate) {
                onNavigate('kundali');
              }
            }}
            className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              timeline
            </span>
            <span>{isEn ? '12-Mo Timeline ↓' : '१२-माह समयरेखा ↓'}</span>
          </button>

          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('kundali')}
              className="inline-flex items-center gap-1 font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors group"
            >
              <span>{isEn ? 'Full Dasha Calendar' : 'संपूर्ण दशा कैलेंडर'}</span>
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
