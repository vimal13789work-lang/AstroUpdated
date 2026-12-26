import { isHidden } from '../../data/unverifiedFeatures';
import { dashaLine } from '../../lib/bookReport';
import React, { useEffect, useMemo, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildDashaBhuktiGuidance,
  type DashaPlanetKey,
  type DashaPlanetMeta,
} from '../../lib/vimshottariDasha';
import type { DignityLevel } from '../../lib/vedicKundali';
import { PLANET_NAME_EN, RASHI_SHORT_EN } from './KundaliChartVisuals';
import { playDeviceSpeechFallback } from '../../lib/bhaktiAudioEngine';

export interface PlanetModalPalette {
  hex: string;
  hexDark: string;
  softBg: string;
  strongBg: string;
  text: string;
  border: string;
  ring: string;
}

interface DashaPlanetModalProps {
  planet: DashaPlanetMeta;
  contextMaha?: DashaPlanetMeta;
  contextAntar?: DashaPlanetMeta;
  palette: PlanetPaletteStyleAlias;
  isEn: boolean;
  isFilteredToPlanet: boolean;
  onTogglePlanetFilter: () => void;
  onClose: () => void;
}

type PlanetPaletteStyleAlias = PlanetModalPalette;

interface PlanetMantraEntry {
  beejTranslit: string;
  gayatriDevanagari: string;
  gayatriTranslit: string;
  japaCount: string;
  timingEn: string;
  timingHi: string;
}

const PLANET_MANTRAS: Record<DashaPlanetKey, PlanetMantraEntry> = {
  sun: {
    beejTranslit: 'Om Hraam Hreem Hraum Sah Suryaya Namah',
    gayatriDevanagari: 'ॐ भास्कराय विद्महे महाद्युतिकराय धीमहि तन्नो आदित्यः प्रचोदयात्॥',
    gayatriTranslit: 'Om Bhaskaraya Vidmahe Mahadyutikaraya Dhimahi Tanno Adityah Prachodayat',
    japaCount: '108× (or 12×)',
    timingEn: 'Sunday · Within 1 hr of Sunrise',
    timingHi: 'रविवार · सूर्योदय के १ घंटे भीतर',
  },
  moon: {
    beejTranslit: 'Om Shraam Shreem Shraum Sah Chandramase Namah',
    gayatriDevanagari: 'ॐ पद्मध्वजाय विद्महे हेमरूपाय धीमहि तन्नो सोमः प्रचोदयात्॥',
    gayatriTranslit: 'Om Padmadhvajaya Vidmahe Hemarupaya Dhimahi Tanno Somah Prachodayat',
    japaCount: '108× (or 11×)',
    timingEn: 'Monday · Evening / Moonrise',
    timingHi: 'सोमवार · सायंकाल / चंद्रोदय',
  },
  mars: {
    beejTranslit: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah',
    gayatriDevanagari: 'ॐ वीरध्वजाय विद्महे विघ्नहस्ताय धीमहि तन्नो भौमः प्रचोदयात्॥',
    gayatriTranslit: 'Om Viradhvajaya Vidmahe Vighnahastaya Dhimahi Tanno Bhaumah Prachodayat',
    japaCount: '108× (or 21×)',
    timingEn: 'Tuesday · Morning / Sunrise',
    timingHi: 'मंगलवार · प्रातःकाल',
  },
  mercury: {
    beejTranslit: 'Om Braam Breem Braum Sah Budhaya Namah',
    gayatriDevanagari: 'ॐ गजध्वजाय विद्महे शुकहस्ताय धीमहि तन्नो बुधः प्रचोदयात्॥',
    gayatriTranslit: 'Om Gajadhvajaya Vidmahe Shukahastaya Dhimahi Tanno Budhah Prachodayat',
    japaCount: '108× (or 17×)',
    timingEn: 'Wednesday · Morning',
    timingHi: 'बुधवार · प्रातःकाल',
  },
  jupiter: {
    beejTranslit: 'Om Graam Greem Graum Sah Gurave Namah',
    gayatriDevanagari: 'ॐ वृषभध्वजाय विद्महे क्रुणिहस्ताय धीमहि तन्नो गुरुः प्रचोदयात्॥',
    gayatriTranslit: 'Om Vrishabhadhvajaya Vidmahe Krunihastaya Dhimahi Tanno Guruh Prachodayat',
    japaCount: '108× (or 19×)',
    timingEn: 'Thursday · Brahma Muhurta / Morning',
    timingHi: 'गुरुवार · प्रातःकाल',
  },
  venus: {
    beejTranslit: 'Om Draam Dreem Draum Sah Shukraya Namah',
    gayatriDevanagari: 'ॐ अश्वध्वजाय विद्महे धनुर्हस्ताय धीमहि तन्नो शुक्रः प्रचोदयात्॥',
    gayatriTranslit: 'Om Ashvadhvajaya Vidmahe Dhanurhastaya Dhimahi Tanno Shukrah Prachodayat',
    japaCount: '108× (or 16×)',
    timingEn: 'Friday · Morning or Dusk',
    timingHi: 'शुक्रवार · प्रातः या संध्या',
  },
  saturn: {
    beejTranslit: 'Om Praam Preem Praum Sah Shanaishcharaya Namah',
    gayatriDevanagari: 'ॐ काकध्वजाय विद्महे खड्गहस्ताय धीमहि तन्नो मन्दः प्रचोदयात्॥',
    gayatriTranslit: 'Om Kakadhvajaya Vidmahe Khadgahastaya Dhimahi Tanno Mandah Prachodayat',
    japaCount: '108× (or 23×)',
    timingEn: 'Saturday · Evening / Dusk',
    timingHi: 'शनिवार · सायंकाल / गोधूलि बेला',
  },
  rahu: {
    beejTranslit: 'Om Bhraam Bhreem Bhraum Sah Rahave Namah',
    gayatriDevanagari: 'ॐ नागध्वजाय विद्महे पद्महस्ताय धीमहि तन्नो राहुः प्रचोदयात्॥',
    gayatriTranslit: 'Om Nagadhvajaya Vidmahe Padmahastaya Dhimahi Tanno Rahuh Prachodayat',
    japaCount: '108× (or 18×)',
    timingEn: 'Wednesday / Saturday · Evening',
    timingHi: 'बुधवार / शनिवार · रात्रि/संध्या',
  },
  ketu: {
    beejTranslit: 'Om Sraam Sreem Sraum Sah Ketave Namah',
    gayatriDevanagari: 'ॐ अश्वध्वजाय विद्महे शूलहस्ताय धीमहि तन्नो केतुः प्रचोदयात्॥',
    gayatriTranslit: 'Om Ashvadhvajaya Vidmahe Shulahastaya Dhimahi Tanno Ketuh Prachodayat',
    japaCount: '108× (or 7×)',
    timingEn: 'Tuesday / Thursday · Quiet Dawn',
    timingHi: 'मंगलवार / गुरुवार · शांत प्रातः',
  },
};

