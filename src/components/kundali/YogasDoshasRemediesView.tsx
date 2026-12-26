import type { AnalyzedKundaliYoga } from '../../lib/kundaliYogas';
import { isHidden } from '../../data/unverifiedFeatures';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { SOURCE_LEVEL_LABEL } from '../../lib/shastraSources';
import { evaluateGocharVedhaAndAshtakavarga } from '../../lib/advancedParashariEngine';
import { SEVEN_GRAHAS } from '../../lib/jyotishCore';
import type { PlanetKey } from '../../lib/vedicKundali';
import { summarizeYogas } from '../../lib/yogaSummary';
import { useUserProfile } from '../../context/UserProfileContext';
import { analyzePitraDosh } from '../../lib/pitraDoshAnalysis';
import { buildLalKitabAndEasternReport } from '../../lib/lalKitabAnalysis';
import { buildGrahaNakshatraRemedyReport } from '../../lib/grahaNakshatraRemedies';
import {
  NAKSHATRA_NAMING_LIST,
  VEDIC_BABY_NAMES,
  type BabyGender,
} from '../../data/vedicBabyNames';
import { VedicDeepAnalysisPanel } from './VedicDeepAnalysisPanel';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';
import { buildLalKitabDeepSuite } from '../../lib/lalKitabDeepEngine';
import { PlainMeaning } from '../common/PlainMeaning';

interface YogasDoshasRemediesViewProps {
  initialMode?: 'yogas-doshas' | 'baby-names' | 'remedies';
}

