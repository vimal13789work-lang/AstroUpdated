import { Why } from '../common/Why';
import { KundaliLinkStrip } from '../common/KundaliLinkStrip';
import { PlainMeaning } from '../common/PlainMeaning';
import { plainVastuSector } from '../../lib/plainReading';
import React, { useMemo, useState } from 'react';
import {
  VASTU_SECTORS,
  VASTU_USE_CASES,
  WEEKDAY_DISHA_SHOOL_ID,
  doorDirectionsForMoon,
  getPersonalLagnaVastuDirection,
  vastuVerse,
  type VastuDirectionId,
  type VastuUseCaseId,
} from '../../lib/vastuShastra';
import { PanchangData } from '../../lib/vedicPanchang';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface VastuDirectionViewProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

export const VastuDirectionView: React.FC<VastuDirectionViewProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { kundali } = useUserProfile();

  const personalLagnaDirId = useMemo(
    () => getPersonalLagnaVastuDirection(kundali.lagnaRashiIndex),
    [kundali.lagnaRashiIndex]
  );
  const personalMoonDirId = useMemo(() => {
    const moonRashiIdx =
      kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ??
      kundali.lagnaRashiIndex;
    return getPersonalLagnaVastuDirection(moonRashiIdx);
  }, [kundali.planets, kundali.lagnaRashiIndex]);

  const doors = doorDirectionsForMoon(kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? kundali.lagnaRashiIndex);
  const doorNames = (en: boolean) =>
    doors.map((d) => VASTU_SECTORS.find((x) => x.id === d)!).map((x) => (en ? x.nameEn : x.nameHi)).join(en ? ' or ' : ' या ');

  const dishaShoolDirId = WEEKDAY_DISHA_SHOOL_ID[panchang.weekdayIndex] ?? 'E';

  const [selectedDir, setSelectedDir] = useState<VastuDirectionId>(personalLagnaDirId);
  const [useCase, setUseCase] = useState<VastuUseCaseId>('all');

  const activeSector = useMemo(
    () => VASTU_SECTORS.find((s) => s.id === selectedDir) ?? VASTU_SECTORS[1],
    [selectedDir]
  );

  const cardinalSectors = useMemo(
    () => VASTU_SECTORS.filter((s) => s.id !== 'CENTER'),
    []
  );

  const centerSector = useMemo(
    () => VASTU_SECTORS.find((s) => s.id === 'CENTER')!,
    []
  );

  const matchingDirs = useMemo(() => {
    if (useCase === 'all') return new Set<VastuDirectionId>();
    return new Set(
      VASTU_SECTORS.filter((s) => s.useCases.includes(useCase)).map((s) => s.id)
    );
  }, [useCase]);

  const lagnaSector = VASTU_SECTORS.find((s) => s.id === personalLagnaDirId);
  const moonSector = VASTU_SECTORS.find((s) => s.id === personalMoonDirId);

  return (
    <div className="flex flex-col gap-6">
        <KundaliLinkStrip />
      {/* Header & Personal Lagna Alignment Strip */}
      <section className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">
              {pickLang(
                languageMode,
                'अष्टदिक्पाल वास्तु पुरुष मण्डल एवं नवग्रह दिशा समन्वय',
                'Ashtadikpala Vastu Mandala & Planetary Alignment',
                'Vedic Vastu & Graha Direction Compass'
              )}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(
                languageMode,
                'वैदिक वास्तु व ग्रह दिशा दर्शक',
                'Vedic Vastu & Planetary Direction Wheel',
                'Vedic Vastu Direction Wheel'
              )}
            </h2>
          </div>

          <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {isEn ? 'Lagna lord’s direction:' : 'लग्न के स्वामी की दिशा:'}{' '}
              <strong className="text-emerald-700 dark:text-emerald-300">
                {isEn ? lagnaSector?.nameEn : lagnaSector?.nameHi}
              </strong>
            </span>
            <span>·</span>
            <span>
              {isEn ? 'Moon-sign lord’s direction:' : 'चन्द्र राशि के स्वामी की दिशा:'}{' '}
              <strong className="text-sky-700 dark:text-sky-300">
                {isEn ? moonSector?.nameEn : moonSector?.nameHi}
              </strong>
            </span>
            <span>·</span>
            <span className="text-rose-700 dark:text-rose-300 font-semibold">
              {isEn ? 'Today Disha Shool:' : 'आज का दिशाशूल:'} {panchang.dishaShoolHi}
            </span>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isEn
            ? `Main door for your Moon sign: ${doorNames(true)}. ${doors.length > 1 ? 'Two texts differ, so both are shown. ' : ''}Sleep with your head to the east or south. Room places are from Brihad Vastumala, Vastu Saukhya and Vishwakarma Prakash; colours and décor are the app’s own suggestions.`
            : `आपकी चन्द्र राशि के लिए मुख्य द्वार: ${doorNames(false)}। ${doors.length > 1 ? 'दो ग्रंथ अलग कहते हैं, इसलिए दोनों दिखाए हैं। ' : ''}सोते समय सिर पूर्व या दक्षिण की ओर रखें। कमरों की जगह बृहद्वास्तुमाला, वास्तुसौख्य और विश्वकर्मप्रकाश से है; रंग और सजावट ऐप के अपने सुझाव हैं।`}
        </p>

        {/* Use-Case Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {VASTU_USE_CASES.map((uc) => {
            const active = useCase === uc.id;
            return (
              <button
                key={uc.id}
                type="button"
                onClick={() => {
                  setUseCase(uc.id);
                  if (uc.id !== 'all') {
                    const first = VASTU_SECTORS.find((s) => s.useCases.includes(uc.id));
                    if (first) setSelectedDir(first.id);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-teal-600 text-white border-transparent'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-teal-500/10'
                }`}
              >
                {isEn ? uc.labelEn : uc.labelHi}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main SVG Wheel + Details Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 6 Cols: Interactive SVG Vastu Compass */}
        <div className="lg:col-span-6 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col items-center gap-4">
          <svg
            viewBox="0 0 360 360"
            className="w-full max-w-[360px] select-none"
            role="img"
            aria-label={isEn ? 'Interactive 8-direction Vedic Vastu compass wheel' : 'इंटरएक्टिव ८-दिशा वैदिक वास्तु चक्र'}
          >
            {/* Outer Reference Ring */}
            <circle
              cx="180"
              cy="180"
              r="168"
              fill="none"
              stroke="currentColor"
              className="text-light-outline-variant dark:text-dark-outline-variant"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle
              cx="180"
              cy="180"
              r="112"
              fill="none"
              stroke="currentColor"
              className="text-light-outline-variant/50 dark:text-dark-outline-variant/50"
              strokeWidth="1"
            />

            {/* 8 Directional Sectors */}
            {cardinalSectors.map((sec) => {
              const startRad = ((sec.angleDeg - 22.5 - 90) * Math.PI) / 180;
              const endRad = ((sec.angleDeg + 22.5 - 90) * Math.PI) / 180;
              const midRad = ((sec.angleDeg - 90) * Math.PI) / 180;

              const rInner = 54;
              const rOuter = 158;
              const x1 = 180 + rInner * Math.cos(startRad);
              const y1 = 180 + rInner * Math.sin(startRad);
              const x2 = 180 + rOuter * Math.cos(startRad);
              const y2 = 180 + rOuter * Math.sin(startRad);
              const x3 = 180 + rOuter * Math.cos(endRad);
              const y3 = 180 + rOuter * Math.sin(endRad);
              const x4 = 180 + rInner * Math.cos(endRad);
              const y4 = 180 + rInner * Math.sin(endRad);

              const d = [
                `M ${x1.toFixed(1)} ${y1.toFixed(1)}`,
                `L ${x2.toFixed(1)} ${y2.toFixed(1)}`,
                `A ${rOuter} ${rOuter} 0 0 1 ${x3.toFixed(1)} ${y3.toFixed(1)}`,
                `L ${x4.toFixed(1)} ${y4.toFixed(1)}`,
                `A ${rInner} ${rInner} 0 0 0 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
                'Z',
              ].join(' ');

              const isSelected = selectedDir === sec.id;
              const isMatch = matchingDirs.has(sec.id);
              const isLagna = personalLagnaDirId === sec.id;
              const isShool = dishaShoolDirId === sec.id;

              const labelR = 114;
              const lx = 180 + labelR * Math.cos(midRad);
              const ly = 180 + labelR * Math.sin(midRad);

              const fillClass = isSelected
                ? 'fill-teal-600/25 stroke-teal-600 dark:stroke-teal-400'
                : isMatch
                  ? 'fill-emerald-500/20 stroke-emerald-600 dark:stroke-emerald-400'
                  : isShool
                    ? 'fill-rose-500/12 stroke-rose-500/50'
                    : 'fill-light-surface-container-low/80 dark:fill-dark-surface-container/80 stroke-light-outline-variant dark:stroke-dark-outline-variant hover:fill-teal-500/10';

              return (
                <g
                  key={sec.id}
                  onClick={() => setSelectedDir(sec.id)}
                  className="cursor-pointer transition-colors"
                >
                  <path d={d} className={fillClass} strokeWidth={isSelected ? 2.5 : 1.2} />
                  <text
                    x={lx}
                    y={ly - 5}
                    textAnchor="middle"
                    className="fill-light-on-surface dark:fill-dark-on-surface text-[11px] font-bold"
                  >
                    {sec.id}
                  </text>
                  <text
                    x={lx}
                    y={ly + 9}
                    textAnchor="middle"
                    className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant text-[9px] font-medium"
                  >
                    {sec.planetHi.split(' ')[0]}
                  </text>
                  {isLagna && (
                    <circle
                      cx={180 + 144 * Math.cos(midRad)}
                      cy={180 + 144 * Math.sin(midRad)}
                      r="4"
                      className="fill-emerald-500"
                    />
                  )}
                  {isShool && (
                    <circle
                      cx={180 + 70 * Math.cos(midRad)}
                      cy={180 + 70 * Math.sin(midRad)}
                      r="3.5"
                      className="fill-rose-500"
                    />
                  )}
                </g>
              );
            })}

            {/* Center Brahmasthana */}
            <g
              onClick={() => setSelectedDir('CENTER')}
              className="cursor-pointer"
            >
              <circle
                cx="180"
                cy="180"
                r="50"
                className={
                  selectedDir === 'CENTER'
                    ? 'fill-amber-500/25 stroke-amber-600 dark:stroke-amber-400'
                    : 'fill-light-surface-container-lowest dark:fill-dark-surface-container-high stroke-light-outline-variant dark:stroke-dark-outline-variant hover:fill-amber-500/10'
                }
                strokeWidth={selectedDir === 'CENTER' ? 2.5 : 1.5}
              />
              <text
                x="180"
                y="176"
                textAnchor="middle"
                className="fill-light-on-surface dark:fill-dark-on-surface text-[11px] font-bold"
              >
                {isEn ? 'CENTER' : 'ब्रह्मस्थान'}
              </text>
              <text
                x="180"
                y="191"
                textAnchor="middle"
                className="fill-light-on-surface-variant dark:fill-dark-on-surface-variant text-[9px]"
              >
                {isEn ? 'Brahma · Ether' : 'आकाश तत्व'}
              </text>
            </g>
          </svg>

          {/* Compact Legend */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              <span>{isEn ? 'Your Lagna Direction' : 'आपकी लग्न दिशा'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
              <span>{isEn ? "Today's Disha Shool" : 'आज का दिशाशूल'}</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedDir(centerSector.id)}
              className="underline hover:text-light-primary transition-colors"
            >
              {isEn ? 'Inspect Brahmasthana' : 'ब्रह्मस्थान देखें'}
            </button>
          </div>
        </div>

        {/* Right 6 Cols: Selected Sector Details & Disha Shool Alert */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
            <header className="flex flex-wrap items-start justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
              <div>
                <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                  {activeSector.sanskritZoneHi}
                </div>
                <h3 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {isEn ? activeSector.nameEn : activeSector.nameHi}
                </h3>
              </div>
              <div className="text-right text-xs">
                <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? activeSector.planetEn : activeSector.planetHi}
                </div>
                <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? activeSector.elementEn : activeSector.elementHi}
                </div>
              </div>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Presiding Vedic Dikpala' : 'दिशा के वैदिक दिक्पाल'}
                </div>
                <div className="font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {isEn ? activeSector.dikpalaEn : activeSector.dikpalaHi}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container">
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Personal Chart Alignment' : 'कुंडली समन्वय'}
                </div>
                <div className="font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {activeSector.id === personalLagnaDirId
                    ? isEn
                      ? `Direction of your Lagna lord (${kundali.lagnaRashiNameHi})`
                      : `लग्न के स्वामी की दिशा (${kundali.lagnaRashiNameHi})`
                    : activeSector.id === personalMoonDirId
                      ? isEn
                        ? `Direction of your Moon-sign lord (${kundali.avakahada.janmaRashiHi})`
                        : `चन्द्र राशि के स्वामी की दिशा (${kundali.avakahada.janmaRashiHi})`
                      : activeSector.id === dishaShoolDirId
                        ? isEn
                          ? 'Caution Today: Disha Shool active for long travel'
                          : 'आज इस दिशा में लंबी यात्रा पर दिशाशूल है'
                        : isEn
                          ? 'Balanced Supporting Zone'
                          : 'संतुलित सहयोगी दिशा'}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 text-xs">
              <div className="font-bold text-emerald-700 dark:text-emerald-300">
                {isEn ? 'From the texts: rooms for this direction' : 'ग्रंथ से: इस दिशा के कमरे'}
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">{vastuVerse(activeSector.id, isEn)}</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {(isEn ? activeSector.idealUsesEn : activeSector.idealUsesHi).map((u, i) => (
                  <li
                    key={i}
                    className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[15px] text-emerald-600 dark:text-emerald-400" aria-hidden="true">
                      check_circle
                    </span>
                    <span>{u}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs">
              <span className="font-bold text-rose-700 dark:text-rose-300">
                {isEn ? 'From the texts, avoid: ' : 'ग्रंथ से, यह न करें: '}
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? activeSector.avoidEn : activeSector.avoidHi}
              </span>
            </div>

            <div data-own-advice className="p-3 rounded-xl border border-dashed border-sky-600/50 bg-sky-500/5 text-xs">
              <span className="font-bold text-sky-800 dark:text-sky-300">
                {isEn ? 'The app’s own suggestion, not from a text: ' : 'ऐप का अपना सुझाव, ग्रंथ का नहीं: '}
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface">
                {isEn ? activeSector.remedyEn : activeSector.remedyHi}
              </span>
            </div>
            <PlainMeaning reading={plainVastuSector(activeSector)} />
            <Why of="vastu" chart={vastuVerse(activeSector.id, isEn)} />
          </article>

          {/* Daily Travel Disha Shool Box */}
          <article className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 text-xs flex flex-col gap-1.5">
            <div className="font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `${panchang.weekdayHi} Travel Guidance · Disha Shool: ${panchang.dishaShoolHi}`
                : `${panchang.weekdayHi} यात्रा दिशाशूल: ${panchang.dishaShoolHi}`}
            </div>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? `Traditional departure remedy if traveling in this direction today: ${panchang.dishaShoolRemedyHi}`
                : `यदि आज इस दिशा में आवश्यक यात्रा हो, तो पारंपरिक परिहार: ${panchang.dishaShoolRemedyHi}`}
            </p>
          </article>
        </div>
      </section>
    </div>
  );
};