const PLANET_PSYCH_EN: Record<
  DashaPlanetKey,
  {
    archetype: string;
    mindsetShift: string;
    remedyAction: string;
    lifestyleShift: string;
    watchout: string;
    deity: string;
  }
> = {
  sun: {
    archetype: 'Self-respect, Clarity, Integrity & Dharmic Leadership',
    mindsetShift:
      'Moves psychology away from hesitation toward decisive accountability, visible authority, and heartfelt stewardship.',
    remedyAction:
      'Offer water in a copper vessel to the rising Sun, recite Aditya Hridayam or Beej Mantra, and honor elders/mentors.',
    lifestyleShift:
      'Wake within an hour of sunrise, get 10 minutes of natural morning sunlight, and practice shared credit over ego.',
    watchout: 'Avoid rigid pride, impatience when contradicted, or skipping rest under heavy responsibility.',
    deity: 'Surya Narayana',
  },
  moon: {
    archetype: 'Emotional Attunement, Empathy, Memory & Inner Peace',
    mindsetShift:
      'Deepens emotional sensitivity and relational care; inner equilibrium depends strongly on calm rhythms and environment.',
    remedyAction:
      'Offer pure water to Lord Shiva on Mondays, drink water from silver if suitable, and seek blessings from mother figures.',
    lifestyleShift:
      'Protect sleep hygiene, pause 24 hours before reactive emotional decisions, and journal for 5 minutes before bed.',
    watchout: 'Avoid overthinking at night, taking neutral feedback personally, or irregular hydration.',
    deity: 'Lord Shiva & Maa Gauri',
  },
  mars: {
    archetype: 'Decisive Courage, Willpower, Initiative & Focused Execution',
    mindsetShift:
      'Shifts mood from waiting to immediate action; seeks visible momentum and direct resolution of lingering obstacles.',
    remedyAction:
      'Recite Hanuman Chalisa on Tuesdays, share jaggery/sweet bread mindfully, and cultivate respectful warmth with siblings.',
    lifestyleShift:
      'Channel surplus fiery drive into 30 minutes of physical exercise daily and take 10 slow breaths before sharp replies.',
    watchout: 'Avoid impulsive arguments, haste in transit/decisions, or forcing outcomes without strategy.',
    deity: 'Sri Hanuman & Kartikeya',
  },
  mercury: {
    archetype: 'Analytical Clarity, Communication, Trade & Adaptable Learning',
    mindsetShift:
      'Heightens curiosity, pattern recognition, and multi-channel communication; processes feelings through reasoning.',
    remedyAction:
      'Feed green moong to birds on Wednesdays, water Tulsi, and honor sisters/young students with learning gifts.',
    lifestyleShift:
      'Write down 3 clear daily priorities, take 20-minute screen-free walks in greenery, and finish one task at a time.',
    watchout: 'Avoid mental scatter across too many plans, nervous exhaustion, or signing agreements hastily.',
    deity: 'Lord Vishnu & Sri Ganesha',
  },
  jupiter: {
    archetype: 'Wisdom, Ethical Expansion, Mentorship & Long-Range Vision',
    mindsetShift:
      'Orients decisions toward meaning, fairness, teaching, and sustainable long-term growth over short-term gain.',
    remedyAction:
      'Apply a pinch of turmeric/saffron tilak on Thursdays, donate chana dal or yellow fruit, and water a Peepal tree.',
    lifestyleShift:
      'Keep a daily 15-minute contemplative study habit, walk mornings regularly, and share knowledge generously.',
    watchout: 'Avoid over-promising, complacent optimism without detail checks, or unsolicited lecturing.',
    deity: 'Brihaspati & Lord Vishnu',
  },
  venus: {
    archetype: 'Relational Harmony, Aesthetic Refinement & Balanced Prosperity',
    mindsetShift:
      'Draws attention toward grace, collaboration, creative craft, and emotional reciprocity in close bonds.',
    remedyAction:
      'Keep living and workspaces fragrant and orderly on Fridays, practice gentle speech, and offer gratitude to Maa Lakshmi.',
    lifestyleShift:
      'Pair artistic enjoyment with disciplined savings goals so comfort never slips into scattered procrastination.',
    watchout: 'Avoid luxury overspending, perfectionistic expectations in relationships, or postponing hard deadlines.',
    deity: 'Maa Mahalakshmi',
  },
  saturn: {
    archetype: 'Patience, Karma Alignment, Structure & Enduring Craft',
    mindsetShift:
      'Reduces superficial restlessness in favor of realistic planning, time-keeping, and patient stewardship of duty.',
    remedyAction:
      'Light a sesame or mustard-oil lamp on Saturday dusk, donate black sesame humbly, and support elder or manual workers.',
    lifestyleShift:
      'Honor steady routines, stretch joints daily, and acknowledge small incremental wins instead of harsh self-criticism.',
    watchout: 'Avoid pessimism, isolating under heavy obligations, or cutting corners on documentation.',
    deity: 'Shani Dev, Lord Shiva & Sri Hanuman',
  },
  rahu: {
    archetype: 'Innovation, Unconventional Reach & Discernment Beyond Illusion',
    mindsetShift:
      'Triggers bold ambition and appetite for novelty/foreign or digital horizons, requiring conscious grounding.',
    remedyAction:
      'Declutter dark corners at home, offer mixed grains to birds, and meditate calmly on Maa Durga or Maa Saraswati.',
    lifestyleShift:
      'Eat meals seated without screens, cut late-night news/feeds after 10 PM, and fact-check bold ideas for 24 hours.',
    watchout: 'Avoid rumor-driven impulses, get-rich-quick temptations, or chronic sleep deprivation.',
    deity: 'Maa Durga & Maa Saraswati',
  },
  ketu: {
    archetype: 'Introspection, Non-Attachment, Research Depth & Quiet Insight',
    mindsetShift:
      'Withdraws interest from noisy status games toward deep specialization, simplicity, and intuitive clarity.',
    remedyAction:
      'Feed stray dogs or quiet animals regularly, invoke Sri Ganesha before new projects, and wear a subtle turmeric mark.',
    lifestyleShift:
      'Follow 10 minutes of morning silence with 3 concrete practical tasks, and keep warm check-ins with trusted family.',
    watchout: 'Avoid abruptly quitting commitments out of sudden detachment or retreating into silent isolation.',
    deity: 'Sri Ganesha',
  },
};

