/**
 * Interactive Engagement Insights Engine (100% Offline, Deterministic)
 * Powers:
 *  1. 6 Life-Topic Explorer ("Answer My Real Questions": Career, Money, Marriage, Health, Property, Foreign)
 *  2. 12-Month "Best Months vs. Caution Months" Opportunity Roadmap (real Dasha + Gochar + SAV)
 *  3. "Verify My Past" Life-Event Timeline Matcher (historical Dasha + Saturn/Jupiter transits)
 *  4. Personalized 30-Second Daily Morning Brief + 7-Day Weekday Remedy Planner
 *  5. 60-Second Chart Story Slides (5 punchy layman cards ready to read, listen, or export as PNG)
 */

import { appNow } from './cityTime';
import { dayBala, skyOfPlanets, taraNote } from './muhuratRules';
import { CityLocation } from '../data/indianCities';
import { AshtakavargaReport } from './ashtakavarga';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  evaluateGocharVedhaAndAshtakavarga,
  RASHI_LORD_KEY,
  SevenGrahaKey,
} from './advancedParashariEngine';
import { KundaliYogasReport } from './kundaliYogas';
import {
  buildMasterAstrologerConsultation,
  MasterAstrologerConsultation,
  ReadingTone,
} from './masterAstrologerReading';
import { computeVargaChart } from './vargaAndChalit';
import {
  calculateVedicKundali,
  KundaliData,
  KundaliDoshReport,
  PlanetKey,
} from './vedicKundali';
import {
  calculateVimshottariDasha,
  VimshottariResult,
} from './vimshottariDasha';

const RASHI_EN = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

const PLANET_EN: Record<PlanetKey, string> = {
  sun: 'Sun',
  moon: 'Moon',
  mars: 'Mars',
  mercury: 'Mercury',
  jupiter: 'Jupiter',
  venus: 'Venus',
  saturn: 'Saturn',
  rahu: 'Rahu',
  ketu: 'Ketu',
};

const PLANET_HI: Record<PlanetKey, string> = {
  sun: 'सूर्य',
  moon: 'चन्द्र',
  mars: 'मंगल',
  mercury: 'बुध',
  jupiter: 'बृहस्पति',
  venus: 'शुक्र',
  saturn: 'शनि',
  rahu: 'राहु',
  ketu: 'केतु',
};

const MONTH_SHORT_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_SHORT_HI = [
  'जन', 'फर', 'मार्च', 'अप्रै', 'मई', 'जून',
  'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस',
];

