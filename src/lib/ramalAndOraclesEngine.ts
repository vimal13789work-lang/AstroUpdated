/**
 * Classical Card, Esoteric & Prashnavali Oracles Engine
 * Covers:
 * - Tarot Card 11-Card Mystic Deck & 3-Card Spread (Past / Present / Future) + Tota (Parrot) Pick mode
 * - Guhya Vidya (Tantra, Trataka, Trikal, Madhu Vidya, Indrajal, Para-Apara, Darpan Vidya)
 * - Prana Vidya (Sammohan, Trikal, Pancha Prana, Swara Vigyan nostril forecast, Breath cadences)
 * - Ramal Prashnavali (3-Dice 1..4 Sandalwood Patra Roller, 16-House Zaycha/Prastar with 13..16 Gavahan Witness Houses, Fire/Water/Air/Earth elements, 444-style deterministic oracle)
 * - Shri Ram Shalaka Prashnavali (Authentic 15x15 Grid -> 9 Ramcharitmanas Chaupais)
 */

import type { LaymanVerdictBundle } from './lalKitabDeepEngine';

/* ============================================================================
 * 1. TAROT 11-CARD MYSTIC DECK (3-CARD SPREAD: PAST · PRESENT · FUTURE)
 * ========================================================================== */

export interface MysticTarotCard {
  id: number; // 1..11
  numeral: string;
  nameHi: string;
  nameEn: string;
  archetypeHi: string;
  archetypeEn: string;
  elementHi: string;
  elementEn: string;
  accentHex: string;
  symbolKey: 'sun' | 'wheel' | 'chariot' | 'hermit' | 'empress' | 'star' | 'strength' | 'justice' | 'moon' | 'magician' | 'world';
  uprightHi: string;
  uprightEn: string;
  reversedHi: string;
  reversedEn: string;
  goodHi: string;
  goodEn: string;
  badHi: string;
  badEn: string;
  remedyHi: string;
  remedyEn: string;
  lalKitabTipHi: string;
  lalKitabTipEn: string;
}

export const MYSTIC_TAROT_11_DECK: MysticTarotCard[] = [
  {
    id: 1, numeral: 'I', nameHi: 'सूर्य रश्मि (The Sun)', nameEn: 'The Sun',
    archetypeHi: 'तेज, स्पष्टता और विजय', archetypeEn: 'Clarity, Joy & Triumph',
    elementHi: 'अग्नि', elementEn: 'Fire', accentHex: '#D97706', symbolKey: 'sun',
    uprightHi: 'सफलता, स्पष्ट परिणाम, उत्तम स्वास्थ्य और जीवन में नई ऊर्जा का उदय।',
    uprightEn: 'Success, unmistakable clarity, vitality, and warm recognition.',
    reversedHi: 'अस्थायी थकान या आत्मविश्वास की कमी; धैर्य रखते ही बादल छँट जाएँगे।',
    reversedEn: 'Brief cloud of doubt or fatigue; steady calm clears the sky quickly.',
    goodHi: 'आपके प्रयास सबके सामने आएँगे और सम्मान व प्रसन्नता बढ़ेगी।',
    goodEn: 'Your work earns visibility, joy, and warm backing.',
    badHi: 'अति-आत्मविश्वास में बारीक विवरण न छोड़ें।',
    badEn: 'Do not overlook fine print out of sheer excitement.',
    remedyHi: 'प्रातः सूर्य को जल अर्पित करें और अपने मुख्य कार्य सुबह आरंभ करें।',
    remedyEn: 'Offer morning gratitude to sunlight and tackle key work early.',
    lalKitabTipHi: 'गुड़ और जल लेकर घर से शुभ कार्य के लिए निकलें (सूर्य नेक उपाय)।',
    lalKitabTipEn: 'Take a small bit of jaggery with water before stepping out (Sun Nek Upaay).',
  },
  {
    id: 2, numeral: 'II', nameHi: 'भाग्य चक्र (Wheel of Fortune)', nameEn: 'Wheel of Fortune',
    archetypeHi: 'समय का मोड़ व भाग्योदय', archetypeEn: 'Turning Point & Destiny',
    elementHi: 'वायु', elementEn: 'Air', accentHex: '#9A3412', symbolKey: 'wheel',
    uprightHi: 'सकारात्मक परिवर्तन, अप्रत्याशित अवसर और अनुकूल समय चक्र का आरंभ।',
    uprightEn: 'Positive turning point, serendipitous openings, and upward cycle.',
    reversedHi: 'अस्थायी विलंब या पुराने ढर्रे से चिपके रहने का संकेत—बदलाव स्वीकारें।',
    reversedEn: 'Temporary delay or clinging to old habits—embrace flexible renewal.',
    goodHi: 'अटके काम गति पकड़ेंगे और सही समय पर नए संपर्क जुड़ेंगे।',
    goodEn: 'Stalled efforts regain momentum and timely doors open.',
    badHi: 'परिवर्तन के बीच जल्दबाज़ी में अस्थिर निर्णय न लें।',
    badEn: 'Avoid knee-jerk choices while circumstances are still turning.',
    remedyHi: 'बदलाव का स्वागत करें और अवसर आते ही पहला ठोस कदम बढ़ाएँ।',
    remedyEn: 'Stay agile and take the first concrete step when the opening appears.',
    lalKitabTipHi: 'घर की बंद पड़ी घड़ियाँ ठीक कराएँ या हटाएँ (समय-चक्र शुद्धता)।',
    lalKitabTipEn: 'Repair or remove stopped wall clocks at home to unblock time flow.',
  },
  {
    id: 3, numeral: 'III', nameHi: 'विजय रथ (The Chariot)', nameEn: 'The Chariot',
    archetypeHi: 'संकल्प, यात्रा और नियंत्रण', archetypeEn: 'Willpower, Journey & Drive',
    elementHi: 'जल', elementEn: 'Water', accentHex: '#1E3A8A', symbolKey: 'chariot',
    uprightHi: 'अनुशासन और स्पष्ट दिशा से कठिन लक्ष्य पर विजय एवं सफल यात्रा।',
    uprightEn: 'Triumph through focus, self-mastery, and purposeful travel/advancement.',
    reversedHi: 'बिखरी ऊर्जा या दो दिशाओं में खिंचाव—पहले एक लक्ष्य चुनें।',
    reversedEn: 'Pulled in two directions—re-center on one clear destination first.',
    goodHi: 'प्रतियोगिता, करियर उछाल और यात्रा से लाभ के प्रबल योग।',
    goodEn: 'Strong victory in competitions, career leaps, and productive travel.',
    badHi: 'अत्यधिक वेग से दूसरों की भावनाओं को अनदेखा न करें।',
    badEn: 'Do not steamroll quiet collaborators while pushing hard.',
    remedyHi: 'दैनिक लक्ष्य कागज़ पर लिखें और शांत मन से आगे बढ़ें।',
    remedyEn: 'Write your top daily priority and steer with composed focus.',
    lalKitabTipHi: 'मंगलवार को हनुमान चालीसा पढ़ें और वाहन/यात्रा से पूर्व शांति का संकल्प लें।',
    lalKitabTipEn: 'Recite Hanuman Chalisa on Tuesdays and keep calm composure during travel.',
  },
  {
    id: 4, numeral: 'IV', nameHi: 'अंतर्ज्ञानी ऋषि (The Hermit)', nameEn: 'The Hermit',
    archetypeHi: 'चिंतन, साधना और सच्चा मार्ग', archetypeEn: 'Inner Wisdom & Solitude',
    elementHi: 'पृथ्वी', elementEn: 'Earth', accentHex: '#4338CA', symbolKey: 'hermit',
    uprightHi: 'एकांत चिंतन, गुरु-मार्गदर्शन और सतह से परे का सत्य समझने का समय।',
    uprightEn: 'Quiet reflection, mentor wisdom, and discovering the deeper truth.',
    reversedHi: 'अत्यधिक अलगाव या सही सलाह से बचने की प्रवृत्ति—विश्वस्त मित्र से बात करें।',
    reversedEn: 'Over-isolation—step out and share your thoughts with a wise confidant.',
    goodHi: 'शोध, अध्ययन, ध्यान और दीर्घकालिक सही निर्णय लेने की स्पष्ट दृष्टि।',
    goodEn: 'Exceptional clarity for study, planning, research, and wise restraint.',
    badHi: 'भीड़ के शोर या जल्दबाज़ी में निर्णय लेने से बचें।',
    badEn: 'Avoid rushing under peer pressure before inner certainty arrives.',
    remedyHi: 'रोज़ १० मिनट मौन ध्यान करें और किसी अनुभवी गुरु/वरिष्ठ से परामर्श लें।',
    remedyEn: 'Take 10 quiet minutes daily and consult a seasoned mentor.',
    lalKitabTipHi: 'गुरुवार को केसर तिलक लगाएँ और मंदिर/पुस्तकालय में सेवा दें।',
    lalKitabTipEn: 'Apply a faint saffron tilak on Thursdays and honor teachers/books.',
  },
  {
    id: 5, numeral: 'V', nameHi: 'श्री समृद्धि (The Empress)', nameEn: 'The Empress',
    archetypeHi: 'पोषण, सृजन और वैभव', archetypeEn: 'Abundance, Creation & Care',
    elementHi: 'पृथ्वी', elementEn: 'Earth', accentHex: '#15803D', symbolKey: 'empress',
    uprightHi: 'घर-परिवार में सुख, रचनात्मक परियोजना की वृद्धि और आर्थिक समृद्धि।',
    uprightEn: 'Domestic comfort, fertile creative growth, and flourishing prosperity.',
    reversedHi: 'स्वयं की देखभाल की कमी या रचनात्मक अवरोध—विश्राम और प्रकृति से जुड़ें।',
    reversedEn: 'Creative fatigue or neglecting self-care—rest and reconnect with nature.',
    goodHi: 'धन-धान्य, परिवार का स्नेह, कला और नए उद्यम के फलने-फूलने का समय।',
    goodEn: 'Warm family harmony, flourishing income, and rewarding creative output.',
    badHi: 'आलस्य या आवश्यकता से अधिक खर्च पर संयम रखें।',
    badEn: 'Guard against over-indulgence or impulse spending.',
    remedyHi: 'घर में हरे पौधे सींचें और माता/परिवार की स्त्रियों का सम्मान करें।',
    remedyEn: 'Tend living plants and express gratitude to maternal figures.',
    lalKitabTipHi: 'शुक्रवार को खीर/दही का प्रसाद बाँटें और रसोई स्वच्छ रखें (शुक्र-चन्द्र उपाय)।',
    lalKitabTipEn: 'Share sweet curd/kheer on Fridays and keep the kitchen serene (Venus-Moon).',
  },
  {
    id: 6, numeral: 'VI', nameHi: 'ध्रुव तारा (The Star)', nameEn: 'The Star',
    archetypeHi: 'आशा, उपचार और दैवी प्रेरणा', archetypeEn: 'Hope, Healing & Grace',
    elementHi: 'वायु', elementEn: 'Air', accentHex: '#0284C7', symbolKey: 'star',
    uprightHi: 'कठिन दौर के बाद शांति, मानसिक उपचार और उज्ज्वल भविष्य की आशा।',
    uprightEn: 'Renewal after storm, gentle healing, and radiant alignment with destiny.',
    reversedHi: 'निराशा या धैर्य टूटने का भाव—याद रखें कि प्रगति पर्दे के पीछे चल रही है।',
    reversedEn: 'Temporary discouragement—trust that quiet healing is already underway.',
    goodHi: 'मन हल्का होगा, नए प्रेरणादायक विचार आएँगे और सही लोगों का साथ मिलेगा।',
    goodEn: 'Emotional peace returns alongside inspired ideas and sincere support.',
    badHi: 'अवास्तविक कल्पनाओं के बजाय छोटे व्यावहारिक कदम उठाएँ।',
    badEn: 'Anchor high hopes with one practical action every day.',
    remedyHi: 'संध्या समय शांत मन से प्रार्थना करें और जल का सेवन बढ़ाएँ।',
    remedyEn: 'Offer quiet evening gratitude and prioritize restorative sleep.',
    lalKitabTipHi: 'चाँदी के पात्र से जल पिएँ और किसी जरूरतमंद को दवा या जल सेवा दें।',
    lalKitabTipEn: 'Drink water from a silver vessel and offer clean water or healing aid.',
  },
  {
    id: 7, numeral: 'VII', nameHi: 'अंतर-शक्ति (Strength)', nameEn: 'Strength',
    archetypeHi: 'धैर्य, करुणा और अदम्य साहस', archetypeEn: 'Quiet Courage & Mastery',
    elementHi: 'अग्नि', elementEn: 'Fire', accentHex: '#B91C1C', symbolKey: 'strength',
    uprightHi: 'क्रोध के बिना दृढ़ता, कठिन परिस्थिति पर शांत विजय और मजबूत मनोबल।',
    uprightEn: 'Calm resilience, conquering obstacles through patience and warm courage.',
    reversedHi: 'थकान या आत्म-संदेह—कठोरता के बजाय स्वयं के प्रति करुणा रखें।',
    reversedEn: 'Low reserves or self-doubt—restore energy gently rather than forcing.',
    goodHi: 'विरोधी शांत होंगे और धैर्यपूर्ण नेतृत्व से स्थायी सम्मान मिलेगा।',
    goodEn: 'Wins respect through steady grace and melts resistance without conflict.',
    badHi: 'आवेश में आकर अपनी शांत पकड़ न खोएँ।',
    badEn: 'Do not let momentary provocation undo weeks of composure.',
    remedyHi: 'गहरी श्वास लें और कठिन बातचीत में मधुर पर दृढ़ स्वर रखें।',
    remedyEn: 'Breathe deeply and speak firmly yet kindly during tense moments.',
    lalKitabTipHi: 'मंगलवार को मीठा दान करें और किसी पशु/पक्षी को प्रेमपूर्वक भोजन दें।',
    lalKitabTipEn: 'Share sweets on Tuesdays and feed animals with gentle kindness.',
  },
  {
    id: 8, numeral: 'VIII', nameHi: 'धर्म तुला (Justice)', nameEn: 'Justice',
    archetypeHi: 'न्याय, सत्य और कर्मफल', archetypeEn: 'Truth, Balance & Karma',
    elementHi: 'वायु', elementEn: 'Air', accentHex: '#7C2D12', symbolKey: 'justice',
    uprightHi: 'निष्पक्ष निर्णय, कानूनी/कागज़ी मामलों में स्पष्टता और ईमानदार कर्म का फल।',
    uprightEn: 'Fair outcomes, clean agreements, and balanced karmic reward.',
    reversedHi: 'कागज़ी भूल या पक्षपात से सावधानी—तथ्यों की पुनः जाँच करें।',
    reversedEn: 'Review paperwork and biases carefully before signing or judging.',
    goodHi: 'सत्य के पक्ष में निर्णय होगा और उचित अधिकार प्राप्त होगा।',
    goodEn: 'Honest dealings are vindicated and balanced contracts succeed.',
    badHi: 'अधूरे दस्तावेज़ या जल्दबाज़ी में किए वादों से बचें।',
    badEn: 'Avoid verbal-only promises or skipping verification.',
    remedyHi: 'सभी समझौते लिखित रखें और पूर्ण पारदर्शिता से निर्णय लें।',
    remedyEn: 'Keep records transparent and weigh both sides fairly.',
    lalKitabTipHi: 'शनिवार संध्या सरसों के तेल का दीपक जलाएँ और श्रमिकों का उचित सम्मान करें (शनि न्याय)।',
    lalKitabTipEn: 'Light a mustard-oil lamp Saturday evening and deal fairly with workers (Saturn).',
  },
  {
    id: 9, numeral: 'IX', nameHi: 'चन्द्र माया (The Moon)', nameEn: 'The Moon',
    archetypeHi: 'अंतर्ज्ञान, स्वप्न और रहस्य', archetypeEn: 'Intuition, Dreams & Mystery',
    elementHi: 'जल', elementEn: 'Water', accentHex: '#312E81', symbolKey: 'moon',
    uprightHi: 'अंतर्मन के गहरे संकेत; जो दिख रहा है उसके पीछे का सच शांति से परखें।',
    uprightEn: 'Heightened intuition and hidden layers—observe patiently before deciding.',
    reversedHi: 'भ्रम दूर हो रहा है और छिपी हुई बात स्पष्ट होकर सामने आने वाली है।',
    reversedEn: 'Confusion lifting—hidden facts surface so you can move with certainty.',
    goodHi: 'तीक्ष्ण अंतर्ज्ञान, कलात्मक प्रेरणा और अनकहे संकेतों की सही समझ।',
    goodEn: 'Vivid creative vision and subtle instinct that protects you from traps.',
    badHi: 'अफवाहों, अज्ञात भय या रात्रि की व्यर्थ चिंता से बचें।',
    badEn: 'Do not act on rumors or midnight anxiety.',
    remedyHi: 'निर्णय दिन के उजाले में लें और अपने विचार कागज़ पर लिखकर स्पष्ट करें।',
    remedyEn: 'Journal worries onto paper and finalize choices in clear daylight.',
    lalKitabTipHi: 'सिरहाने तांबे/चाँदी का जल रखकर सोएँ और सुबह पौधों में डालें (चन्द्र शांति)।',
    lalKitabTipEn: 'Keep water by your bedside overnight and pour it onto plants at dawn (Moon peace).',
  },
  {
    id: 10, numeral: 'X', nameHi: 'सृजन साधक (The Magician)', nameEn: 'The Magician',
    archetypeHi: 'कौशल, पहल और सिद्धि', archetypeEn: 'Skill, Action & Manifestation',
    elementHi: 'वायु', elementEn: 'Air', accentHex: '#B45309', symbolKey: 'magician',
    uprightHi: 'आपके पास सभी आवश्यक संसाधन मौजूद हैं—सही कौशल और पहल से सिद्धि मिलेगी।',
    uprightEn: 'All tools are already in your hands—focused skill turns ideas into reality.',
    reversedHi: 'बिखरा हुआ प्रयास या योजनाओं को टालना—एक ठोस शुरुआत करें।',
    reversedEn: 'Untapped talent or scattered plans—commit to one tangible launch.',
    goodHi: 'नए व्यापार, संवाद, तकनीक और रचनात्मक पहल में त्वरित सफलता।',
    goodEn: 'Strong execution in ventures, persuasion, and creative problem-solving.',
    badHi: 'अधिक चालाकी या अधूरी तैयारी से विश्वसनीयता न खोएँ।',
    badEn: 'Keep promises grounded in real preparation rather than showmanship.',
    remedyHi: 'विचार को आज ही छोटे कार्यात्मक कदम में बदलें।',
    remedyEn: 'Convert your best idea into a concrete first step today.',
    lalKitabTipHi: 'बुधवार को हरे मूंग/पौधों की सेवा करें और वाणी में स्पष्टता रखें (बुध सिद्धि)।',
    lalKitabTipEn: 'Nurture green plants or donate green moong on Wednesdays (Mercury).',
  },
  {
    id: 11, numeral: 'XI', nameHi: 'पूर्ण विश्व (The World)', nameEn: 'The World',
    archetypeHi: 'पूर्णता, उपलब्धि और नया अध्याय', archetypeEn: 'Completion, Mastery & Horizon',
    elementHi: 'पृथ्वी', elementEn: 'Earth', accentHex: '#047857', symbolKey: 'world',
    uprightHi: 'एक महत्वपूर्ण जीवन-चक्र की सफल पूर्णता, सम्मान और बड़े अवसर का द्वार।',
    uprightEn: 'Successful completion of a major cycle, fulfillment, and global horizons.',
    reversedHi: 'अंतिम चरण का छोटा-सा शेष कार्य पूरा करना आवश्यक है—अधूरा न छोड़ें।',
    reversedEn: 'One final loose end needs closure before the next chapter opens fully.',
    goodHi: 'लंबी मेहनत का सुखद परिणाम, यात्रा/विदेश संपर्क और आंतरिक संतोष।',
    goodEn: 'Rewarding culmination, wider recognition, and peaceful closure.',
    badHi: 'सफलता के बाद विश्राम के बिना तुरंत नया बोझ न लादें।',
    badEn: 'Pause to celebrate and consolidate before starting the next climb.',
    remedyHi: 'सहयोगियों के प्रति कृतज्ञता व्यक्त करें और पुराने अधूरे काम समेटें।',
    remedyEn: 'Thank everyone who helped you reach here and tie up remaining loose ends.',
    lalKitabTipHi: 'किसी पवित्र स्थान या जरूरतमंद को सप्त-अनाज/मिठाई भेंट करें (पूर्णता धन्यवाद)।',
    lalKitabTipEn: 'Offer grains or sweets in gratitude to seal a completed chapter auspiciously.',
  },
];

