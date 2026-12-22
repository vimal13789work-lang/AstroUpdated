import { attachDashaRowsPlain, type PlainReading, withPlain } from './plainReading';
/**
 * Antardasha & Pratyantardasha Transition Timeline & Spiritual Remedies Engine
 *
 * Computes:
 * 1. Exact Vimshottari Pratyantardashas (PD) for ANY Mahadasha + Antardasha pair
 *    (respecting birth-balance clamping for the opening Mahadasha).
 * 2. Chart-aware natal strength, house placement, and planetary axis (1/1, 5/9, 4/10, 3/11, 2/12, 6/8)
 *    between Mahadasha → Antardasha → Pratyantardasha lords.
 * 3. Planetary Transition (Dasha Sandhi) analysis for every AD and PD handoff
 *    (outgoing planet → incoming planet), including Sandhi sensitivity windows,
 *    elemental shifts, plain-language real-life pros/cons, and classical spiritual remedies
 *    (Presiding Deity, Sacred Beej Mantra & Japa count, Sandhi Bridge Ritual, Sattvic Daan,
 *    Meditation & Sankalpa, and Transition Precautions).
 * 4. Chronological Upcoming Transition Calendar (next 24 months or entire selected Mahadasha)
 *    plus ICS calendar export for transition reminders.
 *
 * 100% deterministic, zero external API calls, fully offline, bilingual (English & Hindi).
 */

import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  SevenGrahaKey,
} from './advancedParashariEngine';
import { KundaliData, PlanetKey } from './vedicKundali';
import {
  AntardashaPeriod,
  DashaPlanetKey,
  DashaPlanetMeta,
  formatShortHindiDate,
  MahadashaPeriod,
  VIMSHOTTARI_PLANETS,
  VimshottariResult,
} from './vimshottariDasha';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_YEAR = 365.2425 * MS_PER_DAY;

export type PeriodStatus = 'completed' | 'active' | 'upcoming';
export type TransitionSeverity = 'smooth' | 'pivotal' | 'sandhi-caution';
export type PeriodTone = 'auspicious' | 'balanced' | 'transformative' | 'sensitive';

export interface SpiritualTransitionRemedy {
  remedyId: string;
  deityEn: string;
  deityHi: string;
  mantraDevanagari: string;
  mantraTranslit: string;
  japaCountEn: string;
  japaCountHi: string;
  bestTimeEn: string;
  bestTimeHi: string;
  weekdayEn: string;
  weekdayHi: string;
  sandhiRitualEn: string;
  sandhiRitualHi: string;
  daanEn: string;
  daanHi: string;
  meditationEn: string;
  meditationHi: string;
  sankalpaEn: string;
  sankalpaHi: string;
  precautionEn: string;
  precautionHi: string;
}

export interface PratyantardashaTimelineItem {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  mahaPlanet: DashaPlanetMeta;
  antarPlanet: DashaPlanetMeta;
  planet: DashaPlanetMeta;
  previousPlanet: DashaPlanetMeta | null;
  startDate: Date;
  endDate: Date;
  startStrEn: string;
  endStrEn: string;
  startStrHi: string;
  endStrHi: string;
  durationDays: number;
  durationLabelEn: string;
  durationLabelHi: string;
  status: PeriodStatus;
  progressPct: number;
  daysUntilStart: number;
  daysRemaining: number;
  natalHouse: number;
  natalRashiEn: string;
  natalRashiHi: string;
  dignityEn: string;
  dignityHi: string;
  shadbalaPct: number | null;
  axisFromAntarEn: string;
  axisFromAntarHi: string;
  tone: PeriodTone;
  toneLabelEn: string;
  toneLabelHi: string;
  lifeThemeEn: string;
  lifeThemeHi: string;
  prosEn: string;
  prosHi: string;
  consEn: string;
  consHi: string;
  transitionFromPrev: DashaTransitionAnalysis | null;
}

export interface AntardashaTimelineItem {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  mahaPlanet: DashaPlanetMeta;
  planet: DashaPlanetMeta;
  previousPlanet: DashaPlanetMeta | null;
  period: AntardashaPeriod;
  startStrEn: string;
  endStrEn: string;
  startStrHi: string;
  endStrHi: string;
  durationDays: number;
  durationLabelEn: string;
  durationLabelHi: string;
  status: PeriodStatus;
  progressPct: number;
  natalHouse: number;
  natalRashiEn: string;
  natalRashiHi: string;
  dignityEn: string;
  dignityHi: string;
  shadbalaPct: number | null;
  axisFromMahaEn: string;
  axisFromMahaHi: string;
  tone: PeriodTone;
  toneLabelEn: string;
  toneLabelHi: string;
  lifeThemeEn: string;
  lifeThemeHi: string;
  prosEn: string;
  prosHi: string;
  consEn: string;
  consHi: string;
  transitionFromPrev: DashaTransitionAnalysis | null;
  pratyantardashas: PratyantardashaTimelineItem[];
}

export interface DashaTransitionAnalysis {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  id: string;
  level: 'antardasha' | 'pratyantardasha';
  mahaPlanet: DashaPlanetMeta;
  antarPlanet: DashaPlanetMeta;
  fromPlanet: DashaPlanetMeta;
  toPlanet: DashaPlanetMeta;
  transitionDate: Date;
  transitionDateStrEn: string;
  transitionDateStrHi: string;
  sandhiStartDate: Date;
  sandhiEndDate: Date;
  sandhiWindowEn: string;
  sandhiWindowHi: string;
  daysFromRef: number; // negative = past, 0 = today, positive = upcoming
  isInSandhiWindow: boolean;
  severity: TransitionSeverity;
  severityLabelEn: string;
  severityLabelHi: string;
  elementShiftEn: string;
  elementShiftHi: string;
  houseAxisEn: string;
  houseAxisHi: string;
  shiftMeaningEn: string;
  shiftMeaningHi: string;
  remedy: SpiritualTransitionRemedy;
}

interface PlanetSpiritualProfile {
  nameEn: string;
  elementEn: string;
  elementHi: string;
  deityEn: string;
  deityHi: string;
  mantraDevanagari: string;
  mantraTranslit: string;
  japaEn: string;
  japaHi: string;
  bestTimeEn: string;
  bestTimeHi: string;
  weekdayEn: string;
  weekdayHi: string;
  releasePracticeEn: string;
  releasePracticeHi: string;
  welcomeRitualEn: string;
  welcomeRitualHi: string;
  daanEn: string;
  daanHi: string;
  meditationEn: string;
  meditationHi: string;
  sankalpaEn: string;
  sankalpaHi: string;
  themeEn: string;
  themeHi: string;
  prosBaseEn: string;
  prosBaseHi: string;
  consBaseEn: string;
  consBaseHi: string;
  precautionEn: string;
  precautionHi: string;
}

