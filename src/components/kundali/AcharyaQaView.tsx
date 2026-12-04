import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { computeVargaChart } from '../../lib/vargaAndChalit';
import type { PanchangData } from '../../lib/vedicPanchang';

interface JyotishQaStructuredAnswer {
  directAnswerHi: string;
  chartFactorsHi: string[];
  timingGuidanceHi: string;
  practicalUpayaHi: string[];
  followUpSuggestionsHi: string[];
}

interface QaTurn {
  id: string;
  question: string;
  answer: JyotishQaStructuredAnswer;
  isOfflineFallback?: boolean;
}

const STARTER_QUESTIONS_HI = [
  'मेरी वर्तमान महादशा और अन्तर्दशा मेरे करियर के लिए कैसी है?',
  'मेरी कुंडली में कौन-से प्रमुख राजयोग सक्रिय हैं और उनका लाभ कैसे लें?',
  'आर्थिक स्थिति और बचत को मजबूत करने के लिए मेरे दशम व एकादश भाव क्या कहते हैं?',
  'मेरे विवाह और पारिवारिक सौहार्द के लिए नवांश (D9) और सप्तम भाव का संकेत क्या है?',
];

const STARTER_QUESTIONS_EN = [
  'How does my active Mahadasha and Antardasha support my career right now?',
  'Which classical Yogas are strongest in my chart and how do they manifest?',
  'What do my 2nd, 10th, and 11th houses plus Ashtakavarga indicate for finances?',
  'What does my D9 Navamsha and 7th house suggest for relationships and harmony?',
];

interface AcharyaQaViewProps {
  panchang: PanchangData;
}