function houseFrom(baseRashi: number, targetRashi: number): number {
  return ((targetRashi - baseRashi + 12) % 12) + 1;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

// ============================================================================
// 1. LIFE-TOPIC EXPLORER (6 EVERYDAY LIFE QUESTIONS)
// ============================================================================

export type LifeTopicId =
  | 'career'
  | 'money'
  | 'marriage'
  | 'health'
  | 'property'
  | 'foreign';

export interface LifeTopicInsight {
  id: LifeTopicId;
  titleEn: string;
  titleHi: string;
  questionEn: string;
  questionHi: string;
  score: number; // 0..100
  tone: ReadingTone;
  verdictLabelEn: string;
  verdictLabelHi: string;
  keyFactorsEn: string;
  keyFactorsHi: string;
  plainAnswerEn: string;
  plainAnswerHi: string;
  actionStepEn: string;
  actionStepHi: string;
  precautionEn: string;
  precautionHi: string;
}

export function buildLifeTopicExplorer(params: {
  kundali: KundaliData;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
  dasha: VimshottariResult;
}): LifeTopicInsight[] {
  const { kundali, doshReport, yogasReport, ashtakavargaReport, dasha } = params;
  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const d9 = computeVargaChart(kundali, 'D9');
  const d10 = computeVargaChart(kundali, 'D10');
  const d2 = computeVargaChart(kundali, 'D2');

  const savByHouse = (hNum: number): number => {
    return ashtakavargaReport.houses[hNum - 1]?.savBindus ?? 28;
  };

  const lordKeyOf = (hNum: number): SevenGrahaKey => {
    const h = kundali.houses[hNum - 1];
    return RASHI_LORD_KEY[h.rashiIndex] as SevenGrahaKey;
  };

  const planetByKey = (k: PlanetKey) => kundali.planets.find((p) => p.key === k)!;

  const activeMaha = dasha.activeMahadasha.planet.key as PlanetKey;
  const activeAntar = dasha.activeAntardasha.planet.key as PlanetKey;

  const scoreHouseCluster = (
    primaryHouse: number,
    secondaryHouse: number,
    karakaKey: SevenGrahaKey,
    vargaStrongCount: number
  ) => {
    const sav1 = savByHouse(primaryHouse);
    const sav2 = savByHouse(secondaryHouse);
    const lord1 = lordKeyOf(primaryHouse);
    const lord1Pos = planetByKey(lord1);
    const lord1Sb = shadbala.planets[lord1];
    const karakaSb = shadbala.planets[karakaKey];

    let score = 54;
    score += (sav1 - 28) * 1.4;
    score += (sav2 - 28) * 0.7;
    score += (lord1Sb.strengthRatio - 1) * 16;
    score += (karakaSb.strengthRatio - 1) * 10;

    if (lord1Pos.dignity === 'exalted' || lord1Pos.dignity === 'own') score += 9;
    if (lord1Pos.hasNeechaBhanga) score += 6;
    else if (lord1Pos.dignity === 'debilitated') score -= 11;
    if (lord1Pos.isCombust) score -= 5;
    if ([1, 4, 5, 7, 9, 10, 11].includes(lord1Pos.house)) score += 6;
    if ([6, 8, 12].includes(lord1Pos.house) && primaryHouse !== 6 && primaryHouse !== 12) {
      score -= 6;
    }
    if (activeMaha === lord1 || activeAntar === lord1 || activeAntar === karakaKey) {
      score += 5;
    }
    score += vargaStrongCount * 4;

    const finalScore = clamp(score, 32, 95);
    const tone: ReadingTone =
      finalScore >= 72 ? 'benefic' : finalScore >= 54 ? 'balanced' : 'malefic';
    return { finalScore, tone, sav1, sav2, lord1, lord1Pos, lord1Sb, karakaSb };
  };

  const verdictFor = (tone: ReadingTone) =>
    tone === 'benefic'
      ? { en: 'Strong Natural Support', hi: 'प्रबल शुभ सहयोग' }
      : tone === 'balanced'
        ? { en: 'Steady With Smart Effort', hi: 'संतुलित — सही रणनीति से उत्कर्ष' }
        : { en: 'Needs Conscious Safeguards', hi: 'धैर्य व सावधानी आवश्यक' };

  // 1. Career & Business (H10, H6, Saturn/Sun + D10)
  const d10Strong = d10.houses
    .flatMap((h) => h.planets)
    .filter((p) => p.dignity === 'exalted' || p.dignity === 'own').length;
  const career = scoreHouseCluster(10, 6, 'saturn', Math.min(2, d10Strong));
  const careerLordNameEn = PLANET_EN[career.lord1];
  const careerLordNameHi = PLANET_HI[career.lord1];
  const careerV = verdictFor(career.tone);

  // 2. Money & Savings (H2, H11, Jupiter + D2)
  const d2Benefics = d2.houses
    .flatMap((h) => h.planets)
    .filter((p) => ['jupiter', 'venus', 'mercury', 'moon'].includes(p.planet.key)).length;
  const money = scoreHouseCluster(2, 11, 'jupiter', d2Benefics >= 2 ? 1 : 0);
  const moneyLordNameEn = PLANET_EN[money.lord1];
  const moneyLordNameHi = PLANET_HI[money.lord1];
  const moneyV = verdictFor(money.tone);

  // 3. Marriage & Relationships (H7, H4, Venus + D9)
  const d9Strong = d9.vargottamaPlanets.length;
  const marriage = scoreHouseCluster(7, 4, 'venus', Math.min(2, d9Strong));
  const marriageLordNameEn = PLANET_EN[marriage.lord1];
  const marriageLordNameHi = PLANET_HI[marriage.lord1];
  const marriageV = verdictFor(marriage.tone);

  // 4. Health & Stress Resilience (H1, H6, Sun)
  const health = scoreHouseCluster(1, 6, 'sun', kundali.sadeSati.present ? -1 : 1);
  const lagnaLordNameEn = PLANET_EN[health.lord1];
  const lagnaLordNameHi = PLANET_HI[health.lord1];
  const healthV = verdictFor(health.tone);

  // 5. Property, Home & Vehicles (H4, H2, Mars)
  const property = scoreHouseCluster(4, 2, 'mars', savByHouse(4) >= 30 ? 1 : 0);
  const propLordNameEn = PLANET_EN[property.lord1];
  const propLordNameHi = PLANET_HI[property.lord1];
  const propV = verdictFor(property.tone);

  // 6. Foreign Travel, Relocation & Expansion (H12, H9, Jupiter)
  const foreign = scoreHouseCluster(12, 9, 'jupiter', planetByKey('rahu').house === 9 || planetByKey('rahu').house === 12 ? 2 : 0);
  const forLordNameEn = PLANET_EN[foreign.lord1];
  const forLordNameHi = PLANET_HI[foreign.lord1];
  const forV = verdictFor(foreign.tone);

  const yogakarakaEn = functional.yogakarakaKeys.map((k) => PLANET_EN[k]).join(', ');
  const yogakarakaHi = functional.yogakarakaKeys.map((k) => PLANET_HI[k]).join(', ');

  return [
    {
      id: 'career',
      titleEn: 'Career & Business',
      titleHi: 'करियर एवं व्यवसाय',
      questionEn: 'Where does my real growth come from — job, leadership, or business?',
      questionHi: 'मेरी असली तरक्की कहाँ से होगी — नौकरी, नेतृत्व या व्यवसाय?',
      score: career.finalScore,
      tone: career.tone,
      verdictLabelEn: careerV.en,
      verdictLabelHi: careerV.hi,
      keyFactorsEn: `10th Lord ${careerLordNameEn} in H${career.lord1Pos.house} · SAV ${career.sav1} · D10 Strong: ${d10Strong}`,
      keyFactorsHi: `कर्मेश ${careerLordNameHi} (${career.lord1Pos.house}वाँ भाव) · SAV ${career.sav1} · D10 बली ग्रह: ${d10Strong}`,
      plainAnswerEn: `Your work engine is governed by ${careerLordNameEn} sitting in House ${career.lord1Pos.house} with ${career.sav1} Ashtakavarga points. ${
        career.sav1 >= 30
          ? 'This is a high-traction career chart — visibility and authority come naturally when you take ownership.'
          : 'Your rise is steady and skill-driven rather than overnight; deep specialization beats frequent job-hopping.'
      } ${yogakarakaEn ? `Your star career booster is ${yogakarakaEn}.` : ''}`,
      plainAnswerHi: `आपके करियर की कमान कर्मेश ${careerLordNameHi} (${career.lord1Pos.house}वें भाव में, SAV ${career.sav1} बिंदु) के हाथ में है। ${
        career.sav1 >= 30
          ? 'यह कार्यक्षेत्र में मज़बूत पकड़ देने वाली स्थिति है — ज़िम्मेदारी लेने पर पद और पहचान तेज़ी से बढ़ती है।'
          : 'आपकी उन्नति अचानक नहीं बल्कि ठोस विशेषज्ञता और धैर्य से बनती है — बार-बार क्षेत्र बदलने के बजाय गहराई बढ़ाएँ।'
      } ${yogakarakaHi ? `लग्न का योगकारक ग्रह ${yogakarakaHi} करियर का विशेष सहायक है।` : ''}`,
      actionStepEn: `Build visible proof of work every quarter and align major career pitches with ${careerLordNameEn}’s weekday or supportive Antardashas.`,
      actionStepHi: `हर तिमाही अपने काम का ठोस प्रमाण सामने रखें और बड़े करियर फ़ैसले ${careerLordNameHi} की शुभ दशा व वार में लें।`,
      precautionEn:
        career.lord1Pos.dignity === 'debilitated' || career.lord1Pos.isCombust
          ? `Avoid quitting impulsively out of office ego or frustration; confirm written offers before moving.`
          : `Avoid scattering effort across too many side-ideas at once; finish one flagship milestone first.`,
      precautionHi:
        career.lord1Pos.dignity === 'debilitated' || career.lord1Pos.isCombust
          ? `ऑफ़िस के अहंकार या तात्कालिक नाराज़गी में जल्दबाज़ी से नौकरी न छोड़ें — लिखित विकल्प पक्का होने पर ही कदम बढ़ाएँ।`
          : `एक साथ कई अधूरे काम शुरू न करें; पहले एक मुख्य लक्ष्य को पूरा करें।`,
    },
    {
      id: 'money',
      titleEn: 'Money & Savings',
      titleHi: 'धन, आय एवं बचत',
      questionEn: 'Will money stay with me, and how should I build lasting wealth?',
      questionHi: 'क्या पैसा मेरे पास टिकेगा, और स्थायी संपत्ति कैसे बनेगी?',
      score: money.finalScore,
      tone: money.tone,
      verdictLabelEn: moneyV.en,
      verdictLabelHi: moneyV.hi,
      keyFactorsEn: `2nd Lord ${moneyLordNameEn} in H${money.lord1Pos.house} · H2 SAV ${money.sav1} / H11 SAV ${money.sav2}`,
      keyFactorsHi: `धनेश ${moneyLordNameHi} (${money.lord1Pos.house}वाँ भाव) · धन भाव SAV ${money.sav1} / लाभ SAV ${money.sav2}`,
      plainAnswerEn: `Your savings house (H2) holds ${money.sav1} bindus while your income-gains house (H11) holds ${money.sav2}. ${
        money.sav2 > money.sav1
          ? 'Income inflows can be stronger than retention — meaning money comes in well, so automated savings before spending is your wealth secret.'
          : 'You have natural staying power for accumulated savings and family assets when you stick to disciplined compounding.'
      } ${yogasReport.activeAuspicious.length > 0 ? `${yogasReport.activeAuspicious.length} active auspicious Yoga(s) further lift long-term prosperity.` : ''}`,
      plainAnswerHi: `आपके बचत भाव (द्वितीय) में ${money.sav1} और आय भाव (एकादश) में ${money.sav2} अष्टकवर्ग बिंदु हैं। ${
        money.sav2 > money.sav1
          ? 'आय अच्छी आती है पर खर्च भी साथ बढ़ सकता है — इसलिए खर्च से पहले ऑटोमैटिक बचत/SIP करना आपकी समृद्धि का असली सूत्र है।'
          : 'आपके पास संचित धन और पारिवारिक संपत्ति को सँभालकर बढ़ाने की स्वाभाविक क्षमता है।'
      }`,
      actionStepEn: `Automate at least 20% of income on payday into long-term debt-free assets and review subscriptions quarterly.`,
      actionStepHi: `आय आते ही कम से कम २०% हिस्सा दीर्घकालिक सुरक्षित निवेश में स्वचालित रूप से अलग कर दें।`,
      precautionEn: `Never lend large sums informally without paperwork, and avoid speculative tips during Rahu/Ketu or 12th-house transits.`,
      precautionHi: `बिना लिखित समझौते के बड़ा उधार देने और त्वरित मुनाफ़े वाले सट्टे/टिप्स से सख़्त बचें।`,
    },
    {
      id: 'marriage',
      titleEn: 'Marriage & Relationships',
      titleHi: 'विवाह, दांपत्य व साझेदारी',
      questionEn: 'How do my closest relationships work, and what keeps harmony strong?',
      questionHi: 'मेरे वैवाहिक व पारिवारिक संबंध कैसे रहेंगे और मधुरता कैसे बढ़ेगी?',
      score: marriage.finalScore,
      tone: marriage.tone,
      verdictLabelEn: marriageV.en,
      verdictLabelHi: marriageV.hi,
      keyFactorsEn: `7th Lord ${marriageLordNameEn} in H${marriage.lord1Pos.house} · H7 SAV ${marriage.sav1} · ${kundali.manglik.present ? 'Manglik Noted' : 'Non-Manglik'}`,
      keyFactorsHi: `सप्तमेश ${marriageLordNameHi} (${marriage.lord1Pos.house}वाँ भाव) · सप्तम SAV ${marriage.sav1} · ${kundali.manglik.statusLabelHi}`,
      plainAnswerEn: `Your partnership zone is led by ${marriageLordNameEn} in House ${marriage.lord1Pos.house} (${marriage.sav1} SAV points) backed by Navamsha (D9). ${
        doshReport.presentCount > 0 && kundali.manglik.present
          ? 'High emotional intensity exists here — not a curse, simply a sign that you need an equally respectful, communicative partner.'
          : 'Your chart supports sincere, enduring companionship when mutual respect and shared routines are prioritized.'
      }`,
      plainAnswerHi: `आपका दांपत्य व साझेदारी क्षेत्र सप्तमेश ${marriageLordNameHi} (${marriage.lord1Pos.house}वें भाव, SAV ${marriage.sav1}) और नवांश (D9) से संचालित है। ${
        kundali.manglik.present
          ? 'मांगलिक ऊर्जा का अर्थ बाधा नहीं, बल्कि तीव्र भावनात्मक अपेक्षा है — स्पष्ट संवाद और सम्मान से यही रिश्ता बेहद मज़बूत बनता है।'
          : 'आपसी आदर और नियमित समय देने से आपका वैवाहिक व पारिवारिक जीवन स्थायी सुख देता है।'
      }`,
      actionStepEn: `Schedule one phone-free conversation or walk every week; express appreciation directly rather than assuming your partner already knows.`,
      actionStepHi: `सप्ताह में कम से कम एक बार बिना फ़ोन के शांतिपूर्वक साथ बैठें और खुलकर सराहना व्यक्त करें।`,
      precautionEn: `Never bring third-party relatives into minor couple disagreements, and avoid saying harsh words in anger.`,
      precautionHi: `आपसी छोटे मतभेदों में तीसरे व्यक्ति का हस्तक्षेप न होने दें और क्रोध में कठोर शब्द बोलने से बचें।`,
    },
    {
      id: 'health',
      titleEn: 'Health & Stress Balance',
      titleHi: 'स्वास्थ्य व मानसिक शांति',
      questionEn: 'Where does stress hit my body first, and how do I stay energetic?',
      questionHi: 'तनाव मेरे शरीर या मन पर कहाँ असर डालता है और ऊर्जा कैसे बनाए रखूँ?',
      score: health.finalScore,
      tone: health.tone,
      verdictLabelEn: healthV.en,
      verdictLabelHi: healthV.hi,
      keyFactorsEn: `Lagna Lord ${lagnaLordNameEn} in H${health.lord1Pos.house} · H1 SAV ${health.sav1} · ${kundali.sadeSati.present ? 'Sade Sati Active' : 'Calm Saturn'}`,
      keyFactorsHi: `लग्नेश ${lagnaLordNameHi} (${health.lord1Pos.house}वाँ भाव) · लग्न SAV ${health.sav1} · ${kundali.sadeSati.statusLabelHi}`,
      plainAnswerEn: `Your physical vitality rests on Lagna Lord ${lagnaLordNameEn} (${health.lord1Sb.totalRupas} Rupas) and Moon in ${RASHI_EN[kundali.avakahada ? kundali.planets.find((p) => p.key === 'moon')!.rashiIndex : 0]}. ${
        kundali.sadeSati.present
          ? 'Because Saturn is currently testing your Moon sign, protecting sleep quality and avoiding mental overload is top priority.'
          : 'Your recovery capacity is dependable whenever sleep, hydration, and morning sunlight remain consistent.'
      }`,
      plainAnswerHi: `आपकी शारीरिक और मानसिक ऊर्जा लग्नेश ${lagnaLordNameHi} (${health.lord1Sb.totalRupas} रूप) और चन्द्रमा के संतुलन पर टिकी है। ${
        kundali.sadeSati.present
          ? 'वर्तमान शनि गोचर के कारण नींद की कमी और अधिक सोचने से थकान जल्दी हो सकती है — विश्राम को प्राथमिकता दें।'
          : 'नियमित नींद, सुबह की धूप और सात्त्विक भोजन से आपकी रोग-प्रतिरोधक क्षमता मज़बूत बनी रहती है।'
      }`,
      actionStepEn: `Protect a fixed bedtime, get 10 minutes of morning daylight, and practice 5 minutes of slow nasal breathing before stressful meetings.`,
      actionStepHi: `सोने का समय निश्चित रखें, प्रातः १० मिनट धूप लें और तनाव के समय ५ मिनट अनुलोम-विलोम करें।`,
      precautionEn: `Don’t ignore nagging fatigue, acidity, or irregular meal timings during intense work sprints.`,
      precautionHi: `काम के दबाव में भोजन का समय न बिगाड़ें और लगातार थकान या अनिद्रा को अनदेखा न करें।`,
    },
    {
      id: 'property',
      titleEn: 'Home, Property & Vehicles',
      titleHi: 'मकान, भूमि एवं वाहन सुख',
      questionEn: 'How strong are my prospects for home ownership, real estate, and domestic peace?',
      questionHi: 'घर, ज़मीन-जायदाद, वाहन और पारिवारिक सुख के योग कैसे हैं?',
      score: property.finalScore,
      tone: property.tone,
      verdictLabelEn: propV.en,
      verdictLabelHi: propV.hi,
      keyFactorsEn: `4th Lord ${propLordNameEn} in H${property.lord1Pos.house} · H4 SAV ${property.sav1} · Mars ${property.karakaSb.totalRupas} Rupas`,
      keyFactorsHi: `चतुर्थेश ${propLordNameHi} (${property.lord1Pos.house}वाँ भाव) · चतुर्थ SAV ${property.sav1} · मंगल ${property.karakaSb.totalRupas} रूप`,
      plainAnswerEn: `Your domestic peace and real-estate house (H4) carries ${property.sav1} SAV bindus, guided by ${propLordNameEn} in House ${property.lord1Pos.house}. ${
        property.sav1 >= 29
          ? 'Favorable foundation for building comfortable living spaces, property equity, and peaceful home roots.'
          : 'Property decisions reward thorough legal verification and gradual step-up buying rather than over-leveraging.'
      }`,
      plainAnswerHi: `आपका सुख, घर व वाहन भाव (चतुर्थ) ${property.sav1} बिंदु रखता है और इसके स्वामी ${propLordNameHi} ${property.lord1Pos.house}वें भाव में हैं। ${
        property.sav1 >= 29
          ? 'सुखद आवास, भूमि-वाहन और पारिवारिक स्थिरता के लिए यह अनुकूल संकेत है।'
          : 'संपत्ति खरीदते समय जल्दबाज़ी और भारी कर्ज़ के बजाय पूरे दस्तावेज़ जाँचकर धीरे-धीरे कदम बढ़ाना श्रेष्ठ रहेगा।'
      }`,
      actionStepEn: `Keep your home entrance clutter-free and well-lit; verify title deeds and EMI comfort margins before signing any property contract.`,
      actionStepHi: `घर के मुख्य द्वार को स्वच्छ व प्रकाशमय रखें; भूमि/वाहन अनुबंध से पहले सभी काग़ज़ात और मासिक किस्त की सीमा स्पष्ट जाँचें।`,
      precautionEn: `Avoid emotional real-estate purchases driven by peer pressure or rushed verbal promises.`,
      precautionHi: `दिखावे या किसी के दबाव में आकर बिना पूरी जाँच के संपत्ति सौदा न करें।`,
    },
    {
      id: 'foreign',
      titleEn: 'Foreign, Travel & Expansion',
      titleHi: 'विदेश यात्रा, स्थानांतरण व विस्तार',
      questionEn: 'Does my chart support relocation, global clients, or higher expansion?',
      questionHi: 'क्या मेरी कुंडली में विदेश, बाहर बसने या बड़े विस्तार के योग हैं?',
      score: foreign.finalScore,
      tone: foreign.tone,
      verdictLabelEn: forV.en,
      verdictLabelHi: forV.hi,
      keyFactorsEn: `12th Lord ${forLordNameEn} in H${foreign.lord1Pos.house} · H9 SAV ${foreign.sav2} · H12 SAV ${foreign.sav1}`,
      keyFactorsHi: `द्वादशेश ${forLordNameHi} (${foreign.lord1Pos.house}वाँ भाव) · भाग्य SAV ${foreign.sav2} · विदेश SAV ${foreign.sav1}`,
      plainAnswerEn: `Long-distance fortune (H9: ${foreign.sav2} bindus) and overseas/relocation energy (H12: ${foreign.sav1} bindus) connect via ${forLordNameEn}. ${
        foreign.finalScore >= 68
          ? 'Strong opening for working with distant cities, international clients, remote global income, or enriching travel.'
          : 'Even if permanent relocation isn’t immediate, working with outside networks, travel for learning, or cross-border skills brings fresh luck.'
      }`,
      plainAnswerHi: `भाग्य भाव (नवम: ${foreign.sav2} बिंदु) और विदेश/दूर स्थान भाव (द्वादश: ${foreign.sav1} बिंदु) का सूत्र ${forLordNameHi} से जुड़ा है। ${
        foreign.finalScore >= 68
          ? 'बाहरी शहर, अंतर्राष्ट्रीय कार्य, रिमोट आय या लंबी यात्राओं से प्रगति के सुंदर संकेत हैं।'
          : 'स्थायी स्थानांतरण न भी हो, तो बाहर के ग्राहकों, प्रशिक्षण या नई जगह के संपर्कों से भाग्य खुलता है।'
      }`,
      actionStepEn: `Cultivate skills and clients beyond your local city; plan key travel during favorable 9th-house or Jupiter transits.`,
      actionStepHi: `अपने शहर से बाहर के नेटवर्क और वैश्विक कौशल बढ़ाएँ; महत्वपूर्ण यात्राएँ शुभ गुरु/नवम गोचर में तय करें।`,
      precautionEn: `Double-check visas, travel insurance, and hidden overseas expenses before committing non-refundable bookings.`,
      precautionHi: `यात्रा या बाहरी निवेश से पहले वीज़ा, बीमा और छिपे हुए खर्चों की दोबारा जाँच अवश्य करें।`,
    },
  ];
}

// ============================================================================
// 2. 12-MONTH "BEST MONTHS VS. CAUTION MONTHS" OPPORTUNITY ROADMAP
// ============================================================================

export type MonthWindowTier = 'green' | 'steady' | 'caution';

export interface MonthlyOpportunityPoint {
  monthIndex: number; // 0..11
  isoMonth: string; // YYYY-MM
  labelEn: string; // e.g., "Dec 2026"
  labelHi: string;
  shortLabelEn: string; // "Dec"
  shortLabelHi: string;
  score: number; // 25..95
  tier: MonthWindowTier;
  tierLabelEn: string;
  tierLabelHi: string;
  mahaEn: string;
  mahaHi: string;
  antarEn: string;
  antarHi: string;
  jupiterHouseFromMoon: number;
  saturnHouseFromMoon: number;
  sunHouseFromLagna: number;
  bestForEn: string;
  bestForHi: string;
  cautionEn: string;
  cautionHi: string;
}

export function build12MonthOpportunityRoadmap(params: {
  kundali: KundaliData;
  ashtakavargaReport: AshtakavargaReport;
  birthDateStr: string;
  birthTimeStr: string;
  birthCity: CityLocation;
  startDate: Date;
}): MonthlyOpportunityPoint[] {
  const { kundali, ashtakavargaReport, birthDateStr, birthTimeStr, birthCity, startDate } = params;
  const natalMoon = kundali.planets.find((p) => p.key === 'moon')!;
  const points: MonthlyOpportunityPoint[] = [];

  for (let i = 0; i < 12; i++) {
    const sampleDate = new Date(startDate.getFullYear(), startDate.getMonth() + i, 15, 12, 0, 0);
    const y = sampleDate.getFullYear();
    const m = sampleDate.getMonth();
    const mStr = String(m + 1).padStart(2, '0');

    const monthTransit = calculateVedicKundali({
      name: 'मासिक गोचर',
      birthDateStr: `${y}-${mStr}-15`,
      birthTimeStr: '12:00',
      city: birthCity,
      referenceDate: sampleDate,
    });

    const monthDasha = calculateVimshottariDasha(
      {
        birthDateStr,
        birthTimeStr,
        cityId: birthCity.id,
        cityNameHi: birthCity.nameHi,
        tzOffset: birthCity.tzOffset,
        isDefault: false,
      },
      sampleDate
    );

    const gochar = evaluateGocharVedhaAndAshtakavarga(kundali, monthTransit, ashtakavargaReport);
    const jupT = monthTransit.planets.find((p) => p.key === 'jupiter')!;
    const satT = monthTransit.planets.find((p) => p.key === 'saturn')!;
    const sunT = monthTransit.planets.find((p) => p.key === 'sun')!;
    const marsT = monthTransit.planets.find((p) => p.key === 'mars')!;

    const jupFromMoon = houseFrom(natalMoon.rashiIndex, jupT.rashiIndex);
    const satFromMoon = houseFrom(natalMoon.rashiIndex, satT.rashiIndex);
    const sunFromLagna = houseFrom(kundali.lagnaRashiIndex, sunT.rashiIndex);
    const marsFromMoon = houseFrom(natalMoon.rashiIndex, marsT.rashiIndex);

    // Combine Vedha-aware Gochar quality across all 7 grahas + Jupiter/Saturn/Sun/Mars classic transits + SAV
    const gocharValues = Object.values(gochar);
    const netGocharDelta = gocharValues.reduce((acc, item) => {
      if (item.netTransitQuality === 'excellent') return acc + 5;
      if (item.netTransitQuality === 'favorable') return acc + 3;
      if (item.netTransitQuality === 'obstructed') return acc - 2;
      if (item.netTransitQuality === 'challenging') return acc - 4;
      return acc;
    }, 0);

    let score = 56 + netGocharDelta;
    if ([2, 5, 7, 9, 11].includes(jupFromMoon)) score += 9;
    else if ([6, 8, 12].includes(jupFromMoon)) score -= 7;

    if ([3, 6, 11].includes(satFromMoon)) score += 6;
    else if ([1, 4, 8, 12].includes(satFromMoon)) score -= 7;

    if ([1, 3, 6, 10, 11].includes(sunFromLagna)) score += 5;
    else if ([8, 12].includes(sunFromLagna)) score -= 5;

    if ([3, 6, 11].includes(marsFromMoon)) score += 4;
    else if ([1, 8, 12].includes(marsFromMoon)) score -= 4;

    const sunSav =
      ashtakavargaReport.houses.find((h) => h.rashiIndex === sunT.rashiIndex)?.savBindus ?? 28;
    score += (sunSav - 28) * 0.7;

    const finalScore = clamp(score, 28, 94);
    const tier: MonthWindowTier =
      finalScore >= 68 ? 'green' : finalScore >= 50 ? 'steady' : 'caution';

    const mKey = monthDasha.activeMahadasha.planet.key as PlanetKey;
    const aKey = monthDasha.activeAntardasha.planet.key as PlanetKey;

    const bestForEn =
      tier === 'green'
        ? `Great window for career moves, signing key deals, launches & family milestones (Sun energizes H${sunFromLagna}, Jupiter H${jupFromMoon} from Moon).`
        : tier === 'steady'
          ? `Solid month for routine execution, learning, networking & steady savings under ${PLANET_EN[aKey]} Antardasha.`
          : `Focus on consolidation, audit expenses, rest & completing pending work rather than risky new leaps.`;

    const bestForHi =
      tier === 'green'
        ? `बड़े करियर निर्णय, नया आरंभ, निवेश व शुभ पारिवारिक कार्यों के लिए उत्तम माह (सूर्य ${sunFromLagna}वें भाव व गुरु चन्द्र से ${jupFromMoon}वें भाव में)।`
        : tier === 'steady'
          ? `${PLANET_HI[aKey]} अन्तर्दशा में नियमित कार्य, कौशल-वृद्धि और संतुलित बचत के लिए अच्छा समय।`
          : `नया जोखिम लेने के बजाय पुराने काम पूरे करने, बजट समीक्षा और स्वास्थ्य-विश्राम के लिए श्रेष्ठ माह।`;

    const cautionEn =
      tier === 'caution'
        ? `Avoid impulsive resignations, heavy unhedged loans, or heated family confrontations this month.`
        : [8, 12].includes(sunFromLagna)
          ? `Watch hidden expenses and fatigue while Sun crosses House ${sunFromLagna}.`
          : `Stay humble and verify paperwork details even when momentum feels effortless.`;

    const cautionHi =
      tier === 'caution'
        ? `इस माह जल्दबाज़ी में नौकरी बदलना, बड़ा कर्ज़ लेना या आवेश में विवाद करने से बचें।`
        : [8, 12].includes(sunFromLagna)
          ? `सूर्य के ${sunFromLagna}वें भाव में होने से अनावश्यक खर्च व थकान पर नियंत्रण रखें।`
          : `अनुकूल समय में भी अति-आत्मविश्वास से बचें और हर दस्तावेज़ ध्यान से पढ़ें।`;

    points.push({
      monthIndex: i,
      isoMonth: `${y}-${mStr}`,
      labelEn: `${MONTH_SHORT_EN[m]} ${y}`,
      labelHi: `${MONTH_SHORT_HI[m]} ${y}`,
      shortLabelEn: MONTH_SHORT_EN[m],
      shortLabelHi: MONTH_SHORT_HI[m],
      score: finalScore,
      tier,
      tierLabelEn:
        tier === 'green' ? 'Green Window' : tier === 'steady' ? 'Steady Month' : 'Caution Window',
      tierLabelHi:
        tier === 'green' ? 'शुभ अवसर माह' : tier === 'steady' ? 'संतुलित माह' : 'सावधानी माह',
      mahaEn: PLANET_EN[mKey],
      mahaHi: PLANET_HI[mKey],
      antarEn: PLANET_EN[aKey],
      antarHi: PLANET_HI[aKey],
      jupiterHouseFromMoon: jupFromMoon,
      saturnHouseFromMoon: satFromMoon,
      sunHouseFromLagna: sunFromLagna,
      bestForEn,
      bestForHi,
      cautionEn,
      cautionHi,
    });
  }

  return points;
}

// ============================================================================
// 3. "VERIFY MY PAST" LIFE-EVENT TIMELINE MATCHER
// ============================================================================

export type PastEventCategory = 'career' | 'marriage' | 'finance' | 'relocation' | 'challenge' | 'custom';

export interface SavedPastMilestone {
  id: string;
  dateStr: string; // YYYY-MM-DD
  category: PastEventCategory;
  title: string;
}

export interface PastEventAstroMatch {
  milestone: SavedPastMilestone;
  mahaEn: string;
  mahaHi: string;
  antarEn: string;
  antarHi: string;
  jupiterHouseFromMoon: number;
  jupiterHouseFromLagna: number;
  saturnHouseFromMoon: number;
  saturnHouseFromLagna: number;
  sadeSatiWasActive: boolean;
  matchStrengthLabelEn: string;
  matchStrengthLabelHi: string;
  explanationEn: string;
  explanationHi: string;
  lessonForFutureEn: string;
  lessonForFutureHi: string;
}

export function analyzePastLifeEvent(params: {
  milestone: SavedPastMilestone;
  kundali: KundaliData;
  birthDateStr: string;
  birthTimeStr: string;
  birthCity: CityLocation;
}): PastEventAstroMatch {
  const { milestone, kundali, birthDateStr, birthTimeStr, birthCity } = params;
  const parts = milestone.dateStr.split('-').map(Number);
  const eventDate =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0)
      : appNow();

  const pastTransit = calculateVedicKundali({
    name: 'ऐतिहासिक गोचर',
    birthDateStr: milestone.dateStr,
    birthTimeStr: '12:00',
    city: birthCity,
    referenceDate: eventDate,
  });

  const pastDasha = calculateVimshottariDasha(
    {
      birthDateStr,
      birthTimeStr,
      cityId: birthCity.id,
      cityNameHi: birthCity.nameHi,
      tzOffset: birthCity.tzOffset,
      isDefault: false,
    },
    eventDate
  );

  const natalMoon = kundali.planets.find((p) => p.key === 'moon')!;
  const jupT = pastTransit.planets.find((p) => p.key === 'jupiter')!;
  const satT = pastTransit.planets.find((p) => p.key === 'saturn')!;

  const jupM = houseFrom(natalMoon.rashiIndex, jupT.rashiIndex);
  const jupL = houseFrom(kundali.lagnaRashiIndex, jupT.rashiIndex);
  const satM = houseFrom(natalMoon.rashiIndex, satT.rashiIndex);
  const satL = houseFrom(kundali.lagnaRashiIndex, satT.rashiIndex);

  const sadeSatiWasActive = [12, 1, 2].includes(satM);
  const mKey = pastDasha.activeMahadasha.planet.key as PlanetKey;
  const aKey = pastDasha.activeAntardasha.planet.key as PlanetKey;
  const antarNatalPos = kundali.planets.find((p) => p.key === aKey)!;

  const isStrongTrigger =
    [1, 4, 5, 7, 9, 10, 11].includes(jupL) ||
    [1, 4, 7, 8, 10, 12].includes(satL) ||
    sadeSatiWasActive;

  const explanationEn = `On ${milestone.dateStr}, you were running ${PLANET_EN[mKey]} Mahadasha and ${PLANET_EN[aKey]} Antardasha (natally in House ${antarNatalPos.house}). Simultaneously, Jupiter was transiting House ${jupL} from your Lagna (H${jupM} from Moon) and Saturn was crossing House ${satL} from Lagna (H${satM} from Moon)${
    sadeSatiWasActive ? ' during an active Sade Sati karmic chapter' : ''
  }. That exact Double-Transit + Antardasha alignment unlocked the theme of "${milestone.title}".`;

  const explanationHi = `${milestone.dateStr} को आपकी कुंडली में ${PLANET_HI[mKey]} महादशा और ${PLANET_HI[aKey]} अन्तर्दशा (जन्म कुंडली में ${antarNatalPos.house}वें भाव में स्थित) सक्रिय थी। उसी समय गोचर गुरु आपके लग्न से ${jupL}वें भाव (चन्द्र से ${jupM}वें) और शनि लग्न से ${satL}वें भाव (चन्द्र से ${satM}वें) में भ्रमण कर रहे थे${
    sadeSatiWasActive ? ' (साढ़े साती के निर्णायक चरण में)' : ''
  }। इसी दशा और गुरु-शनि के द्वि-गोचर ने "${milestone.title}" की घटना को प्रत्यक्ष रूप दिया।`;

  const lessonForFutureEn = `Notice how ${PLANET_EN[aKey]} Antardasha and Jupiter/Saturn crossing Houses ${jupL} & ${satL} shaped real life for you. Whenever these houses light up again in your 12-Month Roadmap, prepare proactively!`;
  const lessonForFutureHi = `यह पैटर्न दिखाता है कि ${PLANET_HI[aKey]} की दशा और ${jupL}/${satL}वें भाव का गोचर आपके जीवन में सीधा परिणाम लाता है — भविष्य में जब यही संयोग फिर बने, तो पहले से तैयार रहें।`;

  return {
    milestone,
    mahaEn: PLANET_EN[mKey],
    mahaHi: PLANET_HI[mKey],
    antarEn: PLANET_EN[aKey],
    antarHi: PLANET_HI[aKey],
    jupiterHouseFromMoon: jupM,
    jupiterHouseFromLagna: jupL,
    saturnHouseFromMoon: satM,
    saturnHouseFromLagna: satL,
    sadeSatiWasActive,
    matchStrengthLabelEn: isStrongTrigger ? 'Clear Double-Transit Match' : 'Active Dasha Signature',
    matchStrengthLabelHi: isStrongTrigger ? 'स्पष्ट द्वि-गोचर व दशा पुष्टि' : 'सक्रिय दशा संकेत',
    explanationEn,
    explanationHi,
    lessonForFutureEn,
    lessonForFutureHi,
  };
}

