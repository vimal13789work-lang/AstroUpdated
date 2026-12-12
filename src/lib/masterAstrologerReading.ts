/**
 * 30-Year Veteran Astrologer Layman Analysis Engine
 * (३०-वर्षीय अनुभवी ज्योतिषाचार्य सरल व्यावहारिक फलादेश एवं सावधानी इंजन)
 *
 * Translates every mathematical Jyotish factor — Navagraha, Shadbala, Baladi Avastha,
 * Neecha Bhanga, Graha Yuddha, 27 Birth Nakshatras & Padas, 12 Bhaavs + Bhavesh placements,
 * Parashari Graha Drishti, Ashtakavarga SAV, Yogas, Doshas, and Live Gochar — into warm,
 * jargon-free everyday life explanations, real-life implementation steps, and calm malefic precautions.
 *
 * 100% deterministic, zero external API calls, works completely offline.
 */

import {
  calculatePlanetaryAspects,
  KundaliData,
  KundaliDoshReport,
  KundaliPlanetPosition,
  PlanetKey,
  RASHI_NAMES_HI,
} from './vedicKundali';
import { AshtakavargaReport } from './ashtakavarga';
import { KundaliYogasReport } from './kundaliYogas';
import { VimshottariResult } from './vimshottariDasha';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  evaluateGocharVedhaAndAshtakavarga,
  RASHI_LORD_KEY,
  SevenGrahaKey,
} from './advancedParashariEngine';

export type ReadingTone = 'benefic' | 'balanced' | 'malefic';

export interface MasterPlanetReading {
  key: PlanetKey;
  symbol: string;
  nameEn: string;
  nameHi: string;
  house: number;
  rashiEn: string;
  rashiHi: string;
  degreeFormatted: string;
  nakshatraNameHi: string;
  nakshatraPada: number;
  tone: ReadingTone;
  verdictLabelEn: string;
  verdictLabelHi: string;
  functionalRoleEn: string;
  functionalRoleHi: string;
  strengthSummaryEn: string;
  strengthSummaryHi: string;
  plainMeaningEn: string;
  plainMeaningHi: string;
  realLifeImplementationEn: string;
  realLifeImplementationHi: string;
  precautionEn: string;
  precautionHi: string;
  isMaleficAlert: boolean;
}

export interface MasterNakshatraReading {
  nakshatraIndex: number;
  nameEn: string;
  nameHi: string;
  pada: number;
  lordEn: string;
  lordHi: string;
  archetypeEn: string;
  archetypeHi: string;
  everydayPersonalityEn: string;
  everydayPersonalityHi: string;
  careerAndMoneyEdgeEn: string;
  careerAndMoneyEdgeHi: string;
  relationshipStyleEn: string;
  relationshipStyleHi: string;
  padaNuanceEn: string;
  padaNuanceHi: string;
  ganaNadiPlainEn: string;
  ganaNadiPlainHi: string;
  realLifeImplementationEn: string;
  realLifeImplementationHi: string;
  blindSpotPrecautionEn: string;
  blindSpotPrecautionHi: string;
}

export interface MasterHouseReading {
  houseNumber: number;
  titleEn: string;
  titleHi: string;
  everydayTopicEn: string;
  everydayTopicHi: string;
  rashiEn: string;
  rashiHi: string;
  lordKey: PlanetKey;
  lordNameEn: string;
  lordNameHi: string;
  lordPlacedHouse: number;
  savBindus: number;
  tone: ReadingTone;
  verdictLabelEn: string;
  verdictLabelHi: string;
  occupantsSummaryEn: string;
  occupantsSummaryHi: string;
  aspectedBySummaryEn: string;
  aspectedBySummaryHi: string;
  bhaveshInsightEn: string;
  bhaveshInsightHi: string;
  realLifeImplementationEn: string;
  realLifeImplementationHi: string;
  precautionEn: string;
  precautionHi: string;
}

export interface MasterDrishtiReading {
  id: string;
  fromNameEn: string;
  fromNameHi: string;
  fromSymbol: string;
  fromHouse: number;
  toNameEn: string;
  toNameHi: string;
  toSymbol: string;
  toHouse: number;
  aspectLabelEn: string;
  aspectLabelHi: string;
  strengthPct: number;
  tone: ReadingTone;
  plainLifeEffectEn: string;
  plainLifeEffectHi: string;
  realLifeImplementationEn: string;
  realLifeImplementationHi: string;
  precautionEn: string;
  precautionHi: string;
}

export interface MaleficPrecautionItem {
  id: string;
  severity: 'high' | 'moderate' | 'watch';
  categoryEn: string;
  categoryHi: string;
  titleEn: string;
  titleHi: string;
  whyItMattersInRealLifeEn: string;
  whyItMattersInRealLifeHi: string;
  whatToAvoidEn: string;
  whatToAvoidHi: string;
  whatToDoInsteadEn: string;
  whatToDoInsteadHi: string;
}

export interface MasterAstrologerConsultation {
  executiveBrief: {
    headlineEn: string;
    headlineHi: string;
    openingEn: string;
    openingHi: string;
    lifeBlueprintEn: string;
    lifeBlueprintHi: string;
    goldenRuleNowEn: string;
    goldenRuleNowHi: string;
    strongestEngineEn: string;
    strongestEngineHi: string;
    primaryWatchPointEn: string;
    primaryWatchPointHi: string;
  };
  planets: MasterPlanetReading[];
  nakshatra: MasterNakshatraReading;
  houses: MasterHouseReading[];
  drishtis: MasterDrishtiReading[];
  precautions: MaleficPrecautionItem[];
  highAlertCount: number;
  moderateAlertCount: number;
}

// ============================================================================
// REFERENCE TABLES (BILINGUAL LAYMAN VOCABULARY)
// ============================================================================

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

const PLANET_LIFE_PORTFOLIO: Record<
  PlanetKey,
  {
    controlsEn: string;
    controlsHi: string;
    whenStrongEn: string;
    whenStrongHi: string;
    whenChallengedEn: string;
    whenChallengedHi: string;
    dailyImplEn: string;
    dailyImplHi: string;
    precautionBaseEn: string;
    precautionBaseHi: string;
    remedyEn: string;
    remedyHi: string;
  }
> = {
  sun: {
    controlsEn: 'self-respect, leadership, father/boss equations, vitality, and public reputation',
    controlsHi: 'आत्म-सम्मान, नेतृत्व, पिता व बॉस से संबंध, शारीरिक तेज और सामाजिक पहचान',
    whenStrongEn: 'People naturally listen when you speak; you step up in responsibility and command quiet authority without shouting.',
    whenStrongHi: 'आपकी बात में स्वाभाविक वजन रहता है; आप जिम्मेदारी उठाने से पीछे नहीं हटते और बिना शोर किए सम्मान पाते हैं।',
    whenChallengedEn: 'Self-doubt can alternate with sudden ego-defensiveness, or you may feel under-credited by seniors or father figures.',
    whenChallengedHi: 'कभी आत्मविश्वास में कमी तो कभी अचानक स्वाभिमान आहत होने की भावना आ सकती है; वरिष्ठों से अपेक्षित श्रेय मिलने में समय लगता है।',
    dailyImplEn: 'Start your workday with one decisive, high-visibility task before checking messages, and share credit generously with your team.',
    dailyImplHi: 'दिन का सबसे महत्वपूर्ण निर्णय या काम सुबह पहले एक घंटे में निपटाएँ और टीम या परिवार के साथ श्रेय बाँटकर चलें।',
    precautionBaseEn: 'Avoid ego clashes with authority figures, harsh words when tired, and skipping morning sunlight or eye rest.',
    precautionBaseHi: 'बॉस या पिता-तुल्य व्यक्तियों से अहं का टकराव, थकान में कठोर वाणी और देर से उठने की आदत से बचें।',
    remedyEn: 'Offer water to the morning Sun within 1 hour of sunrise and keep your promises strictly.',
    remedyHi: 'सूर्योदय के १ घंटे भीतर ताँबे के लोटे से सूर्य को जल दें और अपने वचन का पक्का पालन करें।',
  },
  moon: {
    controlsEn: 'emotional peace, daily mood, mother/home warmth, sleep quality, and public goodwill',
    controlsHi: 'मन की शांति, रोज़मर्रा का मूड, माता व घर का सुकून, नींद और लोगों से जुड़ाव',
    whenStrongEn: 'Your intuition reads rooms accurately; you bounce back quickly from emotional stress and create a comforting home atmosphere.',
    whenStrongHi: 'आपका अंतर्ज्ञान लोगों का भाव तुरंत समझ लेता है; आप तनाव से जल्दी उबरते हैं और घर में आत्मीयता बनाए रखते हैं।',
    whenChallengedEn: 'Overthinking at night, taking casual remarks too personally, or letting mood swings delay routine decisions can drain you.',
    whenChallengedHi: 'रात में अधिक सोचना, छोटी बात को दिल से लगा लेना या मूड के हिसाब से निर्णय बदलना आपकी ऊर्जा खींच सकता है।',
    dailyImplEn: 'Protect a calm 20-minute evening wind-down without phone scrolling, hydrate well, and write feelings down before reacting.',
    dailyImplHi: 'सोने से २० मिनट पहले मोबाइल बंद कर शांत श्वास लें, पर्याप्त जल पिएँ और किसी भी संवेदनशील बात पर २४ घंटे रुककर प्रतिक्रिया दें।',
    precautionBaseEn: 'Never make major financial or relationship decisions late at night or during an emotional low.',
    precautionBaseHi: 'रात के समय या भावनात्मक उथल-पुथल में कोई भी बड़ा आर्थिक या पारिवारिक निर्णय न लें।',
    remedyEn: 'Drink water from a silver or clean metal vessel, respect your mother/elders, and offer water to Lord Shiva on Mondays.',
    remedyHi: 'सोमवार को शिवलिंग पर जल अर्पित करें, माता का आशीर्वाद लें और रात्रि में ५ मिनट अनुलोम-विलोम करें।',
  },
  mars: {
    controlsEn: 'courage, execution speed, blood/stamina, property/land, siblings, and conflict handling',
    controlsHi: 'साहस, काम निपटाने की रफ्तार, शारीरिक ऊर्जा, भूमि-प्रॉपर्टी, भाई-बहन और विवाद प्रबंधन',
    whenStrongEn: 'When others hesitate, you act cleanly; you can push stalled projects across the finish line and protect loved ones fiercely.',
    whenStrongHi: 'जहाँ दूसरे सोचते रह जाते हैं वहाँ आप ठोस कदम उठाकर अटके काम पूरे कर देते हैं और कठिन परिस्थिति में डटे रहते हैं।',
    whenChallengedEn: 'Impatience, blunt tone under pressure, rushed driving/workouts, or jumping into disputes too early can create avoidable friction.',
    whenChallengedHi: 'जल्दबाज़ी, दबाव में तीखा बोल देना, वाहन तेज चलाना या बिना पूरी बात सुने बहस में उतरना अनावश्यक तनाव पैदा कर सकता है।',
    dailyImplEn: 'Burn excess adrenaline with 25–30 minutes of brisk exercise daily and channel competitive drive into measurable project deadlines.',
    dailyImplHi: 'अतिरिक्त ऊर्जा को प्रतिदिन २५–३० मिनट व्यायाम या तेज चाल में लगाएँ और अपने साहस को स्पष्ट समयबद्ध लक्ष्यों में मोड़ें।',
    precautionBaseEn: 'Avoid road rage, impulsive arguments over texts, spicy late dinners, and signing property/loan papers in haste.',
    precautionBaseHi: 'वाहन में जल्दबाज़ी, गुस्से में मैसेज भेजने, अधिक तीखे भोजन और भूमि/ऋण के कागज बिना पढ़े साइन करने से बचें।',
    remedyEn: 'Pause 10 seconds before replying in anger; recite Hanuman Chalisa or share jaggery/gram on Tuesdays.',
    remedyHi: 'क्रोध आने पर १० सेकंड रुककर बोलें; मंगलवार को हनुमान चालीसा पाठ या गुड़-चने का प्रसाद बाँटें।',
  },
  mercury: {
    controlsEn: 'practical intelligence, speech, business deals, paperwork, skills, and nervous system',
    controlsHi: 'व्यावहारिक बुद्धि, बोलचाल, व्यापारिक समझ, कागज़ी काम, कौशल और तंत्रिका तंत्र',
    whenStrongEn: 'You explain complex ideas simply, spot loopholes in agreements, and earn respect through wit, data, and adaptability.',
    whenStrongHi: 'आप कठिन बात को सरल ढंग से समझा लेते हैं, सौदों में बारीकी पकड़ते हैं और अपनी सूझबूझ व संवाद से आगे बढ़ते हैं।',
    whenChallengedEn: 'Mental scattering across too many tasks, second-guessing yourself, or miscommunication in emails/contracts can slow momentum.',
    whenChallengedHi: 'एक साथ कई कामों में ध्यान बँटना, अधिक विश्लेषण से निर्णय अटकना या संवाद/दस्तावेज़ में चूक होना प्रगति को धीमा कर सकता है।',
    dailyImplEn: 'Write your top 3 daily priorities on paper each morning and confirm important financial or work commitments in writing.',
    dailyImplHi: 'हर सुबह दिन के केवल ३ मुख्य काम कागज़ पर लिखें और हर महत्वपूर्ण आर्थिक या कार्य-समझौते को लिखित रूप में पक्का करें।',
    precautionBaseEn: 'Avoid sarcastic jokes during serious talks, signing unread clauses, and multitasking during important calls.',
    precautionBaseHi: 'गंभीर बातचीत में व्यंग्य करने, बिना पढ़े शर्तों पर सहमति देने और एक साथ बहुत काम फैलाने से बचें।',
    remedyEn: 'Keep indoor green plants/Tulsi healthy, feed green fodder or donate green moong on Wednesdays, and simplify speech.',
    remedyHi: 'तुलसी को नियमित जल दें, बुधवार को हरी मूंग या सात्त्विक हरा दान करें और कम व सटीक बोलने का अभ्यास करें।',
  },
  jupiter: {
    controlsEn: 'wisdom, luck support, ethics, financial growth, mentors, children, and long-term protection',
    controlsHi: 'विवेक, भाग्य का साथ, नैतिकता, आर्थिक विस्तार, गुरु-मार्गदर्शन, संतान और दीर्घकालिक सुरक्षा',
    whenStrongEn: 'Even when things get tight, timely advice, ethical goodwill, or a helpful mentor arrives right on schedule.',
    whenStrongHi: 'मुश्किल घड़ी में भी सही समय पर नेक सलाह, अच्छे लोग या कोई मार्गदर्शक जुड़कर रास्ता आसान कर देते हैं।',
    whenChallengedEn: 'Over-trusting people without checking facts, over-promising, ignoring expert advice, or weight/liver sluggishness can creep in.',
    whenChallengedHi: 'बिना जाँचे किसी पर अधिक भरोसा कर लेना, क्षमता से बड़े वादे करना या मीठे-वसायुक्त आहार में लापरवाही नुकसान दे सकती है।',
    dailyImplEn: 'Dedicate 15 minutes daily to reading or upskilling, mentor someone younger, and review finances with a calm long-term horizon.',
    dailyImplHi: 'प्रतिदिन १५ मिनट सार्थक स्वाध्याय या कौशल-सीखने को दें, किसी कनिष्ठ का मार्गदर्शन करें और निवेश को दीर्घकालिक दृष्टि से देखें।',
    precautionBaseEn: 'Do not stand guarantor for casual loans, avoid overconfidence in speculative bets, and moderate sugar/heavy sweets.',
    precautionBaseHi: 'किसी के ऋण की बिना सोचे गारंटी न लें, अति-आत्मविश्वास में सट्टा-निवेश न करें और मीठे व भारी भोजन पर संयम रखें।',
    remedyEn: 'Apply a light turmeric/saffron tilak on Thursdays, honor teachers/elders, and support a student’s books or education.',
    remedyHi: 'गुरुवार को हल्दी/केसर तिलक लगाएँ, गुरुजनों का सम्मान करें और किसी विद्यार्थी की पुस्तक या शिक्षा में सहयोग करें।',
  },
  venus: {
    controlsEn: 'love & marriage warmth, comfort, aesthetics, cashflow luxury, vehicles, and diplomacy',
    controlsHi: 'प्रेम व दांपत्य मधुरता, सुख-सुविधा, कला-रुचि, नकद धन-प्रवाह, वाहन और सौम्य व्यवहार',
    whenStrongEn: 'You attract harmony, good taste, and loyal allies; your home feels welcoming and partnerships naturally bring prosperity.',
    whenStrongHi: 'आपके व्यवहार में आकर्षण व शालीनता रहती है; घर-परिवार में सुख-सौंदर्य बढ़ता है और साझेदारी से लाभ होता है।',
    whenChallengedEn: 'Impulse spending on comfort/status, unspoken expectations in marriage, or seeking external validation can create quiet stress.',
    whenChallengedHi: 'सुख-सुविधा या दिखावे पर अनियंत्रित खर्च, रिश्तों में अनकही अपेक्षाएँ या भावनात्मक असंतोष भीतर तनाव दे सकता है।',
    dailyImplEn: 'Express appreciation openly to your spouse/family each week, keep living spaces uncluttered, and automate savings before lifestyle spending.',
    dailyImplHi: 'जीवनसाथी व परिवार के प्रति खुलकर कृतज्ञता जताएँ, घर को स्वच्छ-सुव्यवस्थित रखें और खर्च से पहले बचत अलग करें।',
    precautionBaseEn: 'Avoid emotional shopping, secret comparisons in relationships, and late-night rich/sugary indulgences.',
    precautionBaseHi: 'तनाव में फिजूलखर्ची, रिश्तों में तुलना या संदेह और देर रात भारी/मीठे भोजन की आदत से बचें।',
    remedyEn: 'Keep the bedroom clean and fresh, respect women in the family, and share white sweets or rice on Fridays.',
    remedyHi: 'घर को स्वच्छ व सुगंधित रखें, घर की महिलाओं का सम्मान करें और शुक्रवार को सफेद मिठाई या चावल का दान करें।',
  },
  saturn: {
    controlsEn: 'discipline, long-term career stability, patience, hard assets, justice, and endurance',
    controlsHi: 'अनुशासन, स्थायी करियर, धैर्य, अचल संपत्ति, न्यायप्रियता और कठिन समय में टिके रहने की शक्ति',
    whenStrongEn: 'Whatever you build slowly lasts for decades; you outlast flashier competitors through sheer reliability and integrity.',
    whenStrongHi: 'आप जो भी धीमे और पक्के ढंग से बनाते हैं वह दशकों तक टिका रहता है; आपकी विश्वसनीयता ही आपकी सबसे बड़ी पूँजी बनती है।',
    whenChallengedEn: 'Delays, heavy workload, procrastination from perfectionism, stiff joints/back, or pessimism when results take time.',
    whenChallengedHi: 'काम में देरी, जिम्मेदारियों का अधिक बोझ, थकान से कार्य टालना, कमर-घुटनों की जकड़न या धीमे परिणामों से निराशा आ सकती है।',
    dailyImplEn: 'Follow fixed wake/work blocks, track progress weekly instead of daily, and treat helpers and junior staff with genuine respect.',
    dailyImplHi: 'सोने-जागने व काम का निश्चित समय रखें, परिणामों को रोज़ नहीं बल्कि साप्ताहिक स्तर पर नापें और सहयोगी कर्मियों से विनम्र रहें।',
    precautionBaseEn: 'Never take legal/tax shortcuts, avoid procrastination, and protect your knees, lower back, and teeth with regular mobility.',
    precautionBaseHi: 'कानूनी या कर मामलों में शॉर्टकट न अपनाएँ, आलस्य से बचें और कमर, घुटनों व दाँतों की नियमित देखभाल करें।',
    remedyEn: 'Light a sesame/mustard oil lamp on Saturday evenings, donate food/blankets to workers, and honor every deadline.',
    remedyHi: 'शनिवार संध्या को पीपल के नीचे सरसों के तेल का दीपक जलाएँ, श्रमिक वर्ग को अन्न/सहयोग दें और समय के पाबंद रहें।',
  },
  rahu: {
    controlsEn: 'ambition, innovation, foreign/digital growth, unconventional leaps, and intense desires',
    controlsHi: 'महत्वाकांक्षा, आधुनिक तकनीक, विदेश या दूर स्थान से लाभ, लीक से हटकर प्रगति और तीव्र इच्छाएँ',
    whenStrongEn: 'You spot modern trends years early, thrive in tech/global/networked environments, and achieve breakthroughs where traditional paths stall.',
    whenStrongHi: 'आप समय से पहले नए अवसर और आधुनिक तकनीक भाँप लेते हैं; डिजिटल, नेटवर्क या विदेश से जुड़े कामों में बड़ी छलाँग लगा सकते हैं।',
    whenChallengedEn: 'Restless craving for instant success, illusions/rumors, digital distraction, or trusting flashy schemes can trip you up.',
    whenChallengedHi: 'रातों-रात सफलता की बेचैनी, अफवाहों या भ्रम में पड़ना, स्क्रीन की लत या चमकदार पर अधूरी योजनाओं पर भरोसा नुकसान दे सकता है।',
    dailyImplEn: 'Pair big ambitions with a written checklist and a grounded advisor; verify every attractive offer twice before wiring money.',
    dailyImplHi: 'बड़ी महत्वाकांक्षा को हमेशा लिखित योजना व अनुभवी सलाह से जोड़ें; किसी भी लुभावने प्रस्ताव की दोहरी जाँच के बाद ही पैसा लगाएँ।',
    precautionBaseEn: 'Avoid get-rich-quick schemes, gossip, irregular sleep schedules, and clutter in the northeast corner of your home.',
    precautionBaseHi: 'जल्दी अमीर बनाने वाले झांसे, अफवाहों, अनियमित नींद और घर में अव्यवस्था से पूर्णतः दूर रहें।',
    remedyEn: 'Feed multi-grain seeds to birds, keep your desk spotless, and practice 10 minutes of screen-free stillness before sleep.',
    remedyHi: 'पक्षियों को सप्तधान्य डालें, अपना कार्य-स्थान साफ रखें और सोने से पहले १० मिनट स्क्रीन-मुक्त शांत मनन करें।',
  },
  ketu: {
    controlsEn: 'deep intuition, research mastery, detachment, spiritual maturity, and past-life skill',
    controlsHi: 'तीव्र अंतर्ज्ञान, गहन शोध, भीतर का वैराग्य, आध्यात्मिक परिपक्वता और स्वाभाविक जन्मजात कौशल',
    whenStrongEn: 'You see straight through superficial drama, excel at deep analysis/coding/healing/spirituality, and remain calm in crises.',
    whenStrongHi: 'आप सतही दिखावे के पार सच देख लेते हैं; शोध, तकनीक, चिकित्सा या अध्यात्म में गहराई से काम करते हैं और संकट में शांत रहते हैं।',
    whenChallengedEn: 'Sudden loss of interest mid-project, pulling away from loved ones without explaining, or feeling misunderstood can arise.',
    whenChallengedHi: 'काम के बीच में अचानक मन उचट जाना, बिना कारण बताए अपनों से दूरी बना लेना या भीतर से अकेलापन महसूस करना संभव है।',
    dailyImplEn: 'Finish existing commitments before detaching, schedule short quiet solitude daily, and communicate clearly instead of vanishing.',
    dailyImplHi: 'अचानक काम या संवाद छोड़ने के बजाय अधूरा दायित्व पूरा करें, रोज़ १० मिनट एकांत ध्यान रखें और अपनों को अपनी बात स्पष्ट बताएँ।',
    precautionBaseEn: 'Avoid abrupt resignations without a backup plan, isolating yourself when stressed, or ignoring minor diagnostic checkups.',
    precautionBaseHi: 'बिना विकल्प के अचानक नौकरी/कार्य छोड़ने, तनाव में सबसे कट जाने और छोटे स्वास्थ्य संकेतों की अनदेखी करने से बचें।',
    remedyEn: 'Spend 10 minutes in silent meditation, remember Lord Ganesha before new work, and feed stray dogs or gentle animals.',
    remedyHi: 'प्रातः १० मिनट मौन ध्यान करें, नए कार्य से पहले श्री गणेश का स्मरण करें और श्वान या गौ को रोटी अर्पित करें।',
  },
};

