import type { ConsultationLensId } from '../lib/astrologerChatContext';

export interface CuratedPromptItem {
  id: string;
  category:
    | 'career'
    | 'finance'
    | 'marriage'
    | 'family'
    | 'health'
    | 'spiritual'
    | 'relocation'
    | 'education'
    | 'lalkitab';
  lens: ConsultationLensId;
  titleEn: string;
  titleHi: string;
  promptEn: string;
  promptHi: string;
}

export const PROMPT_LIBRARY_CATEGORIES: {
  id: CuratedPromptItem['category'];
  labelEn: string;
  labelHi: string;
}[] = [
  { id: 'lalkitab', labelEn: 'Lal Kitab', labelHi: 'लाल किताब' },
  { id: 'career', labelEn: 'Career', labelHi: 'करियर' },
  { id: 'finance', labelEn: 'Finance', labelHi: 'वित्त व धन' },
  { id: 'marriage', labelEn: 'Marriage', labelHi: 'विवाह' },
  { id: 'family', labelEn: 'Family', labelHi: 'परिवार' },
  { id: 'health', labelEn: 'Health', labelHi: 'स्वास्थ्य' },
  { id: 'spiritual', labelEn: 'Spiritual', labelHi: 'अध्यात्म' },
  { id: 'relocation', labelEn: 'Relocation', labelHi: 'विदेश / निवास' },
  { id: 'education', labelEn: 'Education', labelHi: 'शिक्षा' },
];

