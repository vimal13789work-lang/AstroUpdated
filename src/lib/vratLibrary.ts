export type VratCategoryId = 'ekadashi' | 'pradosh' | 'sankashti' | 'purnima' | 'other';

export interface VratDefinition {
  id: string;
  category: VratCategoryId;
  titleHi: string;
  subtitleHi: string;
  frequencyHi: string;
  timingTipHi: string;
  significanceHi: string;
  rulesHi: string[];
  poojaSamagriHi: string[];
  mantrasHi: string[];
  deityHi: string;
}

export const VRAT_DEFINITIONS: VratDefinition[] = [
  {
    id: 'ekadashi',
    category: 'ekadashi',
    titleHi: 'एकादशी व्रत (प्रत्येक शुक्ल व कृष्ण पक्ष)',
    subtitleHi: 'भगवान श्रीहरि विष्णु की कृपा प्राप्ति एवं मोक्ष-आरोग्य दायक परम पवित्र व्रत',
    frequencyHi: 'महिने में दो बार (शुक्ल पक्ष व कृष्ण पक्ष एकादशी)',
    timingTipHi: 'सूर्योदय से द्वादशी सूर्योदय तक अन्न त्याग, फलाहार या निर्जल व्रत।',
    significanceHi:
      'एकादशी व्रत समस्त पापों का नाश करने वाला, मानसिक शांति, एकाग्रता और श्री हरि विष्णु की विशेष कृपा प्रदान करने वाला माना गया है।',
    rulesHi: [
      'दशमी तिथि की रात्रि से सात्विक आहार लें और संयम रखें।',
      'एकादशी तिथि पर चावल (अन्न) का सेवन पूर्णतः वर्जित होता है।',
      'फलाहार, दूध, फल या जल ग्रहण कर सकते हैं।',
      'दिनभर भगवान विष्णु के मंत्र "ॐ नमो भगवते वासुदेवाय" का स्मरण करें।',
      'द्वादशी तिथि पर सूर्योदय के पश्चात ब्राह्मण या जरूरतमंद को भोजन कराकर व्रत का पारण करें।',
    ],
    poojaSamagriHi: [
      'भगवान विष्णु की प्रतिमा या चित्र',
      'तुलसी दल (अत्यंत अनिवार्य)',
      'शुद्ध घी का दीप व धूप',
      'पीले पुष्प, चन्दन एवं अक्षत',
      'पंचामृत, फल व मिष्ठान्न भोग',
    ],
    mantrasHi: [
      'ॐ नमो भगवते वासुदेवाय नमः',
      'शांताकारं भुजगशयनं पद्मनाभं सुरेशं विश्वाधारं गगनसदृशं मेघवर्ण शुभाङ्गम्। लक्ष्मीकान्तं कमलिनयनं योगिभिर्ध्यानगम्यं वन्दे विष्णुं भवभयहरं सर्वलोकैकनाथम्॥',
      'हरे राम हरे राम, राम राम हरे। हरे कृष्ण हरे कृष्ण, कृष्ण कृष्ण हरे हरे॥',
    ],
    deityHi: 'भगवान श्री हरि विष्णु',
  },
  {
    id: 'pradosh',
    category: 'pradosh',
    titleHi: 'प्रदोष व्रत (त्रयोदशी तिथि)',
    subtitleHi: 'देवाधिदेव महादेव एवं माता पार्वती की उपासना का प्रदोषकालीन व्रत',
    frequencyHi: 'महिने में दो बार (कृष्ण पक्ष व शुक्ल पक्ष त्रयोदशी)',
    timingTipHi: 'सूर्यास्त से लगभग १.५ घंटे पूर्व (प्रदोष काल) शिव पूजा।',
    significanceHi:
      'प्रदोष व्रत करने से समस्त मनोकामनाएँ पूर्ण होती हैं, ऋण और अपयश से मुक्ति मिलती है तथा शिवलोक की प्राप्ति होती है। वार के अनुसार (सोम प्रदोष, रवि प्रदोष आदि) विशेष फल मिलता है।',
    rulesHi: [
      'प्रदोष काल में स्नान कर स्वच्छ श्वेत या हल्के वस्त्र धारण करें।',
      'शिव मंदिर या घर के ईशान कोण में शिव परिवार का पूजन करें।',
      'दिनभर निराहार या फलाहार रहकर प्रदोष काल में आरती के बाद भोजन करें।',
      'महामृत्युंजय मंत्र या "ॐ नमः शिवाय" का सपरिवार जप करें।',
    ],
    poojaSamagriHi: [
      'शिवलिंग या शिव परिवार की मूर्ति / चित्र',
      'बेलपत्र (बिना कटे-फटे ३ या ११)',
      'धतूरा, शमियाँ, श्वेत आंकड़े के पुष्प',
      'कच्चा दूध, गंगाजल, दही व शहद',
      'भस्म, श्वेत चन्दन और अक्षत',
      'शुद्ध घी का दीपक व धूप',
    ],
    mantrasHi: [
      'ॐ नमः शिवाय',
      'मृत्युञ्जयाय रुद्राय नीलकण्ठाय शंभवे। अमृतेशाय सर्वेशाय महादेवाय ते नमः॥',
      'कर्पूरगौरं करुणावतारं संसारसारं भुजगेन्द्रहारम्। सदा वसन्तं हृदयाविन्दे भवं सहितं नमामि शङ्करम्॥',
    ],
    deityHi: 'भगवान शिव एवं माता पार्वती',
  },
  {
    id: 'sankashti',
    category: 'sankashti',
    titleHi: 'संकष्टी चतुर्थी व्रत',
    subtitleHi: 'विघ्नहर्ता श्री गणेश को समर्पित संकट नाशक चन्द्रोदय कालीन व्रत',
    frequencyHi: 'प्रत्येक मास की कृष्ण पक्ष चतुर्थी',
    timingTipHi: 'सूर्योदय से आरंभ कर रात्रि में चन्द्रदर्शन व अर्घ्य देने के पश्चात व्रत पूर्ण।',
    significanceHi:
      'संकष्टी चतुर्थी व्रत सभी प्रकार के विघ्नों, संकटों और बाधाओं का नाश करता है। इस दिन गणेश जी के साथ चन्द्रमा को अर्घ्य देने का विशेष विधान है।',
    rulesHi: [
      'चतुर्थी तिथि के दिन प्रातः स्नानादि कर व्रत का संकल्प लें।',
      'दिनभर श्री गणेश का ध्यान करें और तामसिक भोजन से दूर रहें।',
      'संध्या समय गणेश पूजा के बाद चंद्रोदय होने पर चंद्रमा को दूध और जल का अर्घ्य दें।',
      'गणेश जी को दूर्वा और मोदक का भोग अर्पित करें।',
    ],
    poojaSamagriHi: [
      'श्री गणेश की प्रतिमा या चित्र',
      '२१ हरी दूर्वा की गांठे',
      'मोदक अथवा बेसन के लड्डू',
      'रोली, अक्षत, सिन्दूर',
      'चन्द्रमा को अर्घ्य देने हेतु ताम्र पात्र में दूध, जल व अक्षत',
    ],
    mantrasHi: [
      'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ। निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
      'ॐ गं गणपतये नमः',
      'श्री गणेशाय नमः',
    ],
    deityHi: 'श्री विघ्नहर्ता गणेश जी',
  },
  {
    id: 'purnima',
    category: 'purnima',
    titleHi: 'पूर्णिमा व्रत व सत्यनारायण कथा',
    subtitleHi: 'चन्द्रमा की पूर्णता, लक्ष्मी-नारायण कृपा एवं सत्यनारायण व्रत',
    frequencyHi: 'प्रत्येक मास की पूर्णिमा तिथि',
    timingTipHi: 'पूर्णिमा तिथि पर सत्यनारायण कथा श्रवण एवं रात्रि में चन्द्र दर्शन।',
    significanceHi:
      'पूर्णिमा के दिन चंद्रमा अपनी संपूर्ण कलाओं के साथ होते हैं। इस दिन सत्यनारायण भगवान की कथा और व्रत करने से घर में सुख, शांति, लक्ष्मी और आरोग्य का स्थायी वास होता है।',
    rulesHi: [
      'प्रातःकाल पवित्र नदी स्नान या घर में गंगाजल मिले जल से स्नान करें।',
      'सत्यनारायण भगवान की कथा का पाठ करें या सुनें।',
      'संध्या समय चंद्रमा को अर्घ्य दें और सात्विक भोजन ग्रहण करें।',
      'जरूरतमंदों को अन्न, वस्त्र या फल का दान करें।',
    ],
    poojaSamagriHi: [
      'सत्यनारायण भगवान का चित्र या कलश स्थापना',
      'केला, पान, सुपारी, रोली, मौली',
      'चरणामृत (दूध, दही, घी, शहद, गंगाजल)',
      'पंजीरी या सूजी का हलवा (प्रसाद हेतु)',
      'तुलसी दल',
    ],
    mantrasHi: [
      'सत्यं परम धीमहि सत्यं नमामि सत्यनारायणं देवं नमामि प्रभुम्॥',
      'ॐ श्री लक्ष्मीनारायणाय नमः',
      'चन्द्रमसो जातश्चक्षुरिन्द्रो सूर्यो अजायत॥',
    ],
    deityHi: 'भगवान सत्यनारायण एवं माँ लक्ष्मी',
  },
];

export interface VratLogEntry {
  id: string;
  vratId: string;
  dateKey: string; // YYYY-MM-DD
  titleHi: string;
  status: 'active' | 'completed';
  sankalpNote: string;
  timestamp: number;
}

const STORAGE_VRAT_LOGS_KEY = 'astropi_vrat_logs_v1';

export function loadVratLogs(): VratLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_VRAT_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVratLog(entry: Omit<VratLogEntry, 'id' | 'timestamp'>): VratLogEntry[] {
  try {
    const logs = loadVratLogs();
    const newEntry: VratLogEntry = {
      ...entry,
      id: `vrat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
    };
    const updated = [newEntry, ...logs];
    localStorage.setItem(STORAGE_VRAT_LOGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    return updated;
  } catch {
    return loadVratLogs();
  }
}

export function deleteVratLog(id: string): VratLogEntry[] {
  try {
    const logs = loadVratLogs();
    const updated = logs.filter((l) => l.id !== id);
    localStorage.setItem(STORAGE_VRAT_LOGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
    return updated;
  } catch {
    return loadVratLogs();
  }
}