export interface DrawnTarotCard {
  position: 'past' | 'present' | 'future';
  card: MysticTarotCard;
  isReversed: boolean;
}

/** सिंपल मोड का "आज का टैरो": पहला पत्ता आज का हाल, दूसरा सावधानी, तीसरा सलाह */
type EasyLine = readonly [hi: string, en: string];
const EASY_TAROT: Record<MysticTarotCard['symbolKey'], { day: EasyLine; care: EasyLine; advice: EasyLine }> = {
  sun: {
    day: ['आज मेहनत दिखेगी, लोग तारीफ़ करेंगे।', 'Your effort will be noticed today.'],
    care: ['ज़्यादा जोश में छोटी बातें न छोड़ें।', 'Do not miss small details in excitement.'],
    advice: ['सबसे ज़रूरी काम सुबह ही निपटा लें।', 'Finish the most important work early.'],
  },
  wheel: {
    day: ['रुका हुआ काम आज चल सकता है।', 'Stuck work may move today.'],
    care: ['बदलाव देखकर घबराकर फ़ैसला न लें।', 'Do not decide in panic when things change.'],
    advice: ['मौका मिले तो पहला कदम आज ही उठाएँ।', 'If a chance comes, take the first step today.'],
  },
  chariot: {
    day: ['आज काम तेज़ी से आगे बढ़ेगा।', 'Work will move fast today.'],
    care: ['जल्दी में किसी का दिल न दुखाएँ।', 'Do not hurt anyone in your hurry.'],
    advice: ['आज के काम लिख लें और एक-एक करके पूरे करें।', 'Write down today’s tasks and finish them one by one.'],
  },
  hermit: {
    day: ['आज सोचने, पढ़ने और समझने का अच्छा दिन है।', 'A good day to think, read and understand.'],
    care: ['दूसरों की बातों में आकर फ़ैसला न लें।', 'Do not decide just because others say so.'],
    advice: ['किसी अनुभवी से एक बार सलाह लें।', 'Ask someone experienced for advice.'],
  },
  empress: {
    day: ['आज घर-परिवार में सुख और प्यार रहेगा।', 'Home and family will feel warm today.'],
    care: ['आलस और फ़ालतू खर्च से बचें।', 'Avoid laziness and needless spending.'],
    advice: ['घर वालों के साथ थोड़ा समय बिताएँ।', 'Spend some time with your family.'],
  },
  star: {
    day: ['आज मन हल्का रहेगा, अच्छे लोग साथ देंगे।', 'You will feel lighter, with good people around.'],
    care: ['सिर्फ़ सोचते न रहें, छोटा कदम भी उठाएँ।', 'Do not only dream; take a small step.'],
    advice: ['शाम को थोड़ी देर शांति से बैठें।', 'Sit quietly for a while in the evening.'],
  },
  strength: {
    day: ['आज धैर्य से मुश्किल काम भी बन जाएगा।', 'Patience will solve even hard work today.'],
    care: ['गुस्से में बात न बिगाड़ें।', 'Do not spoil things in anger.'],
    advice: ['अपनी बात नरमी से, पर साफ़ कहें।', 'Speak gently but clearly.'],
  },
  justice: {
    day: ['आज सही बात का साथ मिलेगा।', 'What is right will find support today.'],
    care: ['बिना पढ़े कागज़ पर दस्तखत न करें।', 'Do not sign papers without reading.'],
    advice: ['हर लेन-देन लिखकर रखें।', 'Keep every deal in writing.'],
  },
  moon: {
    day: ['आज मन की आवाज़ सही इशारा देगी।', 'Your gut feeling will guide you well today.'],
    care: ['अफ़वाह और बेकार की चिंता से दूर रहें।', 'Stay away from rumours and needless worry.'],
    advice: ['बड़ा फ़ैसला रात में नहीं, दिन में लें।', 'Take big decisions by day, not at night.'],
  },
  magician: {
    day: ['आज नया काम शुरू करने के लिए अच्छा दिन है।', 'A good day to start something new.'],
    care: ['आधी तैयारी के साथ वादा न करें।', 'Do not promise when half prepared.'],
    advice: ['जो सोचा है, उसका छोटा हिस्सा आज ही करें।', 'Do a small part of your plan today.'],
  },
  world: {
    day: ['पुरानी मेहनत का अच्छा नतीजा मिल सकता है।', 'Past effort may bring a good result.'],
    care: ['एक काम पूरा होते ही नया बोझ न लें।', 'Do not take a new load right after finishing one.'],
    advice: ['अधूरे काम समेटें और साथ देने वालों को धन्यवाद कहें।', 'Wrap up pending work and thank those who helped.'],
  },
};

