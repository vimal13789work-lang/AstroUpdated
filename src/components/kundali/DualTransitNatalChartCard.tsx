import React, { useMemo, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { RASHI_NAMES_HI, PlanetKey } from '../../lib/vedicKundali';
import {
  NorthIndianChartSvg,
  SouthIndianChartSvg,
  PLANET_NAME_EN,
  RASHI_SHORT_EN,
  SimpleHouseCell,
} from './KundaliChartVisuals';

type ChartChartOrientation = 'lagna' | 'chandra';
type OverlayDisplayMode = 'dual' | 'natal' | 'transit';
type VisualStyle = 'north' | 'south';

export const DualTransitNatalChartCard: React.FC = () => {
  const { kundali, transitKundali, profile } = useUserProfile();
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';

  const [orientation, setOrientation] = useState<ChartChartOrientation>('lagna');
  const [displayMode, setDisplayMode] = useState<OverlayDisplayMode>('dual');
  const [visualStyle, setVisualStyle] = useState<VisualStyle>('north');
  const [selectedHouse, setSelectedHouse] = useState<number | null>(null);

  const natalMoon = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon')!,
    [kundali.planets]
  );

  const transitSaturn = useMemo(
    () => transitKundali.planets.find((p) => p.key === 'saturn')!,
    [transitKundali.planets]
  );

  const transitJupiter = useMemo(
    () => transitKundali.planets.find((p) => p.key === 'jupiter')!,
    [transitKundali.planets]
  );

  // Compute special Gochar Yoga highlights
  const shaniFromMoon = ((transitSaturn.rashiIndex - natalMoon.rashiIndex + 12) % 12) + 1;
  const isSadeSati = shaniFromMoon === 12 || shaniFromMoon === 1 || shaniFromMoon === 2;
  const isAshtamaShani = shaniFromMoon === 8;
  const isKantakaShani = shaniFromMoon === 4;

  const guruFromMoon = ((transitJupiter.rashiIndex - natalMoon.rashiIndex + 12) % 12) + 1;
  const isGuruBenefic = [2, 5, 7, 9, 11].includes(guruFromMoon);

  // Construct overlaid 12 houses
  const chartHouses: SimpleHouseCell[] = useMemo(() => {
    const referenceRashiIdx =
      orientation === 'lagna' ? kundali.lagnaRashiIndex : natalMoon.rashiIndex;

    const cells: SimpleHouseCell[] = [];

    for (let hNum = 1; hNum <= 12; hNum++) {
      const rashiIndex = (referenceRashiIdx + (hNum - 1)) % 12;
      const rashiNumber = rashiIndex + 1;
      const rashiNameHi = RASHI_NAMES_HI[rashiIndex];

      const planets: SimpleHouseCell['planets'] = [];

      // Add Natal Planets if mode includes natal
      if (displayMode === 'dual' || displayMode === 'natal') {
        const natalInRashi = kundali.planets.filter((p) => p.rashiIndex === rashiIndex);
        for (const np of natalInRashi) {
          planets.push({
            key: np.key,
            shortHi: np.shortHi,
            nameHi: np.nameHi,
            symbol: np.symbol,
            degree: np.degreeInRashi,
            isRetrograde: np.isRetrograde,
            isCombust: np.isCombust,
            badge: displayMode === 'dual' ? 'ⁿ' : undefined,
          });
        }
      }

      // Add Transit Planets if mode includes transit
      if (displayMode === 'dual' || displayMode === 'transit') {
        const transitInRashi = transitKundali.planets.filter((p) => p.rashiIndex === rashiIndex);
        for (const tp of transitInRashi) {
          planets.push({
            key: tp.key,
            shortHi: tp.shortHi,
            nameHi: `गोचर ${tp.nameHi}`,
            symbol: tp.symbol,
            degree: tp.degreeInRashi,
            isRetrograde: tp.isRetrograde,
            badge: displayMode === 'dual' ? 'ᵗ' : undefined,
          });
        }
      }

      cells.push({
        houseNumber: hNum,
        rashiIndex,
        rashiNumber,
        rashiNameHi,
        planets,
      });
    }

    return cells;
  }, [orientation, displayMode, kundali, transitKundali, natalMoon.rashiIndex]);

  const selectedCell = useMemo(() => {
    if (!selectedHouse) return null;
    return chartHouses.find((h) => h.houseNumber === selectedHouse) ?? null;
  }, [selectedHouse, chartHouses]);

  return (
    <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-5 md:p-6 shadow-sm space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500/20 to-indigo-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">layers</span>
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-headline font-semibold text-base md:text-lg text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Dual Transit-over-Natal Chart Overlay' : 'गोचर-जन्म चक्र अध्यारोपण (Dual Overlay)'}
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary dark:text-dark-primary font-bold">
                लाइव संचरण
              </span>
            </div>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Superimpose today’s transiting planets over your birth chart'
                : 'जन्म-कुंडली के ऊपर आज के लाइव गोचर ग्रहों का प्रत्यक्ष संगम'}
            </p>
          </div>
        </div>

        {/* Style & Orientation Toggles */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Chart Style (North/South) */}
          <div className="flex rounded-lg border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setVisualStyle('north')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                visualStyle === 'north'
                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              उत्तर
            </button>
            <button
              type="button"
              onClick={() => setVisualStyle('south')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                visualStyle === 'south'
                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              दक्षिण
            </button>
          </div>

          {/* Orientation: Lagna vs Chandra */}
          <div className="flex rounded-lg border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setOrientation('lagna')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                orientation === 'lagna'
                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Lagna Base' : 'लग्न कुण्डली'}
            </button>
            <button
              type="button"
              onClick={() => setOrientation('chandra')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                orientation === 'chandra'
                  ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Chandra Base' : 'चन्द्र कुण्डली'}
            </button>
          </div>

          {/* Display Mode: Dual / Natal / Transit */}
          <div className="flex rounded-lg border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={() => setDisplayMode('dual')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                displayMode === 'dual'
                  ? 'bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Dual' : 'दोनों साथ'}
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('natal')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                displayMode === 'natal'
                  ? 'bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Natal' : 'जन्म'}
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('transit')}
              className={`px-2.5 py-1 text-xs font-semibold ${
                displayMode === 'transit'
                  ? 'bg-light-secondary text-light-on-secondary dark:bg-dark-secondary dark:text-dark-on-secondary'
                  : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Transit' : 'गोचर'}
            </button>
          </div>
        </div>
      </div>

      {/* Special Highlights Badges (Sade Sati, Guru Drishti, etc.) */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {isSadeSati ? (
          <div className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-center gap-1.5 font-medium">
            <span className="material-symbols-outlined text-[15px] text-amber-600" aria-hidden="true">warning</span>
            <span>
              <strong>साढ़े साती सक्रिय:</strong> गोचर शनि जन्म चन्द्र से {shaniFromMoon === 12 ? 'द्वादश (प्रथम चरण)' : shaniFromMoon === 1 ? 'प्रथम (द्वितीय चरण - शिखर)' : 'द्वितीय (तृतीय चरण)'} भाव में है।
            </span>
          </div>
        ) : isAshtamaShani ? (
          <div className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-900 dark:text-rose-200 flex items-center gap-1.5 font-medium">
            <span className="material-symbols-outlined text-[15px] text-rose-600" aria-hidden="true">report</span>
            <span>
              <strong>अष्टम शनि गोचर:</strong> शनि अष्टम भाव में संचरण कर रहे हैं — स्वास्थ्य व वाणी में संयम रखें।
            </span>
          </div>
        ) : isKantakaShani ? (
          <div className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex items-center gap-1.5 font-medium">
            <span className="material-symbols-outlined text-[15px] text-amber-600" aria-hidden="true">warning</span>
            <span>
              <strong>शनि ढैया सक्रिय:</strong> गोचर शनि जन्म चन्द्र से चौथे भाव में है (साढ़े साती नहीं)।
            </span>
          </div>
        ) : (
          <div className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5 font-medium">
            <span className="material-symbols-outlined text-[15px] text-emerald-600" aria-hidden="true">check_circle</span>
            <span>शनि साढ़े साती मुक्त गोचर (चन्द्र से {shaniFromMoon}वें भाव में)</span>
          </div>
        )}

        {isGuruBenefic && (
          <div className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-900 dark:text-sky-200 flex items-center gap-1.5 font-medium">
            <span className="material-symbols-outlined text-[15px] text-sky-600" aria-hidden="true">auto_awesome</span>
            <span>
              <strong>शुभ गुरु गोचर:</strong> देवगुरु बृहस्पति जन्म चन्द्र से {guruFromMoon}वें भाव में शुभ फलदायक हैं।
            </span>
          </div>
        )}
      </div>

      {/* Main Chart + House Details side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* SVG Chart Container */}
        <div className="lg:col-span-7 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container-low p-3 md:p-4 flex flex-col items-center">
          <div className="w-full max-w-[340px]">
            {visualStyle === 'north' ? (
              <NorthIndianChartSvg
                houses={chartHouses}
                selectedHouse={selectedHouse}
                onSelectHouse={(h) => setSelectedHouse((prev) => (prev === h ? null : h))}
                centerLabel={
                  displayMode === 'dual'
                    ? orientation === 'lagna' ? 'लग्न+गोचर' : 'चन्द्र+गोचर'
                    : displayMode === 'natal' ? 'जन्म चक्र' : 'गोचर चक्र'
                }
                useEnglish={isEn}
              />
            ) : (
              <SouthIndianChartSvg
                houses={chartHouses}
                lagnaRashiIndex={orientation === 'lagna' ? kundali.lagnaRashiIndex : natalMoon.rashiIndex}
                centerTitle={orientation === 'lagna' ? (isEn ? 'Lagna' : 'लग्न गोचर') : (isEn ? 'Chandra' : 'चन्द्र गोचर')}
                selectedHouse={selectedHouse}
                onSelectHouse={(h) => setSelectedHouse((prev) => (prev === h ? null : h))}
                useEnglish={isEn}
              />
            )}
          </div>

          {/* Chart Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] mt-3 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 w-full text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {displayMode === 'dual' && (
              <>
                <span className="flex items-center gap-1 font-semibold text-light-on-surface dark:text-dark-on-surface">
                  <span>ग्रहⁿ</span>
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
                    = जन्म कुण्डली (Natal)
                  </span>
                </span>
                <span className="flex items-center gap-1 font-semibold text-light-primary dark:text-dark-primary">
                  <span>ग्रहᵗ</span>
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
                    = आज का लाइव गोचर (Transit)
                  </span>
                </span>
              </>
            )}
            <span>* वक्री (Retrograde)</span>
          </div>
        </div>

        {/* Selected House / Gochar Drilldown Panel */}
        <div className="lg:col-span-5 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low dark:bg-dark-surface-container-low p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2">
            <h4 className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                travel_explore
              </span>
              <span>
                {selectedCell
                  ? `भाव ${selectedCell.houseNumber} (${selectedCell.rashiNameHi} राशि)`
                  : 'भाव विवरण (House Drilldown)'}
              </span>
            </h4>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectedCell ? `${selectedCell.planets.length} ग्रह स्थित` : 'किसी भाव पर क्लिक करें'}
            </span>
          </div>

          {selectedCell ? (
            <div className="space-y-3">
              <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                राशि स्वामी:{' '}
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {selectedCell.rashiNameHi}
                </strong>{' '}
                (राशि संख्या {selectedCell.rashiNumber})
              </div>

              {selectedCell.planets.length > 0 ? (
                <div className="space-y-2">
                  {selectedCell.planets.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-light-primary dark:text-dark-primary">
                          {p.symbol}
                        </span>
                        <div>
                          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {p.nameHi}
                          </span>
                          {p.badge === 'ᵗ' ? (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                              गोचर
                            </span>
                          ) : (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                              जन्म
                            </span>
                          )}
                        </div>
                      </div>
                      {p.isRetrograde && (
                        <span className="text-[10px] font-semibold text-amber-600">वक्री</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant italic py-3 text-center">
                  इस भाव में कोई जन्म या गोचर ग्रह नहीं है।
                </p>
              )}
            </div>
          ) : (
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant py-4 space-y-2">
              <p>
                कुण्डली के किसी भी भाव (त्रिकोण, केंद्र, उपचय) पर क्लिक करके देखें कि उसमें आपके कौन से जन्म ग्रह और कौन से गोचर ग्रह एक साथ विराजमान हैं।
              </p>
              <div className="p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-[11px] leading-relaxed">
                💡 <strong>ज्योतिष नियम:</strong> जब गोचर के शुभ ग्रह (गुरु, शुक्र, बुध) जन्म कुण्डली के शुभ भावों या चन्द्रमा पर संचरण करते हैं, तो जीवन में नए शुभ अवसर प्रशस्त होते हैं।
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
