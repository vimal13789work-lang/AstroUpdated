import React, { useMemo, useState } from 'react';
import type { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import { emitLocalMutation } from '../../lib/cloudSyncService';

interface LearnFromChartViewProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

interface ChartLesson {
  id: string;
  stageLabelHi: string;
  stageLabelEn: string;
  titleHi: string;
  titleEn: string;
  yourDataHi: string;
  yourDataEn: string;
  conceptHi: string;
  conceptEn: string;
  questionHi: string;
  questionEn: string;
  optionsHi: string[];
  optionsEn: string[];
  correctIndex: number;
  explanationHi: string;
  explanationEn: string;
}

const STORAGE_LEARN_MASTERED_KEY = 'astropi_learn_mastered_v1';

function loadMasteredLessons(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_LEARN_MASTERED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const LearnFromChartView: React.FC<LearnFromChartViewProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { kundali, dasha, ashtakavargaReport } = useUserProfile();

  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [masteredIds, setMasteredIds] = useState<string[]>(() => loadMasteredLessons());

  const lessons: ChartLesson[] = useMemo(() => {
    const moon = kundali.planets.find((p) => p.key === 'moon') ?? kundali.planets[0];
    const strongestHouse = ashtakavargaReport.topThreeHouses[0] ?? ashtakavargaReport.houses[0];
    const secondHouse = ashtakavargaReport.topThreeHouses[1] ?? ashtakavargaReport.houses[1];
    const thirdHouse = ashtakavargaReport.topThreeHouses[2] ?? ashtakavargaReport.houses[2];

    const vargottamaPlanets = kundali.planets.filter(
      (p) => p.rashiIndex === p.navamshaRashiIndex
    );
    const samplePlanet = vargottamaPlanets[0] ?? kundali.planets[0];

    const lagnaLordPlanet =
      kundali.planets.find(
        (p) =>
          kundali.avakahada.lagnaLordHi.includes(p.nameHi) ||
          (kundali.avakahada.lagnaLordHi === 'बृहस्पति' && p.key === 'jupiter') ||
          (kundali.avakahada.lagnaLordHi === 'मंगल' && p.key === 'mars') ||
          (kundali.avakahada.lagnaLordHi === 'बुध' && p.key === 'mercury') ||
          (kundali.avakahada.lagnaLordHi === 'शुक्र' && p.key === 'venus') ||
          (kundali.avakahada.lagnaLordHi === 'शनि' && p.key === 'saturn') ||
          (kundali.avakahada.lagnaLordHi === 'सूर्य' && p.key === 'sun') ||
          (kundali.avakahada.lagnaLordHi === 'चन्द्र' && p.key === 'moon')
      ) ?? kundali.planets[0];

    const lagnaHouseChoiceA = lagnaLordPlanet.house;
    const lagnaHouseChoiceB = ((lagnaLordPlanet.house + 2) % 12) + 1;
    const lagnaHouseChoiceC = ((lagnaLordPlanet.house + 5) % 12) + 1;
    const lagnaHouseChoiceD = ((lagnaLordPlanet.house + 8) % 12) + 1;

    const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
    const nakLimb = panchang.limbs.find((l) => l.key === 'nakshatra');

    const mahaPlanet = dasha.activeMahadasha.planet.nameHi;
    const antarPlanet = dasha.activeAntardasha.planet.nameHi;
    const otherPlanets = ['सूर्य', 'चन्द्र', 'बुध', 'बृहस्पति', 'शुक्र', 'शनि'].filter(
      (n) => n !== mahaPlanet
    );

    const nakLordsPool = ['केतु', 'शुक्र', 'सूर्य', 'चन्द्र', 'मंगल', 'राहु', 'बृहस्पति', 'शनि', 'बुध'].filter(
      (n) => n !== moon.nakshatraLordHi
    );

    return [
      {
        id: 'lesson-lagna',
        stageLabelHi: 'अध्याय १ · लग्न व लग्नेश',
        stageLabelEn: 'Module 1 · Lagna & Ascendant Lord',
        titleHi: 'कुंडली का केंद्र बिंदु: लग्न भाव (प्रथम भाव)',
        titleEn: 'Your Chart Anchor: Lagna (1st House)',
        yourDataHi: `${kundali.lagnaRashiNameHi} लग्न (${kundali.avakahada.lagnaDegreeFormatted}) · लग्नेश: ${kundali.avakahada.lagnaLordHi} (${lagnaLordPlanet.house}वें भाव में)`,
        yourDataEn: `${kundali.lagnaRashiNameHi} Lagna (${kundali.avakahada.lagnaDegreeFormatted}) · Lord: ${kundali.avakahada.lagnaLordHi} (in House ${lagnaLordPlanet.house})`,
        conceptHi:
          'लग्न वह राशि है जो आपके जन्म के समय पूर्वी क्षितिज पर उदय हो रही थी। पूरी कुंडली के १२ भाव लग्न से ही गिने जाते हैं। लग्न का स्वामी ग्रह (लग्नेश) जिस भाव में बैठता है, जीवन की मुख्य दिशा और ऊर्जा स्वाभाविक रूप से उसी क्षेत्र में केंद्रित होती है।',
        conceptEn:
          'Lagna is the zodiac sign rising on the eastern horizon at your birth minute. All 12 houses are numbered from it, and the house occupied by your Lagna Lord shows where your core life energy naturally expresses.',
        questionHi: `आपकी जन्म कुंडली में लग्नेश (${lagnaLordPlanet.nameHi}) किस भाव में विराजमान हैं?`,
        questionEn: `In your birth chart, which house does your Lagna Lord (${lagnaLordPlanet.nameHi}) occupy?`,
        optionsHi: [
          `${lagnaHouseChoiceB}वाँ भाव`,
          `${lagnaHouseChoiceA}वाँ भाव`,
          `${lagnaHouseChoiceC}वाँ भाव`,
          `${lagnaHouseChoiceD}वाँ भाव`,
        ],
        optionsEn: [
          `House ${lagnaHouseChoiceB}`,
          `House ${lagnaHouseChoiceA}`,
          `House ${lagnaHouseChoiceC}`,
          `House ${lagnaHouseChoiceD}`,
        ],
        correctIndex: 1,
        explanationHi: `आपका लग्न ${kundali.lagnaRashiNameHi} है जिसके स्वामी ${lagnaLordPlanet.nameHi} आपकी D1 कुंडली के ${lagnaLordPlanet.house}वें भाव (${lagnaLordPlanet.rashiNameHi}) में स्थित हैं।`,
        explanationEn: `Your ascendant is ${kundali.lagnaRashiNameHi}, and its lord ${lagnaLordPlanet.nameHi} sits in House ${lagnaLordPlanet.house} (${lagnaLordPlanet.rashiNameHi}).`,
      },
      {
        id: 'lesson-nakshatra',
        stageLabelHi: 'अध्याय २ · जन्म नक्षत्र व मन',
        stageLabelEn: 'Module 2 · Janma Nakshatra & Mind',
        titleHi: 'चन्द्रमा, नक्षत्र और २७ नक्षत्रों का स्वामित्व',
        titleEn: 'Moon Sign, Nakshatra & Pada',
        yourDataHi: `जन्म राशि: ${kundali.avakahada.janmaRashiHi} · जन्म नक्षत्र: ${kundali.avakahada.janmaNakshatraHi} (पाद ${kundali.avakahada.janmaPada}) · स्वामी: ${moon.nakshatraLordHi}`,
        yourDataEn: `Janma Rashi: ${kundali.avakahada.janmaRashiHi} · Nakshatra: ${kundali.avakahada.janmaNakshatraHi} (Pada ${kundali.avakahada.janmaPada}) · Lord: ${moon.nakshatraLordHi}`,
        conceptHi:
          'वैदिक ज्योतिष में प्रत्येक राशि ३०° की होती है, जबकि एक नक्षत्र १३°२०′ का होता है (प्रत्येक में ३°२०′ के ४ पाद)। जन्म के समय चन्द्रमा जिस नक्षत्र में हो, उसी के स्वामी ग्रह से आपकी विंशोत्तरी महादशा की शुरुआत होती है।',
        conceptEn:
          'Each Rashi spans 30°, while each of the 27 Nakshatras spans 13°20′ (divided into four 3°20′ Padas). The planetary ruler of your birth Moon Nakshatra sets the very first Mahadasha of your Vimshottari timeline.',
        questionHi: `आपके जन्म नक्षत्र (${kundali.avakahada.janmaNakshatraHi}) के स्वामी ग्रह कौन हैं?`,
        questionEn: `Which planet rules your Janma Nakshatra (${kundali.avakahada.janmaNakshatraHi})?`,
        optionsHi: [
          moon.nakshatraLordHi,
          nakLordsPool[0],
          nakLordsPool[1],
          nakLordsPool[2],
        ],
        optionsEn: [
          moon.nakshatraLordHi,
          nakLordsPool[0],
          nakLordsPool[1],
          nakLordsPool[2],
        ],
        correctIndex: 0,
        explanationHi: `${kundali.avakahada.janmaNakshatraHi} नक्षत्र के स्वामी ${moon.nakshatraLordHi} हैं और आप इसके पाद ${kundali.avakahada.janmaPada} में जन्मे हैं।`,
        explanationEn: `${kundali.avakahada.janmaNakshatraHi} is ruled by ${moon.nakshatraLordHi}, and your natal Moon is placed in Pada ${kundali.avakahada.janmaPada}.`,
      },
      {
        id: 'lesson-d9',
        stageLabelHi: 'अध्याय ३ · D9 नवांश व वर्गोत्तम',
        stageLabelEn: 'Module 3 · D9 Navamsha & Vargottama',
        titleHi: 'नवांश कुंडली (D9) से ग्रह की वास्तविक परिपक्वता',
        titleEn: 'Reading Navamsha (D9) & Vargottama Dignity',
        yourDataHi:
          vargottamaPlanets.length > 0
            ? `वर्गोत्तम ग्रह: ${vargottamaPlanets.map((p) => p.nameHi).join(', ')} (D1 व D9 दोनों में समान राशि)`
            : `${samplePlanet.nameHi}: D1 में ${samplePlanet.rashiNameHi} → D9 में ${samplePlanet.navamshaRashiNameHi}`,
        yourDataEn:
          vargottamaPlanets.length > 0
            ? `Vargottama: ${vargottamaPlanets.map((p) => p.nameHi).join(', ')} (same sign in D1 & D9)`
            : `${samplePlanet.nameHi}: D1 ${samplePlanet.rashiNameHi} → D9 ${samplePlanet.navamshaRashiNameHi}`,
        conceptHi:
          'एक राशि के ९वें भाग (३°२०′) को नवांश (D9) कहते हैं। यदि कोई ग्रह जन्म कुंडली (D1) और नवांश (D9) दोनों में एक ही राशि में हो, तो उसे "वर्गोत्तम" कहा जाता है — ऐसा ग्रह समय के साथ अत्यंत स्थिर और परिपक्व फल देता है।',
        conceptEn:
          'Navamsha (D9) divides each 30° sign into nine 3°20′ parts. When a planet occupies the exact same sign in both D1 and D9, it is called Vargottama — signifying enduring strength and maturity.',
        questionHi: `आपकी कुंडली में ${samplePlanet.nameHi} ग्रह D9 नवांश में किस राशि में स्थित हैं?`,
        questionEn: `In your chart, which sign does ${samplePlanet.nameHi} occupy in the D9 Navamsha?`,
        optionsHi: [
          samplePlanet.navamshaRashiNameHi === 'मेष' ? 'वृषभ' : 'मेष',
          samplePlanet.navamshaRashiNameHi === 'सिंह' ? 'कन्या' : 'सिंह',
          samplePlanet.navamshaRashiNameHi,
          samplePlanet.navamshaRashiNameHi === 'कुम्भ' ? 'मकर' : 'कुम्भ',
        ],
        optionsEn: [
          samplePlanet.navamshaRashiNameHi === 'मेष' ? 'वृषभ' : 'मेष',
          samplePlanet.navamshaRashiNameHi === 'सिंह' ? 'कन्या' : 'सिंह',
          samplePlanet.navamshaRashiNameHi,
          samplePlanet.navamshaRashiNameHi === 'कुम्भ' ? 'मकर' : 'कुम्भ',
        ],
        correctIndex: 2,
        explanationHi: `${samplePlanet.nameHi} D1 में ${samplePlanet.rashiNameHi} और D9 नवांश में ${samplePlanet.navamshaRashiNameHi} में हैं${
          samplePlanet.rashiIndex === samplePlanet.navamshaRashiIndex
            ? ' — अतः यह वर्गोत्तम ग्रह है!'
            : '।'
        }`,
        explanationEn: `${samplePlanet.nameHi} sits in ${samplePlanet.rashiNameHi} (D1) and ${samplePlanet.navamshaRashiNameHi} (D9)${
          samplePlanet.rashiIndex === samplePlanet.navamshaRashiIndex ? ' — making it Vargottama!' : '.'
        }`,
      },
      {
        id: 'lesson-ashtakavarga',
        stageLabelHi: 'अध्याय ४ · सर्वाष्टकवर्ग बिंदु',
        stageLabelEn: 'Module 4 · Sarvashtakavarga Bindus',
        titleHi: '३३७ बिंदुओं से भावों का संख्यिक बल समझना',
        titleEn: 'Measuring House Strength via 337 Bindus',
        yourDataHi: `सर्वाधिक सबल भाव: ${strongestHouse.houseNumber}वाँ भाव (${strongestHouse.savBindus} बिंदु) · कुल योग: ${ashtakavargaReport.totalSavBindus}`,
        yourDataEn: `Strongest House: House ${strongestHouse.houseNumber} (${strongestHouse.savBindus} bindus) · Total: ${ashtakavargaReport.totalSavBindus}`,
        conceptHi:
          'पाराशरी सर्वाष्टकवर्ग में सभी १२ भावों के कुल बिंदु सदैव ३३७ होते हैं (औसत ~२८ बिंदु प्रति भाव)। जिस भाव में ३० या उससे अधिक बिंदु हों, वह भाव गोचर में भी स्वाभाविक रूप से सहारा और परिणाम देता है।',
        conceptEn:
          'In Parashari Sarvashtakavarga, all 12 houses always sum to 337 bindus (~28 average per house). Houses scoring 30+ bindus naturally deliver stronger support during planetary transits.',
        questionHi: `आपकी कुंडली के किस भाव में सर्वाधिक ${strongestHouse.savBindus} सर्वाष्टकवर्ग बिंदु हैं?`,
        questionEn: `Which house in your chart holds the highest Sarvashtakavarga score (${strongestHouse.savBindus} bindus)?`,
        optionsHi: [
          `${strongestHouse.houseNumber}वाँ भाव (${strongestHouse.rashiNameHi})`,
          `${secondHouse.houseNumber === strongestHouse.houseNumber ? ((strongestHouse.houseNumber + 2) % 12) + 1 : secondHouse.houseNumber}वाँ भाव`,
          `${thirdHouse.houseNumber === strongestHouse.houseNumber ? ((strongestHouse.houseNumber + 5) % 12) + 1 : thirdHouse.houseNumber}वाँ भाव`,
          `${((strongestHouse.houseNumber + 7) % 12) + 1}वाँ भाव`,
        ],
        optionsEn: [
          `House ${strongestHouse.houseNumber} (${strongestHouse.rashiNameHi})`,
          `House ${secondHouse.houseNumber === strongestHouse.houseNumber ? ((strongestHouse.houseNumber + 2) % 12) + 1 : secondHouse.houseNumber}`,
          `House ${thirdHouse.houseNumber === strongestHouse.houseNumber ? ((strongestHouse.houseNumber + 5) % 12) + 1 : thirdHouse.houseNumber}`,
          `House ${((strongestHouse.houseNumber + 7) % 12) + 1}`,
        ],
        correctIndex: 0,
        explanationHi: `आपका ${strongestHouse.houseNumber}वाँ भाव (${strongestHouse.titleHi}) ${strongestHouse.savBindus} बिंदुओं के साथ सर्वाधिक सबल है।`,
        explanationEn: `Your House ${strongestHouse.houseNumber} (${strongestHouse.titleHi}) leads with ${strongestHouse.savBindus} SAV bindus.`,
      },
      {
        id: 'lesson-dasha-panchang',
        stageLabelHi: 'अध्याय ५ · दशा व दैनिक पंचांग',
        stageLabelEn: 'Module 5 · Dasha × Daily Panchang',
        titleHi: 'दीर्घकालीन महादशा और आज के पंचांग का संगम',
        titleEn: 'Connecting Long-Term Dasha with Today’s Panchang',
        yourDataHi: `सक्रिय दशा: ${mahaPlanet}–${antarPlanet} · आज का पंचांग: ${tithiLimb?.nameHi} · ${nakLimb?.nameHi}`,
        yourDataEn: `Active Dasha: ${mahaPlanet}–${antarPlanet} · Today: ${tithiLimb?.nameHi} · ${nakLimb?.nameHi}`,
        conceptHi:
          'विंशोत्तरी महादशा जीवन के वर्षों का मुख्य विषय तय करती है, जबकि दैनिक पंचांग (तिथि, वार, नक्षत्र) बताता है कि आज के दिन उस विषय पर कैसे कर्म किया जाए — जैसे पंचांग मौसम है और दशा ऋतु।',
        conceptEn:
          'Vimshottari Mahadasha sets the multi-year chapter of focus, while today’s Panchang (Tithi, Vara, Nakshatra) acts like daily weather — guiding how to pace your actions today.',
        questionHi: `इस समय आपकी जन्म कुंडली में किस ग्रह की महादशा चल रही है?`,
        questionEn: `Which planet’s Mahadasha is currently active in your chart?`,
        optionsHi: [
          otherPlanets[0],
          otherPlanets[1],
          otherPlanets[2],
          mahaPlanet,
        ],
        optionsEn: [
          otherPlanets[0],
          otherPlanets[1],
          otherPlanets[2],
          mahaPlanet,
        ],
        correctIndex: 3,
        explanationHi: `इस समय आपकी ${mahaPlanet} महादशा में ${antarPlanet} अन्तर्दशा सक्रिय है (${dasha.activeAntardasha.startStrHi} से ${dasha.activeAntardasha.endStrHi})।`,
        explanationEn: `You are currently in ${mahaPlanet} Mahadasha and ${antarPlanet} Antardasha (${dasha.activeAntardasha.startStrHi} to ${dasha.activeAntardasha.endStrHi}).`,
      },
    ];
  }, [kundali, ashtakavargaReport, dasha, panchang]);

  const activeLesson = lessons[activeLessonIdx] ?? lessons[0];
  const chosenOption = selectedAnswers[activeLesson.id];
  const isAnswered = typeof chosenOption === 'number';
  const isCorrect = isAnswered && chosenOption === activeLesson.correctIndex;

  const handleSelectOption = (idx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [activeLesson.id]: idx }));
    if (idx === activeLesson.correctIndex && !masteredIds.includes(activeLesson.id)) {
      const next = [...masteredIds, activeLesson.id];
      setMasteredIds(next);
      try {
        localStorage.setItem(STORAGE_LEARN_MASTERED_KEY, JSON.stringify(next));
        emitLocalMutation();
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Progress */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface text-balance">
              {pickLang(
                languageMode,
                'स्व-कुंडली शिक्षण पाठशाला — अपनी कुंडली से ज्योतिष सीखें',
                'Learn Jyotish from Your Own Chart'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
              {pickLang(
                languageMode,
                'किताबी सिद्धांतों के बजाय आपकी अपनी सक्रिय जन्म कुंडली, अष्टकवर्ग और दशा के वास्तविक उदाहरणों से संक्षिप्त पाठ व अभ्यास प्रश्न।',
                'Master core Vedic astrology concepts through bite-sized lessons and live quiz questions generated directly from your active chart.'
              )}
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums font-semibold text-indigo-700 dark:text-indigo-300 shrink-0">
            {pickLang(languageMode, 'पूर्ण अध्याय:', 'Mastered:')}{' '}
            {masteredIds.filter((id) => lessons.some((l) => l.id === id)).length}/{lessons.length}
          </div>
        </div>

        {/* Module Stepper Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          {lessons.map((l, idx) => {
            const active = idx === activeLessonIdx;
            const mastered = masteredIds.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => setActiveLessonIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : mastered
                    ? 'border border-emerald-400/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                    : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {idx + 1}. {isEn ? l.stageLabelEn.split('·')[1]?.trim() ?? l.stageLabelEn : l.stageLabelHi.split('·')[1]?.trim() ?? l.stageLabelHi}
                {mastered ? ' ✓' : ''}
              </button>
            );
          })}
        </div>
      </section>

      {/* Two-Zone Sandbox: Concept + Personal Chart Reference | Interactive Quiz */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Concept Stage */}
        <section className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {isEn ? activeLesson.stageLabelEn : activeLesson.stageLabelHi}
            </span>
            <h3 className="text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? activeLesson.titleEn : activeLesson.titleHi}
            </h3>
          </div>

          <div className="p-3.5 rounded-lg border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25 flex flex-col gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              {pickLang(languageMode, 'आपकी कुंडली का वास्तविक मान', 'Your Live Chart Coordinate')}
            </span>
            <span className="text-xs sm:text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
              {isEn ? activeLesson.yourDataEn : activeLesson.yourDataHi}
            </span>
          </div>

          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {isEn ? activeLesson.conceptEn : activeLesson.conceptHi}
          </p>

          <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            <button
              type="button"
              disabled={activeLessonIdx === 0}
              onClick={() => setActiveLessonIdx((i) => Math.max(0, i - 1))}
              className="px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold disabled:opacity-40"
            >
              {pickLang(languageMode, 'पिछला अध्याय', 'Previous')}
            </button>
            <button
              type="button"
              disabled={activeLessonIdx === lessons.length - 1}
              onClick={() => setActiveLessonIdx((i) => Math.min(lessons.length - 1, i + 1))}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
            >
              {pickLang(languageMode, 'अगला अध्याय', 'Next Module')}
            </button>
          </div>
        </section>

        {/* Interactive Chart Quiz */}
        <section className="lg:col-span-6 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2.5">
            <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
              {pickLang(languageMode, 'स्व-कुंडली अभ्यास प्रश्न', 'Live Chart Check')}
            </h3>
            <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeLessonIdx + 1} / {lessons.length}
            </span>
          </div>

          <p className="text-sm sm:text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? activeLesson.questionEn : activeLesson.questionHi}
          </p>

          <div className="flex flex-col gap-2">
            {(isEn ? activeLesson.optionsEn : activeLesson.optionsHi).map((opt, idx) => {
              const selected = chosenOption === idx;
              const correct = idx === activeLesson.correctIndex;
              let btnStyle =
                'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface hover:border-indigo-400';

              if (isAnswered) {
                if (correct) {
                  btnStyle =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 font-semibold';
                } else if (selected) {
                  btnStyle =
                    'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectOption(idx)}
                  className={`px-4 py-2.5 rounded-lg border text-left text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {isAnswered && correct && (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {pickLang(languageMode, 'सही उत्तर', 'Correct')}
                    </span>
                  )}
                  {isAnswered && selected && !correct && (
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {pickLang(languageMode, 'पुनः देखें', 'Try again')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div
              className={`p-3.5 rounded-lg border text-xs sm:text-sm leading-relaxed ${
                isCorrect
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : 'border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
              }`}
            >
              <div className="font-semibold mb-1">
                {isCorrect
                  ? pickLang(languageMode, 'उत्कृष्ट! सही विश्लेषण।', 'Well done — spot on!')
                  : pickLang(languageMode, 'स्पष्टीकरण:', 'Explanation:')}
              </div>
              <p>{isEn ? activeLesson.explanationEn : activeLesson.explanationHi}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