export const YogasDoshasRemediesView: React.FC<YogasDoshasRemediesViewProps> = ({
  initialMode = 'yogas-doshas',
}) => {
  const { languageMode } = useAppSettings();
  const {
    kundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    completedRemedyIds,
    toggleCompletedRemedyId,
    selectedDate,
    dasha,
    transitKundali,
  } = useUserProfile();
  const isEn = languageMode === 'en';

  const natalMoon = kundali.planets.find((p) => p.key === 'moon')!;
  const [selectedNakIdx, setSelectedNakIdx] = useState<number>(natalMoon.nakshatraIndex);
  const [selectedPada, setSelectedPada] = useState<0 | 1 | 2 | 3 | 4>(0);
  useEffect(() => {
    setSelectedNakIdx(natalMoon.nakshatraIndex);
    setSelectedPada(0);
  }, [natalMoon.nakshatraIndex]);
  const [selectedGender, setSelectedGender] = useState<'all' | BabyGender>('all');
  const [nameSearch, setNameSearch] = useState('');
  const [showLalKitab, setShowLalKitab] = useState(false);

  const yogaSummary = useMemo(() => {
    const gochar = evaluateGocharVedhaAndAshtakavarga(kundali, transitKundali, ashtakavargaReport);
    return summarizeYogas(yogasReport, kundali, {
      dashaLords: [dasha.activeMahadasha.planet.key, dasha.activeAntardasha.planet.key] as PlanetKey[],
      goodTransit: SEVEN_GRAHAS.filter((x) => gochar[x]?.isEffectiveGocharFavorable),
    });
  }, [yogasReport, kundali, transitKundali, ashtakavargaReport, dasha]);
  const pitraReport = useMemo(() => analyzePitraDosh(kundali), [kundali]);
  const remedyReport = useMemo(
    () => buildGrahaNakshatraRemedyReport(kundali, ashtakavargaReport, doshReport),
    [kundali, ashtakavargaReport, doshReport]
  );
  const lalKitabReport = useMemo(
    () => buildLalKitabAndEasternReport(kundali, ashtakavargaReport, kundali.birthDateStr),
    [kundali, ashtakavargaReport]
  );
  const lalKitabDeep = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate),
    [kundali, ashtakavargaReport, selectedDate]
  );

  // Build practical persisted remedy checklist items
  const checklistItems = useMemo(() => {
    const items: { id: string; title: string; subtitle: string; tag: string }[] = [];

    // 1. Janma Nakshatra primary remedy
    if (remedyReport.janmaNakshatra.homeRemediesHi[0]) {
      items.push({
        id: `nak-${remedyReport.janmaNakshatra.index}-0`,
        title: remedyReport.janmaNakshatra.homeRemediesHi[0],
        subtitle: `${remedyReport.janmaNakshatra.nameHi} नक्षत्र · ${remedyReport.janmaNakshatra.mantraHi}`,
        tag: isEn ? 'Nakshatra' : 'नक्षत्र साधना',
      });
    }

    // 2. Priority low-power or moderate planets
    const priorityPlanets =
      remedyReport.lowPowerPlanets.length > 0
        ? remedyReport.lowPowerPlanets.slice(0, 2)
        : remedyReport.moderatePlanets.slice(0, 2);

    for (const gp of priorityPlanets) {
      if (gp.guide.homeRemediesHi[0]) {
        items.push({
          id: `graha-${gp.planet.key}-0`,
          title: gp.guide.homeRemediesHi[0],
          subtitle: `${gp.planet.nameHi} (${gp.powerScore}/100) · ${gp.guide.weekdayHi}`,
          tag: gp.planet.nameHi,
        });
      }
    }

    // 3. Active dosha home remedies
    for (const dg of remedyReport.doshaGuides.filter((d) => d.dosh.present).slice(0, 2)) {
      if (dg.guide.homeRemediesHi[0]) {
        items.push({
          id: `dosh-${dg.dosh.id}-0`,
          title: dg.guide.homeRemediesHi[0],
          subtitle: `${dg.dosh.nameHi} · ${dg.guide.mantraHi}`,
          tag: dg.dosh.nameHi,
        });
      }
    }

    // 4. Pitra Dosh essential remedy if triggered
    if (!isHidden('pitra-dosh') && pitraReport.hasPitraDosh && pitraReport.remedies[0]) {
      items.push({
        id: `pitra-${pitraReport.remedies[0].id}`,
        title: pitraReport.remedies[0].titleHi,
        subtitle: `${pitraReport.remedies[0].timingHi} · ${pitraReport.remedies[0].benefitHi}`,
        tag: isEn ? 'Pitra Shanti' : 'पितृ शांति',
      });
    }

    return items.slice(0, 6);
  }, [remedyReport, pitraReport, isEn]);

  const completedCount = checklistItems.filter((item) =>
    completedRemedyIds.includes(item.id)
  ).length;

  // Baby Names filtering
  const activeNakMeta = NAKSHATRA_NAMING_LIST[selectedNakIdx] ?? NAKSHATRA_NAMING_LIST[0];
  const filteredNames = useMemo(() => {
    const q = nameSearch.trim().toLowerCase();
    return VEDIC_BABY_NAMES.filter((item) => {
      if (q) {
        return (
          item.nameEn.toLowerCase().includes(q) ||
          item.nameHi.includes(q) ||
          item.meaningHi.toLowerCase().includes(q) ||
          item.syllableHi.includes(q)
        );
      }
      if (item.nakshatraIndex !== selectedNakIdx) return false;
      if (selectedPada !== 0 && item.pada !== selectedPada) return false;
      if (selectedGender !== 'all' && item.gender !== selectedGender) return false;
      return true;
    }).slice(0, 36);
  }, [selectedNakIdx, selectedPada, selectedGender, nameSearch]);

  const showYogasBlock = initialMode === 'yogas-doshas';

  // ग्रह और नक्षत्र के घरेलू उपाय
  const checklist = (
    <>
              <header className="flex items-start justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Vedic Remedies Checklist' : 'सात्त्विक उपाय सूची'}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Saved automatically to your profile' : 'प्रगति आपके प्रोफ़ाइल में सहेजी जाती है'}
                  </p>
                </div>
                <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary">
                  {completedCount} / {checklistItems.length}
                </span>
              </header>

              <div className="flex flex-col gap-gutter-sm">
                {checklistItems.map((item) => {
                  const checked = completedRemedyIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className="p-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-start gap-gutter-sm cursor-pointer"
                    >
                      <input aria-label="Toggle option in Yogas Doshas Remedies View"
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCompletedRemedyId(item.id)}
                        className="mt-1 rounded border-light-outline dark:border-dark-outline accent-light-primary dark:accent-dark-primary"
                      />
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={`font-body text-label-md ${
                            checked
                              ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {item.subtitle}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
    </>
  );
  const yogaCard = (yoga: AnalyzedKundaliYoga) => (
    <article
      key={yoga.id}
      className="h-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md"
    >
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between">
          <span className="font-body text-label-sm text-light-tertiary dark:text-dark-tertiary uppercase">
            {yoga.categoryHi} · {yoga.statusLabelHi}
          </span>
          <span
            className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary text-[18px]"
            aria-hidden="true"
          >
            {yoga.grade === 'full' && yoga.nature === 'auspicious' ? 'verified' : 'info'}
          </span>
        </div>
        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          {yoga.nameHi}
        </h3>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
          {yoga.significanceHi}
        </p>
        <PlainMeaning reading={yoga.plain} />
        {yoga.secondText?.map((t) => (
          <p key={t.hi} className="pt-1 font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn ? t.en : t.hi}
          </p>
        ))}
      </div>
      <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant font-mono tabular-nums text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {yoga.formationDetailHi}
        <span data-yoga-source className="block pt-1">
          {isEn ? 'Source' : 'स्रोत'}: {isEn ? yoga.source.en : yoga.source.hi} · {SOURCE_LEVEL_LABEL[yoga.source.level][isEn ? 1 : 0]}
        </span>
      </div>
    </article>
  );
  // अच्छे, सावधानी वाले और अधूरे, तीनों दिखें; पहले पन्ना सिर्फ़ अच्छे दिखाता था
  const yogaGroups = [
    { id: 'full', hi: 'पूरे शुभ योग', en: 'Full good yogas', noteHi: '', noteEn: '', list: yogasReport.activeAuspicious },
    { id: 'care', hi: 'सावधानी वाले योग', en: 'Yogas that need care', noteHi: 'इन बातों का ध्यान रखें।', noteEn: 'Points to be careful about.', list: yogasReport.activeChallenging },
    { id: 'partial', hi: 'आधे-अधूरे या कटे हुए योग', en: 'Partial or cancelled yogas', noteHi: 'योग बनता है, पर ग्रह कमज़ोर हैं, शर्त अधूरी है या दोष कट गया है; फल पूरा न मानें।', noteEn: 'The yoga forms, but planets are weak, a condition is missing, or it is cancelled; do not count the full result.', list: yogasReport.neutralizedYogas },
  ].filter((g) => g.list.length > 0);
  if (initialMode === 'remedies') return <div className="flex flex-col gap-gutter-md">{checklist}</div>;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {showYogasBlock
              ? isEn
                ? 'Classical Rajayogas, Dosha Checks, Lal Kitab & Remedies'
                : 'राजयोग, दोष विश्लेषण, लाल किताब एवं सात्त्विक उपाय'
              : isEn
                ? 'Vedic Namakaran Sanskar · 27 Nakshatra & Pada Syllables'
                : 'नक्षत्र नामकरण संस्कार · २७ नक्षत्र एवं चरण नामाक्षर'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {showYogasBlock
              ? isEn
                ? 'Yogas, Doshas & Remedies'
                : 'योग, दोष एवं उपाय केंद्र'
              : isEn
                ? 'Vedic Baby Name Finder'
                : 'नक्षत्र नामकरण खोजक'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {kundali.avakahada.janmaNakshatraHi} · {isEn ? `Pada ${kundali.avakahada.janmaPada}` : `चरण ${kundali.avakahada.janmaPada}`} ·{' '}
            {isEn ? `Namakshar ${kundali.avakahada.nameSyllableHi}` : `नामाक्षर ${kundali.avakahada.nameSyllableHi}`}
          </p>
        </div>
      </section>

      {showYogasBlock && (
        <>
          {/* Layman General-Life Verdict + Lal Kitab Rin & Upaay Summary */}
          <LaymanAnalysisVerdictStrip bundle={lalKitabDeep.overallLaymanVerdict} compact />

          {/* Classical Rajayogas & Benefic Combinations */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Classical Yogas Hub' : 'शुभ राजयोग व धनयोग'}
              </h2>
              <span className="font-mono text-mono-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {yogasReport.activeAuspicious.length} {isEn ? 'Active Yogas' : 'सक्रिय शुभ योग'}
              </span>
            </div>

            <div data-yoga-summary className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface">
              <p className="font-bold">{isEn ? yogaSummary.lineEn : yogaSummary.lineHi}</p>
              {yogaSummary.top.length > 0 && (
                <ol className="flex flex-col gap-1">
                  {yogaSummary.top.map((r, i) => (
                    <li key={r.yoga.id}>
                      {i + 1}. {r.yoga.nameHi}
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {' '}· {r.yoga.nature === 'auspicious' ? (isEn ? 'good' : 'अच्छा') : isEn ? 'take care' : 'सावधानी'} · {isEn ? r.whyEn : r.whyHi}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {yogasReport.activeAuspicious.length === 0 && (
              <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {yogasReport.overallSummaryHi}
              </div>
            )}
            {yogaGroups.map((g) => (
              <div key={g.id} data-yoga-group={g.id} className="flex flex-col gap-gutter-sm">
                {g.id !== 'full' && (
                  <div>
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? g.en : g.hi} ({g.list.length})
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{isEn ? g.noteEn : g.noteHi}</p>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">{g.list.map(yogaCard)}</div>
              </div>
            ))}
          </section>

          {/* 12-Col Split: Dosha Analysis (7) + Interactive Remedies Checklist (5) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            <article className="lg:col-span-7 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
                <div>
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Kundali Dosha Analysis' : 'दोष विश्लेषण एवं शांति संकेत'}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {doshReport.overallStatusHi} · {doshReport.clearCount}/{doshReport.items.length} {isEn ? 'Clear' : 'मुक्त'}
                  </p>
                </div>
              </header>

              <div className="flex flex-col gap-gutter-sm">
                {doshReport.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex items-start justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {item.nameHi}
                        {item.subtypeHi ? ` — ${item.subtypeHi}` : ''}
                      </span>
                      <span className="font-mono tabular-nums text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.triggerDetailHi}
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.explanationHi}
                      </p>
                      <PlainMeaning reading={item.plain} />
                      {item.present && (
                        <p className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary">
                          {item.remedyHi}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 font-mono tabular-nums text-label-sm font-semibold ${
                        !item.present
                          ? 'text-light-tertiary dark:text-dark-tertiary'
                          : item.severity === 'high'
                            ? 'text-light-error dark:text-dark-error'
                            : 'text-light-secondary dark:text-dark-secondary'
                      }`}
                    >
                      {item.severityLabelHi}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            {/* Right 5 Cols: Remedies Checklist + Lal Kitab Toggle */}
            <aside className="lg:col-span-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
              {!isHidden('home-remedies') && checklist}

              {/* Lal Kitab & Eastern Summary Drawer Toggle */}
              <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setShowLalKitab((v) => !v)}
                  className="flex items-center justify-between text-left font-title text-title-sm text-light-primary dark:text-dark-primary"
                >
                  <span>
                    {isEn
                      ? `Lal Kitab & Karmic Rins (${lalKitabReport.activeRinCount} noted)`
                      : `लाल किताब एवं कर्म ऋण (${lalKitabReport.activeRinCount} संकेत)`}
                  </span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showLalKitab ? 'expand_less' : 'expand_more'}
                  </span>
                </button>
                {showLalKitab && (
                  <div className="flex flex-col gap-gutter-xs text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <p>{lalKitabReport.overallBirthChartSummaryHi}</p>
                    {lalKitabReport.rins.filter((r) => r.present).map((rin) => (
                      <div key={rin.id} className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                        <span className="font-title font-medium text-light-on-surface dark:text-dark-on-surface block">
                          {rin.nameHi}
                        </span>
                        <span>{rin.homeRemedyHi}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </section>

          {/* 5-Tab Classical Deep Analysis Panels for Yogas & Doshas */}
          {!isHidden('deep-analysis') && <VedicDeepAnalysisPanel sectionId="kundali-yogas" />}
          {!isHidden('deep-analysis') && <VedicDeepAnalysisPanel sectionId="dosh-analysis" />}
        </>
      )}

      {/* Vedic Baby Name Finder (Always shown in baby-names mode, and also featured below Yogas & Doshas per design screen) */}
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Vedic Baby Name Finder (Namakaran)' : 'नक्षत्र नामकरण · वैदिक शिशु नाम खोजक'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeNakMeta.nameHi} ({activeNakMeta.rashiHintHi}) · {activeNakMeta.deityHi} ·{' '}
              {activeNakMeta.syllables.join(' / ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              value={selectedNakIdx}
              onChange={(e) => {
                setSelectedNakIdx(Number(e.target.value));
                setSelectedPada(0);
              }}
              aria-label="Select Nakshatra"
              className="px-gutter-sm py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
            >
              {NAKSHATRA_NAMING_LIST.map((nak) => (
                <option key={nak.index} value={nak.index}>
                  {nak.index + 1}. {nak.nameHi} ({nak.syllables.join(', ')})
                </option>
              ))}
            </select>

            <input
              type="text"
              inputMode="search"
              value={nameSearch}
              onChange={(e) => setNameSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setNameSearch('');
              }}
              aria-label={isEn ? 'Search Nakshatra baby names' : 'नक्षत्र शिशु नाम खोजें'}
              placeholder={isEn ? 'Search all names…' : 'सभी नामों में खोजें…'}
              className="px-gutter-sm py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface w-44"
            />
          </div>
        </div>

        {/* Pada Syllable & Gender Filters */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pada syllable filter">
            <button
              type="button"
              onClick={() => setSelectedPada(0)}
              className={`px-gutter-md py-1 rounded text-label-sm transition-colors ${
                selectedPada === 0
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {isEn ? 'All Padas' : 'सभी चरण'} ({activeNakMeta.syllables.join('/')})
            </button>
            {activeNakMeta.syllables.map((syl, idx) => {
              const padaNum = (idx + 1) as 1 | 2 | 3 | 4;
              return (
                <button
                  key={padaNum}
                  type="button"
                  onClick={() => setSelectedPada(padaNum)}
                  className={`px-gutter-md py-1 rounded text-label-sm transition-colors ${
                    selectedPada === padaNum
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  P{padaNum} · {syl}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Gender filter">
            {(
              [
                { id: 'all', label: isEn ? 'All' : 'सभी' },
                { id: 'boy', label: isEn ? 'Boy' : 'बालक' },
                { id: 'girl', label: isEn ? 'Girl' : 'बालिका' },
                { id: 'unisex', label: isEn ? 'Unisex' : 'उभय' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGender(g.id)}
                className={`px-gutter-sm py-1 rounded text-label-sm ${
                  selectedGender === g.id
                    ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filtered Names Grid */}
        {filteredNames.length === 0 ? (
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-md">
            {isEn
              ? 'No names matched that filter. Try selecting All Padas or clearing search.'
              : 'इस फ़िल्टर के लिए कोई नाम नहीं मिला। कृपया सभी चरण चुनें या खोज साफ करें।'}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {filteredNames.map((entry) => (
              <div
                key={entry.id}
                className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {entry.nameHi} · {entry.nameEn}
                  </span>
                  <span className="font-mono tabular-nums text-label-sm text-light-secondary dark:text-dark-secondary shrink-0">
                    {entry.gender === 'boy'
                      ? isEn ? 'Boy' : 'बालक'
                      : entry.gender === 'girl'
                        ? isEn ? 'Girl' : 'बालिका'
                        : isEn ? 'Unisex' : 'उभय'}{' '}
                    · {entry.syllableHi}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {entry.meaningHi}
                </p>
                <span className="text-label-sm text-light-tertiary dark:text-dark-tertiary">
                  {entry.themeHi}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
