import { appNow } from '../../lib/cityTime';
import { PlainMeaning } from '../common/PlainMeaning';
import { buildComprehensiveDashaAnalysis } from '../../lib/vedicDashaPsychology';
import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import { PLANET_NAME_EN } from './KundaliChartVisuals';

export const AiDashaPsychologyView: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { dasha, kundali } = useUserProfile();
  const isEn = languageMode === 'en';

  const [loading, setLoading] = useState(false);
  const [psychologyReport, setPsychologyReport] = useState<{
    headlineHi: string;
    mahaPsychologyHi: string;
    antarInsightHi: string;
    mindBalanceTipsHi: string[];
    sadhanaRecommendationHi: string;
  } | null>(null);

  const chartRef = useOnChartChange(() => {
    setPsychologyReport(null);
    setLoading(false);
  });

  const plainDasha = useMemo(() => buildComprehensiveDashaAnalysis(dasha, kundali).plain, [dasha, kundali]);
  const activeMahadasha = dasha.activeMahadasha;
  const activeAntardasha = dasha.activeAntardasha;

  const handleGeneratePsychology = async () => {
    setLoading(true);
    const startedFor = chartRef.current;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    const weekdaysHi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
    const todayWeekdayHi = weekdaysHi[appNow().getDay()] ?? 'रविवार';
    try {
      const response = await fetch('/api/vedic-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          focus: 'tithi',
          dateStrHi: appNow().toLocaleDateString('hi-IN'),
          weekdayHi: todayWeekdayHi,
          tithiName: `महादशा: ${activeMahadasha.planet.nameHi}, अंतर्दशा: ${activeAntardasha.planet.nameHi}`,
          nakshatraName: `${kundali.lagnaRashiNameHi} लग्न`,
          refresh: true,
        }),
      });
      window.clearTimeout(timeoutId);
      const data = await response.json();
      if (startedFor !== chartRef.current) return;
      if (response.ok && data && data.insight) {
        setPsychologyReport({
          headlineHi: `${activeMahadasha.planet.nameHi} महादशा एवं ${activeAntardasha.planet.nameHi} अंतर्दशा का मनोवैज्ञानिक विश्लेषण`,
          mahaPsychologyHi: data.insight.significanceHi,
          antarInsightHi: data.insight.traditionHi,
          mindBalanceTipsHi: [
            data.insight.dailyPracticeHi,
            'नियमित ध्यान और श्वास नियंत्रण से मानसिक स्थिरता बनाए रखें।',
            'वर्तमान ग्रह काल की ऊर्जा को रचनात्मक कार्यों और आत्म-चिंतन में लगाएं।',
          ],
          sadhanaRecommendationHi: data.insight.reflectionQuoteHi,
        });
      } else {
        throw new Error('Failed');
      }
    } catch {
      setPsychologyReport({
        headlineHi: `${activeMahadasha.planet.nameHi} महादशा एवं अंतर्दशा का मानसिक एवं आध्यात्मिक विश्लेषण`,
        mahaPsychologyHi: `वर्तमान में ${activeMahadasha.planet.nameHi} की महादशा और ${activeAntardasha.planet.nameHi} की अंतर्दशा चल रही है। यह काल जातक के भीतर गहन आत्म-मूल्यांकन, मानसिक परिपक्वता और कर्म-संतुलन की प्रेरणा देता है।`,
        antarInsightHi: `इस समयावधि में अंतर्दशा स्वामी ${activeAntardasha.planet.nameHi} के प्रभाव से कार्यक्षेत्र और पारिवारिक जीवन में विशेष संवेदनशीलता और ऊर्जा का प्रवाह रहता है।`,
        mindBalanceTipsHi: [
          'अतिरिक्त मानसिक प्रतिक्रिया से बचकर धैर्य और विवेक से निर्णय लें।',
          'प्रतिदिन प्रातःकाल सूर्य नमस्कार और प्राणायाम का अभ्यास करें।',
          'अपनी ऊर्जा को सकारात्मक सृजन और सेवा कार्यों में लगाएं।',
        ],
        sadhanaRecommendationHi: `धैर्य और समता ही इस काल की सबसे बड़ी साधना है।`,
      });
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'AI Dasha Psychology & Life Coaching' : 'AI दशा मनोविज्ञान और जीवन मार्गदर्शक'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'Mahadasha & Antardasha Mind Analysis' : 'महादशा और अंतर्दशा का मनोवैज्ञानिक विश्लेषण'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `Active Maha: ${PLANET_NAME_EN[activeMahadasha.planet.key]} | Antar: ${PLANET_NAME_EN[activeAntardasha.planet.key]}`
              : `सक्रिय महादशा: ${activeMahadasha.planet.nameHi} | अंतर्दशा: ${activeAntardasha.planet.nameHi}`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGeneratePsychology}
          disabled={loading}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium text-label-lg hover:opacity-90 transition-opacity shadow-sm disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            psychology
          </span>
          <span>
            {loading
              ? isEn
                ? 'Analyzing Dasha...'
                : 'विश्लेषण हो रहा है...'
              : isEn
                ? 'Generate AI Psychology Insight'
                : 'AI मनोवैज्ञानिक विश्लेषण करें'}
          </span>
        </button>
      </section>

      {/* Onboarding Info Card */}
      <div className="p-4 rounded-xl border border-light-primary/30 dark:border-dark-primary/30 bg-light-primary/5 dark:bg-dark-primary/10 flex items-start gap-3">
        <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
          psychology
        </span>
        <div className="flex flex-col gap-1 text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface">
          <strong className="font-semibold">
            {isEn ? 'AI Dasha Coach Guide:' : 'AI दशा मार्गदर्शक उपयोग विधि:'}
          </strong>
          <span>
            {isEn
              ? 'Click the button above to generate a deep psychological and emotional breakdown of your active Mahadasha and Antardasha periods, complete with mindfulness tips.'
              : 'ऊपर दिए गए बटन पर क्लिक करके अपनी वर्तमान महादशा और अंतर्दशा का गहरा मनोवैज्ञानिक विश्लेषण और मानसिक संतुलन के सूत्र प्राप्त करें।'}
          </span>
        </div>
      </div>

      {/* Dasha Status Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm shadow-xs">
          <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
            महादशा (Mahadasha Lord)
          </span>
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {activeMahadasha.planet.nameHi} ({PLANET_NAME_EN[activeMahadasha.planet.key]})
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            अवधि: {activeMahadasha.startStrHi} से {activeMahadasha.endStrHi}
          </p>
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-2">
            यह महादशा आपके जीवन के दीर्घकालिक दृष्टिकोण, स्वभाव और मुख्य कर्मक्षेत्र को गहराई से प्रभावित करती है।
          </p>
        </article>

        <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm shadow-xs">
          <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
            अंतर्दशा (Antardasha Lord)
          </span>
          <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {activeAntardasha.planet.nameHi} ({PLANET_NAME_EN[activeAntardasha.planet.key]})
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            अवधि: {activeAntardasha.startStrHi} से {activeAntardasha.endStrHi}
          </p>
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface mt-2">
            यह अंतर्दशा वर्तमान समय की तात्कालिक मानसिक प्रवृत्तियों, अवसरों और चुनौतियों का निर्धारण करती है।
          </p>
        </article>
      </section>

      <PlainMeaning reading={plainDasha} />

      {/* Psychology & Life Coach Report Panel */}
      {psychologyReport && (
        <section className="rounded-xl border border-light-primary/30 dark:border-dark-primary/30 bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-xl flex flex-col gap-gutter-lg shadow-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              auto_awesome
            </span>
            <h2 className="font-headline text-title-xl text-light-on-surface dark:text-dark-on-surface">
              {psychologyReport.headlineHi}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <div className="flex flex-col gap-2">
              <h4 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
                महादशा मानसिक प्रभाव
              </h4>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {psychologyReport.mahaPsychologyHi}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="font-headline text-title-md text-light-primary dark:text-dark-primary">
                अंतर्दशा संवेदनशीलता
              </h4>
              <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {psychologyReport.antarInsightHi}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <h4 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              मानसिक संतुलन एवं जीवन मार्गदर्शन सूत्र
            </h4>
            <ul className="list-disc list-inside flex flex-col gap-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {psychologyReport.mindBalanceTipsHi.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="p-gutter-md rounded-lg bg-light-primary/10 dark:bg-dark-primary/15 border border-light-primary/20 dark:border-dark-primary/25 text-center font-headline text-title-md text-light-primary dark:text-dark-primary">
            "{psychologyReport.sadhanaRecommendationHi}"
          </div>
        </section>
      )}
    </div>
  );
};
