import React, { Suspense, useMemo, useState } from 'react';
import { PENDING_WORK, UNVERIFIED_FEATURES, UNVERIFIED_GROUPS, type UnverifiedFeature, type UnverifiedId } from '../../data/unverifiedFeatures';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppLanguageMode } from '../../lib/i18n';
import { ANK_PLANET_TABLE, calculateGanitiyaNumerology } from '../../lib/bhavishyaVidyaEngine';
import { calculateAyurJyotish } from '../../lib/ayurJyotishEngine';
import { buildDailyLaymanAndLalKitabGuide, buildLalKitabDeepSuite } from '../../lib/lalKitabDeepEngine';
import { loadDecisionJournal, saveDecisionJournal } from '../../lib/bhavishyaAdvancedSuiteEngine';
import type { JournalSavePayload } from '../bhavishya/BhavishyaAdvancedPanels';
import { analyzeKundaliYogas } from '../../lib/kundaliYogas';
import { analyzePitraDosh } from '../../lib/pitraDoshAnalysis';
import { GUHYA_DISCIPLINES } from '../../lib/ramalAndOraclesEngine';
import { DREAM_SYMBOLS } from '../../lib/swapnaShastra';
import { VASTU_SECTORS, getPersonalLagnaVastuDirection } from '../../lib/vastuShastra';
import { isDreamHidden, isGuhyaHidden } from '../../data/unverifiedFeatures';
import { getUpcomingVedicFestivals } from '../../lib/vedicFestivals';
import { computeUpcomingVratParanaList } from '../../lib/vratParanaCalculator';
import { getElementalChartCue } from '../../lib/dinacharyaRitucharya';
import { analyzeMoonSignAshtakavarga } from '../../lib/ashtakavarga';
import { EASY_PRASHNA_TOPICS, calculatePrashnaKundali, ownPrashnaDays } from '../../lib/varshaphalAndPrashna';
import { calculateKundaliDoshas } from '../../lib/vedicKundali';
import { calculateChandraGochar, formatTimeShortHi, type PanchangData } from '../../lib/vedicPanchang';
import { lazyNamed } from '../common/lazyNamed';
import type { SynthesisSubTab } from '../bhavishya/BhavishyaMahaSynthesisView';
import type { BehaviourHubView as BehaviourHub } from '../jyotish/BehaviourHubView';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';