export const AcharyaQaView: React.FC<AcharyaQaViewProps> = ({ panchang }) => {
  const { languageMode } = useAppSettings();
  const { kundali, transitKundali, dasha, doshReport, yogasReport, ashtakavargaReport } =
    useUserProfile();
  const isEn = languageMode === 'en';

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<QaTurn[]>([]);

  const d10Chart = useMemo(() => computeVargaChart(kundali, 'D10'), [kundali]);
  const panchangSummaryStr = useMemo(() => {
    const tithi = panchang.limbs.find((l) => l.key === 'tithi')?.nameHi ?? '';
    const nak = panchang.limbs.find((l) => l.key === 'nakshatra')?.nameHi ?? '';
    const vara = panchang.limbs.find((l) => l.key === 'vara')?.nameHi ?? '';
    return [tithi, nak, vara].filter(Boolean).join(' · ');
  }, [panchang]);

  const buildOfflineFallback = (q: string): JyotishQaStructuredAnswer => {
    const activeYogaNames = yogasReport.activeAuspicious.slice(0, 3).map((y) => y.nameHi);
    const strongHouses = ashtakavargaReport.topThreeHouses
      .map((h) => `भाव ${h.houseNumber} (${h.rashiNameHi}: ${h.savBindus} बिंदु)`)
      .join(', ');

    if (isEn) {
      return {
        directAnswerHi: `Based on your ${kundali.lagnaRashiNameHi} Lagna and ${kundali.avakahada.janmaRashiHi} Moon (${kundali.avakahada.janmaNakshatraHi}), your active ${dasha.activeMahadasha.planet.nameHi} Mahadasha and ${dasha.activeAntardasha.planet.nameHi} Antardasha frame your question (“${q}”) around steady discipline and well-timed action.`,
        chartFactorsHi: [
          `Ascendant: ${kundali.lagnaRashiNameHi} (Lord: ${kundali.avakahada.lagnaLordHi}) · Navamsha Lagna: ${kundali.navamshaLagnaRashiNameHi}`,
          `Strongest SAV Houses: ${strongHouses}`,
          activeYogaNames.length > 0
            ? `Active Yogas: ${activeYogaNames.join(', ')}`
            : `Balanced chart without extreme imbalances (${doshReport.clearCount}/6 doshas clear)`,
        ],
        timingGuidanceHi: `${dasha.activeMahadasha.planet.nameHi} MD (${dasha.activeMahadasha.startStrHi} – ${dasha.activeMahadasha.endStrHi}) with ${dasha.activeAntardasha.planet.nameHi} AD until ${dasha.activeAntardasha.endStrHi}.`,
        practicalUpayaHi: [
          dasha.activeAntardasha.planet.sadhanaUpayaHi,
          `Recite calmly: ${dasha.activeAntardasha.planet.mantraHi}`,
        ],
        followUpSuggestionsHi: STARTER_QUESTIONS_EN.slice(0, 2),
      };
    }

    return {
      directAnswerHi: `आपकी ${kundali.lagnaRashiNameHi} लग्न और ${kundali.avakahada.janmaRashiHi} राशि (${kundali.avakahada.janmaNakshatraHi}) के अनुसार वर्तमान ${dasha.activeMahadasha.planet.nameHi} महादशा एवं ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा में आपके प्रश्न (“${q}”) का मूल संकेत धैर्य, स्पष्ट योजना और निरंतर प्रयास द्वारा प्रगति का है।`,
      chartFactorsHi: [
        `लग्न: ${kundali.lagnaRashiNameHi} (लग्नेश ${kundali.avakahada.lagnaLordHi}) · नवांश लग्न: ${kundali.navamshaLagnaRashiNameHi}`,
        `सर्वाधिक प्रबल सर्वाष्टकवर्ग भाव: ${strongHouses}`,
        activeYogaNames.length > 0
          ? `सक्रिय शुभ योग: ${activeYogaNames.join(', ')}`
          : `दोष स्थिति: ${doshReport.overallStatusHi}`,
      ],
      timingGuidanceHi: `${dasha.activeMahadasha.planet.nameHi} महादशा में वर्तमान ${dasha.activeAntardasha.planet.nameHi} अन्तर्दशा ${dasha.activeAntardasha.endStrHi} तक सक्रिय है।`,
      practicalUpayaHi: [
        dasha.activeAntardasha.planet.sadhanaUpayaHi,
        `जप मंत्र: ${dasha.activeAntardasha.planet.mantraHi}`,
      ],
      followUpSuggestionsHi: STARTER_QUESTIONS_HI.slice(0, 2),
    };
  };

  const askAcharya = async (rawQ: string) => {
    const cleanQ = rawQ.trim();
    if (!cleanQ || loading) return;
    setLoading(true);
    setQuestion('');

    const planetSummary = kundali.planets
      .map((p) => `${p.nameHi} H${p.house} (${p.rashiNameHi} ${p.degreeFormatted}, ${p.dignityLabelHi})`)
      .join('; ');
    const navamshaSummary = kundali.planets
      .map((p) => `${p.nameHi}: ${p.navamshaRashiNameHi} (H${p.navamshaHouse})`)
      .join('; ');
    const dashamshaSummary = d10Chart.placements
      .map((p) => `${p.planet.nameHi}: ${p.rashiNameHi} (H${p.house})`)
      .join('; ');
    const dashaSummary = `MD: ${dasha.activeMahadasha.planet.nameHi} (${dasha.activeMahadasha.startStrHi}–${dasha.activeMahadasha.endStrHi}), AD: ${dasha.activeAntardasha.planet.nameHi} (${dasha.activeAntardasha.startStrHi}–${dasha.activeAntardasha.endStrHi}), PD: ${dasha.activePratyantardasha.planet.nameHi}`;
    const liveTransitSummary = transitKundali.planets
      .map((p) => `${p.nameHi} in ${p.rashiNameHi} (${p.degreeFormatted})`)
      .join('; ');
    const fullAshtakavargaSummary = ashtakavargaReport.houses
      .map((h) => `H${h.houseNumber}(${h.rashiNameHi}):${h.savBindus}`)
      .join(', ');

    const history = turns.slice(-3).flatMap((t) => [
      { role: 'user' as const, text: t.question },
      { role: 'model' as const, text: t.answer.directAnswerHi },
    ]);

    try {
      const res = await fetch('/api/jyotish-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: cleanQ,
          responseLanguage: isEn ? 'en' : 'hi',
          history,
          chartContext: {
            name: kundali.name,
            lagnaRashiHi: kundali.lagnaRashiNameHi,
            lagnaLordHi: kundali.avakahada.lagnaLordHi,
            janmaRashiHi: kundali.avakahada.janmaRashiHi,
            janmaNakshatraHi: `${kundali.avakahada.janmaNakshatraHi} (चरण ${kundali.avakahada.janmaPada})`,
            planetSummary,
            navamshaSummary,
            dashamshaSummary,
            dashaSummary,
            liveTransitSummary,
            yogasSummary: yogasReport.activeAuspicious.map((y) => y.nameHi).join(', '),
            doshaSummary: doshReport.items
              .filter((d) => d.present)
              .map((d) => `${d.nameHi} (${d.severityLabelHi})`)
              .join(', ') || 'कोई प्रमुख दोष नहीं',
            fullAshtakavargaSummary,
            panchangSummary: panchangSummaryStr,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.answer) {
        throw new Error(data?.error || 'Acharya service unavailable');
      }
      setTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          question: cleanQ,
          answer: data.answer as JyotishQaStructuredAnswer,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          question: cleanQ,
          answer: buildOfflineFallback(cleanQ),
          isOfflineFallback: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const starters = isEn ? STARTER_QUESTIONS_EN : STARTER_QUESTIONS_HI;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="flex flex-col gap-gutter-xs">
        <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
          {isEn
            ? 'Chart-Grounded Parashari Consultation'
            : 'जन्म कुंडली आधारित पाराशरी आचार्य परामर्श'}
        </span>
        <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          {isEn ? 'Acharya Jyotish Q&A' : 'आचार्य ज्योतिष प्रश्नोत्तरी'}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
          {isEn
            ? `Every answer reads ${kundali.name || 'your'} live D1 Lagna (${kundali.lagnaRashiNameHi}), D9 Navamsha, D10 Dashamsha, active ${dasha.activeMahadasha.planet.nameHi}/${dasha.activeAntardasha.planet.nameHi} Dasha, 337-Bindu Ashtakavarga, and live transits.`
            : `प्रत्येक उत्तर आपकी वास्तविक जन्म कुंडली (${kundali.lagnaRashiNameHi} लग्न, ${kundali.avakahada.janmaRashiHi} राशि), D9/D10 चक्र, वर्तमान ${dasha.activeMahadasha.planet.nameHi}/${dasha.activeAntardasha.planet.nameHi} दशा और ३३७-बिंदु अष्टकवर्ग पर आधारित है।`}
        </p>
      </section>

      {/* Starter Prompts */}
      {turns.length === 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {starters.map((promptText, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => askAcharya(promptText)}
              disabled={loading}
              className="text-left p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary transition-colors flex items-start justify-between gap-gutter-sm"
            >
              <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                {promptText}
              </span>
              <span
                className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              >
                north_east
              </span>
            </button>
          ))}
        </section>
      )}

      {/* Conversation Thread */}
      {turns.length > 0 && (
        <section className="flex flex-col gap-gutter-lg">
          {turns.map((turn) => (
            <div key={turn.id} className="flex flex-col gap-gutter-sm">
              <div className="self-end max-w-2xl px-gutter-md py-gutter-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-body-sm">
                {turn.question}
              </div>

              <article className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-xs">
                  <span className="font-title text-title-sm text-light-primary dark:text-dark-primary">
                    {isEn ? 'Acharya Parashari Guidance' : 'आचार्य पाराशरी उत्तर'}
                  </span>
                  {turn.isOfflineFallback && (
                    <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Classical Offline Engine' : 'शास्त्रीय ऑफ़लाइन सारांश'}
                    </span>
                  )}
                </div>

                <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {turn.answer.directAnswerHi}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md text-body-sm">
                  {turn.answer.chartFactorsHi.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                        {isEn ? 'Key Chart Factors' : 'कुंडली आधार बिंदु'}
                      </span>
                      <ul className="list-disc pl-4 space-y-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {turn.answer.chartFactorsHi.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    {turn.answer.timingGuidanceHi && (
                      <div>
                        <span className="text-label-sm text-light-tertiary dark:text-dark-tertiary uppercase block mb-0.5">
                          {isEn ? 'Timing Window' : 'काल एवं दशा संकेत'}
                        </span>
                        <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {turn.answer.timingGuidanceHi}
                        </p>
                      </div>
                    )}
                    {turn.answer.practicalUpayaHi.length > 0 && (
                      <div>
                        <span className="text-label-sm text-light-primary dark:text-dark-primary uppercase block mb-0.5">
                          {isEn ? 'Practical Upaya' : 'व्यावहारिक साधना व उपाय'}
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {turn.answer.practicalUpayaHi.map((u, i) => (
                            <li key={i}>{u}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {turn.answer.followUpSuggestionsHi.length > 0 && (
                  <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap gap-gutter-xs">
                    {turn.answer.followUpSuggestionsHi.map((sug, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => askAcharya(sug)}
                        disabled={loading}
                        className="px-gutter-sm py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-label-sm text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            </div>
          ))}
        </section>
      )}

      {/* Question Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askAcharya(question);
        }}
        className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-md flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            isEn
              ? 'Ask about career, marriage, finances, Dasha timing, or remedies…'
              : 'करियर, विवाह, धन, दशा अवधि या उपाय से जुड़ा अपना प्रश्न पूछें…'
          }
          className="flex-1 px-gutter-md py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-md text-light-on-surface dark:text-dark-on-surface"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < 3}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-md hover:opacity-95 disabled:opacity-50 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {loading ? 'hourglass_top' : 'send'}
          </span>
          <span>
            {loading
              ? isEn ? 'Consulting…' : 'विश्लेषण…'
              : isEn ? 'Ask Acharya' : 'आचार्य से पूछें'}
          </span>
        </button>
      </form>
    </div>
  );
};