const RASHI_EN = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const PLANET_SPIRITUAL_PROFILES: Record<DashaPlanetKey, PlanetSpiritualProfile> = {
  sun: {
    nameEn: 'Sun',
    elementEn: 'Solar Fire',
    elementHi: 'सूर्य तेज (अग्नि)',
    deityEn: 'Lord Surya Narayana & Gayatri',
    deityHi: 'भगवान सूर्य नारायण एवं माँ गायत्री',
    mantraDevanagari: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    mantraTranslit: 'Om Hraam Hreem Hraum Sah Suryaya Namah',
    japaEn: '108 times (1 Mala) facing East',
    japaHi: 'पूर्व दिशा की ओर मुख कर १०८ बार (१ माला)',
    bestTimeEn: 'Within 45 minutes of sunrise',
    bestTimeHi: 'सूर्योदय के ४५ मिनट के भीतर',
    weekdayEn: 'Sunday',
    weekdayHi: 'रविवार',
    releasePracticeEn: 'offer gratitude to elders/mentors and release rigid pride or overwork',
    releasePracticeHi: 'वरिष्ठों/पिता के प्रति कृतज्ञता व्यक्त करें और हठ या अति-थकान का त्याग करें',
    welcomeRitualEn: 'offer Arghya (pure water with a pinch of kumkum/jaggery) to the rising Sun in a copper vessel and recite Aditya Hridaya Stotra (or 11 Gayatri Mantras)',
    welcomeRitualHi: 'ताँबे के लोटे से उगते सूर्य को जल (रोली/गुड़ सहित) अर्पित करें और आदित्य हृदय स्तोत्र या ११ गायत्री मंत्र का पाठ करें',
    daanEn: 'Donate wheat, jaggery (gud), or copper/saffron-colored cloth to someone in need on Sunday morning.',
    daanHi: 'रविवार प्रातः जरूरतमंद को गेहूँ, गुड़ या केसरिया वस्त्र का सात्त्विक दान करें।',
    meditationEn: 'Sit in morning sunlight for 5 minutes visualizing warm golden radiance filling your heart center (Anahata) with calm confidence.',
    meditationHi: 'प्रातः ५ मिनट धूप में बैठकर हृदय-चक्र में सौम्य स्वर्णिम प्रकाश का ध्यान करें जिससे आत्मबल व विनम्रता जागे।',
    sankalpaEn: 'I lead with quiet integrity, clarity, and service—without ego or haste.',
    sankalpaHi: 'मैं विनम्रता, स्पष्टता और सत्यनिष्ठा के साथ अपने कर्तव्यों का नेतृत्व करता हूँ।',
    themeEn: 'Authority, visibility, purposeful leadership, father/mentor alignment, and vitality',
    themeHi: 'आत्मबल, नेतृत्व, मान-प्रतिष्ठा, वरिष्ठों से संवाद और स्पष्ट जीवन-दिशा',
    prosBaseEn: 'Boosts decision-making clarity, leadership recognition, self-respect, and completion of stuck official tasks.',
    prosBaseHi: 'निर्णय-क्षमता, पद-प्रतिष्ठा, आत्मविश्वास और सरकारी/प्रशासनिक कार्यों में स्पष्ट प्रगति लाता है।',
    consBaseEn: 'Can trigger ego clashes with seniors/family, eye/heat fatigue, or impatience if humility slips.',
    consBaseHi: 'अहंकार, वरिष्ठों से मतभेद, शरीर में उष्णता या अधीरता उत्पन्न हो सकती है यदि विनम्रता न रखी जाए।',
    precautionEn: 'Avoid harsh words toward seniors/father, late nights, and pride-driven power struggles during the transition.',
    precautionHi: 'संक्रमण काल में वरिष्ठों/पिता से कटु संवाद, देर रात जागने और अहंकारपूर्ण विवाद से बचें।',
  },
  moon: {
    nameEn: 'Moon',
    elementEn: 'Cooling Water',
    elementHi: 'शीतल जल तत्व',
    deityEn: 'Lord Shiva (Somnath) & Goddess Parvati',
    deityHi: 'भगवान शिव (सोमनाथ) एवं माँ पार्वती',
    mantraDevanagari: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः',
    mantraTranslit: 'Om Shraam Shreem Shraum Sah Chandramase Namah',
    japaEn: '108 times (1 Mala) in quiet evening stillness',
    japaHi: 'संध्या काल में शांत भाव से १०८ बार (१ माला)',
    bestTimeEn: 'Evening twilight or moonlight hours',
    bestTimeHi: 'गोधूलि वेला या रात्रि चंद्र-दर्शन समय',
    weekdayEn: 'Monday',
    weekdayHi: 'सोमवार',
    releasePracticeEn: 'journal lingering emotional heaviness and forgive old household hurts',
    releasePracticeHi: 'मन में दबे पुराने भावनात्मक बोझ को लिखकर शांत करें और पारिवारिक क्षमा-भाव रखें',
    welcomeRitualEn: 'offer pure water or raw milk to Shivlinga (or meditate on Om Namah Shivaya 21 times), drink water from a silver/clean steel tumbler, and seek your mother’s or elders’ blessings',
    welcomeRitualHi: 'शिवलिंग पर शुद्ध जल/कच्चा दूध अर्पित करें (या २१ बार ॐ नमः शिवाय जपें), स्वच्छ पात्र में जल ग्रहण करें और माता का आशीर्वाद लें',
    daanEn: 'Donate white rice, milk, curd, or clean drinking water to elders or travelers on Monday.',
    daanHi: 'सोमवार को चावल, दूध, दही या शुद्ध पेयजल का दान करें।',
    meditationEn: 'Practice 9 slow rounds of Chandra Bhedana / Anulom-Vilom pranayama before sleep to steady emotional tides.',
    meditationHi: 'रात्रि सोने से पहले ९ बार धीमा अनुलोम-विलोम प्राणायाम करें जिससे मन की चंचलता शांत हो।',
    sankalpaEn: 'My mind is calm like still water; I respond with warmth, patience, and emotional clarity.',
    sankalpaHi: 'मेरा मन शांत सरोवर के समान स्थिर है; मैं करुणा और धैर्य से जीवन का स्वागत करता हूँ।',
    themeEn: 'Emotional renewal, home peace, intuition, public goodwill, and inner nourishment',
    themeHi: 'मानसिक शांति, पारिवारिक सुख, संवेदनशीलता, जनसंपर्क और अंतर्ज्ञान',
    prosBaseEn: 'Enhances emotional warmth, creativity, domestic harmony, supportive public relations, and restful travel.',
    prosBaseHi: 'परिवार में मधुरता, कलात्मक कल्पना, जनसहयोग और मानसिक संतुष्टि में वृद्धि करता है।',
    consBaseEn: 'Can amplify overthinking, mood swings, sleep disruption, or taking minor remarks too personally.',
    consBaseHi: 'अति-चिंतन, मनःस्थिति में उतार-चढ़ाव, अनिद्रा या छोटी बातों को हृदय से लगाने की प्रवृत्ति बढ़ सकती है।',
    precautionEn: 'Avoid major emotional or financial decisions late at night or during peak mood fluctuations.',
    precautionHi: 'भावनात्मक आवेश या देर रात के समय कोई बड़ा निर्णय या तनावपूर्ण बहस न करें।',
  },
  mars: {
    nameEn: 'Mars',
    elementEn: 'Dynamic Fire',
    elementHi: 'सक्रिय अग्नि तत्व',
    deityEn: 'Lord Hanuman & Lord Kartikeya',
    deityHi: 'श्री हनुमान जी एवं स्वामी कार्तिकेय',
    mantraDevanagari: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    mantraTranslit: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah',
    japaEn: '108 times (1 Mala) after morning bath',
    japaHi: 'प्रातः स्नान के बाद १०८ बार (१ माला)',
    bestTimeEn: 'Morning 6:30 AM – 8:30 AM',
    bestTimeHi: 'प्रातः ६:३० – ८:३० बजे',
    weekdayEn: 'Tuesday',
    weekdayHi: 'मंगलवार',
    releasePracticeEn: 'discharge pent-up restlessness through brisk walking and let go of defensive grudges',
    releasePracticeHi: 'संयमित व्यायाम से भीतर की अतिरिक्त उग्रता शांत करें और पुराने क्रोध/द्वेष छोड़ दें',
    welcomeRitualEn: 'recite Hanuman Chalisa or Sankat Mochan Ashtak with a ghee/sesame lamp and channel fiery courage into one concrete constructive goal',
    welcomeRitualHi: 'घी/चमेली के दीप के समक्ष श्री हनुमान चालीसा का पाठ करें और अपनी ऊर्जा को किसी एक ठोस रचनात्मक लक्ष्य में समर्पित करें',
    daanEn: 'Donate red lentils (masoor dal), jaggery, or sweet rotis/fruits to workers or animals on Tuesday.',
    daanHi: 'मंगलवार को मसूर दाल, गुड़ या मीठे फल श्रमजीवी जनों को भेंट करें।',
    meditationEn: 'Do 5 minutes of steady rhythmic breathing (4-second inhale, 6-second exhale) to convert raw impulse into focused willpower.',
    meditationHi: '५ मिनट लयबद्ध श्वास-ध्यान (४ सेकंड श्वास लें, ६ सेकंड छोड़ें) करें ताकि आवेग शांत संकल्प में बदले।',
    sankalpaEn: 'My courage is disciplined, my speech is calm, and my energy builds rather than breaks.',
    sankalpaHi: 'मेरा साहस अनुशासित है, मेरी वाणी संयमित है और मेरी ऊर्जा सदैव सृजन करती है।',
    themeEn: 'Courage, decisive execution, property/technical action, physical stamina, and boundary-setting',
    themeHi: 'साहस, त्वरित क्रियान्वयन, भूमि/तकनीकी कार्य, शारीरिक ऊर्जा और दृढ़ संकल्प',
    prosBaseEn: 'Clears long-pending tasks rapidly, builds athletic/technical momentum, and supports property or bold career initiatives.',
    prosBaseHi: 'लंबित कार्यों को गति से पूर्ण करता है, साहस बढ़ाता है और तकनीकी/संपत्ति प्रयासों में सफलता देता है।',
    consBaseEn: 'Risk of short temper, hasty arguments, minor cuts/burnout, or impulsive spending if ungrounded.',
    consBaseHi: 'शीघ्र क्रोध, तीखी बहस, जल्दबाज़ी में चूक, वाहन/शारीरिक थकान या आवेगी निर्णय का जोखिम रहता है।',
    precautionEn: 'Avoid rash driving, heated debates, and impulsive financial bets during the transition window.',
    precautionHi: 'संक्रमण के दिनों में वाहन की तेज गति, तीखी बहस और बिना सोचे जोखिम लेने से बचें।',
  },
  mercury: {
    nameEn: 'Mercury',
    elementEn: 'Adaptive Earth',
    elementHi: 'व्यवहारिक पृथ्वी तत्व',
    deityEn: 'Lord Vishnu (Narayana) & Lord Ganesha',
    deityHi: 'भगवान श्री विष्णु एवं श्री गणेश जी',
    mantraDevanagari: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    mantraTranslit: 'Om Braam Breem Braum Sah Budhaya Namah',
    japaEn: '108 times (1 Mala) with calm focus',
    japaHi: 'एकाग्र मन से १०८ बार (१ माला)',
    bestTimeEn: 'Morning 8:00 AM – 10:00 AM',
    bestTimeHi: 'प्रातः ८:०० – १०:०० बजे',
    weekdayEn: 'Wednesday',
    weekdayHi: 'बुधवार',
    releasePracticeEn: 'declutter pending messages, paperwork, and scattered mental tabs',
    releasePracticeHi: 'लंबित कागज़ात, हिसाब और बिखरे विचारों को व्यवस्थित कर मानसिक स्पष्टता लाएँ',
    welcomeRitualEn: 'recite Vishnu Sahasranama (or 12 names of Ganesha), water a Tulsi or green plant, and write down your top 3 structured priorities',
    welcomeRitualHi: 'विष्णु सहस्रनाम या श्री गणेश स्तुति का पाठ करें, तुलसी/हरे पौधे को जल दें और अपनी ३ प्रमुख योजनाएँ स्पष्ट लिख लें',
    daanEn: 'Donate whole green moong dal, leafy greens, notebooks, or study supplies to students on Wednesday.',
    daanHi: 'बुधवार को साबुत हरी मूँग, हरी सब्ज़ी या विद्यार्थियों को पुस्तकें/लेखन सामग्री दान करें।',
    meditationEn: 'Spend 7 minutes in silent breath-watching away from screens to calm nervous chatter and sharpen discernment.',
    meditationHi: 'मोबाइल/स्क्रीन से दूर ७ मिनट शांत श्वास-ध्यान करें जिससे बौद्धिक थकान हटे और विवेक निखरे।',
    sankalpaEn: 'My thoughts are structured, my words heal and clarify, and every agreement I make is wise.',
    sankalpaHi: 'मेरे विचार स्पष्ट हैं, मेरी वाणी मधुर व सत्य है और मेरे निर्णय विवेकपूर्ण हैं।',
    themeEn: 'Intellect, communication, business deals, learning new skills, finance records, and networking',
    themeHi: 'बुद्धि-कौशल, मधुर संवाद, व्यापारिक समझौते, नई विद्या, लेखा-जोखा और संपर्क विस्तार',
    prosBaseEn: 'Sharpens analytical thinking, writing, negotiations, skill upgrades, and smooth commercial or academic progress.',
    prosBaseHi: 'विश्लेषण, लेखन, व्यापार, नई तकनीक सीखने और प्रभावी संवाद से प्रत्यक्ष लाभ दिलाता है।',
    consBaseEn: 'Can bring over-analysis, nervous exhaustion, scattered multitasking, or misread fine print in contracts.',
    consBaseHi: 'अति-विश्लेषण, एक साथ अनेक कामों से मानसिक थकान या अनुबंधों की शर्तों में चूक की संभावना रहती है।',
    precautionEn: 'Avoid signing documents hastily, gossiping, or juggling too many unprioritized commitments at once.',
    precautionHi: 'बिना ध्यान से पढ़े दस्तावेज़ पर हस्ताक्षर करने, व्यर्थ तर्क और एक साथ कई अधूरे काम शुरू करने से बचें।',
  },
  jupiter: {
    nameEn: 'Jupiter',
    elementEn: 'Expansive Ether',
    elementHi: 'विस्तारकारी आकाश तत्व',
    deityEn: 'Lord Brihaspati, Dakshinamurthy & Shri Vishnu',
    deityHi: 'देवगुरु बृहस्पति, श्री दक्षिणामूर्ति एवं भगवान विष्णु',
    mantraDevanagari: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    mantraTranslit: 'Om Graam Greem Graum Sah Gurave Namah',
    japaEn: '108 times (1 Mala) facing North-East',
    japaHi: 'ईशान कोण (उत्तर-पूर्व) मुख कर १०८ बार (१ माला)',
    bestTimeEn: 'Early morning Brahma-muhurta to 9:00 AM',
    bestTimeHi: 'प्रातः ब्रह्ममुहूर्त से ९:०० बजे तक',
    weekdayEn: 'Thursday',
    weekdayHi: 'गुरुवार',
    releasePracticeEn: 'reflect humbly on recent lessons and express gratitude to teachers or guides',
    releasePracticeHi: 'बीते अनुभवों से सीखे पाठों पर विनम्र चिंतन करें और गुरुजनों का हृदय से आभार मानें',
    welcomeRitualEn: 'apply a subtle turmeric/kesar tilak, read 10 verses of Bhagavad Gita or uplifting scripture, and bow to your spiritual/life mentors',
    welcomeRitualHi: 'हल्दी या केसर का तिलक लगाएँ, श्रीमद्भगवद्गीता या सद्ग्रंथ के १० श्लोक पढ़ें और गुरु-स्मरण करें',
    daanEn: 'Donate chana dal, turmeric, bananas, or educational books to teachers, priests, or students on Thursday.',
    daanHi: 'गुरुवार को चना दाल, हल्दी, केले या ज्ञानवर्धक पुस्तकों का दान करें।',
    meditationEn: 'Meditate 10 minutes on gratitude and Dharma, envisioning ethical abundance expanding to benefit both family and community.',
    meditationHi: '१० मिनट कृतज्ञता व धर्म-ध्यान करें, यह भाव रखते हुए कि आपका ज्ञान व समृद्धि सबके कल्याण में सहायक हो।',
    sankalpaEn: 'I walk the path of wisdom, generosity, and ethical growth; right guidance arrives effortlessly.',
    sankalpaHi: 'मैं विवेक, उदारता और धर्मसम्मत उन्नति के मार्ग पर अग्रसर हूँ; मुझे सदैव सद्मार्ग प्राप्त होता है।',
    themeEn: 'Wisdom, blessings, higher learning, wealth expansion, mentorship, family auspiciousness, and faith',
    themeHi: 'प्रज्ञा, गुरु-कृपा, उच्च ज्ञान, सात्त्विक समृद्धि, पारिवारिक मांगलिक कार्य और आध्यात्मिक उत्थान',
    prosBaseEn: 'Opens doors to wise mentors, financial stability, academic/spiritual growth, marriage/family harmony, and ethical prestige.',
    prosBaseHi: 'योग्य मार्गदर्शन, आर्थिक विस्तार, उच्च शिक्षा, पारिवारिक शुभ कार्य और समाज में सम्मान दिलाता है।',
    consBaseEn: 'Watch against over-optimism, complacent procrastination, excessive rich food, or over-promising beyond capacity.',
    consBaseHi: 'अति-आत्मविश्वास, आलस्य, मीठे/भारी भोजन की अधिकता या क्षमता से अधिक वादे करने से सावधान रहें।',
    precautionEn: 'Avoid taking blessings for granted, neglecting physical exercise, or giving unsolicited moral advice.',
    precautionHi: 'आलस्य में अवसर गँवाने, नियमित व्यायाम छोड़ने और अनावश्यक उपदेश देने से बचें।',
  },
  venus: {
    nameEn: 'Venus',
    elementEn: 'Harmonious Water',
    elementHi: 'सौम्य जल तत्व',
    deityEn: 'Goddess Mahalakshmi & Maa Tripura Sundari',
    deityHi: 'माँ महालक्ष्मी एवं माँ श्री विद्या',
    mantraDevanagari: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    mantraTranslit: 'Om Draam Dreem Draum Sah Shukraya Namah',
    japaEn: '108 times (1 Mala) in a clean, fragrant space',
    japaHi: 'स्वच्छ व सुगंधित स्थान पर १०८ बार (१ माला)',
    bestTimeEn: 'Morning sunrise or Friday evening lamp-lighting',
    bestTimeHi: 'प्रातः काल या शुक्रवार संध्या दीप प्रज्वलन समय',
    weekdayEn: 'Friday',
    weekdayHi: 'शुक्रवार',
    releasePracticeEn: 'tidy your living space and release unspoken resentment in close relationships',
    releasePracticeHi: 'अपने घर/कार्यस्थल को स्वच्छ करें और संबंधों में जमी पुरानी शिकायतों को क्षमा कर मुक्त करें',
    welcomeRitualEn: 'light a pure ghee diya before Maa Lakshmi, recite Sri Suktam (or Kanakadhara verses), and honor your spouse or women in the family with warmth',
    welcomeRitualHi: 'माँ लक्ष्मी के समक्ष शुद्ध घी का दीप जलाएँ, श्री सूक्त का पाठ करें और जीवनसाथी/परिवार की स्त्रियों का सम्मान करें',
    daanEn: 'Donate white sweets (kheer/mishri), fragrant white flowers, rice, or clean clothes on Friday.',
    daanHi: 'शुक्रवार को सफेद मिठाई/खीर, सुगंधित पुष्प, चावल या स्वच्छ वस्त्र का दान करें।',
    meditationEn: 'Spend 5 minutes cultivating heartfelt appreciation for beauty, art, and three blessings already present in your life.',
    meditationHi: '५ मिनट हृदय में कृतज्ञता व सौंदर्य-बोध का ध्यान करें और जीवन के तीन वर्तमान वरदानों का धन्यवाद दें।',
    sankalpaEn: 'I welcome grace, creativity, harmonious love, and balanced prosperity with a grateful heart.',
    sankalpaHi: 'मैं कृतज्ञ हृदय से सौहार्द, रचनात्मकता, मधुर प्रेम और संतुलित समृद्धि का स्वागत करता हूँ।',
    themeEn: 'Relationships, creative beauty, financial comfort, diplomacy, artistic refinement, and joy',
    themeHi: 'संबंधों की मधुरता, कला-सृजन, सुख-सुविधा, आर्थिक सौहार्द और हृदय की प्रसन्नता',
    prosBaseEn: 'Nurtures love, partnership harmony, aesthetic/brand work, financial inflow, and gracious social goodwill.',
    prosBaseHi: 'दांपत्य/साझेदारी में प्रेम, कलात्मक सफलता, आय-सुविधा और सामाजिक आकर्षण को बढ़ाता है।',
    consBaseEn: 'Can invite luxury overspending, comfort-seeking inertia, or over-idealizing people without clear boundaries.',
    consBaseHi: 'दिखावे/सुख-सुविधा पर अधिक खर्च, आलस्य या रिश्तों में अवास्तविक अपेक्षाओं से निराशा हो सकती है।',
    precautionEn: 'Avoid impulse luxury purchases, sugar indulgence, and ignoring practical boundaries in partnerships.',
    precautionHi: 'अनावश्यक विलासिता पर व्यय, मीठे का अति सेवन और संबंधों में स्पष्ट संवाद की अनदेखी से बचें।',
  },
  saturn: {
    nameEn: 'Saturn',
    elementEn: 'Structured Air',
    elementHi: 'अनुशासित वायु तत्व',
    deityEn: 'Lord Shiva, Lord Hanuman & Shani Dev',
    deityHi: 'भगवान शिव, श्री हनुमान जी एवं न्यायदेव शनि',
    mantraDevanagari: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    mantraTranslit: 'Om Praam Preem Praum Sah Shanaishcharaya Namah',
    japaEn: '108 times (1 Mala) facing West in the evening',
    japaHi: 'संध्या समय पश्चिम मुख कर १०८ बार (१ माला)',
    bestTimeEn: 'Evening after sunset (Sandhya Kaal)',
    bestTimeHi: 'सूर्यास्त के पश्चात संध्या काल में',
    weekdayEn: 'Saturday',
    weekdayHi: 'शनिवार',
    releasePracticeEn: 'accept delays calmly without bitterness and clear overdue duties honestly',
    releasePracticeHi: 'विलंब के प्रति कटुता छोड़कर धैर्य अपनाएँ और लंबित कर्तव्यों को ईमानदारी से पूरा करें',
    welcomeRitualEn: 'light a sesame/mustard oil lamp under a Peepal tree or home altar at dusk, recite Dasharatha Shani Stotra or Maha Mrityunjaya Mantra 11 times, and commit to one steady daily discipline',
    welcomeRitualHi: 'संध्या समय तिल या सरसों के तेल का दीप जलाएँ, दशरथकृत शनि स्तोत्र या ११ बार महामृत्युंजय मंत्र जपें और एक नियमित अनुशासन का संकल्प लें',
    daanEn: 'Donate black sesame (til), mustard oil, urad dal, warm blankets, or dignified meals to laborers and elderly people on Saturday.',
    daanHi: 'शनिवार को काले तिल, सरसों तेल, उड़द दाल या श्रमजीवी व वृद्धजनों को सम्मानपूर्वक भोजन/वस्त्र भेंट करें।',
    meditationEn: 'Sit upright in quiet stillness for 10 minutes focusing on slow exhalation—embracing patience, endurance, and karmic maturity.',
    meditationHi: '१० मिनट मेरुदंड सीधा रखकर शांत ध्यान करें—धैर्य, विनम्रता और दीर्घकालिक कर्म-शुद्धि का भाव जगाएँ।',
    sankalpaEn: 'Through patient discipline, honesty, and humble service, I build foundations that endure for decades.',
    sankalpaHi: 'धैर्य, सत्यनिष्ठा और विनम्र कर्म के द्वारा मैं अपने जीवन की स्थायी व अडिग नींव गढ़ता हूँ।',
    themeEn: 'Karmic maturity, long-term career structure, patience, accountability, and lasting mastery',
    themeHi: 'धैर्य, कर्म-शुद्धि, दीर्घकालिक करियर स्थिरता, अनुशासन और स्थायी परिपक्वता',
    prosBaseEn: 'Rewards disciplined effort with durable promotions, real estate/savings stability, deep mastery, and unshakeable respect.',
    prosBaseHi: 'नियमित परिश्रम से स्थायी पदोन्नति, बचत/संपत्ति स्थिरता और दीर्घकालिक सम्मान प्रदान करता है।',
    consBaseEn: 'Feels slower or heavier initially—may bring extra workload, joint stiffness, or fear-based pessimism if discipline wavers.',
    consBaseHi: 'प्रारंभ में कार्यों की गति धीमी लग सकती है; अतिरिक्त जिम्मेदारी, जोड़ों की थकान या निराशा से बचना होगा।',
    precautionEn: 'Never take unethical shortcuts, disrespect helpers/subordinates, or abandon your sleep/exercise routine.',
    precautionHi: 'अनैतिक शॉर्टकट लेने, सहायकों/कर्मचारियों के अनादर और नियमित दिनचर्या तोड़ने से सख्ती से बचें।',
  },
  rahu: {
    nameEn: 'Rahu',
    elementEn: 'Electrifying Air',
    elementHi: 'तीव्र वायु तत्व',
    deityEn: 'Goddess Durga & Goddess Saraswati',
    deityHi: 'माँ दुर्गा एवं माँ सरस्वती',
    mantraDevanagari: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
    mantraTranslit: 'Om Bhraam Bhreem Bhraum Sah Rahave Namah',
    japaEn: '108 times (1 Mala) in quiet twilight',
    japaHi: 'संध्या काल में शांत भाव से १०८ बार (१ माला)',
    bestTimeEn: 'Evening twilight (around sunset)',
    bestTimeHi: 'सूर्यास्त के आसपास संध्या समय',
    weekdayEn: 'Saturday / Wednesday',
    weekdayHi: 'शनिवार / बुधवार',
    releasePracticeEn: 'unplug from digital noise and verify assumptions with grounded facts',
    releasePracticeHi: 'भ्रामक सूचनाओं व डिजिटल शोर से विराम लें और हर निर्णय को ठोस तथ्यों पर परखें',
    welcomeRitualEn: 'recite Durga Chalisa (or 32 Names of Maa Durga), burn mild camphor/dhoop to clear stagnant home air, and anchor big ambitions to a written realistic checklist',
    welcomeRitualHi: 'दुर्गा चालीसा (या माँ दुर्गा के ३२ नाम) का पाठ करें, घर में कपूर/धूप प्रज्वलित करें और अपनी बड़ी महत्वाकांक्षा को लिखित यथार्थ योजना से जोड़ें',
    daanEn: 'Feed birds/stray dogs or donate black/blue blankets, coconuts, or whole grains to underprivileged families.',
    daanHi: 'पक्षियों/श्वान को भोजन दें तथा जरूरतमंदों को नारियल, कंबल या अनाज दान करें।',
    meditationEn: 'Practice 8 minutes of grounded breath awareness while sitting on a mat/earth—calming restless cravings and illusion.',
    meditationHi: 'आसन पर बैठकर ८ मिनट स्थिर श्वास-ध्यान करें जिससे अनावश्यक बेचैनी, भ्रम और लालसा शांत हो।',
    sankalpaEn: 'I innovate boldly while staying anchored in truth, simplicity, and clear discernment.',
    sankalpaHi: 'मैं सत्य, सरलता और सजग विवेक में स्थिर रहकर नवीन व सार्थक उन्नति करता हूँ।',
    themeEn: 'Unconventional breakthroughs, foreign/tech expansion, rapid ambition, and discernment tests',
    themeHi: 'नवीन प्रयोग, तकनीक/विदेश अवसर, तीव्र महत्वाकांक्षा और विवेक की कसौटी',
    prosBaseEn: 'Unlocks sudden breakthroughs, modern tech/global reach, bold career pivots, and unconventional income streams.',
    prosBaseHi: 'अचानक बड़े अवसर, आधुनिक तकनीक/विदेश से लाभ और लीक से हटकर तेज़ प्रगति दिलाता है।',
    consBaseEn: 'Can stir restlessness, comparison anxiety, speculative illusions, or confusing advice from unreliable people.',
    consBaseHi: 'मानसिक उधेड़बुन, दूसरों से तुलना, भ्रामक योजनाओं या अविश्वसनीय सलाह से भटकाव का जोखिम रहता है।',
    precautionEn: 'Avoid get-rich-quick schemes, secret commitments, intoxicants, and hasty trust during this transition.',
    precautionHi: 'शीघ्र लाभ के लुभावने झांसों, गुप्त समझौतों, नशे और जल्दबाज़ी में विश्वास करने से बचें।',
  },
  ketu: {
    nameEn: 'Ketu',
    elementEn: 'Subtle Mystic Fire',
    elementHi: 'सूक्ष्म मोक्ष अग्नि',
    deityEn: 'Lord Ganesha & Lord Shiva (Adiyogi)',
    deityHi: 'श्री गणेश जी एवं भगवान शिव',
    mantraDevanagari: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
    mantraTranslit: 'Om Sraam Sreem Sraum Sah Ketave Namah',
    japaEn: '108 times (1 Mala) in quiet morning stillness',
    japaHi: 'प्रातः मौन में १०८ बार (१ माला)',
    bestTimeEn: 'Early morning dawn (Brahma-muhurta)',
    bestTimeHi: 'प्रातः ब्रह्ममुहूर्त या सूर्योदय से पूर्व',
    weekdayEn: 'Tuesday / Thursday',
    weekdayHi: 'मंगलवार / गुरुवार',
    releasePracticeEn: 'consciously let go of one outdated habit, attachment, or draining obligation',
    releasePracticeHi: 'किसी एक पुरानी व्यर्थ आदत, मोह या ऊर्जा खींचने वाले बंधन को सहज भाव से छोड़ दें',
    welcomeRitualEn: 'recite Sankata Nashana Ganesha Stotra (or 21 rounds of Om Gam Ganapataye Namah), spend 10 minutes in silent contemplation, and offer food to dogs/birds',
    welcomeRitualHi: 'संकटनाशन गणेश स्तोत्र (या २१ बार ॐ गं गणपतये नमः) का पाठ करें, १० मिनट मौन ध्यान करें और मूक जीवों को भोजन दें',
    daanEn: 'Donate multi-colored/warm blankets, sesame seeds, or wholesome food to spiritual seekers, dogs, or shelters.',
    daanHi: 'जरूरतमंदों को कंबल, तिल या सात्त्विक भोजन तथा मूक जीवों (श्वान/पक्षी) को अन्न दें।',
    meditationEn: 'Sit in 10 minutes of effortless silent awareness (Ajapa / Vipassana)—observing thoughts pass without clinging.',
    meditationHi: '१० मिनट सहज मौन ध्यान करें—विचारों को बिना पकड़े साक्षी भाव से देखते रहें।',
    sankalpaEn: 'I release what no longer serves my soul and trust deep intuition, inner freedom, and quiet mastery.',
    sankalpaHi: 'जो मेरे आत्म-विकास के अनुकूल नहीं है उसे मैं सहज छोड़ता हूँ और शांत अंतर्ज्ञान पर विश्वास रखता हूँ।',
    themeEn: 'Spiritual insight, deep research, detachment from clutter, inner purification, and karmic closure',
    themeHi: 'अंतर्मुखी प्रज्ञा, गहन शोध, व्यर्थ मोह से मुक्ति, आध्यात्मिक परिपक्वता और आंतरिक शुद्धि',
    prosBaseEn: 'Deepens intuition, technical/spiritual research mastery, emotional freedom from trivial drama, and authentic inner peace.',
    prosBaseHi: 'अंतर्ज्ञान, गहन शोध, आध्यात्मिक शांति और अनावश्यक तनाव से सच्ची मुक्ति प्रदान करता है।',
    consBaseEn: 'May create temporary detachment from routine work, sudden plan changes, or feeling misunderstood socially.',
    consBaseHi: 'दैनिक कार्यों से अस्थायी अरुचि, अचानक योजना परिवर्तन या लोगों से अलगाव का अनुभव हो सकता है।',
    precautionEn: 'Avoid abrupt resignations or isolating yourself completely; keep daily anchors steady while going inward.',
    precautionHi: 'अचानक आवेग में काम छोड़ने या अपनों से पूर्णतः कटने से बचें; भीतर की शांति के साथ व्यावहारिक आधार बनाए रखें।',
  },
};