const SimpleNumberCard = lazyNamed(() => import('../simple/SimpleNumberCard').then((m) => m.SimpleNumberCard));
const DailyVedicLuckStrip = lazyNamed(() => import('../panchang/DailyVedicLuckStrip').then((m) => m.DailyVedicLuckStrip));
const DailyShubhReadinessCard = lazyNamed(() => import('../panchang/DailyShubhReadinessCard').then((m) => m.DailyShubhReadinessCard));
const CosmicAlignmentWidgets = lazyNamed(() => import('../dashboard/CosmicAlignmentWidgets').then((m) => m.CosmicAlignmentWidgets));
const MonthlyCosmicTrendCard = lazyNamed(() => import('../dashboard/MonthlyCosmicTrendCard').then((m) => m.MonthlyCosmicTrendCard));
const MoodDashaCorrelationCard = lazyNamed(() => import('../dashboard/MoodDashaCorrelationCard').then((m) => m.MoodDashaCorrelationCard));
const DashaPsychologyInsightCard = lazyNamed(() => import('../dashboard/DashaPsychologyInsightCard').then((m) => m.DashaPsychologyInsightCard));
const BehaviourHubView = lazyNamed(() => import('../jyotish/BehaviourHubView').then((m) => m.BehaviourHubView));
const AiDashaPsychologyView = lazyNamed(() => import('../kundali/AiDashaPsychologyView').then((m) => m.AiDashaPsychologyView));
const RashiPsychologyView = lazyNamed(() => import('../kundali/RashiPsychologyView').then((m) => m.RashiPsychologyView));
const GemstoneRemedyView = lazyNamed(() => import('../kundali/GemstoneRemedyView').then((m) => m.GemstoneRemedyView));
const LifeEventsPanel = lazyNamed(() => import('../kundali/LifeEventsPanel').then((m) => m.LifeEventsPanel));
const MasterAstrologerDeskCard = lazyNamed(() => import('../kundali/MasterAstrologerDeskCard').then((m) => m.MasterAstrologerDeskCard));
const SixtySecondChartStoryCard = lazyNamed(() => import('../kundali/SixtySecondChartStoryCard').then((m) => m.SixtySecondChartStoryCard));
const LifeTopicsAndRoadmapCard = lazyNamed(() => import('../kundali/LifeTopicsAndRoadmapCard').then((m) => m.LifeTopicsAndRoadmapCard));
const MorningBriefAndRemedyPlannerCard = lazyNamed(() => import('../kundali/MorningBriefAndRemedyPlannerCard').then((m) => m.MorningBriefAndRemedyPlannerCard));
const DashaForecastRemediesCard = lazyNamed(() => import('../kundali/DashaForecastRemediesCard').then((m) => m.DashaForecastRemediesCard));
const ElementGunaPanel = lazyNamed(() => import('../kundali/ElementGunaPanel').then((m) => m.ElementGunaPanel));
const BirthTimeRectificationView = lazyNamed(() => import('../kundali/BirthTimeRectificationView').then((m) => m.BirthTimeRectificationView));
const ReverseChartCard = lazyNamed(() => import('../common/ReverseChartCard').then((m) => m.ReverseChartCard));
const BodyChartCard = lazyNamed(() => import('../common/BodyChartCard').then((m) => m.BodyChartCard));
const NumerologyCalculatorWorkspaceView = lazyNamed(() => import('../bhavishya/NumerologyCalculatorWorkspaceView').then((m) => m.NumerologyCalculatorWorkspaceView));
const LiveOrreryTransitView = lazyNamed(() => import('../kundali/LiveOrreryTransitView').then((m) => m.LiveOrreryTransitView));
const InstantActionAdvisorCard = lazyNamed(() => import('../panchang/InstantActionAdvisorCard').then((m) => m.InstantActionAdvisorCard));
const PrashnavaliView = lazyNamed(() => import('../bhakti/PrashnavaliView').then((m) => m.PrashnavaliView));
const YantraMudraStudioView = lazyNamed(() => import('../bhakti/YantraMudraStudioView').then((m) => m.YantraMudraStudioView));
const BhavishyaMahaSynthesisView = lazyNamed(() => import('../bhavishya/BhavishyaMahaSynthesisView').then((m) => m.BhavishyaMahaSynthesisView));
const AllShastraTimeSpanView = lazyNamed(() => import('../bhavishya/AllShastraTimeSpanView').then((m) => m.AllShastraTimeSpanView));
const PersonalDailyVedicScorecard = lazyNamed(() => import('../common/PersonalDailyVedicScorecard').then((m) => m.PersonalDailyVedicScorecard));
const CombinedVerdictCard = lazyNamed(() => import('../common/CombinedVerdictCard').then((m) => m.CombinedVerdictCard));
const SimpleFeedbackCard = lazyNamed(() => import('../simple/SimpleFeedbackCard').then((m) => m.SimpleFeedbackCard));
const KundaliGocharTimingView = lazyNamed(() => import('../kundali/KundaliGocharTimingView').then((m) => m.KundaliGocharTimingView));
const DailyRashifalView = lazyNamed(() => import('../panchang/DailyRashifalView').then((m) => m.DailyRashifalView));
const LaymanAnalysisVerdictStrip = lazyNamed(() => import('../common/LaymanAnalysisVerdictStrip').then((m) => m.LaymanAnalysisVerdictStrip));
const VratRemindersView = lazyNamed(() => import('../bhakti/VratRemindersView').then((m) => m.VratRemindersView));
const GocharDashaView = lazyNamed(() => import('../kundali/GocharDashaView').then((m) => m.GocharDashaView));
const SadhanaPracticeViews = lazyNamed(() => import('../bhakti/SadhanaPracticeViews').then((m) => m.SadhanaPracticeViews));
const AntardashaPratyantardashaTimelineCard = lazyNamed(() => import('../kundali/AntardashaPratyantardashaTimelineCard').then((m) => m.AntardashaPratyantardashaTimelineCard));
const YogasDoshasRemediesView = lazyNamed(() => import('../kundali/YogasDoshasRemediesView').then((m) => m.YogasDoshasRemediesView));
const VedicDeepAnalysisPanel = lazyNamed(() => import('../kundali/VedicDeepAnalysisPanel').then((m) => m.VedicDeepAnalysisPanel));
const KundaliOverviewView = lazyNamed(() => import('../kundali/KundaliOverviewView').then((m) => m.KundaliOverviewView));
const LalKitabMasterStudio = lazyNamed(() => import('../kundali/LalKitabMasterStudio').then((m) => m.LalKitabMasterStudio));
const LearnFromChartView = lazyNamed(() => import('../kundali/LearnFromChartView').then((m) => m.LearnFromChartView));
const DrishtiWheelAndSkyAnalyzer = lazyNamed(() => import('../kundali/DrishtiWheelAndSkyAnalyzer').then((m) => m.DrishtiWheelAndSkyAnalyzer));

