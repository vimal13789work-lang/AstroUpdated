import React, { useMemo, useState } from 'react';
import { PanchangData, formatDegreesHi } from '../../lib/vedicPanchang';
import { KundaliData, KundaliPlanetPosition, RASHI_NAMES_HI } from '../../lib/vedicKundali';
import {
  ImpactTone,
  evaluateElementResonance,
  evaluateJupiterTransit,
  evaluateRahuKetuTransit,
  evaluateSaturnTransit,
  getHouseFromRashi,
} from '../../lib/gocharRashiImpact';
import { PlainMeaning } from '../common/PlainMeaning';
import { RASHI_META_TABLE } from '../../lib/dailyRashifal';

interface GocharRashiImpactCardProps {
  panchang: PanchangData;
  kundali: KundaliData;
  transitKundali: KundaliData;
  activeRashiIdx: number;
  isDefaultProfile: boolean;
  profileName: string;
  onOpenKundaliProfile?: () => void;
}

function toneTextClass(tone: ImpactTone): string {
  if (tone === 'shubh') return 'text-light-tertiary dark:text-dark-tertiary';
  if (tone === 'sanyam') return 'text-light-error dark:text-dark-error';
  return 'text-light-secondary dark:text-dark-secondary';
}

function toneSymbol(tone: ImpactTone): string {
  if (tone === 'shubh') return '●';
  if (tone === 'sanyam') return '▲';
  return '◆';
}