// ============================================================================
// 4. DAILY 30-SECOND MORNING BRIEF + 7-DAY WEEKDAY REMEDY PLANNER
// ============================================================================

export interface DailyMorningBrief {
  dateLabelEn: string;
  dateLabelHi: string;
  weekdayIndex: number; // 0=Sun..6=Sat
  moonHouseFromMoon: number; // 1..12 Chandrabala
  moonHouseFromLagna: number;
  taraNumber: number; // 1..9
  taraNameEn: string;
  taraNameHi: string;
  tone: ReadingTone;
  headlineEn: string;
  headlineHi: string;
  bestFocusEn: string;
  bestFocusHi: string;
  avoidTodayEn: string;
  avoidTodayHi: string;
  bestWindowEn: string;
  bestWindowHi: string;
  microRemedyEn: string;
  microRemedyHi: string;
}

export interface WeekdayRemedyPlanItem {
  weekdayIndex: number; // 0=Sun..6=Sat
  dayShortEn: string;
  dayShortHi: string;
  dayFullEn: string;
  dayFullHi: string;
  planetKey: SevenGrahaKey;
  planetSymbol: string;
  planetNameEn: string;
  planetNameHi: string;
  priorityTagEn: string;
  priorityTagHi: string;
  habitTitleEn: string;
  habitTitleHi: string;
  habitDetailEn: string;
  habitDetailHi: string;
  isPriorityPlanet: boolean;
}