export const CURATED_ASTROLOGER_PROMPTS: CuratedPromptItem[] = [
  // Career (3)
  {
    id: 'car_1',
    category: 'career',
    lens: 'career',
    titleEn: 'Next Promotion or Role Shift Window',
    titleHi: 'पदोन्नति या नई नौकरी का श्रेष्ठ समय',
    promptEn:
      'Based on my 10th house, D10 Dashamsha, and current Antardasha, when is the strongest window for a promotion or job change in the next 12 months?',
    promptHi:
      'मेरे दशम भाव, D10 दशमांश और वर्तमान अन्तर्दशा के आधार पर अगले १२ महीनों में पदोन्नति या नौकरी बदलने का सबसे शुभ समय कौन-सा है?',
  },
  {
    id: 'car_2',
    category: 'career',
    lens: 'career',
    titleEn: 'Business vs. Salaried Leadership',
    titleHi: 'व्यापार बनाम नौकरी — क्या अधिक फलदायी है?',
    promptEn:
      'Does my chart favor independent business/consulting or senior salaried leadership? Explain using my 6th, 7th, 10th, and 11th lords.',
    promptHi:
      'मेरी कुंडली के अनुसार स्वतंत्र व्यापार अधिक लाभकारी है या उच्च पद की नौकरी? छठे, सप्तम, दशम और एकादश भाव के आधार पर बताएं।',
  },
  {
    id: 'car_3',
    category: 'career',
    lens: 'career',
    titleEn: 'Overcoming Workplace Friction',
    titleHi: 'कार्यस्थल पर तनाव व बाधा से बचाव',
    promptEn:
      'Why am I experiencing friction or delays at work right now, and what practical behavioral shifts plus Vedic Upaay will stabilize my 10th house?',
    promptHi:
      'वर्तमान में कार्यस्थल पर अवरोध या तनाव क्यों आ रहा है? दशम भाव को मजबूत करने हेतु व्यावहारिक बदलाव और वैदिक उपाय बताएं।',
  },

  // Finance (3)
  {
    id: 'fin_1',
    category: 'finance',
    lens: 'general',
    titleEn: 'Dhana Yoga & Savings Retention',
    titleHi: 'धन योग और बचत स्थिरता विश्लेषण',
    promptEn:
      'Analyze my 2nd, 5th, 9th, and 11th houses for wealth building. Where does money leak in my chart, and how can I retain more savings?',
    promptHi:
      'मेरे द्वितीय, पंचम, नवम और एकादश भाव से धन-संचय का विश्लेषण करें। धन कहाँ खर्च हो रहा है और बचत बढ़ाने के उपाय क्या हैं?',
  },
  {
    id: 'fin_2',
    category: 'finance',
    lens: 'dasha',
    titleEn: 'Safe Property or Long-Term Investment Timing',
    titleHi: 'संपत्ति या दीर्घकालिक निवेश का सही समय',
    promptEn:
      'Evaluate my 4th house and upcoming Dasha Sandhi: is the coming year supportive for real estate or major long-term investments, or should I stay liquid?',
    promptHi:
      'मेरे चतुर्थ भाव और आगामी दशा संधि के अनुसार क्या अगला वर्ष मकान/भूमि या बड़े निवेश के लिए अनुकूल है या सावधानी रखनी चाहिए?',
  },
  {
    id: 'fin_3',
    category: 'finance',
    lens: 'remedies',
    titleEn: 'Debt Reduction & Financial Discipline',
    titleHi: 'ऋण मुक्ति व आर्थिक अनुशासन',
    promptEn:
      'Check my 6th and 12th house balance for debt or unexpected expenses, and suggest a grounded financial habit paired with a gentle Vedic remedy.',
    promptHi:
      'मेरे छठे और द्वादश भाव के आधार पर अनावश्यक व्यय व ऋण-मुक्ति हेतु व्यावहारिक आदतें और सरल वैदिक उपाय बताएं।',
  },

  // Marriage (3)
  {
    id: 'mar_1',
    category: 'marriage',
    lens: 'marriage',
    titleEn: 'Navamsha (D9) Partnership Harmony',
    titleHi: 'नवांश (D9) और वैवाहिक सामंजस्य',
    promptEn:
      'Compare my 7th house in D1 with my D9 Navamsha and Venus/Jupiter dignity. What core habits strengthen trust and harmony in my marriage or partnership?',
    promptHi:
      'मेरी लग्न कुंडली (D1) के सप्तम भाव और नवांश (D9) के आधार पर वैवाहिक जीवन में मधुरता व विश्वास बढ़ाने के मुख्य सूत्र बताएं।',
  },
  {
    id: 'mar_2',
    category: 'marriage',
    lens: 'marriage',
    titleEn: 'Marriage or Commitment Timing',
    titleHi: 'विवाह या गंभीर संबंध के अनुकूल योग',
    promptEn:
      'Which upcoming Antardasha and Jupiter/Saturn transit periods activate my 7th house for marriage or major relationship milestones?',
    promptHi:
      'आने वाले समय में कौन-सी अन्तर्दशा और गुरु/शनि का गोचर मेरे सप्तम भाव को विवाह या संबंधों के लिए सक्रिय कर रहा है?',
  },
  {
    id: 'mar_3',
    category: 'marriage',
    lens: 'marriage',
    titleEn: 'Cooling Communication Friction',
    titleHi: 'जीवनसाथी के साथ संवाद सुधार उपाय',
    promptEn:
      'If Mars, Rahu, or Saturn influence my 2nd/7th houses, what communication pitfalls should I avoid during arguments and what calming Upaay helps most?',
    promptHi:
      'मेरे द्वितीय या सप्तम भाव पर मंगल, राहु या शनि के प्रभाव से संवाद में किस बात की सावधानी रखूं और शांति का श्रेष्ठ उपाय क्या है?',
  },

  // Family (3)
  {
    id: 'fam_1',
    category: 'family',
    lens: 'general',
    titleEn: 'Home Peace & 4th House Comfort',
    titleHi: 'गृह-शांति और पारिवारिक सुख',
    promptEn:
      'Read my 4th house and Moon strength to explain the emotional atmosphere at home and practical rituals to keep family warmth steady.',
    promptHi:
      'मेरे चतुर्थ भाव और चन्द्र बल के आधार पर घर के वातावरण और पारिवारिक सुख-शांति के लिए सरल नियम बताएं।',
  },
  {
    id: 'fam_2',
    category: 'family',
    lens: 'general',
    titleEn: 'Children, Creativity & 5th House Guidance',
    titleHi: 'संतान सुख व पंचम भाव मार्गदर्शन',
    promptEn:
      'What does my 5th house and Jupiter placement show about children, mentoring, and creative fulfillment in this Mahadasha?',
    promptHi:
      'इस महादशा में मेरा पंचम भाव और बृहस्पति संतान, सृजनशीलता और पारिवारिक प्रसन्नता के बारे में क्या संकेत दे रहे हैं?',
  },
  {
    id: 'fam_3',
    category: 'family',
    lens: 'remedies',
    titleEn: 'Supporting Parents & Elder Health',
    titleHi: 'माता-पिता का स्वास्थ्य व सेवा भाव',
    promptEn:
      'Looking at my Sun, Moon, 4th and 9th houses, are there upcoming transit periods where my parents or elders need extra care and attention?',
    promptHi:
      'सूर्य, चन्द्र, चतुर्थ और नवम भाव के अनुसार क्या आने वाले गोचर में माता-पिता के स्वास्थ्य के प्रति विशेष ध्यान देने की आवश्यकता है?',
  },

  // Health (3)
  {
    id: 'hlth_1',
    category: 'health',
    lens: 'health',
    titleEn: 'Constitutional Sensitivities & Preventive Care',
    titleHi: 'शारीरिक प्रकृति व सावधानी योग्य अंग',
    promptEn:
      'From my Lagna, 6th house, and weak planets in Shadbala, what lifestyle rhythms, sleep habits, and preventive health routines suit me best?',
    promptHi:
      'मेरे लग्न, छठे भाव और कमजोर ग्रहों के आधार पर मेरी दिनचर्या, निद्रा और स्वास्थ्य संरक्षण के लिए कौन-सी सावधानियाँ श्रेष्ठ हैं?',
  },
  {
    id: 'hlth_2',
    category: 'health',
    lens: 'health',
    titleEn: 'Mental Stress & Lunar Calm',
    titleHi: 'मानसिक शांति और तनाव प्रबंधन',
    promptEn:
      'Analyze my Moon, Mercury, and current Pratyantardasha for mental fatigue or overthinking, and suggest a simple daily Pranayama or mantra routine.',
    promptHi:
      'मेरे चन्द्र, बुध और वर्तमान प्रत्यन्तर्दशा से मानसिक थकान या चिंता के कारण समझें और शांत मन के लिए सरल प्राणायाम व मंत्र बताएं।',
  },
  {
    id: 'hlth_3',
    category: 'health',
    lens: 'health',
    titleEn: 'Energy & Stamina During Dasha Transitions',
    titleHi: 'दशा संधि के समय ऊर्जा व संतुलन',
    promptEn:
      'During my next Dasha Sandhi transition, how might my physical vitality fluctuate and what gentle Sattvic food and routine adjustments help?',
    promptHi:
      'मेरी आगामी दशा संधि के दौरान शारीरिक ऊर्जा पर क्या प्रभाव पड़ सकता है और कौन-से सात्विक आहार व नियम सहायक होंगे?',
  },

  // Spiritual (3)
  {
    id: 'spi_1',
    category: 'spiritual',
    lens: 'remedies',
    titleEn: 'Ishta Devata & Personal Daily Sadhana',
    titleHi: 'इष्ट देव और दैनिक साधना पद्धति',
    promptEn:
      'Identify my Ishta Devata and 9th/12th house spiritual inclinations, and give a concise 10-minute morning Sadhana tailored to my chart.',
    promptHi:
      'मेरी कुंडली से मेरे इष्ट देव और नवम/द्वादश भाव की आध्यात्मिक दिशा बताएं तथा १० मिनट की सरल प्रातःकालीन साधना सुझाएं।',
  },
  {
    id: 'spi_2',
    category: 'spiritual',
    lens: 'remedies',
    titleEn: 'Karmic Lesson of My Current Mahadasha',
    titleHi: 'वर्तमान महादशा का आध्यात्मिक और कर्मिक पाठ',
    promptEn:
      'Beyond material ups and downs, what deeper karmic maturity is my active Mahadasha–Antardasha trying to cultivate in me?',
    promptHi:
      'भौतिक उतार-चढ़ाव से परे, मेरी वर्तमान महादशा–अन्तर्दशा मुझे कौन-सा गहरा कर्मिक और आत्मिक पाठ सिखा रही है?',
  },
  {
    id: 'spi_3',
    category: 'spiritual',
    lens: 'remedies',
    titleEn: 'Best Charity (Daan) & Seva for My Chart',
    titleHi: 'मेरी कुंडली के अनुसार श्रेष्ठ दान और सेवा',
    promptEn:
      'Which planets in my chart benefit most from Daan (charity) versus Mantra, and what ethical, non-superstitious weekly Seva fits me best?',
    promptHi:
      'मेरी कुंडली में किन ग्रहों के लिए दान और किनके लिए मंत्र-जप श्रेष्ठ है? कृपया सात्विक व व्यावहारिक साप्ताहिक सेवा सुझाएं।',
  },

  // Relocation (3)
  {
    id: 'rel_1',
    category: 'relocation',
    lens: 'general',
    titleEn: 'Foreign Settlement or Long-Distance Travel',
    titleHi: 'विदेश यात्रा या दूर स्थान पर बसने के योग',
    promptEn:
      'Examine my 4th, 9th, and 12th houses plus Rahu/Ketu axis: do I have strong foreign travel or relocation yogas, and when do they activate?',
    promptHi:
      'मेरे चतुर्थ, नवम, द्वादश भाव और राहु-केतु के आधार पर विदेश यात्रा या स्थान परिवर्तन के योग कब और कितने प्रबल हैं?',
  },
  {
    id: 'rel_2',
    category: 'relocation',
    lens: 'dasha',
    titleEn: 'Prosperity Away from Birthplace',
    titleHi: 'जन्मस्थान से दूर सफलता का विश्लेषण',
    promptEn:
      'Does my chart flourish more near my birthplace or in a distant city/abroad? Explain clearly with directional and planetary reasoning.',
    promptHi:
      'क्या मेरी उन्नति जन्मस्थान के पास अधिक है या दूर शहर/विदेश में? ग्रह स्थिति और दिशा के आधार पर स्पष्ट मार्गदर्शन दें।',
  },
  {
    id: 'rel_3',
    category: 'relocation',
    lens: 'career',
    titleEn: 'Best Direction for Work & Study Desk',
    titleHi: 'कार्य व निवास के लिए अनुकूल दिशा',
    promptEn:
      'Based on my Lagna lord and strongest benefic planet, which compass directions and work environments naturally support my clarity and focus?',
    promptHi:
      'मेरे लग्नेश और सबसे शुभ ग्रह के आधार पर कौन-सी दिशा और कार्य-वातावरण मेरी एकाग्रता व सफलता को बढ़ाता है?',
  },

  // Education (3)
  {
    id: 'edu_1',
    category: 'education',
    lens: 'career',
    titleEn: 'Ideal Skill & Higher Study Track',
    titleHi: 'उच्च शिक्षा व नए कौशल का सर्वोत्तम क्षेत्र',
    promptEn:
      'Check my Mercury, Jupiter, 4th, 5th, and 9th houses: which new skills, certifications, or fields of study will give the highest long-term return?',
    promptHi:
      'मेरे बुध, गुरु, चतुर्थ, पंचम और नवम भाव के अनुसार कौन-सा नया कौशल या उच्च शिक्षा दीर्घकाल में सबसे अधिक लाभ देगी?',
  },
  {
    id: 'edu_2',
    category: 'education',
    lens: 'dasha',
    titleEn: 'Competitive Exam & Interview Focus',
    titleHi: 'प्रतियोगी परीक्षा और साक्षात्कार सफलता',
    promptEn:
      'How do my 6th house and current transit support competitive exams or interviews this quarter, and how should I structure preparation?',
    promptHi:
      'इस तिमाही में मेरा छठा भाव और गोचर प्रतियोगी परीक्षा या इंटरव्यू के लिए कैसा है? सफलता हेतु रणनीति व एकाग्रता उपाय बताएं।',
  },
  {
    id: 'edu_3',
    category: 'education',
    lens: 'remedies',
    titleEn: 'Sharpening Concentration & Memory',
    titleHi: 'एकाग्रता और स्मरण शक्ति बढ़ाने के उपाय',
    promptEn:
      'What planetary factors influence my focus and study rhythm, and what simple Mercury/Saraswati habits improve deep concentration?',
    promptHi:
      'मेरी एकाग्रता और अध्ययन-लय पर किन ग्रहों का प्रभाव है? बुध व स्मरण शक्ति को प्रबल करने की सरल दैनिक आदतें बताएं।',
  },

  // Lal Kitab (8)
  {
    id: 'lk_1',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'Running Year Lal Kitab Varshaphal Shifts',
    titleHi: 'वर्तमान आयु का लाल किताब वर्षफल विश्लेषण',
    promptEn:
      'Explain my current running-age Lal Kitab Varshaphal house shifts in simple layman words — which planets turned supportive this year, which need care, and my top annual Upaay.',
    promptHi:
      'मेरी वर्तमान आयु के लाल किताब वर्षफल भाव-परिवर्तन को सरल शब्दों में बताएं — इस वर्ष कौन-से ग्रह शुभ हैं, किनमें सावधानी चाहिए और मुख्य वार्षिक उपाय क्या है?',
  },
  {
    id: 'lk_2',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'Karmic Rins (Pitra, Matri, Swayam, Stri)',
    titleHi: 'लाल किताब कर्मिक ऋण व निवारण विधि',
    promptEn:
      'Check which Lal Kitab Karmic Rins are active in my birth chart, how they appear in everyday life, and the exact family charity remedy to clear them gently.',
    promptHi:
      'मेरी कुंडली में कौन-से लाल किताब कर्मिक ऋण सक्रिय हैं, वे दैनिक जीवन में कैसे दिखते हैं और उन्हें शांत करने का सरल पारिवारिक उपाय क्या है?',
  },
  {
    id: 'lk_3',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'What Must I NEVER Donate (Nek Safety)',
    titleHi: 'किन वस्तुओं का दान कदापि नहीं करना चाहिए',
    promptEn:
      'Based on my Nek (strong) vs. Bad (afflicted) planets in Lal Kitab, tell me clearly which planetary items I should NEVER donate and which items I should never accept free.',
    promptHi:
      'लाल किताब अनुसार मेरे नेक और बद ग्रहों के आधार पर स्पष्ट बताएं कि मुझे किन वस्तुओं का दान कभी नहीं करना चाहिए और क्या मुफ़्त में नहीं लेना चाहिए?',
  },
  {
    id: 'lk_4',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'Best 43-Day Daytime Lal Kitab Upaay',
    titleHi: 'मेरे लिए सर्वश्रेष्ठ ४३-दिवसीय लाल किताब उपाय',
    promptEn:
      'Pick the single most impactful 43-day daytime Lal Kitab remedy for my chart right now, explaining step-by-step how to do it safely between sunrise and sunset.',
    promptHi:
      'अभी मेरी कुंडली के लिए सबसे प्रभावी एक ४३-दिवसीय दिन-कालीन लाल किताब उपाय बताएं और इसे सूर्योदय से सूर्यास्त के बीच करने की सरल विधि समझाएं।',
  },
  {
    id: 'lk_5',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'Sleeping Planets (Soya Hua Grah) Awakening',
    titleHi: 'सोए हुए ग्रहों को जगाने के लाल किताब उपाय',
    promptEn:
      'Are any key planets sleeping (Soya Hua Grah) in my Lal Kitab chart? Explain in plain language how to awaken them using their friendly activator planet.',
    promptHi:
      'क्या मेरी कुंडली में कोई प्रमुख ग्रह सोया हुआ (सुप्त) है? सरल भाषा में बताएं कि मित्र ग्रह के माध्यम से उसे कैसे जगाया जाए।',
  },
  {
    id: 'lk_6',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'Home Rooms & Household Objects Check',
    titleHi: 'घर के कमरों व वस्तुओं की लाल किताब जाँच',
    promptEn:
      'Give me a room-by-room Lal Kitab home check (kitchen, bedroom, rooftop, water taps, entrance) personalized to my Moon, Rahu, Venus, and Saturn houses.',
    promptHi:
      'मेरे चन्द्र, राहु, शुक्र और शनि के अनुसार घर के कमरों (रसोई, शयनकक्ष, छत, नल व प्रवेश द्वार) के लिए लाल किताब वस्तु-सुधार बताएं।',
  },
  {
    id: 'lk_7',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: '35-Year Lal Kitab Cycle Guidance',
    titleHi: 'लाल किताब ३५-वर्षीय ग्रह चक्र का प्रभाव',
    promptEn:
      'Which planet rules my current phase in the 35-Year Lal Kitab Planetary Cycle, and what everyday pros, cons, and pocket charm support me best right now?',
    promptHi:
      'लाल किताब के ३५-वर्षीय चक्र में अभी किस ग्रह का चरण चल रहा है? इसके शुभ-अशुभ फल और साथ रखने योग्य सरल उपाय बताएं।',
  },
  {
    id: 'lk_8',
    category: 'lalkitab',
    lens: 'lalkitab',
    titleEn: 'Plain-Spoken Whole-Life Good, Bad & Remedy',
    titleHi: 'संपूर्ण जीवन का सरल शुभ, अशुभ व लाल किताब सार',
    promptEn:
      'Give me a warm, layman whole-life summary of my chart covering General Life Story, Top Strengths (Good), Key Watch-Outs (Bad), Practical Daily Habits, and Lal Kitab Upaay.',
    promptHi:
      'मेरी कुंडली का सरल आम-जीवन सार बताएं — सामान्य जीवन कहानी, मुख्य शुभ पक्ष, सावधानियाँ, दैनिक आदतें और लाल किताब के घरेलू उपाय।',
  },
];