export const GocharRashiImpactCard: React.FC<GocharRashiImpactCardProps> = ({
  panchang,
  kundali,
  transitKundali,
  activeRashiIdx,
  isDefaultProfile,
  profileName,
  onOpenKundaliProfile,
}) => {
  const [referenceBasis, setReferenceBasis] = useState<'moon' | 'lagna'>('moon');

  const refRashiIdx =
    referenceBasis === 'lagna' ? kundali.lagnaRashiIndex : activeRashiIdx;
  const refMeta = RASHI_META_TABLE[refRashiIdx] ?? RASHI_META_TABLE[0];
  const basisLabelHi =
    referenceBasis === 'lagna'
      ? `लग्न राशि (${refMeta.nameHi})`
      : `चन्द्र राशि (${refMeta.nameHi})`;

  const todayMoonRashiIdx = Math.max(0, RASHI_NAMES_HI.indexOf(panchang.chandraRashiHi));
  const todayMoonMeta = RASHI_META_TABLE[todayMoonRashiIdx] ?? RASHI_META_TABLE[0];

  const { saturnEval, jupiterEval, rahuKetuEval, elementResonance, moonHouse } = useMemo(() => {
    const saturn = transitKundali.planets.find((p) => p.key === 'saturn') ?? transitKundali.planets[6];
    const jupiter = transitKundali.planets.find((p) => p.key === 'jupiter') ?? transitKundali.planets[4];
    const rahu = transitKundali.planets.find((p) => p.key === 'rahu') ?? transitKundali.planets[7];
    const ketu = transitKundali.planets.find((p) => p.key === 'ketu') ?? transitKundali.planets[8];

    return {
      saturnEval: evaluateSaturnTransit(saturn, refRashiIdx, basisLabelHi),
      jupiterEval: evaluateJupiterTransit(jupiter, refRashiIdx, basisLabelHi),
      rahuKetuEval: evaluateRahuKetuTransit(rahu, ketu, refRashiIdx, basisLabelHi),
      elementResonance: evaluateElementResonance(
        refMeta.elementHi,
        todayMoonMeta.elementHi,
        refMeta.nameHi,
        todayMoonMeta.nameHi
      ),
      moonHouse: getHouseFromRashi(todayMoonRashiIdx, refRashiIdx),
    };
  }, [
    transitKundali.planets,
    refRashiIdx,
    basisLabelHi,
    refMeta.elementHi,
    refMeta.nameHi,
    todayMoonMeta.elementHi,
    todayMoonMeta.nameHi,
    todayMoonRashiIdx,
  ]);

  const nakshatraLimb = panchang.limbs[2];
  const evaluations = [saturnEval, jupiterEval, rahuKetuEval];

  return (
    <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 lg:p-6 flex flex-col justify-between gap-4">
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            साढ़े साती · कंटक शनि · गुरु बल · राहु–केतु व तत्व सामंजस्य
          </div>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            गोचर राशि प्रभाव कार्ड
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            आधार: {basisLabelHi} · स्वामी {refMeta.lordHi} · तत्व {refMeta.elementHi}
            {profileName.trim() ? ` · प्रोफ़ाइल: ${profileName.trim()}` : ''}
          </p>
        </div>

        {/* Interactive Reference Basis Toggle (Moon Sign vs Lagna Sign) */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 self-start shrink-0"
          role="group"
          aria-label="गोचर गणना आधार"
        >
          <button
            type="button"
            aria-pressed={referenceBasis === 'moon'}
            onClick={() => setReferenceBasis('moon')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              referenceBasis === 'moon'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            चन्द्र राशि से
          </button>
          <button
            type="button"
            aria-pressed={referenceBasis === 'lagna'}
            onClick={() => setReferenceBasis('lagna')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              referenceBasis === 'lagna'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            लग्न से ({kundali.lagnaRashiNameHi})
          </button>
        </div>
      </header>

      {/* Fallback Prompt if User Has Not Saved Personal Birth Profile */}
      {isDefaultProfile && (
        <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            <strong className="text-light-primary dark:text-dark-primary">
              व्यक्तिगत जन्म कुंडली जोड़ें:
            </strong>{' '}
            अभी मानक उदाहरण विवरण के आधार पर गोचर दिख रहा है। अपनी सटीक जन्म चन्द्र राशि, लग्न, साढ़े साती व कंटक शनि जानने के लिए जन्म विवरण दर्ज करें।
          </div>
          {onOpenKundaliProfile && (
            <button
              type="button"
              onClick={onOpenKundaliProfile}
              className="px-3.5 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              जन्म विवरण जोड़ें →
            </button>
          )}
        </div>
      )}

      {/* Element Resonance Bar (तत्व सामंजस्य) */}
      <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
            तत्व सामंजस्य · {elementResonance.refElementHi} (आपका तत्व) × {elementResonance.moonElementHi} (आज का चन्द्र)
          </span>
          <span className={`font-semibold ${toneTextClass(elementResonance.tone)}`}>
            {toneSymbol(elementResonance.tone)} {elementResonance.statusLabelHi}
          </span>
        </div>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
          {elementResonance.explanationHi}
        </p>
      </div>

      {/* Major Slow-Planet Transits: Saturn, Jupiter, Rahu-Ketu */}
      <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
        {evaluations.map((item) => (
          <div key={item.planetTitleHi} className="py-3 first:pt-1 last:pb-1 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2 text-xs sm:text-sm">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {item.planetSymbol} {item.planetTitleHi}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.transitRashiHi}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.degreeHi}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  · भाव {item.houseFromRef}
                  {item.isRetrograde ? ' · वक्री' : ''}
                </span>
              </div>

              <span className={`text-xs font-semibold ${toneTextClass(item.tone)}`}>
                {toneSymbol(item.tone)} {item.statusTitleHi}
              </span>
            </div>

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {item.detailHi}
            </p>
            <div className="text-[11px] text-light-on-surface dark:text-dark-on-surface">
              <span className="font-medium text-light-secondary dark:text-dark-secondary">
                व्यावहारिक सुझाव:
              </span>{' '}
              {item.remedyOrTipHi}
            </div>
            <PlainMeaning reading={item.plain} />
          </div>
        ))}
      </div>

      {/* Compact Daily Sun/Moon/Vaas Coordinate Footer */}
      <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            आज का चन्द्र गोचर
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            {panchang.chandraRashiHi} · भाव {moonHouse}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            सूर्य स्थिति
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            {panchang.suryaRashiHi} ({formatDegreesHi(panchang.sunLongitude % 30)})
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            नक्षत्र
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            {nakshatraLimb.nameHi} · {nakshatraLimb.lordHi}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            चन्द्र निवास / अग्निवास
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
            {panchang.chandraNivasHi} · {panchang.agniVaasHi.split(' ')[0]}
          </span>
        </div>
      </footer>
    </article>
  );
};
