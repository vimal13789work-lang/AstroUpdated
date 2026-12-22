import { plainShareLines } from '../../lib/plainReading';
import { PlainMeaning } from '../common/PlainMeaning';
import { getPreferredScrollBehavior } from '../../lib/uxEnhancements';
import React, { useMemo, useState } from 'react';
import {
  VimshottariResult,
  formatShortHindiDate,
} from '../../lib/vimshottariDasha';
import { KundaliData } from '../../lib/vedicKundali';
import { AppLanguageMode } from '../../lib/i18n';
import {
  buildComprehensiveDashaAnalysis,
  ComprehensiveDashaAnalysis,
} from '../../lib/vedicDashaPsychology';
import { DashaMantraRecommendationSection } from './DashaMantraRecommendationSection';

export interface ExpandableDashaDetailViewProps {
  dasha: VimshottariResult;
  kundali?: KundaliData;
  languageMode: AppLanguageMode;
  onClose?: () => void;
  onOpenShareStudio?: () => void;
  isModal?: boolean;
  className?: string;
}

export type DetailViewSectionTab =
  | 'antahkarana'
  | 'natal_house'
  | 'interplay'
  | 'shadow_reframing'
  | 'sattvavajaya';

export const ExpandableDashaDetailView: React.FC<
  ExpandableDashaDetailViewProps