const HOUSE_LAYMAN_META: Record<
  number,
  {
    titleEn: string;
    titleHi: string;
    topicEn: string;
    topicHi: string;
    actionEn: string;
    actionHi: string;
    cautionEn: string;
    cautionHi: string;
  }
> = {
  1: {
    titleEn: '1st House · Self & Vitality',
    titleHi: 'प्रथम भाव · व्यक्तित्व व स्वास्थ्य',
    topicEn: 'Your body, first impression, confidence, and life direction',
    topicHi: 'आपका शरीर, पहला प्रभाव, आत्मविश्वास और जीवन की दिशा',
    actionEn: 'Protect your morning routine and physical fitness — when your body is steady, every other house works better.',
    actionHi: 'सुबह की दिनचर्या व सेहत को सबसे ऊपर रखें — तन और मन स्थिर रहने पर बाकी सभी भाव स्वतः सहयोग करते हैं।',
    cautionEn: 'Do not neglect sleep, posture, or self-care while chasing everyone else’s deadlines.',
    cautionHi: 'दूसरों की भागदौड़ में अपनी नींद, खानपान और शारीरिक संकेतों की अनदेखी न करें।',
  },
  2: {
    titleEn: '2nd House · Savings, Family & Speech',
    titleHi: 'द्वितीय भाव · बचत, कुटुंब व वाणी',
    topicEn: 'Bank balance, family roots, food habits, and how your words land',
    topicHi: 'संचित धन, परिवार के संस्कार, भोजन की आदतें और आपकी बोलचाल का असर',
    actionEn: 'Automate monthly savings, eat warm unhurried meals, and use calm, appreciative words at home.',
    actionHi: 'हर माह आय का निश्चित हिस्सा पहले बचाएँ, शांत मन से सात्त्विक भोजन करें और घर में मधुर वाणी रखें।',
    cautionEn: 'Avoid blunt speech during family disagreements and keep emergency cash separate from risky investments.',
    cautionHi: 'पारिवारिक मतभेद में कटु शब्दों से बचें और आपातकालीन बचत को कभी जोखिम में न लगाएँ।',
  },
  3: {
    titleEn: '3rd House · Courage, Skills & Siblings',
    titleHi: 'तृतीय भाव · साहस, कौशल व भाई-बहन',
    topicEn: 'Self-effort, communication, hands-on skills, short trips, and siblings',
    topicHi: 'खुद की मेहनत, संवाद कौशल, हाथ का हुनर, छोटी यात्राएँ और भाई-बहन',
    actionEn: 'Sharpen one marketable communication or digital skill every quarter and take small consistent action.',
    actionHi: 'हर तिमाही में एक नया व्यावहारिक या संवाद कौशल निखारें और छोटे-छोटे लगातार कदम उठाएँ।',
    cautionEn: 'Avoid starting five side-projects at once or letting sibling/neighbor misunderstandings linger.',
    cautionHi: 'एक साथ पाँच काम शुरू कर अधूरे छोड़ने और भाई-बहनों या पड़ोसियों से अनबन बढ़ाने से बचें।',
  },
  4: {
    titleEn: '4th House · Home, Mother & Peace of Mind',
    titleHi: 'चतुर्थ भाव · घर, माता व मन का सुकून',
    topicEn: 'Emotional contentment, mother’s wellbeing, property, vehicles, and inner rest',
    topicHi: 'भीतर का संतोष, माता का सुख, मकान-जमीन, वाहन और मानसिक शांति',
    actionEn: 'Keep your home peaceful and airy, check in regularly with your mother, and invest patiently in solid real estate.',
    actionHi: 'घर का माहौल शांत व स्वच्छ रखें, माता की सेवा-संवाद बनाए रखें और मकान/वाहन के सौदे धैर्य से करें।',
    cautionEn: 'Never bring office irritation to the dinner table, and verify property papers thoroughly before paying.',
    cautionHi: 'दफ्तर का तनाव घर के भोजन तक न लाएँ और प्रॉपर्टी या वाहन के दस्तावेज़ पूरी तरह जाँचकर ही सौदा करें।',
  },
  5: {
    titleEn: '5th House · Intelligence, Creativity & Children',
    titleHi: 'पंचम भाव · बुद्धि, सृजन व संतान',
    topicEn: 'Decision wisdom, education, romance, creative talent, investments, and children',
    topicHi: 'सही निर्णय की सूझबूझ, शिक्षा, प्रेम, रचनात्मकता, निवेश और संतान सुख',
    actionEn: 'Carve out weekly creative or study time and guide children/mentees through patient conversation.',
    actionHi: 'सप्ताह में रचनात्मक कार्य या स्वाध्याय के लिए समय निकालें और संतान के साथ मित्रवत संवाद रखें।',
    cautionEn: 'Avoid speculative gambling, hot stock tips, or emotional drama in romance.',
    cautionHi: 'सट्टेबाज़ी, सुनी-सुनाई टिप्स पर निवेश और प्रेम-संबंधों में आवेशपूर्ण निर्णयों से बचें।',
  },
  6: {
    titleEn: '6th House · Daily Work, Health & Competition',
    titleHi: 'षष्ठ भाव · नौकरी, स्वास्थ्य व प्रतिस्पर्धा',
    topicEn: 'Job routine, immunity, debt management, legal safety, and beating rivals',
    topicHi: 'दैनिक कार्य-अनुशासन, रोग-प्रतिरोध, ऋण नियंत्रण, कानूनी सुरक्षा और प्रतिस्पर्धा में जीत',
    actionEn: 'Build an ironclad daily routine, pay high-interest debts down first, and solve workplace problems systematically.',
    actionHi: 'पक्की दिनचर्या बनाएँ, कर्ज को समय पर घटाएँ और कार्यस्थल की जटिल समस्याओं को क्रमबद्ध ढंग से सुलझाएँ।',
    cautionEn: 'Avoid unnecessary loans, office gossip, skipped meals, and letting minor health symptoms drag on.',
    cautionHi: 'अनावश्यक कर्ज, ऑफिस की राजनीति, समय पर भोजन छोड़ने और छोटे रोग को टालने की आदत से बचें।',
  },
  7: {
    titleEn: '7th House · Marriage, Spouse & Partnerships',
    titleHi: 'सप्तम भाव · विवाह, जीवनसाथी व साझेदारी',
    topicEn: 'Spouse harmony, business partners, client trust, and public dealings',
    topicHi: 'दांपत्य सुख, जीवनसाथी का स्वभाव, बिजनेस पार्टनरशिप और ग्राहकों से संबंध',
    actionEn: 'Practice transparent 50/50 communication in marriage and define clear written roles in every business partnership.',
    actionHi: 'दांपत्य में खुला व सम्मानजनक संवाद रखें और हर व्यापारिक साझेदारी की शर्तें साफ लिखित रखें।',
    cautionEn: 'Avoid silent score-keeping with your spouse or entering partnerships based purely on friendship without paperwork.',
    cautionHi: 'जीवनसाथी से मन में गिले-शिकवे जमा करने या केवल दोस्ती के भरोसे बिना कागज़ी शर्त साझेदारी करने से बचें।',
  },
  8: {
    titleEn: '8th House · Deep Change, Research & Safety Net',
    titleHi: 'अष्टम भाव · बड़े बदलाव, शोध व सुरक्षा कवच',
    topicEn: 'Sudden life turns, inheritance/joint money, insurance, deep research, and resilience',
    topicHi: 'अचानक आने वाले मोड़, संयुक्त धन-बीमा, गहन शोध और संकट से उबरने की ताकत',
    actionEn: 'Maintain solid health/life insurance, keep joint financial records transparent, and learn deep specialized skills.',
    actionHi: 'स्वास्थ्य व जीवन बीमा सुदृढ़ रखें, संयुक्त आर्थिक हिसाब साफ रखें और किसी गहरे विशेषज्ञ कौशल में महारत बनाएँ।',
    cautionEn: 'Avoid risky shortcuts, hidden financial liabilities, reckless driving, and dwelling on anxious worst-case thoughts.',
    cautionHi: 'गोपनीय आर्थिक जोखिम, तेज रफ्तार ड्राइविंग और मन में अनजाने भय पालने से बचें।',
  },
  9: {
    titleEn: '9th House · Luck, Father, Mentors & Higher Growth',
    titleHi: 'नवम भाव · भाग्य, पिता, गुरु व उच्च उन्नति',
    topicEn: 'Fortune support, father & teachers, higher education, ethics, and long journeys',
    topicHi: 'भाग्य का साथ, पिता व गुरु का आशीर्वाद, उच्च शिक्षा, धर्म-नैतिकता और लंबी यात्राएँ',
    actionEn: 'Stay connected to a credible mentor, keep ethics clean in every deal, and expand horizons through travel or study.',
    actionHi: 'किसी सच्चे अनुभवी मार्गदर्शक से जुड़े रहें, हर सौदे में ईमानदारी रखें और ज्ञान व यात्रा से दृष्टि बढ़ाएँ।',
    cautionEn: 'Avoid rigid preachiness or disregarding elder advice when stepping into unfamiliar territory.',
    cautionHi: 'जिद्दी रवैये या बड़ों के अनुभव की अनदेखी करने से भाग्य का सहज सहयोग कम हो सकता है।',
  },
  10: {
    titleEn: '10th House · Career, Authority & Reputation',
    titleHi: 'दशम भाव · करियर, पद-प्रतिष्ठा व कर्मक्षेत्र',
    topicEn: 'Profession, promotions, leadership respect, and public contribution',
    topicHi: 'नौकरी-व्यवसाय, पदोन्नति, सामाजिक सम्मान और कर्मक्षेत्र की पहचान',
    actionEn: 'Focus on visible quality, reliable delivery, and building one signature reputation over 3–5 years.',
    actionHi: 'काम की उच्च गुणवत्ता, समयबद्ध डिलीवरी और ३–५ वर्ष में अपनी एक विशिष्ट पेशेवर पहचान बनाने पर ध्यान दें।',
    cautionEn: 'Avoid burning bridges with former bosses/clients or neglecting family completely for work status.',
    cautionHi: 'पूर्व वरिष्ठों या ग्राहकों से संबंध खराब करने और केवल पद की दौड़ में परिवार को भूलने से बचें।',
  },
  11: {
    titleEn: '11th House · Income, Gains & Network',
    titleHi: 'एकादश भाव · आय, लाभ व मित्र-समूह',
    topicEn: 'Regular income growth, fulfilled ambitions, elder siblings, and helpful allies',
    topicHi: 'आय में बढ़ोतरी, इच्छाओं की पूर्ति, बड़े भाई-बहन और सहयोगी नेटवर्क',
    actionEn: 'Nurture 5–7 genuine high-trust professional relationships and build a secondary income or dividend stream.',
    actionHi: '५–७ भरोसेमंद व सकारात्मक लोगों का मजबूत नेटवर्क बनाएँ और धीरे-धीरे आय का दूसरा स्रोत विकसित करें।',
    cautionEn: 'Avoid fair-weather friends who push impulsive spending or unverified investment circles.',
    cautionHi: 'दिखावे वाले मित्रों के प्रभाव में फिजूलखर्ची या बिना जाँचे समूह-निवेश से बचें।',
  },
  12: {
    titleEn: '12th House · Expenses, Foreign Links & Deep Rest',
    titleHi: 'द्वादश भाव · व्यय, विदेश योग व शांत विश्राम',
    topicEn: 'Outflows/investments, overseas opportunities, charity, sleep, and spiritual peace',
    topicHi: 'खर्च व निवेश, विदेश या दूर स्थान से लाभ, दान-सेवा, निद्रा और आध्यात्मिक शांति',
    actionEn: 'Channel outflows deliberately into productive investments, travel, or quiet charity, and protect 7+ hours of sleep.',
    actionHi: 'खर्च को अनियंत्रित बहने देने के बजाय निवेश, यात्रा या सात्त्विक दान में लगाएँ और पूरी ७ घंटे की नींद लें।',
    cautionEn: 'Avoid unnoticed subscription/lifestyle leaks, late-night insomnia, and lending money you cannot afford to lose.',
    cautionHi: 'छोटे-छोटे अनदेखे खर्चों के रिसाव, देर रात जागने और वापसी की गारंटी बिना बड़ा उधार देने से बचें।',
  },
};

// ============================================================================
// ALL 27 NAKSHATRAS — 30-YEAR ASTROLOGER LAYMAN PROFILES
// ============================================================================

interface NakshatraLaymanSpec {
  nameEn: string;
  nameHi: string;
  lordEn: string;
  lordHi: string;
  archetypeEn: string;
  archetypeHi: string;
  personalityEn: string;
  personalityHi: string;
  careerEn: string;
  careerHi: string;
  relationEn: string;
  relationHi: string;
  implEn: string;
  implHi: string;
  precautionEn: string;
  precautionHi: string;
}