const TARA_TABLE: { en: string; hi: string; good: boolean }[] = [
  { en: 'Janma Tara (Self-Care)', hi: 'जन्म तारा (स्वयं पर ध्यान)', good: false },
  { en: 'Sampat Tara (Prosperity)', hi: 'सम्पत तारा (धन व लाभ)', good: true },
  { en: 'Vipat Tara (Go Slow)', hi: 'विपत तारा (सावधानी रखें)', good: false },
  { en: 'Kshema Tara (Well-being)', hi: 'क्षेम तारा (सुख व सुरक्षा)', good: true },
  { en: 'Pratyari Tara (Avoid Clashes)', hi: 'प्रत्यरि तारा (विवाद टालें)', good: false },
  { en: 'Sadhaka Tara (Achievement)', hi: 'साधक तारा (कार्य सिद्धि)', good: true },
  { en: 'Naidhana Tara (Stay Defensive)', hi: 'नैधन तारा (जोखिम न लें)', good: false },
  { en: 'Mitra Tara (Helpful People)', hi: 'मित्र तारा (सहयोग लाभ)', good: true },
  { en: 'Ati-Mitra Tara (Peak Grace)', hi: 'अतिमित्र तारा (अति शुभ)', good: true },
];

const WEEKDAY_META: {
  shortEn: string;
  shortHi: string;
  fullEn: string;
  fullHi: string;
  planet: SevenGrahaKey;
  symbol: string;
  habitTitleEn: string;
  habitTitleHi: string;
  habitDetailEn: string;
  habitDetailHi: string;
  bestWindowEn: string;
  bestWindowHi: string;
}[] = [
  {
    shortEn: 'Sun', shortHi: 'रवि', fullEn: 'Sunday', fullHi: 'रविवार',
    planet: 'sun', symbol: '☉',
    habitTitleEn: 'Morning Sunlight & Clarity Reset',
    habitTitleHi: 'प्रातः सूर्य अर्घ्य व लक्ष्य स्पष्टता',
    habitDetailEn: 'Offer water to the rising Sun or stand in 5 minutes of morning light; write your top 3 priorities for the week.',
    habitDetailHi: 'प्रातः सूर्य देव को जल अर्पित करें या ५ मिनट धूप लें; पूरे सप्ताह के ३ प्रमुख लक्ष्य लिख लें।',
    bestWindowEn: '7:00 AM – 10:00 AM (Solar clarity hours)',
    bestWindowHi: 'प्रातः ७:०० – १०:०० (सूर्य तेज काल)',
  },
  {
    shortEn: 'Mon', shortHi: 'सोम', fullEn: 'Monday', fullHi: 'सोमवार',
    planet: 'moon', symbol: '☽',
    habitTitleEn: 'Emotional Calm & Hydration',
    habitTitleHi: 'मन की शांति व जल सेवा',
    habitDetailEn: 'Drink warm water mindfully, speak kindly to family/mother, and spend 5 quiet minutes before bed without screens.',
    habitDetailHi: 'माता/बड़ों का आशीर्वाद लें, शांत भाव से जल पिएँ और रात को सोने से पहले ५ मिनट मौन रहें।',
    bestWindowEn: '8:30 AM – 11:30 AM (Calm communication)',
    bestWindowHi: 'प्रातः ८:३० – ११:३० (सौम्य संवाद समय)',
  },
  {
    shortEn: 'Tue', shortHi: 'मंगल', fullEn: 'Tuesday', fullHi: 'मंगलवार',
    planet: 'mars', symbol: '♂',
    habitTitleEn: 'Brisk Movement & 10-Second Anger Pause',
    habitTitleHi: 'शारीरिक व्यायाम व १०-सेकंड क्रोध विराम',
    habitDetailEn: 'Channel fiery Mars into a 20-minute brisk walk or workout; count to 10 before replying to any irritating message.',
    habitDetailHi: '२० मिनट तेज़ चलना या व्यायाम करें; किसी भी उत्तेजक बात का उत्तर देने से पहले १० तक गिनकर शांत हों।',
    bestWindowEn: '10:00 AM – 12:30 PM (Decisive execution)',
    bestWindowHi: 'प्रातः १०:०० – १२:३० (निर्णायक कार्य समय)',
  },
  {
    shortEn: 'Wed', shortHi: 'बुध', fullEn: 'Wednesday', fullHi: 'बुधवार',
    planet: 'mercury', symbol: '☿',
    habitTitleEn: 'Clean Finances & Clear Words',
    habitTitleHi: 'हिसाब-किताब व मधुर वाणी अभ्यास',
    habitDetailEn: 'Clear pending emails/bills, double-check numbers before signing anything, and feed green leafy food or water plants.',
    habitDetailHi: 'लंबित हिसाब/ईमेल निपटाएँ, किसी भी समझौते को ध्यान से पढ़ें और पौधों को जल दें।',
    bestWindowEn: '9:30 AM – 1:00 PM (Planning & deals)',
    bestWindowHi: 'प्रातः ९:३० – १:०० (योजना व व्यापार समय)',
  },
  {
    shortEn: 'Thu', shortHi: 'गुरु', fullEn: 'Thursday', fullHi: 'गुरुवार',
    planet: 'jupiter', symbol: '♃',
    habitTitleEn: 'Gratitude, Learning & Mentorship',
    habitTitleHi: 'स्वाध्याय, कृतज्ञता व गुरु-स्मरण',
    habitDetailEn: 'Read 10 minutes of uplifting wisdom, thank a mentor/teacher, and share helpful guidance without expecting return.',
    habitDetailHi: '१० मिनट प्रेरणादायी ग्रंथ/ज्ञान पढ़ें, गुरुजनों का आभार मानें और किसी को निस्वार्थ सही राह दिखाएँ।',
    bestWindowEn: '8:00 AM – 11:30 AM (Wisdom & big decisions)',
    bestWindowHi: 'प्रातः ८:०० – ११:३० (शुभ व बड़े निर्णय)',
  },
  {
    shortEn: 'Fri', shortHi: 'शुक्र', fullEn: 'Friday', fullHi: 'शुक्रवार',
    planet: 'venus', symbol: '♀',
    habitTitleEn: 'Tidy Space & Relationship Warmth',
    habitTitleHi: 'स्वच्छता व संबंधों में मधुरता',
    habitDetailEn: 'Declutter your desk/bedroom, wear clean crisp attire, and express genuine appreciation to your spouse or close friend.',
    habitDetailHi: 'अपने कार्यस्थल/कमरे को स्वच्छ व सुव्यवस्थित रखें और जीवनसाथी या प्रियजन की खुलकर प्रशंसा करें।',
    bestWindowEn: '10:30 AM – 2:00 PM (Creative & social harmony)',
    bestWindowHi: 'प्रातः १०:३० – २:०० (सृजन व मेलजोल)',
  },
  {
    shortEn: 'Sat', shortHi: 'शनि', fullEn: 'Saturday', fullHi: 'शनिवार',
    planet: 'saturn', symbol: '♄',
    habitTitleEn: 'Humility, Service & Pending Tasks',
    habitTitleHi: 'विनम्रता, सेवा व लंबित कार्य पूर्णता',
    habitDetailEn: 'Finish one neglected chore, treat support staff/workers with extra respect, and donate simple food/water to someone in need.',
    habitDetailHi: 'कोई एक पुराना लंबित कार्य पूरा करें, सहयोगियों/श्रमिकों का आदर करें और ज़रूरतमंद को अन्न-जल सेवा दें।',
    bestWindowEn: '9:00 AM – 12:00 PM (Disciplined deep work)',
    bestWindowHi: 'प्रातः ९:०० – १२:०० (अनुशासित गंभीर कार्य)',
  },
];