const DIGNITY_EN: Record<DignityLevel, string> = {
  exalted: 'Exalted (Uchcha)',
  own: 'Own Sign (Swakshetra)',
  friend: 'Friendly Sign',
  neutral: 'Neutral Sign',
  enemy: 'Inimical Sign',
  debilitated: 'Debilitated (Neecha)',
};

export const DashaPlanetModal: React.FC<DashaPlanetModalProps> = ({
  planet,
  contextMaha,
  contextAntar,
  palette,
  isEn,
  isFilteredToPlanet,
  onTogglePlanetFilter,
  onClose,
}) => {
  const { kundali, transitKundali, dasha } = useUserProfile();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const transitPlanet = useMemo(
    () => transitKundali.planets.find((p) => p.key === planet.key) ?? null,
    [transitKundali.planets, planet.key]
  );

  const natalPlanet = useMemo(
    () => kundali.planets.find((p) => p.key === planet.key) ?? null,
    [kundali.planets, planet.key]
  );

  const natalMoon = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon') ?? null,
    [kundali.planets]
  );

  const transitHouseFromMoon = useMemo(() => {
    if (!transitPlanet || !natalMoon) return null;
    return ((transitPlanet.rashiIndex - natalMoon.rashiIndex + 12) % 12) + 1;
  }, [transitPlanet, natalMoon]);

  // Effective Mahadasha / Antardasha pair for Dasha Psychology Remedy synthesis
  const effectiveMaha = contextMaha ?? dasha.activeMahadasha.planet;
  const effectiveAntar = contextAntar ?? planet;

  const guidance = useMemo(
    () => buildDashaBhuktiGuidance(effectiveMaha, effectiveAntar),
    [effectiveMaha, effectiveAntar]
  );

  const mantraSpec = PLANET_MANTRAS[planet.key];
  const psychEn = PLANET_PSYCH_EN[planet.key];
  const mahaPsychEn = PLANET_PSYCH_EN[effectiveMaha.key];

  const isActiveMaha = dasha.activeMahadasha.planet.key === planet.key;
  const isActiveAntar = dasha.activeAntardasha.planet.key === planet.key;
  const isActivePrat = dasha.activePratyantardasha.planet.key === planet.key;

  const activeRoles: string[] = [];
  if (isActiveMaha) activeRoles.push(isEn ? 'Active Mahadasha' : 'सक्रिय महादशा');
  if (isActiveAntar) activeRoles.push(isEn ? 'Active Antardasha' : 'सक्रिय अन्तर्दशा');
  if (isActivePrat) activeRoles.push(isEn ? 'Active Pratyantardasha' : 'सक्रिय प्रत्यन्तर्दशा');

  const planetName = isEn ? PLANET_NAME_EN[planet.key] : planet.nameHi;

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleSpeakMantra = () => {
    setIsSpeaking(true);
    playDeviceSpeechFallback({
      text: `${planet.mantraHi} ${mantraSpec.gayatriDevanagari}`,
      lang: 'hi-IN',
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const harmonyEnLabel =
    guidance.harmonyTier === 'self'
      ? 'Swadasha (Self-Rulership) · Concentrated Planetary Tone'
      : guidance.harmonyTier === 'harmonious'
        ? 'Mitra Yoga (Harmonious) · Natural Cooperative Flow'
        : guidance.harmonyTier === 'sensitive'
          ? 'Contrasting Energies · Requires Grounding & Patience'
          : 'Balanced Yoga · Steady Results Through Discipline';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? `${planetName}: transit and dasha` : `${planetName}: गोचर और दशा`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Modal Header */}
        <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold shrink-0 ${palette.strongBg}`}
            >
              {planet.symbol}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface leading-tight">
                  {planetName} ({isEn ? planet.nameHi : PLANET_NAME_EN[planet.key]})
                </h2>
                <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  · {planet.years} {isEn ? 'yr Vimshottari span' : 'वर्ष विंशोत्तरी चक्र'}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {activeRoles.length > 0
                  ? activeRoles.join(' · ')
                  : isEn
                    ? `${psychEn.deity}`
                    : `${planet.deityHi}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onTogglePlanetFilter();
                onClose();
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                isFilteredToPlanet
                  ? `${palette.strongBg} border-transparent`
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
              }`}
            >
              {isFilteredToPlanet
                ? isEn
                  ? 'Clear Filter'
                  : 'फ़िल्टर हटाएँ'
                : isEn
                  ? 'Filter Calendar'
                  : 'कैलेंडर फ़िल्टर'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close modal' : 'बंद करें'}
              className="p-1.5 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto flex flex-col gap-4 overscroll-contain">
          {/* SECTION 1: LIVE TRANSIT STATUS (GOCHAR) */}
          <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`material-symbols-outlined text-[18px] ${palette.text}`} aria-hidden="true">
                  orbit
                </span>
                <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Current Transit Status (Live Gochar)' : 'वर्तमान गोचर स्थिति (Live Transit)'}
                </h3>
              </div>
              {transitPlanet && (
                <span className={`text-xs font-mono tabular-nums font-semibold ${palette.text}`}>
                  {transitPlanet.isRetrograde
                    ? isEn
                      ? 'Vakri (Retrograde)'
                      : 'वक्री गति (Retrograde)'
                    : isEn
                      ? 'Margi (Direct)'
                      : 'मार्गी गति (Direct)'}
                  {transitPlanet.isCombust
                    ? isEn
                      ? ' · Combust (Asta)'
                      : ' · अस्त (Combust)'
                    : ''}
                </span>
              )}
            </div>

            {transitPlanet ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-2.5">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                    {isEn ? 'Zodiac & Degree' : 'वर्तमान राशि व अंश'}
                  </span>
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                    {isEn
                      ? `${RASHI_SHORT_EN[transitPlanet.rashiIndex]} · ${transitPlanet.degreeFormatted}`
                      : `${transitPlanet.rashiNameHi} · ${transitPlanet.degreeFormatted}`}
                  </span>
                </div>

                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-2.5">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                    {isEn ? 'Nakshatra & Pada' : 'नक्षत्र व चरण'}
                  </span>
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                    {transitPlanet.nakshatraNameHi} · P{transitPlanet.nakshatraPada}
                  </span>
                </div>

                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-2.5">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                    {isEn ? 'Transit House' : 'गोचर भाव स्थिति'}
                  </span>
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums">
                    {isEn
                      ? `H${transitPlanet.house} Lagna${transitHouseFromMoon ? ` · H${transitHouseFromMoon} Moon` : ''}`
                      : `लग्न ${transitPlanet.house}${transitHouseFromMoon ? ` · चन्द्र ${transitHouseFromMoon}` : ''}`}
                  </span>
                </div>

                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-2.5">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                    {isEn ? 'Transit Dignity' : 'ग्रह अवस्था व बल'}
                  </span>
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? DIGNITY_EN[transitPlanet.dignity] : transitPlanet.dignityLabelHi}
                  </span>
                </div>
              </div>
            ) : null}

            {natalPlanet && (
              <p className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Birth Chart Anchor: ${RASHI_SHORT_EN[natalPlanet.rashiIndex]} (${natalPlanet.degreeFormatted}) in House ${natalPlanet.house} · ${DIGNITY_EN[natalPlanet.dignity]}`
                  : `जन्म कुंडली स्थिति: ${natalPlanet.rashiNameHi} (${natalPlanet.degreeFormatted}) · भाव ${natalPlanet.house} · ${natalPlanet.dignityLabelHi}`}
              </p>
            )}
          </section>

          {isHidden('planet-mantras') ? (
            <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">{dashaLine(kundali, planet.key as Parameters<typeof dashaLine>[1], isEn)}</p>
          ) : (
            <>
          {/* SECTION 2: ACTIVE MANTRAS FOR THE PLANET */}
          <section className={`rounded-lg border ${palette.border} ${palette.softBg} p-4 flex flex-col gap-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`material-symbols-outlined text-[18px] ${palette.text}`} aria-hidden="true">
                  auto_awesome
                </span>
                <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? `Active Mantras for ${planetName}` : `${planet.nameHi} सक्रिय वैदिक व बीज मंत्र`}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {mantraSpec.japaCount} · {isEn ? mantraSpec.timingEn : mantraSpec.timingHi}
                </span>
                <button
                  type="button"
                  onClick={handleSpeakMantra}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    {isSpeaking ? 'volume_up' : 'play_arrow'}
                  </span>
                  <span>{isEn ? (isSpeaking ? 'Chanting…' : 'Listen') : isSpeaking ? 'उच्चारण…' : 'सुनें'}</span>
                </button>
              </div>
            </div>

            {/* Beej Mantra */}
            <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Tantrokta Beej Mantra' : 'तांत्रोक्त बीज मंत्र'}
                </span>
                <p className={`text-sm font-semibold ${palette.text} leading-snug`}>
                  {planet.mantraHi}
                </p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
                  {mantraSpec.beejTranslit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(planet.mantraHi, 'beej')}
                className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 transition-colors"
              >
                {copiedId === 'beej' ? (isEn ? 'Copied' : 'कॉपी हुआ') : isEn ? 'Copy' : 'कॉपी'}
              </button>
            </div>

            {/* Gayatri Mantra */}
            <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-3 flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[11px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Graha Gayatri Mantra' : 'ग्रह गायत्री मंत्र'}
                </span>
                <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface leading-snug">
                  {mantraSpec.gayatriDevanagari}
                </p>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant italic">
                  {mantraSpec.gayatriTranslit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(mantraSpec.gayatriDevanagari, 'gayatri')}
                className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 transition-colors"
              >
                {copiedId === 'gayatri' ? (isEn ? 'Copied' : 'कॉपी हुआ') : isEn ? 'Copy' : 'कॉपी'}
              </button>
            </div>
          </section>

          {/* SECTION 3: PLANETARY REMEDY BASED ON DASHA PSYCHOLOGY PRINCIPLES */}
          <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant dark:border-dark-outline-variant pb-2">
              <div className="flex items-center gap-2">
                <span className={`material-symbols-outlined text-[18px] ${palette.text}`} aria-hidden="true">
                  psychology
                </span>
                <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? 'Planetary Remedy (Dasha Psychology Alignment)'
                    : 'ग्रह उपाय (दशा मनोविज्ञान सिद्धांत पर आधारित)'}
                </h3>
              </div>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `${PLANET_NAME_EN[effectiveMaha.key]} MD × ${PLANET_NAME_EN[effectiveAntar.key]} AD`
                  : `${effectiveMaha.nameHi} महादशा × ${effectiveAntar.nameHi} भुक्ति`}
              </span>
            </div>

            {/* Psychological Archetype & Dasha Harmony */}
            <div className="flex flex-col gap-1.5">
              <p className={`text-xs font-semibold ${palette.text}`}>
                {isEn ? harmonyEnLabel : guidance.harmonyLabelHi}
              </p>
              <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn
                  ? `${psychEn.archetype}: ${psychEn.mindsetShift}${
                      effectiveMaha.key !== effectiveAntar.key
                        ? ` Within the wider ${PLANET_NAME_EN[effectiveMaha.key]} Mahadasha backdrop (${mahaPsychEn.archetype}), balancing these two drives unlocks steady clarity.`
                        : ''
                    }`
                  : guidance.behaviourSummaryHi}
              </p>
            </div>

            {/* Actionable Home Remedy & Behavioral Prescription */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Sadhana & Upaya Prescription' : 'साधना व व्यावहारिक उपाय'}
                </span>
                <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? psychEn.remedyAction : guidance.homeRemedyHi}
                </p>
              </div>

              <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 p-3 flex flex-col gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Behavioral Grounding Habit' : 'मानसिक संतुलन व दिनचर्या सूत्र'}
                </span>
                <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? psychEn.lifestyleShift : guidance.emotionalGroundingHi}
                </p>
              </div>
            </div>

            {/* Lifestyle bullets & Precaution */}
            <div className="flex flex-col gap-1.5 pt-1 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
              {!isEn && (
                <ul className="list-disc pl-4 space-y-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {guidance.lifestyleSuggestionsHi.slice(0, 2).map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-light-error dark:text-dark-error">
                <strong>{isEn ? 'Psychological Watchout: ' : 'मनोवैज्ञानिक सावधानी: '}</strong>
                {isEn ? psychEn.watchout : guidance.precautionNoteHi}
              </p>
            </div>
          </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