> = ({
  dasha,
  kundali,
  languageMode,
  onClose,
  onOpenShareStudio,
  isModal = false,
  className = '',
}) => {
  const isEn = languageMode === 'en';
  const [activeTab, setActiveTab] =
    useState<DetailViewSectionTab>('antahkarana');
  const [copied, setCopied] = useState(false);

  // Compute rich psychological model
  const analysis: ComprehensiveDashaAnalysis = useMemo(
    () => buildComprehensiveDashaAnalysis(dasha, kundali),
    [dasha, kundali]
  );

  const {
    mahaPlanet,
    antarPlanet,
    guidance,
    mahaNatal,
    antarNatal,
    mahaHouseTitleHi,
    mahaHouseTitleEn,
    mahaHouseDomainHi,
    mahaHouseDomainEn,
    dignityImpactHi,
    dignityImpactEn,
    interplaySynthesisHi,
    interplaySynthesisEn,
    compositeGuna,
  } = analysis;

  const handleCopy = async () => {
    try {
      const copyText = isEn
        ? `AstroPI Vedic Consciousness & Dasha Psychology Analysis
Active Mahadasha: ${mahaPlanet.nameEn} · Antardasha: ${antarPlanet.nameEn}
Archetype: ${mahaPlanet.archetypeEn}
Primary Tattva: ${mahaPlanet.tattva.nameEn}
Dominant Guna: ${mahaPlanet.guna.dominantEn} (Sattva ${mahaPlanet.guna.sattvaPct}%, Rajas ${mahaPlanet.guna.rajasPct}%, Tamas ${mahaPlanet.guna.tamasPct}%)

Antahkarana Alignment:
• Manas (Mind): ${mahaPlanet.antahkarana.manas.descEn}
• Buddhi (Intellect): ${mahaPlanet.antahkarana.buddhi.descEn}
• Ahamkara (Ego Identity): ${mahaPlanet.antahkarana.ahamkara.identityThemeEn}
• Chitta (Karmic Imprint): ${mahaPlanet.antahkarana.chitta.karmicSurfacingEn}

Shadow Warning: ${mahaPlanet.shadow.archetypeEn}
Vedic Reframing (Pratipaksha Bhavana): ${mahaPlanet.shadow.pratipakshaBhavanaEn}

Sattvavajaya Grounding:
• Pranayama: ${mahaPlanet.sattvavajaya.pranayamaNameEn} (${mahaPlanet.sattvavajaya.pranayamaRatio})
• Daily Inquiry: ${mahaPlanet.sattvavajaya.atmaVicharaPromptEn}
• Peace Mantra: ${mahaPlanet.sattvavajaya.peaceMantraHi}`
        : `AstroPI वैदिक चेतना एवं दशा मनोविज्ञान विश्लेषण
सक्रिय महादशा: ${mahaPlanet.nameHi} · अन्तर्दशा: ${antarPlanet.nameHi}
मनोवैज्ञानिक स्वरूप: ${mahaPlanet.archetypeHi}
प्रमुख तत्व: ${mahaPlanet.tattva.nameHi}
त्रिगुण संतुलन: ${mahaPlanet.guna.dominantHi} (सत्त्व ${mahaPlanet.guna.sattvaPct}%, राजस ${mahaPlanet.guna.rajasPct}%, तमस ${mahaPlanet.guna.tamasPct}%)

अन्तःकरण चतुष्टय विश्लेषण:
• मन: ${mahaPlanet.antahkarana.manas.descHi}
• बुद्धि: ${mahaPlanet.antahkarana.buddhi.descHi}
• अहंकार: ${mahaPlanet.antahkarana.ahamkara.identityThemeHi}
• चित्त: ${mahaPlanet.antahkarana.chitta.karmicSurfacingHi}

छाया सावधानी: ${mahaPlanet.shadow.archetypeHi}
प्रतिपक्ष भावनम् (संज्ञानात्मक रूपांतरण): ${mahaPlanet.shadow.pratipakshaBhavanaHi}

सत्त्वावजय साधना:
• प्राणायाम: ${mahaPlanet.sattvavajaya.pranayamaNameHi} (${mahaPlanet.sattvavajaya.pranayamaRatio})
• आत्म-विचार: ${mahaPlanet.sattvavajaya.atmaVicharaPromptHi}
• शांति मंत्र: ${mahaPlanet.sattvavajaya.peaceMantraHi}`;

      await navigator.clipboard.writeText(
        [copyText, ...plainShareLines(analysis.plain)].join('\n')
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
    }
  };

  const tabs: { id: DetailViewSectionTab; labelHi: string; labelEn: string; icon: string }[] = [
    {
      id: 'antahkarana',
      labelHi: 'अन्तःकरण चतुष्टय',
      labelEn: 'Consciousness (Antahkarana)',
      icon: 'psychology',
    },
    {
      id: 'natal_house',
      labelHi: 'जन्म भाव व गरिमा',
      labelEn: 'Natal House & Dignity',
      icon: 'flare',
    },
    {
      id: 'interplay',
      labelHi: 'महादशा-अन्तर्दशा युति',
      labelEn: 'Macro-Micro Interplay',
      icon: 'sync_alt',
    },
    {
      id: 'shadow_reframing',
      labelHi: 'छाया व प्रतिपक्ष भावनम्',
      labelEn: 'Shadow & Reframing',
      icon: 'masks',
    },
    {
      id: 'sattvavajaya',
      labelHi: 'सत्त्वावजय व साधना',
      labelEn: 'Sattvavajaya Protocol',
      icon: 'self_improvement',
    },
  ];

  return (
    <div
      role="region"
      aria-label={isEn ? 'Deep Vedic Dasha Psychology Analysis' : 'गहन वैदिक दशा मनोविज्ञान विश्लेषण'}
      className={`rounded-2xl border border-indigo-300/80 dark:border-indigo-700/80 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/60 dark:from-indigo-950/70 dark:via-dark-surface-container-low dark:to-amber-950/30 p-5 md:p-6 shadow-md transition-all relative overflow-hidden flex flex-col gap-5 ${className} motion-reduce:transition-none`}
    >
      {/* Decorative celestial background aura */}
      <div
        className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-amber-500/15 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-gradient-to-tr from-amber-500/10 via-purple-500/10 to-indigo-500/15 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Header Bar */}
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 relative z-10 pb-4 border-b border-indigo-200/70 dark:border-indigo-800/60">
        <div className="flex items-start gap-3.5">
          <span
            className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-700 to-purple-700 text-white flex items-center justify-center font-bold shadow-md shadow-indigo-600/25 shrink-0"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              cognition
            </span>
          </span>

          <div className="flex flex-col gap-1">
            {/* Clean unboxed metadata with separators */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-900/80 dark:text-indigo-200/90">
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                {isEn ? 'Vedic Consciousness Architecture' : 'वैदिक चेतना विज्ञान'}
              </span>
              <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
                ·
              </span>
              <span>
                {isEn ? 'Active Lord' : 'सक्रिय स्वामी'}:{' '}
                <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? mahaPlanet.nameEn : mahaPlanet.nameHi}
                </strong>
              </span>
              <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">
                /
              </span>
              <span>
                {isEn ? 'Sub-Period' : 'अन्तर्दशा'}:{' '}
                <strong className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? antarPlanet.nameEn : antarPlanet.nameHi}
                </strong>
              </span>
            </div>

            <h3 className="font-headline text-xl md:text-2xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance">
              {isEn ? mahaPlanet.archetypeEn : mahaPlanet.archetypeHi}
            </h3>

            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
              {isEn ? mahaPlanet.esotericTitleEn : mahaPlanet.esotericTitleHi}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {onOpenShareStudio && (
            <button
              type="button"
              onClick={onOpenShareStudio}
              title={isEn ? 'Generate shareable image' : 'विजुअल शेयर कार्ड तैयार करें'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200/90 dark:border-indigo-800/80 bg-white/90 dark:bg-dark-surface-container text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors shadow-2xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                auto_awesome_mosaic
              </span>
              <span>{isEn ? 'Share Card' : 'शेयर कार्ड'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            title={isEn ? 'Copy full psychological report' : 'संपूर्ण विश्लेषण कॉपी करें'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200/90 dark:border-indigo-800/80 bg-white/90 dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {copied ? 'done' : 'content_copy'}
            </span>
            <span className="hidden sm:inline">{copied ? (isEn ? 'Copied' : 'कॉपी हुआ') : (isEn ? 'Copy' : 'कॉपी')}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title={isEn ? 'Collapse detailed view' : 'विस्तृत विवरण बंद करें'}
              className="w-8 h-8 rounded-lg border border-indigo-200/90 dark:border-indigo-800/80 bg-white/90 dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Tattva & Tri-Guna Equilibrium Strip */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Tattva (Pancha Mahabhuta) Card */}
        <div className="p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container/80 flex flex-col gap-1.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                {mahaPlanet.tattva.elementIcon}
              </span>
              <span>{isEn ? 'Primary Element (Tattva)' : 'मूल तत्व (पंच महाभूत)'}</span>
            </span>
            <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? mahaPlanet.tattva.nameEn : mahaPlanet.tattva.nameHi}
            </span>
          </div>
          <p className="text-xs text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
            {isEn ? mahaPlanet.tattva.manifestationEn : mahaPlanet.tattva.manifestationHi}
          </p>
        </div>

        {/* Tri-Guna Balance Card */}
        <div className="md:col-span-2 p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container/80 flex flex-col justify-between gap-2 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                balance
              </span>
              <span>{isEn ? 'Vedic Guna Equilibrium' : 'त्रिगुण संतुलन (सत्त्व · राजस · तमस)'}</span>
            </span>
            <span className="font-bold text-xs font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
              {compositeGuna.sattvaPct}% S · {compositeGuna.rajasPct}% R · {compositeGuna.tamasPct}% T
            </span>
          </div>

          {/* Tri-color Stacked Bar */}
          <div className="w-full h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
            <div
              style={{ width: `${compositeGuna.sattvaPct}%` }}
              className="h-full bg-emerald-500"
              title={`Sattva: ${compositeGuna.sattvaPct}%`}
            />
            <div
              style={{ width: `${compositeGuna.rajasPct}%` }}
              className="h-full bg-amber-500"
              title={`Rajas: ${compositeGuna.rajasPct}%`}
            />
            <div
              style={{ width: `${compositeGuna.tamasPct}%` }}
              className="h-full bg-indigo-500"
              title={`Tamas: ${compositeGuna.tamasPct}%`}
            />
          </div>

          <p className="text-[11px] sm:text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn ? mahaPlanet.guna.elevationAdviceEn : mahaPlanet.guna.elevationAdviceHi}
          </p>
        </div>
      </div>

      {/* Section Tab Bar */}
      <div
        role="tablist"
        aria-label={isEn ? 'Psychological Dimensions' : 'मनोवैज्ञानिक आयाम'}
        className="relative z-10 flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-indigo-100/60 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 self-start text-xs font-semibold"
      >
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-white dark:bg-dark-surface-container text-indigo-950 dark:text-indigo-100 shadow-xs'
                  : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white'
              } motion-reduce:transition-none`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {t.icon}
              </span>
              <span>{isEn ? t.labelEn : t.labelHi}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Antahkarana Chatushtaya (4-fold Mind Architecture) */}
      {activeTab === 'antahkarana' && (
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          {/* Manas */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100 dark:border-indigo-900/60">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                  sensors
                </span>
                <span>{isEn ? mahaPlanet.antahkarana.manas.titleEn : mahaPlanet.antahkarana.manas.titleHi}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-semibold">
                {mahaPlanet.antahkarana.manas.operatingScorePct}% {isEn ? 'Intensity' : 'तीव्रता'}
              </span>
            </div>
            <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? mahaPlanet.antahkarana.manas.descEn : mahaPlanet.antahkarana.manas.descHi}
            </p>
            <div className="pt-1.5 border-t border-indigo-100/60 dark:border-indigo-900/40 text-[11px] text-indigo-800 dark:text-indigo-300">
              <strong>{isEn ? 'Sensory Trigger:' : 'संवेदी आवेग:'}</strong>{' '}
              {isEn
                ? mahaPlanet.antahkarana.manas.impulsePatternEn
                : mahaPlanet.antahkarana.manas.impulsePatternHi}
            </div>
          </div>

          {/* Buddhi */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100 dark:border-indigo-900/60">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                  insights
                </span>
                <span>{isEn ? mahaPlanet.antahkarana.buddhi.titleEn : mahaPlanet.antahkarana.buddhi.titleHi}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-semibold">
                {mahaPlanet.antahkarana.buddhi.operatingScorePct}% {isEn ? 'Discernment' : 'विवेक'}
              </span>
            </div>
            <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? mahaPlanet.antahkarana.buddhi.descEn : mahaPlanet.antahkarana.buddhi.descHi}
            </p>
            <div className="pt-1.5 border-t border-indigo-100/60 dark:border-indigo-900/40 text-[11px] text-indigo-800 dark:text-indigo-300">
              <strong>{isEn ? 'Decision Style:' : 'निर्णय शैली:'}</strong>{' '}
              {isEn
                ? mahaPlanet.antahkarana.buddhi.decisionStyleEn
                : mahaPlanet.antahkarana.buddhi.decisionStyleHi}
            </div>
          </div>

          {/* Ahamkara */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100 dark:border-indigo-900/60">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-purple-600 dark:text-purple-400" aria-hidden="true">
                  shield_person
                </span>
                <span>{isEn ? mahaPlanet.antahkarana.ahamkara.titleEn : mahaPlanet.antahkarana.ahamkara.titleHi}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-purple-600 dark:text-purple-400 font-semibold">
                {mahaPlanet.antahkarana.ahamkara.operatingScorePct}% {isEn ? 'Sovereignty' : 'अस्मिता'}
              </span>
            </div>
            <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? mahaPlanet.antahkarana.ahamkara.descEn : mahaPlanet.antahkarana.ahamkara.descHi}
            </p>
            <div className="pt-1.5 border-t border-indigo-100/60 dark:border-indigo-900/40 text-[11px] text-purple-900 dark:text-purple-200 font-serif italic">
              {isEn
                ? mahaPlanet.antahkarana.ahamkara.identityThemeEn
                : mahaPlanet.antahkarana.ahamkara.identityThemeHi}
            </div>
          </div>

          {/* Chitta */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100 dark:border-indigo-900/60">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                  memory
                </span>
                <span>{isEn ? mahaPlanet.antahkarana.chitta.titleEn : mahaPlanet.antahkarana.chitta.titleHi}</span>
              </span>
              <span className="text-[11px] font-mono tabular-nums text-amber-600 dark:text-amber-400 font-semibold">
                {mahaPlanet.antahkarana.chitta.operatingScorePct}% {isEn ? 'Subconscious' : 'संस्कार'}
              </span>
            </div>
            <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {isEn ? mahaPlanet.antahkarana.chitta.descEn : mahaPlanet.antahkarana.chitta.descHi}
            </p>
            <div className="pt-1.5 border-t border-indigo-100/60 dark:border-indigo-900/40 text-[11px] text-amber-800 dark:text-amber-300">
              <strong>{isEn ? 'Karmic Surfacing:' : 'सक्रिय संस्कार:'}</strong>{' '}
              {isEn
                ? mahaPlanet.antahkarana.chitta.karmicSurfacingEn
                : mahaPlanet.antahkarana.chitta.karmicSurfacingHi}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Natal Kundali House Activation & Dignity */}
      {activeTab === 'natal_house' && (
        <div className="relative z-10 flex flex-col gap-3.5 text-xs">
          {/* Main Natal House Card */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-indigo-950 dark:text-indigo-100">
                  {isEn ? mahaHouseTitleEn : mahaHouseTitleHi}
                </span>
                <span aria-hidden="true" className="text-indigo-400 dark:text-indigo-600">·</span>
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">
                  {isEn ? mahaHouseDomainEn : mahaHouseDomainHi}
                </span>
              </div>

              {mahaNatal && (
                <div className="flex items-center gap-2 font-mono tabular-nums text-xs">
                  <span className="px-2 py-0.5 rounded-full font-bold bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border border-indigo-300/50 dark:border-indigo-700/50">
                    {mahaNatal.rashiNameHi} ({mahaNatal.degreeFormatted})
                  </span>
                  <span className="px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300/50 dark:border-amber-700/50">
                    {mahaNatal.dignityLabelHi}
                  </span>
                </div>
              )}
            </div>

            <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
              {dignityImpactHi}
            </p>
            {isEn && (
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {dignityImpactEn}
              </p>
            )}
          </div>

          {/* Karaka Themes & Specific Astrological Anchor */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container/80 flex flex-col gap-1.5 shadow-2xs">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                  hub
                </span>
                <span>{isEn ? 'Planetary Karakas & Life Anchors' : 'नैसर्गिक कारकत्व व जीवन आधार'}</span>
              </span>
              <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
                {isEn ? mahaPlanet.karakaThemeEn : mahaPlanet.karakaThemeHi}
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container/80 flex flex-col gap-1.5 shadow-2xs">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{isEn ? 'Sub-Period Lord Placement' : 'अन्तर्दशा नाथ स्थिति'}</span>
              </span>
              <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
                {antarNatal
                  ? (isEn
                      ? `${antarPlanet.nameEn} occupies House ${antarNatal.house} in ${antarNatal.rashiNameHi} (${antarNatal.dignityLabelHi}).`
                      : `${antarPlanet.nameHi} आपकी कुंडली के भाव ${antarNatal.house} में ${antarNatal.rashiNameHi} (${antarNatal.dignityLabelHi}) में स्थित हैं।`)
                  : (isEn ? 'Sub-period lord is active.' : 'अन्तर्दशा नाथ की सक्रियता बनी हुई है।')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Macro-Micro Interplay (Mahadasha vs Antardasha) */}
      {activeTab === 'interplay' && (
        <div className="relative z-10 flex flex-col gap-3.5 text-xs">
          {/* Executive Synthesis Box */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2.5 shadow-2xs">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-950 dark:text-indigo-100">
              <span className="material-symbols-outlined text-[20px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                compare_arrows
              </span>
              <span>{isEn ? 'Macro-Micro Consciousness Synthesis' : 'दीर्घकालिक पृष्ठभूमि बनाम दैनिक चेतना'}</span>
            </div>

            <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium text-sm">
              {isEn ? interplaySynthesisEn : interplaySynthesisHi}
            </p>
            <PlainMeaning reading={analysis.plain} />
          </div>

          {/* Dual Columns: Macro Terrain vs Micro Focus */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/40 flex flex-col gap-2 shadow-2xs">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">hourglass_top</span>
                <span>{isEn ? `Macro Theme: ${mahaPlanet.nameEn}` : `महादशा पृष्ठभूमि: ${mahaPlanet.nameHi}`}</span>
              </span>
              <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
                {isEn ? mahaPlanet.archetypeEn : mahaPlanet.archetypeHi}
              </p>
              <span className="text-[11px] text-indigo-700/90 dark:text-indigo-300/90">
                {isEn ? 'Governs long-range life trajectory and enduring identity.' : 'दीर्घकालिक जीवन दिशा व मूल अस्मिता का निर्धारण।'}
              </span>
            </div>

            <div className="p-4 rounded-xl border border-purple-200/80 dark:border-purple-800/70 bg-purple-50/70 dark:bg-purple-950/40 flex flex-col gap-2 shadow-2xs">
              <span className="font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">touch_app</span>
                <span>{isEn ? `Micro Trigger: ${antarPlanet.nameEn}` : `अन्तर्दशा प्रेरक: ${antarPlanet.nameHi}`}</span>
              </span>
              <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
                {isEn ? antarPlanet.archetypeEn : antarPlanet.archetypeHi}
              </p>
              <span className="text-[11px] text-purple-700/90 dark:text-purple-300/90">
                {isEn ? 'Colors immediate daily cognitive tone and decision instincts.' : 'दैनिक मनोभाव, तात्कालिक निर्णय व संवेदी अनुभूतियों का संचालन।'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Shadow Traps & Pratipaksha Bhavana (Cognitive Reframing) */}
      {activeTab === 'shadow_reframing' && (
        <div className="relative z-10 flex flex-col gap-3.5 text-xs">
          {/* Shadow Archetype Warning */}
          <div className="p-4 rounded-xl border border-rose-200/80 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/40 flex flex-col gap-2.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="font-bold text-rose-900 dark:text-rose-300 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-rose-600 dark:text-rose-400" aria-hidden="true">
                  warning
                </span>
                <span>{isEn ? `Shadow Trap: ${mahaPlanet.shadow.archetypeEn}` : `छाया स्वरूप: ${mahaPlanet.shadow.archetypeHi}`}</span>
              </div>
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                {isEn ? 'Ego Distortion' : 'अहंकार भ्रम'}
              </span>
            </div>

            <p className="text-rose-950 dark:text-rose-100 leading-relaxed font-medium">
              {isEn ? mahaPlanet.shadow.coreDistortionEn : mahaPlanet.shadow.coreDistortionHi}
            </p>

            <div className="pt-2 border-t border-rose-200/60 dark:border-rose-800/50 flex flex-col gap-1.5">
              <span className="font-semibold text-rose-900 dark:text-rose-200">
                {isEn ? 'Early Warning Signals to Catch:' : 'प्रारंभिक चेतावनी संकेत (सचेत रहें):'}
              </span>
              <ul className="list-disc pl-4 space-y-1 text-rose-950 dark:text-rose-100">
                {(isEn ? mahaPlanet.shadow.warningSignalsEn : mahaPlanet.shadow.warningSignalsHi).map((sig, idx) => (
                  <li key={idx}>{sig}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Pratipaksha Bhavana (The Golden Vedic Antidote) */}
          <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 flex flex-col gap-2 shadow-2xs">
            <div className="font-bold text-emerald-900 dark:text-emerald-300 text-sm flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                published_with_changes
              </span>
              <span>{isEn ? 'Pratipaksha Bhavana (Cognitive Reframing)' : 'प्रतिपक्ष भावनम् (संज्ञानात्मक रूपांतरण)'}</span>
            </div>

            <p className="text-emerald-950 dark:text-emerald-100 leading-relaxed font-serif text-sm font-semibold italic">
              {isEn ? mahaPlanet.shadow.pratipakshaBhavanaEn : mahaPlanet.shadow.pratipakshaBhavanaHi}
            </p>

            <span className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
              {isEn
                ? 'Patnajali Yoga Sutra 2.33: When disturbed by negative cognitive distortions, deliberately cultivate opposite wholesome contemplation.'
                : 'पतंजलि योगसूत्र २.३३: “वितर्कबाधने प्रतिपक्षभावनम्” — नकारात्मक मानसिक वृत्तियों के उठते ही विपरीत सात्विक भाव का अभ्यास करें।'}
            </span>
          </div>
        </div>
      )}

      {/* Tab 5: Sattvavajaya Chikitsa (Ayurvedic Psychology & Grounding Protocol) */}
      {activeTab === 'sattvavajaya' && (
        <div className="relative z-10 flex flex-col gap-3.5 text-xs">
          {/* Pranayama & Breathwork Card */}
          <div className="p-4 rounded-xl border border-amber-200/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/40 flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-900 dark:text-amber-300 text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                  air
                </span>
                <span>{isEn ? mahaPlanet.sattvavajaya.pranayamaNameEn : mahaPlanet.sattvavajaya.pranayamaNameHi}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-300/50 dark:border-amber-700/50 font-mono tabular-nums">
                {mahaPlanet.sattvavajaya.pranayamaRatio}
              </span>
            </div>

            <p className="text-amber-950 dark:text-amber-100 leading-relaxed font-medium">
              {isEn ? mahaPlanet.sattvavajaya.pranayamaTechniqueEn : mahaPlanet.sattvavajaya.pranayamaTechniqueHi}
            </p>
          </div>

          {/* Atma-Vichara (Self-Inquiry) Journaling Prompt */}
          <div className="p-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-white/85 dark:bg-dark-surface-container/80 flex flex-col gap-2 shadow-2xs">
            <div className="font-bold text-indigo-900 dark:text-indigo-300 text-sm flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                edit_note
              </span>
              <span>{isEn ? 'Atma-Vichara (Contemplative Self-Inquiry Prompt)' : 'आत्म-विचार (दैनिक चिंतन प्रश्न)'}</span>
            </div>

            <p className="text-indigo-950 dark:text-indigo-100 text-sm font-serif italic leading-relaxed font-semibold">
              {isEn ? mahaPlanet.sattvavajaya.atmaVicharaPromptEn : mahaPlanet.sattvavajaya.atmaVicharaPromptHi}
            </p>
          </div>

          {/* Daily Grounding Habits & Peace Mantra */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 bg-white/80 dark:bg-dark-surface-container/80 flex flex-col gap-1.5 shadow-2xs">
              <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">
                  task_alt
                </span>
                <span>{isEn ? 'Daily Sattvic Habits' : 'दैनिक सात्विक आचरण'}</span>
              </span>
              <ul className="list-disc pl-4 space-y-1 text-light-on-surface/90 dark:text-dark-on-surface/90">
                {(isEn ? mahaPlanet.sattvavajaya.dailyGroundingHabitsEn : mahaPlanet.sattvavajaya.dailyGroundingHabitsHi).map((habit, idx) => (
                  <li key={idx}>{habit}</li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl border border-purple-200/70 dark:border-purple-800/60 bg-purple-50/70 dark:bg-purple-950/40 flex flex-col justify-between gap-2 shadow-2xs">
              <div className="flex flex-col gap-1">
                <span className="font-bold text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-purple-600 dark:text-purple-400" aria-hidden="true">
                    healing
                  </span>
                  <span>{isEn ? 'Sattvavajaya Therapy Focus' : 'सत्त्वावजय चिकित्सा सूत्र'}</span>
                </span>
                <p className="text-light-on-surface/90 dark:text-dark-on-surface/90 leading-relaxed font-medium">
                  {isEn ? mahaPlanet.sattvavajaya.psychologicalTherapyEn : mahaPlanet.sattvavajaya.psychologicalTherapyHi}
                </p>
              </div>

              <div className="pt-2 border-t border-purple-200/60 dark:border-purple-800/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-purple-900 dark:text-purple-200">
                <span>
                  <strong>{isEn ? 'Presiding Deity:' : 'आराध्य देवता:'}</strong>{' '}
                  {isEn ? mahaPlanet.sattvavajaya.presidingDeityEn : mahaPlanet.sattvavajaya.presidingDeityHi}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('dasha-mantra-recommendation')
                      ?.scrollIntoView({ behavior: getPreferredScrollBehavior(), block: 'nearest' });
                  }}
                  className="font-bold text-indigo-700 dark:text-indigo-300 hover:underline min-h-[40px] px-2"
                >
                  {isEn ? 'Chant Mantra Below ↓' : 'नीचे मंत्र उच्चारण सुनें ↓'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Mantra Recommendation & Audio Recitation Section */}
      <DashaMantraRecommendationSection
        mahaPlanet={mahaPlanet}
        languageMode={languageMode}
      />

      {/* Footer Navigation Strip */}
      <footer className="pt-3 border-t border-indigo-200/70 dark:border-indigo-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs relative z-10">
        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isEn
            ? 'Based on Parashari Vimshottari Dasha, Samkhya Antahkarana psychology and Patanjali Yoga Sutras.'
            : 'पराशरी विंशोत्तरी दशा, सांख्य अन्तःकरण दर्शन एवं पतंजलि योगसूत्र पर आधारित विश्लेषण।'}
        </span>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 transition-colors self-end sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span>{isEn ? 'Collapse Analysis ↑' : 'विश्लेषण समेटें ↑'}</span>
          </button>
        )}
      </footer>
    </div>
  );
};