export function buildDailyMorningBriefAndWeekdayPlan(params: {
  kundali: KundaliData;
  transitKundali: KundaliData;
  dasha: VimshottariResult;
  selectedDate: Date;
}): { brief: DailyMorningBrief; weekdayPlan: WeekdayRemedyPlanItem[] } {
  const { kundali, transitKundali, dasha, selectedDate } = params;
  const shadbala = calculateFullShadbala(kundali);
  const natalMoon = kundali.planets.find((p) => p.key === 'moon')!;
  const transitMoon = transitKundali.planets.find((p) => p.key === 'moon')!;

  const bala = dayBala(natalMoon, skyOfPlanets(transitKundali.planets));
  const moonFromMoon = bala.moon.house;
  const moonFromLagna = houseFrom(kundali.lagnaRashiIndex, transitMoon.rashiIndex);

  const taraNumber = bala.tara.number;
  const named = TARA_TABLE[taraNumber - 1];
  const note = taraNote(bala.tara);
  const tara = bala.tara.relieved
    ? { en: named.en.split('(')[0].trim() + note.en, hi: named.hi.split('(')[0].trim() + note.hi, good: true }
    : { ...named, good: bala.tara.quality !== 'sanyam' };

  const isChandrabalaGood = bala.moon.quality === 'shubh';
  const isChandrashtama = moonFromMoon === 8;

  const tone: ReadingTone = isChandrashtama
    ? 'malefic'
    : isChandrabalaGood && tara.good
      ? 'benefic'
      : 'balanced';

  const weekdayIndex = selectedDate.getDay();
  const dayMeta = WEEKDAY_META[weekdayIndex];
  const antarKey = dasha.activeAntardasha.planet.key as PlanetKey;

  const headlineEn = isChandrashtama
    ? `Go Gently Today — Moon in Your 8th House (Chandrashtama)`
    : tone === 'benefic'
      ? `High-Flow Day — ${tara.en} & Moon in H${moonFromMoon} from Natal Moon`
      : `Steady, Practical Day — Moon Energizing House ${moonFromLagna} (${tara.en})`;

  const headlineHi = isChandrashtama
    ? `आज धैर्य व शांति का दिन — चन्द्रमा ८वें भाव (चन्द्राष्टम) में`
    : tone === 'benefic'
      ? `अत्यंत अनुकूल दिन — ${tara.hi} एवं चन्द्रबल शुभ (${moonFromMoon}वाँ भाव)`
      : `संतुलित व उपयोगी दिन — चन्द्रमा लग्न से ${moonFromLagna}वें भाव में`;

  const bestFocusEn = isChandrashtama
    ? `Stick to familiar routines, quiet research, inner reflection, and finishing small safe tasks.`
    : [10, 11, 3, 6].includes(moonFromMoon)
      ? `Pitch ideas, follow up on pending payments, hold key meetings, and take visible action under ${PLANET_EN[antarKey]} Antardasha.`
      : `Focus on steady organization, family warmth, creative thinking, and clear one-on-one conversations.`;

  const bestFocusHi = isChandrashtama
    ? `आज परिचित नियमित कार्य, शांत अध्ययन और छोटे सुरक्षित काम पूरे करने पर ध्यान दें।`
    : [10, 11, 3, 6].includes(moonFromMoon)
      ? `महत्वपूर्ण मीटिंग, रुके पैसे की बातचीत और नई पहल के लिए आज बढ़िया ऊर्जा है (${PLANET_HI[antarKey]} अन्तर्दशा सक्रिय)।`
      : `व्यवस्थित योजना, पारिवारिक सौहार्द और स्पष्ट संवाद आज आपको श्रेष्ठ परिणाम देंगे।`;

  const avoidTodayEn = isChandrashtama
    ? `Avoid heated arguments, risky financial commitments, or rushing while driving today.`
    : !tara.good
      ? `Avoid making snap emotional promises or signing rushed contracts without reading fine print.`
      : `Avoid overcommitting your calendar — leave breathing room between key tasks.`;

  const avoidTodayHi = isChandrashtama
    ? `आज विवाद, बड़ा आर्थिक जोखिम और वाहन चलाते समय जल्दबाज़ी से बिल्कुल बचें।`
    : !tara.good
      ? `भावुक होकर कोई बड़ा वादा न करें और बिना पूरा पढ़े किसी काग़ज़ पर हस्ताक्षर न करें।`
      : `एक ही दिन में ज़रूरत से ज़्यादा काम न ठूँसें; हर काम के बीच थोड़ा विराम रखें।`;

  const dateLabelEn = selectedDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const dateLabelHi = `${dayMeta.fullHi}, ${selectedDate.getDate()} ${MONTH_SHORT_HI[selectedDate.getMonth()]}`;

  const weakestKey = shadbala.weakestPlanet.key;
  const lagnaLordKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex] as SevenGrahaKey;
  const mahaKey = dasha.activeMahadasha.planet.key;

  const weekdayPlan: WeekdayRemedyPlanItem[] = WEEKDAY_META.map((d, idx) => {
    const isWeakest = d.planet === weakestKey;
    const isLagnaLord = d.planet === lagnaLordKey;
    const isDasha = d.planet === mahaKey || d.planet === antarKey;

    const priorityTagEn = isWeakest
      ? 'Boosts Your Weakest Planet'
      : isDasha
        ? 'Active Dasha Support'
        : isLagnaLord
          ? 'Your Lagna Lord Day'
          : 'Weekly Balance';

    const priorityTagHi = isWeakest
      ? 'कमज़ोर ग्रह को बल'
      : isDasha
        ? 'सक्रिय दशा सहयोग'
        : isLagnaLord
          ? 'लग्नेश का शुभ वार'
          : 'साप्ताहिक संतुलन';

    return {
      weekdayIndex: idx,
      dayShortEn: d.shortEn,
      dayShortHi: d.shortHi,
      dayFullEn: d.fullEn,
      dayFullHi: d.fullHi,
      planetKey: d.planet,
      planetSymbol: d.symbol,
      planetNameEn: PLANET_EN[d.planet],
      planetNameHi: PLANET_HI[d.planet],
      priorityTagEn,
      priorityTagHi,
      habitTitleEn: d.habitTitleEn,
      habitTitleHi: d.habitTitleHi,
      habitDetailEn: d.habitDetailEn,
      habitDetailHi: d.habitDetailHi,
      isPriorityPlanet: isWeakest || isDasha || isLagnaLord,
    };
  });

  return {
    brief: {
      dateLabelEn,
      dateLabelHi,
      weekdayIndex,
      moonHouseFromMoon: moonFromMoon,
      moonHouseFromLagna: moonFromLagna,
      taraNumber,
      taraNameEn: tara.en,
      taraNameHi: tara.hi,
      tone,
      headlineEn,
      headlineHi,
      bestFocusEn,
      bestFocusHi,
      avoidTodayEn,
      avoidTodayHi,
      bestWindowEn: dayMeta.bestWindowEn,
      bestWindowHi: dayMeta.bestWindowHi,
      microRemedyEn: dayMeta.habitDetailEn,
      microRemedyHi: dayMeta.habitDetailHi,
    },
    weekdayPlan,
  };
}