const NAKSHATRA_LAYMAN_TABLE: NakshatraLaymanSpec[] = [
  {
    nameEn: 'Ashwini', nameHi: 'अश्विनी', lordEn: 'Ketu', lordHi: 'केतु',
    archetypeEn: 'The Swift Pioneer & Natural Healer', archetypeHi: 'तीव्र पहलकर्ता एवं स्वाभाविक उपचारक',
    personalityEn: 'You think fast, hate slow bureaucracy, and love fixing broken situations quickly. People notice your youthful energy and willingness to help first.',
    personalityHi: 'आप तेज़ी से सोचते हैं, धीमे ढर्रे से ऊब जाते हैं और बिगड़े काम को तुरंत सुधारने की क्षमता रखते हैं। आपकी फुर्ती व मददगार स्वभाव सबको आकर्षित करता है।',
    careerEn: 'Excels in medicine, wellness, emergency/operations, logistics, tech startups, or consulting where speed matters.',
    careerHi: 'चिकित्सा, वेलनेस, टेक स्टार्टअप, संचालन, परिवहन या त्वरित समाधान वाले परामर्श क्षेत्रों में विशेष सफलता मिलती है।',
    relationEn: 'Warm, loyal, and protective, though you need breathing room and honest directness rather than slow mind-games.',
    relationHi: 'रिश्तों में सच्चे व रक्षक होते हैं, पर आपको घुमा-फिराकर बात करने के बजाय सीधी और स्पष्ट बातचीत पसंद आती है।',
    implEn: 'Pair your fast start with a 48-hour checklist so projects finish as strongly as they launch.',
    implHi: 'तेज़ शुरुआत के साथ ४८-घंटे की चेकलिस्ट जोड़ें ताकि हर शुरू किया काम पूरा होकर बड़ा फल दे।',
    precautionEn: 'Guard against impatience, rash driving, or quitting right before the last 10% of tedious finishing work.',
    precautionHi: 'अधीरता, तेज वाहन चलाने और अंतिम १०% बारीक काम से पहले धैर्य खोने की आदत से बचें।',
  },
  {
    nameEn: 'Bharani', nameHi: 'भरणी', lordEn: 'Venus', lordHi: 'शुक्र',
    archetypeEn: 'The Resilient Bearer & Quiet Transformer', archetypeHi: 'दृढ़ उत्तरदायित्व निभाने वाला व रूपांतरणकारी',
    personalityEn: 'You carry heavy responsibilities with surprising inner strength. You feel life intensely and value truth, loyalty, and real substance over fluff.',
    personalityHi: 'आप भारी जिम्मेदारियों को भीतर की गहरी ताकत से संभाल लेते हैं। आपको दिखावे से अधिक सच्चाई, निष्ठा और ठोस परिणाम प्रिय होते हैं।',
    careerEn: 'Strong in finance, law, architecture, creative production, healthcare, hospitality, or handling major organizational turnarounds.',
    careerHi: 'वित्त, कानून, निर्माण, रचनात्मक उत्पादन, स्वास्थ्य सेवा या बड़े बदलाव संभालने वाले नेतृत्व कार्यों में उत्तम प्रदर्शन करते हैं।',
    relationEn: 'Deeply devoted once committed, with strong protective instincts; needs a partner who respects honesty and personal dignity.',
    relationHi: 'एक बार जुड़ जाएँ तो पूरी निष्ठा से निभाते हैं; रिश्ते में ईमानदारी और परस्पर सम्मान आपके लिए सर्वोपरि है।',
    implEn: 'Delegate routine burdens instead of trying to shoulder everyone’s crises alone, and channel intensity into art or wealth building.',
    implHi: 'सबका बोझ अकेले उठाने के बजाय काम बाँटना सीखें और अपनी गहरी ऊर्जा को सृजन व संपत्ति निर्माण में लगाएँ।',
    precautionEn: 'Avoid extremes — swinging between overwork and indulgence, or holding quiet resentment instead of speaking early.',
    precautionHi: 'अति-परिश्रम या अति-आसक्ति के दो छोरों से बचें और मन की बात भीतर दबाने के बजाय समय पर सौम्यता से कह दें।',
  },
  {
    nameEn: 'Krittika', nameHi: 'कृत्तिका', lordEn: 'Sun', lordHi: 'सूर्य',
    archetypeEn: 'The Sharp Refiner & Dignified Protector', archetypeHi: 'तीक्ष्ण विवेकशील एवं स्वाभिमानी रक्षक',
    personalityEn: 'You have a sharp eye for quality and immediately spot insincerity. Behind a crisp, principled exterior sits a deeply nurturing heart for loved ones.',
    personalityHi: 'आपकी परख अत्यंत सटीक है और आप झूठ या मिलावट को तुरंत पहचान लेते हैं। बाहर से अनुशासित दिखने पर भी अपनों के प्रति बेहद स्नेही रहते हैं।',
    careerEn: 'Thrives in auditing, leadership, engineering, culinary/hospitality, design refinement, education, and high-standards advisory.',
    careerHi: 'प्रशासन, ऑडिट, इंजीनियरिंग, शिक्षा, गुणवत्ता प्रबंधन, पाक-कला या उच्च-स्तरीय परामर्श में उत्कृष्ट नाम कमाते हैं।',
    relationEn: 'Fiercely faithful and dependable, though blunt criticism can unintentionally sting sensitive family members.',
    relationHi: 'रिश्तों में अत्यंत विश्वसनीय होते हैं, लेकिन आपकी सीधी और तीखी आलोचना कभी-कभी संवेदनशील प्रियजनों को चुभ सकती है।',
    implEn: 'Soften truthful feedback with warmth first — people will then welcome your leadership instead of resisting it.',
    implHi: 'सच्ची सलाह देने से पहले दो मीठे प्रशंसा के शब्द जोड़ें — लोग आपके नेतृत्व को सहज स्वीकार करेंगे।',
    precautionEn: 'Watch acidity/heat in the body, sharp remarks during stress, and rigid stubbornness when compromise is wiser.',
    precautionHi: 'शरीर में पित्त/एसिडिटी, तनाव में कठोर वाणी और अनावश्यक ज़िद से सावधान रहें।',
  },
  {
    nameEn: 'Rohini', nameHi: 'रोहिणी', lordEn: 'Moon', lordHi: 'चन्द्र',
    archetypeEn: 'The Magnetic Builder & Creator of Comfort', archetypeHi: 'आकर्षक सृजनकर्ता एवं समृद्धि-निर्माता',
    personalityEn: 'You naturally attract comfort, beauty, and steady growth. You appreciate good food, tasteful surroundings, and stable long-term security.',
    personalityHi: 'आपमें सहज आकर्षण, सौंदर्य-बोध और धीरे-धीरे स्थायी समृद्धि खड़ी करने की अद्भुत क्षमता होती है। आपको शांत परिवेश व गुणवत्तापूर्ण जीवन प्रिय है।',
    careerEn: 'Flourishes in real estate, banking, design, hospitality, agriculture/organic brands, media, and customer-facing business.',
    careerHi: 'प्रॉपर्टी, बैंकिंग, डिज़ाइन, होटल-आतिथ्य, मीडिया, कृषि-उत्पाद और ग्राहक-केंद्रित व्यापार में श्रेष्ठ उन्नति मिलती है।',
    relationEn: 'Affectionate, sensual, and family-oriented, seeking emotional warmth and loyalty in equal measure.',
    relationHi: 'प्रेमपूर्ण, पारिवारिक और स्नेहिल स्वभाव होता है; रिश्ते में भावनात्मक सुरक्षा और समर्पण बहुत मायने रखता है।',
    implEn: 'Use your steady patience to build compounding assets (property, dividends, brand equity) rather than chasing short hype.',
    implHi: 'अपने धैर्य का उपयोग दीर्घकालिक संपत्ति, निवेश और विश्वसनीय पहचान बनाने में करें।',
    precautionEn: 'Guard against possessiveness in relationships, stubborn attachment to comfort zones, and sugar/weight creep.',
    precautionHi: 'रिश्तों में अधिक अधिकार-भाव, आराम-क्षेत्र से बाहर न निकलने की ज़िद और मीठे/वजन के प्रति सजग रहें।',
  },
  {
    nameEn: 'Mrigashira', nameHi: 'मृगशिरा', lordEn: 'Mars', lordHi: 'मंगल',
    archetypeEn: 'The Curious Seeker & Agile Explorer', archetypeHi: 'जिज्ञासु अन्वेषक एवं चतुर मार्गदर्शक',
    personalityEn: 'Your mind is always exploring — reading, asking why, comparing options. You have gentle charm paired with quiet mental restlessness.',
    personalityHi: 'आपका मन सदैव कुछ नया जानने और बेहतर विकल्प खोजने में लगा रहता है। आपके स्वभाव में सौम्यता और तेज़ जिज्ञासा का सुंदर मेल है।',
    careerEn: 'Great fit for research, journalism, travel, marketing, tech product design, teaching, and cross-functional consulting.',
    careerHi: 'शोध, पत्रकारिता, मार्केटिंग, प्रोडक्ट डिज़ाइन, यात्रा, शिक्षण और परामर्श के कार्यों में बहुत अच्छा प्रदर्शन करते हैं।',
    relationEn: 'Playful and thoughtful, though you need intellectual friendship alongside romance to stay deeply engaged.',
    relationHi: 'रिश्तों में मित्रता और बौद्धिक संवाद आपके लिए बहुत जरूरी है; केवल औपचारिकता से मन जल्दी ऊब सकता है।',
    implEn: 'Pick one core specialization to go deep in for 3 years so your wide curiosity turns into high authority.',
    implHi: 'अपनी विस्तृत जिज्ञासा को कम से कम ३ वर्ष तक एक मुख्य विषय में गहराई दें — इससे बड़ी विशेषज्ञता और आय मिलेगी।',
    precautionEn: 'Avoid chronic indecision (“grass is greener” syndrome), over-researching without acting, and nervous fatigue.',
    precautionHi: 'लगातार विकल्प बदलते रहने, निर्णय टालने और मानसिक थकान से बचने हेतु सीमा तय करें।',
  },
  {
    nameEn: 'Ardra', nameHi: 'आर्द्रा', lordEn: 'Rahu', lordHi: 'राहु',
    archetypeEn: 'The Storm-Breaker & Sharp Analyst', archetypeHi: 'संकट-विजेता एवं तीक्ष्ण विश्लेषक',
    personalityEn: 'Like rain clearing a heavy sky, you grow strongest after life shakes up old illusions. Your intellect cuts straight to root causes.',
    personalityHi: 'तूफान के बाद साफ आकाश की तरह, आप चुनौतियों से निकलकर पहले से कहीं अधिक स्पष्ट और मज़बूत बनते हैं। आपकी तार्किक पकड़ गहरी होती है।',
    careerEn: 'Excels in software, data analytics, medicine/surgery, crisis management, investigation, psychology, and modern research.',
    careerHi: 'सॉफ्टवेयर, डेटा विश्लेषण, चिकित्सा, संकट प्रबंधन, मनोविज्ञान और गहन तकनीकी शोध में उत्कृष्ट सफलता मिलती है।',
    relationEn: 'Deeply empathetic underneath a cool analytical surface; needs honest emotional space rather than superficial small talk.',
    relationHi: 'बाहर से तार्किक दिखने पर भी भीतर गहरी संवेदना रखते हैं; रिश्तों में बनावट के बजाय सच्ची समझ चाहते हैं।',
    implEn: 'Channel intense mental energy into solving hard technical or human problems and keep a calming daily grounding habit.',
    implHi: 'अपनी तीक्ष्ण बुद्धि को जटिल समस्याएँ सुलझाने में लगाएँ और मन की शांति के लिए रोज़ प्राणायाम अवश्य करें।',
    precautionEn: 'Avoid biting sarcasm when hurt, dwelling on past grievances, or burning bridges in a heated moment.',
    precautionHi: 'आहत होने पर तीखे व्यंग्य, पुरानी कड़वाहट पकड़े रहने और आवेश में संबंध तोड़ने से बचें।',
  },
  {
    nameEn: 'Punarvasu', nameHi: 'पुनर्वसु', lordEn: 'Jupiter', lordHi: 'बृहस्पति',
    archetypeEn: 'The Resilient Restorer & Optimistic Guide', archetypeHi: 'पुनर्निर्माता एवं आशावादी मार्गदर्शक',
    personalityEn: 'No matter what setback hits, you possess a remarkable gift for bouncing back wiser and calmer. People trust your fair, philosophical outlook.',
    personalityHi: 'जीवन में कोई भी झटका आए, आप उससे दोगुने विवेक और शांति के साथ दोबारा खड़े हो जाते हैं। लोग आपके निष्पक्ष और उदार स्वभाव पर भरोसा करते हैं।',
    careerEn: 'Shines in teaching, advisory, law, architecture, publishing, coaching, diplomacy, and ethical business leadership.',
    careerHi: 'शिक्षण, परामर्श, कानून, लेखन, वास्तुकला, कोचिंग और नैतिक व्यापार नेतृत्व में स्थायी सम्मान प्राप्त होता है।',
    relationEn: 'Forgiving, warm, and family-protective; values peace and mutual growth over petty drama.',
    relationHi: 'क्षमाशील, स्नेहिल और परिवार को जोड़कर रखने वाले होते हैं; घर में शांति और सद्भाव को सबसे ऊपर रखते हैं।',
    implEn: 'Turn your bounce-back wisdom into repeatable systems — document lessons learned so you do not repeat the same cycle twice.',
    implHi: 'अपने अनुभवों को लिखित नियम व प्रणाली में ढालें ताकि एक ही परीक्षा से बार-बार न गुजरना पड़े।',
    precautionEn: 'Avoid being overly accommodating to people who repeatedly misuse your generosity, and watch mild complacency.',
    precautionHi: 'जो लोग बार-बार आपकी उदारता का अनुचित लाभ उठाएँ, उनके प्रति स्पष्ट सीमा रखें और आलस्य से बचें।',
  },
  {
    nameEn: 'Pushya', nameHi: 'पुष्य', lordEn: 'Saturn', lordHi: 'शनि',
    archetypeEn: 'The Nurturing Pillar & Dependable Steward', archetypeHi: 'पोषक आधारस्तंभ एवं विश्वसनीय संरक्षक',
    personalityEn: 'Considered one of the most auspicious stars in Jyotish: you are steady, dutiful, and quietly generous — the person families lean on.',
    personalityHi: 'ज्योतिष के सर्वाधिक शुभ नक्षत्रों में से एक — आप शांत, कर्तव्यनिष्ठ और स्वाभाविक रूप से सबको संभालने वाले आधारस्तंभ हैं।',
    careerEn: 'Thrives in finance, government/institutional roles, education, healthcare, counseling, management, and long-term wealth building.',
    careerHi: 'वित्त, सरकारी/प्रशासनिक सेवा, शिक्षा, स्वास्थ्य, प्रबंधन और दीर्घकालिक संपत्ति निर्माण में श्रेष्ठ स्थान मिलता है।',
    relationEn: 'Loyal, protective, and caring through real actions; prefers steady devotion over flashy theatrics.',
    relationHi: 'दिखावे से नहीं बल्कि ठोस देखभाल और निष्ठा से प्रेम निभाते हैं; परिवार की सुरक्षा आपकी प्राथमिकता रहती है।',
    implEn: 'Balance caring for others with carving out time for your own ambition and personal rejuvenation.',
    implHi: 'परिवार और समाज की सेवा के साथ अपने स्वयं के लक्ष्यों और विश्राम के लिए भी नियमित समय सुरक्षित रखें।',
    precautionEn: 'Avoid quietly absorbing family stress without speaking up, and do not become overly cautious when a solid opportunity knocks.',
    precautionHi: 'सबकी चिंता चुपचाप अपने भीतर दबाने और अच्छे अवसर पर आवश्यकता से अधिक संकोच करने से बचें।',
  },
  {
    nameEn: 'Ashlesha', nameHi: 'आश्लेषा', lordEn: 'Mercury', lordHi: 'बुध',
    archetypeEn: 'The Strategic Psychologist & Deep Observer', archetypeHi: 'सूक्ष्म रणनीतिकार एवं गहन मनोवैज्ञानिक',
    personalityEn: 'Very few people can fool you — you read motives, body language, and hidden dynamics effortlessly. Your strategic mind is razor sharp.',
    personalityHi: 'आपको आसानी से कोई भ्रमित नहीं कर सकता — आप लोगों की नीयत और छिपे संकेतों को तुरंत समझ लेते हैं। आपकी रणनीतिक बुद्धि बेहद पैनी होती है।',
    careerEn: 'Excels in psychology, medicine/pharma, finance/investing, negotiation, cybersecurity, law, and strategic leadership.',
    careerHi: 'मनोविज्ञान, चिकित्सा/फार्मा, निवेश, कानून, साइबर सुरक्षा और उच्च रणनीति वाले नेतृत्व कार्यों में बड़ी सफलता मिलती है।',
    relationEn: 'Intensely loyal to your inner circle, though trust takes time to build and betrayal is not easily forgotten.',
    relationHi: 'अपने करीबी लोगों के प्रति गहरी निष्ठा रखते हैं, पर भरोसा धीरे बनता है और विश्वासघात को आसानी से नहीं भूलते।',
    implEn: 'Use your sharp insight to heal, advise, and protect rather than over-defending or suspecting harmless intentions.',
    implHi: 'अपनी सूक्ष्म समझ का उपयोग लोगों को सही राह दिखाने और सुरक्षा देने में करें, अनावश्यक संदेह पालने में नहीं।',
    precautionEn: 'Watch out for emotional secrecy, holding onto old hurts, or digestive/nervous tension from suppressed stress.',
    precautionHi: 'मन में बातें छुपाकर रखने, पुरानी कड़वाहट और दबे तनाव से होने वाली पाचन/नींद समस्या से सावधान रहें।',
  },
  {
    nameEn: 'Magha', nameHi: 'मघा', lordEn: 'Ketu', lordHi: 'केतु',
    archetypeEn: 'The Dignified Leader & Keeper of Legacy', archetypeHi: 'गरिमामय नेतृत्वकर्ता एवं परंपरा का संरक्षक',
    personalityEn: 'You carry natural poise, pride in your roots, and a desire to leave a respected legacy. You dislike petty politics and expect fairness.',
    personalityHi: 'आपके व्यक्तित्व में स्वाभाविक गरिमा, कुल-परंपरा के प्रति सम्मान और कुछ बड़ा व सम्मानित कर दिखाने की ललक होती है।',
    careerEn: 'Shines in executive leadership, administration, family business, heritage/law, public speaking, and senior advisory roles.',
    careerHi: 'उच्च प्रबंधन, प्रशासन, पारिवारिक व्यवसाय, कानून और समाज में सम्मानजनक नेतृत्व की भूमिकाओं में विशेष उत्कर्ष होता है।',
    relationEn: 'Generous and protective toward family, expecting mutual respect and loyalty in return.',
    relationHi: 'परिवार के लिए उदार और ढाल बनकर खड़े रहते हैं, और बदले में सम्मान व ईमानदारी की अपेक्षा रखते हैं।',
    implEn: 'Lead through service and mentorship — true authority grows fastest when people feel elevated around you.',
    implHi: 'विनम्रता और मार्गदर्शन से नेतृत्व करें — जब आपके साथ जुड़कर लोग आगे बढ़ते हैं तो आपकी प्रतिष्ठा कई गुना बढ़ती है।',
    precautionEn: 'Guard against rigid pride, sensitivity to status slights, or feeling overly bound by family expectations.',
    precautionHi: 'अहंकार, मान-सम्मान को लेकर अति-संवेदनशीलता और दूसरों की अपेक्षाओं के दबाव से बचें।',
  },
  {
    nameEn: 'Purva Phalguni', nameHi: 'पूर्वा फाल्गुनी', lordEn: 'Venus', lordHi: 'शुक्र',
    archetypeEn: 'The Warm Creator & Joyful Host', archetypeHi: 'रचनात्मक कलाकार एवं प्रसन्नचित्त सहयोगी',
    personalityEn: 'You bring warmth, humor, and creative flair wherever you go. People enjoy working and relaxing with you because you value joy and generosity.',
    personalityHi: 'आप जहाँ जाते हैं वहाँ उत्साह, मधुरता और रचनात्मक माहौल बना देते हैं। आपकी मिलनसारिता और उदारता लोगों को शीघ्र जोड़ लेती है।',
    careerEn: 'Flourishes in arts, media, branding, hospitality, events, HR/culture leadership, design, and client relationships.',
    careerHi: 'कला, मीडिया, ब्रांडिंग, आतिथ्य, डिज़ाइन, इवेंट प्रबंधन और जनसंपर्क क्षेत्रों में सहज सफलता मिलती है।',
    relationEn: 'Romantic, expressive, and affectionate; thrives when appreciation and quality time are shared openly.',
    relationHi: 'प्रेमपूर्ण और संवेदनशील होते हैं; रिश्ते में खुला स्नेह, सराहना और साथ बिताया समय बहुत खुशी देता है।',
    implEn: 'Pair your natural charm with consistent daily work blocks and automated savings so talent turns into lasting wealth.',
    implHi: 'अपनी रचनात्मक प्रतिभा के साथ नियमित कार्य-अनुशासन और बचत जोड़ें ताकि कला स्थायी संपत्ति में बदले।',
    precautionEn: 'Avoid impulse luxury spending, avoiding boring-but-vital paperwork, or seeking constant approval from others.',
    precautionHi: 'सुख-सुविधा पर अचानक खर्च, जरूरी कागज़ी काम टालने और हर किसी को खुश करने की कोशिश से बचें।',
  },
  {
    nameEn: 'Uttara Phalguni', nameHi: 'उत्तरा फाल्गुनी', lordEn: 'Sun', lordHi: 'सूर्य',
    archetypeEn: 'The Honorable Partner & Reliable Builder', archetypeHi: 'निष्ठावान सहयोगी एवं सुव्यवस्थित निर्माता',
    personalityEn: 'You combine warmth with rock-solid dependability. When you give your word — in marriage, friendship, or business — people can bank on it.',
    personalityHi: 'आपमें आत्मीयता और पक्के अनुशासन का दुर्लभ मेल है। विवाह, मित्रता या व्यापार में आपका दिया हुआ वचन पत्थर की लकीर होता है।',
    careerEn: 'Strong in partnerships, corporate leadership, consulting, social enterprises, healthcare, law, and structured operations.',
    careerHi: 'साझेदारी व्यवसाय, कॉर्पोरेट नेतृत्व, परामर्श, कानून, स्वास्थ्य और सुव्यवस्थित संचालन में दीर्घकालिक सफलता मिलती है।',
    relationEn: 'Steadfast, supportive, and respectful; marriage and long-term alliances tend to elevate your stability.',
    relationHi: 'दांपत्य व दीर्घकालिक संबंधों में अत्यंत स्थिर और सहायक होते हैं — सही जीवनसाथी या साझेदार आपकी उन्नति बढ़ाते हैं।',
    implEn: 'Build long-term alliances and formal agreements — your chart rewards structured teamwork over lone-wolf gambles.',
    implHi: 'दीर्घकालिक साझेदारी और स्पष्ट समझौतों के साथ आगे बढ़ें — अकेले जोखिम लेने से अधिक लाभ सुसंगठित टीम से मिलेगा।',
    precautionEn: 'Avoid taking on unfair workloads out of sheer politeness, or letting perfectionism make you overly critical.',
    precautionHi: 'केवल शालीनता के कारण दूसरों का अनुचित काम अपने सिर न लें और छोटी कमियों पर अधिक तनाव न पालें।',
  },
  {
    nameEn: 'Hasta', nameHi: 'हस्त', lordEn: 'Moon', lordHi: 'चन्द्र',
    archetypeEn: 'The Skilled Craftsperson & Practical Problem-Solver', archetypeHi: 'कुशल शिल्पी एवं व्यावहारिक समाधानकर्ता',
    personalityEn: 'You have clever hands, quick wit, and a gift for turning rough ideas into tangible, working results. People admire your resourcefulness.',
    personalityHi: 'आपके हाथों और बुद्धि में अद्भुत कौशल होता है — आप विचारों को तुरंत ठोस व उपयोगी परिणाम में बदल देते हैं। आपकी व्यावहारिकता सबको भाती है।',
    careerEn: 'Excels in design, engineering, surgery/healing, finance/trading, craft, writing, software, and hands-on entrepreneurship.',
    careerHi: 'डिज़ाइन, इंजीनियरिंग, चिकित्सा, सॉफ्टवेयर, लेखन, वित्त और स्व-व्यवसाय में विशेष निपुणता से उन्नति मिलती है।',
    relationEn: 'Helpful, attentive to small details, and lighthearted, though anxious overthinking can sometimes make you controlling.',
    relationHi: 'छोटी-छोटी जरूरतों का ध्यान रखने वाले और हँसमुख होते हैं, पर चिंता बढ़ने पर हर चीज अपने नियंत्रण में रखने की आदत उभर सकती है।',
    implEn: 'Keep building tangible portfolio assets and master one precision craft — your skill is your lifelong safety net.',
    implHi: 'अपने किसी एक विशिष्ट कौशल को निरंतर निखारें — आपका व्यावहारिक हुनर ही जीवन भर आर्थिक सुरक्षा देगा।',
    precautionEn: 'Avoid micromanaging loved ones, nervous overwork without breaks, and trying to control outcomes outside your hands.',
    precautionHi: 'हर छोटी बात को नियंत्रित करने, बिना विश्राम काम करने और अनावश्यक मानसिक बेचैनी से बचें।',
  },
  {
    nameEn: 'Chitra', nameHi: 'चित्रा', lordEn: 'Mars', lordHi: 'मंगल',
    archetypeEn: 'The Master Architect & Visionary Designer', archetypeHi: 'दक्ष वास्तुकार एवं दूरदर्शी सृजनकर्ता',
    personalityEn: 'Like a faceted jewel, you notice structure, symmetry, and aesthetics everywhere. You are ambitious, visually sharp, and determined to create standout work.',
    personalityHi: 'तराशे हुए रत्न की भाँति आप हर कार्य में सुंदरता, संतुलन और उत्कृष्टता खोजते हैं। आप महत्वाकांक्षी और मौलिक निर्माण करने वाले होते हैं।',
    careerEn: 'Shines in architecture, software/UX design, branding, engineering, jewelry/fashion, filmmaking, and strategic consulting.',
    careerHi: 'आर्किटेक्चर, डिज़ाइन, इंजीनियरिंग, मीडिया, ब्रांडिंग और सृजनात्मक उद्यम में विशिष्ट पहचान बनती है।',
    relationEn: 'Passionate and devoted, seeking a partner who values both visual harmony and genuine intellectual respect.',
    relationHi: 'रिश्तों में गहरा लगाव और सौंदर्य-बोध रखते हैं; ऐसा साथी पसंद करते हैं जो आपके विचारों और सपनों का सम्मान करे।',
    implEn: 'Ship imperfect drafts early instead of polishing forever, and align outer appearance with inner peace.',
    implHi: 'अति-पूर्णता के चक्कर में काम अटकाने के बजाय समय पर आगे बढ़ाएँ और बाहरी चमक के साथ भीतरी शांति संतुलित रखें।',
    precautionEn: 'Watch pride, sharp criticism of messy environments/people, and ego friction when your aesthetic vision is questioned.',
    precautionHi: 'अहं, दूसरों की कमियों पर तीखी टिप्पणी और अपनी बात मनवाने की ज़िद से सावधान रहें।',
  },
  {
    nameEn: 'Swati', nameHi: 'स्वाति', lordEn: 'Rahu', lordHi: 'राहु',
    archetypeEn: 'The Independent Diplomat & Self-Made Trader', archetypeHi: 'स्वतंत्र कूटनीतिज्ञ एवं स्व-निर्मित उद्यमी',
    personalityEn: 'Like a flexible reed in strong wind, you bend without breaking. You prize personal freedom, polite diplomacy, and building your own path.',
    personalityHi: 'तेज़ हवा में भी लचीले पौधे की तरह आप कठिन हालात में झुककर संभल जाते हैं, टूटते नहीं। आपको स्वतंत्रता, विनम्र व्यवहार और आत्मनिर्भरता प्रिय है।',
    careerEn: 'Thrives in business, trade, law, diplomacy, aviation/travel, tech consulting, sales, and independent freelancing.',
    careerHi: 'व्यापार, परामर्श, कानून, सेल्स, यात्रा, तकनीक और स्वतंत्र उद्यम में स्व-बल से बड़ी उन्नति मिलती है।',
    relationEn: 'Courteous, fair, and adaptable; needs mutual trust and personal space rather than clinginess.',
    relationHi: 'विनम्र, न्यायप्रिय और तालमेल बिठाने वाले होते हैं; रिश्ते में विश्वास के साथ थोड़ी व्यक्तिगत स्वतंत्रता जरूरी रहती है।',
    implEn: 'Commit firmly to your top two goals each year — your adaptability becomes unstoppable once anchored to focus.',
    implHi: 'हर वर्ष केवल दो बड़े लक्ष्यों पर पक्का टिके रहें — एकाग्रता जुड़ते ही आपका लचीलापन बड़ी सफलता दिलाएगा।',
    precautionEn: 'Avoid drifting in too many directions, people-pleasing at your own expense, or delaying tough boundary conversations.',
    precautionHi: 'अनेक दिशाओं में ध्यान बिखेरने, सबको खुश करने में खुद का नुकसान करने और स्पष्ट “ना” न कह पाने से बचें।',
  },
  {
    nameEn: 'Vishakha', nameHi: 'विशाखा', lordEn: 'Jupiter', lordHi: 'बृहस्पति',
    archetypeEn: 'The Focused Achiever & Persistent Finisher', archetypeHi: 'एकाग्र लक्ष्य-साधक एवं धैर्यवान विजेता',
    personalityEn: 'Once you lock onto a goal, you stay with it patiently until it ripens. You are articulate, purposeful, and often reach peak stride after your late 20s.',
    personalityHi: 'एक बार लक्ष्य तय कर लें तो आप पूरी लगन से उसके पकने तक डटे रहते हैं। आपकी वाणी प्रभावशाली होती है और उम्र के साथ सफलता और निखरती है।',
    careerEn: 'Excels in leadership, law, policy, sales, research, entrepreneurship, and fields rewarding long-haul determination.',
    careerHi: 'नेतृत्व, कानून, प्रशासन, शोध, सेल्स और दीर्घकालिक लक्ष्य वाले व्यवसाय में उल्लेखनीय ऊँचाई प्राप्त होती है।',
    relationEn: 'Intense and loyal, desiring deep partnership; benefits from letting go of competitive score-keeping at home.',
    relationHi: 'रिश्तों में गहरी निष्ठा रखते हैं, पर घर-परिवार में प्रतिस्पर्धा के बजाय सहज सहयोग रखना सुख बढ़ाता है।',
    implEn: 'Celebrate milestones along the way — do not wait for the final trophy to enjoy your life and family.',
    implHi: 'केवल अंतिम बड़े लक्ष्य का इंतज़ार न करें — रास्ते की छोटी सफलताओं और परिवार के क्षणों का भी आनंद लें।',
    precautionEn: 'Guard against envy of faster-rising peers, tunnel vision that overlooks health, or sharp impatience when delayed.',
    precautionHi: 'दूसरों की तेज़ प्रगति से तुलना, लक्ष्य की धुन में सेहत भूलने और देरी पर झुंझलाहट से बचें।',
  },
  {
    nameEn: 'Anuradha', nameHi: 'अनुराधा', lordEn: 'Saturn', lordHi: 'शनि',
    archetypeEn: 'The Loyal Bridge-Builder & Quiet Strategist', archetypeHi: 'निष्ठावान सेतु-निर्माता एवं शांत रणनीतिकार',
    personalityEn: 'You have a rare gift for building deep friendships and succeeding even in tough environments — like a lotus blooming in muddy water.',
    personalityHi: 'कठिन परिस्थितियों में भी कमल की तरह खिलकर रास्ता बना लेना आपकी विशेषता है। आप गहरी मित्रता व भरोसेमंद नेटवर्क बनाने में माहिर होते हैं।',
    careerEn: 'Thrives in organizational leadership, finance, research, international work, counseling, analytics, and team management.',
    careerHi: 'प्रबंधन, वित्त, शोध, विदेश से जुड़े कार्य, डेटा विश्लेषण और टीम-निर्माण में स्थायी सफलता प्राप्त होती है।',
    relationEn: 'Deeply devoted and dependable; values emotional loyalty above everything and stands by loved ones through storms.',
    relationHi: 'अत्यंत समर्पित और वफादार होते हैं; संकट के समय अपनों का साथ कभी नहीं छोड़ते।',
    implEn: 'Use your steady organizational talent to build institutional trust and long-term networks across geographies.',
    implHi: 'अपनी संगठन-क्षमता और विश्वसनीयता से दीर्घकालिक नेटवर्क व संस्थागत भरोसा खड़ा करें।',
    precautionEn: 'Avoid bottling up frustration, over-sacrificing for ungrateful people, or harsh self-criticism.',
    precautionHi: 'भीतर घुटन दबाने, गलत लोगों के लिए अधिक त्याग करने और स्वयं के प्रति अति-कठोर होने से बचें।',
  },
  {
    nameEn: 'Jyeshtha', nameHi: 'ज्येष्ठा', lordEn: 'Mercury', lordHi: 'बुध',
    archetypeEn: 'The Senior Protector & Seasoned Problem-Solver', archetypeHi: 'वरिष्ठ संरक्षक एवं परिपक्व संकटमोचक',
    personalityEn: 'You often feel older and wiser than your peers, stepping naturally into the elder/protector role. Your mind is sharp, courageous, and self-reliant.',
    personalityHi: 'आप अपनी उम्र से अधिक परिपक्व और जिम्मेदार सोच रखते हैं। कठिन वक्त में परिवार और टीम स्वतः आपकी ओर मार्गदर्शन के लिए देखती है।',
    careerEn: 'Excels in executive authority, defense/admin, law, technical architecture, journalism, and senior advisory.',
    careerHi: 'उच्च प्रशासन, कानून, तकनीकी नेतृत्व, पत्रकारिता और संकट प्रबंधन के क्षेत्रों में विशेष प्रतिष्ठा मिलती है।',
    relationEn: 'Fiercely protective of family, though your strong opinions can sometimes feel controlling unless softened with listening.',
    relationHi: 'परिवार के प्रति रक्षक भाव रखते हैं, किंतु अपनी मजबूत राय के साथ दूसरों की बात शांति से सुनना रिश्तों को और मधुर बनाएगा।',
    implEn: 'Mentor others while allowing yourself to ask for help too — you do not have to be invincible every day.',
    implHi: 'दूसरों का सहारा बनते हुए कभी-कभी खुद भी भरोसेमंद लोगों से सहयोग लेने में संकोच न करें।',
    precautionEn: 'Watch out for carrying hidden anxiety, distrusting others’ competence, or reacting sharply to perceived disrespect.',
    precautionHi: 'भीतरी चिंता छुपाने, हर काम खुद करने की ज़िद और छोटी बात को सम्मान से जोड़कर आहत होने से बचें।',
  },
  {
    nameEn: 'Moola', nameHi: 'मूल', lordEn: 'Ketu', lordHi: 'केतु',
    archetypeEn: 'The Root-Cause Seeker & Fearless Truth-Finder', archetypeHi: 'जड़ तक पहुँचने वाला एवं निर्भीक सत्य-अन्वेषी',
    personalityEn: 'Surface answers never satisfy you — you dig straight to the root of every issue. Life transforms you deeply so you become unshakably wise.',
    personalityHi: 'सतही जवाब आपको कभी संतुष्ट नहीं करते — आप हर बात की जड़ तक पहुँचते हैं। जीवन के अनुभव आपको भीतर से अडिग और ज्ञानी बनाते हैं।',
    careerEn: 'Strong in medicine/herbs, deep research, investigation, law, philosophy, software architecture, and turnaround leadership.',
    careerHi: 'गहन शोध, चिकित्सा, कानून, दर्शन, सॉफ्टवेयर आर्किटेक्चर और जटिल सुधार कार्यों में अद्भुत सफलता मिलती है।',
    relationEn: 'Authentic and intense; prefers real, honest bonding over polite pretense.',
    relationHi: 'रिश्तों में पूरी सच्चाई और गहराई चाहते हैं; दिखावटी औपचारिकता से आपको घुटन होती है।',
    implEn: 'Pair your talent for dismantling what is broken with patient rebuilding — destroy bad habits, build solid foundations.',
    implHi: 'पुरानी कमियों को जड़ से सुधारने के साथ नए व स्थिर निर्माण पर भी पूरा धैर्य लगाएँ।',
    precautionEn: 'Avoid abrupt “burn it all down” decisions during frustration, harsh bluntness, or neglecting financial stability.',
    precautionHi: 'निराशा में अचानक सब कुछ छोड़ने के निर्णय, कठोर बोल और आर्थिक सुरक्षा की अनदेखी से बचें।',
  },
  {
    nameEn: 'Purva Ashadha', nameHi: 'पूर्वाषाढ़ा', lordEn: 'Venus', lordHi: 'शुक्र',
    archetypeEn: 'The Invincible Optimist & Inspiring Persuader', archetypeHi: 'अजेय आशावादी एवं प्रेरक वक्ता',
    personalityEn: 'You have an upbeat, persuasive spirit that rarely accepts defeat. Once convinced of a cause, you rally others with confidence and warmth.',
    personalityHi: 'आपका उत्साह और आत्मविश्वास संक्रामक होता है — आप हार जल्दी नहीं मानते और अपनी बात से लोगों को सहज प्रेरित कर लेते हैं।',
    careerEn: 'Shines in leadership, marketing, teaching, law, hospitality, shipping/water-linked sectors, media, and entrepreneurship.',
    careerHi: 'नेतृत्व, मार्केटिंग, शिक्षण, कानून, मीडिया, आतिथ्य और व्यवसाय में प्रबल प्रगति होती है।',
    relationEn: 'Loyal, lively, and proud of loved ones; flourishes when both partners encourage each other’s dreams.',
    relationHi: 'जीवंत और सहयोगी साथी होते हैं; जहाँ एक-दूसरे के सपनों का सम्मान हो वहाँ रिश्ता खूब खिलता है।',
    implEn: 'Back your natural confidence with solid data and feedback — humility turns good persuasion into lasting greatness.',
    implHi: 'अपने आत्मविश्वास के साथ ठोस तथ्यों व विनम्रता का मेल रखें — इससे आपकी सफलता दीर्घकालिक बनेगी।',
    precautionEn: 'Guard against overconfidence, debating just to win, or refusing to adjust course when facts change.',
    precautionHi: 'अति-आत्मविश्वास, केवल जीतने के लिए बहस करने और तथ्य बदलने पर भी जिद पकड़े रहने से बचें।',
  },
  {
    nameEn: 'Uttara Ashadha', nameHi: 'उत्तराषाढ़ा', lordEn: 'Sun', lordHi: 'सूर्य',
    archetypeEn: 'The Enduring Victor & Ethical Architect', archetypeHi: 'स्थायी विजेता एवं नैतिक निर्माता',
    personalityEn: 'Your victories may take steady patience, but once won, they stick permanently. People respect your integrity, discipline, and calm dignity.',
    personalityHi: 'आपकी सफलता भले धीमी गति से आए, लेकिन एक बार मिलने पर वह अत्यंत स्थायी और अडिग रहती है। लोग आपकी ईमानदारी व धैर्य का आदर करते हैं।',
    careerEn: 'Thrives in government, senior management, law, academia, engineering, finance, and institution-building.',
    careerHi: 'प्रशासन, वरिष्ठ प्रबंधन, कानून, शिक्षा, इंजीनियरिंग, वित्त और संस्था-निर्माण में सर्वोच्च प्रतिष्ठा मिलती है।',
    relationEn: 'Sincere, responsible, and committed for life; shows love through steadfast reliability.',
    relationHi: 'रिश्तों में अत्यंत गंभीर, ईमानदार और आजीवन साथ निभाने वाले होते हैं।',
    implEn: 'Play the long game — invest in reputation, clean ethics, and steady compounding rather than quick applause.',
    implHi: 'दीर्घकालिक लक्ष्य चुनें — स्वच्छ छवि, नैतिकता और निरंतर परिश्रम ही आपको शिखर तक ले जाएगा।',
    precautionEn: 'Avoid carrying solitary pressure silently or being so duty-bound that you forget joy and rest.',
    precautionHi: 'अकेले सारा दबाव ढोने और कर्तव्य की दौड़ में व्यक्तिगत खुशी व विश्राम भूलने से बचें।',
  },
  {
    nameEn: 'Shravana', nameHi: 'श्रवण', lordEn: 'Moon', lordHi: 'चन्द्र',
    archetypeEn: 'The Wise Listener & Lifelong Learner', archetypeHi: 'विवेकशील श्रोता एवं आजीवन जिज्ञासु',
    personalityEn: 'Your greatest superpower is deep listening — you absorb wisdom from teachers, markets, and people, then turn it into calm, accurate action.',
    personalityHi: 'आपकी सबसे बड़ी शक्ति ध्यानपूर्वक सुनना और समझना है — आप अनुभव व ज्ञान को आत्मसात कर अत्यंत सटीक निर्णय लेते हैं।',
    careerEn: 'Excels in consulting, teaching, media/podcasts, counseling, HR, finance, tech strategy, and leadership roles.',
    careerHi: 'परामर्श, शिक्षण, मीडिया, काउंसलिंग, वित्त, रणनीति और प्रबंधन में विशिष्ट पहचान व आय प्राप्त होती है।',
    relationEn: 'Attentive, polite, and family-oriented; seeks respectful dialogue and peaceful home harmony.',
    relationHi: 'संवेदनशील, विनम्र और परिवार-प्रिय होते हैं; घर में शांत संवाद और आदरपूर्ण माहौल को महत्व देते हैं।',
    implEn: 'Curate who you listen to — surround yourself with calm, high-integrity mentors and tune out noisy gossip.',
    implHi: 'सही संगति व अनुभवी गुरुजनों का चुनाव करें और नकारात्मक अफवाहों से अपने मन को दूर रखें।',
    precautionEn: 'Guard against hypersensitivity to criticism, over-absorbing others’ worries, or ear/throat/sleep fatigue.',
    precautionHi: 'आलोचना को अधिक दिल से लगाने, दूसरों की चिंता अपने मन में भरने और कान-गले व नींद की थकान से बचें।',
  },
  {
    nameEn: 'Dhanishta', nameHi: 'धनिष्ठा', lordEn: 'Mars', lordHi: 'मंगल',
    archetypeEn: 'The Rhythmic Achiever & Resource Organizer', archetypeHi: 'लयबद्ध कर्मयोगी एवं संसाधन-संपन्न',
    personalityEn: 'You have natural timing, energy, and ambition for tangible prosperity. You enjoy music, rhythm, teamwork, and achieving visible milestones.',
    personalityHi: 'आपमें सही समय पर ठोस कदम उठाने, ऊर्जा और समृद्धि अर्जित करने का स्वाभाविक गुण होता है। संगीत, व्यवस्था और समूह कार्य में रुचि रहती है।',
    careerEn: 'Strong in finance, real estate, engineering, music/media, logistics, operations, and community/corporate leadership.',
    careerHi: 'वित्त, प्रॉपर्टी, इंजीनियरिंग, मीडिया-संगीत, संचालन और नेतृत्व क्षेत्रों में उत्तम आर्थिक प्रगति होती है।',
    relationEn: 'Generous provider with high standards; marriage thrives best when ego and emotional vulnerability are both honored.',
    relationHi: 'परिवार को हर सुविधा देने में तत्पर रहते हैं; दांपत्य में अपनी भावनाएँ खुलकर साझा करना और अहं छोड़ना सुख बढ़ाता है।',
    implEn: 'Match your high drive with emotional warmth at home — financial success feels twice as rich when loved ones feel heard.',
    implHi: 'आर्थिक सफलता की दौड़ के साथ घर में आत्मीय समय और भावनात्मक संवाद को बराबर महत्व दें।',
    precautionEn: 'Avoid impatience with slower people, keeping emotional walls up, or letting material pride create distance.',
    precautionHi: 'धीमे लोगों पर झुंझलाने, भीतर की भावनाएँ छिपाने और भौतिक उपलब्धियों के अहं से बचें।',
  },
  {
    nameEn: 'Shatabhisha', nameHi: 'शतभिषा', lordEn: 'Rahu', lordHi: 'राहु',
    archetypeEn: 'The Independent Healer & Systems Thinker', archetypeHi: 'स्वतंत्र चिकित्सक एवं सूक्ष्म प्रणाली-विश्लेषक',
    personalityEn: 'You are fiercely independent, truthful, and ahead of your time. You solve problems others find baffling — from complex tech to deep health or life mysteries.',
    personalityHi: 'आप स्वतंत्र विचारों वाले, स्पष्टवादी और समय से आगे सोचने वाले होते हैं। जटिल तकनीकी, स्वास्थ्य या जीवन-समस्याओं का अनोखा हल निकालते हैं।',
    careerEn: 'Excels in medicine/diagnostics, science, software, astronomy/astrology, aviation, research, and independent consulting.',
    careerHi: 'चिकित्सा, विज्ञान, सॉफ्टवेयर, शोध, ज्योतिष-खगोल और स्वतंत्र परामर्श में असाधारण क्षमता दिखती है।',
    relationEn: 'Loyal yet private; needs a secure partner who understands your need for occasional quiet solitude.',
    relationHi: 'निष्ठावान पर एकांतप्रिय होते हैं; ऐसा साथी श्रेष्ठ रहता है जो आपकी निजता और शांत समय का सम्मान करे।',
    implEn: 'Share your original insights clearly with a trusted circle so isolation never blocks your breakthroughs.',
    implHi: 'अपने मौलिक विचारों को विश्वसनीय सहयोगियों के साथ साझा करें ताकि एकाकीपन आपकी प्रगति न रोके।',
    precautionEn: 'Guard against withdrawing completely when stressed, cynical overthinking, or irregular sleep/hydration.',
    precautionHi: 'तनाव में सबसे कट जाने, अधिक संदेह या निराशावादी सोच और अनियमित नींद से सावधान रहें।',
  },
  {
    nameEn: 'Purva Bhadrapada', nameHi: 'पूर्व भाद्रपद', lordEn: 'Jupiter', lordHi: 'बृहस्पति',
    archetypeEn: 'The Passionate Idealist & Deep Thinker', archetypeHi: 'तीव्र आदर्शवादी एवं गहन चिंतक',
    personalityEn: 'You have an intense mind that looks beyond ordinary routine toward bigger meaning. You are generous, philosophical, and fiercely loyal to principles.',
    personalityHi: 'आपकी सोच सामान्य ढर्रे से ऊँची और गहरी होती है। आप सिद्धांतवादी, उदार और जीवन के बड़े उद्देश्य को समझने वाले होते हैं।',
    careerEn: 'Strong in research, teaching, finance, technology, social impact, writing, medicine, and advisory leadership.',
    careerHi: 'शोध, शिक्षण, वित्त, तकनीक, लेखन, समाज-सेवा और मार्गदर्शक भूमिकाओं में विशेष सम्मान मिलता है।',
    relationEn: 'Deeply devoted once committed, though intense moods or high ideals require gentle grounding and open talk.',
    relationHi: 'रिश्तों में गहरा समर्पण रहता है, लेकिन उच्च आदर्शों के साथ व्यावहारिक धैर्य व खुला संवाद बनाए रखना लाभकारी है।',
    implEn: 'Keep one foot firmly in practical daily routines (sleep, savings, exercise) while pursuing high ideals.',
    implHi: 'ऊँचे विचारों के साथ व्यावहारिक दिनचर्या — नींद, बचत और व्यायाम — को मजबूत बनाए रखें।',
    precautionEn: 'Avoid anxious overthinking, taking on the world’s pain personally, or sudden sharp outbursts when overwhelmed.',
    precautionHi: 'अत्यधिक चिंता, हर किसी का दुख खुद पर ओढ़ लेने और दबाव में अचानक उग्र प्रतिक्रिया देने से बचें।',
  },
  {
    nameEn: 'Uttara Bhadrapada', nameHi: 'उत्तर भाद्रपद', lordEn: 'Saturn', lordHi: 'शनि',
    archetypeEn: 'The Calm Sage & Deep-Water Anchor', archetypeHi: 'शांत मनीषी एवं गहन स्थिरता का आधार',
    personalityEn: 'Calm on the outside, extraordinarily deep within — you possess maturity, compassion, and quiet endurance that grows stronger every decade.',
    personalityHi: 'बाहर से शांत और भीतर से अत्यंत गहरे — आपमें धैर्य, करुणा और ऐसी परिपक्वता होती है जो हर दशक के साथ और निखरती जाती है।',
    careerEn: 'Thrives in advisory, finance/wealth management, academia, healthcare, charity/NGOs, writing, and long-term strategy.',
    careerHi: 'परामर्श, वित्त प्रबंधन, शिक्षा, स्वास्थ्य, लेखन और दीर्घकालिक रणनीति के कार्यों में स्थायी सफलता मिलती है।',
    relationEn: 'Patient, forgiving, and emotionally steady; brings deep peace and loyalty to marriage and family.',
    relationHi: 'धैर्यवान, क्षमाशील और भावनात्मक रूप से स्थिर होते हैं — आपके साथ घर में गहरा सुकून रहता है।',
    implEn: 'Step forward visibly to claim fair credit for your steady work — quiet wisdom deserves fair recognition.',
    implHi: 'अपने शांत और ठोस काम का उचित श्रेय लेने में संकोच न करें — विनम्रता के साथ आत्म-प्रस्तुति भी आवश्यक है।',
    precautionEn: 'Avoid procrastination, absorbing others’ sadness, or delaying action while waiting for the “perfect” sign.',
    precautionHi: 'कार्य टालने, दूसरों की उदासी अपने मन पर लेने और “एकदम सही समय” के इंतज़ार में अवसर चूकने से बचें।',
  },
  {
    nameEn: 'Revati', nameHi: 'रेवती', lordEn: 'Mercury', lordHi: 'बुध',
    archetypeEn: 'The Compassionate Guide & Graceful Finisher', archetypeHi: 'करुणामय मार्गदर्शक एवं सौम्य पूर्णकर्ता',
    personalityEn: 'Gentle, imaginative, and deeply humane — you have an innate gift for guiding people safely across transitions and sensing unspoken needs.',
    personalityHi: 'सौम्य, कल्पनाशील और करुणामय — आप लोगों को कठिन मोड़ से सुरक्षित पार लगाने और बिना कहे उनकी जरूरत समझने की कला रखते हैं।',
    careerEn: 'Excels in creative arts, counseling, healthcare, teaching, hospitality, travel/global roles, design, and ethical business.',
    careerHi: 'रचनात्मक कला, काउंसलिंग, स्वास्थ्य, शिक्षण, यात्रा/विदेश से जुड़े कार्य और सौम्य व्यवसाय में श्रेष्ठ प्रगति होती है।',
    relationEn: 'Tender, nurturing, and romantic; thrives with a kind, grounded partner who respects emotional sensitivity.',
    relationHi: 'कोमल, स्नेहिल और संवेदनशील होते हैं; दयालु व व्यवहारिक जीवनसाथी के साथ अत्यंत सुखी जीवन बनता है।',
    implEn: 'Set gentle, firm boundaries around your time and money so your kindness fuels prosperity instead of exhaustion.',
    implHi: 'अपने समय और धन की स्पष्ट सीमा तय करें ताकि आपकी दयालुता थकान नहीं बल्कि समृद्धि लाए।',
    precautionEn: 'Guard against trusting too easily, over-giving to unreciprocated relationships, or letting escapism delay practical bills.',
    precautionHi: 'जल्दी भरोसा कर लेने, एकतरफा रिश्तों में खुद को थकाने और व्यावहारिक हिसाब-किताब टालने से बचें।',
  },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function houseDist(fromRashi: number, toRashi: number): number {
  return ((toRashi - fromRashi + 12) % 12) + 1;
}

function getBhaveshPlacementInsight(
  houseNum: number,
  placedHouse: number,
  lordEn: string,
  lordHi: string
): { en: string; hi: string } {
  if (houseNum === placedHouse) {
    return {
      en: `Its ruler (${lordEn}) sits right in its own house (House ${placedHouse}) — in 30 years of practice, this is one of the strongest signs of self-protection and reliable, long-term stability in this area of life.`,
      hi: `इस भाव का स्वामी (${lordHi}) अपने ही घर (भाव ${placedHouse}) में विराजमान है — ३० वर्षों के अनुभव में यह इस जीवन-क्षेत्र की मजबूत सुरक्षा और स्थायी शुभ परिणाम का श्रेष्ठ संकेत माना जाता है।`,
    };
  }
  const inKendra = [1, 4, 7, 10].includes(placedHouse);
  const inTrikona = [5, 9].includes(placedHouse);
  const inUpachaya = [3, 6, 10, 11].includes(placedHouse);
  const inDusthana = [6, 8, 12].includes(placedHouse);
  const targetMeta = HOUSE_LAYMAN_META[placedHouse];

  if (houseNum === 10 && placedHouse === 6) {
    return {
      en: `Your Career Lord (${lordEn}) sits in the 6th House (Service & Problem-Solving) — in real life you shine in roles where you fix tough bottlenecks, manage operations, law, health, or beat stiff competition.`,
      hi: `आपके कर्मेश (${lordHi}) षष्ठ भाव (सेवा व समस्या-समाधान) में हैं — वास्तविक जीवन में आप जटिल काम सुलझाने, नौकरी/प्रशासन, चिकित्सा, कानून या प्रतिस्पर्धी क्षेत्रों में विशेष नाम कमाते हैं।`,
    };
  }
  if (houseNum === 7 && placedHouse === 12) {
    return {
      en: `Your Marriage/Partnership Lord (${lordEn}) sits in the 12th House (Foreign/Private) — this often links your spouse or business partners to a distant city/overseas background, or means your relationship thrives best with quiet privacy and clear financial transparency.`,
      hi: `सप्तमेश (${lordHi}) द्वादश भाव (विदेश/एकांत) में हैं — कई बार जीवनसाथी या व्यापारिक साझेदारी दूर स्थान/विदेश से जुड़ती है, और दांपत्य में एकांत-सम्मान व पारदर्शी बजट बहुत सुख देता है।`,
    };
  }
  if (houseNum === 2 && placedHouse === 11) {
    return {
      en: `Your Savings Lord (${lordEn}) sits in the 11th House (Income & Gains) — a classic practical wealth link where regular income and strong networks feed directly into family savings.`,
      hi: `धनेश (${lordHi}) एकादश (लाभ) भाव में हैं — यह व्यावहारिक धन-वृद्धि का सुंदर योग है जहाँ नियमित आय और मित्र-नेटवर्क सीधे आपकी बचत बढ़ाते हैं।`,
    };
  }
  if (houseNum === 1 && inDusthana) {
    return {
      en: `Your Self/Vitality Lord (${lordEn}) sits in House ${placedHouse} (${targetMeta.topicEn}) — you are a self-made fighter who grows through real-world challenges, deep research, or distant places. Prioritizing health routine and avoiding silent stress makes you thrive.`,
      hi: `आपके लग्नेश (${lordHi}) भाव ${placedHouse} (${targetMeta.topicHi}) में हैं — आप स्व-निर्मित योद्धा हैं जो अनुभव, शोध या दूर स्थान के प्रयास से आगे बढ़ते हैं; स्वास्थ्य और दिनचर्या सँभालकर रखने से बड़ी सफलता मिलती है।`,
    };
  }

  if (inTrikona) {
    return {
      en: `Its ruler (${lordEn}) sits in a fortunate Trikona (House ${placedHouse}: ${targetMeta.topicEn}), giving natural grace, creative intelligence, and timely support to this part of your life.`,
      hi: `इस भाव का स्वामी (${lordHi}) शुभ त्रिकोण (भाव ${placedHouse}: ${targetMeta.topicHi}) में बैठा है — इससे इस क्षेत्र में विवेक, भाग्य का सहारा और सही समय पर अवसर मिलते हैं।`,
    };
  }
  if (inKendra) {
    return {
      en: `Its ruler (${lordEn}) occupies a strong pillar House (House ${placedHouse}: ${targetMeta.topicEn}), connecting this area directly to visible daily action, home/career foundations, and steady progress.`,
      hi: `इसका स्वामी (${lordHi}) सशक्त केंद्र (भाव ${placedHouse}: ${targetMeta.topicHi}) में स्थित है — जिससे इस जीवन-क्षेत्र को ठोस कर्म, घर-करियर के आधार और प्रत्यक्ष परिणामों का बल मिलता है।`,
    };
  }
  if (placedHouse === 11 || placedHouse === 2) {
    return {
      en: `Its ruler (${lordEn}) goes into House ${placedHouse} (${targetMeta.topicEn}), showing that effort invested here translates directly into tangible income, family support, or measurable gains.`,
      hi: `इसका स्वामी (${lordHi}) भाव ${placedHouse} (${targetMeta.topicHi}) में गया है — इस क्षेत्र में की गई मेहनत सीधे आर्थिक लाभ, आय या पारिवारिक संतोष में बदलती है।`,
    };
  }
  if (inDusthana) {
    return {
      en: `Its ruler (${lordEn}) is placed in House ${placedHouse} (${targetMeta.topicEn}). An experienced astrologer reads this not as “bad luck,” but as a house that requires deliberate planning, patience, and zero shortcuts — once you master the routine, results become remarkably solid.`,
      hi: `इसका स्वामी (${lordHi}) भाव ${placedHouse} (${targetMeta.topicHi}) में है। अनुभवी ज्योतिषी इसे “अशुभ भाग्य” नहीं मानते, बल्कि यह संकेत है कि यहाँ जल्दबाज़ी नहीं बल्कि पक्की योजना, धैर्य और सावधानी से काम करने पर स्थायी सफलता मिलती है।`,
    };
  }
  if (inUpachaya) {
    return {
      en: `Its ruler (${lordEn}) sits in House ${placedHouse} (${targetMeta.topicEn}) — a “growth-with-effort” placement where results start modestly in youth and improve noticeably with experience and persistence.`,
      hi: `इसका स्वामी (${lordHi}) भाव ${placedHouse} (${targetMeta.topicHi}) में है — यह “प्रयास से बढ़ने वाला” योग है, जहाँ शुरुआत सामान्य हो पर अनुभव और निरंतरता के साथ शानदार प्रगति होती है।`,
    };
  }
  return {
    en: `Its ruler (${lordEn}) sits in House ${placedHouse} (${targetMeta.topicEn}), weaving these two areas of your daily life closely together.`,
    hi: `इसका स्वामी (${lordHi}) भाव ${placedHouse} (${targetMeta.topicHi}) में स्थित है, जिससे जीवन के ये दोनों क्षेत्र आपस में गहराई से जुड़े रहते हैं।`,
  };
}

function getAvasthaPlainNote(p: KundaliPlanetPosition): { en: string; hi: string } {
  switch (p.baladiAvastha) {
    case 'yuva':
      return {
        en: 'Prime Youth (Yuva, ~100% delivery) — fully awake to give clear, tangible results',
        hi: 'युवावस्था (~१००% फल क्षमता) — पूर्ण जागृत होकर स्पष्ट व ठोस फल देने में समर्थ',
      };
    case 'kumara':
      return {
        en: 'Adolescent (Kumara, ~50% delivery) — energetic and grows stronger with active effort',
        hi: 'कुमारावस्था (~५०% फल क्षमता) — सक्रिय प्रयास व अनुभव से फल निरंतर बढ़ता है',
      };
    case 'bala':
      return {
        en: 'Infant (Bala, ~25% delivery) — takes patience and deliberate initiative to unlock its promise',
        hi: 'बाल्यावस्था (~२५% फल क्षमता) — परिणाम धीरे प्रकट होते हैं, अतः धैर्य व सचेत पहल जरूरी है',
      };
    case 'vriddha':
      return {
        en: 'Elder (Vriddha, ~15% delivery) — gives quiet wisdom rather than sudden dramatic leaps',
        hi: 'वृद्धावस्था (~१५% फल क्षमता) — अचानक चमत्कार के बजाय शांत अनुभव व धीमा फल देता है',
      };
    case 'mrita':
      return {
        en: 'Dormant edge (Mrita, ~5% delivery) — you must consciously initiate action rather than waiting for luck',
        hi: 'मृतावस्था (~५% फल क्षमता) — भाग्य के भरोसे बैठने के बजाय स्वयं ठोस पहल करनी पड़ती है',
      };
    default:
      return {
        en: 'Active planetary maturity',
        hi: 'सक्रिय ग्रह अवस्था',
      };
  }
}

// ============================================================================
// MAIN CONSULTATION BUILDER
// ============================================================================

export function buildMasterAstrologerConsultation(params: {
  kundali: KundaliData;
  transitKundali: KundaliData;
  doshReport: KundaliDoshReport;
  yogasReport: KundaliYogasReport;
  ashtakavargaReport: AshtakavargaReport;
  dasha: VimshottariResult;
}): MasterAstrologerConsultation {
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = params;

  const shadbala = calculateFullShadbala(kundali);
  const functional = analyzeLagnaFunctionalNature(kundali);
  const aspectAnalysis = calculatePlanetaryAspects(kundali);
  const gocharAdv = evaluateGocharVedhaAndAshtakavarga(
    kundali,
    transitKundali,
    ashtakavargaReport
  );

  const byKey = {} as Record<PlanetKey, KundaliPlanetPosition>;
  for (const p of kundali.planets) byKey[p.key] = p;

  const moon = byKey.moon;
  const lagnaLordKey = RASHI_LORD_KEY[kundali.lagnaRashiIndex] as PlanetKey;
  const lagnaLord = byKey[lagnaLordKey];
  const mahaKey = dasha.activeMahadasha.planet.key as PlanetKey;
  const antarKey = dasha.activeAntardasha.planet.key as PlanetKey;

  const topHouse =
    ashtakavargaReport.topThreeHouses[0] ?? ashtakavargaReport.houses[0];
  const weakestHouse = [...ashtakavargaReport.houses].sort(
    (a, b) => a.savBindus - b.savBindus
  )[0];

  const precautions: MaleficPrecautionItem[] = [];

  // ==========================================================================
  // 1. ALL 9 PLANETS — 30-YEAR ASTROLOGER LAYMAN BREAKDOWN
  // ==========================================================================
  const planets: MasterPlanetReading[] = kundali.planets.map((p) => {
    const port = PLANET_LIFE_PORTFOLIO[p.key];
    const fn = functional.profiles[p.key];
    const sb =
      p.key !== 'rahu' && p.key !== 'ketu'
        ? shadbala.planets[p.key as SevenGrahaKey]
        : undefined;
    const hMeta = HOUSE_LAYMAN_META[p.house];
    const avNote = getAvasthaPlainNote(p);

    const isDebilNoBhanga = p.dignity === 'debilitated' && !p.hasNeechaBhanga;
    const isDeepCombust = p.isCombust && p.combustIntensity === 'deep';
    const isWarLoser = Boolean(p.inGrahaYuddha && !p.grahaYuddhaWinner);
    const isWeakSb = Boolean(sb && sb.strengthRatio < 0.88);
    const inDusthana = [6, 8, 12].includes(p.house);
    const isStrongDignity =
      p.dignity === 'exalted' ||
      p.dignity === 'own' ||
      Boolean(p.isMooltrikona) ||
      Boolean(p.isVargottama);

    let tone: ReadingTone = 'balanced';
    let verdictLabelEn = 'Steady & Workable';
    let verdictLabelHi = 'संतुलित व साधनीय';
    let isMaleficAlert = false;

    if (
      isDebilNoBhanga ||
      isDeepCombust ||
      p.isGandanta ||
      isWarLoser ||
      (fn.role === 'dusthana-malefic' && isWeakSb) ||
      (!fn.isFunctionalBenefic && p.dignity === 'enemy' && inDusthana)
    ) {
      tone = 'malefic';
      isMaleficAlert = true;
      verdictLabelEn = 'Needs Care & Precautions';
      verdictLabelHi = 'सावधानी व संतुलन अपेक्षित';
    } else if (
      (isStrongDignity || (sb && sb.strengthRatio >= 1.05) || p.hasNeechaBhanga) &&
      !p.isCombust
    ) {
      tone = 'benefic';
      verdictLabelEn = p.hasNeechaBhanga
        ? 'Comeback Strength (Neecha Bhanga)'
        : 'Strong & Supportive';
      verdictLabelHi = p.hasNeechaBhanga
        ? 'नीच भंग (संघर्ष से बड़ी सफलता)'
        : 'सबल व शुभ फलदायी';
    }

    // Functional role translated to plain language
    const ownedTextEn =
      fn.ownedHouses.length > 0
        ? `Rules House ${fn.ownedHouses.join(' & ')}`
        : `Shadow node channeling ${PLANET_EN[RASHI_LORD_KEY[p.rashiIndex]]}`;
    const ownedTextHi =
      fn.ownedHouses.length > 0
        ? `भाव ${fn.ownedHouses.join(' व ')} का स्वामी`
        : `छाया ग्रह (${PLANET_HI[RASHI_LORD_KEY[p.rashiIndex]]} के गुण वाहक)`;

    const functionalRoleEn = fn.isYogakaraka
      ? `Chart Superstar (Yogakaraka) · ${ownedTextEn}`
      : fn.isBadhakesh
        ? `Obstacle-Tester (Badhakesh) · ${ownedTextEn}`
        : fn.isFunctionalBenefic
          ? `Helpful Ally for Your Ascendant · ${ownedTextEn}`
          : `Demanding Teacher for Your Ascendant · ${ownedTextEn}`;

    const functionalRoleHi = fn.isYogakaraka
      ? `कुंडली का परम शुभ योगकारक · ${ownedTextHi}`
      : fn.isBadhakesh
        ? `धैर्य-परीक्षक (बाधकेश) · ${ownedTextHi}`
        : fn.isFunctionalBenefic
          ? `आपके लग्न का शुभ सहयोगी · ${ownedTextHi}`
          : `अनुशासन सिखाने वाला ग्रह · ${ownedTextHi}`;

    // Strength summary translating Shadbala + Avastha + special states
    const stateTagsEn: string[] = [];
    const stateTagsHi: string[] = [];
    if (sb) {
      const pct = Math.round(sb.strengthRatio * 100);
      stateTagsEn.push(
        `Shadbala ${pct}% (${sb.isShadbalaStrong ? 'strong battery' : 'needs support'})`
      );
      stateTagsHi.push(
        `षड्बल ${pct}% (${sb.isShadbalaStrong ? 'मजबूत बल' : 'सहायता अपेक्षित'})`
      );
    }
    stateTagsEn.push(avNote.en);
    stateTagsHi.push(avNote.hi);
    if (p.isVargottama) {
      stateTagsEn.push('Vargottama (double-confirmed strength in D1 & D9)');
      stateTagsHi.push('वर्गोत्तम (D1 व D9 दोनों में समान — अत्यंत स्थायी फल)');
    }
    if (p.isPushkaraNavamsha) {
      stateTagsEn.push('Pushkara Navamsha (rare nourishing degree)');
      stateTagsHi.push('पुष्कर नवांश (अति शुभ व पोषक अंश)');
    }
    if (p.hasNeechaBhanga) {
      stateTagsEn.push(`Debilitation Cancelled (${p.neechaBhangaReasonEn})`);
      stateTagsHi.push(`नीच भंग सक्रिय (${p.neechaBhangaReasonHi})`);
    }
    if (p.isCombust) {
      stateTagsEn.push(
        p.combustIntensity === 'cazimi'
          ? 'Cazimi (heart of Sun — unusually luminous)'
          : p.combustIntensity === 'deep'
            ? 'Deeply Combust (overshadowed by Sun’s glare — results show inward before outward)'
            : 'Mildly Combust (slightly muted outward confidence)'
      );
      stateTagsHi.push(
        p.combustIntensity === 'cazimi'
          ? 'सूर्य-हृदय में अत्यंत तेजस्वी'
          : p.combustIntensity === 'deep'
            ? 'अत्यंत अस्त (सूर्य के समीप — बाहरी परिणाम देर से या भीतर की मेहनत से)'
            : 'आंशिक अस्त (बाहरी प्रभाव थोड़ा संकोची)'
      );
    }
    if (p.isRetrograde && p.key !== 'rahu' && p.key !== 'ketu') {
      stateTagsEn.push('Retrograde (intense, unconventional — often revisits and perfects results on a 2nd attempt)');
      stateTagsHi.push('वक्री (गहन व लीक से हटकर — कई बार दूसरे प्रयास में बड़ी सफलता देता है)');
    }
    if (p.isGandanta) {
      stateTagsEn.push('Gandanta Knot (sensitive sign-edge degree — emotional or sudden turning points)');
      stateTagsHi.push('गंडांत बिंदु (संवेदनशील राशि-संधि — अचानक मोड़ या भावनात्मक गहराई)');
    }
    if (p.inGrahaYuddha) {
      stateTagsEn.push(
        p.grahaYuddhaWinner
          ? `Planetary War Winner vs ${p.grahaYuddhaWithHi}`
          : `Planetary War Pressured by ${p.grahaYuddhaWithHi}`
      );
      stateTagsHi.push(
        p.grahaYuddhaWinner
          ? `ग्रह युद्ध विजेता (${p.grahaYuddhaWithHi} के विरुद्ध)`
          : `ग्रह युद्ध में दबाव (${p.grahaYuddhaWithHi} के समीप)`
      );
    }

    const strengthSummaryEn = stateTagsEn.join(' · ');
    const strengthSummaryHi = stateTagsHi.join(' · ');

    // Plain-language 30-year veteran narrative
    const conditionStoryEn = p.hasNeechaBhanga
      ? `Although ${PLANET_EN[p.key]} sits in its debilitation sign (${RASHI_EN[p.rashiIndex]}), Neecha Bhanga cancels the weakness: early hurdles in this area force you to build real mastery, turning an initial weak spot into a proud comeback later.`
      : isDebilNoBhanga
        ? `${PLANET_EN[p.key]} is uncomfortable in ${RASHI_EN[p.rashiIndex]} (debilitated), so ${port.whenChallengedEn}`
        : isStrongDignity || (sb && sb.isShadbalaStrong)
          ? `Because ${PLANET_EN[p.key]} has solid strength here, ${port.whenStrongEn}`
          : `With moderate strength here, ${PLANET_EN[p.key]} gives steady results when you put in structured effort; left on autopilot, ${port.whenChallengedEn.charAt(0).toLowerCase()}${port.whenChallengedEn.slice(1)}`;

    const conditionStoryHi = p.hasNeechaBhanga
      ? `भले ही ${PLANET_HI[p.key]} अपनी नीच राशि (${p.rashiNameHi}) में हैं, किंतु शास्त्रीय नीच भंग इसे पलट देता है — शुरुआत में कठिन परीक्षा लेकर यह ग्रह बाद में आपको अनुभव व बड़ी प्रतिष्ठा दिलाता है।`
      : isDebilNoBhanga
        ? `${PLANET_HI[p.key]} नीच राशि (${p.rashiNameHi}) में असहज होने के कारण ${port.whenChallengedHi}`
        : isStrongDignity || (sb && sb.isShadbalaStrong)
          ? `मजबूत स्थिति में होने से ${port.whenStrongHi}`
          : `मध्यम बल के कारण यह ग्रह योजनाबद्ध मेहनत से अच्छा फल देता है, पर लापरवाही होने पर ${port.whenChallengedHi}`;

    const plainMeaningEn = `In everyday life, ${PLANET_EN[p.key]} governs ${port.controlsEn}. Sitting in your ${hMeta.titleEn} (${RASHI_EN[p.rashiIndex]}), it brings this energy directly into ${hMeta.topicEn.toLowerCase()}. ${conditionStoryEn}`;
    const plainMeaningHi = `रोज़मर्रा के जीवन में ${PLANET_HI[p.key]} आपके ${port.controlsHi} को चलाता है। आपकी कुंडली के ${hMeta.titleHi} (${p.rashiNameHi} राशि) में बैठकर यह सीधे ${hMeta.topicHi} को प्रभावित कर रहा है। ${conditionStoryHi}`;

    const precautionEn = isMaleficAlert
      ? `Important Precaution: ${port.precautionBaseEn} Also stay extra patient in matters of ${hMeta.topicEn.toLowerCase()} — ${port.remedyEn}`
      : `${port.precautionBaseEn}`;
    const precautionHi = isMaleficAlert
      ? `विशेष सावधानी: ${port.precautionBaseHi} साथ ही ${hMeta.topicHi} से जुड़े निर्णयों में जल्दबाज़ी न करें — ${port.remedyHi}`
      : `${port.precautionBaseHi}`;

    // Push into global Malefic Precautions radar if genuinely flagged
    if (isDebilNoBhanga) {
      precautions.push({
        id: `debil-${p.key}`,
        severity: p.key === lagnaLordKey || [1, 4, 7, 10].includes(p.house) ? 'high' : 'moderate',
        categoryEn: 'Planet Affliction',
        categoryHi: 'ग्रह स्थिति सावधानी',
        titleEn: `${PLANET_EN[p.key]} Debilitated in House ${p.house} (${RASHI_EN[p.rashiIndex]})`,
        titleHi: `${PLANET_HI[p.key]} भाव ${p.house} (${p.rashiNameHi}) में नीच अवस्था में`,
        whyItMattersInRealLifeEn: `Because ${PLANET_EN[p.key]} feels low on confidence in this sign, ${port.whenChallengedEn} This shows up most around ${hMeta.topicEn.toLowerCase()}.`,
        whyItMattersInRealLifeHi: `${PLANET_HI[p.key]} इस राशि में सहज नहीं रहता, जिससे ${port.whenChallengedHi} इसका सीधा असर ${hMeta.topicHi} पर दिख सकता है।`,
        whatToAvoidEn: port.precautionBaseEn,
        whatToAvoidHi: port.precautionBaseHi,
        whatToDoInsteadEn: `${port.dailyImplEn} Simple Vedic support: ${port.remedyEn}`,
        whatToDoInsteadHi: `${port.dailyImplHi} सरल वैदिक उपाय: ${port.remedyHi}`,
      });
    } else if (isDeepCombust) {
      precautions.push({
        id: `combust-${p.key}`,
        severity: 'moderate',
        categoryEn: 'Deep Combustion',
        categoryHi: 'गहन अस्त ग्रह',
        titleEn: `${PLANET_EN[p.key]} Deeply Combust Near Sun (House ${p.house})`,
        titleHi: `${PLANET_HI[p.key]} सूर्य के अत्यंत समीप (अस्त · भाव ${p.house})`,
        whyItMattersInRealLifeEn: `When ${PLANET_EN[p.key]} sits very close to the Sun, ego or external pressure can overshadow its softer qualities (${port.controlsEn}). You have the capability inside, but others may not notice it immediately.`,
        whyItMattersInRealLifeHi: `सूर्य के अत्यंत निकट होने से ${PLANET_HI[p.key]} के गुण (${port.controlsHi}) भीतर तो रहते हैं, पर बाहरी दुनिया को दिखने या श्रेय मिलने में देरी हो सकती है।`,
        whatToAvoidEn: `Do not let pride or impatience silence your ${PLANET_EN[p.key]} strengths. ${port.precautionBaseEn}`,
        whatToAvoidHi: `अहं या जल्दबाज़ी में ${PLANET_HI[p.key]} के क्षेत्र में गलत कदम न उठाएँ। ${port.precautionBaseHi}`,
        whatToDoInsteadEn: `Document your work visibly and follow: ${port.remedyEn}`,
        whatToDoInsteadHi: `अपने काम का स्पष्ट प्रमाण रखें और अपनाएँ: ${port.remedyHi}`,
      });
    } else if (p.isGandanta) {
      precautions.push({
        id: `gandanta-${p.key}`,
        severity: p.key === 'moon' || p.key === lagnaLordKey ? 'high' : 'moderate',
        categoryEn: 'Gandanta Edge',
        categoryHi: 'गंडांत संधि बिंदु',
        titleEn: `${PLANET_EN[p.key]} on Sensitive Gandanta Edge (${p.degreeFormatted} ${RASHI_EN[p.rashiIndex]})`,
        titleHi: `${PLANET_HI[p.key]} संवेदनशील गंडांत संधि पर (${p.degreeFormatted} ${p.rashiNameHi})`,
        whyItMattersInRealLifeEn: `Gandanta is the water–fire junction of the zodiac. In daily life it brings emotional turning points or sudden resets around ${hMeta.topicEn.toLowerCase()} whenever old habits outlive their purpose.`,
        whyItMattersInRealLifeHi: `जल और अग्नि राशि के मिलन बिंदु को गंडांत कहते हैं। यह ${hMeta.topicHi} में समय-समय पर तीव्र भावनात्मक मोड़ या अचानक परिवर्तन लाता है।`,
        whatToAvoidEn: `Avoid knee-jerk decisions during emotional highs/lows and never ignore early warning signs in ${hMeta.topicEn.toLowerCase()}.`,
        whatToAvoidHi: `भावनात्मक आवेश में तुरंत बड़े निर्णय न लें और ${hMeta.topicHi} के शुरुआती संकेतों की अनदेखी न करें।`,
        whatToDoInsteadEn: `Use grounding routines (breathwork, journaling) before big shifts. ${port.remedyEn}`,
        whatToDoInsteadHi: `बड़े बदलाव से पहले प्राणायाम व शांत चिंतन करें। ${port.remedyHi}`,
      });
    }

    if (isWarLoser) {
      precautions.push({
        id: `war-${p.key}`,
        severity: 'moderate',
        categoryEn: 'Planetary War',
        categoryHi: 'ग्रह युद्ध दबाव',
        titleEn: `${PLANET_EN[p.key]} Under Planetary War Pressure (vs ${p.grahaYuddhaWithHi})`,
        titleHi: `${PLANET_HI[p.key]} ग्रह युद्ध के दबाव में (${p.grahaYuddhaWithHi} के साथ)`,
        whyItMattersInRealLifeEn: `Two planets within 1° compete for attention in House ${p.house}. In real life you may feel pulled in two directions around ${hMeta.topicEn.toLowerCase()}, with ${PLANET_EN[p.key]}’s portfolio needing deliberate backing.`,
        whyItMattersInRealLifeHi: `१° के भीतर दो ग्रह होने से भाव ${p.house} (${hMeta.topicHi}) में दो विरोधी प्राथमिकताओं के बीच खिंचाव रहता है और ${PLANET_HI[p.key]} को अतिरिक्त सहारे की जरूरत पड़ती है।`,
        whatToAvoidEn: port.precautionBaseEn,
        whatToAvoidHi: port.precautionBaseHi,
        whatToDoInsteadEn: `${port.dailyImplEn} ${port.remedyEn}`,
        whatToDoInsteadHi: `${port.dailyImplHi} ${port.remedyHi}`,
      });
    }

    return {
      key: p.key,
      symbol: p.symbol,
      nameEn: PLANET_EN[p.key],
      nameHi: PLANET_HI[p.key],
      house: p.house,
      rashiEn: RASHI_EN[p.rashiIndex],
      rashiHi: p.rashiNameHi,
      degreeFormatted: p.degreeFormatted,
      nakshatraNameHi: p.nakshatraNameHi,
      nakshatraPada: p.nakshatraPada,
      tone,
      verdictLabelEn,
      verdictLabelHi,
      functionalRoleEn,
      functionalRoleHi,
      strengthSummaryEn,
      strengthSummaryHi,
      plainMeaningEn,
      plainMeaningHi,
      realLifeImplementationEn: port.dailyImplEn,
      realLifeImplementationHi: port.dailyImplHi,
      precautionEn,
      precautionHi,
      isMaleficAlert,
    };
  });

  // ==========================================================================
  // 2. BIRTH NAKSHATRA & PADA LAYMAN READING
  // ==========================================================================
  const nakSpec =
    NAKSHATRA_LAYMAN_TABLE[moon.nakshatraIndex] ?? NAKSHATRA_LAYMAN_TABLE[0];

  const PADA_NUANCE: Record<number, { en: string; hi: string }> = {
    1: {
      en: 'Pada 1 (Dharma Quarter): Gives pioneering drive, strong self-identity, and a need to do meaningful work you can be proud of.',
      hi: 'प्रथम चरण (धर्म पाद): नई पहल करने का साहस, स्पष्ट आत्म-पहचान और ऐसे काम की चाह जिस पर मन से गर्व हो।',
    },
    2: {
      en: 'Pada 2 (Artha Quarter): Grounds your star in practical wealth, career building, family security, and measurable results.',
      hi: 'द्वितीय चरण (अर्थ पाद): व्यावहारिक धन-संचय, करियर की मजबूती, पारिवारिक सुरक्षा और ठोस परिणामों की ओर झुकाव।',
    },
    3: {
      en: 'Pada 3 (Kama Quarter): Amplifies communication, social networking, creativity, and learning through diverse people.',
      hi: 'तृतीय चरण (काम पाद): संवाद-कौशल, मित्र-नेटवर्क, रचनात्मकता और विविध लोगों से जुड़कर आगे बढ़ने की क्षमता।',
    },
    4: {
      en: 'Pada 4 (Moksha Quarter): Deepens intuition, emotional wisdom, research depth, and quiet spiritual maturity over time.',
      hi: 'चतुर्थ चरण (मोक्ष पाद): गहरा अंतर्ज्ञान, भावनात्मक परिपक्वता, शोध क्षमता और समय के साथ आंतरिक शांति।',
    },
  };
  const padaNote = PADA_NUANCE[moon.nakshatraPada] ?? PADA_NUANCE[1];

  const ganaPlainEn = kundali.avakahada.ganaHi.includes('देव')
    ? 'Deva Gana means a peace-loving, refined temperament that dislikes loud hostility.'
    : kundali.avakahada.ganaHi.includes('राक्षस')
      ? 'Rakshasa Gana (a misunderstood classical term!) simply means strong willpower, sharp intuition for danger, and zero tolerance for manipulation.'
      : 'Manushya Gana means a balanced, practical, down-to-earth temperament.';
  const ganaPlainHi = kundali.avakahada.ganaHi.includes('देव')
    ? 'देव गण का सरल अर्थ है सौम्य, शांतिप्रिय और शिष्ट स्वभाव जो अनावश्यक झगड़ों से दूर रहता है।'
    : kundali.avakahada.ganaHi.includes('राक्षस')
      ? 'राक्षस गण से डरने की बात नहीं — अनुभवी ज्योतिष में इसका अर्थ है प्रबल इच्छाशक्ति, खतरे को पहले भाँपने की समझ और अन्याय न सहने का साहस।'
      : 'मनुष्य गण का अर्थ है व्यावहारिक, संतुलित और जमीन से जुड़ा मिलनसार स्वभाव।';

  const nakshatra: MasterNakshatraReading = {
    nakshatraIndex: moon.nakshatraIndex,
    nameEn: nakSpec.nameEn,
    nameHi: nakSpec.nameHi,
    pada: moon.nakshatraPada,
    lordEn: nakSpec.lordEn,
    lordHi: nakSpec.lordHi,
    archetypeEn: nakSpec.archetypeEn,
    archetypeHi: nakSpec.archetypeHi,
    everydayPersonalityEn: nakSpec.personalityEn,
    everydayPersonalityHi: nakSpec.personalityHi,
    careerAndMoneyEdgeEn: nakSpec.careerEn,
    careerAndMoneyEdgeHi: nakSpec.careerHi,
    relationshipStyleEn: nakSpec.relationEn,
    relationshipStyleHi: nakSpec.relationHi,
    padaNuanceEn: padaNote.en,
    padaNuanceHi: padaNote.hi,
    ganaNadiPlainEn: `${ganaPlainEn} Your birth Paya is ${kundali.avakahada.payaHi}, and your Nadi (${kundali.avakahada.nadiHi}) guides body constitution & marriage compatibility.`,
    ganaNadiPlainHi: `${ganaPlainHi} आपका जन्म पाया ${kundali.avakahada.payaHi} तथा नाड़ी ${kundali.avakahada.nadiHi} है जो शारीरिक प्रकृति और विवाह मिलान का मुख्य आधार होती है।`,
    realLifeImplementationEn: nakSpec.implEn,
    realLifeImplementationHi: nakSpec.implHi,
    blindSpotPrecautionEn: nakSpec.precautionEn,
    blindSpotPrecautionHi: nakSpec.precautionHi,
  };

  // ==========================================================================
  // 3. ALL 12 HOUSES (BHAAV) + BHAVESH PLACEMENT + ASPECTS + SAV
  // ==========================================================================
  const houses: MasterHouseReading[] = kundali.houses.map((h) => {
    const meta = HOUSE_LAYMAN_META[h.houseNumber];
    const lordKey = RASHI_LORD_KEY[h.rashiIndex] as PlanetKey;
    const lordPos = byKey[lordKey];
    const sav = ashtakavargaReport.houses[h.houseNumber - 1]?.savBindus ?? 28;

    // Who casts full Parashari Drishti onto this house?
    const aspectingPlanets = kundali.planets.filter((p) => {
      const prof = aspectAnalysis.profiles[p.key];
      return prof?.aspectedHouseNumbers.includes(h.houseNumber);
    });

    const hasJupiterAspect = aspectingPlanets.some((p) => p.key === 'jupiter');
    const hasHardMaleficInside = h.planets.some((p) =>
      ['saturn', 'mars', 'rahu', 'ketu'].includes(p.key)
    );
    const hasBeneficInside = h.planets.some((p) =>
      ['jupiter', 'venus', 'mercury', 'moon'].includes(p.key)
    );

    const isLowSav =
      sav <= 23 && h.houseNumber !== 8 && h.houseNumber !== 12;
    const isHighSav =
      sav >= 30 && h.houseNumber !== 8 && h.houseNumber !== 12;
    const lordInDusthana =
      [6, 8, 12].includes(lordPos.house) && ![6, 8, 12].includes(h.houseNumber);

    let tone: ReadingTone = 'balanced';
    let verdictLabelEn = 'Steady & Dependable';
    let verdictLabelHi = 'संतुलित व स्थिर';

    if ((isHighSav || hasJupiterAspect || hasBeneficInside) && !lordInDusthana) {
      tone = 'benefic';
      verdictLabelEn = 'Strong & Well-Supported';
      verdictLabelHi = 'सबल एवं शुभ समर्थित';
    } else if (
      isLowSav ||
      (lordInDusthana && hasHardMaleficInside) ||
      (lordPos.dignity === 'debilitated' && !lordPos.hasNeechaBhanga)
    ) {
      tone = 'malefic';
      verdictLabelEn = 'Needs Conscious Effort & Care';
      verdictLabelHi = 'सजग प्रयास व सावधानी अपेक्षित';
    }

    const occupantsSummaryEn =
      h.planets.length > 0
        ? `Occupied by ${h.planets.map((p) => `${PLANET_EN[p.key]} (${p.degreeFormatted})`).join(', ')}`
        : 'Empty house — guided cleanly by its ruler and incoming aspects (never “bad” just because it is empty!)';
    const occupantsSummaryHi =
      h.planets.length > 0
        ? `स्थित ग्रह: ${h.planets.map((p) => `${p.nameHi} (${p.degreeFormatted})`).join(', ')}`
        : 'रिक्त भाव — यह कमज़ोर नहीं होता; इसका पूरा फल इसके स्वामी ग्रह और इस पर पड़ने वाली दृष्टियों से चलता है।';

    const aspectedBySummaryEn =
      aspectingPlanets.length > 0
        ? `Receiving Drishti from ${aspectingPlanets.map((p) => PLANET_EN[p.key]).join(', ')}`
        : 'No direct planetary aspects — functions purely through its sign and ruler';
    const aspectedBySummaryHi =
      aspectingPlanets.length > 0
        ? `दृष्टि प्रभाव: ${aspectingPlanets.map((p) => p.nameHi).join(', ')}`
        : 'सीधी ग्रह दृष्टि नहीं — केवल राशि व भावेश के अनुसार शांत फल देता है';

    const bhaveshBase = getBhaveshPlacementInsight(
      h.houseNumber,
      lordPos.house,
      PLANET_EN[lordKey],
      PLANET_HI[lordKey]
    );
    const savPlainEn =
      sav >= 30
        ? `With ${sav} Ashtakavarga points (above the 28-point benchmark), this life area carries natural tailwinds.`
        : sav >= 25
          ? `With ${sav} Ashtakavarga points, steady effort gives dependable outcomes here.`
          : h.houseNumber === 12 || h.houseNumber === 8
            ? `With ${sav} Ashtakavarga points, lower scores here actually help cap sudden losses or unnecessary drain.`
            : `With ${sav} Ashtakavarga points (below 28), avoid leaving this area to chance — structured habits pay off big.`;

    const savPlainHi =
      sav >= 30
        ? `सर्वाष्टकवर्ग में ${sav} बिंदु (मानक २८ से ऊपर) होने से इस क्षेत्र में स्वाभाविक सहयोग व प्रगति मिलती है।`
        : sav >= 25
          ? `${sav} अष्टकवर्ग बिंदु संतुलित सहयोग दिखाते हैं — नियमित प्रयास से अच्छा फल मिलता रहेगा।`
          : h.houseNumber === 12 || h.houseNumber === 8
            ? `${sav} बिंदु होना इस भाव में वास्तव में अनावश्यक हानि या आकस्मिक व्यय को सीमित रखने में सहायक होता है।`
            : `${sav} बिंदु (२८ से कम) होने के कारण यहाँ भाग्य के भरोसे न बैठकर अनुशासित योजना से काम लेना श्रेष्ठ है।`;

    const jupBlessEn = hasJupiterAspect
      ? ' Jupiter’s protective gaze onto this house acts like a seasoned elder watching over you.'
      : '';
    const jupBlessHi = hasJupiterAspect
      ? ' इस भाव पर बृहस्पति की शुभ दृष्टि किसी अनुभवी संरक्षक के आशीर्वाद की तरह रक्षा करती है।'
      : '';

    return {
      houseNumber: h.houseNumber,
      titleEn: meta.titleEn,
      titleHi: meta.titleHi,
      everydayTopicEn: meta.topicEn,
      everydayTopicHi: meta.topicHi,
      rashiEn: RASHI_EN[h.rashiIndex],
      rashiHi: h.rashiNameHi,
      lordKey,
      lordNameEn: PLANET_EN[lordKey],
      lordNameHi: PLANET_HI[lordKey],
      lordPlacedHouse: lordPos.house,
      savBindus: sav,
      tone,
      verdictLabelEn,
      verdictLabelHi,
      occupantsSummaryEn,
      occupantsSummaryHi,
      aspectedBySummaryEn,
      aspectedBySummaryHi,
      bhaveshInsightEn: `${bhaveshBase.en} ${savPlainEn}${jupBlessEn}`,
      bhaveshInsightHi: `${bhaveshBase.hi} ${savPlainHi}${jupBlessHi}`,
      realLifeImplementationEn: meta.actionEn,
      realLifeImplementationHi: meta.actionHi,
      precautionEn: meta.cautionEn,
      precautionHi: meta.cautionHi,
    };
  });

  // ==========================================================================
  // 4. GRAHA DRISHTI (PLANETARY ASPECTS) IN PLAIN HUMAN TERMS
  // ==========================================================================
  const drishtis: MasterDrishtiReading[] = aspectAnalysis.aspects
    .slice(0, 14)
    .map((asp) => {
      const fromPort = PLANET_LIFE_PORTFOLIO[asp.from.key];
      const toPort = PLANET_LIFE_PORTFOLIO[asp.to.key];
      const fromH = HOUSE_LAYMAN_META[asp.from.house];
      const toH = HOUSE_LAYMAN_META[asp.to.house];

      const isFromMalefic = ['saturn', 'mars', 'rahu', 'ketu', 'sun'].includes(
        asp.from.key
      );
      const tone: ReadingTone =
        asp.nature === 'benefic'
          ? 'benefic'
          : asp.nature === 'conjunction'
            ? isFromMalefic
              ? 'balanced'
              : 'benefic'
            : 'malefic';

      const aspectLabelEn =
        asp.aspectHouseOffset === 1
          ? `Conjunction in H${asp.from.house}`
          : asp.isMutual && asp.aspectHouseOffset === 7
            ? 'Mutual 7th Gaze (180°)'
            : `${asp.aspectHouseOffset}th House Drishti`;

      const plainLifeEffectEn =
        asp.aspectHouseOffset === 1
          ? `${PLANET_EN[asp.from.key]} and ${PLANET_EN[asp.to.key]} share the same room (House ${asp.from.house}: ${fromH.topicEn}). In daily life, ${fromPort.controlsEn.split(',')[0]} and ${toPort.controlsEn.split(',')[0]} always trigger together — when one rises, the other activates immediately.`
          : tone === 'benefic'
            ? `${PLANET_EN[asp.from.key]} (House ${asp.from.house}) casts a nourishing ${asp.aspectHouseOffset}th gaze onto ${PLANET_EN[asp.to.key]} (House ${asp.to.house}). In practical life, it acts like a steady cushion — protecting ${toH.topicEn.toLowerCase()} and bringing calmer judgement when stakes are high.`
            : `${PLANET_EN[asp.from.key]} (House ${asp.from.house}) casts a sharp ${asp.aspectHouseOffset}th gaze onto ${PLANET_EN[asp.to.key]} (House ${asp.to.house}). A veteran astrologer reads this as “pressure that builds muscle”: it can bring delays, friction, or intensity in ${toH.topicEn.toLowerCase()}, pushing you to become disciplined and street-smart.`;

      const plainLifeEffectHi =
        asp.aspectHouseOffset === 1
          ? `${asp.from.nameHi} और ${asp.to.nameHi} एक ही भाव (भाव ${asp.from.house}: ${fromH.topicHi}) में साथ बैठे हैं। वास्तविक जीवन में इन दोनों के विषय हमेशा साथ सक्रिय होते हैं — एक क्षेत्र में पहल करने पर दूसरा भी तुरंत प्रभावित होता है।`
          : tone === 'benefic'
            ? `${asp.from.nameHi} (भाव ${asp.from.house}) अपनी शुभ ${asp.aspectHouseOffset}वीं दृष्टि से ${asp.to.nameHi} (भाव ${asp.to.house}) को संबल दे रहे हैं। व्यावहारिक जीवन में यह ${toH.topicHi} के लिए सुरक्षा-कवच और सही निर्णय-शक्ति का काम करता है।`
            : `${asp.from.nameHi} (भाव ${asp.from.house}) की तीव्र ${asp.aspectHouseOffset}वीं दृष्टि ${asp.to.nameHi} (भाव ${asp.to.house}) पर पड़ रही है। अनुभवी ज्योतिष में इसे “तप कर निखरने वाला योग” कहा जाता है — यह ${toH.topicHi} में धैर्य की परीक्षा लेकर आपको परिपक्व व मजबूत बनाता है।`;

      const realLifeImplementationEn =
        tone === 'benefic'
          ? `Lean into ${toH.topicEn.toLowerCase()} using ${PLANET_EN[asp.from.key]}’s strength: ${fromPort.dailyImplEn}`
          : `Manage this aspect proactively by combining structure with patience: ${toPort.dailyImplEn}`;

      const realLifeImplementationHi =
        tone === 'benefic'
          ? `${toH.topicHi} में ${asp.from.nameHi} के गुणों का लाभ उठाएँ: ${fromPort.dailyImplHi}`
          : `इस तीव्र दृष्टि को संतुलित रखने हेतु नियमित अभ्यास अपनाएँ: ${toPort.dailyImplHi}`;

      const precautionEn =
        tone === 'malefic'
          ? `Watch out for friction between ${fromH.topicEn.split(',')[0].toLowerCase()} and ${toH.topicEn.split(',')[0].toLowerCase()}. ${fromPort.precautionBaseEn}`
          : `Even supportive aspects fade if neglected — keep good habits steady in ${toH.topicEn.toLowerCase()}.`;

      const precautionHi =
        tone === 'malefic'
          ? `${fromH.topicHi.split(',')[0]} और ${toH.topicHi.split(',')[0]} के बीच टकराव से बचें। ${fromPort.precautionBaseHi}`
          : `शुभ दृष्टि का पूरा लाभ बनाए रखने के लिए ${toH.topicHi} में अनुशासन व ईमानदारी कायम रखें।`;

      return {
        id: asp.id,
        fromNameEn: PLANET_EN[asp.from.key],
        fromNameHi: asp.from.nameHi,
        fromSymbol: asp.from.symbol,
        fromHouse: asp.from.house,
        toNameEn: PLANET_EN[asp.to.key],
        toNameHi: asp.to.nameHi,
        toSymbol: asp.to.symbol,
        toHouse: asp.to.house,
        aspectLabelEn,
        aspectLabelHi: asp.aspectTypeHi,
        strengthPct: asp.strengthPct,
        tone,
        plainLifeEffectEn,
        plainLifeEffectHi,
        realLifeImplementationEn,
        realLifeImplementationHi,
        precautionEn,
        precautionHi,
      };
    });

  // ==========================================================================
  // 5. CONSOLIDATED MALEFIC & RED-FLAG PRECAUTIONS (DOSHAS, YOGAS, GOCHAR, WEAK SAV)
  // ==========================================================================
  // (a) Active High/Moderate Doshas
  for (const d of doshReport.items) {
    if (!d.present || d.severity === 'none') continue;
    const sev: MaleficPrecautionItem['severity'] =
      d.severity === 'high'
        ? 'high'
        : d.severity === 'moderate'
          ? 'moderate'
          : 'watch';

    const doshEnMap: Record<
      typeof d.id,
      {
        titleEn: string;
        realLifeEn: string;
        avoidEn: string;
        doEn: string;
      }
    > = {
      mangal: {
        titleEn: `Mangal Influence (${d.severity === 'mild' ? 'Mild / Mitigated' : 'Active'})`,
        realLifeEn:
          'Mars energy runs hot around marriage, temper, or partnership expectations — it is NOT a curse, simply high fire that needs respectful dialogue instead of impulsive heat.',
        avoidEn:
          'Avoid sharp arguments over small household issues, rushing marriage decisions without compatibility check, or suppressing anger until it boils over.',
        doEn:
          'Keep daily physical movement (walks/yoga), speak gently during disagreements, and recite Hanuman Chalisa or donate red lentils/jaggery on Tuesdays.',
      },
      'kaal-sarp': {
        titleEn: `Kaal Sarp Axis (${d.severity === 'mild' ? 'Partial' : 'Full'})`,
        realLifeEn:
          'All planets cluster on one side of the Rahu–Ketu axis. In 30 years of charts, this never “ruins” life — it creates sharp intensity, sudden swings early on, and big breakthroughs once you master steady routines.',
        avoidEn:
          'Avoid fear-mongering rituals, abrupt career/relationship quits during anxious weeks, or chasing overnight shortcuts.',
        doEn:
          'Build boring, unshakable daily habits (fixed sleep, emergency savings), chant “Om Namah Shivaya” calmly, and offer water to Lord Shiva on Mondays.',
      },
      pitra: {
        titleEn: 'Pitra Responsibility / Ancestral Karma Pattern',
        realLifeEn:
          'Points to heavy family duties, delayed recognition from elders/fathers, or recurring responsibilities toward relatives before your own path feels light.',
        avoidEn:
          'Avoid disrespecting elders, cutting off family roots in anger, or neglecting promised family duties.',
        doEn:
          'Offer morning water to the Sun, honor parents/ancestors with gratitude, and feed the needy or donate food on Amavasya (New Moon).',
      },
      grahan: {
        titleEn: 'Grahan (Eclipse) Sensitivity on Sun/Moon',
        realLifeEn:
          'When Rahu/Ketu sits beside the Sun or Moon, the mind can over-amplify fears, doubts, or public-image stress even when reality is totally manageable.',
        avoidEn:
          'Avoid trusting rumors, making big choices during late-night overthinking, or harsh self-doubt.',
        doEn:
          'Verify facts on paper before acting, practice 10 minutes of slow alternate-nostril breathing daily, and keep evenings calm and screen-light.',
      },
      'guru-chandal': {
        titleEn: 'Guru–Rahu Unconventional Wisdom Pattern',
        realLifeEn:
          'Makes you question old traditions and invent clever new paths, but can tempt you into cutting ethical corners or ignoring experienced financial/legal advice.',
        avoidEn:
          'Avoid unverified “too good to be true” investments, overconfident legal shortcuts, or dismissing seasoned mentors.',
        doEn:
          'Always get a second expert opinion on big money/education choices, honor teachers, and practice Thursday quiet study or yellow-food charity.',
      },
      'sade-sati': {
        titleEn: 'Active Saturn Transit (Sade Sati / Dhaiya)',
        realLifeEn:
          'Saturn is currently pressure-testing your patience, workload, and realism. It trims away weak habits and rewards honest, unhurried discipline with lasting stability afterward.',
        avoidEn:
          'Avoid risky debt, quitting steady jobs impulsively without a signed offer, or fighting delays with anger.',
        doEn:
          'Work steadily in weekly milestones, keep finances conservative, protect knees/back, and light a mustard/sesame lamp on Saturday evenings.',
      },
    };
    const m = doshEnMap[d.id];
    precautions.push({
      id: `dosh-${d.id}`,
      severity: sev,
      categoryEn: d.id === 'sade-sati' ? 'Live Transit' : 'Chart Dosha',
      categoryHi: d.id === 'sade-sati' ? 'वर्तमान गोचर' : 'कुंडली दोष सावधानी',
      titleEn: m.titleEn,
      titleHi: `${d.nameHi}${d.subtypeHi ? ` · ${d.subtypeHi}` : ''}`,
      whyItMattersInRealLifeEn: m.realLifeEn,
      whyItMattersInRealLifeHi: d.explanationHi,
      whatToAvoidEn: m.avoidEn,
      whatToAvoidHi:
        'भय या घबराहट में महंगे कर्मकांड के बजाय आवेश, जल्दबाज़ी और अनियमित जीवनशैली से बचें।',
      whatToDoInsteadEn: m.doEn,
      whatToDoInsteadHi: d.remedyHi,
    });
  }

  // (b) Challenging Yogas (Kemadruma, Shakata, Visha)
  for (const cy of yogasReport.activeChallenging) {
    precautions.push({
      id: `yoga-${cy.id}`,
      severity: 'watch',
      categoryEn: 'Chart Pattern',
      categoryHi: 'संयम-परीक्षण योग',
      titleEn:
        cy.id === 'kemadruma'
          ? 'Kemadruma Yoga (Self-Reliant Moon Pattern)'
          : cy.id === 'shakata-yoga'
            ? 'Shakata Yoga (Cyclical Ups & Downs)'
            : cy.id === 'visha-yoga'
              ? 'Saturn–Moon Heavy Mind Pattern'
              : cy.nameHi,
      titleHi: cy.nameHi,
      whyItMattersInRealLifeEn:
        cy.id === 'kemadruma'
          ? 'Can occasionally trigger a feeling of standing alone even in a crowded room, making emotional support and emergency savings extra valuable.'
          : cy.id === 'shakata-yoga'
            ? 'Like a turning wheel, income or momentum can move in waves — strong months followed by quiet patches.'
            : 'Brings serious emotional depth and high responsibility; if unchecked, worry or pessimism can feel heavier than reality.',
      whyItMattersInRealLifeHi: cy.significanceHi,
      whatToAvoidEn:
        'Avoid isolating yourself during tough weeks or spending every rupee during peak months without keeping a 6-month buffer.',
      whatToAvoidHi:
        'कठिन समय में सबसे कट जाने या अच्छे महीनों में बिना आपातकालीन बचत के पूरा पैसा खर्च करने से बचें।',
      whatToDoInsteadEn:
        'Maintain a 6-month cash cushion, nurture 2–3 trusted confidants, and keep a steady Monday/Thursday calming routine.',
      whatToDoInsteadHi: cy.guidanceHi,
    });
  }

  // (c) Weakest Shadbala Planet & Lowest Non-Dusthana SAV House
  const weakSb = shadbala.weakestPlanet;
  if (weakSb && weakSb.strengthRatio < 0.95 && !precautions.some((x) => x.id === `debil-${weakSb.key}`)) {
    const wPort = PLANET_LIFE_PORTFOLIO[weakSb.key];
    precautions.push({
      id: `weak-sb-${weakSb.key}`,
      severity: weakSb.strengthRatio < 0.78 ? 'moderate' : 'watch',
      categoryEn: 'Low Shadbala',
      categoryHi: 'न्यून षड्बल ग्रह',
      titleEn: `${weakSb.nameEn} Has Your Lowest Energy Battery (${Math.round(weakSb.strengthRatio * 100)}% Shadbala)`,
      titleHi: `${weakSb.nameHi} कुंडली का सबसे कम बल वाला ग्रह (${Math.round(weakSb.strengthRatio * 100)}% षड्बल)`,
      whyItMattersInRealLifeEn: `Because ${weakSb.nameEn} scores below the BPHS strength mark (${weakSb.totalRupas}/${weakSb.requiredRupas} Rupas), matters of ${wPort.controlsEn} need conscious upkeep rather than running on autopilot.`,
      whyItMattersInRealLifeHi: `${weakSb.nameHi} का षड्बल मानक से कम (${weakSb.totalRupas}/${weakSb.requiredRupas} रूप) होने से ${wPort.controlsHi} में अतिरिक्त ध्यान और नियमित प्रयास उपयोगी रहते हैं।`,
      whatToAvoidEn: wPort.precautionBaseEn,
      whatToAvoidHi: wPort.precautionBaseHi,
      whatToDoInsteadEn: `${wPort.dailyImplEn} ${wPort.remedyEn}`,
      whatToDoInsteadHi: `${wPort.dailyImplHi} ${wPort.remedyHi}`,
    });
  }

  // (d) Live Gochar Obstructed / Challenging Saturn or Jupiter
  const liveJup = gocharAdv.jupiter;
  if (liveJup && (liveJup.netTransitQuality === 'challenging' || liveJup.vedhaStatus === 'obstructed')) {
    precautions.push({
      id: 'gochar-jup-watch',
      severity: 'watch',
      categoryEn: 'Live Transit',
      categoryHi: 'वर्तमान बृहस्पति गोचर',
      titleEn: `Current Jupiter Transit (${liveJup.vedhaStatus === 'obstructed' ? 'Vedha Blocked' : 'Quiet Support'} · H${liveJup.houseFromMoon} from Moon)`,
      titleHi: `वर्तमान गुरु गोचर (${liveJup.vedhaStatus === 'obstructed' ? 'वेध बाधित' : 'धीमा सहयोग'} · चन्द्र से भाव ${liveJup.houseFromMoon})`,
      whyItMattersInRealLifeEn:
        'Right now Jupiter’s easy luck-cushion is slightly muted in transit, meaning big expansions work better through steady homework than blind optimism.',
      whyItMattersInRealLifeHi:
        'वर्तमान गोचर में बृहस्पति का सहज भाग्य-सहयोग थोड़ा धीमा है, इसलिए बड़े आर्थिक या करियर कदम केवल उत्साह नहीं बल्कि ठोस तैयारी से उठाएँ।',
      whatToAvoidEn: 'Avoid over-leveraging or assuming deals will close automatically without follow-up.',
      whatToAvoidHi: 'बिना फॉलो-अप या ठोस कागज़ी जाँच के बड़े आर्थिक विस्तार से बचें।',
      whatToDoInsteadEn: 'Focus on upskilling, debt reduction, and seeking grounded advice from senior mentors.',
      whatToDoInsteadHi: 'कौशल सुधार, बचत और अनुभवी मार्गदर्शकों की सलाह को प्राथमिकता दें।',
    });
  }

  // Sort precautions: high -> moderate -> watch
  const sevWeight: Record<MaleficPrecautionItem['severity'], number> = {
    high: 0,
    moderate: 1,
    watch: 2,
  };
  precautions.sort((a, b) => sevWeight[a.severity] - sevWeight[b.severity]);

  const highAlertCount = precautions.filter((p) => p.severity === 'high').length;
  const moderateAlertCount = precautions.filter((p) => p.severity === 'moderate').length;

  // ==========================================================================
  // 6. EXECUTIVE ACHARYA CONSULTATION BRIEF
  // ==========================================================================
  const strongestSb = shadbala.strongestPlanet;
  const mahaPort = PLANET_LIFE_PORTFOLIO[mahaKey];
  const antarPort = PLANET_LIFE_PORTFOLIO[antarKey];
  const lagnaHouseMeta = HOUSE_LAYMAN_META[lagnaLord.house];
  const topHouseMeta = HOUSE_LAYMAN_META[topHouse.houseNumber];
  const weakHouseMeta = HOUSE_LAYMAN_META[weakestHouse.houseNumber];
  const activeYogaNames = yogasReport.activeAuspicious.slice(0, 3).map((y) => y.nameHi);

  const executiveBrief = {
    headlineEn: `${RASHI_EN[kundali.lagnaRashiIndex]} Ascendant · ${nakSpec.nameEn} Star: Built to Win Through ${strongestSb.nameEn} Strength`,
    headlineHi: `${kundali.lagnaRashiNameHi} लग्न · ${nakSpec.nameHi} नक्षत्र: ${strongestSb.nameHi} के बल पर सुदृढ़ जीवन-निर्माण`,
    openingEn: `Sitting across the desk from your chart, the first thing a veteran astrologer notices is that your life is anchored by ${RASHI_EN[kundali.lagnaRashiIndex]} Ascendant and the ${nakSpec.nameEn} birth star (“${nakSpec.archetypeEn}”). Your chart’s strongest working engine is ${strongestSb.nameEn} (${Math.round(strongestSb.strengthRatio * 100)}% Shadbala), while your Ascendant ruler ${PLANET_EN[lagnaLordKey]} sits in House ${lagnaLord.house} (${lagnaHouseMeta.topicEn.toLowerCase()}) — meaning your energy naturally flows into that arena first.`,
    openingHi: `३० वर्षों के अनुभव की दृष्टि से आपकी कुंडली देखते ही सबसे पहली बात जो स्पष्ट होती है, वह यह कि आपका व्यक्तित्व ${kundali.lagnaRashiNameHi} लग्न और ${nakSpec.nameHi} नक्षत्र (“${nakSpec.archetypeHi}”) की नींव पर खड़ा है। आपकी कुंडली का सबसे मज़बूत इंजन ${strongestSb.nameHi} (${Math.round(strongestSb.strengthRatio * 100)}% षड्बल) है और लग्नेश ${lagnaLord.nameHi} भाव ${lagnaLord.house} (${lagnaHouseMeta.topicHi}) में बैठकर आपके जीवन की मुख्य दिशा तय कर रहे हैं।`,
    lifeBlueprintEn: `In practical everyday life, your highest natural tailwind sits in ${topHouseMeta.titleEn} (${topHouse.savBindus} Ashtakavarga points), where steady effort brings above-average results.${activeYogaNames.length > 0 ? ` You also carry ${yogasReport.activeAuspicious.length} active auspicious yogas in your horoscope, giving you resilience and upward recovery whenever you stay ethical and disciplined.` : ' Rather than flashy overnight luck, your chart rewards honest compounding, craftsmanship, and steady reputation.'} Meanwhile, ${weakHouseMeta.titleEn} (${weakestHouse.savBindus} points) asks for deliberate systems instead of guesswork.`,
    lifeBlueprintHi: `व्यावहारिक जीवन में आपका सबसे मज़बूत क्षेत्र ${topHouseMeta.titleHi} (${topHouse.savBindus} अष्टकवर्ग बिंदु) है — यहाँ की गई मेहनत अपेक्षा से अधिक और टिकाऊ फल देती है।${activeYogaNames.length > 0 ? ` कुंडली में ${activeYogaNames.join(', ')} सहित ${yogasReport.activeAuspicious.length} शुभ योग सक्रिय हैं जो कठिन समय में भी आपको आगे बढ़ाते हैं।` : ' आपकी कुंडली रातों-रात के चमत्कार के बजाय ईमानदार परिश्रम, कौशल और स्थायी प्रतिष्ठा से बड़ी ऊँचाई दिलाती है।'} वहीं ${weakHouseMeta.titleHi} (${weakestHouse.savBindus} बिंदु) में अंदाज़े से नहीं बल्कि पक्की योजना से काम लेना श्रेष्ठ रहेगा।`,
    goldenRuleNowEn: `Right now you are walking through ${PLANET_EN[mahaKey]} Mahadasha and ${PLANET_EN[antarKey]} Antardasha. In plain words: ${PLANET_EN[mahaKey]} sets the big chapter (${mahaPort.controlsEn.split(',').slice(0, 2).join(',')}), while ${PLANET_EN[antarKey]} drives your immediate daily events (${antarPort.controlsEn.split(',').slice(0, 2).join(',')}). Your #1 real-life move this quarter: ${antarPort.dailyImplEn}`,
    goldenRuleNowHi: `इस समय आपकी ${PLANET_HI[mahaKey]} महादशा में ${PLANET_HI[antarKey]} अन्तर्दशा चल रही है। सरल शब्दों में: ${PLANET_HI[mahaKey]} जीवन के बड़े अध्याय (${mahaPort.controlsHi.split(',').slice(0, 2).join(',')}) को दिशा दे रहा है, जबकि ${PLANET_HI[antarKey]} आज के तात्कालिक घटनाक्रम (${antarPort.controlsHi.split(',').slice(0, 2).join(',')}) को चला रहा है। इस तिमाही का सर्वोत्तम व्यावहारिक कदम: ${antarPort.dailyImplHi}`,
    strongestEngineEn: `${strongestSb.nameEn} (${Math.round(strongestSb.strengthRatio * 100)}% Shadbala) + ${topHouseMeta.titleEn} (${topHouse.savBindus} SAV)`,
    strongestEngineHi: `${strongestSb.nameHi} (${Math.round(strongestSb.strengthRatio * 100)}% षड्बल) + ${topHouseMeta.titleHi} (${topHouse.savBindus} बिंदु)`,
    primaryWatchPointEn:
      precautions[0]?.titleEn ??
      `Maintain balance in ${weakHouseMeta.titleEn} & ${weakSb.nameEn} matters`,
    primaryWatchPointHi:
      precautions[0]?.titleHi ??
      `${weakHouseMeta.titleHi} व ${weakSb.nameHi} के विषयों में संतुलन बनाए रखें`,
  };

  return {
    executiveBrief,
    planets,
    nakshatra,
    houses,
    drishtis,
    precautions,
    highAlertCount,
    moderateAlertCount,
  };
}