const DEEP_SECTIONS = ['overview', 'kundali-yogas', 'dosh-analysis', 'vimshottari-dasha', 'gochar-timeline', 'ashtakavarga', 'graha-sthiti'] as const;

/** अभी मंज़ूर न हुए फीचर */
export const HIDDEN_FEATURES = UNVERIFIED_FEATURES.filter((x) => !x.approved);

export interface UnverifiedExtras {
  nowMinutes: number;
  behaviourLogs: React.ComponentProps<typeof BehaviourHub>['behaviourLogs'];
  onAddBehaviourLog: React.ComponentProps<typeof BehaviourHub>['onAddBehaviourLog'];
  onDeleteBehaviourLog: (id: string) => void;
}

interface Props extends UnverifiedExtras {
  panchang: PanchangData;
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  languageMode: AppLanguageMode;
  onClose: () => void;
}

const noop = () => {};
const saveToJournal = (p: JournalSavePayload) => {
  const today = new Date();
  const createdAtIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const row = { ...p, id: `journal-${Date.now()}`, createdAtIso, targetDateIso: p.targetDateIso || createdAtIso, outcome: 'pending' as const, notes: '' };
  saveDecisionJournal([row, ...loadDecisionJournal()].slice(0, 50));
};

const SYNTH: Partial<Record<UnverifiedId, SynthesisSubTab>> = {
  'tri-forecast': 'triforecast', consensus: 'consensus', convergence: 'timeline12', conflicts: 'conflicts', karmic: 'karmic', crises: 'crises',
  'remedies-43': 'remedies', 'two-person': 'compat', 'tri-clock': 'realtime', 'past-check': 'backtest',
  'life-spheres': 'spheres', chougan: 'chougan', 'forehead-lines': 'forehead',
};

const TextCards: React.FC<{ rows: { key: string; title: string; body: string; note?: string }[] }> = ({ rows }) => (
  <ul className="flex flex-col gap-3">
    {rows.map((r) => (
      <li key={r.key} className="rounded-xl border border-border p-3 flex flex-col gap-1">
        <h3 className="text-base font-bold">{r.title}</h3>
        <p className="text-sm leading-relaxed">{r.body}</p>
        {r.note && <p className="text-sm leading-relaxed text-foreground/75">{r.note}</p>}
      </li>
    ))}
  </ul>
);

