import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  NAKSHATRA_CATALOG,
  PadaNumber,
  DoshaSeverityStatus,
  calculateNakshatraQuickMilan,
  findBestNakshatraMatches,
} from '../../lib/nakshatraQuickMilan';
import { AshtakootaRadarSvg } from './KundaliChartVisuals';

type DoshaFilter = 'all' | 'active' | 'cancelled' | 'clear';

interface NakshatraQuickCheckerProps {
  onSwitchToFullMilan?: () => void;
}

const PADAS: PadaNumber[] = [1, 2, 3, 4];

export const NakshatraQuickChecker: React.FC<NakshatraQuickCheckerProps> = ({
  onSwitchToFullMilan,
}) => {
  const { languageMode } = useAppSettings();
  const { kundali, profile } = useUserProfile();
  const isEn = languageMode === 'en';

  const userMoon = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon'),
    [kundali]
  );

  const initialP1Nak = userMoon ? userMoon.nakshatraIndex : 3; // Rohini fallback
  const initialP1Pada = (
    userMoon ? Math.min(4, Math.max(1, userMoon.nakshatraPada)) : 2
  ) as PadaNumber;

  const [p1Nak, setP1Nak] = useState<number>(initialP1Nak);
  const [p1Pada, setP1Pada] = useState<PadaNumber>(initialP1Pada);
  useEffect(() => {
    setP1Nak(initialP1Nak);
    setP1Pada(initialP1Pada);
  }, [initialP1Nak, initialP1Pada]);
  // Default Person 2 to an informative contrasting Nakshatra (e.g., +7 away)
  const [p2Nak, setP2Nak] = useState<number>((initialP1Nak + 8) % 27);
  const [p2Pada, setP2Pada] = useState<PadaNumber>(2);

  const [doshaFilter, setDoshaFilter] = useState<DoshaFilter>('all');
  const [expandedClearIds, setExpandedClearIds] = useState<Record<string, boolean>>({});

  const report = useMemo(
    () =>
      calculateNakshatraQuickMilan(
        {
          nakshatraIndex: p1Nak,
          pada: p1Pada,
          degreeInRashi:
            userMoon && userMoon.nakshatraIndex === p1Nak && userMoon.nakshatraPada === p1Pada
              ? userMoon.degreeInRashi
              : undefined,
        },
        { nakshatraIndex: p2Nak, pada: p2Pada }
      ),
    [userMoon, p1Nak, p1Pada, p2Nak, p2Pada]
  );

  const bestMatches = useMemo(
    () => findBestNakshatraMatches(p1Nak, p1Pada, 6),
    [p1Nak, p1Pada]
  );

  const handleUseMyBirthNakshatra = () => {
    if (!userMoon) return;
    setP1Nak(userMoon.nakshatraIndex);
    setP1Pada(Math.min(4, Math.max(1, userMoon.nakshatraPada)) as PadaNumber);
  };

  const handleSwap = () => {
    setP1Nak(p2Nak);
    setP1Pada(p2Pada);
    setP2Nak(p1Nak);
    setP2Pada(p1Pada);
  };

  const toggleClearExpand = (id: string) => {
    setExpandedClearIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredDoshas = useMemo(() => {
    if (doshaFilter === 'all') return report.doshas;
    if (doshaFilter === 'active') {
      return report.doshas.filter(
        (d) => d.status === 'high' || d.status === 'moderate'
      );
    }
    if (doshaFilter === 'cancelled') {
      return report.doshas.filter((d) => d.status === 'cancelled');
    }
    return report.doshas.filter((d) => d.status === 'clear');
  }, [report.doshas, doshaFilter]);

  const p1Catalog = NAKSHATRA_CATALOG[p1Nak];
  const p2Catalog = NAKSHATRA_CATALOG[p2Nak];

  // Circular 36-Guna gauge math
  const gaugeR = 50;
  const gaugeCirc = 2 * Math.PI * gaugeR;
  const gaugeFill = (report.totalObtained / 36) * gaugeCirc;

  const getDoshaStatusStyle = (status: DoshaSeverityStatus) => {
    switch (status) {
      case 'high':
        return {
          container:
            'border-light-error/45 dark:border-dark-error/45 bg-light-error/5 dark:bg-dark-error/10',
          badge:
            'bg-light-error/15 dark:bg-dark-error/20 text-light-error dark:text-dark-error',
          icon: 'warning',
        };
      case 'moderate':
        return {
          container:
            'border-light-primary/40 dark:border-dark-primary/40 bg-light-primary/5 dark:bg-dark-primary/10',
          badge:
            'bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary',
          icon: 'info',
        };
      case 'cancelled':
        return {
          container:
            'border-light-secondary/40 dark:border-dark-secondary/40 bg-light-secondary/5 dark:bg-dark-secondary/10',
          badge:
            'bg-light-secondary/15 dark:bg-dark-secondary/20 text-light-secondary dark:text-dark-secondary',
          icon: 'verified',
        };
      case 'clear':
      default:
        return {
          container:
            'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low',
          badge:
            'bg-light-tertiary/12 dark:bg-dark-tertiary/18 text-light-tertiary dark:text-dark-tertiary',
          icon: 'check_circle',
        };
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* 1. Interactive Nakshatra & Pada Selection Deck */}
      <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 pb-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Quick Nakshatra & Pada Compatibility Checker'
                : 'त्वरित नक्षत्र व पाद गुण मिलान परीक्षक'}
            </h2>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Select any two birth Nakshatras & Padas (1–4) — Moon Rashi, 36-Guna Ashtakoota, and classical Dosha/Parihar rules compute instantly offline.'
                : 'किन्हीं दो जन्म नक्षत्र व पाद (१–४) चुनें — चन्द्र राशि, ३६-गुण अष्टकूट एवं शास्त्रीय दोष/परिहार विश्लेषण तुरंत ऑफ़लाइन गणना होगा।'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {userMoon && (
              <button
                type="button"
                onClick={handleUseMyBirthNakshatra}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-primary/40 dark:border-dark-primary/40 bg-light-primary/10 dark:bg-dark-primary/15 text-label-sm font-medium text-light-primary dark:text-dark-primary hover:bg-light-primary/15 dark:hover:bg-dark-primary/25 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  person_pin
                </span>
                <span>
                  {isEn
                    ? `Use ${profile.name.split(' ')[0]}'s Nakshatra`
                    : `${profile.name.split(' ')[0]} का नक्षत्र भरें`}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-sm font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                swap_horiz
              </span>
              <span>{isEn ? 'Swap' : 'अदला-बदली'}</span>
            </button>
          </div>
        </div>

        {/* Side-by-side Selectors */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {/* Person 1 Selector */}
          <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-label-md font-semibold text-light-primary dark:text-dark-primary">
                {isEn ? 'Person 1 (Primary / Var)' : 'व्यक्ति १ (वर / प्राथमिक)'}
              </span>
              <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `${report.person1.rashiNameEn} · ${report.person1.rashiLordEn}`
                  : `${report.person1.rashiNameHi} राशि · स्वामी ${report.person1.rashiLordHi}`}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="quick-p1-nak"
                className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {isEn ? 'Janma Nakshatra (27 Lunar Mansions)' : 'जन्म नक्षत्र (२७ नक्षत्र)'}
              </label>
              <select
                id="quick-p1-nak"
                value={p1Nak}
                onChange={(e) => setP1Nak(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-sm font-medium text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40 dark:focus:ring-dark-primary/40"
              >
                {NAKSHATRA_CATALOG.map((nak) => (
                  <option key={nak.index} value={nak.index}>
                    {isEn
                      ? `${nak.index + 1}. ${nak.nameEn} (${nak.nameHi}) — ${nak.lordEn}`
                      : `${nak.index + 1}. ${nak.nameHi} (${nak.nameEn}) — स्वामी ${nak.lordHi}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Pada / Charan (with Name Syllable)'
                  : 'चरण / पाद (नामाक्षर सहित)'}
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {PADAS.map((pada) => {
                  const active = p1Pada === pada;
                  const syl = isEn
                    ? p1Catalog.syllablesEn[pada - 1]
                    : p1Catalog.syllablesHi[pada - 1];
                  return (
                    <button
                      key={pada}
                      type="button"
                      onClick={() => setP1Pada(pada)}
                      aria-pressed={active}
                      className={`px-2 py-1.5 rounded border text-label-sm font-mono tabular-nums transition-colors whitespace-nowrap ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                      }`}
                    >
                      P{pada} · {syl}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              {isEn
                ? `Varna: ${report.person1.varnaEn} · Gana: ${report.person1.ganaEn} · Nadi: ${report.person1.nadiEn} · Yoni: ${report.person1.yoniEn} · ${report.person1.rajjuLabelEn}`
                : `वर्ण: ${report.person1.varnaHi} · गण: ${report.person1.ganaHi} · नाड़ी: ${report.person1.nadiHi} · योनि: ${report.person1.yoniHi} · ${report.person1.rajjuLabelHi}`}
            </p>
          </div>

          {/* Person 2 Selector */}
          <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-label-md font-semibold text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Person 2 (Partner / Vadhu)' : 'व्यक्ति २ (वधू / साथी)'}
              </span>
              <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `${report.person2.rashiNameEn} · ${report.person2.rashiLordEn}`
                  : `${report.person2.rashiNameHi} राशि · स्वामी ${report.person2.rashiLordHi}`}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="quick-p2-nak"
                className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {isEn ? 'Partner Janma Nakshatra' : 'साथी का जन्म नक्षत्र'}
              </label>
              <select
                id="quick-p2-nak"
                value={p2Nak}
                onChange={(e) => setP2Nak(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-sm font-medium text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-secondary/40 dark:focus:ring-dark-secondary/40"
              >
                {NAKSHATRA_CATALOG.map((nak) => (
                  <option key={nak.index} value={nak.index}>
                    {isEn
                      ? `${nak.index + 1}. ${nak.nameEn} (${nak.nameHi}) — ${nak.lordEn}`
                      : `${nak.index + 1}. ${nak.nameHi} (${nak.nameEn}) — स्वामी ${nak.lordHi}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Pada / Charan (with Name Syllable)'
                  : 'चरण / पाद (नामाक्षर सहित)'}
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {PADAS.map((pada) => {
                  const active = p2Pada === pada;
                  const syl = isEn
                    ? p2Catalog.syllablesEn[pada - 1]
                    : p2Catalog.syllablesHi[pada - 1];
                  return (
                    <button
                      key={pada}
                      type="button"
                      onClick={() => setP2Pada(pada)}
                      aria-pressed={active}
                      className={`px-2 py-1.5 rounded border text-label-sm font-mono tabular-nums transition-colors whitespace-nowrap ${
                        active
                          ? 'border-light-secondary dark:border-dark-secondary bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-semibold'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                      }`}
                    >
                      P{pada} · {syl}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              {isEn
                ? `Varna: ${report.person2.varnaEn} · Gana: ${report.person2.ganaEn} · Nadi: ${report.person2.nadiEn} · Yoni: ${report.person2.yoniEn} · ${report.person2.rajjuLabelEn}`
                : `वर्ण: ${report.person2.varnaHi} · गण: ${report.person2.ganaHi} · नाड़ी: ${report.person2.nadiHi} · योनि: ${report.person2.yoniHi} · ${report.person2.rajjuLabelHi}`}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Hero Score Gauge + Ashtakoota Radar + Extra Nakshatra Indicators */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
        <div className="lg:col-span-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col sm:flex-row items-center gap-gutter-lg">
            {/* Circular 36-Guna Gauge */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 124 124" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="62"
                  cy="62"
                  r={gaugeR}
                  fill="none"
                  className="stroke-light-surface-container-high dark:stroke-dark-surface-container-high"
                  strokeWidth="10"
                />
                <circle
                  cx="62"
                  cy="62"
                  r={gaugeR}
                  fill="none"
                  className={
                    report.verdictLevel === 'ati-uttam' || report.verdictLevel === 'uttam'
                      ? 'stroke-light-tertiary dark:stroke-dark-tertiary'
                      : report.verdictLevel === 'madhyam'
                      ? 'stroke-light-primary dark:stroke-dark-primary'
                      : 'stroke-light-error dark:stroke-dark-error'
                  }
                  strokeWidth="10"
                  strokeDasharray={`${gaugeFill} ${gaugeCirc}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-headline font-mono tabular-nums text-headline-md text-light-on-surface dark:text-dark-on-surface leading-none">
                  {report.totalObtained}
                </span>
                <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  / 36 ({report.percentage}%)
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 text-center sm:text-left">
              <span className="font-body text-label-xs uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
                {isEn
                  ? `${report.person1.nakshatraNameEn} (P${p1Pada}) × ${report.person2.nakshatraNameEn} (P${p2Pada})`
                  : `${report.person1.nakshatraNameHi} (पाद ${p1Pada}) × ${report.person2.nakshatraNameHi} (पाद ${p2Pada})`}
              </span>
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {isEn ? report.verdictTitleEn : report.verdictTitleHi}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? report.verdictSummaryEn : report.verdictSummaryHi}
              </p>
              <PlainMeaning reading={report.plain} />
            </div>
          </div>

          {/* 4-metric Dosha Audit Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="rounded bg-light-error/8 dark:bg-dark-error/12 px-3 py-2 flex flex-col">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'High Doshas' : 'प्रबल दोष'}
              </span>
              <span className="font-mono tabular-nums text-title-md font-semibold text-light-error dark:text-dark-error">
                {report.doshaSummary.activeHighCount}
              </span>
            </div>
            <div className="rounded bg-light-primary/8 dark:bg-dark-primary/12 px-3 py-2 flex flex-col">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Moderate Watch' : 'मध्यम सावधानी'}
              </span>
              <span className="font-mono tabular-nums text-title-md font-semibold text-light-primary dark:text-dark-primary">
                {report.doshaSummary.activeModerateCount}
              </span>
            </div>
            <div className="rounded bg-light-secondary/8 dark:bg-dark-secondary/12 px-3 py-2 flex flex-col">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Parihar Cancelled' : 'परिहार से भंग'}
              </span>
              <span className="font-mono tabular-nums text-title-md font-semibold text-light-secondary dark:text-dark-secondary">
                {report.doshaSummary.cancelledCount}
              </span>
            </div>
            <div className="rounded bg-light-tertiary/8 dark:bg-dark-tertiary/12 px-3 py-2 flex flex-col">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Checks Clear' : 'पूर्णतः शुभ'}
              </span>
              <span className="font-mono tabular-nums text-title-md font-semibold text-light-tertiary dark:text-dark-tertiary">
                {report.doshaSummary.clearCount} / {report.doshas.length}
              </span>
            </div>
          </div>

          {/* Extra Classical Nakshatra Indicators (Rajju, Vedha, Mahendra, Stree Deergha) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-body-xs">
            <div className="rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-2.5 py-2 flex flex-col gap-0.5">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Rajju' : 'रज्जु'}
              </span>
              <span
                className={`font-medium ${
                  !report.extras.rajju.sameGroup
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : report.extras.rajju.mitigatedByPhase
                    ? 'text-light-secondary dark:text-dark-secondary'
                    : 'text-light-error dark:text-dark-error'
                }`}
              >
                {isEn ? report.extras.rajju.labelEn : report.extras.rajju.labelHi}
              </span>
            </div>
            <div className="rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-2.5 py-2 flex flex-col gap-0.5">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Vedha' : 'वेध'}
              </span>
              <span
                className={`font-medium ${
                  report.extras.vedha.present
                    ? 'text-light-error dark:text-dark-error'
                    : 'text-light-tertiary dark:text-dark-tertiary'
                }`}
              >
                {isEn ? report.extras.vedha.labelEn : report.extras.vedha.labelHi}
              </span>
            </div>
            <div className="rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-2.5 py-2 flex flex-col gap-0.5">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Mahendra' : 'महेन्द्र'}
              </span>
              <span
                className={`font-medium ${
                  report.extras.mahendra.present
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? report.extras.mahendra.labelEn : report.extras.mahendra.labelHi}
              </span>
            </div>
            <div className="rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-2.5 py-2 flex flex-col gap-0.5">
              <span className="font-body text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Stree Deergha' : 'स्त्री दीर्घ'}
              </span>
              <span
                className={`font-medium ${
                  report.extras.streeDeergha.present
                    ? 'text-light-tertiary dark:text-dark-tertiary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn
                  ? report.extras.streeDeergha.labelEn
                  : report.extras.streeDeergha.labelHi}
              </span>
            </div>
          </div>
        </div>

        {/* 8-Koota Balance Radar */}
        <div className="lg:col-span-5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col items-center justify-center gap-gutter-sm">
          <div className="w-full flex items-center justify-between">
            <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Ashtakoota Balance Radar' : 'अष्टकूट संतुलन आरेख'}
            </h3>
            <span className="font-mono tabular-nums text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {report.totalObtained} / 36
            </span>
          </div>
          <AshtakootaRadarSvg kootas={report.kootas} useEnglish={isEn} />
        </div>
      </section>

      {/* 3. Detailed Guna Dosha & Classical Parihar Analysis */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-body text-label-xs uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
              {isEn
                ? 'Nadi · Bhakoot · Gana · Yoni Vaira · Tara · Graha Maitri · Rajju · Vedha'
                : 'नाड़ी · भकूट · गण · योनि वैर · तारा · ग्रह मैत्री · रज्जु · वेध'}
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Detailed Guna Dosha & Parihar Analysis'
                : 'विस्तृत गुण दोष एवं शास्त्रीय परिहार विश्लेषण'}
            </h2>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? report.doshaSummary.headlineEn : report.doshaSummary.headlineHi}
            </p>
          </div>

          {/* Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(
              [
                {
                  id: 'all',
                  labelEn: `All (${report.doshas.length})`,
                  labelHi: `सभी (${report.doshas.length})`,
                },
                {
                  id: 'active',
                  labelEn: `Active (${
                    report.doshaSummary.activeHighCount +
                    report.doshaSummary.activeModerateCount
                  })`,
                  labelHi: `सक्रिय दोष (${
                    report.doshaSummary.activeHighCount +
                    report.doshaSummary.activeModerateCount
                  })`,
                },
                {
                  id: 'cancelled',
                  labelEn: `Parihar (${report.doshaSummary.cancelledCount})`,
                  labelHi: `परिहार (${report.doshaSummary.cancelledCount})`,
                },
                {
                  id: 'clear',
                  labelEn: `Clear (${report.doshaSummary.clearCount})`,
                  labelHi: `शुभ (${report.doshaSummary.clearCount})`,
                },
              ] as const
            ).map((tab) => {
              const active = doshaFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDoshaFilter(tab.id)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded border text-label-sm font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  {isEn ? tab.labelEn : tab.labelHi}
                </button>
              );
            })}
          </div>
        </div>

        {filteredDoshas.length === 0 ? (
          <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'No dosha items fall under this filter for the selected Nakshatra pair.'
              : 'चयनित नक्षत्र युगल के लिए इस श्रेणी में कोई दोष प्रविष्टि नहीं है।'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {filteredDoshas.map((dosha) => {
              const style = getDoshaStatusStyle(dosha.status);
              const isClear = dosha.status === 'clear';
              const isExpanded = !isClear || Boolean(expandedClearIds[dosha.id]);

              return (
                <article
                  key={dosha.id}
                  className={`rounded-lg border p-4 flex flex-col gap-3 transition-colors ${style.container}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? dosha.nameEn : dosha.nameHi}
                      </h3>
                      <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? dosha.subtypeEn : dosha.subtypeHi}
                        {dosha.pointsObtained !== null && dosha.maxPoints !== null && (
                          <span className="font-mono tabular-nums ml-1.5">
                            · {dosha.pointsObtained}/{dosha.maxPoints}
                          </span>
                        )}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-label-xs font-medium whitespace-nowrap shrink-0 ${style.badge}`}
                    >
                      <span
                        className="material-symbols-outlined text-[14px]"
                        aria-hidden="true"
                      >
                        {style.icon}
                      </span>
                      <span>{isEn ? dosha.statusLabelEn : dosha.statusLabelHi}</span>
                    </span>
                  </div>

                  {isExpanded ? (
                    <div className="flex flex-col gap-2.5 text-body-xs text-light-on-surface dark:text-dark-on-surface">
                      <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                        {isEn ? dosha.shastricRuleEn : dosha.shastricRuleHi}
                      </p>

                      <div className="flex flex-col gap-1 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                        <span className="font-title text-label-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? 'Life Area Evaluated' : 'प्रभावित जीवन क्षेत्र'}
                        </span>
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? dosha.impactDomainEn : dosha.impactDomainHi}
                        </span>
                      </div>

                      {(dosha.pariharRuleEn || dosha.pariharRuleHi) && (
                        <div className="rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-low/80 p-2.5 flex flex-col gap-1">
                          <span className="font-title text-label-xs font-semibold text-light-secondary dark:text-dark-secondary">
                            {dosha.pariharApplied
                              ? isEn
                                ? 'Classical Parihar (Cancellation Active)'
                                : 'शास्त्रीय परिहार (दोष निवारण सक्रिय)'
                              : isEn
                              ? 'Parihar / Exception Check'
                              : 'परिहार / अपवाद परीक्षण'}
                          </span>
                          <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                            {isEn ? dosha.pariharRuleEn : dosha.pariharRuleHi}
                          </p>
                        </div>
                      )}

                      {!isClear && (
                        <div className="flex flex-col gap-1.5 pt-1">
                          <span className="font-title text-label-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {isEn
                              ? 'Traditional Remedies & Practical Steps'
                              : 'शास्त्रीय शांति उपाय व व्यावहारिक मार्गदर्शन'}
                          </span>
                          <ul className="list-disc pl-4 space-y-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {(isEn ? dosha.remediesEn : dosha.remediesHi).map(
                              (rem, idx) => (
                                <li key={idx}>{rem}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                      <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant italic pt-1">
                        {isEn ? dosha.practicalGuidanceEn : dosha.practicalGuidanceHi}
                      </p>
                      <PlainMeaning reading={dosha.plain} />

                      {isClear && (
                        <button
                          type="button"
                          onClick={() => toggleClearExpand(dosha.id)}
                          className="self-start text-label-xs font-medium text-light-primary dark:text-dark-primary hover:underline"
                        >
                          {isEn ? 'Hide rule details' : 'विवरण समेटें'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                      <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {isEn ? dosha.practicalGuidanceEn : dosha.practicalGuidanceHi}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleClearExpand(dosha.id)}
                        className="text-label-xs font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
                      >
                        {isEn ? 'Inspect rule' : 'नियम देखें'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Complete 8-Koota Ashtakoota Table */}
      <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
        <div className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {isEn ? '8-Koota Ashtakoota Breakdown' : 'अष्टकूट (८ कूट) विस्तृत तालिका'}
          </h2>
          <span className="font-mono tabular-nums text-label-sm font-semibold text-light-primary dark:text-dark-primary">
            {report.totalObtained} / 36
          </span>
        </div>

        <div className="overflow-x-auto overscroll-x-contain">
          <table aria-label="Nakshatra Quick Checker data table" className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 text-label-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <th scope="col" className="py-2.5 px-4 font-semibold">
                  {isEn ? 'Koota' : 'कूट'}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {isEn ? 'Person 1' : 'व्यक्ति १'}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold">
                  {isEn ? 'Person 2' : 'व्यक्ति २'}
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right">
                  {isEn ? 'Score' : 'अंक'}
                </th>
                <th scope="col" className="py-2.5 px-4 font-semibold">
                  {isEn ? 'Status & Classical Note' : 'स्थिति व शास्त्रीय टिप्पणी'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 text-body-xs">
              {report.kootas.map((k) => (
                <tr
                  key={k.id}
                  className="hover:bg-light-surface-container-low/40 dark:hover:bg-dark-surface-container/30 transition-colors"
                >
                  <td className="py-3 px-4 align-top">
                    <div className="font-medium text-light-on-surface dark:text-dark-on-surface">
                      {k.order}. {isEn ? k.nameEn : k.nameHi}
                    </div>
                    <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? k.domainEn : k.domainHi}
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? k.person1ValueEn : k.person1ValueHi}
                  </td>
                  <td className="py-3 px-3 align-top text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? k.person2ValueEn : k.person2ValueHi}
                  </td>
                  <td className="py-3 px-3 align-top text-right font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                    {k.obtained} / {k.maxPoints}
                  </td>
                  <td className="py-3 px-4 align-top">
                    <div
                      className={`font-medium mb-0.5 ${
                        k.status === 'uttam'
                          ? 'text-light-tertiary dark:text-dark-tertiary'
                          : k.status === 'parihar'
                          ? 'text-light-secondary dark:text-dark-secondary'
                          : k.status === 'madhyam'
                          ? 'text-light-primary dark:text-dark-primary'
                          : 'text-light-error dark:text-dark-error'
                      }`}
                    >
                      {isEn ? k.statusLabelEn : k.statusLabelHi}
                    </div>
                    <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {isEn ? k.explanationEn : k.explanationHi}
                    </p>
                    {(k.pariharNoteEn || k.pariharNoteHi) && (
                      <p className="mt-1 text-light-secondary dark:text-dark-secondary font-medium">
                        {isEn ? k.pariharNoteEn : k.pariharNoteHi}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Top Compatible Nakshatras Helper for Person 1 */}
      <section className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Top Compatible Nakshatras for ${report.person1.nakshatraNameEn} (Pada ${p1Pada})`
                : `${report.person1.nakshatraNameHi} (पाद ${p1Pada}) के लिए सर्वश्रेष्ठ नक्षत्र मिलान`}
            </h2>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Ranked by highest 36-Guna score with minimal active Nadi, Bhakoot, Rajju & Vedha doshas. Click any card to inspect full Dosha breakdown.'
                : 'उच्चतम ३६-गुण अंक और न्यूनतम सक्रिय नाड़ी, भकूट, रज्जु व वेध दोष के आधार पर क्रमबद्ध। विस्तृत विश्लेषण हेतु किसी भी नक्षत्र पर क्लिक करें।'}
            </p>
          </div>
          {onSwitchToFullMilan && (
            <button
              type="button"
              onClick={onSwitchToFullMilan}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                auto_graph
              </span>
              <span>
                {isEn ? 'Compare Full Birth Charts' : 'पूर्ण जन्मकुंडली मिलान देखें'}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {bestMatches.map((match) => {
            const isSelected =
              match.nakshatraIndex === p2Nak && match.bestPada === p2Pada;
            return (
              <button
                key={`${match.nakshatraIndex}-${match.bestPada}`}
                type="button"
                onClick={() => {
                  setP2Nak(match.nakshatraIndex);
                  setP2Pada(match.bestPada);
                }}
                className={`text-left rounded border p-3 flex flex-col gap-1.5 transition-colors ${
                  isSelected
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/14'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/30 hover:bg-light-surface-container-high/70 dark:hover:bg-dark-surface-container-high/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-label-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? `${match.nameEn} · P${match.bestPada}`
                      : `${match.nameHi} · पाद ${match.bestPada}`}
                  </span>
                  <span className="font-mono tabular-nums text-label-sm font-semibold text-light-tertiary dark:text-dark-tertiary">
                    {match.score} / 36
                  </span>
                </div>
                <div className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? match.rashiNameEn : `${match.rashiNameHi} राशि`} ·{' '}
                  {match.activeHighCount === 0
                    ? isEn
                      ? 'Zero High Dosha'
                      : '० प्रबल दोष'
                    : isEn
                    ? `${match.activeHighCount} High Dosha`
                    : `${match.activeHighCount} प्रबल दोष`}
                  {match.mahendra
                    ? isEn
                      ? ' · Mahendra'
                      : ' · महेन्द्र शुभ'
                    : ''}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
