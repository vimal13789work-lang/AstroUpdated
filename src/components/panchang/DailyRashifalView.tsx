import { isHidden } from '../../data/unverifiedFeatures';
import { dayNumberAndColor } from '../../lib/bhavishyaVidyaEngine';
import { plainShareLines } from '../../lib/plainReading';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import {
  PanchangData,
  formatTimeShortHi,
} from '../../lib/vedicPanchang';
import {
  RASHI_META_TABLE,
  computeDailyRashifal,
} from '../../lib/dailyRashifal';
import { RASHI_NAMES_HI } from '../../lib/vedicKundali';
import {
  OfflinePanchangWisdomData,
  buildOfflinePanchangWisdom,
} from '../../lib/offlineContentGenerators';
import { downloadDailyPanchangReport } from '../../lib/panchangReportExporter';
import { useUserProfile } from '../../context/UserProfileContext';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { GocharRashiImpactCard } from './GocharRashiImpactCard';
import { D3NakshatraPhaseMap } from './D3NakshatraPhaseMap';

interface DailyRashifalViewProps {
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  onOpenKundaliProfile?: () => void;
  onOpenShareStudio?: () => void;
}

const STORAGE_UPAYA_DONE_KEY = 'astropi_daily_upaya_done_v1';

function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function loadUpayaDone(key: string): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_UPAYA_DONE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return Boolean(parsed[key]);
  } catch {
    return false;
  }
}