const FeatureBody: React.FC<Props & { id: UnverifiedId }> = (p) => {
  const { id, panchang, selectedDate, languageMode, nowMinutes, behaviourLogs } = p;
  const { kundali, dasha, profile, birthCity, ashtakavargaReport } = useUserProfile();
  const isEn = languageMode === 'en';
  const shift = (n: number) => p.onSelectDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + n));

  const synthTab = SYNTH[id];
  if (synthTab) {
    return (
      <BhavishyaMahaSynthesisView
        only={synthTab}
        panchang={panchang}
        selectedDate={selectedDate}
        nowMinutes={nowMinutes}
        languageMode={languageMode}
        onChangeSubView={noop}
        onJumpToKundaliSubView={noop}
      />
    );
  }

  switch (id) {
    case 'day-number-color':
      return (<><SimpleNumberCard today={selectedDate} /><DailyVedicLuckStrip panchang={panchang} languageMode={languageMode} /></>);
    case 'day-readiness':
      return <DailyShubhReadinessCard panchang={panchang} nowMinutes={nowMinutes} languageMode={languageMode} />;
    case 'cosmic-alignment':
      return <CosmicAlignmentWidgets panchang={panchang} chandraGochar={calculateChandraGochar(selectedDate, panchang.city, nowMinutes)} nowMinutes={nowMinutes} kundali={kundali} languageMode={languageMode} />;
    case 'monthly-trend':
      return <MonthlyCosmicTrendCard selectedDate={selectedDate} city={panchang.city} kundali={kundali} languageMode={languageMode} onShiftDate={shift} />;
    case 'behaviour-hub':
      return <BehaviourHubView panchang={panchang} selectedDate={selectedDate} languageMode={languageMode} behaviourLogs={behaviourLogs} onAddBehaviourLog={p.onAddBehaviourLog} onDeleteBehaviourLog={p.onDeleteBehaviourLog} />;
    case 'mood-dasha':
      return <MoodDashaCorrelationCard behaviourLogs={behaviourLogs} selectedDate={selectedDate} panchang={panchang} kundali={kundali} dasha={dasha} languageMode={languageMode} onQuickMoodLog={(mood) => p.onAddBehaviourLog({ mood, energy: 3, focus: 3, note: '' })} />;
    case 'dasha-psychology':
      return (<><DashaPsychologyInsightCard dasha={dasha} kundali={kundali} selectedDate={selectedDate} languageMode={languageMode} /><AiDashaPsychologyView /></>);
    case 'rashi-psychology':
      return <RashiPsychologyView languageMode={languageMode} />;
    case 'dinacharya-moon': {
      const c = getElementalChartCue(kundali);
      return <TextCards rows={[{ key: 'm', title: isEn ? c.elementEn : c.elementHi, body: isEn ? c.cueEn : c.cueHi }]} />;
    }
    case 'gemstones':
      return <GemstoneRemedyView />;
    case 'other-doshas':
      return (
        <TextCards
          rows={calculateKundaliDoshas(kundali, true).items
            .filter((d) => ['kaal-sarp', 'grahan', 'guru-chandal'].includes(d.id))
            .map((d) => ({ key: d.id, title: `${d.nameHi}: ${d.present ? (isEn ? 'rule matches' : 'शर्त मिलती है') : isEn ? 'rule does not match' : 'शर्त नहीं मिलती'}`, body: d.triggerDetailHi }))}
        />
      );
    case 'pitra-dosh':
      return <TextCards rows={analyzePitraDosh(kundali).checks.map((c) => ({ key: c.id, title: c.nameHi, body: c.detectedPlacementHi, note: c.triggered ? (isEn ? 'Condition matches' : 'शर्त मिलती है') : isEn ? 'Condition does not match' : 'शर्त नहीं मिलती' }))} />;
    case 'life-events':
      return <LifeEventsPanel selectedDate={selectedDate} />;
    case 'acharya-desk':
      return (<><SixtySecondChartStoryCard /><MasterAstrologerDeskCard /></>);
    case 'life-topics':
      return <LifeTopicsAndRoadmapCard />;
    case 'weekday-plan':
      return <MorningBriefAndRemedyPlannerCard />;
    case 'dasha-remedies':
      return <DashaForecastRemediesCard onNavigateSubView={noop} />;
    case 'element-guna':
      return <ElementGunaPanel kundali={kundali} isEn={isEn} />;
    case 'rectification':
      return <BirthTimeRectificationView selectedDate={selectedDate} languageMode={languageMode} />;
    case 'reverse-chart':
      return <ReverseChartCard />;
    case 'all-shastra':
      return (
        <>
          <AllShastraTimeSpanView kundali={kundali} ashtakavargaReport={ashtakavargaReport} profile={profile} birthCity={birthCity} currentCity={panchang.city} selectedDate={selectedDate} languageMode={languageMode} onSaveToJournal={saveToJournal} onChangeSubView={noop} />
          <PersonalDailyVedicScorecard panchang={panchang} kundali={kundali} dasha={dasha} languageMode={languageMode} />
          <CombinedVerdictCard force />
          <SimpleFeedbackCard city={panchang.city} today={selectedDate} nowMinutes={nowMinutes} />
        </>
      );
    case 'timing-navigator':
      return <KundaliGocharTimingView kundali={kundali} panchang={panchang} selectedDate={selectedDate} city={birthCity} languageMode={languageMode} onSelectDate={p.onSelectDate} />;
    case 'rashifal':
      return <DailyRashifalView panchang={panchang} selectedDate={selectedDate} languageMode={languageMode} />;
    case 'daily-guide':
      return (<><LaymanAnalysisVerdictStrip bundle={buildDailyLaymanAndLalKitabGuide(panchang, kundali, dasha)} compact /><GocharDashaView selectedDate={selectedDate} only="guide" /></>);
    case 'daily-mantras':
      return <SadhanaPracticeViews view="mantra-rituals" panchang={panchang} selectedDate={selectedDate} languageMode={languageMode} />;
    case 'sandhi-remedies':
      return <AntardashaPratyantardashaTimelineCard />;
    case 'home-remedies':
      return <YogasDoshasRemediesView initialMode="remedies" />;
    case 'deep-analysis':
      return (<><KundaliOverviewView onNavigateSubView={noop} only="reading" />{DEEP_SECTIONS.map((x) => <VedicDeepAnalysisPanel key={x} sectionId={x} compact />)}</>);
    case 'learn-chart':
      return <LearnFromChartView panchang={panchang} languageMode={languageMode} />;
    case 'graha-power':
      return <DrishtiWheelAndSkyAnalyzer only="yuddha" />;
    case 'planet-mantras':
      return <TextCards rows={dasha.mahadashas.map(({ planet: g }) => ({ key: g.key, title: g.nameHi, body: `${g.mantraHi} ${g.sadhanaUpayaHi}` }))} />;
    case 'own-scores': {
      const n = calculateGanitiyaNumerology(kundali.birthDateStr, kundali.name, selectedDate.getFullYear());
      const lk = buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate);
      const ay = calculateAyurJyotish(kundali);
      return (
        <TextCards
          rows={[
            { key: 'n', title: isEn ? 'Number match' : 'अंकों का मेल', body: `${n.harmonyScore}%` },
            { key: 'l', title: isEn ? 'Lal Kitab balance' : 'लाल किताब, नेक संतुलन', body: `${lk.nekScorePct}%` },
            { key: 'a', title: isEn ? 'Ayur Jyotish' : 'आयुर्ज्योतिष', body: isEn ? `Vata ${ay.vataScore}%, Pitta ${ay.pittaScore}%, Kapha ${ay.kaphaScore}%` : `वात ${ay.vataScore}%, पित्त ${ay.pittaScore}%, कफ ${ay.kaphaScore}%` },
          ]}
        />
      );
    }
    case 'number-colors':
      return <TextCards rows={Object.values(ANK_PLANET_TABLE).map((r) => ({ key: String(r.num), title: isEn ? `Number ${r.num}` : `अंक ${r.num} · ${r.planetHi}`, body: isEn ? r.luckyColorsEn : r.luckyColorsHi }))} />;
    case 'body-chart':
      return <div className="flex flex-col gap-4"><BodyChartCard group="palm" /><BodyChartCard group="thumb" /><BodyChartCard group="face" /></div>;
    case 'number-extra':
      return <NumerologyCalculatorWorkspaceView extraOnly selectedDate={selectedDate} languageMode={languageMode} onJumpToKundaliSubView={noop} />;
    case 'sky-advice':
      return <LiveOrreryTransitView showAdvice panchang={panchang} selectedDate={selectedDate} onSelectDate={p.onSelectDate} />;
    case 'lk-own':
      return <LalKitabMasterStudio own />;
    case 'av-moon':
      return (
        <TextCards
          rows={analyzeMoonSignAshtakavarga(kundali, ashtakavargaReport).chandraHouses.map((h) => ({
            key: String(h.chandraHouseNumber), title: `${h.chandraHouseNumber}. ${h.domainTitleHi} (${h.savBindus})`, body: h.interpretationHi, note: h.auspiciousActivitiesHi.join(' · '),
          }))}
        />
      );
    case 'prashna-days': {
      const now = new Date();
      return (
        <TextCards
          rows={EASY_PRASHNA_TOPICS.map((x) => ({
            key: x.id, title: isEn ? x.en : x.hi, body: ownPrashnaDays(calculatePrashnaKundali({ topicId: x.id, city: panchang.city, moment: now }))[isEn ? 1 : 0],
          }))}
        />
      );
    }
    case 'guhya-own':
      return <TextCards rows={GUHYA_DISCIPLINES.filter((g) => isGuhyaHidden(g.id)).map((g) => ({ key: g.id, title: isEn ? g.titleEn : g.titleHi, body: isEn ? g.originEn : g.originHi, note: isEn ? g.safePracticeEn : g.safePracticeHi }))} />;
    case 'dream-own':
      return <TextCards rows={DREAM_SYMBOLS.filter((d) => isDreamHidden(d.id)).map((d) => ({ key: d.id, title: isEn ? d.labelEn : d.labelHi, body: isEn ? d.classicalMeaningEn : d.classicalMeaningHi, note: isEn ? `Source: ${d.sourceEn}` : `स्रोत: ${d.sourceHi}` }))} />;
    case 'vastu-lagna': {
      const dir = VASTU_SECTORS.find((v) => v.id === getPersonalLagnaVastuDirection(kundali.lagnaRashiIndex));
      return <TextCards rows={[{ key: 'dir', title: (isEn ? dir?.nameEn : dir?.nameHi) ?? '', body: isEn ? `This is the direction of your Lagna lord (${kundali.lagnaRashiNameHi}).` : `यह आपके लग्न (${kundali.lagnaRashiNameHi}) के स्वामी की दिशा है।` }]} />;
    }
    case 'choghadiya':
      return (
        <TextCards
          rows={(['day', 'night'] as const).flatMap((k) =>
            panchang.unverifiedChoghadiya[k].map((w) => ({
              key: w.id,
              title: `${k === 'day' ? (isEn ? 'Day' : 'दिन') : isEn ? 'Night' : 'रात'}: ${w.nameHi}`,
              body: `${formatTimeShortHi(w.startMinutes)} – ${formatTimeShortHi(w.endMinutes)}`,
              note: w.qualityLabelHi,
            }))
          )}
        />
      );
    case 'amrit-kaal': {
      const w = panchang.unverifiedAmrit;
      return <TextCards rows={[{ key: 'a', title: isEn ? 'Amrit Kaal' : w.nameHi, body: `${formatTimeShortHi(w.startMinutes)} – ${formatTimeShortHi(w.endMinutes)}`, note: w.subtitleHi }]} />;
    }
    case 'instant-advisor':
      return <InstantActionAdvisorCard panchang={panchang} nowMinutes={nowMinutes} languageMode={languageMode} />;
    case 'khala-yoga': {
      const y = analyzeKundaliYogas(kundali, 'khala').yogas.find((x) => x.id === 'parivartana-yoga');
      if (!y?.present)
        return <TextCards rows={[{ key: 'no', title: isEn ? 'Not in your chart' : 'आपकी कुंडली में नहीं है', body: isEn ? 'The lord of the 3rd house has not exchanged signs in a way that forms this yoga.' : 'तीसरे भाव के स्वामी की ऐसी अदला-बदली नहीं है जिससे यह योग बने।' }]} />;
      return (
        <TextCards
          rows={[
            { key: 'p', title: isEn ? 'Phaladeepika 6.32-33' : 'फलदीपिका 6.32-33', body: (isEn ? y.plain?.effectEn : undefined) ?? y.significanceHi, note: isEn ? undefined : y.formationDetailHi },
            ...(y.secondText ?? []).map((t, i) => ({ key: String(i), title: isEn ? 'Parashara' : 'पाराशर', body: isEn ? t.en : t.hi })),
          ]}
        />
      );
    }
    case 'hanuman-jyotish':
      return <PrashnavaliView panchang={panchang} languageMode={languageMode} hanumanOnly />;
    case 'festival-texts':
      return (
        <TextCards
          rows={getUpcomingVedicFestivals(selectedDate, panchang.city, 60, true).map((e) => ({
            key: e.id, title: `${e.titleHi} · ${e.dateStrHi}`, body: e.descriptionHi, note: `${isEn ? 'Deity' : 'आराध्य'}: ${e.deityHi}। ${e.observanceNoteHi}`,
          }))}
        />
      );
    case 'vrat-guide':
      return (
        <>
          <VratRemindersView panchang={panchang} languageMode={languageMode} showGuide />
          <TextCards
            rows={computeUpcomingVratParanaList(selectedDate, panchang.city, 30, true).map((e) => ({
              key: e.id + e.vratDateStrHi, title: `${isEn ? e.titleEn : e.titleHi} · ${e.vratDateStrHi}`,
              body: `${isEn ? e.pujaWindowEn : e.pujaWindowHi}। ${isEn ? e.paranaFoodEn : e.paranaFoodHi}`, note: `${e.deityHi} · ${e.mantraHi}`,
            }))}
          />
        </>
      );
    case 'yantra-mudra':
      return <YantraMudraStudioView languageMode={languageMode} />;
    default:
      return null;
  }
};