export function easyTarotLine(card: MysticTarotCard, slot: 0 | 1 | 2, isEn: boolean): string {
  const key = (['day', 'care', 'advice'] as const)[slot];
  return EASY_TAROT[card.symbolKey][key][isEn ? 1 : 0];
}

export function shuffledTarotDeck(): MysticTarotCard[] {
  const deck = [...MYSTIC_TAROT_11_DECK];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function synthesizeTarotSpread(
  drawn: DrawnTarotCard[],
  question: string
): LaymanVerdictBundle {
  const uprightCount = drawn.filter((d) => !d.isReversed).length;
  const future = drawn[2] ?? drawn[drawn.length - 1];
  const present = drawn[1] ?? drawn[0];
  const past = drawn[0];
  const goodPct = uprightCount === 3 ? 90 : uprightCount === 2 ? 78 : uprightCount === 1 ? 64 : 52;
  const tone: LaymanVerdictBundle['tone'] =
    uprightCount >= 2 ? 'good' : uprightCount === 1 ? 'mixed' : 'caution';

  return {
    titleHi: `३-कार्ड टैरो फलित · भूत (${past.card.nameHi}) → वर्तमान (${present.card.nameHi}) → भविष्य (${future.card.nameHi})`,
    titleEn: `3-Card Tarot Reading · ${past.card.nameEn} → ${present.card.nameEn} → ${future.card.nameEn}`,
    subtitleHi: question.trim() ? `प्रश्न: "${question.trim()}"` : '११-पत्तों की पारंपरिक टैरो प्रणाली (भूत · वर्तमान · भविष्य)',
    subtitleEn: question.trim() ? `Question: "${question.trim()}"` : 'Traditional 11-Card Mystic Spread (Past · Present · Future)',
    tone,
    goodPct,
    lifeStoryHi: `आपका अतीत '${past.card.nameHi}' की सीख से जुड़ा है, वर्तमान में '${present.card.nameHi}' सक्रिय है, और आने वाला समय '${future.card.nameHi}' (${future.isReversed ? 'विपरीत/सावधानी' : 'सीधा/शुभ'}) की ओर संकेत कर रहा है। ${future.isReversed ? future.card.reversedHi : future.card.uprightHi}`,
    lifeStoryEn: `Your Past carries the lesson of ${past.card.nameEn}, the Present centers on ${present.card.nameEn}, and the Future points toward ${future.card.nameEn} (${future.isReversed ? 'Reversed — mindful pause' : 'Upright — clear flow'}). ${future.isReversed ? future.card.reversedEn : future.card.uprightEn}`,
    goodHi: `${present.card.goodHi} भविष्य कार्ड से: ${future.card.goodHi}`,
    goodEn: `${present.card.goodEn} Future promise: ${future.card.goodEn}`,
    badHi: `${present.card.badHi} ${future.card.badHi}`,
    badEn: `${present.card.badEn} ${future.card.badEn}`,
    laymanRemedyHi: future.card.remedyHi,
    laymanRemedyEn: future.card.remedyEn,
    lalKitabAnalysisHi: `भविष्य कार्ड (${future.card.nameHi}, तत्व: ${future.card.elementHi}) के अनुसार संतुलित कर्म और सरल घरेलू उपाय बाधा को अवसर में बदल देंगे।`,
    lalKitabAnalysisEn: `Future card ${future.card.nameEn} (${future.card.elementEn} element) responds best to steady conduct and a grounding household Upaay.`,
    lalKitabRemedyHi: future.card.lalKitabTipHi,
    lalKitabRemedyEn: future.card.lalKitabTipEn,
  };
}

/* ============================================================================
 * 2. GUHYA VIDYA (ESOTERIC SCIENCES) & PRANA VIDYA (SWARA & SAMMOHAN)
 * ========================================================================== */

export interface GuhyaDiscipline {
  id: 'tantra' | 'trataka' | 'trikal' | 'madhu' | 'indrajal' | 'para-apara' | 'darpan';
  titleHi: string;
  titleEn: string;
  taglineHi: string;
  taglineEn: string;
  originHi: string;
  originEn: string;
  essenceHi: string;
  essenceEn: string;
  goodHi: string;
  goodEn: string;
  cautionHi: string;
  cautionEn: string;
  safePracticeHi: string;
  safePracticeEn: string;
  lalKitabTieHi: string;
  lalKitabTieEn: string;
}

export const GUHYA_DISCIPLINES: GuhyaDiscipline[] = [
  {
    id: 'trataka',
    titleHi: 'त्राटक विद्या',
    titleEn: 'Trataka Vidya (Steady Gazing)',
    taglineHi: 'एकाग्रता, स्मरणशक्ति और आज्ञा-चक्र जागरण का प्राचीन अभ्यास',
    taglineEn: 'Ancient yogic gazing for razor-sharp focus and calm mind',
    originHi: 'हठयोग प्रदीपिका व घेरंड संहिता के षट्कर्मों में वर्णित।',
    originEn: 'Prescribed among the six classical Shatkarmas in Hatha Yoga Pradipika.',
    essenceHi: 'घी के शांत दीपक की लौ या काले बिंदु पर बिना पलक झपकाए सौम्य दृष्टि टिकाने से मन के बिखरे विचार शांत होते हैं और निर्णय-शक्ति प्रखर होती है।',
    essenceEn: 'Gently resting the gaze on a calm ghee flame or dark dot stills mental scatter, sharpens memory, and deepens intuitive stillness.',
    goodHi: 'अनिद्रा, भटकाव और मानसिक थकान कम होती है; अध्ययन व ध्यान में गहराई आती है।',
    goodEn: 'Reduces mental restlessness, improves concentration, and supports restful sleep.',
    cautionHi: 'आँखों में जलन या सिरदर्द होने पर तुरंत पलकें बंद कर लें; बिना तनाव के केवल १–३ मिनट से आरंभ करें।',
    cautionEn: 'Never strain the eyes—close them softly the moment watering starts; begin with 1–2 minutes.',
    safePracticeHi: 'नीचे दिए इंटरैक्टिव त्राटक टाइमर में बिंदु या दीप पर शांत दृष्टि रखें, फिर आँखें बंद कर अंतर-प्रकाश अनुभव करें।',
    safePracticeEn: 'Use the interactive Trataka timer below for 60–120 seconds, then close your eyes and observe the quiet after-image.',
    lalKitabTieHi: 'लाल किताब में एकाग्र दृष्टि सूर्य-बृहस्पति को जागृत करती है—भ्रम (राहु) स्वतः शांत होता है।',
    lalKitabTieEn: 'Steady mental focus awakens Sun-Jupiter clarity and naturally calms Rahu confusion.',
  },
  {
    id: 'tantra',
    titleHi: 'तंत्र विद्या (सात्विक आगम)',
    titleEn: 'Tantra Vidya (Sattvic Agama)',
    taglineHi: 'ऊर्जा, मंत्र, यंत्र और चेतना के विस्तार का व्यवस्थित विज्ञान',
    taglineEn: 'Systematic science of mantra, yantra, and conscious energy alignment',
    originHi: 'आगम व निगम शास्त्र—‘तनोति त्रायते इति तंत्रम्’ (जो चेतना का विस्तार और रक्षा करे)।',
    originEn: 'Classical Agama scriptures—“That which expands and protects consciousness.”',
    essenceHi: 'सात्विक तंत्र का अर्थ भय या अंधविश्वास नहीं, बल्कि मंत्र-जप, न्यास, यंत्र-ध्यान और सात्विक अनुशासन द्वारा आंतरिक शक्ति को जागृत करना है।',
    essenceEn: 'Authentic Sattvic Tantra is not superstition—it is disciplined alignment of breath, mantra vibration, sacred geometry (Yantra), and pure intent.',
    goodHi: 'भय-मुक्ति, संकल्प-शक्ति, आत्मविश्वास और आध्यात्मिक सुरक्षा का अनुभव।',
    goodEn: 'Cultivates fearlessness, disciplined willpower, and grounded inner calm.',
    cautionHi: 'तामसिक प्रयोग, किसी के अहित की भावना या अप्रामाणिक टोटकों से सदैव दूर रहें।',
    cautionEn: 'Strictly avoid harmful intent, fearful rituals, or unverified exploitative practices.',
    safePracticeHi: 'प्रातः अपने इष्ट देव के सरल मंत्र का १०८ बार शुद्ध उच्चारण व सात्विक दीप-धूप के साथ जप करें।',
    safePracticeEn: 'Practice 108 calm repetitions of your chosen Ishta Mantra with clean intention and a simple lamp.',
    lalKitabTieHi: 'लाल किताब के अनुसार निस्वार्थ सेवा व शुद्ध संकल्प ही सबसे बड़ा सात्विक तंत्र है।',
    lalKitabTieEn: 'Lal Kitab teaches that pure intent and selfless charity outperform any complex ritual.',
  },
  {
    id: 'trikal',
    titleHi: 'त्रिकाल विद्या',
    titleEn: 'Trikal Vidya (Three-Time Awareness)',
    taglineHi: 'भूत के अनुभव, वर्तमान के संकेत और भविष्य की प्रवृत्ति का सूक्ष्म बोध',
    taglineEn: 'Perceiving the thread linking Past causes, Present signs, and Future trends',
    originHi: 'योगसूत्र (विभूति पाद) व प्राचीन ऋषि-परंपरा में वर्णित विवेकज ज्ञान।',
    originEn: 'Described in Patanjali’s Yoga Sutras as deep discriminative insight across time.',
    essenceHi: 'जब मन राग-द्वेष से मुक्त होकर अत्यंत शांत होता है, तब अतीत के पैटर्न और वर्तमान के सूक्ष्म संकेतों से आने वाले परिणाम का स्पष्ट आभास होने लगता है।',
    essenceEn: 'When the mind drops bias and hurry, it naturally recognizes how past patterns and present cues shape upcoming outcomes.',
    goodHi: 'सही समय पर सावधानी, अवसर की पूर्व-पहचान और व्यर्थ चिंताओं से मुक्ति।',
    goodEn: 'Timely foresight, early recognition of opportunities, and freedom from reactive panic.',
    cautionHi: 'व्यक्तिगत डर या इच्छा को ‘भविष्यवाणी’ मान लेने से बचें—तथ्य और शांति दोनों साथ रखें।',
    cautionEn: 'Never confuse anxiety or wishful thinking with intuition—verify impressions calmly.',
    safePracticeHi: 'प्रतिदिन रात्रि ५ मिनट दिन की घटनाओं का निष्पक्ष साक्षी-भाव से अवलोकन (आत्म-समीक्षा) करें।',
    safePracticeEn: 'Spend 5 quiet minutes each night reviewing the day’s causes and effects as a neutral witness.',
    lalKitabTieHi: 'शुद्ध चन्द्रमा और शांत शनि व्यक्ति को घटनाओं का पूर्व-संकेत समझने की शक्ति देते हैं।',
    lalKitabTieEn: 'A calm Moon and disciplined Saturn awaken accurate everyday foresight.',
  },
  {
    id: 'madhu',
    titleHi: 'मधु विद्या',
    titleEn: 'Madhu Vidya (Honey Wisdom of Unity)',
    taglineHi: 'बृहदारण्यक उपनिषद् व ऋग्वेद की पारस्परिक सामंजस्य विद्या',
    taglineEn: 'Upanishadic wisdom of cosmic interdependence and inner sweetness',
    originHi: 'बृहदारण्यक उपनिषद् (अध्याय २, ब्राह्मण ५)—दध्यङ् आथर्वण द्वारा अश्विनी कुमारों को प्रदत्त।',
    originEn: 'Brihadaranyaka Upanishad (2.5)—taught by Sage Dadhyanch Atharvana.',
    essenceHi: 'जैसे मधुमक्खी अनेक पुष्पों से रस लेकर मधुर मधु बनाती है, वैसे ही पृथ्वी, जल, अग्नि, वायु, सूर्य और समस्त प्राणी एक-दूसरे के लिए ‘मधु’ (पोषक अमृत) हैं।',
    essenceEn: 'Just as bees distill nectar from many blossoms, Earth, Water, Sun, and all beings mutually nourish one another as sacred honey (Madhu).',
    goodHi: 'रिश्तों में मधुरता, तनाव-मुक्ति, शारीरिक प्राण-पोषण और सृष्टि से गहरा सामंजस्य।',
    goodEn: 'Deepens relational sweetness, dissolves bitterness, and restores gratitude and vitality.',
    cautionHi: 'कटु वाणी, ईर्ष्या या प्रकृति के अपमान से इस विद्या का प्रभाव क्षीण होता है।',
    cautionEn: 'Harsh gossip, resentment, or disrespect toward nature blocks this harmonious state.',
    safePracticeHi: 'प्रातः जल, सूर्य, अन्न और परिवार के प्रति कृतज्ञता व्यक्त करें तथा पूरे दिन एक कटु वाक्य भी न बोलें।',
    safePracticeEn: 'Thank Sun, water, food, and loved ones each morning and practice one full day of gentle speech.',
    lalKitabTieHi: 'लाल किताब में शहद (मधु) मंगल नेक व गुरु का शुभ प्रतीक है—मीठी वाणी अनेक दोष शांत करती है।',
    lalKitabTieEn: 'In Lal Kitab, honey symbolizes Mangal Nek and sweet speech quietly neutralizes planetary friction.',
  },
  {
    id: 'indrajal',
    titleHi: 'इन्द्रजाल विद्या',
    titleEn: 'Indrajal Vidya (Science of Illusion & Mind)',
    taglineHi: 'दृष्टि-भ्रम, मनोविज्ञान और माया के आवरण को समझने की प्राचीन कला',
    taglineEn: 'Classical study of perception, illusion, and seeing past surface appearances',
    originHi: 'प्राचीन भारतीय कला-परंपरा एवं ६४ कलाओं में ‘इन्द्रजालयोग’ के रूप में उल्लेख।',
    originEn: 'Listed among the traditional 64 Indian arts as mastery over perception and wonder.',
    essenceHi: 'दार्शनिक व व्यावहारिक रूप से इन्द्रजाल हमें यह सिखाता है कि इंद्रियाँ कैसे भ्रमित हो सकती हैं—और सजग बुद्धि से छलावे व वास्तविकता का भेद कैसे किया जाए।',
    essenceEn: 'Practically and philosophically, Indrajal studies how senses get fooled—training sharp discernment so you see past hype and illusion.',
    goodHi: 'धोखाधड़ी व भ्रामक स्थितियों से सुरक्षा, रचनात्मक प्रस्तुति और तीव्र अवलोकन।',
    goodEn: 'Protects against deception, sharpens observation, and cultivates poised presentation.',
    cautionHi: 'किसी को भ्रमित करने या ठगने के लिए इसका उपयोग सर्वथा वर्जित है।',
    cautionEn: 'Never use psychological persuasion to mislead or manipulate others.',
    safePracticeHi: 'बड़े निर्णय या आकर्षक प्रस्ताव के समय सदैव ‘तथ्य, प्रमाण और दूसरे पक्ष’ की जाँच करें।',
    safePracticeEn: 'Before accepting dazzling offers, pause and verify underlying facts and incentives.',
    lalKitabTieHi: 'राहु का भ्रम (मायाजाल) केवल विवेक, स्पष्ट कागज़ात और शांत बुद्धि से कटता है।',
    lalKitabTieEn: 'Clear verification and calm intellect dissolve Rahu’s illusions instantly.',
  },
  {
    id: 'para-apara',
    titleHi: 'परा एवं अपरा विद्या',
    titleEn: 'Para & Apara Vidya (Higher & Worldly Knowledge)',
    taglineHi: 'मुण्डक उपनिषद् का द्वैत ज्ञान—सांसारिक कौशल व आत्मज्ञान का संतुलन',
    taglineEn: 'Mundaka Upanishad’s dual mastery: worldly craft and self-knowledge',
    originHi: 'मुण्डक उपनिषद् (१.१.४–५)—‘द्वे विद्ये वेदितव्ये... परा चैवापरा च’।',
    originEn: 'Mundaka Upanishad (1.1.4–5)—Two knowledges are to be known: Apara and Para.',
    essenceHi: '‘अपरा विद्या’ में वेद, ज्योतिष, विज्ञान, गणित, व्यवसाय और कला आते हैं; ‘परा विद्या’ वह अनुभूति है जिससे अविनाशी आत्मतत्त्व व परम शांति का बोध होता है।',
    essenceEn: 'Apara Vidya covers worldly sciences, astronomy, craft, and livelihood; Para Vidya is direct realization of the timeless Self and inner peace.',
    goodHi: 'जीवन में भौतिक सफलता और आंतरिक संतोष—दोनों का सुंदर संतुलन बनता है।',
    goodEn: 'Creates rare equilibrium between material mastery and deep inner peace.',
    cautionHi: 'केवल बाहरी दौड़ से अशांति और केवल पलायन से कर्तव्य-हीनता आती है—दोनों का संतुलन आवश्यक है।',
    cautionEn: 'Avoid purely worldly burnout or escapism; integrate active duty with inner stillness.',
    safePracticeHi: 'दिन के कर्म पूरे कौशल (अपरा) से करें और सुबह-शाम १० मिनट आत्म-चिंतन (परा) को दें।',
    safePracticeEn: 'Execute daily work with excellence (Apara) and guard 10 minutes morning/evening for stillness (Para).',
    lalKitabTieHi: 'बृहस्पति (परा ज्ञान) और बुध (अपरा कौशल) का मेल जीवन को सर्वगुण-संपन्न बनाता है।',
    lalKitabTieEn: 'Pairing Jupiter (Para wisdom) with Mercury (Apara skill) brings complete life fulfillment.',
  },
  {
    id: 'darpan',
    titleHi: 'दर्पण विद्या',
    titleEn: 'Darpan Vidya (Mirror Reflection & Self-Reading)',
    taglineHi: 'मुख-भाव, आत्म-प्रतिबिंब और मौन साक्षी-चेतना का अभ्यास',
    taglineEn: 'Reflective self-observation for emotional clarity and poised confidence',
    originHi: 'प्राचीन ध्यान व सामुद्रिक परंपरा में आत्म-अवलोकन (Mirror Contemplation) की विधि।',
    originEn: 'Traditional contemplative mirror discipline for self-awareness and composure.',
    essenceHi: 'शांत मन से स्वच्छ दर्पण में अपनी आँखों व भावों का अवलोकन करने से छिपा तनाव, आत्मविश्वास की स्थिति और अंतर्मन की सच्चाई तुरंत समझ आती है।',
    essenceEn: 'Calmly observing your own gaze and posture in a clean mirror reveals hidden stress, steadies presence, and deepens self-honesty.',
    goodHi: 'आत्मविश्वास, वाक्-शुद्धि, शांत व्यक्तित्व और स्वयं के प्रति स्पष्ट स्वीकार्यता।',
    goodEn: 'Strengthens poised speech, emotional honesty, and calm self-confidence.',
    cautionHi: 'अंधेरे कमरे में भय या अंधविश्वासपूर्ण प्रयोग न करें; सदैव स्वच्छ प्राकृतिक प्रकाश में सकारात्मक अभ्यास करें।',
    cautionEn: 'Always practice in clean, gentle light with grounded affirmation—never in fearful darkness.',
    safePracticeHi: 'प्रातः स्वच्छ दर्पण के समक्ष २ मिनट शांत श्वास लें और एक सत्य व सकारात्मक संकल्प दोहराएँ।',
    safePracticeEn: 'Stand calmly before a clean mirror for 2 minutes each morning, breathe evenly, and affirm one honest intention.',
    lalKitabTieHi: 'लाल किताब में दर्पण शुक्र व चन्द्र का सूचक है—टूटा या धुँधला शीशा घर में न रखें।',
    lalKitabTieEn: 'Lal Kitab links mirrors to Venus & Moon—keep mirrors sparkling clean and never keep cracked glass.',
  },
];

export interface SwaraAdvice {
  nostril: 'left' | 'right' | 'both';
  nadiHi: string;
  nadiEn: string;
  planetHi: string;
  planetEn: string;
  natureHi: string;
  natureEn: string;
  bestActionsHi: string[];
  bestActionsEn: string[];
  avoidHi: string;
  avoidEn: string;
  verdict: LaymanVerdictBundle;
}

export const SWARA_VIGYAN_MAP: Record<'left' | 'right' | 'both', SwaraAdvice> = {
  left: {
    nostril: 'left',
    nadiHi: 'इड़ा नाड़ी (चन्द्र स्वर · बायाँ नथुना)',
    nadiEn: 'Ida Nadi (Chandra Swara · Left Nostril)',
    planetHi: 'चन्द्रमा (शीतल व सौम्य प्रवाह)',
    planetEn: 'Moon (Cooling, Receptive Flow)',
    natureHi: 'शांति, रचनात्मकता, स्थिरता, मित्रता और दीर्घकालीन शुभ कार्यों का स्वर।',
    natureEn: 'Cooling, calm, receptive current favoring peaceful, creative, and lasting endeavors.',
    bestActionsHi: [
      'नए घर, वस्त्र, आभूषण या शांतिपूर्ण अनुबंध की शुरुआत',
      'अध्ययन, संगीत, कला, ध्यान और मधुर पारिवारिक संवाद',
      'लंबी यात्रा, चिकित्सा-परामर्श और जल/पेय ग्रहण करना',
    ],
    bestActionsEn: [
      'Peaceful agreements, creative work, study, and relationship conversations',
      'Buying home goods, calming negotiations, and restorative travel',
      'Hydration, meditation, healing practices, and long-term planning',
    ],
    avoidHi: 'उग्र वाद-विवाद, कठिन शारीरिक श्रम या भारी भोजन तुरंत करने से बचें।',
    avoidEn: 'Avoid heated confrontations, heavy exertion, or very heavy meals while Ida dominates.',
    verdict: {
      titleHi: 'स्वरोदय फलित · चन्द्र स्वर (इड़ा नाड़ी) सक्रिय',
      titleEn: 'Swara Vigyan · Lunar Current (Ida Nadi) Active',
      subtitleHi: 'प्राण विद्या — शीतल, सौम्य व स्थायी फलदायी काल',
      subtitleEn: 'Prana Vidya — Cooling, Harmonious & Enduring Window',
      tone: 'good',
      goodPct: 86,
      lifeStoryHi: 'इस समय आपके शरीर में शीतल चन्द्र स्वर (इड़ा) प्रवाहित है। यह मन को शांत रखने, रचनात्मक कार्य करने और स्नेहपूर्ण बातचीत के लिए सर्वोत्तम समय है।',
      lifeStoryEn: 'Your cooling Lunar current (Ida) is active right now—ideal for calm creativity, compassionate dialogue, study, and long-term commitments.',
      goodHi: 'मित्रता, शिक्षा, लेखन, शांति-वार्ता और घर के शुभ कार्यों में सहज सफलता।',
      goodEn: 'Smooth success in study, writing, diplomacy, and peaceful family matters.',
      badHi: 'आक्रामक प्रतिस्पर्धा या भारी व्यायाम में सुस्ती महसूस हो सकती है।',
      badEn: 'High-intensity physical confrontation or heavy digestion may feel sluggish.',
      laymanRemedyHi: 'घर से शुभ कार्य हेतु निकलते समय जो स्वर चल रहा हो, वही कदम (बायाँ) पहले बाहर रखें।',
      laymanRemedyEn: 'When stepping out for an important peaceful task, lead with your left foot while Ida flows.',
      lalKitabAnalysisHi: 'इड़ा स्वर चन्द्रमा की शांति का प्रतीक है—यह मानसिक तनाव और अनावश्यक क्रोध को शांत करता है।',
      lalKitabAnalysisEn: 'Ida resonates with a peaceful Moon, dissolving mental restlessness and harsh speech.',
      lalKitabRemedyHi: 'थोड़ा सा स्वच्छ जल पीकर और माता/वरिष्ठों का स्मरण करके कार्य आरंभ करें।',
      lalKitabRemedyEn: 'Sip clean water mindfully and begin with calm gratitude.',
      calculationReasonHi: 'शिव स्वरोदय शास्त्र: तात्कालिक चंद्र स्वर (इड़ा नाड़ी) शांत व स्थायी कार्यों के लिए 86% अनुकूलता रखता है।',
      calculationReasonEn: 'Shiva Swarodaya: Active Lunar breath (Ida Nadi) gives 86% favorability for calm, enduring, and constructive actions.',
      calculationFormula: 'चंद्र स्वर (इड़ा) आधार = 86%',
    },
  },
  right: {
    nostril: 'right',
    nadiHi: 'पिंगला नाड़ी (सूर्य स्वर · दायाँ नथुना)',
    nadiEn: 'Pingala Nadi (Surya Swara · Right Nostril)',
    planetHi: 'सूर्य (ऊष्ण, सक्रिय व कर्म-प्रवाह)',
    planetEn: 'Sun (Warming, Dynamic Action Flow)',
    natureHi: 'ऊर्जा, साहस, कठिन कार्य, व्यायाम, पाचन और त्वरित निर्णय का स्वर।',
    natureEn: 'Energizing, focused, solar current favoring action, workouts, digestion, and bold tasks.',
    bestActionsHi: [
      'कठिन कार्य, तर्क-विश्लेषण, तकनीकी समस्या और नेतृत्व के निर्णय',
      'भोजन ग्रहण करना, व्यायाम, योग और शारीरिक परिश्रम',
      'प्रतियोगिता, बिक्री (Sales), प्रस्तुति और त्वरित निष्पादन',
    ],
    bestActionsEn: [
      'Demanding tasks, analytical work, bold decisions, and public presentations',
      'Eating meals (strong digestive fire), exercise, and physical activity',
      'Competitions, negotiations requiring firmness, and decisive execution',
    ],
    avoidHi: 'अत्यधिक भावुक विवाद या बिना सोचे कठोर शब्द बोलने से बचें।',
    avoidEn: 'Avoid letting solar heat turn into impatience or sharp words.',
    verdict: {
      titleHi: 'स्वरोदय फलित · सूर्य स्वर (पिंगला नाड़ी) सक्रिय',
      titleEn: 'Swara Vigyan · Solar Current (Pingala Nadi) Active',
      subtitleHi: 'प्राण विद्या — सक्रिय, ऊर्जावान व कर्म-सिद्धि काल',
      subtitleEn: 'Prana Vidya — Dynamic, Action-Oriented Window',
      tone: 'good',
      goodPct: 84,
      lifeStoryHi: 'इस समय आपके शरीर में तेजस्वी सूर्य स्वर (पिंगला) सक्रिय है। यह कर्म, साहस, भोजन-पाचन और चुनौतीपूर्ण कार्य निपटाने का श्रेष्ठ समय है।',
      lifeStoryEn: 'Your energizing Solar current (Pingala) is dominant—prime time for high-focus execution, physical exercise, digestion, and decisive leadership.',
      goodHi: 'कठिन कार्य शीघ्र पूरे होंगे, आत्मबल ऊँचा रहेगा और आलस्य दूर रहेगा।',
      goodEn: 'High stamina, sharp execution, strong digestion, and confident presence.',
      badHi: 'शीघ्र आवेश या धैर्य की कमी से बातचीत में तनाव न आने दें।',
      badEn: 'Watch out for impatience or overly blunt tone in sensitive talks.',
      laymanRemedyHi: 'महत्वपूर्ण कार्य हेतु निकलते समय दायाँ कदम पहले बढ़ाएँ और ३ धीमी श्वास लें।',
      laymanRemedyEn: 'Lead with your right foot for bold missions and take 3 grounding breaths first.',
      lalKitabAnalysisHi: 'पिंगला स्वर सूर्य-मंगल की कर्म-ऊर्जा को जागृत करता है—संयमित उपयोग से विजय निश्चित होती है।',
      lalKitabAnalysisEn: 'Pingala activates Sun-Mars vitality; disciplined focus brings swift wins.',
      lalKitabRemedyHi: 'सूर्य का स्मरण कर गुड़/जल का एक घूँट लें और स्पष्ट लक्ष्य पर काम करें।',
      lalKitabRemedyEn: 'Take a sip of water with steady posture and focus on your highest-impact task.',
      calculationReasonHi: 'शिव स्वरोदय शास्त्र: तात्कालिक सूर्य स्वर (पिंगला नाड़ी) कर्म, पराक्रम व निष्पादन के लिए 84% अनुकूलता रखता है।',
      calculationReasonEn: 'Shiva Swarodaya: Dominant Solar breath (Pingala Nadi) provides 84% favorability for execution, physical stamina, and decisive action.',
      calculationFormula: 'सूर्य स्वर (पिंगला) कर्म-सिद्धि = 84%',
    },
  },
  both: {
    nostril: 'both',
    nadiHi: 'सुषुम्ना नाड़ी (दोनों स्वर सम · संधि काल)',
    nadiEn: 'Sushumna Nadi (Both Nostrils Equal · Balance)',
    planetHi: 'केंद्रीय चेतना (ध्यान व आध्यात्मिक संधि)',
    planetEn: 'Central Channel (Meditative Equilibrium)',
    natureHi: 'परम शांति, ध्यान, मंत्र-जप और आत्मचिंतन का दुर्लभ संधि-क्षण।',
    natureEn: 'Rare transitional equilibrium ideal for meditation, prayer, and inner alignment.',
    bestActionsHi: [
      'ध्यान, प्राणायाम, मंत्र-जप और ईश्वर-स्मरण',
      'शांत विश्राम, मौन चिंतन और आंतरिक संकल्प',
      'क्रोध या तनाव को शांत करने का सर्वोत्तम अवसर',
    ],
    bestActionsEn: [
      'Meditation, mantra japa, breathwork, and deep prayer',
      'Quiet inner reflection, gratitude, and letting go of stress',
      'Re-centering before starting a brand-new phase',
    ],
    avoidHi: 'सांसारिक लेन-देन, बड़े वित्तीय समझौते या विवाद इस संधि-क्षण में टालकर ५–१० मिनट बाद करें।',
    avoidEn: 'Postpone commercial deals, risky contracts, or travel starts by 10 minutes until Ida or Pingala settles.',
    verdict: {
      titleHi: 'स्वरोदय फलित · सुषुम्ना संधि सक्रिय',
      titleEn: 'Swara Vigyan · Sushumna Equilibrium Active',
      subtitleHi: 'प्राण विद्या — ध्यान, प्रार्थना व अंतर्ज्ञान का पावन क्षण',
      subtitleEn: 'Prana Vidya — Sacred Pause for Meditation & Insight',
      tone: 'mixed',
      goodPct: 78,
      lifeStoryHi: 'जब दोनों नथुनों से समान श्वास चले, तो सुषुम्ना जाग्रत होती है। शास्त्र इसे सांसारिक सौदों के बजाय ध्यान, प्रार्थना और आंतरिक स्पष्टता के लिए अमूल्य बताते हैं।',
      lifeStoryEn: 'Equal airflow in both nostrils signals Sushumna—classically reserved for meditation, prayer, and spiritual renewal rather than worldly transactions.',
      goodHi: 'ध्यान गहरा लगता है, मन तुरंत शांत होता है और सही अंतर्ज्ञान मिलता है।',
      goodEn: 'Effortless stillness, clear prayer, and rapid nervous-system reset.',
      badHi: 'इस संधि-काल में जल्दबाज़ी से किए व्यावसायिक सौदे अस्थिर रह सकते हैं।',
      badEn: 'Rushed financial or worldly commitments during transition can lack stability.',
      laymanRemedyHi: '५ मिनट आँखें बंद कर शांत श्वास पर ध्यान दें, फिर अगले कार्य में लगें।',
      laymanRemedyEn: 'Sit silently for 5 minutes enjoying balanced breath before resuming worldly deals.',
      lalKitabAnalysisHi: 'सुषुम्ना संतुलन केतु और गुरु की सात्विक शांति लाता है—अंतर्मन शुद्ध होता है।',
      lalKitabAnalysisEn: 'Sushumna harmonizes Ketu and Jupiter, clarifying intuition and inner peace.',
      lalKitabRemedyHi: 'इस क्षण में अपने इष्ट का स्मरण करें और किसी के प्रति शुभ कामना भेजें।',
      lalKitabRemedyEn: 'Silently send goodwill to loved ones and remember your guiding deity.',
      calculationReasonHi: 'शिव स्वरोदय शास्त्र: सुषुम्ना नाड़ी आध्यात्मिक ध्यान व मंत्र-जप के लिए 78% साम्यावस्था (Equilibrium) प्रदान करती है।',
      calculationReasonEn: 'Shiva Swarodaya: Sushumna transitional balance delivers 78% equilibrium, ideal for inward contemplation rather than commercial risk.',
      calculationFormula: 'सुषुम्ना संधि-काल संतुलन = 78%',
    },
  },
};

export const PANCHA_PRANA_LIST = [
  { nameHi: 'प्राण (Prana)', seatHi: 'हृदय व वक्ष', roleHi: 'श्वास-ग्रहण, जीवन-चेतना और मानसिक स्फूर्ति।', roleEn: 'Inhalation, heartbeat rhythm, alertness, and vital intake.' },
  { nameHi: 'अपान (Apana)', seatHi: 'नाभि से नीचे', roleHi: 'शुद्धिकरण, विसर्जन और शारीरिक स्थिरता।', roleEn: 'Elimination, grounding stability, and reproductive vitality.' },
  { nameHi: 'समान (Samana)', seatHi: 'नाभि व जठराग्नि', roleHi: 'पाचन, पोषण-संतुलन और ऊर्जा वितरण।', roleEn: 'Digestion, metabolic fire, and balancing Prana with Apana.' },
  { nameHi: 'उदान (Udana)', seatHi: 'कंठ व मस्तिष्क', roleHi: 'वाणी, उत्साह, स्मृति और आध्यात्मिक उत्थान।', roleEn: 'Speech, expression, effort, memory, and upward spiritual energy.' },
  { nameHi: 'व्यान (Vyana)', seatHi: 'संपूर्ण शरीर', roleHi: 'रक्त-संचार, समन्वय और संपूर्ण देह में प्राण का प्रवाह।', roleEn: 'Circulation, coordination, and distributing energy to every cell.' },
];

/* ============================================================================
 * 3. RAMAL PRASHNAVALI (16-HOUSE ZAYCHA / PRASTAR + 3 DICE 1..4)
 * ========================================================================== */

export interface RamalHouse {
  houseNumber: number; // 1..16
  titleHi: string;
  titleEn: string;
  elementHi: 'अग्नि' | 'जल' | 'वायु' | 'पृथ्वी';
  elementEn: 'Fire' | 'Water' | 'Air' | 'Earth';
  isGavahan: boolean; // Houses 13..16 are Witness Houses (गवाहान)
  dots: [number, number, number, number]; // 4 lines of 1 (single dot) or 2 (double dot)
  shaklHi: string;
  shaklEn: string;
  meaningHi: string;
  meaningEn: string;
}

export interface RamalReading {
  dice: [number, number, number]; // Each 1..4 (3 sandalwood dice)
  code: string; // e.g. "3-2-4"
  question: string;
  houses: RamalHouse[];
  elementCounts: { fire: number; water: number; air: number; earth: number };
  verdictLabelHi: string;
  verdictLabelEn: string;
  verdict: LaymanVerdictBundle;
}

const RAMAL_HOUSE_META: {
  hi: string;
  en: string;
  elemHi: 'अग्नि' | 'जल' | 'वायु' | 'पृथ्वी';
  elemEn: 'Fire' | 'Water' | 'Air' | 'Earth';
}[] = [
  { hi: '१. तन / प्रश्नकर्ता', en: '1. Querent & Self', elemHi: 'अग्नि', elemEn: 'Fire' },
  { hi: '२. धन व कुटुम्ब', en: '2. Wealth & Family', elemHi: 'जल', elemEn: 'Water' },
  { hi: '३. पराक्रम व सहोदर', en: '3. Effort & Siblings', elemHi: 'वायु', elemEn: 'Air' },
  { hi: '४. माता, गृह व भूमि', en: '4. Home & Foundation', elemHi: 'पृथ्वी', elemEn: 'Earth' },
  { hi: '५. संतान व विद्या', en: '5. Children & Intellect', elemHi: 'अग्नि', elemEn: 'Fire' },
  { hi: '६. रोग, शत्रु व बाधा', en: '6. Obstacles & Health', elemHi: 'जल', elemEn: 'Water' },
  { hi: '७. विवाह व साझेदारी', en: '7. Spouse & Partner', elemHi: 'अग्नि', elemEn: 'Fire' },
  { hi: '८. रहस्य व परिवर्तन', en: '8. Hidden Shifts', elemHi: 'पृथ्वी', elemEn: 'Earth' },
  { hi: '९. भाग्य, यात्रा व धर्म', en: '9. Fortune & Dharma', elemHi: 'वायु', elemEn: 'Air' },
  { hi: '१०. कर्म, पद व सिद्धि', en: '10. Career & Honor', elemHi: 'जल', elemEn: 'Water' },
  { hi: '११. लाभ व मित्र-सहयोग', en: '11. Gains & Allies', elemHi: 'जल', elemEn: 'Water' },
  { hi: '१२. व्यय व मुक्ति', en: '12. Expense & Closure', elemHi: 'पृथ्वी', elemEn: 'Earth' },
  { hi: '१३. प्रथम गवाह (साक्षी)', en: '13. Right Witness (Gavahan)', elemHi: 'अग्नि', elemEn: 'Fire' },
  { hi: '१४. द्वितीय गवाह (साक्षी)', en: '14. Left Witness (Gavahan)', elemHi: 'जल', elemEn: 'Water' },
  { hi: '१५. मुख्य न्यायाधीश (मीज़ान)', en: '15. Supreme Judge (Gavahan)', elemHi: 'जल', elemEn: 'Water' },
  { hi: '१६. अंतिम परिणाम (आक़िबत)', en: '16. Final Outcome (Gavahan)', elemHi: 'वायु', elemEn: 'Air' },
];

const RAMAL_SHAKLS: Record<string, { hi: string; en: string; quality: 'shubh' | 'madhyam' | 'savdhan'; meaningHi: string; meaningEn: string }> = {
  '1111': { hi: 'तरीक़ (सीधा मार्ग)', en: 'Tariq (Clear Path)', quality: 'shubh', meaningHi: 'स्पष्ट, सीधा मार्ग और सरल प्रगति।', meaningEn: 'Direct, uncluttered road ahead.' },
  '2222': { hi: 'जमाअत (संगठन)', en: 'Jamaat (Gathering)', quality: 'madhyam', meaningHi: 'सबके सहयोग व सहमति से कार्य सिद्धि।', meaningEn: 'Success through consensus and allies.' },
  '1221': { hi: 'लहयान (लाभ-प्रवेश)', en: 'Lahyan (Incoming Gain)', quality: 'shubh', meaningHi: 'शुभ समाचार और धन/सम्मान का आगमन।', meaningEn: 'Welcome news and incoming gain.' },
  '2112': { hi: 'क़ब्ज़-उल-दाख़िल (संग्रह)', en: 'Qabz-ul-Dakhil (Retention)', quality: 'shubh', meaningHi: 'जो आपके पास है वह सुरक्षित व स्थायी रहेगा।', meaningEn: 'Stability and safe retention of gains.' },
  '1122': { hi: 'फ़रह (हर्ष व विजय)', en: 'Farah (Joy & Triumph)', quality: 'shubh', meaningHi: 'मनोरथ पूर्ण होगा; प्रसन्नता व उत्सव का योग।', meaningEn: 'Joyful fulfillment and clear victory.' },
  '2211': { hi: 'नुसरत-उल-दाख़िल (सहायता)', en: 'Nusrat-ul-Dakhil (Aid)', quality: 'shubh', meaningHi: 'ऊँचे स्थान या मित्र से समय पर सहायता।', meaningEn: 'Timely support from leadership or mentors.' },
  '1212': { hi: 'हुमरा (तीव्र गति)', en: 'Humra (Fiery Drive)', quality: 'savdhan', meaningHi: 'जल्दबाज़ी और क्रोध से बचें; संयम से जीत होगी।', meaningEn: 'Avoid impulsive heat; calm discipline wins.' },
  '2121': { hi: 'बयाज़ (शुद्धता व शांति)', en: 'Bayaz (Purity & Peace)', quality: 'shubh', meaningHi: 'स्वच्छ नीयत से शांतिपूर्ण व शुभ परिणाम।', meaningEn: 'Pure intent brings peaceful, clean resolution.' },
  '1112': { hi: 'अतबा-दाख़िल (द्वार-प्रवेश)', en: 'Atba-Dakhil (Open Door)', quality: 'shubh', meaningHi: 'नए अवसर का द्वार खुल रहा है।', meaningEn: 'A promising new doorway is opening.' },
  '2111': { hi: 'अतबा-ख़ारिज (विराम)', en: 'Atba-Kharij (Release)', quality: 'madhyam', meaningHi: 'पुराने बोझ को छोड़ने पर ही नया लाभ मिलेगा।', meaningEn: 'Let go of outdated baggage to move forward.' },
  '1222': { hi: 'नक़ी-उल-ख़द (स्पष्टता)', en: 'Naqi-ul-Khad (Clarity)', quality: 'madhyam', meaningHi: 'प्रयास बढ़ाने पर मध्यम से उत्तम फल।', meaningEn: 'Steady refinement upgrades results.' },
  '2221': { hi: 'इंक़िस (धैर्य परीक्षा)', en: 'Inqis (Patience Test)', quality: 'savdhan', meaningHi: 'अभी प्रतीक्षा और सावधानी श्रेष्ठ है।', meaningEn: 'Pause, review details, and wait for better timing.' },
  '1121': { hi: 'इज़्तिमा (मिलन)', en: 'Ijtima (Union)', quality: 'shubh', meaningHi: 'वार्ता, मिलन और समझौते के लिए उत्तम।', meaningEn: 'Favorable for reunion, agreements, and teamwork.' },
  '1211': { hi: 'उक़ला (गाँठ / सावधानी)', en: 'Uqla (Knot / Care)', quality: 'savdhan', meaningHi: 'अटकाव सुलझाने में धैर्य और विशेषज्ञ सलाह लें।', meaningEn: 'Untangle bottlenecks calmly with expert help.' },
  '2122': { hi: 'नुसरत-उल-ख़ारिज (प्रसार)', en: 'Nusrat-ul-Kharij (Expansion)', quality: 'shubh', meaningHi: 'बाहरी संपर्क व यात्रा से भाग्योदय।', meaningEn: 'Growth through outreach and external networks.' },
  '2212': { hi: 'क़ब्ज़-उल-ख़ारिज (व्यय-नियंत्रण)', en: 'Qabz-ul-Kharij (Guard Leakage)', quality: 'madhyam', meaningHi: 'खर्च और गोपनीयता पर नियंत्रण रखें।', meaningEn: 'Watch expenses and protect sensitive plans.' },
};

function combineShakl(a: [number, number, number, number], b: [number, number, number, number]): [number, number, number, number] {
  return [
    (a[0] + b[0]) % 2 === 1 ? 1 : 2,
    (a[1] + b[1]) % 2 === 1 ? 1 : 2,
    (a[2] + b[2]) % 2 === 1 ? 1 : 2,
    (a[3] + b[3]) % 2 === 1 ? 1 : 2,
  ];
}

export function buildRamalPrashnavali(
  dice: [number, number, number],
  question: string
): RamalReading {
  const [d1, d2, d3] = dice;
  const seed = d1 * 16 + d2 * 4 + d3 + (question.trim().length % 7);

  // Derive 4 Mother Figures (उम्मत / Mothers — Houses 1..4) deterministically from the 3 dice (1..4)
  const makeMother = (n: number): [number, number, number, number] => [
    ((n >> 0) & 1) === 1 ? 1 : 2,
    ((n >> 1) & 1) === 1 ? 1 : 2,
    ((n >> 2) & 1) === 1 ? 1 : 2,
    ((n >> 3) & 1) === 1 ? 1 : 2,
  ];

  const figs: [number, number, number, number][] = [
    makeMother((d1 * 5 + d2) % 16),
    makeMother((d2 * 7 + d3) % 16),
    makeMother((d3 * 3 + d1 * 2) % 16),
    makeMother((seed * 11 + d1 + d2 + d3) % 16),
  ];

  // Houses 5..8 (Daughters / बनात): transpose rows of Houses 1..4 (authentic Ramal rule!)
  for (let row = 0; row < 4; row++) {
    figs.push([figs[0][row], figs[1][row], figs[2][row], figs[3][row]]);
  }
  // Houses 9..12 (Nieces / हफ़ीद): pair-sum Houses (1+2), (3+4), (5+6), (7+8)
  figs.push(combineShakl(figs[0], figs[1]));
  figs.push(combineShakl(figs[2], figs[3]));
  figs.push(combineShakl(figs[4], figs[5]));
  figs.push(combineShakl(figs[6], figs[7]));
  // Houses 13..16 (Gavahan / Witness Houses): 13=(9+10), 14=(11+12), 15=(13+14 Judge), 16=(15+1 Reconciler)
  figs.push(combineShakl(figs[8], figs[9]));
  figs.push(combineShakl(figs[10], figs[11]));
  figs.push(combineShakl(figs[12], figs[13]));
  figs.push(combineShakl(figs[14], figs[0]));

  let fire = 0, water = 0, air = 0, earth = 0;
  const houses: RamalHouse[] = figs.map((dots, idx) => {
    const key = dots.join('');
    const shakl = RAMAL_SHAKLS[key] ?? RAMAL_SHAKLS['1111'];
    const meta = RAMAL_HOUSE_META[idx];
    if (meta.elemEn === 'Fire') fire++;
    else if (meta.elemEn === 'Water') water++;
    else if (meta.elemEn === 'Air') air++;
    else earth++;

    return {
      houseNumber: idx + 1,
      titleHi: meta.hi,
      titleEn: meta.en,
      elementHi: meta.elemHi,
      elementEn: meta.elemEn,
      isGavahan: idx >= 12,
      dots,
      shaklHi: shakl.hi,
      shaklEn: shakl.en,
      meaningHi: shakl.meaningHi,
      meaningEn: shakl.meaningEn,
    };
  });

  const judgeKey = figs[14].join('');
  const outcomeKey = figs[15].join('');
  const judgeShakl = RAMAL_SHAKLS[judgeKey] ?? RAMAL_SHAKLS['1111'];
  const outcomeShakl = RAMAL_SHAKLS[outcomeKey] ?? RAMAL_SHAKLS['1111'];

  const isShubh = judgeShakl.quality === 'shubh' && outcomeShakl.quality !== 'savdhan';
  const isSavdhan = judgeShakl.quality === 'savdhan' || outcomeShakl.quality === 'savdhan';

  const goodPct = isShubh ? 88 : isSavdhan ? 56 : 74;
  const tone: LaymanVerdictBundle['tone'] = isShubh ? 'good' : isSavdhan ? 'caution' : 'mixed';
  const code = `${d1}-${d2}-${d3}`;

  const verdictLabelHi = isShubh
    ? 'उत्तम सिद्धि · कार्य शीघ्र पूर्ण होगा'
    : isSavdhan
      ? 'सावधानी व प्रतीक्षा · उपाय के बाद आगे बढ़ें'
      : 'मध्यम शुभ · धैर्य व सहयोग से सफलता';

  const verdictLabelEn = isShubh
    ? 'Auspicious Fulfillment · Clear Green Signal'
    : isSavdhan
      ? 'Caution & Timing · Pause and Refine First'
      : 'Balanced Progress · Succeeds with Patience';

  const verdict: LaymanVerdictBundle = {
    titleHi: `रमल प्रस्तार (जायचा) निर्णय · पाँसा योग ${code}`,
    titleEn: `Ramal 16-House Zaycha Verdict · Dice ${code}`,
    subtitleHi: `न्यायाधीश (घर १५): ${judgeShakl.hi} · अंतिम फल (घर १६): ${outcomeShakl.hi}`,
    subtitleEn: `Judge (H15): ${judgeShakl.en} · Final Outcome (H16): ${outcomeShakl.en}`,
    tone,
    goodPct,
    lifeStoryHi: `माँ कूष्मांडा व रमल शास्त्र के १६-घरीय जायचा प्रस्तार के अनुसार आपके गवाहान घरों (१३ से १६) में घर १५ '${judgeShakl.hi}' और अंतिम परिणाम घर १६ '${outcomeShakl.hi}' प्रकट हुआ है। ${judgeShakl.meaningHi} ${outcomeShakl.meaningHi}`,
    lifeStoryEn: `Across the 16-house Ramal Zaycha, your Witness Houses (13–16) place ${judgeShakl.en} in Judge House 15 and ${outcomeShakl.en} in Final Outcome House 16. ${judgeShakl.meaningEn} ${outcomeShakl.meaningEn}`,
    goodHi: `घर १ (${houses[0].shaklHi}) व घर ११ (${houses[10].shaklHi}) दर्शाते हैं कि सही दिशा में किया गया प्रयास व्यर्थ नहीं जाएगा।`,
    goodEn: `House 1 (${houses[0].shaklEn}) and House 11 (${houses[10].shaklEn}) show sincere effort attracts support.`,
    badHi: `घर ६ (${houses[5].shaklHi}) व घर १२ (${houses[11].shaklHi}) चेतावनी देते हैं कि जल्दबाज़ी या गोपनीय बात सबके सामने कहने से अनावश्यक बाधा आ सकती है।`,
    badEn: `House 6 (${houses[5].shaklEn}) and House 12 (${houses[11].shaklEn}) advise guarding against rush or oversharing plans.`,
    laymanRemedyHi: 'माँ कूष्मांडा / अपने इष्ट का स्मरण कर शांत मन से कार्य को दो छोटे चरणों में बाँटकर प्रारंभ करें।',
    laymanRemedyEn: 'Invoke Maa Kushmanda / your guiding deity with gratitude and execute the task in two measured phases.',
    lalKitabAnalysisHi: 'रमल के चार तत्व (अग्नि, जल, वायु, पृथ्वी) और लाल किताब का व्यावहारिक उपाय एक ही नियम पर चलते हैं—जहाँ बाधा दिखे वहाँ शांति व सेवा से रास्ता खोलें।',
    lalKitabAnalysisEn: 'Ramal’s four elements mirror Lal Kitab’s balance—humility and quiet charity clear House 6/12 resistance.',
    lalKitabRemedyHi: 'चंदन या केसर का हल्का तिलक लगाएँ और शुभ कार्य से पूर्व किसी जरूरतमंद को मीठा/अन्न भेंट करें।',
    lalKitabRemedyEn: 'Apply a light sandalwood tilak and offer a small sweet or meal in charity before taking the key step.',
  };

  return {
    dice,
    code,
    question,
    houses,
    elementCounts: { fire, water, air, earth },
    verdictLabelHi,
    verdictLabelEn,
    verdict,
  };
}

/* ============================================================================
 * 4. SHRI RAM SHALAKA PRASHNAVALI (15x15 GRID -> 9 RAMCHARITMANAS CHAUPAIS)
 * ========================================================================== */

export interface RamShalakaChaupai {
  index: number; // 0..8
  chaupaiHi: string;
  meaningHi: string;
  meaningEn: string;
  outcome: 'uttam' | 'shubh' | 'savdhan';
  outcomeLabelHi: string;
  outcomeLabelEn: string;
  verdict: LaymanVerdictBundle;
}

export const RAM_SHALAKA_CHAUPAIS: RamShalakaChaupai[] = [
  {
    index: 0,
    chaupaiHi: 'सुनु सिय सत्य असीस हमारी। पूजिहि मन कामना तुम्हारी॥',
    meaningHi: 'अत्यंत शुभ संकेत—माता पार्वती के आशीर्वाद सम आपका मनोरथ पूर्ण होगा और कार्य निर्विघ्न सिद्ध होगा।',
    meaningEn: 'Highly auspicious blessing—your heartfelt wish will be fulfilled smoothly and with grace.',
    outcome: 'uttam',
    outcomeLabelHi: 'अत्यंत उत्तम · कार्य अवश्य सिद्ध होगा',
    outcomeLabelEn: 'Supreme Blessing · Assured Success',
    verdict: {
      titleHi: 'श्री राम शलाका · उत्तम सिद्धि चौपाई',
      titleEn: 'Shri Ram Shalaka · Supreme Fulfillment',
      tone: 'good', goodPct: 95,
      lifeStoryHi: 'यह चौपाई बालकांड में माँ पार्वती द्वारा माता सीता को दिए आशीर्वाद की है—आपका प्रश्न अत्यंत शुभ और मंगलमय है।',
      lifeStoryEn: 'Drawn from Maa Parvati’s blessing to Sita in Balakanda—your endeavor carries full grace and auspicious backing.',
      goodHi: 'मनोकामना पूर्ति, परिवार का सहयोग और शुभ समाचार की प्राप्ति।',
      goodEn: 'Fulfillment of wishes, family joy, and timely welcome news.',
      badHi: 'संदेह या नकारात्मक विचारों को मन में स्थान न दें।',
      badEn: 'Avoid letting needless self-doubt delay an already open door.',
      laymanRemedyHi: 'प्रसन्न मन से पहला ठोस कदम बढ़ाएँ और ईमानदारी बनाए रखें।',
      laymanRemedyEn: 'Take the first clear step cheerfully with sincere conduct.',
      lalKitabAnalysisHi: 'बृहस्पति व चन्द्र की शुभ कृपा सक्रिय है।',
      lalKitabAnalysisEn: 'Reflects harmonious Jupiter-Moon blessings.',
      lalKitabRemedyHi: 'गुरुवार को पीले फल या मिठाई का प्रसाद बाँटें।',
      lalKitabRemedyEn: 'Share yellow fruit or sweets in gratitude on Thursday.',
    },
  },
  {
    index: 1,
    chaupaiHi: 'प्रबिसि नगर कीजे सब काजा। हृदयँ राखि कोसलपुर राजा॥',
    meaningHi: 'ईश्वर का स्मरण करके कार्य आरंभ करें—असंभव दिखने वाला काम भी सफल होकर रहेगा।',
    meaningEn: 'Begin with faith in your heart—even daunting tasks will succeed step by step.',
    outcome: 'uttam',
    outcomeLabelHi: 'शुभ व सफल · प्रभु स्मरण से आरंभ करें',
    outcomeLabelEn: 'Auspicious · Begin with Calm Faith',
    verdict: {
      titleHi: 'श्री राम शलाका · सुंदरकांड विजय चौपाई',
      titleEn: 'Shri Ram Shalaka · Sundarkand Victory Verse',
      tone: 'good', goodPct: 92,
      lifeStoryHi: 'सुंदरकांड की यह प्रसिद्ध चौपाई लंका प्रवेश के समय हनुमान जी की सिद्धि दर्शाती है—साहस व श्रद्धा से कार्य पूर्ण होगा।',
      lifeStoryEn: 'From Sundarkand as Hanuman enters Lanka—courage paired with devotion guarantees breakthrough.',
      goodHi: 'कठिन कार्य में विजय, यात्रा-सफलता और भय से मुक्ति।',
      goodEn: 'Breakthrough in challenging work, safe travel, and bold confidence.',
      badHi: 'अहंकार नहीं, बल्कि विनम्र सेवा-भाव से ही कार्य सिद्ध होगा।',
      badEn: 'Stay humble rather than boastful while executing.',
      laymanRemedyHi: 'कार्य आरंभ से पूर्व ५ बार "श्री राम जय राम जय जय राम" का शांत स्मरण करें।',
      laymanRemedyEn: 'Pause for 5 calm breaths of devotion before launching the effort.',
      lalKitabAnalysisHi: 'मंगल नेक व सूर्य का साहसिक सहयोग मिल रहा है।',
      lalKitabAnalysisEn: 'Backed by disciplined Mangal Nek and Solar courage.',
      lalKitabRemedyHi: 'मंगलवार को हनुमान चालीसा का पाठ करें व गुड़ बाँटें।',
      lalKitabRemedyEn: 'Recite Hanuman Chalisa on Tuesday and share jaggery.',
    },
  },
  {
    index: 2,
    chaupaiHi: 'उघरहिं बिमल बिलोचन ही के। मिटहिं दोष दुख भव रजनी के॥',
    meaningHi: 'भ्रम और संकट समाप्त होने वाले हैं; विवेक जागेगा और सही रास्ता स्पष्ट दिखेगा।',
    meaningEn: 'Confusion and past distress are clearing; inner vision reveals the right path.',
    outcome: 'shubh',
    outcomeLabelHi: 'शुभ · बाधा व भ्रम दूर होंगे',
    outcomeLabelEn: 'Auspicious · Obstacles Clearing',
    verdict: {
      titleHi: 'श्री राम शलाका · विवेक व दुःख-निवारण चौपाई',
      titleEn: 'Shri Ram Shalaka · Clarity & Relief',
      tone: 'good', goodPct: 86,
      lifeStoryHi: 'अंधकार के बाद प्रकाश का संकेत—पुराने दुख, शंका या अटकाव अब दूर होने जा रहे हैं।',
      lifeStoryEn: 'Light follows shadow—lingering doubts, delays, and stress are ready to dissolve.',
      goodHi: 'मानसिक शांति, सही सलाह की प्राप्ति और नए आरंभ का अवसर।',
      goodEn: 'Peace of mind, wise counsel, and clean fresh momentum.',
      badHi: 'पुरानी कड़वाहट को मन में पकड़कर न बैठें।',
      badEn: 'Release old grievances so new clarity can enter.',
      laymanRemedyHi: 'निष्पक्ष होकर तथ्यों को देखें और किसी शुभचिंतक से विचार साझा करें।',
      laymanRemedyEn: 'Review the facts objectively and consult a trusted well-wisher.',
      lalKitabAnalysisHi: 'राहु का धुँधलका छँट रहा है और गुरु की स्पष्टता आ रही है।',
      lalKitabAnalysisEn: 'Rahu’s fog is lifting under Jupiter’s clear light.',
      lalKitabRemedyHi: 'प्रातः घर की खिड़कियाँ खोलकर ताज़ी हवा व धूप आने दें और दीप जलाएँ।',
      lalKitabRemedyEn: 'Welcome morning sunlight into your home and light a clean ghee lamp.',
    },
  },
  {
    index: 3,
    chaupaiHi: 'कवन सो काज कठिन जग माहीं। जो नहिं होइ तात तुम्ह पाहीं॥',
    meaningHi: 'संसार में ऐसा कोई कठिन कार्य नहीं जो आपके संकल्प और प्रयास से पूरा न हो सके।',
    meaningEn: 'No task in the world is too difficult for your resolve and steady effort.',
    outcome: 'uttam',
    outcomeLabelHi: 'अति शुभ · कठिन कार्य भी सफल होगा',
    outcomeLabelEn: 'Highly Favorable · Triumph Over Odds',
    verdict: {
      titleHi: 'श्री राम शलाका · आत्मशक्ति व सिद्धि चौपाई',
      titleEn: 'Shri Ram Shalaka · Unstoppable Resolve',
      tone: 'good', goodPct: 91,
      lifeStoryHi: 'जाम्वंत जी द्वारा हनुमान जी को उनकी असीम शक्ति स्मरण कराने की चौपाई—आपमें पूर्ण क्षमता है, बस पहल करें।',
      lifeStoryEn: 'Jambavan reminding Hanuman of his limitless power—you already hold the capability; step forward.',
      goodHi: 'बड़े लक्ष्य की सिद्धि, आत्मविश्वास में उछाल और मित्रों का साथ।',
      goodEn: 'Accomplishing big goals, surging confidence, and loyal allies.',
      badHi: 'आलस्य या स्वयं को कम आँकने से अवसर न गँवाएँ।',
      badEn: 'Do not underestimate your own readiness.',
      laymanRemedyHi: 'टालमटोल छोड़कर आज ही मुख्य कार्य की शुरुआत करें।',
      laymanRemedyEn: 'Drop procrastination and take decisive action today.',
      lalKitabAnalysisHi: 'सूर्य-मंगल की प्रबल ऊर्जा साथ है।',
      lalKitabAnalysisEn: 'Supported by vibrant Sun-Mars momentum.',
      lalKitabRemedyHi: 'प्रातः सूर्य नमस्कार करें और ताँबे के पात्र से जल पिएँ।',
      lalKitabRemedyEn: 'Greet the morning sun and drink water from a copper vessel.',
    },
  },
  {
    index: 4,
    chaupaiHi: 'होइहि सोइ जो राम रचि राखा। को करि तर्क बढ़ावै साखा॥',
    meaningHi: 'अभी परिणाम ईश्वर और समय पर छोड़ें; अनावश्यक तर्क या जल्दबाज़ी करने के बजाय शांत धैर्य रखें।',
    meaningEn: 'Trust divine timing right now; avoid forcing outcomes or endless over-analysis.',
    outcome: 'savdhan',
    outcomeLabelHi: 'धैर्य व प्रतीक्षा · उचित समय की राह देखें',
    outcomeLabelEn: 'Patience Advised · Wait for Right Timing',
    verdict: {
      titleHi: 'श्री राम शलाका · धैर्य व समर्पण चौपाई',
      titleEn: 'Shri Ram Shalaka · Surrender & Patience',
      tone: 'caution', goodPct: 58,
      lifeStoryHi: 'इस समय जबरन दबाव डालने से लाभ नहीं होगा; शांत रहकर परिस्थिति को पकने दें, जो होगा वह दीर्घकाल में आपके हित में ही होगा।',
      lifeStoryEn: 'Forcing the issue now creates friction; let events mature calmly—divine timing is protecting your long-term good.',
      goodHi: 'व्यर्थ तनाव से बचाव और अनुचित सौदे से सुरक्षा।',
      goodEn: 'Protects you from rushed mistakes and wasted stress.',
      badHi: 'तुरंत परिणाम की ज़िद से मानसिक अशांति हो सकती है।',
      badEn: 'Demanding instant answers brings avoidable frustration.',
      laymanRemedyHi: 'बड़ा निर्णय कुछ दिन टालें, शांत रहें और अपनी तैयारी मजबूत रखें।',
      laymanRemedyEn: 'Pause major commitments briefly and focus on quiet preparation.',
      lalKitabAnalysisHi: 'शनि धैर्य की परीक्षा ले रहा है—शांत रहने से वही शनि रक्षा करेगा।',
      lalKitabAnalysisEn: 'Saturn tests patience here; composure turns delay into protection.',
      lalKitabRemedyHi: 'शनिवार को पीपल के नीचे दीपक जलाएँ और मौन प्रार्थना करें।',
      lalKitabRemedyEn: 'Light a lamp under a Peepal tree Saturday evening with calm gratitude.',
    },
  },
  {
    index: 5,
    chaupaiHi: 'मुद मंगलमय संत समाजू। जो जग जंगम तीरथराजू॥',
    meaningHi: 'सत्संग, अच्छे लोगों के सहयोग और नेक मार्ग से आपका कार्य आनंदपूर्वक सफल होगा।',
    meaningEn: 'Through good company, wise mentors, and ethical choices, joyful success arrives.',
    outcome: 'shubh',
    outcomeLabelHi: 'शुभ · श्रेष्ठ सहयोग से सिद्धि',
    outcomeLabelEn: 'Favorable · Succeeds via Good Company',
    verdict: {
      titleHi: 'श्री राम शलाका · सत्संग व मंगल चौपाई',
      titleEn: 'Shri Ram Shalaka · Auspicious Fellowship',
      tone: 'good', goodPct: 87,
      lifeStoryHi: 'अच्छे मित्रों, वरिष्ठों या अनुभवी सहयोगियों के साथ मिलकर किया गया कार्य निश्चित रूप से मंगलमय परिणाम देगा।',
      lifeStoryEn: 'Collaborating with ethical, wise allies brings smooth, joyful fulfillment.',
      goodHi: 'सम्मान, मधुर संबंध, टीम-सहयोग और पारिवारिक प्रसन्नता।',
      goodEn: 'Warm alliances, shared triumph, and harmonious surroundings.',
      badHi: 'नकारात्मक या स्वार्थी संगति से दूरी बनाए रखें।',
      badEn: 'Steer clear of cynical or self-serving advisors.',
      laymanRemedyHi: 'अकेले संघर्ष करने के बजाय विश्वसनीय सहयोगियों को साथ लें।',
      laymanRemedyEn: 'Invite trustworthy collaborators rather than working in isolation.',
      lalKitabAnalysisHi: 'गुरु व शुक्र की सात्विक युति शुभ वातावरण बनाती है।',
      lalKitabAnalysisEn: 'Jupiter-Venus harmony blesses partnerships and goodwill.',
      lalKitabRemedyHi: 'बड़ों का आशीर्वाद लें और घर में सात्विक भोजन/प्रसाद बाँटें।',
      lalKitabRemedyEn: 'Seek elders’ blessings and share pure sattvic food with family.',
    },
  },
  {
    index: 6,
    chaupaiHi: 'गरल सुधा रिपु करहिं मिताई। गोपद सिंधु अनल सितलाई॥',
    meaningHi: 'प्रतिकूल परिस्थितियाँ भी अनुकूल हो जाएँगी; विरोधी मित्र बनेंगे और कठिन बाधा सरल होगी।',
    meaningEn: 'Adversity turns into nectar; rivals soften into allies and huge hurdles shrink.',
    outcome: 'uttam',
    outcomeLabelHi: 'उत्तम · विपरीत परिस्थिति अनुकूल होगी',
    outcomeLabelEn: 'Very Auspicious · Adversity Turns Favorable',
    verdict: {
      titleHi: 'श्री राम शलाका · संकट-मोचन चमत्कारी चौपाई',
      titleEn: 'Shri Ram Shalaka · Turning Obstacles to Grace',
      tone: 'good', goodPct: 90,
      lifeStoryHi: 'भले ही अभी परिस्थिति कठिन लग रही हो, पर शीघ्र ही हवा का रुख आपके पक्ष में बदलेगा और अवरोध स्वयं मार्ग देंगे।',
      lifeStoryEn: 'Even if the situation looks tough right now, the tide is turning swiftly in your favor.',
      goodHi: 'शत्रु-शांति, कर्ज/विवाद से राहत और अप्रत्याशित समाधान।',
      goodEn: 'Resolution of disputes, relief from pressure, and unexpected breakthroughs.',
      badHi: 'कठिन दौर देखकर बीच में हिम्मत न हारें।',
      badEn: 'Do not quit right before the breakthrough arrives.',
      laymanRemedyHi: 'विरोधियों के प्रति भी शांत व सभ्य व्यवहार रखें—परिस्थिति स्वयं सुधरेगी।',
      laymanRemedyEn: 'Stay dignified even toward critics—circumstances are softening naturally.',
      lalKitabAnalysisHi: 'कष्टकारी ग्रह भी नेक होकर सहायता करने की अवस्था में आ रहे हैं।',
      lalKitabAnalysisEn: 'Challenging planetary currents are pivoting toward supportive relief.',
      lalKitabRemedyHi: 'संध्या समय हनुमान जी या दुर्गा माँ के समक्ष घी का दीपक जलाएँ।',
      lalKitabRemedyEn: 'Light a ghee lamp at dusk with calm faith and gratitude.',
    },
  },
  {
    index: 7,
    chaupaiHi: 'बरुन कुबेर सुरेस समीरा। रन सन्मुख धरि काहुँ न धीरा॥',
    meaningHi: 'इस कार्य में अभी बाधा या जोखिम अधिक है—बिना पूर्ण तैयारी के आगे बढ़ना उचित नहीं।',
    meaningEn: 'High resistance or risk surrounds this step right now—pause and reconsider carefully.',
    outcome: 'savdhan',
    outcomeLabelHi: 'सावधानी · अभी जोखिम या जल्दबाज़ी टालें',
    outcomeLabelEn: 'Caution · Avoid Risky Moves Now',
    verdict: {
      titleHi: 'श्री राम शलाका · सावधानी व रक्षा चौपाई',
      titleEn: 'Shri Ram Shalaka · Protective Caution',
      tone: 'caution', goodPct: 48,
      lifeStoryHi: 'यह चौपाई चेतावनी देती है कि वर्तमान मार्ग में अप्रत्याशित प्रतिरोध है। बेहतर रणनीति बनाए बिना बड़ा निवेश या विवाद न मोल लें।',
      lifeStoryEn: 'This verse signals strong headwinds—protect your resources and revise your strategy before proceeding.',
      goodHi: 'समय रहते सावधानी मिलने से बड़े नुकसान से बचाव हो जाता है।',
      goodEn: 'Early warning protects your money, peace, and reputation.',
      badHi: 'जल्दबाज़ी, ज़िद या अधूरी जानकारी से हानि संभव है।',
      badEn: 'Stubbornly forcing this path right now invites avoidable loss.',
      laymanRemedyHi: 'योजना की दोबारा समीक्षा करें, वैकल्पिक मार्ग खोजें और प्रतीक्षा करें।',
      laymanRemedyEn: 'Re-evaluate assumptions, build a Plan B, and wait for calmer conditions.',
      lalKitabAnalysisHi: 'राहु-मंगल के आवेग से बचना ही आज का सबसे बड़ा उपाय है।',
      lalKitabAnalysisEn: 'Restraining Rahu-Mars impulsiveness is the wisest safeguard.',
      lalKitabRemedyHi: 'मंगलवार/शनिवार को जरूरतमंद को अन्न दान करें और मौन संयम रखें।',
      lalKitabRemedyEn: 'Offer food charity on Tuesday/Saturday and avoid impulsive commitments.',
    },
  },
  {
    index: 8,
    chaupaiHi: 'सुफल मनोरथ होहुँ तुम्हारे। रामु लखनु सुनि भए सुखारे॥',
    meaningHi: 'आपका संकल्प पवित्र है और श्री राम की कृपा से आपका मनोरथ अवश्य सफल होगा।',
    meaningEn: 'Your intention is blessed and your endeavor will bear sweet, joyful fruit.',
    outcome: 'uttam',
    outcomeLabelHi: 'अति उत्तम · मनोरथ पूर्ण रूप से सफल',
    outcomeLabelEn: 'Most Auspicious · Fruitful Outcome',
    verdict: {
      titleHi: 'श्री राम शलाका · सुफल मनोरथ चौपाई',
      titleEn: 'Shri Ram Shalaka · Blessed Fulfillment',
      tone: 'good', goodPct: 94,
      lifeStoryHi: 'विश्वामित्र व जनकपुर प्रसंग की यह मंगलमयी चौपाई पूर्ण सफलता, संतोष और शुभ समाचार का स्पष्ट संदेश देती है।',
      lifeStoryEn: 'A deeply auspicious verse signaling full accomplishment, family delight, and lasting satisfaction.',
      goodHi: 'मनचाहा परिणाम, शुभ मांगलिक कार्य और सम्मान की वृद्धि।',
      goodEn: 'Desired success, joyful celebrations, and rising goodwill.',
      badHi: 'सफलता के बाद भी विनम्रता और धन्यवाद भाव बनाए रखें।',
      badEn: 'Stay grounded and thankful once success arrives.',
      laymanRemedyHi: 'शुभ संकल्प के साथ आगे बढ़ें और सफलता का एक अंश सेवा में लगाएँ।',
      laymanRemedyEn: 'Move forward confidently and dedicate a small portion of success to charity.',
      lalKitabAnalysisHi: 'सूर्य, गुरु व चन्द्र तीनों का शुभ समर्थन प्राप्त है।',
      lalKitabAnalysisEn: 'Strong harmonious backing of Sun, Jupiter, and Moon.',
      lalKitabRemedyHi: 'भगवान श्री राम को तुलसी दल व मीठा प्रसाद अर्पित करें।',
      lalKitabRemedyEn: 'Offer Tulsi leaf and a simple sweet prasad in gratitude.',
    },
  },
];

// Authentic 15x15 (225-cell) Devanagari grid where every 9th step cycles through the 9 Chaupais
const SHALAKA_SYLLABLES = [
  'सु', 'प्र', 'उ', 'क', 'हो', 'मु', 'ग', 'ब', 'सु',
  'नु', 'बि', 'घ', 'व', 'इ', 'द', 'र', 'रु', 'फ',
  'सि', 'सि', 'र', 'न', 'हि', 'मं', 'ल', 'न', 'ल',
  'य', 'न', 'हिं', 'सो', 'सो', 'ग', 'सु', 'कु', 'म',
  'स', 'ग', 'बि', 'का', 'इ', 'ल', 'धा', 'बे', 'नो',
  'त्य', 'र', 'म', 'ज', 'जो', 'म', 'रि', 'र', 'र',
  'अ', 'की', 'ल', 'क', 'रा', 'य', 'पु', 'सु', 'थ',
  'सी', 'जे', 'बि', 'ठि', 'म', 'सं', 'क', 'रे', 'हो',
  'स', 'स', 'लो', 'न', 'र', 'त', 'र', 'स', 'हुँ',
  'ह', 'ब', 'च', 'ज', 'चि', 'स', 'हिं', 'स', 'तु',
  'मा', 'का', 'न', 'ग', 'रा', 'मा', 'मि', 'मी', 'म्हा',
  'री', 'जा', 'ही', 'मा', 'खा', 'जू', 'ता', 'रा', 'रे',
  'पू', 'हृ', 'के', 'हीं', 'को', 'जो', 'ई', 'र', 'रा',
  'जि', 'द', 'मि', 'जो', 'क', 'ज', 'गो', 'न', 'मु',
  'हि', 'यँ', 'ट', 'न', 'रि', 'ग', 'प', 'स', 'ल',
  'म', 'रा', 'हिं', 'हिं', 'त', 'जं', 'द', 'न्मु', 'ख',
  'न', 'खि', 'दो', 'हो', 'र्क', 'ग', 'सिं', 'ख', 'नु',
  'का', 'को', 'ष', 'इ', 'ब', 'म', 'धु', 'ध', 'सु',
  'म', 'स', 'दु', 'ता', 'ढ़ा', 'ती', 'अ', 'रि', 'नि',
  'ना', 'ल', 'ख', 'त', 'वै', 'र', 'न', 'का', 'भ',
  'तु', 'पु', 'भ', 'तु', 'सा', 'थ', 'ल', 'हुँ', 'ए',
  'म्हा', 'र', 'व', 'म्ह', 'खा', 'रा', 'सि', 'न', 'सु',
  'री', 'रा', 'र', 'पा', 'रा', 'जू', 'त', 'धी', 'खा',
  'श्री', 'जा', 'ज', 'हीं', 'म', 'श्री', 'ला', 'रा', 'रे',
  'राम', 'राम', 'नी', 'राम', 'राम', 'राम', 'ई', 'राम', 'राम',
];

export const RAM_SHALAKA_GRID: { index: number; akshara: string; chaupaiIndex: number }[] =
  Array.from({ length: 225 }, (_, i) => ({
    index: i,
    akshara: SHALAKA_SYLLABLES[i % SHALAKA_SYLLABLES.length],
    chaupaiIndex: i % 9,
  }));