function saveUpayaDone(key: string, done: boolean): void {
  try {
    const raw = localStorage.getItem(STORAGE_UPAYA_DONE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    parsed[key] = done;
    localStorage.setItem(STORAGE_UPAYA_DONE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

const HOUSE_SCORE_MAP: Record<number, number> = {
  1: 88,
  2: 74,
  3: 86,
  4: 62,
  5: 80,
  6: 89,
  7: 85,
  8: 54,
  9: 82,
  10: 92,
  11: 94,
  12: 60,
};

export const DailyRashifalView: React.FC<DailyRashifalViewProps> = ({
  panchang,
  selectedDate,
  languageMode,
  onOpenKundaliProfile,
  onOpenShareStudio,
}) => {
  const isEn = languageMode === 'en';
  const { profile, kundali, transitKundali, dasha } = useUserProfile();

  const userMoonRashiIdx = useMemo(() => {
    const idx = RASHI_NAMES_HI.indexOf(kundali.avakahada.janmaRashiHi);
    return idx >= 0 ? idx : 0;
  }, [kundali.avakahada.janmaRashiHi]);

  const userJanmaNakshatraIdx = useMemo(() => {
    const moonPlanet = kundali.planets.find((p) => p.key === 'moon');
    return moonPlanet ? moonPlanet.nakshatraIndex : null;
  }, [kundali.planets]);

  const [activeRashiIdx, setActiveRashiIdx] = useState<number>(userMoonRashiIdx);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);

  // Sync default sign if birth profile changes
  useEffect(() => {
    setActiveRashiIdx(userMoonRashiIdx);
  }, [userMoonRashiIdx]);

  const dateKey = getDateKey(selectedDate);
  const upayaStorageKey = `${dateKey}::${activeRashiIdx}`;
  const [upayaDone, setUpayaDone] = useState<boolean>(() => loadUpayaDone(upayaStorageKey));

  useEffect(() => {
    setUpayaDone(loadUpayaDone(upayaStorageKey));
  }, [upayaStorageKey]);

  const rashifal = useMemo(
    () =>
      computeDailyRashifal(
        panchang,
        activeRashiIdx,
        activeRashiIdx === userMoonRashiIdx ? userJanmaNakshatraIdx : null
      ),
    [panchang, activeRashiIdx, userMoonRashiIdx, userJanmaNakshatraIdx]
  );

  // AI + Offline Panchang Wisdom state
  const offlineWisdom = useMemo(() => buildOfflinePanchangWisdom(panchang), [panchang]);
  const [aiWisdom, setAiWisdom] = useState<OfflinePanchangWisdomData | null>(null);
  const [wisdomLoading, setWisdomLoading] = useState(false);
  const [wisdomError, setWisdomError] = useState<string | null>(null);

  // Reset AI wisdom when date changes
  useEffect(() => {
    setAiWisdom(null);
    setWisdomError(null);
  }, [dateKey, panchang.city.id]);

  const activeWisdom = aiWisdom ?? offlineWisdom;

  const tithiLimb = panchang.limbs[0];
  const nakshatraLimb = panchang.limbs[2];
  const yogaLimb = panchang.limbs[3];
  const karanaLimb = panchang.limbs[4];
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const scorePct = HOUSE_SCORE_MAP[rashifal.gocharHouse] ?? 78;
  const isUserMoonSign = activeRashiIdx === userMoonRashiIdx;

  // "क्या पहनें" में वही रंग जो "आज का अंक और रंग" बताता है; किसी और की राशि देख रहे हों तो उस राशि का
  const showColor = !isHidden('day-number-color');
  const dayColor =
    isUserMoonSign && !profile.isDefault ? dayNumberAndColor(profile.birthDateStr, panchang.date).color.name : null;
  const wearHi = dayColor ? dayColor[0] : rashifal.rashiMeta.luckyColorHi;
  const wearEn = dayColor ? dayColor[1] : rashifal.rashiMeta.luckyColorHi;

  const handleToggleUpaya = () => {
    const next = !upayaDone;
    setUpayaDone(next);
    saveUpayaDone(upayaStorageKey, next);
  };

  const handleCopyText = async () => {
    const summaryText = [
      `AstroPI — सूर्य पंचांग · ${panchang.dateStrHi} (${panchang.city.nameHi})`,
      `${rashifal.rashiMeta.nameHi} राशि (${rashifal.rashiMeta.nameEn}) — ${rashifal.forecast.toneHi}`,
      `चन्द्र गोचर: ${rashifal.todayMoonRashiHi} (${rashifal.gocharHouse}वाँ भाव · ${rashifal.forecast.chandrabalaLabelHi})`,
      rashifal.forecast.summaryHi,
      `करियर: ${rashifal.forecast.careerHi}`,
      `धन: ${rashifal.forecast.financeHi}`,
      `उपाय: ${rashifal.rashiMeta.dailyUpayaHi}`,
      ...plainShareLines(rashifal.plain),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedFeedback(true);
      window.setTimeout(() => setCopiedFeedback(false), 2000);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  const handleExportReport = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      await downloadDailyPanchangReport(panchang, 'png', {
        userName: profile.name,
        lagnaRashiNameHi: kundali.lagnaRashiNameHi,
        janmaRashiHi: kundali.avakahada.janmaRashiHi,
        janmaNakshatraHi: kundali.avakahada.janmaNakshatraHi,
        activeMahadashaHi: dasha.activeMahadasha.planet.nameHi,
        activeAntardashaHi: dasha.activeAntardasha.planet.nameHi,
      });
    } finally {
      setExportingPng(false);
    }
  };

  const handleFetchAiWisdom = async (refresh = false) => {
    if (wisdomLoading) return;
    setWisdomLoading(true);
    setWisdomError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/panchang-wisdom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          dateStrHi: panchang.dateStrHi,
          weekdayHi: panchang.weekdayHi,
          yogaName: yogaLimb.nameHi,
          yogaQualityLabel: yogaLimb.qualityLabelHi,
          yogaGuidance: yogaLimb.guidanceHi,
          karanaName: karanaLimb.nameHi,
          karanaSecond: panchang.karanaSecondHi,
          karanaDeity: karanaLimb.deityHi,
          karanaNature: karanaLimb.natureHi,
          karanaQualityLabel: karanaLimb.qualityLabelHi,
          tithiName: tithiLimb.nameHi,
          nakshatraName: nakshatraLimb.nameHi,
          refresh,
        }),
      });
      window.clearTimeout(timeoutId);
      const body = (await res.json()) as { wisdom?: OfflinePanchangWisdomData; error?: string };
      const data = { ...(body.wisdom ?? ({} as OfflinePanchangWisdomData)), error: body.error };
      if (!res.ok || !data.headlineHi) {
        setWisdomError(
          data.error ||
            pickLang(
              languageMode,
              'AI पंचांग बोध अभी उपलब्ध नहीं है — स्थानीय वैदिक सार सक्रिय है।',
              'AI wisdom temporarily unavailable — deterministic Vedic guidance remains active.'
            )
        );
      } else {
        setAiWisdom(data);
      }
    } catch {
      setWisdomError(
        pickLang(
          languageMode,
          'नेटवर्क ऑफ़लाइन है — स्थानीय वैदिक पंचांग बोध प्रदर्शित किया जा रहा है।',
          'Offline mode — showing deterministic Vedic Yoga & Karana guidance.'
        )
      );
    } finally {
      setWisdomLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Action Buttons */}
      <section className="flex flex-col gap-4">
        <div
          className="flex flex-wrap items-center justify-between gap-3 py-1"
          role="group"
          aria-label={isEn ? 'Horoscope & Rashi Selector' : 'राशिफल एवं राशि चयन'}
        >
          {/* 12-Sign Rashi Switcher */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {RASHI_META_TABLE.map((meta) => {
              const isSelected = meta.rashiIndex === activeRashiIdx;
              const isBirthSign = meta.rashiIndex === userMoonRashiIdx;
              return (
                <button
                  key={meta.rashiIndex}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveRashiIdx(meta.rashiIndex)}
                  className={`px-3 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`}
                >
                  {isEn ? meta.nameEn.split(' · ')[0] : meta.nameHi}
                  {isBirthSign && (
                    <span className="ml-1 opacity-85">
                      ({isEn ? 'My Moon' : 'मेरी राशि'})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Action Icon Buttons */}
          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            {onOpenShareStudio && (
              <button
                type="button"
                onClick={onOpenShareStudio}
                title={pickLang(languageMode, 'सोशल शेयर कार्ड', 'Social Card')}
                aria-label={pickLang(languageMode, 'सोशल शेयर कार्ड', 'Social Card')}
                className="inline-flex items-center justify-center p-2 min-h-[38px] min-w-[38px] rounded-lg border border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary hover:bg-light-primary/20 dark:hover:bg-dark-primary/25 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome_mosaic
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyText}
              title={
                copiedFeedback
                  ? pickLang(languageMode, 'कॉपी हुआ', 'Copied')
                  : pickLang(languageMode, 'पाठ कॉपी करें', 'Copy Text')
              }
              aria-label={
                copiedFeedback
                  ? pickLang(languageMode, 'कॉपी हुआ', 'Copied')
                  : pickLang(languageMode, 'पाठ कॉपी करें', 'Copy Text')
              }
              className="inline-flex items-center justify-center p-2 min-h-[38px] min-w-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {copiedFeedback ? 'check' : 'content_copy'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              disabled={exportingPng}
              title={
                exportingPng
                  ? pickLang(languageMode, 'रिपोर्ट बन रही है...', 'Creating Card...')
                  : pickLang(languageMode, 'पंचांग कार्ड सहेजें', 'Save Daily Card')
              }
              aria-label={
                exportingPng
                  ? pickLang(languageMode, 'रिपोर्ट बन रही है...', 'Creating Card...')
                  : pickLang(languageMode, 'पंचांग कार्ड सहेजें', 'Save Daily Card')
              }
              className="inline-flex items-center justify-center p-2 min-h-[38px] min-w-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container transition-colors shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Personalized Moon-Sign Spotlight (8 cols) + Daily Upaya (4 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <article className="lg:col-span-8 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 lg:p-6 flex flex-col justify-between gap-5">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {isUserMoonSign
                  ? pickLang(
                      languageMode,
                      'व्यक्तिगत जन्म-राशि विशेष · सक्रिय गोचर',
                      'Personalized Moon-Sign Spotlight'
                    )
                  : pickLang(languageMode, 'चयनित चन्द्र राशि गोचर', 'Selected Moon-Sign Transit')}
              </div>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {rashifal.rashiMeta.nameHi} राशि · {rashifal.rashiMeta.nameEn}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'स्वामी ग्रह', 'Sign Lord')}: {rashifal.rashiMeta.lordHi}
                {' · '}
                {pickLang(languageMode, 'तत्व', 'Element')}: {rashifal.rashiMeta.elementHi}
                {isUserMoonSign
                  ? ` · ${pickLang(languageMode, 'जन्म नक्षत्र', 'Birth Nakshatra')}: ${kundali.avakahada.janmaNakshatraHi}`
                  : ''}
              </p>
            </div>

            <div className="text-left sm:text-right">
              {/* यह सिर्फ़ इस राशि के लिए आज के चन्द्रमा का बल है, पूरे दिन का सर्व-शास्त्र अंक नहीं */}
              <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'चन्द्रबल', 'Moon strength')}
              </div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {scorePct}%
              </div>
              <div
                className={`text-xs font-medium ${
                  rashifal.forecast.toneLevel === 'sanyam'
                    ? 'text-light-secondary dark:text-dark-secondary'
                    : 'text-light-tertiary dark:text-dark-tertiary'
                }`}
              >
                {rashifal.forecast.toneHi}
              </div>
            </div>
          </header>

          <p className="text-sm sm:text-base leading-relaxed text-light-on-surface dark:text-dark-on-surface">
            {rashifal.forecast.summaryHi}
          </p>

          <div className="rounded-lg border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-3 text-xs leading-relaxed flex flex-col gap-1">
            <span className="font-bold text-light-tertiary dark:text-dark-tertiary">
              {pickLang(
                languageMode,
                'आज दैनिक जीवन में कैसे अपनाएँ',
                'In Plain Words & How to Apply Today'
              )}
            </span>
            <p className="text-light-on-surface dark:text-dark-on-surface">
              {rashifal.forecast.toneLevel === 'sanyam'
                ? pickLang(
                    languageMode,
                    `आज चन्द्रमा आपकी राशि से ${rashifal.gocharHouse}वें भाव में है—यानी दिन जल्दबाज़ी की जगह शांत व सोच-समझकर चलने का है। अनावश्यक बहस व जोखिम टालने से दिन सुरक्षित निकलेगा।`,
                    `Transit Moon is in House ${rashifal.gocharHouse} today—pace important commitments calmly, double-check details, and avoid reactive arguments.`
                  )
                : pickLang(
                    languageMode,
                    `आज चन्द्रमा आपकी राशि से ${rashifal.gocharHouse}वें भाव में सहयोगी है—लोगों से बातचीत, अधूरे काम निपटाने और स्पष्ट निर्णय लेने में मन साथ देगा।`,
                    `Transit Moon in House ${rashifal.gocharHouse} supports steady momentum—a helpful day for clear conversations, clearing backlog, and practical progress.`
                  )}
            </p>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <strong>{pickLang(languageMode, 'दैनिक कदम: ', 'Today’s Action: ')}</strong>
              {abhijit
                ? pickLang(
                    languageMode,
                    `मुख्य कार्य ${formatTimeShortHi(abhijit.startMinutes)}–${formatTimeShortHi(abhijit.endMinutes)} (अभिजीत) के आसपास रखें; राहुकाल में नियमित कार्य करें${showColor ? ` और ${wearHi} रंग अपनाएँ` : ''}।`,
                    `Anchor key talks near Abhijit (${formatTimeShortHi(abhijit.startMinutes)}–${formatTimeShortHi(abhijit.endMinutes)}), and stay steady in Rahu Kaal${showColor ? `, and favor ${wearEn}` : ''}.`
                  )
                : pickLang(
                    languageMode,
                    `सुबह दिन का सबसे ज़रूरी १ काम निपटाएँ${showColor ? ` और ${wearHi} रंग के प्रयोग से मन संतुलित रखें` : ''}।`,
                    `Finish your top priority in the clean morning hours${showColor ? ` and favor ${wearEn} for mental calm` : ''}.`
                  )}
            </p>
          </div>

          <footer className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'चन्द्रबल (गोचर भाव)', 'Chandrabala')}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-light-tertiary dark:text-dark-tertiary">
                {rashifal.gocharHouse}वाँ भाव · {rashifal.forecast.chandrabalaLabelHi}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'ताराबल', 'Tarabala')}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {rashifal.tarabala
                  ? rashifal.tarabala.nameHi
                  : `${nakshatraLimb.nameHi} (${nakshatraLimb.qualityLabelHi})`}
              </span>
            </div>
            {showColor && (<>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'राशि का रंग', 'Sign colour')}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                {rashifal.rashiMeta.luckyColorHi}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'राशि का अंक', 'Sign number')}
              </span>
              <span className="font-mono text-base font-semibold tabular-nums text-light-primary dark:text-dark-primary">
                {rashifal.rashiMeta.luckyNumber}
              </span>
            </div>
            </>)}
          </footer>
        </article>

        {/* Daily Upaya Card */}
        <article className="lg:col-span-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 lg:p-6 flex flex-col justify-between gap-4">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'आज का सरल उपाय', 'Daily Upaya')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, 'सात्विक व व्यावहारिक अभ्यास', 'Mindful Vedic Practice')}
              </p>
            </div>
            <span className="material-symbols-outlined text-light-secondary dark:text-dark-secondary" aria-hidden="true">
              spa
            </span>
          </header>

          <div className="flex flex-col gap-3">
            <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              {rashifal.rashiMeta.dailyUpayaHi}
            </p>
            <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <span className="font-medium text-light-secondary dark:text-dark-secondary">
                {pickLang(languageMode, 'आज का मुख्य केंद्र:', 'Primary Focus:')}
              </span>{' '}
              {rashifal.forecast.focusHi}
            </div>
          </div>

          <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
            <span
              className={`text-xs font-medium ${
                upayaDone
                  ? 'text-light-tertiary dark:text-dark-tertiary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {upayaDone
                ? pickLang(languageMode, 'आज पूर्ण हुआ', 'Completed today')
                : pickLang(languageMode, 'आज शेष है', 'Pending today')}
            </span>
            <button
              type="button"
              onClick={handleToggleUpaya}
              className={`inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                upayaDone
                  ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                  : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
              } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {upayaDone ? 'task_alt' : 'check_circle'}
              </span>
              <span>
                {upayaDone
                  ? pickLang(languageMode, 'पूर्ण ✓', 'Done')
                  : pickLang(languageMode, 'पूर्ण अंकित करें', 'Mark Done')}
              </span>
            </button>
          </footer>
        </article>
      </section>

      {/* 4 Life Domains Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {[
          {
            titleHi: 'करियर व अध्ययन',
            titleEn: 'Career & Study',
            icon: 'work_outline',
            tone: 'text-light-primary dark:text-dark-primary',
            body: rashifal.forecast.careerHi,
            actionHi: 'सुबह १ मुख्य लक्ष्य लिखकर बिना भटके पूरा करें।',
            actionEn: 'Write one clear work goal this morning and complete it first.',
          },
          {
            titleHi: 'धन व वित्तीय स्थिति',
            titleEn: 'Finance & Wealth',
            icon: 'account_balance_wallet',
            tone: 'text-light-secondary dark:text-dark-secondary',
            body: rashifal.forecast.financeHi,
            actionHi: 'बजट व बिल जाँचें; आवेगी ख़र्च २४ घंटे टालें।',
            actionEn: 'Review bills calmly and wait 24h before unplanned purchases.',
          },
          {
            titleHi: 'परिवार व संबंध',
            titleEn: 'Family & Love',
            icon: 'diversity_1',
            tone: 'text-light-tertiary dark:text-dark-tertiary',
            body: rashifal.forecast.familyHi,
            actionHi: 'परिवार संग १५ मिनट बिना फोन शांत संवाद रखें।',
            actionEn: 'Share 15 minutes of screen-free listening at home today.',
          },
          {
            titleHi: 'स्वास्थ्य व प्राण',
            titleEn: 'Health & Prana',
            icon: 'self_improvement',
            tone: 'text-light-tertiary dark:text-dark-tertiary',
            body: rashifal.forecast.healthHi,
            actionHi: 'गुनगुना पानी, २० मिनट टहलना और समय पर हल्का भोजन।',
            actionEn: 'Keep warm hydration, a 20-minute walk, and an early light dinner.',
          },
        ].map((card) => (
          <article
            key={card.titleEn}
            className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex flex-col gap-2">
              <header className="flex items-center justify-between gap-2">
                <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? card.titleEn : card.titleHi}
                </h3>
                <span className={`material-symbols-outlined text-[20px] ${card.tone}`} aria-hidden="true">
                  {card.icon}
                </span>
              </header>
              <p className="text-xs sm:text-sm leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {card.body}
              </p>
            </div>
            <p className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[11px] font-medium text-light-tertiary dark:text-dark-tertiary leading-snug">
              <strong>{isEn ? 'Do today: ' : 'आज का कदम: '}</strong>
              {isEn ? card.actionEn : card.actionHi}
            </p>
          </article>
        ))}
      </section>

      {/* D3 Nakshatra Phase-Map Component */}
      <D3NakshatraPhaseMap panchang={panchang} languageMode={languageMode} />

      {/* Gochar Rashi Impact Card (Feature #10) + Do / Avoid Guide */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <GocharRashiImpactCard
            panchang={panchang}
            kundali={kundali}
            transitKundali={transitKundali}
            activeRashiIdx={activeRashiIdx}
            isDefaultProfile={Boolean(profile.isDefault)}
            profileName={profile.name}
            onOpenKundaliProfile={onOpenKundaliProfile}
          />
        </div>

        {/* Do & Avoid Daily Quick Guide */}
        <article className="lg:col-span-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
          <header className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title text-lg font-semibold text-light-on-surface dark:text-dark-on-surface">
                {pickLang(languageMode, 'दैनिक मार्गदर्शिका — क्या करें / क्या टालें', 'Daily Quick Guide — Do & Avoid')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tithiLimb.nameHi} · {nakshatraLimb.nameHi} · {yogaLimb.nameHi}
              </p>
            </div>
            <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary" aria-hidden="true">
              explore
            </span>
          </header>

          <ul className="flex flex-col gap-3 text-xs sm:text-sm">
            <li className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-light-tertiary dark:text-dark-tertiary mt-0.5 shrink-0" aria-hidden="true">
                check_circle
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <strong>{pickLang(languageMode, 'श्रेष्ठ समय:', 'Best Window:')}</strong>{' '}
                {abhijit
                  ? `${abhijit.nameHi} (${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}) — `
                  : ''}
                {nakshatraLimb.guidanceHi}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-light-tertiary dark:text-dark-tertiary mt-0.5 shrink-0" aria-hidden="true">
                check_circle
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <strong>{pickLang(languageMode, 'तिथि अनुकूलता:', 'Tithi Guidance:')}</strong>{' '}
                {tithiLimb.guidanceHi}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-light-error dark:text-dark-error mt-0.5 shrink-0" aria-hidden="true">
                cancel
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <strong>{pickLang(languageMode, 'वर्ज्य समय:', 'Avoid Starts:')}</strong>{' '}
                {rahuKaal
                  ? `${rahuKaal.nameHi} (${formatTimeShortHi(rahuKaal.startMinutes)} – ${formatTimeShortHi(rahuKaal.endMinutes)}) `
                  : ''}
                {pickLang(languageMode, 'में नवीन अनुबंध व बड़ी शुरुआत टालें।', '— defer major new commitments.')}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary mt-0.5 shrink-0" aria-hidden="true">
                directions
              </span>
              <span className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                <strong>{pickLang(languageMode, `दिशा शूल (${panchang.dishaShoolHi}):`, `Disha Shool (${panchang.dishaShoolHi}):`)}</strong>{' '}
                {panchang.dishaShoolRemedyHi}
              </span>
            </li>
          </ul>
        </article>
      </section>

      {/* AI Panchang Wisdom Card (Yoga + Karana Synthesis with Instant Offline Default) */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 lg:p-6 flex flex-col gap-4">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3.5">
          <div>
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {yogaLimb.nameHi} योग ({yogaLimb.qualityLabelHi}) · {karanaLimb.nameHi} करण
              {aiWisdom ? (isEn ? ' · AI Deepened' : ' · AI विस्तारित बोध') : ''}
            </div>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {activeWisdom.headlineHi}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => handleFetchAiWisdom(Boolean(aiWisdom))}
            disabled={wisdomLoading}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-semibold text-light-primary dark:text-dark-primary hover:border-light-primary dark:hover:border-dark-primary transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {wisdomLoading ? 'progress_activity' : 'auto_stories'}
            </span>
            <span>
              {wisdomLoading
                ? pickLang(languageMode, 'पंचांग बोध बन रहा है...', 'Synthesizing...')
                : aiWisdom
                  ? pickLang(languageMode, 'नया दृष्टिकोण लें', 'Refresh Wisdom')
                  : pickLang(languageMode, 'विस्तृत वैदिक बोध प्राप्त करें', 'Deepen Vedic Wisdom')}
            </span>
          </button>
        </header>

        {wisdomError && (
          <div className="px-3.5 py-2.5 rounded-lg bg-light-error-container/50 dark:bg-dark-error-container/40 text-xs text-light-on-error-container dark:text-dark-on-error-container">
            {wisdomError}
          </div>
        )}

        <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
          {activeWisdom.synthesisHi}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="font-semibold text-light-primary dark:text-dark-primary mb-1">
              {pickLang(languageMode, `${yogaLimb.nameHi} योग संकेत`, `${yogaLimb.nameHi} Yoga Insight`)}
            </div>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {activeWisdom.yogaAdviceHi}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70">
            <div className="font-semibold text-light-secondary dark:text-dark-secondary mb-1">
              {pickLang(languageMode, `${karanaLimb.nameHi} करण कर्म-गति`, `${karanaLimb.nameHi} Karana Cadence`)}
            </div>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {activeWisdom.karanaAdviceHi}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="lg:col-span-8 flex flex-col gap-2">
            <div className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pickLang(languageMode, 'आज के ३ व्यावहारिक कदम', '3 Grounded Action Steps')}
            </div>
            <ol className="flex flex-col gap-1.5 text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface list-decimal list-inside">
              {activeWisdom.actionStepsHi.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-4 flex flex-col justify-between gap-2 text-xs">
            <div>
              <div className="font-semibold text-light-error dark:text-dark-error mb-0.5">
                {pickLang(languageMode, 'सावधानी बिंदु', 'Mindful Caution')}
              </div>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {activeWisdom.avoidNoteHi}
              </p>
            </div>
            <p className="font-headline italic text-sm text-light-primary dark:text-dark-primary pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              “{activeWisdom.closingSutraHi}”
            </p>
            <PlainMeaning reading={activeWisdom.plain} />
          </div>
        </div>
      </section>
    </div>
  );
};
