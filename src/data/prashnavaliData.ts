export type PrashnaTone = 'ati-shubh' | 'shubh' | 'madhyam' | 'dhairya';

export interface RamShalakaChaupai {
  id: number;
  chaupaiDevanagari: string;
  chaupaiTranslit: string;
  kandaHi: string;
  kandaEn: string;
  tone: PrashnaTone;
  toneLabelHi: string;
  toneLabelEn: string;
  meaningHi: string;
  meaningEn: string;
  guidanceHi: string;
  guidanceEn: string;
  /** Exactly 25 Devanagari aksharas so 9 × 25 = 225 cells in the 15×15 Shalaka grid */
  aksharas25: string[];
}

export const RAM_SHALAKA_CHAUPAIS: RamShalakaChaupai[] = [
  {
    id: 0,
    chaupaiDevanagari: 'सुनु सिय सत्य असीस हमारी। पूजिहि मन कामना तुम्हारी॥',
    chaupaiTranslit: 'Sunu siya satya aseesa hamaari. Poojihi man kaamana tumhaari.',
    kandaHi: 'बालकाण्ड (गौरी आशीर्वाद)',
    kandaEn: 'Balakanda (Devi Parvati Blessing)',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · मनोकामना सिद्धि',
    toneLabelEn: 'Highly Auspicious · Fulfillment',
    meaningHi: 'हे सीते, हमारा सत्य आशीर्वाद सुनो — तुम्हारे मन की पवित्र कामना अवश्य पूर्ण होगी।',
    meaningEn: 'Hear our true blessing: the sincere wish of your heart shall be fulfilled.',
    guidanceHi: 'निःसंदेह यह कार्य शुभ है। पूर्ण श्रद्धा, सत्यनिष्ठा और शांत मन से आगे बढ़ें; सफलता और शुभ समाचार की प्रबल संभावना है।',
    guidanceEn: 'Move forward with quiet confidence and pure intent. Circumstances are deeply supportive of a positive outcome.',
    aksharas25: ['सु', 'नु', 'सि', 'य', 'स', 'त्य', 'अ', 'सी', 'स', 'ह', 'मा', 'री', 'पू', 'जि', 'हि', 'म', 'न', 'का', 'म', 'ना', 'तु', 'म्हा', 'री', 'श्री', 'राम'],
  },
  {
    id: 1,
    chaupaiDevanagari: 'प्रबिसि नगर कीजे सब काजा। हृदयँ राखि कोसलपुर राजा॥',
    chaupaiTranslit: 'Prabisi nagar keeje sab kaaja. Hridayan raakhi Kosalpur raaja.',
    kandaHi: 'सुन्दरकाण्ड',
    kandaEn: 'Sundarkanda',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · कार्यसिद्धि',
    toneLabelEn: 'Highly Auspicious · Success',
    meaningHi: 'अयोध्यापति श्रीराम को हृदय में धारण करके नगर में प्रवेश करो और सभी कार्य आरंभ करो — सब सिद्ध होंगे।',
    meaningEn: 'Holding the Lord of Ayodhya in your heart, enter and execute every task with success.',
    guidanceHi: 'यात्रा, नयी शुरुआत, व्यवसाय या महत्वपूर्ण निर्णय के लिए यह अत्यंत श्रेष्ठ संकेत है। ईश्वर स्मरण के साथ कार्य प्रारंभ करें।',
    guidanceEn: 'An ideal signal for new ventures, travel, or major decisions. Begin with calm focus and steady discipline.',
    aksharas25: ['प्र', 'बि', 'सि', 'न', 'ग', 'र', 'की', 'जे', 'स', 'ब', 'का', 'जा', 'हृ', 'द', 'यँ', 'रा', 'खि', 'को', 'स', 'ल', 'पु', 'र', 'रा', 'जा', 'ॐ'],
  },
  {
    id: 2,
    chaupaiDevanagari: 'उघरहिं बिमल बिलोचन ही के। मिटहिं दोष दुख भव रजनी के॥',
    chaupaiTranslit: 'Ugharahin bimal bilochan hee ke. Mitahin dosh dukh bhav rajani ke.',
    kandaHi: 'बालकाण्ड',
    kandaEn: 'Balakanda',
    tone: 'shubh',
    toneLabelHi: 'शुभ · भ्रम निवारण व स्पष्टता',
    toneLabelEn: 'Auspicious · Clarity & Relief',
    meaningHi: 'सत्संग और कृपा से हृदय के निर्मल नेत्र खुल जाते हैं तथा अज्ञान रूपी रात्रि के दोष और दुःख मिट जाते हैं।',
    meaningEn: 'Inner vision clears, and confusion or lingering worries dissolve like darkness before dawn.',
    guidanceHi: 'जिस उलझन में आप समाधान खोज रहे हैं, उसमें शीघ्र स्पष्टता मिलेगी। अनुभवी व्यक्ति या गुरु के परामर्श से लाभ होगा।',
    guidanceEn: 'Mental fog and delays will clear soon. Seeking wise counsel or careful review will unlock the path forward.',
    aksharas25: ['उ', 'घ', 'र', 'हिं', 'बि', 'म', 'ल', 'बि', 'लो', 'च', 'न', 'ही', 'के', 'मि', 'ट', 'हिं', 'दो', 'ष', 'दु', 'ख', 'भ', 'व', 'र', 'ज', 'नी'],
  },
  {
    id: 3,
    chaupaiDevanagari: 'बरुन कुबेर सुरेस समीरा। रन सन्मुख धरि काहुँ न धीरा॥',
    chaupaiTranslit: 'Barun Kuber Sures Sameera. Ran sanmukh dhari kaahun na dheera.',
    kandaHi: 'लंकाकाण्ड',
    kandaEn: 'Lankakanda',
    tone: 'madhyam',
    toneLabelHi: 'सावधानी · संघर्ष व धैर्य अपेक्षित',
    toneLabelEn: 'Caution · Patience Required',
    meaningHi: 'वरुण, कुबेर, इंद्र और पवन आदि भी उस महासमर में धैर्य नहीं रख सके — परिस्थिति चुनौतीपूर्ण है।',
    meaningEn: 'Even mighty forces hesitate before fierce resistance — this situation demands caution and strategy.',
    guidanceHi: 'अभी जल्दबाज़ी, विवाद या जोखिम भरा कदम टालना श्रेष्ठ है। तैयारी पक्की करें, शांत रहें और सही समय की प्रतीक्षा करें।',
    guidanceEn: 'Avoid impulsive action, confrontation, or high risk right now. Strengthen your preparation and wait for a calmer window.',
    aksharas25: ['ब', 'रु', 'न', 'कु', 'बे', 'र', 'सु', 'रे', 'स', 'स', 'मी', 'रा', 'र', 'न', 'स', 'न्मु', 'ख', 'ध', 'रि', 'का', 'हुँ', 'न', 'धी', 'रा', 'जय'],
  },
  {
    id: 4,
    chaupaiDevanagari: 'सुफल मनोरथ होहुँ तुम्हारे। राम लखनु सुनि भए सुखारे॥',
    chaupaiTranslit: 'Sufal manorath hohun tumhaare. Ram Lakhanu suni bhae sukhaare.',
    kandaHi: 'बालकाण्ड',
    kandaEn: 'Balakanda',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · मनोरथ सिद्धि',
    toneLabelEn: 'Highly Auspicious · Fruitful',
    meaningHi: 'तुम्हारे मनोरथ सुफल हों — यह सुनकर श्रीराम और लक्ष्मण अत्यंत प्रसन्न हुए।',
    meaningEn: 'May your noble aspirations bear sweet fruit — hearing this brings joy and grace.',
    guidanceHi: 'परिवार, शिक्षा, सम्मान या दीर्घकालिक लक्ष्य से जुड़ा प्रश्न अत्यंत अनुकूल है। विनम्रता और परिश्रम से शुभ फल मिलेगा।',
    guidanceEn: 'Favorable for family harmony, study, career goals, and long-term plans. Consistent effort brings rewarding results.',
    aksharas25: ['सु', 'फ', 'ल', 'म', 'नो', 'र', 'थ', 'हो', 'हुँ', 'तु', 'म्हा', 'रे', 'रा', 'म', 'ल', 'ख', 'नु', 'सु', 'नि', 'भ', 'ए', 'सु', 'खा', 'रे', 'सत्'],
  },
  {
    id: 5,
    chaupaiDevanagari: 'होइहि सोइ जो राम रचि राखा। को करि तर्क बढ़ावै साखा॥',
    chaupaiTranslit: 'Hoihi soi jo Ram rachi raakha. Ko kari tark badhaavai saakha.',
    kandaHi: 'बालकाण्ड',
    kandaEn: 'Balakanda',
    tone: 'dhairya',
    toneLabelHi: 'धैर्य · ईश्वर-इच्छा व समर्पण',
    toneLabelEn: 'Patience · Trust Divine Timing',
    meaningHi: 'वही होगा जो श्रीराम ने रच रखा है; व्यर्थ तर्क-वितर्क से मन का विस्तार क्यों बढ़ाना।',
    meaningEn: 'What is ordained by higher wisdom shall unfold; excessive overthinking only scatters peace.',
    guidanceHi: 'परिणाम को लेकर अतिरिक्त चिंता छोड़ें। अपना कर्तव्य ईमानदारी से निभाएँ और समय के साथ स्वाभाविक रूप से निर्णय होने दें।',
    guidanceEn: 'Do your duty sincerely and let go of anxious over-analysis. Give this matter breathing room before forcing an answer.',
    aksharas25: ['हो', 'इ', 'हि', 'सो', 'इ', 'जो', 'रा', 'म', 'र', 'चि', 'रा', 'खा', 'को', 'क', 'रि', 'त', 'र्क', 'ब', 'ढ़ा', 'वै', 'सा', 'खा', 'हरि', 'ॐ', 'तत्'],
  },
  {
    id: 6,
    chaupaiDevanagari: 'मुद मंगलमय संत समाजू। जो जग जंगम तीरथराजू॥',
    chaupaiTranslit: 'Mud mangalmay sant samaaju. Jo jag jangam teerathraaju.',
    kandaHi: 'बालकाण्ड',
    kandaEn: 'Balakanda',
    tone: 'shubh',
    toneLabelHi: 'शुभ · सद्संग व मंगल योग',
    toneLabelEn: 'Auspicious · Harmony & Support',
    meaningHi: 'सज्जनों और संतों का समाज आनंद तथा मंगल से परिपूर्ण है, जो संसार में चलता-फिरता तीर्थराज है।',
    meaningEn: 'The company of the wise is filled with joy and auspiciousness, a living sanctuary in the world.',
    guidanceHi: 'सज्जनों, मित्रों या सहकर्मियों के सहयोग से कार्य सिद्ध होगा। साझेदारी, सेवा और सामूहिक प्रयास में सफलता का योग है।',
    guidanceEn: 'Support from trustworthy allies, mentors, or community brings success. Collaboration is strongly favored.',
    aksharas25: ['मु', 'द', 'मं', 'ग', 'ल', 'म', 'य', 'सं', 'त', 'स', 'मा', 'जू', 'जो', 'ज', 'ग', 'जं', 'ग', 'म', 'ती', 'र', 'थ', 'रा', 'जू', 'सिया', 'वर'],
  },
  {
    id: 7,
    chaupaiDevanagari: 'गरल सुधा रिपु करहिं मिताई। गोपद सिंधु अनल सितलाई॥',
    chaupaiTranslit: 'Garal sudha ripu karahin mitaai. Gopad sindhu anal sitlaai.',
    kandaHi: 'सुन्दरकाण्ड',
    kandaEn: 'Sundarkanda',
    tone: 'ati-shubh',
    toneLabelHi: 'अति शुभ · बाधा का अमृत में परिवर्तन',
    toneLabelEn: 'Highly Auspicious · Obstacles Turn Helpful',
    meaningHi: 'कृपा होने पर विष अमृत बन जाता है, शत्रु मित्र बन जाते हैं, समुद्र गाय के खुर के समान और अग्नि शीतल हो जाती है।',
    meaningEn: 'With grace, poison turns to nectar, adversaries become friends, and vast oceans become easy to cross.',
    guidanceHi: 'यदि कार्य कठिन प्रतीत हो रहा है, तब भी धैर्य व सद्भाव से विपरीत परिस्थितियाँ आपके पक्ष में बदल जाएँगी।',
    guidanceEn: 'Even difficult challenges or resistance will transform in your favor if approached with grace and steadiness.',
    aksharas25: ['ग', 'र', 'ल', 'सु', 'धा', 'रि', 'पु', 'क', 'र', 'हिं', 'मि', 'ता', 'ई', 'गो', 'प', 'द', 'सिं', 'धु', 'अ', 'न', 'ल', 'सि', 'त', 'ला', 'ई'],
  },
  {
    id: 8,
    chaupaiDevanagari: 'बिधि बस सुजन कुसंगत परहीं। फनि मनि सम निज गुन अनुसरहीं॥',
    chaupaiTranslit: 'Bidhi bas sujan kusangat paraheen. Phani mani sam nij gun anusaraheen.',
    kandaHi: 'बालकाण्ड',
    kandaEn: 'Balakanda',
    tone: 'madhyam',
    toneLabelHi: 'मध्यम · विवेक व सद्गुण की रक्षा',
    toneLabelEn: 'Moderate · Guard Integrity & Surroundings',
    meaningHi: 'सज्जन व्यक्ति यदि संयोगवश कठिन या प्रतिकूल परिवेश में भी पड़ जाए, तो सर्पमणि की भाँति अपने सद्गुण नहीं छोड़ता।',
    meaningEn: 'Even in unfavorable company or conditions, a wise person preserves inner integrity like a luminous jewel.',
    guidanceHi: 'आसपास के नकारात्मक प्रभाव या गलत सलाह से सावधान रहें। अपनी नैतिकता और स्पष्ट सिद्धांतों पर अडिग रहें; यही रक्षा करेगा।',
    guidanceEn: 'Be discerning about advice and environment right now. Staying anchored to your ethics protects your long-term peace.',
    aksharas25: ['बि', 'धि', 'ब', 'स', 'सु', 'ज', 'न', 'कु', 'सं', 'ग', 'त', 'प', 'र', 'हीं', 'फ', 'नि', 'म', 'नि', 'स', 'म', 'नि', 'ज', 'गु', 'न', 'धर्म्'],
  },
];

export interface RamShalakaCell {
  index: number; // 0..224
  row: number; // 0..14
  col: number; // 0..14
  akshara: string;
  chaupaiId: number; // index % 9
  syllableStep: number; // Math.floor(index / 9)
}

export function buildRamShalakaGrid(): RamShalakaCell[] {
  const cells: RamShalakaCell[] = [];
  for (let i = 0; i < 225; i++) {
    const chaupaiId = i % 9;
    const syllableStep = Math.floor(i / 9);
    const chaupai = RAM_SHALAKA_CHAUPAIS[chaupaiId];
    cells.push({
      index: i,
      row: Math.floor(i / 15),
      col: i % 15,
      akshara: chaupai.aksharas25[syllableStep] ?? 'राम',
      chaupaiId,
      syllableStep,
    });
  }
  return cells;
}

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
