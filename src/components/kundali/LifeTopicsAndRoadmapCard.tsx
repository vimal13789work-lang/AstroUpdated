import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  analyzePastLifeEvent,
  build12MonthOpportunityRoadmap,
  buildLifeTopicExplorer,
  type LifeTopicId,
  type MonthWindowTier,
  type PastEventCategory,
  type SavedPastMilestone,
} from '../../lib/engagementInsightsEngine';
import type { ReadingTone } from '../../lib/masterAstrologerReading';
import { AcharyaAudioButton } from '../common/AcharyaAudioButton';
import { JyotishTermTooltip } from '../common/JyotishTermTooltip';

type HubTabId = 'topics' | 'roadmap' | 'past-verify';

const MILESTONE_STORAGE_PREFIX = 'astropi_past_milestones_v1_';

function loadSavedMilestones(profileId: string): SavedPastMilestone[] {
  try {
    const raw = localStorage.getItem(`${MILESTONE_STORAGE_PREFIX}${profileId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getToneGlyph(tone: ReadingTone): string {
  if (tone === 'benefic') return '●';
  if (tone === 'malefic') return '▲';
  return '◆';
}

function getToneClass(tone: ReadingTone): string {
  if (tone === 'benefic') return 'text-light-tertiary dark:text-dark-tertiary';
  if (tone === 'malefic') return 'text-light-error dark:text-dark-error';
  return 'text-light-secondary dark:text-dark-secondary';
}

function getTierBarColor(tier: MonthWindowTier): string {
  if (tier === 'green') return 'bg-light-tertiary dark:bg-dark-tertiary';
  if (tier === 'caution') return 'bg-light-error dark:bg-dark-error';
  return 'bg-light-secondary dark:bg-dark-secondary';
}

function getTierTextColor(tier: MonthWindowTier): string {
  if (tier === 'green') return 'text-light-tertiary dark:text-dark-tertiary';
  if (tier === 'caution') return 'text-light-error dark:text-dark-error';
  return 'text-light-secondary dark:text-dark-secondary';
}

function getTierGlyph(tier: MonthWindowTier): string {
  if (tier === 'green') return '●';
  if (tier === 'caution') return '▲';
  return '◆';
}

export const LifeTopicsAndRoadmapCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    profile,
    birthCity,
    selectedDate,
    kundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = useUserProfile();
  const isEn = languageMode === 'en';

  const [activeTab, setActiveTab] = useState<HubTabId>('topics');
  const [selectedTopicId, setSelectedTopicId] = useState<LifeTopicId>('career');
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(0);

  // Past Life-Event Verifier State
  const [milestones, setMilestones] = useState<SavedPastMilestone[]>(() =>
    loadSavedMilestones(activeProfileId)
  );
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCategory, setNewCategory] = useState<PastEventCategory>('career');
  const [newDateStr, setNewDateStr] = useState<string>(() => {
    const d = new Date(selectedDate);
    d.setFullYear(d.getFullYear() - 2);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-15`;
  });

  useEffect(() => {
    setMilestones(loadSavedMilestones(activeProfileId));
  }, [activeProfileId]);

  const persistMilestones = (next: SavedPastMilestone[]) => {
    setMilestones(next);
    try {
      localStorage.setItem(`${MILESTONE_STORAGE_PREFIX}${activeProfileId}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  };

  // 1. 6 Life Topics
  const topics = useMemo(
    () =>
      buildLifeTopicExplorer({
        kundali,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        dasha,
      }),
    [kundali, doshReport, yogasReport, ashtakavargaReport, dasha]
  );

  const selectedTopic = topics.find((t) => t.id === selectedTopicId) ?? topics[0];

  // 2. 12-Month Opportunity Roadmap (computed only when tab viewed or memoized lazily)
  const roadmap = useMemo(
    () =>
      build12MonthOpportunityRoadmap({
        kundali,
        ashtakavargaReport,
        birthDateStr: profile.birthDateStr,
        birthTimeStr: profile.birthTimeStr,
        birthCity,
        startDate: selectedDate,
      }),
    [kundali, ashtakavargaReport, profile.birthDateStr, profile.birthTimeStr, birthCity, selectedDate]
  );

  const selectedMonth = roadmap[selectedMonthIdx] ?? roadmap[0];
  const greenMonths = roadmap.filter((m) => m.tier === 'green');
  const cautionMonths = roadmap.filter((m) => m.tier === 'caution');

  // 3. Analyzed Past Milestones
  const analyzedMilestones = useMemo(
    () =>
      milestones.map((m) =>
        analyzePastLifeEvent({
          milestone: m,
          kundali,
          birthDateStr: profile.birthDateStr,
          birthTimeStr: profile.birthTimeStr,
          birthCity,
        })
      ),
    [milestones, kundali, profile.birthDateStr, profile.birthTimeStr, birthCity]
  );

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTitle.trim();
    if (!cleaned || !newDateStr) return;
    const item: SavedPastMilestone = {
      id: `ms-${Date.now()}`,
      dateStr: newDateStr,
      category: newCategory,
      title: cleaned,
    };
    persistMilestones([item, ...milestones].slice(0, 12));
    setNewTitle('');
  };

  const handleQuickPreset = (category: PastEventCategory, labelEn: string, labelHi: string, yearsAgo: number) => {
    const d = new Date(selectedDate);
    d.setFullYear(d.getFullYear() - yearsAgo);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-15`;
    setNewCategory(category);
    setNewTitle(isEn ? labelEn : labelHi);
    setNewDateStr(dateStr);
  };

  const handleRemoveMilestone = (id: string) => {
    persistMilestones(milestones.filter((m) => m.id !== id));
  };

  const topicAudioText = isEn
    ? `${selectedTopic.titleEn}. Score ${selectedTopic.score} out of 100. ${selectedTopic.plainAnswerEn}. Action step: ${selectedTopic.actionStepEn}. Precaution: ${selectedTopic.precautionEn}`
    : `${selectedTopic.titleHi}। स्कोर १०० में से ${selectedTopic.score}। ${selectedTopic.plainAnswerHi}। व्यावहारिक कदम: ${selectedTopic.actionStepHi}। सावधानी: ${selectedTopic.precautionHi}`;

  const tabs: { id: HubTabId; label: string; count?: string }[] = [
    { id: 'topics', label: isEn ? 'Life Questions' : '६ जीवन प्रश्न', count: '6' },
    { id: 'roadmap', label: isEn ? '12-Month Roadmap' : '१२-माह अवसर ग्राफ़', count: '12' },
    {
      id: 'past-verify',
      label: isEn ? 'Verify My Past' : 'बीती घटना जाँचें',
      count: milestones.length > 0 ? String(milestones.length) : undefined,
    },
  ];

  return (
    <section
      aria-label={isEn ? 'Life Questions, 12-Month Roadmap and Past Verification' : 'जीवन प्रश्न, १२-माह मार्गदर्शिका एवं बीती घटना पुष्टि'}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg"
    >
      {/* Header + Tabs */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
        <div className="flex flex-col gap-0.5">
          <span className="font-body text-label-sm uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
            {isEn ? 'Interactive Decision & Discovery Desk' : 'व्यावहारिक निर्णय एवं समय-परीक्षण डेस्क'}
          </span>
          <h2 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn
              ? 'Real Life Questions, 12-Month Windows & Past Proof'
              : 'वास्तविक जीवन प्रश्न, अगले १२ माह के शुभ-सावधानी समय व बीती पुष्टि'}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Life insights tabs"
          className="flex flex-wrap items-center gap-gutter-xs shrink-0"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`px-gutter-md py-1.5 rounded text-label-md whitespace-nowrap shrink-0 transition-colors inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive
                        ? 'text-light-on-primary/80 dark:text-dark-on-primary/80'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: 6 LIFE-TOPIC EXPLORER */}
      {activeTab === 'topics' && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm" role="group" aria-label="Choose a life topic">
            {topics.map((topic) => {
              const isSelected = topic.id === selectedTopicId;
              return (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedTopicId(topic.id)}
                  className={`p-3 rounded border text-left transition-colors flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`font-mono text-title-sm font-semibold tabular-nums ${getToneClass(topic.tone)}`}>
                      {topic.score}
                    </span>
                    <span className={`text-[11px] font-mono tabular-nums ${getToneClass(topic.tone)}`} aria-hidden="true">
                      {getToneGlyph(topic.tone)}
                    </span>
                  </div>
                  <span className="font-title text-label-md text-light-on-surface dark:text-dark-on-surface leading-snug">
                    {isEn ? topic.titleEn : topic.titleHi}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Life-Topic Detailed Answer */}
          <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-col md:flex-row md:items-start justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div className="flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? selectedTopic.questionEn : selectedTopic.questionHi}
                </span>
                <div className="flex flex-wrap items-baseline gap-3">
                  <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? selectedTopic.titleEn : selectedTopic.titleHi}
                  </h3>
                  <span className={`font-mono text-title-sm font-semibold tabular-nums ${getToneClass(selectedTopic.tone)}`}>
                    {getToneGlyph(selectedTopic.tone)} {selectedTopic.score}/100 ·{' '}
                    {isEn ? selectedTopic.verdictLabelEn : selectedTopic.verdictLabelHi}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? selectedTopic.keyFactorsEn : selectedTopic.keyFactorsHi}
                </span>
              </div>

              <AcharyaAudioButton
                text={topicAudioText}
                lang={isEn ? 'en' : 'hi'}
                labelEn="Listen Answer"
                labelHi="उत्तर सुनें"
                compact
              />
            </header>

            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
              {isEn ? selectedTopic.plainAnswerEn : selectedTopic.plainAnswerHi}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <div className="flex flex-col gap-1">
                <span className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                  ● {isEn ? '1 Practical Action Step' : '१ व्यावहारिक कदम (क्या करें)'}
                </span>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? selectedTopic.actionStepEn : selectedTopic.actionStepHi}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-title text-title-sm text-light-error dark:text-dark-error">
                  ▲ {isEn ? '1 Key Precaution' : '१ मुख्य सावधानी (क्या टालें)'}
                </span>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? selectedTopic.precautionEn : selectedTopic.precautionHi}
                </p>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 2: 12-MONTH OPPORTUNITY ROADMAP */}
      {activeTab === 'roadmap' && (
        <div className="flex flex-col gap-gutter-lg">
          {/* Summary Legend Strip */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-body-sm">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                <span className="text-light-tertiary dark:text-dark-tertiary font-medium">
                  ● {isEn ? 'Green Windows' : 'शुभ अवसर माह'}:
                </span>{' '}
                <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {greenMonths.length > 0
                    ? greenMonths.slice(0, 4).map((m) => (isEn ? m.shortLabelEn : m.shortLabelHi)).join(', ')
                    : isEn ? 'Steady year ahead' : 'संतुलित वर्ष'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="text-light-error dark:text-dark-error font-medium">
                  ▲ {isEn ? 'Caution Months' : 'सावधानी माह'}:
                </span>{' '}
                <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {cautionMonths.length > 0
                    ? cautionMonths.slice(0, 4).map((m) => (isEn ? m.shortLabelEn : m.shortLabelHi)).join(', ')
                    : isEn ? 'None severe' : 'कोई तीव्र बाधा नहीं'}
                </strong>
              </span>
            </div>

            <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <JyotishTermTooltip term="gochar">
                {isEn ? 'Live Gochar + Dasha + SAV' : 'गोचर + दशा + SAV आधारित'}
              </JyotishTermTooltip>
            </span>
          </div>

          {/* 12-Month Interactive Bar Chart */}
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 items-end pt-4 pb-1 border-b border-light-outline-variant dark:border-dark-outline-variant">
            {roadmap.map((m, idx) => {
              const isSelected = idx === selectedMonthIdx;
              return (
                <button
                  key={m.isoMonth}
                  type="button"
                  onClick={() => setSelectedMonthIdx(idx)}
                  aria-pressed={isSelected}
                  className={`flex flex-col items-center gap-1.5 p-1.5 rounded transition-colors ${
                    isSelected
                      ? 'bg-light-primary/10 dark:bg-dark-primary/15 ring-1 ring-light-primary dark:ring-dark-primary'
                      : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <span className={`font-mono text-[11px] tabular-nums font-medium ${getTierTextColor(m.tier)}`}>
                    {m.score}
                  </span>
                  <div className="w-full h-24 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[26px] rounded-t transition-opacity ${getTierBarColor(m.tier)} ${
                        isSelected ? 'opacity-100' : 'opacity-70'
                      }`}
                      style={{ height: `${Math.max(18, m.score)}%` }}
                    />
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? m.shortLabelEn : m.shortLabelHi}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Month Readout */}
          {selectedMonth && (
            <article className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? selectedMonth.labelEn : selectedMonth.labelHi}
                  </h3>
                  <span className={`font-title text-title-sm ${getTierTextColor(selectedMonth.tier)}`}>
                    {getTierGlyph(selectedMonth.tier)}{' '}
                    {isEn ? selectedMonth.tierLabelEn : selectedMonth.tierLabelHi} ({selectedMonth.score}/100)
                  </span>
                </div>
                <span className="font-mono text-mono-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? `${selectedMonth.mahaEn} / ${selectedMonth.antarEn} Dasha · Jupiter H${selectedMonth.jupiterHouseFromMoon} · Saturn H${selectedMonth.saturnHouseFromMoon}`
                    : `${selectedMonth.mahaHi} / ${selectedMonth.antarHi} दशा · गुरु भाव ${selectedMonth.jupiterHouseFromMoon} · शनि भाव ${selectedMonth.saturnHouseFromMoon}`}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md text-body-sm">
                <div>
                  <span className="font-medium text-light-tertiary dark:text-dark-tertiary block mb-0.5">
                    ● {isEn ? 'Best Used For' : 'इस माह के श्रेष्ठ कार्य'}
                  </span>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? selectedMonth.bestForEn : selectedMonth.bestForHi}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-light-error dark:text-dark-error block mb-0.5">
                    ▲ {isEn ? 'Month Precaution' : 'मासिक सावधानी'}
                  </span>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? selectedMonth.cautionEn : selectedMonth.cautionHi}
                  </p>
                </div>
              </div>
            </article>
          )}
        </div>
      )}

      {/* TAB 3: "VERIFY MY PAST" LIFE-EVENT MATCHER */}
      {activeTab === 'past-verify' && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-2">
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Enter any real milestone from your past (first job, marriage, city move, tough year) to see the exact Mahadasha, Antardasha, and Saturn/Jupiter transits that triggered it.'
                : 'अपने अतीत की कोई भी प्रमुख घटना (पहली नौकरी, विवाह, स्थान परिवर्तन या कठिन समय) दर्ज करें और देखें कि उस दिन कौन-सी महादशा, अन्तर्दशा और गुरु-शनि गोचर चल रहे थे।'}
            </p>

            {/* Quick Preset Fill Buttons */}
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                {isEn ? 'Quick Fill:' : 'त्वरित उदाहरण:'}
              </span>
              <button
                type="button"
                onClick={() => handleQuickPreset('career', 'Career Breakthrough / New Role', 'करियर में बड़ा बदलाव / नई नौकरी', 2)}
                className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
              >
                {isEn ? 'Career Jump' : 'करियर बदलाव'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('marriage', 'Marriage / Major Commitment', 'विवाह / महत्वपूर्ण संबंध', 4)}
                className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
              >
                {isEn ? 'Marriage' : 'विवाह'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('relocation', 'Home / City Relocation', 'नया घर / शहर परिवर्तन', 3)}
                className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
              >
                {isEn ? 'Relocation' : 'स्थान परिवर्तन'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('challenge', 'Tough Testing Phase', 'कठिन परीक्षा का दौर', 5)}
                className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
              >
                {isEn ? 'Tough Phase' : 'कठिन दौर'}
              </button>
            </div>
          </div>

          {/* Add Milestone Form */}
          <form
            onSubmit={handleAddMilestone}
            className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm items-end rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-gutter-md"
          >
            <label className="sm:col-span-5 flex flex-col gap-1">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Life Milestone' : 'घटना का नाम'}
              </span>
              <input aria-label="Input in Life Topics And Roadmap Card"
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isEn ? 'e.g., Joined dream company' : 'जैसे: पहली बड़ी नौकरी मिली'}
                required
                className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              />
            </label>

            <label className="sm:col-span-3 flex flex-col gap-1">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Date' : 'तिथि'}
              </span>
              <input aria-label="Select date"
                type="date"
                value={newDateStr}
                onChange={(e) => setNewDateStr(e.target.value)}
                required
                className="px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              />
            </label>

            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Area' : 'क्षेत्र'}
              </span>
              <select aria-label="Select filter mode"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as PastEventCategory)}
                className="px-2.5 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/40"
              >
                <option value="career">{isEn ? 'Career' : 'करियर'}</option>
                <option value="marriage">{isEn ? 'Marriage' : 'विवाह'}</option>
                <option value="finance">{isEn ? 'Finance' : 'धन'}</option>
                <option value="relocation">{isEn ? 'Home/Move' : 'घर/स्थान'}</option>
                <option value="challenge">{isEn ? 'Challenge' : 'चुनौती'}</option>
                <option value="custom">{isEn ? 'Other' : 'अन्य'}</option>
              </select>
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md hover:opacity-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                {isEn ? 'Verify Event' : 'जाँचें'}
              </button>
            </div>
          </form>

          {/* Verified Past Events List */}
          {analyzedMilestones.length === 0 ? (
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'No past events tested yet. Tap any Quick Fill button above and click "Verify Event" to see how your chart timed your own real life.'
                : 'अभी कोई बीती घटना नहीं जोड़ी गई है। ऊपर दिए गए किसी उदाहरण पर क्लिक करके "जाँचें" दबाएँ।'}
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {analyzedMilestones.map((item) => (
                <article
                  key={item.milestone.id}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="font-mono text-mono-sm tabular-nums text-light-primary dark:text-dark-primary">
                        {item.milestone.dateStr}
                      </span>
                      <h4 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {item.milestone.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-label-sm text-light-tertiary dark:text-dark-tertiary">
                        ● {isEn ? item.matchStrengthLabelEn : item.matchStrengthLabelHi}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMilestone(item.milestone.id)}
                        aria-label={isEn ? 'Remove event' : 'हटाएँ'}
                        className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="font-mono text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn
                      ? `Active Dasha: ${item.mahaEn} / ${item.antarEn} · Jupiter H${item.jupiterHouseFromLagna} (Lagna) / H${item.jupiterHouseFromMoon} (Moon) · Saturn H${item.saturnHouseFromLagna} (Lagna) / H${item.saturnHouseFromMoon} (Moon)`
                      : `सक्रिय दशा: ${item.mahaHi} / ${item.antarHi} · गुरु लग्न से ${item.jupiterHouseFromLagna} (चन्द्र से ${item.jupiterHouseFromMoon}) · शनि लग्न से ${item.saturnHouseFromLagna} (चन्द्र से ${item.saturnHouseFromMoon})`}
                  </div>

                  <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {isEn ? item.explanationEn : item.explanationHi}
                  </p>

                  <p className="font-body text-[12px] text-light-secondary dark:text-dark-secondary">
                    {isEn ? item.lessonForFutureEn : item.lessonForFutureHi}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
