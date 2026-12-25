export type PrashnaTone = 'ati-shubh' | 'shubh' | 'madhyam' | 'dhairya';

export interface HanumanPrashnaOutcome {
  id: number;
  titleHi: string;
  titleEn: string;
  tone: PrashnaTone;
  toneLabelHi: string;
  toneLabelEn: string;
  verseHi: string;
  guidanceHi: string;
  guidanceEn: string;
  remedyHi: string;
  remedyEn: string;
}

export const HANUMAN_PRASHNA_OUTCOMES: HanumanPrashnaOutcome[] = [
  {
    id: 1,
    titleHi: 'संकटमोचन विजय योग',
    titleEn: 'Triumph & Obstacle Removal',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · निश्चित सफलता',
    toneLabelEn: 'Highly Auspicious',
    verseHi: 'सब सुख लहै तुम्हारी सरना। तुम रच्छक काहू को डरना॥',
    guidanceHi: 'हनुमान जी की कृपा से भय और रुकावटें दूर होंगी। जिस कार्य का संकल्प लिया है वह शीघ्र पूर्ण होगा।',
    guidanceEn: 'Fear and delays dissolve quickly. Proceed firmly with your plan; decisive progress awaits.',
    remedyHi: 'मंगलवार या शनिवार को ११ बार हनुमान चालीसा या "ॐ हं हनुमते नमः" का जप करें।',
    remedyEn: 'Chant Hanuman Chalisa or "Om Ham Hanumate Namah" 11 times with calm focus.',
  },
  {
    id: 2,
    titleHi: 'पवनपुत्र तीव्र प्रगति',
    titleEn: 'Swift Movement & Breakthrough',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · त्वरित फल',
    toneLabelEn: 'Swift Success',
    verseHi: 'सुगम अगम सब काज तुम्हारे। राम काज करिबे को आतुर॥',
    guidanceHi: 'यात्रा, नौकरी, परीक्षा या व्यवसाय से जुड़ा प्रयास तेज़ी से आगे बढ़ेगा। आलस्य त्याग कर तुरंत कदम बढ़ाएँ।',
    guidanceEn: 'Career, exam, travel, or business efforts gain swift momentum. Act decisively without procrastination.',
    remedyHi: 'प्रातः सूर्य को अर्घ्य देकर गुड़-चने का प्रसाद बाँटें।',
    remedyEn: 'Offer morning water to Surya and share simple jaggery sweets.',
  },
  {
    id: 3,
    titleHi: 'बुद्धि-विवेक व सद्सलाह',
    titleEn: 'Wisdom & Right Counsel',
    tone: 'shubh',
    toneLabelHi: 'शुभ · विवेक से सिद्धि',
    toneLabelEn: 'Auspicious with Discernment',
    verseHi: 'बुद्धिहीन तनु जानिके, सुमिरौं पवन-कुमार। बल बुधि बिद्या देहु मोहिं॥',
    guidanceHi: 'कार्य सफल होगा, परंतु निर्णय भावनाओं के बजाय शांत बुद्धि और किसी विश्वसनीय मित्र/गुरु की सलाह से लें।',
    guidanceEn: 'Success comes through calm discernment rather than haste. Consult a trusted mentor before finalizing.',
    remedyHi: 'तुलसी दल पर राम नाम लिखकर मन शांत करें व संध्या आरती करें।',
    remedyEn: 'Spend 5 quiet minutes in evening prayer for clarity before signing or deciding.',
  },
  {
    id: 4,
    titleHi: 'धैर्य व मौन साधना',
    titleEn: 'Steady Patience & Protection',
    tone: 'dhairya',
    toneLabelHi: 'धैर्य · प्रतीक्षा कल्याणकारी',
    toneLabelEn: 'Patience Advised',
    verseHi: 'संकट कटै मिटै सब पीरा। जो सुमिरै हनुमत बलबीरा॥',
    guidanceHi: 'अभी परिस्थितियाँ परिपक्व हो रही हैं। कुछ दिन धैर्य रखें, अनावश्यक विवाद या क्रोध से दूर रहें — समय आपके पक्ष में बदलेगा।',
    guidanceEn: 'Conditions are still ripening. Hold back from reactive words or hasty switches; stability builds in a few days.',
    remedyHi: 'सुन्दरकाण्ड का एक अध्याय या बजरंग बाण का शांत पाठ करें।',
    remedyEn: 'Read a chapter of Sundarkanda or practice deep rhythmic breathing with Ram Naam.',
  },
  {
    id: 5,
    titleHi: 'संयमित कर्म व सावधानी',
    titleEn: 'Guard Against Distraction',
    tone: 'madhyam',
    toneLabelHi: 'मध्यम · सतर्क प्रयास',
    toneLabelEn: 'Moderate · Careful Steps',
    verseHi: 'अस कहि कीन्हि प्रनाम तहाँ ते। चलेउ हरषि हियँ धरि रघुनाथे॥',
    guidanceHi: 'कार्य में थोड़ा विलंब या सहयोगियों से मतभेद संभव है। अपनी योजनाएँ गोपनीय रखें और परिश्रम बढ़ाएँ।',
    guidanceEn: 'Minor delays or scattered focus are possible. Keep plans private, double-check details, and persist steadily.',
    remedyHi: 'चमेली के तेल का दीपक प्रज्वलित कर गरीबों को अन्न दान करें।',
    remedyEn: 'Light a serene lamp at dusk and practice an act of quiet charity.',
  },
  {
    id: 6,
    titleHi: 'रोग-भय निवारण व आरोग्य',
    titleEn: 'Vitality & Recovery',
    tone: 'shubh',
    toneLabelHi: 'शुभ · शक्ति व आरोग्य लाभ',
    toneLabelEn: 'Healing & Strength',
    verseHi: 'नासै रोग हरै सब पीरा। जपत निरंतर हनुमत बीरा॥',
    guidanceHi: 'स्वास्थ्य, मानसिक तनाव या पारिवारिक चिंता में सुधार के स्पष्ट संकेत हैं। अनुशासित दिनचर्या अपनाएँ।',
    guidanceEn: 'Positive indicators for health recovery, mental peace, and lifting heaviness. Prioritize rest and routine.',
    remedyHi: 'प्रातः प्राणायाम व संकटमोचन हनुमानाष्टक का पाठ करें।',
    remedyEn: 'Practice morning pranayama and recite Sankatmochan Hanumanashtak.',
  },
  {
    id: 7,
    titleHi: 'अतुलित पराक्रम व सम्मान',
    titleEn: 'Honor & Leadership',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · मान-सम्मान वृद्धि',
    toneLabelEn: 'Honor & Recognition',
    verseHi: 'अतुलितबलधामं हेमशैलाभदेहं दनुजवनकृशानुं ज्ञानिनामग्रगण्यम्॥',
    guidanceHi: 'नेतृत्व, सामाजिक प्रतिष्ठा और लंबित कार्य में सफलता का प्रबल योग है। विनम्र रहकर अपना पक्ष स्पष्ट रखें।',
    guidanceEn: 'Strong alignment for recognition, leadership, and resolving stalled responsibilities. Lead with humility.',
    remedyHi: 'बूंदी या लड्डू का भोग लगाकर "जय सियाराम" का संकीर्तन करें।',
    remedyEn: 'Offer gratitude and chant "Jai Siya Ram" 27 times before beginning.',
  },
];

export function resolveHanumanPrashna(num1to49: number): HanumanPrashnaOutcome {
  const safe = Math.max(1, Math.min(49, Math.round(num1to49)));
  return HANUMAN_PRASHNA_OUTCOMES[(safe - 1) % HANUMAN_PRASHNA_OUTCOMES.length];
}