export const UnverifiedFeaturesDialog: React.FC<Props> = (props) => {
  const isEn = props.languageMode === 'en';
  const [openId, setOpenId] = useState<UnverifiedId | null>(null);
  const open = HIDDEN_FEATURES.find((x) => x.id === openId) ?? null;
  const groups = useMemo(
    () =>
      (Object.keys(UNVERIFIED_GROUPS) as UnverifiedFeature['group'][])
        .map((g) => ({ g, items: HIDDEN_FEATURES.filter((x) => x.group === g) }))
        .filter((x) => x.items.length > 0),
    []
  );

  return (
    <Dialog open onOpenChange={(v) => !v && props.onClose()}>
      <DialogContent className="max-w-4xl max-h-[90dvh] overflow-y-auto overscroll-contain content-start" data-unverified-dialog>
        <DialogHeader>
          {open && (
            <button
              type="button"
              onClick={() => setOpenId(null)}
              className="self-start inline-flex items-center gap-1 min-h-[44px] -ml-1 px-1 text-sm font-semibold text-foreground hover:underline"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
              {isEn ? 'Full list' : 'पूरी सूची'}
            </button>
          )}
          <DialogTitle>{open ? (isEn ? open.en : open.hi) : isEn ? 'Unverified features' : 'अनवेरिफ़ाइड फीचर्स'}</DialogTitle>
          <DialogDescription className="text-sm text-foreground/80">
            {open
              ? isEn ? open.whyEn : open.whyHi
              : isEn
                ? 'Work left is listed first. For the features below it, no book or verse was found, or the books disagree. Those are hidden everywhere else and count in no result. When a valid book is found, the feature goes back to its place.'
                : 'सबसे ऊपर बाकी काम हैं। उनके नीचे के फीचर्स की किताब या श्लोक नहीं मिला, या किताबें आपस में मेल नहीं खातीं। वे ऐप में और कहीं नहीं दिखते और किसी नतीजे में नहीं गिने जाते। सही किताब मिलने पर फीचर अपनी जगह लौट जाएगा।'}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <div className="flex flex-col gap-4 min-w-0">
            <p className="rounded-lg border border-amber-400/70 dark:border-amber-600/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-sm text-amber-950 dark:text-amber-100">
              <strong>{isEn ? 'Needed to approve: ' : 'पक्का करने के लिए चाहिए: '}</strong>
              {isEn ? open.needEn : open.needHi}
            </p>
            <Suspense fallback={<p className="text-sm">{isEn ? 'Opening…' : 'खुल रहा है…'}</p>}>
              <FeatureBody key={open.id} {...props} id={open.id} />
            </Suspense>
          </div>
        ) : (
          <div className="flex flex-col gap-5 min-w-0">
            {PENDING_WORK.length > 0 && (
              <section className="flex flex-col gap-2" data-pending-work>
                <h3 className="text-sm font-bold text-foreground/80">{isEn ? 'Work left: still in the app, not yet checked' : 'बाकी काम: ऐप में दिख रहा है, पर जाँच बाकी है'}</h3>
                <ul className="flex flex-col rounded-xl border border-amber-400/70 dark:border-amber-600/60 divide-y divide-border">
                  {PENDING_WORK.map((x) => (
                    <li key={x.id} className="flex flex-col gap-1 px-3 py-3">
                      <span className="text-base font-semibold">{isEn ? x.en : x.hi}</span>
                      <span className="text-sm leading-snug text-foreground/75">{isEn ? x.whyEn : x.whyHi}</span>
                      <span className="text-sm leading-snug"><strong>{isEn ? 'Needed: ' : 'चाहिए: '}</strong>{isEn ? x.needEn : x.needHi}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {groups.map(({ g, items }) => (
              <section key={g} className="flex flex-col gap-2">
                <h3 className="text-sm font-bold text-foreground/80">{UNVERIFIED_GROUPS[g][isEn ? 1 : 0]}</h3>
                <ul className="flex flex-col rounded-xl border border-border divide-y divide-border">
                  {items.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        data-unverified-item={x.id}
                        onClick={() => setOpenId(x.id)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-3 text-left hover:bg-muted/60"
                      >
                        <span className="flex flex-col gap-0.5 min-w-0">
                          <span className="text-base font-semibold">{isEn ? x.en : x.hi}</span>
                          <span className="text-sm leading-snug text-foreground/75">{isEn ? x.whyEn : x.whyHi}</span>
                        </span>
                        <span className="material-symbols-outlined shrink-0 text-foreground/60" aria-hidden="true">chevron_right</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
