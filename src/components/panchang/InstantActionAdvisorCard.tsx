import React, { useMemo } from 'react';
import {
  PanchangData,
  QualityLevel,
  formatTimeShortHi,
  inspectMomentOfDay,
  resolveActiveHora,
} from '../../lib/vedicPanchang';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface InstantActionAdvisorCardProps {
  panchang: PanchangData;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onExploreMuhurat?: () => void;
}

type ActionVerdict = 'favorable' | 'caution' | 'avoid';

interface ActivityAdvice {
  id: string;
  icon: string;
  titleHi: string;
  titleEn: string;
  verdict: ActionVerdict;
  verdictHi: string;
  verdictEn: string;
  reasonHi: string;
  reasonEn: string;
  actionTipHi: string;
  actionTipEn: string;
}

function getVerdictLabels(verdict: ActionVerdict): { hi: string; en: string } {
  if (verdict === 'favorable') return { hi: 'अनुकूल', en: 'Favorable' };
  if (verdict === 'caution') return { hi: 'सावधानी', en: 'Caution' };
  return { hi: 'टालें', en: 'Avoid' };
}

export const InstantActionAdvisorCard: React.FC<InstantActionAdvisorCardProps> = ({
  panchang,
  nowMinutes,
  languageMode,
  onExploreMuhurat,
}) => {
  const isEn = languageMode === 'en';

  const moment = useMemo(
    () => inspectMomentOfDay(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const horaState = useMemo(
    () => resolveActiveHora(panchang, nowMinutes),
    [panchang, nowMinutes]
  );

  const activeRahu = useMemo(
    () => panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal' && nowMinutes >= w.startMinutes && nowMinutes < w.endMinutes),
    [panchang.ashubhKaals, nowMinutes]
  );

  const activeAbhijit = useMemo(
    () => panchang.shubhMuhurats.find((w) => w.id === 'abhijit' && nowMinutes >= w.startMinutes && nowMinutes < w.endMinutes),
    [panchang.shubhMuhurats, nowMinutes]
  );

  const isRahuActive = Boolean(activeRahu);
  const chog = moment.activeChoghadiya;
  const isChogGood = chog?.quality === 'ati-shubh' || chog?.quality === 'shubh';
  const isChogBad = chog?.quality === 'ashubh';
  const horaPlanet = horaState.activeHora.planetKey;

  // Next Upcoming Auspicious Window
  const nextBestWindow = useMemo(() => {
    // Check if right now is auspicious
    if (activeAbhijit) return { labelHi: 'अभिजीत मुहूर्त अभी चालू है!', timeHi: `${formatTimeShortHi(activeAbhijit.startMinutes)} - ${formatTimeShortHi(activeAbhijit.endMinutes)}`, isNow: true };
    if (!isRahuActive && isChogGood) return { labelHi: `शुभ चौघड़िया (${chog?.nameHi}) अभी चालू है`, timeHi: `${formatTimeShortHi(chog?.startMinutes ?? 0)} - ${formatTimeShortHi(chog?.endMinutes ?? 0)}`, isNow: true };

    // Search upcoming windows today
    const upcoming = [...panchang.shubhMuhurats, ...panchang.dayChoghadiya, ...panchang.nightChoghadiya]
      .filter((w) => (w.quality === 'ati-shubh' || w.quality === 'shubh') && w.startMinutes > nowMinutes)
      .sort((a, b) => a.startMinutes - b.startMinutes)[0];

    if (upcoming) {
      return {
        labelHi: `${upcoming.nameHi} (${upcoming.qualityLabelHi})`,
        timeHi: `${formatTimeShortHi(upcoming.startMinutes)} - ${formatTimeShortHi(upcoming.endMinutes)}`,
        isNow: false,
      };
    }

    return null;
  }, [activeAbhijit, isRahuActive, isChogGood, chog, panchang.shubhMuhurats, panchang.dayChoghadiya, panchang.nightChoghadiya, nowMinutes]);

  const activities: ActivityAdvice[] = useMemo(() => {
    // 1. Travel (Yatra)
    let yatraVerdict: ActionVerdict = 'favorable';
    let yatraReasonHi = 'वर्तमान समय सामान्य यात्रा के लिए अनुकूल है।';
    let yatraTipHi = `दिशा शूल ${panchang.dishaShoolHi} में है। यदि उसी दिशा जाना हो तो ${panchang.dishaShoolRemedyHi}।`;

    if (isRahuActive) {
      yatraVerdict = 'avoid';
      yatraReasonHi = `राहुकाल (${formatTimeShortHi(activeRahu?.startMinutes ?? 0)} - ${formatTimeShortHi(activeRahu?.endMinutes ?? 0)}) सक्रिय है। नई यात्रा प्रारंभ न करें।`;
    } else if (isChogBad) {
      yatraVerdict = 'caution';
      yatraReasonHi = `${chog?.nameHi} चौघड़िया चल रहा है। यात्रा में विलंब या व्यवधान सम्भव है।`;
    } else if (activeAbhijit) {
      yatraVerdict = 'favorable';
      yatraReasonHi = 'अभिजीत मुहूर्त सक्रिय है — सभी दिशाओं में विजय व मंगलकारी प्रस्थान।';
    }

    // 2. Business & Contracts (Vyapar & Contracts)
    let vyaparVerdict: ActionVerdict = 'favorable';
    let vyaparReasonHi = `${chog?.nameHi ?? 'शुभ'} समय व्यापारिक सौदों व पत्र-व्यवहार हेतु उत्तम है।`;
    let vyaparTipHi = 'महत्वपूर्ण निर्णय लेते समय अपने ईष्ट देव का स्मरण करें।';

    if (isRahuActive) {
      vyaparVerdict = 'avoid';
      vyaparReasonHi = 'राहुकाल में नया अनुबंध, चेक हस्ताक्षर या बड़ा वित्तीय लेन-देन टालें।';
      vyaparTipHi = 'राहुकाल समाप्ति के बाद ही औपचारिक हस्ताक्षर करें।';
    } else if (isChogBad) {
      vyaparVerdict = 'caution';
      vyaparReasonHi = `${chog?.nameHi} काल में सौदों में गलतफहमी या नुकसान का जोखिम रहता है।`;
      vyaparTipHi = 'कागजात की दोहरी जांच करें या अगला शुभ काल प्रतीक्षा करें।';
    } else if (horaPlanet === 'jupiter' || horaPlanet === 'mercury') {
      vyaparVerdict = 'favorable';
      vyaparReasonHi = `${horaState.activeHora.nameHi} व्यापारिक बुद्धि व दीर्घकालिक लाभ को बढ़ाता है।`;
      vyaparTipHi = 'निवेश, नई साझेदारी और संवाद के लिए सर्वोत्तम समय।';
    }

    // 3. Purchase: Gold, Ornaments, Vehicles (Kharidari)
    let purchaseVerdict: ActionVerdict = 'favorable';
    let purchaseReasonHi = 'क्रय-विक्रय व आभूषण चयन के लिए समय उपयुक्त है।';
    let purchaseTipHi = 'शुभ चौघड़िया में खरीदे गए आभूषण व वाहन स्थायित्व देते हैं।';

    if (isRahuActive || isChogBad) {
      purchaseVerdict = 'avoid';
      purchaseReasonHi = isRahuActive
        ? 'राहुकाल में नई धातु या वाहन की डिलीवरी लेना वर्जित माना गया है।'
        : `${chog?.nameHi} चौघड़िया में खरीदारी से बचें।`;
      purchaseTipHi = 'वाहन अथवा आभूषण की डिलीवरी शुभ मुहूर्त या अभिजित में ही लें।';
    } else if (activeAbhijit || chog?.id.includes('amrit') || chog?.id.includes('shubh')) {
      purchaseVerdict = 'favorable';
      purchaseReasonHi = `${activeAbhijit ? 'अभिजीत मुहूर्त' : chog?.nameHi} चल रहा है — स्वर्ण व वाहन क्रय अति-शुभ है।`;
      purchaseTipHi = 'श्री गणेश जी का नाम लेकर वाहन या आभूषण का पूजन करें।';
    }

    // 4. Sadhana & Pooja (Spiritual Practice)
    let sadhanaVerdict: ActionVerdict = 'favorable';
    let sadhanaReasonHi = 'ईश्वर स्मरण, नाम-जप व ध्यान हर क्षण कल्याणकारी है।';
    let sadhanaTipHi = 'विशेष सिद्धि व शांति के लिए गायत्री या महामृत्युंजय मंत्र जपें।';

    if (horaPlanet === 'sun' || horaPlanet === 'jupiter') {
      sadhanaVerdict = 'favorable';
      sadhanaReasonHi = `${horaState.activeHora.nameHi} में किया गया जप आत्मबल व ज्ञान में वृद्धि करता है।`;
    }

    // 5. Ceremonies & Auspicious Tasks (Manglik Karya)
    let manglikVerdict: ActionVerdict = 'favorable';
    let manglikReasonHi = 'गृह कार्य, प्रतिष्ठा व मांगलिक कार्यों हेतु अनुकूल वातावरण है।';
    let manglikTipHi = 'अभिजीत अथवा गुरु/शुक्र की होरा में कार्य प्रारंभ करें।';

    if (isRahuActive || isChogBad) {
      manglikVerdict = 'avoid';
      manglikReasonHi = 'राहुकाल अथवा अशुभ चौघड़िया में शुभ संस्कार या नींव पूजन न करें।';
      manglikTipHi = 'अगले शुभ मुहूर्त की प्रतीक्षा करें।';
    } else if (activeAbhijit) {
      manglikVerdict = 'favorable';
      manglikReasonHi = 'अभिजीत मुहूर्त समस्त दोषों का शमन कर सफलता प्रदान करता है।';
    }

    const yLabels = getVerdictLabels(yatraVerdict);
    const vLabels = getVerdictLabels(vyaparVerdict);
    const pLabels = getVerdictLabels(purchaseVerdict);
    const mLabels = getVerdictLabels(manglikVerdict);

    return [
      {
        id: 'yatra',
        icon: 'flight_takeoff',
        titleHi: 'यात्रा व प्रस्थान',
        titleEn: 'Travel & Departure',
        verdict: yatraVerdict,
        verdictHi: yLabels.hi,
        verdictEn: yLabels.en,
        reasonHi: yatraReasonHi,
        reasonEn: isRahuActive ? 'Rahu Kaal active. Avoid starting journeys.' : 'Time is acceptable for local journey.',
        actionTipHi: yatraTipHi,
        actionTipEn: `Disha Shool is ${panchang.dishaShoolHi}.`,
      },
      {
        id: 'vyapar',
        icon: 'business_center',
        titleHi: 'नया कार्य व अनुबंध',
        titleEn: 'Work & Agreements',
        verdict: vyaparVerdict,
        verdictHi: vyaparVerdict === 'favorable' ? 'शुभ' : vyaparVerdict === 'caution' ? 'मध्यम' : 'वर्जित',
        verdictEn: vyaparVerdict === 'favorable' ? 'Auspicious' : vyaparVerdict === 'caution' ? 'Moderate' : 'Avoid',
        reasonHi: vyaparReasonHi,
        reasonEn: isRahuActive ? 'Avoid signing contracts or major financial transfer in Rahu Kaal.' : 'Good window for transactions.',
        actionTipHi: vyaparTipHi,
        actionTipEn: 'Take second review or await benefic Hora.',
      },
      {
        id: 'kharidari',
        icon: 'shopping_bag',
        titleHi: 'सोना, आभूषण व वाहन',
        titleEn: 'Gold & Vehicle Buying',
        verdict: purchaseVerdict,
        verdictHi: pLabels.hi,
        verdictEn: pLabels.en,
        reasonHi: purchaseReasonHi,
        reasonEn: 'Delivery of luxury or precious goods.',
        actionTipHi: purchaseTipHi,
        actionTipEn: 'Perform quick prayer before receiving items.',
      },
      {
        id: 'sadhana',
        icon: 'self_improvement',
        titleHi: 'साधना, जप व ध्यान',
        titleEn: 'Sadhana & Meditation',
        verdict: sadhanaVerdict,
        verdictHi: 'कल्याणकारी',
        verdictEn: 'Beneficial',
        reasonHi: sadhanaReasonHi,
        reasonEn: 'Chanting and quiet mindfulness bring inner calm.',
        actionTipHi: sadhanaTipHi,
        actionTipEn: 'Ideal for 108 Japa or Stotra reading.',
      },
      {
        id: 'manglik',
        icon: 'celebration',
        titleHi: 'मांगलिक व गृह कार्य',
        titleEn: 'Auspicious Ceremonies',
        verdict: manglikVerdict,
        verdictHi: mLabels.hi === 'अनुकूल' ? 'उत्तम' : mLabels.hi,
        verdictEn: mLabels.en === 'Favorable' ? 'Optimal' : mLabels.en,
        reasonHi: manglikReasonHi,
        reasonEn: 'Home ceremonies or initiating important vows.',
        actionTipHi: manglikTipHi,
        actionTipEn: 'Avoid during Rahu Kaal window.',
      },
    ];
  }, [panchang, isRahuActive, activeRahu, isChogBad, chog, activeAbhijit, horaPlanet, horaState]);

  return (
    <div className="rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-4 md:p-5 shadow-sm space-y-4">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-light-primary/10 text-light-primary dark:text-dark-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              checklist
            </span>
          </span>
          <div>
            <h3 className="font-headline font-semibold text-sm md:text-base text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Instant Action Advisor' : 'तत्काल कार्य संस्तुति'}
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'What can you do right now based on current Muhurat & Kaal?'
                : 'वर्तमान मुहूर्त, चौघड़िया व राहुकाल अनुसार दैनिक कार्यों का निर्णय'}
            </p>
          </div>
        </div>

        {/* Next Best Window Pill */}
        {nextBestWindow && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-medium">
            <span className="material-symbols-outlined text-[16px] text-emerald-600 dark:text-emerald-400">
              stars
            </span>
            <span>
              {nextBestWindow.isNow ? 'वर्तमान शुभ काल:' : 'अगला शुभ काल:'}{' '}
              <strong className="font-bold">{nextBestWindow.labelHi}</strong> ({nextBestWindow.timeHi})
            </span>
          </div>
        )}
      </div>

      {/* Grid of 5 Activities */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {activities.map((act) => {
          const badgeStyle =
            act.verdict === 'favorable'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
              : act.verdict === 'caution'
              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30';

          return (
            <div
              key={act.id}
              className="rounded-xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-3.5 flex flex-col justify-between gap-2.5 transition-all hover:border-light-primary/40 dark:hover:border-dark-primary/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="w-7 h-7 rounded-md bg-light-surface-container dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface dark:text-dark-on-surface">
                    <span className="material-symbols-outlined text-[18px]">
                      {act.icon}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${badgeStyle}`}
                  >
                    {isEn ? act.verdictEn : act.verdictHi}
                  </span>
                </div>

                <h4 className="font-semibold text-xs md:text-sm text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? act.titleEn : act.titleHi}
                </h4>

                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-snug">
                  {isEn ? act.reasonEn : act.reasonHi}
                </p>
              </div>

              <div className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[10.5px] text-light-primary dark:text-dark-primary font-medium flex items-start gap-1">
                <span className="material-symbols-outlined text-[13px] shrink-0 mt-0.5">
                  info
                </span>
                <span className="line-clamp-2 leading-tight">
                  {isEn ? act.actionTipEn : act.actionTipHi}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