function formatDateEn(d: Date): string {
  return d.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatSpanEn(totalDays: number): string {
  const days = Math.max(1, Math.round(totalDays));
  if (days < 45) return `${days}d`;
  const years = Math.floor(days / 365.2425);
  const rem = Math.max(0, Math.round(days - years * 365.2425));
  const months = Math.floor(rem / 30.437);
  const remDays = Math.max(0, Math.round(rem - months * 30.437));
  const parts: string[] = [];
  if (years > 0) parts.push(`${years}y`);
  if (months > 0) parts.push(`${months}m`);
  if (years === 0 && remDays > 0) parts.push(`${remDays}d`);
  return parts.join(' ') || `${days}d`;
}

function formatSpanHi(totalDays: number): string {
  const days = Math.max(1, Math.round(totalDays));
  if (days < 45) return `${days} दिन`;
  const years = Math.floor(days / 365.2425);
  const rem = Math.max(0, Math.round(days - years * 365.2425));
  const months = Math.floor(rem / 30.437);
  const remDays = Math.max(0, Math.round(rem - months * 30.437));
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} वर्ष`);
  if (months > 0) parts.push(`${months} माह`);
  if (years === 0 && remDays > 0) parts.push(`${remDays} दिन`);
  return parts.join(' ') || `${days} दिन`;
}

function evaluateHouseAxis(fromHouse: number, toHouse: number): {
  distance: number;
  labelEn: string;
  labelHi: string;
  tier: 'supportive' | 'dynamic' | 'challenging';
} {
  const dist = ((toHouse - fromHouse + 12) % 12) + 1;
  if (dist === 1) {
    return {
      distance: dist,
      labelEn: '1/1 Conjunction Axis (Unified Focus)',
      labelHi: '१/१ युति अक्ष (एकीकृत ऊर्जा)',
      tier: 'supportive',
    };
  }
  if (dist === 5 || dist === 9) {
    return {
      distance: dist,
      labelEn: '5/9 Trikona Axis (Fortune & Grace)',
      labelHi: '५/९ त्रिकोण अक्ष (भाग्य व सहज लाभ)',
      tier: 'supportive',
    };
  }
  if (dist === 3 || dist === 11) {
    return {
      distance: dist,
      labelEn: '3/11 Upachaya Axis (Effort & Gains)',
      labelHi: '३/११ उपचय अक्ष (पराक्रम व आय वृद्धि)',
      tier: 'supportive',
    };
  }
  if (dist === 4 || dist === 10 || dist === 7) {
    return {
      distance: dist,
      labelEn: dist === 7 ? '1/7 Samasaptaka Axis (Mirror & Partnership)' : '4/10 Kendra Axis (Active Karma)',
      labelHi: dist === 7 ? '१/७ समसप्तक अक्ष (साझेदारी व संतुलन)' : '४/१० केंद्र अक्ष (सक्रिय कर्म-अक्ष)',
      tier: 'dynamic',
    };
  }
  if (dist === 2 || dist === 12) {
    return {
      distance: dist,
      labelEn: '2/12 Dwirdwadasha Axis (Expense & Adjustment)',
      labelHi: '२/१२ द्विर्द्वादश अक्ष (व्यय व समायोजन)',
      tier: 'challenging',
    };
  }
  return {
    distance: dist,
    labelEn: '6/8 Shadashtaka Axis (Deep Friction & Transformation)',
    labelHi: '६/८ षडाष्टक अक्ष (परीक्षा व गहन रूपांतरण)',
    tier: 'challenging',
  };
}

// High-sensitivity classical transition pairs (famous planetary handoffs)
const SENSITIVE_HANDOFF_PAIRS = new Set<string>([
  'ketu-venus',
  'mars-rahu',
  'rahu-jupiter',
  'jupiter-saturn',
  'saturn-mercury',
  'mercury-ketu',
  'sun-moon',
  'saturn-rahu',
  'rahu-saturn',
  'mars-saturn',
  'saturn-mars',
]);

function buildTransitionAnalysis(params: {
  level: 'antardasha' | 'pratyantardasha';
  mahaPlanet: DashaPlanetMeta;
  antarPlanet: DashaPlanetMeta;
  fromPlanet: DashaPlanetMeta;
  toPlanet: DashaPlanetMeta;
  transitionDate: Date;
  kundali: KundaliData;
  referenceDate: Date;
}): DashaTransitionAnalysis {
  const {
    level,
    mahaPlanet,
    antarPlanet,
    fromPlanet,
    toPlanet,
    transitionDate,
    kundali,
    referenceDate,
  } = params;

  const fromSpec = PLANET_SPIRITUAL_PROFILES[fromPlanet.key];
  const toSpec = PLANET_SPIRITUAL_PROFILES[toPlanet.key];
  const fromNatal = kundali.planets.find((p) => p.key === (fromPlanet.key as PlanetKey));
  const toNatal = kundali.planets.find((p) => p.key === (toPlanet.key as PlanetKey));

  const fromH = fromNatal?.house ?? 1;
  const toH = toNatal?.house ?? 1;
  const axis = evaluateHouseAxis(fromH, toH);

  // Sandhi window: ±12 days for Antardasha shifts, ±3 days for Pratyantardasha shifts
  const sandhiHalfDays = level === 'antardasha' ? 12 : 3;
  const sandhiStartDate = new Date(transitionDate.getTime() - sandhiHalfDays * MS_PER_DAY);
  const sandhiEndDate = new Date(transitionDate.getTime() + sandhiHalfDays * MS_PER_DAY);

  const daysFromRef = Math.round((transitionDate.getTime() - referenceDate.getTime()) / MS_PER_DAY);
  const isInSandhiWindow = Math.abs(daysFromRef) <= sandhiHalfDays;

  const pairKey = `${fromPlanet.key}-${toPlanet.key}`;
  const isClassicSensitive = SENSITIVE_HANDOFF_PAIRS.has(pairKey);
  const toIsDusthana = toH === 6 || toH === 8 || toH === 12;

  let severity: TransitionSeverity = 'smooth';
  if (axis.tier === 'challenging' || isClassicSensitive || (level === 'antardasha' && toIsDusthana)) {
    severity = axis.tier === 'challenging' && (isClassicSensitive || toIsDusthana)
      ? 'sandhi-caution'
      : 'pivotal';
  }
  if (axis.distance === 6 || axis.distance === 8) {
    severity = 'sandhi-caution';
  }

  const severityLabelEn =
    severity === 'sandhi-caution'
      ? 'High-Sensitivity Dasha Sandhi'
      : severity === 'pivotal'
        ? 'Pivotal Energetic Shift'
        : 'Smooth Planetary Handoff';
  const severityLabelHi =
    severity === 'sandhi-caution'
      ? 'अति-संवेदनशील दशा संधि काल'
      : severity === 'pivotal'
        ? 'महत्वपूर्ण ऊर्जा परिवर्तन'
        : 'सुगम ग्रह संक्रांति';

  const shiftMeaningEn =
    `As ${fromSpec.nameEn} (House ${fromH}, ${fromSpec.elementEn}) hands over governance to ${toSpec.nameEn} (House ${toH}, ${toSpec.elementEn}) along a ${axis.labelEn.split(' (')[0]}, your daily focus shifts from ${fromSpec.themeEn.toLowerCase()} toward ${toSpec.themeEn.toLowerCase()}. ` +
    (severity === 'sandhi-caution'
      ? `Because this is a sensitive Sandhi window (${sandhiHalfDays * 2}-day overlap), expect temporary restlessness or unexpected schedule turns while the two energies recalibrate.`
      : severity === 'pivotal'
        ? `This is an active turning point—consciously close pending ${fromSpec.nameEn} tasks before stepping into new ${toSpec.nameEn} initiatives.`
        : `These two planetary currents bridge gracefully, supporting steady momentum with minimal friction.`);

  const shiftMeaningHi =
    `जब ${fromPlanet.nameHi} (${fromH}वाँ भाव, ${fromSpec.elementHi}) अपना प्रभाव ${toPlanet.nameHi} (${toH}वाँ भाव, ${toSpec.elementHi}) को ${axis.labelHi.split(' (')[0]} पर सौंपते हैं, तब जीवन का केंद्र ${fromSpec.themeHi} से हटकर ${toSpec.themeHi} की ओर मुड़ता है। ` +
    (severity === 'sandhi-caution'
      ? `यह संवेदनशील दशा संधि (${sandhiHalfDays * 2} दिन का संक्रमण काल) है—दोनों ग्रहों की ऊर्जा समायोजित होते समय अस्थायी बेचैनी या अचानक बदलाव आ सकते हैं, अतः धैर्य व साधना अत्यंत लाभकारी रहेगी।`
      : severity === 'pivotal'
        ? `यह महत्वपूर्ण मोड़ है—${fromPlanet.nameHi} से जुड़े लंबित काम समेटकर सजगता से ${toPlanet.nameHi} के नए अवसर स्वीकार करें।`
        : `दोनों ग्रहों की ऊर्जा सहजता से जुड़ती है, जिससे बिना बड़े अवरोध के निरंतर प्रगति मिलती है।`);

  const bridgeDurationEn = level === 'antardasha' ? '7-day Sandhi Bridge (3 days before to 3 days after shift)' : '3-day Micro-Sandhi Bridge (day before, shift day, day after)';
  const bridgeDurationHi = level === 'antardasha' ? '७-दिवसीय संधि सेतु साधना (संक्रमण से ३ दिन पूर्व से ३ दिन बाद तक)' : '३-दिवसीय सूक्ष्म-संधि साधना (संक्रमण से १ दिन पूर्व, उस दिन व १ दिन बाद)';

  const sandhiRitualEn = `${bridgeDurationEn}: First close ${fromSpec.nameEn} gracefully—${fromSpec.releasePracticeEn}. Then welcome ${toSpec.nameEn}—${toSpec.welcomeRitualEn}.`;
  const sandhiRitualHi = `${bridgeDurationHi}: पहले ${fromPlanet.nameHi} का कृतज्ञतापूर्वक समापन करें—${fromSpec.releasePracticeHi}। फिर ${toPlanet.nameHi} के स्वागत हेतु ${toSpec.welcomeRitualHi}।`;

  const toLocalDateKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const id = `trans-${level}-${mahaPlanet.key}-${antarPlanet.key}-${fromPlanet.key}-to-${toPlanet.key}-${toLocalDateKey(transitionDate)}`;

  return {
    id,
    level,
    mahaPlanet,
    antarPlanet,
    fromPlanet,
    toPlanet,
    transitionDate,
    transitionDateStrEn: formatDateEn(transitionDate),
    transitionDateStrHi: formatShortHindiDate(transitionDate),
    sandhiStartDate,
    sandhiEndDate,
    sandhiWindowEn: `${formatDateEn(sandhiStartDate)} – ${formatDateEn(sandhiEndDate)}`,
    sandhiWindowHi: `${formatShortHindiDate(sandhiStartDate)} – ${formatShortHindiDate(sandhiEndDate)}`,
    daysFromRef,
    isInSandhiWindow,
    severity,
    severityLabelEn,
    severityLabelHi,
    elementShiftEn: `${fromSpec.elementEn} → ${toSpec.elementEn}`,
    elementShiftHi: `${fromSpec.elementHi} → ${toSpec.elementHi}`,
    houseAxisEn: `H${fromH} → H${toH} · ${axis.labelEn}`,
    houseAxisHi: `भाव ${fromH} → भाव ${toH} · ${axis.labelHi}`,
    shiftMeaningEn,
    shiftMeaningHi,
    remedy: {
      remedyId: `sandhi-remedy-${id}`,
      deityEn: toSpec.deityEn,
      deityHi: toSpec.deityHi,
      mantraDevanagari: toSpec.mantraDevanagari,
      mantraTranslit: toSpec.mantraTranslit,
      japaCountEn: toSpec.japaEn,
      japaCountHi: toSpec.japaHi,
      bestTimeEn: toSpec.bestTimeEn,
      bestTimeHi: toSpec.bestTimeHi,
      weekdayEn: toSpec.weekdayEn,
      weekdayHi: toSpec.weekdayHi,
      sandhiRitualEn,
      sandhiRitualHi,
      daanEn: toSpec.daanEn,
      daanHi: toSpec.daanHi,
      meditationEn: toSpec.meditationEn,
      meditationHi: toSpec.meditationHi,
      sankalpaEn: toSpec.sankalpaEn,
      sankalpaHi: toSpec.sankalpaHi,
      precautionEn: toSpec.precautionEn,
      precautionHi: toSpec.precautionHi,
    },
  };
}

function evaluateTone(
  natalHouse: number,
  dignity: string | undefined,
  isYogakaraka: boolean,
  isBadhakesh: boolean,
  axisTier: 'supportive' | 'dynamic' | 'challenging'
): { tone: PeriodTone; labelEn: string; labelHi: string } {
  let score = 0;
  if ([1, 4, 5, 7, 9, 10, 11].includes(natalHouse)) score += 2;
  if ([6, 8, 12].includes(natalHouse)) score -= 2;
  if (dignity === 'exalted' || dignity === 'own') score += 2;
  if (dignity === 'debilitated' || dignity === 'enemy') score -= 1;
  if (isYogakaraka) score += 2;
  if (isBadhakesh) score -= 1;
  if (axisTier === 'supportive') score += 1;
  if (axisTier === 'challenging') score -= 2;

  if (score >= 3) {
    return { tone: 'auspicious', labelEn: 'Auspicious Growth', labelHi: 'शुभ व उन्नतिकारक' };
  }
  if (score >= 0) {
    return { tone: 'balanced', labelEn: 'Balanced Progress', labelHi: 'संतुलित प्रगति' };
  }
  if (score >= -2) {
    return { tone: 'transformative', labelEn: 'Active Effort & Shift', labelHi: 'परिश्रम व रूपांतरण' };
  }
  return { tone: 'sensitive', labelEn: 'Sensitive — Needs Sadhana', labelHi: 'संवेदनशील — साधना आवश्यक' };
}

function getDignityEn(dignity: string | undefined, hasNeechaBhanga?: boolean): string {
  if (hasNeechaBhanga) return 'Neecha Bhanga';
  switch (dignity) {
    case 'exalted':
      return 'Exalted';
    case 'own':
      return 'Own Sign';
    case 'friend':
      return 'Friendly';
    case 'neutral':
      return 'Neutral';
    case 'enemy':
      return 'Enemy Sign';
    case 'debilitated':
      return 'Debilitated';
    default:
      return 'Balanced';
  }
}

/**
 * Computes all Pratyantardasha sub-periods (up to 9) for ANY Mahadasha + Antardasha pair,
 * enriched with natal chart analysis and exact Sandhi transition remedies.
 */
function buildPratyantardashaTimelineForAntardashaCore(params: {
  kundali: KundaliData;
  maha: MahadashaPeriod;
  antar: AntardashaPeriod;
  referenceDate: Date;
}): PratyantardashaTimelineItem[] {
  const { kundali, maha, antar, referenceDate } = params;
  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);

  const antarPlanetIdx = VIMSHOTTARI_PLANETS.findIndex((p) => p.key === antar.planet.key);
  const fullAntarMs = ((maha.planet.years * antar.planet.years) / 120) * MS_PER_YEAR;
  const antarVirtualStartMs = antar.endDate.getTime() - fullAntarMs;
  const antarDisplayStartMs = antar.startDate.getTime();
  const refMs = referenceDate.getTime();

  const antarNatal = kundali.planets.find((p) => p.key === (antar.planet.key as PlanetKey));
  const antarHouse = antarNatal?.house ?? 1;

  const items: PratyantardashaTimelineItem[] = [];
  let cursorMs = antarVirtualStartMs;
  let prevPlanet: DashaPlanetMeta | null = null;

  for (let k = 0; k < 9; k++) {
    const pIdx = (antarPlanetIdx + k) % 9;
    const pPlanet = VIMSHOTTARI_PLANETS[pIdx];
    const pratMs = (fullAntarMs * pPlanet.years) / 120;
    const pRawStart = cursorMs;
    const pRawEnd = cursorMs + pratMs;
    cursorMs = pRawEnd;

    if (pRawEnd <= antarDisplayStartMs) {
      prevPlanet = pPlanet;
      continue;
    }

    const startMs = Math.max(pRawStart, antarDisplayStartMs);
    const endMs = pRawEnd;
    const startDate = new Date(startMs);
    const endDate = new Date(endMs);
    const durationDays = Math.max(1, Math.round((endMs - startMs) / MS_PER_DAY));

    const status: PeriodStatus =
      refMs >= endMs ? 'completed' : refMs >= startMs ? 'active' : 'upcoming';
    const progressPct =
      status === 'completed'
        ? 100
        : status === 'upcoming'
          ? 0
          : Math.max(1, Math.min(99, Math.round(((refMs - startMs) / Math.max(1, endMs - startMs)) * 100)));

    const daysUntilStart = Math.max(0, Math.round((startMs - refMs) / MS_PER_DAY));
    const daysRemaining = status === 'completed' ? 0 : Math.max(0, Math.round((endMs - refMs) / MS_PER_DAY));

    const pNatal = kundali.planets.find((p) => p.key === (pPlanet.key as PlanetKey));
    const pHouse = pNatal?.house ?? 1;
    const pRashiIdx = pNatal?.rashiIndex ?? 0;
    const pSpec = PLANET_SPIRITUAL_PROFILES[pPlanet.key];
    const axis = evaluateHouseAxis(antarHouse, pHouse);

    const sb = shadbala.planets[pPlanet.key as SevenGrahaKey];
    const shadbalaPct = sb ? Math.round(sb.strengthRatio * 100) : null;
    const isYogakaraka = functional.yogakarakaKeys.includes(pPlanet.key as SevenGrahaKey);
    const isBadhakesh = functional.badhakeshKey === (pPlanet.key as SevenGrahaKey);

    const toneInfo = evaluateTone(pHouse, pNatal?.dignity, isYogakaraka, isBadhakesh, axis.tier);

    // If k === 0 (opening PD of an Antardasha), incoming transition is from previous AD's last planet or same opening trigger
    const transitionFromPrev = prevPlanet
      ? buildTransitionAnalysis({
          level: 'pratyantardasha',
          mahaPlanet: maha.planet,
          antarPlanet: antar.planet,
          fromPlanet: prevPlanet,
          toPlanet: pPlanet,
          transitionDate: startDate,
          kundali,
          referenceDate,
        })
      : null;

    items.push({
      id: `pd-${maha.planet.key}-${antar.planet.key}-${pPlanet.key}-${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`,
      mahaPlanet: maha.planet,
      antarPlanet: antar.planet,
      planet: pPlanet,
      previousPlanet: prevPlanet,
      startDate,
      endDate,
      startStrEn: formatDateEn(startDate),
      endStrEn: formatDateEn(endDate),
      startStrHi: formatShortHindiDate(startDate),
      endStrHi: formatShortHindiDate(endDate),
      durationDays,
      durationLabelEn: formatSpanEn(durationDays),
      durationLabelHi: formatSpanHi(durationDays),
      status,
      progressPct,
      daysUntilStart,
      daysRemaining,
      natalHouse: pHouse,
      natalRashiEn: RASHI_EN[pRashiIdx],
      natalRashiHi: pNatal?.rashiNameHi ?? '',
      dignityEn: getDignityEn(pNatal?.dignity, pNatal?.hasNeechaBhanga),
      dignityHi: pNatal?.hasNeechaBhanga ? 'नीच भंग' : pNatal?.dignityLabelHi ?? 'सम',
      shadbalaPct,
      axisFromAntarEn: axis.labelEn,
      axisFromAntarHi: axis.labelHi,
      tone: toneInfo.tone,
      toneLabelEn: toneInfo.labelEn,
      toneLabelHi: toneInfo.labelHi,
      lifeThemeEn: `House ${pHouse} (${RASHI_EN[pRashiIdx]}) activation: ${pSpec.themeEn}.`,
      lifeThemeHi: `भाव ${pHouse} (${pNatal?.rashiNameHi ?? ''}) सक्रियता: ${pSpec.themeHi}।`,
      prosEn: pSpec.prosBaseEn,
      prosHi: pSpec.prosBaseHi,
      consEn: pSpec.consBaseEn,
      consHi: pSpec.consBaseHi,
      transitionFromPrev,
    });

    prevPlanet = pPlanet;
  }

  return items;
}

/**
 * Computes full Antardasha + nested Pratyantardasha timeline for a selected Mahadasha,
 * including every Antardasha-to-Antardasha transition & remedy.
 */
function buildFullAntardashaTimelineCore(params: {
  kundali: KundaliData;
  maha: MahadashaPeriod;
  referenceDate: Date;
}): AntardashaTimelineItem[] {
  const { kundali, maha, referenceDate } = params;
  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);

  const mahaNatal = kundali.planets.find((p) => p.key === (maha.planet.key as PlanetKey));
  const mahaHouse = mahaNatal?.house ?? 1;
  const refMs = referenceDate.getTime();

  return maha.antardashas.map((antar, idx) => {
    const startMs = antar.startDate.getTime();
    const endMs = antar.endDate.getTime();
    const durationDays = Math.max(1, Math.round((endMs - startMs) / MS_PER_DAY));
    const status: PeriodStatus =
      refMs >= endMs ? 'completed' : refMs >= startMs ? 'active' : 'upcoming';
    const progressPct =
      status === 'completed'
        ? 100
        : status === 'upcoming'
          ? 0
          : Math.max(1, Math.min(99, Math.round(((refMs - startMs) / Math.max(1, endMs - startMs)) * 100)));

    const aNatal = kundali.planets.find((p) => p.key === (antar.planet.key as PlanetKey));
    const aHouse = aNatal?.house ?? 1;
    const aRashiIdx = aNatal?.rashiIndex ?? 0;
    const aSpec = PLANET_SPIRITUAL_PROFILES[antar.planet.key];
    const axis = evaluateHouseAxis(mahaHouse, aHouse);

    const sb = shadbala.planets[antar.planet.key as SevenGrahaKey];
    const shadbalaPct = sb ? Math.round(sb.strengthRatio * 100) : null;
    const isYogakaraka = functional.yogakarakaKeys.includes(antar.planet.key as SevenGrahaKey);
    const isBadhakesh = functional.badhakeshKey === (antar.planet.key as SevenGrahaKey);
    const toneInfo = evaluateTone(aHouse, aNatal?.dignity, isYogakaraka, isBadhakesh, axis.tier);

    const prevAntarPlanet = idx > 0 ? maha.antardashas[idx - 1].planet : null;

    // For opening Antardasha of a Mahadasha (idx === 0), pair with previous Mahadasha planet in Vimshottari order
    const mahaIdx = VIMSHOTTARI_PLANETS.findIndex((p) => p.key === maha.planet.key);
    const incomingFromPlanet =
      prevAntarPlanet ?? VIMSHOTTARI_PLANETS[(mahaIdx + 8) % 9];

    const transitionFromPrev = buildTransitionAnalysis({
      level: 'antardasha',
      mahaPlanet: maha.planet,
      antarPlanet: antar.planet,
      fromPlanet: incomingFromPlanet,
      toPlanet: antar.planet,
      transitionDate: antar.startDate,
      kundali,
      referenceDate,
    });

    const pratyantardashas = buildPratyantardashaTimelineForAntardasha({
      kundali,
      maha,
      antar,
      referenceDate,
    });

    return {
      id: `ad-${maha.planet.key}-${antar.planet.key}-${antar.startDate.getFullYear()}-${String(antar.startDate.getMonth() + 1).padStart(2, '0')}-${String(antar.startDate.getDate()).padStart(2, '0')}`,
      mahaPlanet: maha.planet,
      planet: antar.planet,
      previousPlanet: incomingFromPlanet,
      period: antar,
      startStrEn: formatDateEn(antar.startDate),
      endStrEn: formatDateEn(antar.endDate),
      startStrHi: antar.startStrHi,
      endStrHi: antar.endStrHi,
      durationDays,
      durationLabelEn: formatSpanEn(durationDays),
      durationLabelHi: formatSpanHi(durationDays),
      status,
      progressPct,
      natalHouse: aHouse,
      natalRashiEn: RASHI_EN[aRashiIdx],
      natalRashiHi: aNatal?.rashiNameHi ?? '',
      dignityEn: getDignityEn(aNatal?.dignity, aNatal?.hasNeechaBhanga),
      dignityHi: aNatal?.hasNeechaBhanga ? 'नीच भंग' : aNatal?.dignityLabelHi ?? 'सम',
      shadbalaPct,
      axisFromMahaEn: axis.labelEn,
      axisFromMahaHi: axis.labelHi,
      tone: toneInfo.tone,
      toneLabelEn: toneInfo.labelEn,
      toneLabelHi: toneInfo.labelHi,
      lifeThemeEn: `House ${aHouse} (${RASHI_EN[aRashiIdx]}) Bhukti focus: ${aSpec.themeEn}.`,
      lifeThemeHi: `भाव ${aHouse} (${aNatal?.rashiNameHi ?? ''}) भुक्ति विषय: ${aSpec.themeHi}।`,
      prosEn: aSpec.prosBaseEn,
      prosHi: aSpec.prosBaseHi,
      consEn: aSpec.consBaseEn,
      consHi: aSpec.consBaseHi,
      transitionFromPrev,
      pratyantardashas,
    };
  });
}

/**
 * Builds a flat chronological list of all Antardasha & Pratyantardasha planetary transitions
 * within a configurable window around `referenceDate` (default: 15 days past to 24 months ahead)
 * so the user can prepare spiritual remedies before every planetary shift.
 */
export function buildUpcomingTransitionsCalendar(params: {
  kundali: KundaliData;
  dasha: VimshottariResult;
  referenceDate: Date;
  horizonMonths?: number;
}): DashaTransitionAnalysis[] {
  const { kundali, dasha, referenceDate, horizonMonths = 24 } = params;
  const minMs = referenceDate.getTime() - 15 * MS_PER_DAY;
  const maxMs = referenceDate.getTime() + horizonMonths * 30.437 * MS_PER_DAY;

  const transitions: DashaTransitionAnalysis[] = [];

  for (const maha of dasha.mahadashas) {
    if (maha.endDate.getTime() < minMs || maha.startDate.getTime() > maxMs) continue;

    const adTimeline = buildFullAntardashaTimeline({
      kundali,
      maha,
      referenceDate,
    });

    for (const ad of adTimeline) {
      if (
        ad.transitionFromPrev &&
        ad.transitionFromPrev.transitionDate.getTime() >= minMs &&
        ad.transitionFromPrev.transitionDate.getTime() <= maxMs
      ) {
        transitions.push(ad.transitionFromPrev);
      }

      for (const pd of ad.pratyantardashas) {
        if (
          pd.transitionFromPrev &&
          pd.transitionFromPrev.transitionDate.getTime() >= minMs &&
          pd.transitionFromPrev.transitionDate.getTime() <= maxMs
        ) {
          transitions.push(pd.transitionFromPrev);
        }
      }
    }
  }

  return transitions.sort(
    (a, b) => a.transitionDate.getTime() - b.transitionDate.getTime()
  );
}

/**
 * Generates an offline .ics calendar string for all planetary transitions & spiritual remedies.
 */
export function buildTransitionsIcsContent(
  transitions: DashaTransitionAnalysis[],
  userName: string,
  isEn: boolean
): string {
  const formatIcsDate = (d: Date) => {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}${m}${day}`;
  };
  const escapeIcs = (s: string) =>
    s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPi Vedic//Dasha Transitions & Spiritual Remedies//EN',
    'CALSCALE:GREGORIAN',
  ];

  transitions.forEach((tr) => {
    const dtStart = formatIcsDate(tr.transitionDate);
    const dtEnd = formatIcsDate(new Date(tr.transitionDate.getTime() + MS_PER_DAY));
    const fromName = isEn ? PLANET_SPIRITUAL_PROFILES[tr.fromPlanet.key].nameEn : tr.fromPlanet.nameHi;
    const toName = isEn ? PLANET_SPIRITUAL_PROFILES[tr.toPlanet.key].nameEn : tr.toPlanet.nameHi;
    const levelLabel =
      tr.level === 'antardasha'
        ? isEn ? 'Antardasha Shift' : 'अन्तर्दशा संधि'
        : isEn ? 'Pratyantardasha Shift' : 'प्रत्यन्तर्दशा संधि';

    const summary = `${levelLabel}: ${fromName} -> ${toName} (${userName || 'Kundali'})`;
    const desc = isEn
      ? `Sandhi Window: ${tr.sandhiWindowEn}. Mantra: ${tr.remedy.mantraTranslit} (${tr.remedy.japaCountEn}). Ritual: ${tr.remedy.sandhiRitualEn} Daan: ${tr.remedy.daanEn}`
      : `संधि काल: ${tr.sandhiWindowHi}। मंत्र: ${tr.remedy.mantraDevanagari} (${tr.remedy.japaCountHi})। उपाय: ${tr.remedy.sandhiRitualHi} दान: ${tr.remedy.daanHi}`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${tr.id}@astropi-vedic`);
    lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcs(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcs(desc)}`);
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function getPlanetNameEn(key: DashaPlanetKey): string {
  return PLANET_SPIRITUAL_PROFILES[key].nameEn;
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function buildPratyantardashaTimelineForAntardasha(
  ...args: Parameters<typeof buildPratyantardashaTimelineForAntardashaCore>
): ReturnType<typeof buildPratyantardashaTimelineForAntardashaCore> {
  return withPlain(attachDashaRowsPlain, buildPratyantardashaTimelineForAntardashaCore(...args));
}

export function buildFullAntardashaTimeline(
  ...args: Parameters<typeof buildFullAntardashaTimelineCore>
): ReturnType<typeof buildFullAntardashaTimelineCore> {
  return withPlain(attachDashaRowsPlain, buildFullAntardashaTimelineCore(...args));
}