// ============================================================================
// 5. "MY CHART IN 60 SECONDS" 5-CARD STORY SLIDES
// ============================================================================

export interface ChartStorySlide {
  stepNumber: number;
  id: string;
  kickerEn: string;
  kickerHi: string;
  titleEn: string;
  titleHi: string;
  bodyEn: string;
  bodyHi: string;
  takeawayEn: string;
  takeawayHi: string;
  tone: ReadingTone;
}

export function buildSixtySecondStorySlides(params: {
  kundali: KundaliData;
  consultation: MasterAstrologerConsultation;
  topics: LifeTopicInsight[];
  dasha: VimshottariResult;
}): ChartStorySlide[] {
  const { kundali, consultation, topics, dasha } = params;
  const careerTopic = topics.find((t) => t.id === 'career') ?? topics[0];
  const moneyTopic = topics.find((t) => t.id === 'money') ?? topics[1];
  const topPrecaution = consultation.precautions[0];
  const mKey = dasha.activeMahadasha.planet.key as PlanetKey;
  const aKey = dasha.activeAntardasha.planet.key as PlanetKey;

  return [
    {
      stepNumber: 1,
      id: 'core-nature',
      kickerEn: '01 · Your Core Wiring',
      kickerHi: '०१ · आपका मूल स्वभाव',
      titleEn: `${RASHI_EN[kundali.lagnaRashiIndex]} Rising · ${consultation.nakshatra.nameEn} Nakshatra`,
      titleHi: `${kundali.lagnaRashiNameHi} लग्न · ${consultation.nakshatra.nameHi} नक्षत्र`,
      bodyEn: consultation.nakshatra.everydayPersonalityEn,
      bodyHi: consultation.nakshatra.everydayPersonalityHi,
      takeawayEn: consultation.nakshatra.archetypeEn,
      takeawayHi: consultation.nakshatra.archetypeHi,
      tone: 'balanced',
    },
    {
      stepNumber: 2,
      id: 'superpower',
      kickerEn: '02 · Your Hidden Superpower',
      kickerHi: '०२ · आपकी सबसे बड़ी शक्ति',
      titleEn: 'What Gives You an Unfair Natural Edge',
      titleHi: 'जीवन में आपकी सबसे भरोसेमंद ताकत',
      bodyEn: consultation.executiveBrief.strongestEngineEn,
      bodyHi: consultation.executiveBrief.strongestEngineHi,
      takeawayEn: consultation.nakshatra.careerAndMoneyEdgeEn,
      takeawayHi: consultation.nakshatra.careerAndMoneyEdgeHi,
      tone: 'benefic',
    },
    {
      stepNumber: 3,
      id: 'wealth-career',
      kickerEn: '03 · Career & Money Formula',
      kickerHi: '०३ · करियर व धन का सरल सूत्र',
      titleEn: `Career ${careerTopic.score}/100 · Wealth ${moneyTopic.score}/100`,
      titleHi: `करियर ${careerTopic.score}/100 · धन ${moneyTopic.score}/100`,
      bodyEn: `${careerTopic.plainAnswerEn} ${moneyTopic.actionStepEn}`,
      bodyHi: `${careerTopic.plainAnswerHi} ${moneyTopic.actionStepHi}`,
      takeawayEn: careerTopic.actionStepEn,
      takeawayHi: careerTopic.actionStepHi,
      tone: careerTopic.tone,
    },
    {
      stepNumber: 4,
      id: 'dasha-chapter',
      kickerEn: '04 · Current Life Chapter (Dasha)',
      kickerHi: '०४ · वर्तमान जीवन अध्याय (दशा)',
      titleEn: `${PLANET_EN[mKey]} Mahadasha · ${PLANET_EN[aKey]} Antardasha`,
      titleHi: `${PLANET_HI[mKey]} महादशा · ${PLANET_HI[aKey]} अन्तर्दशा`,
      bodyEn: consultation.executiveBrief.goldenRuleNowEn,
      bodyHi: consultation.executiveBrief.goldenRuleNowHi,
      takeawayEn: `Mahadasha ${Math.round(dasha.mahaElapsed.elapsedPctExact)}% complete · Antardasha ${Math.round(dasha.antarElapsed.elapsedPctExact)}% complete`,
      takeawayHi: `महादशा ${Math.round(dasha.mahaElapsed.elapsedPctExact)}% पूर्ण · अन्तर्दशा ${Math.round(dasha.antarElapsed.elapsedPctExact)}% पूर्ण`,
      tone: 'balanced',
    },
    {
      stepNumber: 5,
      id: 'top-precaution',
      kickerEn: '05 · #1 Precaution Right Now',
      kickerHi: '०५ · अभी की सबसे ज़रूरी सावधानी',
      titleEn: topPrecaution ? topPrecaution.titleEn : 'Keep Your Balance Steady',
      titleHi: topPrecaution ? topPrecaution.titleHi : 'संतुलन और अनुशासन बनाए रखें',
      bodyEn: topPrecaution
        ? `${topPrecaution.whyItMattersInRealLifeEn} Avoid: ${topPrecaution.whatToAvoidEn}`
        : consultation.executiveBrief.primaryWatchPointEn,
      bodyHi: topPrecaution
        ? `${topPrecaution.whyItMattersInRealLifeHi} क्या टालें: ${topPrecaution.whatToAvoidHi}`
        : consultation.executiveBrief.primaryWatchPointHi,
      takeawayEn: topPrecaution
        ? `Do instead: ${topPrecaution.whatToDoInsteadEn}`
        : 'Daily morning sunlight and calm discipline keep your chart operating at peak grace.',
      takeawayHi: topPrecaution
        ? `सरल उपाय: ${topPrecaution.whatToDoInsteadHi}`
        : 'प्रातः सूर्य दर्शन व शांत दिनचर्या आपकी कुंडली को सर्वोत्तम फल देने में सहायक है।',
      tone: topPrecaution?.severity === 'high' ? 'malefic' : 'balanced',
    },
  ];
}

export { buildMasterAstrologerConsultation };
