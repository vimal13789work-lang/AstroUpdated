import type { PlainReading } from './plainReading';
import { emitLocalMutation } from './syncEvents';

export type DreamPraharaId =
  | 'pradosh'
  | 'nishitha'
  | 'triyama'
  | 'brahma-muhurta'
  | 'daytime';

export type DreamToneId = 'peaceful' | 'vivid' | 'intense' | 'mystical' | 'uncertain';

export interface DreamPraharaMeta {
  id: DreamPraharaId;
  nameHi: string;
  nameEn: string;
  timeRangeHi: string;
  timeRangeEn: string;
  classicalManifestHi: string;
  classicalManifestEn: string;
  reliabilityNoteHi: string;
  reliabilityNoteEn: string;
}

/** पहर और फल का समय: पाराशर संहिता (स्वप्न-दर्शन में उद्धृत, पृ. 209); प्रश्नमार्ग 31.32-35 (बी. वी. रमन) */
export const DREAM_PRAHARA_META: DreamPraharaMeta[] = [
  {
    id: 'pradosh',
    nameHi: 'प्रथम प्रहर (प्रदोष / रात्रि आरंभ)',
    nameEn: '1st Prahara (Early Night)',
    timeRangeHi: 'सूर्यास्त से रात्रि ~9:30 तक',
    timeRangeEn: 'Sunset to ~9:30 PM',
    classicalManifestHi: 'लगभग एक साल में',
    classicalManifestEn: 'within about a year',
    reliabilityNoteHi: 'पहले पहर का सपना एक साल में फलता है (पाराशर संहिता)। प्रश्नमार्ग कहता है कि आधी रात से पहले का सपना बहुत कम या बहुत देर से फलता है।',
    reliabilityNoteEn: 'A first-watch dream bears fruit in a year (Parashara Samhita). Prasna Marga says dreams before midnight give little, or give it very late.',
  },
  {
    id: 'nishitha',
    nameHi: 'द्वितीय प्रहर (निशीथ काल)',
    nameEn: '2nd Prahara (Late Evening)',
    timeRangeHi: 'रात्रि ~9:30 से मध्यरात्रि ~12:30',
    timeRangeEn: '~9:30 PM to ~12:30 AM',
    classicalManifestHi: 'लगभग आठ महीने में',
    classicalManifestEn: 'within about eight months',
    reliabilityNoteHi: 'दूसरे पहर का सपना आठ महीने में फलता है (पाराशर संहिता)।',
    reliabilityNoteEn: 'A second-watch dream bears fruit in eight months (Parashara Samhita).',
  },
  {
    id: 'triyama',
    nameHi: 'तृतीय प्रहर (गहन रात्रि)',
    nameEn: '3rd Prahara (Deep Night)',
    timeRangeHi: 'मध्यरात्रि ~12:30 से ~3:30 बजे',
    timeRangeEn: '~12:30 AM to ~3:30 AM',
    classicalManifestHi: 'लगभग तीन महीने में',
    classicalManifestEn: 'within about three months',
    reliabilityNoteHi: 'तीसरे पहर का सपना तीन महीने में फलता है (पाराशर संहिता)।',
    reliabilityNoteEn: 'A third-watch dream bears fruit in three months (Parashara Samhita).',
  },
  {
    id: 'brahma-muhurta',
    nameHi: 'चतुर्थ प्रहर (ब्राह्म मुहूर्त / उषा)',
    nameEn: '4th Prahara (Brahma Muhurta)',
    timeRangeHi: 'रात्रि ~3:30 से सूर्योदय तक',
    timeRangeEn: '~3:30 AM to Sunrise',
    classicalManifestHi: 'एक महीने में; पौ फटते समय का दस दिन में',
    classicalManifestEn: 'within a month; within ten days at daybreak',
    reliabilityNoteHi: 'चौथे पहर का सपना एक महीने में, और पौ फटते समय का दस दिन में फलता है (पाराशर संहिता)। प्रश्नमार्ग भी सुबह के सपने को जल्दी फलने वाला कहता है। सपने के बाद फिर सो जाएँ तो असर घटता है।',
    reliabilityNoteEn: 'A fourth-watch dream bears fruit in a month, and one at daybreak in ten days (Parashara Samhita). Prasna Marga also calls early-morning dreams quick. Sleeping again after the dream weakens it.',
  },
  {
    id: 'daytime',
    nameHi: 'दिवा-स्वप्न (दिन की झपकी)',
    nameEn: 'Daytime Nap',
    timeRangeHi: 'सूर्योदय के बाद दिन में',
    timeRangeEn: 'Daytime hours',
    classicalManifestHi: 'फल नहीं माना जाता',
    classicalManifestEn: 'not taken as an omen',
    reliabilityNoteHi: 'प्रश्नमार्ग 31 के अनुसार दिन का सपना, और देखी, सुनी, सोची या चाही हुई बात का सपना फल नहीं देता।',
    reliabilityNoteEn: 'By Prasna Marga 31, daytime dreams, and dreams of things seen, heard, thought or wished for, bear no fruit.',
  },
];

export interface DreamSymbolMeta {
  id: string;
  labelHi: string;
  labelEn: string;
  categoryHi: string;
  categoryEn: string;
  classicalMeaningHi: string;
  classicalMeaningEn: string;
  behaviourCueHi: string;
  behaviourCueEn: string;
  sourceHi: string;
  sourceEn: string;
  auspiciousLean: 'shubh' | 'reflective' | 'caution';
}

export const DREAM_SYMBOLS: DreamSymbolMeta[] = [
  {
    id: 'clear-water',
    labelHi: 'स्वच्छ जल / नदी / सरोवर',
    labelEn: 'Clear Water / River',
    categoryHi: 'तत्त्व प्रतीक',
    categoryEn: 'Elemental',
    classicalMeaningHi: 'साफ़ पानी, भरा तालाब और नदी शुभ सपनों में गिने गए हैं। पानी में गिरना या धारा में बहना शुभ नहीं।',
    classicalMeaningEn: 'Clear water, a full tank and rivers are listed among good dreams. Falling into water or being dragged by a current is not.',
    behaviourCueHi: 'भावनाओं को दबाने के बजाय सहज संवाद और जल-सेवन/ध्यान बढ़ाएँ।',
    behaviourCueEn: 'Express feelings calmly rather than bottling them up; stay hydrated and mindful.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'temple-deity',
    labelHi: 'मंदिर / देवता / मंत्र ध्वनि',
    labelEn: 'Temple / Deity / Chanting',
    categoryHi: 'आध्यात्मिक',
    categoryEn: 'Spiritual',
    classicalMeaningHi: 'देवता और पूज्य जनों का दर्शन शुभ सपना है।',
    classicalMeaningEn: 'Seeing deities and revered people is a good dream.',
    behaviourCueHi: 'किसी महत्वपूर्ण निर्णय से पहले अपने मूल्यों व अंतःकरण की सुनें।',
    behaviourCueEn: 'Pause and align upcoming choices with your core values and morning sadhana.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'serpent-naga',
    labelHi: 'सर्प / नाग दर्शन',
    labelEn: 'Serpent / Naga',
    categoryHi: 'रूपांतरण',
    categoryEn: 'Transformation',
    classicalMeaningHi: 'फन उठाए नाग और बिल में आते-जाते नाग को यह कोश अच्छा मानता है। श्लोक वाला स्रोत नहीं मिला।',
    classicalMeaningEn: 'This dictionary takes a cobra with raised hood, or one going in or out of its hole, as good. No verse source was found.',
    behaviourCueHi: 'किस विषय से आप बच रहे हैं? शांत मन से उस अधूरे काम को सुलझाएँ।',
    behaviourCueEn: 'Notice what you have been avoiding; address lingering tension with calm clarity.',
    sourceHi: 'स्वप्न संहिता (गोविंद सिंह, आधुनिक)',
    sourceEn: 'Swapna Samhita (Govind Singh, modern)',
    auspiciousLean: 'reflective',
  },
  {
    id: 'ancestors',
    labelHi: 'पूर्वज / पितृ / दिवंगत परिजन',
    labelEn: 'Ancestors / Pitru',
    categoryHi: 'कुल व स्मृति',
    categoryEn: 'Lineage',
    classicalMeaningHi: 'प्रसन्न पितर दिखना शुभ सपना है।',
    classicalMeaningEn: 'Seeing pleased ancestors is a good dream.',
    behaviourCueHi: 'बड़ों का सम्मान करें, सरल दान-पुण्य या मौन कृतज्ञता का अभ्यास करें।',
    behaviourCueEn: 'Offer silent gratitude, reconnect with elders, or perform a small act of charity.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'flying-sky',
    labelHi: 'आकाश में उड़ना / ऊँचाई',
    labelEn: 'Flying / High Sky',
    categoryHi: 'विस्तार',
    categoryEn: 'Expansion',
    classicalMeaningHi: 'उड़ने का अर्थ किसी श्लोक में नहीं मिला, इसलिए यहाँ शुभ या अशुभ नहीं लिखा।',
    classicalMeaningEn: 'No verse was found on flying, so it is not marked good or bad here.',
    behaviourCueHi: 'बड़े सपनों को व्यावहारिक दैनिक चरणों में बाँटकर ज़मीन से जुड़े रहें।',
    behaviourCueEn: 'Channel big vision into grounded, step-by-step daily execution.',
    sourceHi: 'श्लोक नहीं मिला',
    sourceEn: 'No verse found',
    auspiciousLean: 'reflective',
  },
  {
    id: 'lamp-fire',
    labelHi: 'दीपक / अग्नि / सूर्य प्रकाश',
    labelEn: 'Lamp / Fire / Sunlight',
    categoryHi: 'तेजस्',
    categoryEn: 'Tejas',
    classicalMeaningHi: 'जलती अग्नि देखना शुभ है। दीपक का गिरना शुभ नहीं गिना गया।',
    classicalMeaningEn: 'A burning fire is a good dream. A falling lamp is not counted as good.',
    behaviourCueHi: 'प्रातः सूर्य-दर्शन करें और क्रोध की जगह रचनात्मक उत्साह को चुनें।',
    behaviourCueEn: 'Welcome morning sunlight and transform restlessness into purposeful focus.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'mountain-climb',
    labelHi: 'पर्वत आरोहण / शिखर',
    labelEn: 'Climbing Mountain',
    categoryHi: 'परिश्रम',
    categoryEn: 'Ascent',
    classicalMeaningHi: 'पहाड़ी और घर की छत पर होना शुभ है। ऊँचाई से गिरना शुभ नहीं।',
    classicalMeaningEn: 'Being on a hillock or a house-top is good. Falling from a height is not.',
    behaviourCueHi: 'परिणाम की जल्दबाज़ी छोड़ें; आज केवल एक ठोस सीढ़ी ऊपर चढ़ें।',
    behaviourCueEn: 'Release impatience for instant outcomes; focus on one steady step today.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'falling-chased',
    labelHi: 'गिरना / पीछा किया जाना',
    labelEn: 'Falling / Being Chased',
    categoryHi: 'तनाव संकेत',
    categoryEn: 'Stress Cue',
    classicalMeaningHi: 'ऊँचाई से, गड्ढे में या पानी में गिरना सावधानी वाले सपनों में है। गिरकर उठ जाना, या खतरे से निकल आना, शुभ है।',
    classicalMeaningEn: 'Falling from a height, into a pit or into water is a dream of caution. Getting up after a fall, or escaping danger, is good.',
    behaviourCueHi: 'अति-प्रतिबद्धता कम करें, नींद का समय नियमित करें और भार बाँटें।',
    behaviourCueEn: 'Trim overcommitments, restore regular sleep hours, and ask for support.',
    sourceHi: 'प्रश्नमार्ग 31.20-28',
    sourceEn: 'Prasna Marga 31.20-28',
    auspiciousLean: 'caution',
  },
  {
    id: 'elephant-horse',
    labelHi: 'हाथी / श्वेत अश्व / वाहन',
    labelEn: 'Elephant / White Horse',
    categoryHi: 'समृद्धि',
    categoryEn: 'Prosperity',
    classicalMeaningHi: 'हाथी, घोड़ा और वाहन शुभ सपनों में गिने गए हैं।',
    classicalMeaningEn: 'Elephants, horses and vehicles are listed among good dreams.',
    behaviourCueHi: 'नए अवसर के लिए तैयारी पक्की रखें और विनम्र नेतृत्व अपनाएँ।',
    behaviourCueEn: 'Prepare quietly for responsibility and lead with calm generosity.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'rain-storm',
    labelHi: 'वर्षा / बादल / आँधी',
    labelEn: 'Rain / Storm',
    categoryHi: 'परिवर्तन',
    categoryEn: 'Weather',
    classicalMeaningHi: 'यह कोश आँधी को संकट से छुटकारा और बरसते बादल को घर का सुख मानता है। श्लोक वाला स्रोत नहीं मिला।',
    classicalMeaningEn: 'This dictionary reads a storm as release from trouble and raining clouds as comfort at home. No verse source was found.',
    behaviourCueHi: 'विवादों में प्रतिक्रिया देने से पहले २४ घंटे का धैर्य रखें।',
    behaviourCueEn: 'Wait calmly before reacting to sudden disruptions; clarity follows the storm.',
    sourceHi: 'स्वप्न संहिता (गोविंद सिंह, आधुनिक)',
    sourceEn: 'Swapna Samhita (Govind Singh, modern)',
    auspiciousLean: 'reflective',
  },
  {
    id: 'lotus-garden',
    labelHi: 'कमल / पुष्प / हरा उपवन',
    labelEn: 'Lotus / Blossoming Garden',
    categoryHi: 'सौम्य वृद्धि',
    categoryEn: 'Growth',
    classicalMeaningHi: 'सफ़ेद फूल, फल और फलदार पेड़ शुभ हैं। लाल फूल सावधानी वाले सपनों में हैं।',
    classicalMeaningEn: 'White flowers, fruits and fruit trees are good. Red flowers are listed among dreams of caution.',
    behaviourCueHi: 'कृतज्ञता व्यक्त करें और किसी कलात्मक या पोषक कार्य को समय दें।',
    behaviourCueEn: 'Nurture creative hobbies and express warmth toward loved ones.',
    sourceHi: 'प्रश्नमार्ग 31.36-41',
    sourceEn: 'Prasna Marga 31.36-41',
    auspiciousLean: 'shubh',
  },
  {
    id: 'dark-crow-maze',
    labelHi: 'अंधकार / भूलभुलैया / रास्ता भूलना',
    labelEn: 'Darkness / Lost in Maze',
    categoryHi: 'अस्पष्टता',
    categoryEn: 'Uncertainty',
    classicalMeaningHi: 'अँधेरी खाई, काँटों वाले रास्ते में भटकना और सिर पर मँडराते कौए सावधानी वाले सपने हैं।',
    classicalMeaningEn: 'A dark abyss, losing the way on a thorny path and crows circling overhead are dreams of caution.',
    behaviourCueHi: 'बड़े निर्णय आज टालें; तथ्यों को कागज़ पर लिखकर सरल बनाएँ।',
    behaviourCueEn: 'Postpone major commitments today; write options down simply to regain clarity.',
    sourceHi: 'प्रश्नमार्ग 31.20-28',
    sourceEn: 'Prasna Marga 31.20-28',
    auspiciousLean: 'caution',
  },
];

export interface SwapnaAiInterpretation {
  /** आम भाषा में मतलब */
  plain?: PlainReading;
  headline: string;
  classicalLens: string;
  dashaMoonLink: string;
  psychologicalReflection: string;
  gentleAction: string;
}

export interface SwapnaJournalEntry {
  id: string;
  dateKey: string;
  createdAtIso: string;
  title: string;
  narrative: string;
  prahara: DreamPraharaId;
  tone: DreamToneId;
  symbolIds: string[];
  tithiHi: string;
  nakshatraHi: string;
  pakshaHi: string;
  chandraRashiHi: string;
  mahadashaHi: string;
  antardashaHi: string;
  aiInterpretation?: SwapnaAiInterpretation;
}

export const STORAGE_SWAPNA_JOURNAL_KEY = 'astropi_swapna_journal_v1';

export function loadSwapnaJournal(): SwapnaJournalEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_SWAPNA_JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is SwapnaJournalEntry =>
        Boolean(e && typeof e === 'object' && typeof e.id === 'string' && typeof e.title === 'string')
    );
  } catch {
    return [];
  }
}

export function saveSwapnaJournalEntry(
  input: Omit<SwapnaJournalEntry, 'id' | 'createdAtIso'>
): SwapnaJournalEntry[] {
  const existing = loadSwapnaJournal();
  const entry: SwapnaJournalEntry = {
    ...input,
    id: `swapna-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAtIso: new Date().toISOString(),
  };
  const updated = [entry, ...existing].slice(0, 120);
  try {
    localStorage.setItem(STORAGE_SWAPNA_JOURNAL_KEY, JSON.stringify(updated));
    emitLocalMutation();
  } catch {
    // ignore quota errors
  }
  return updated;
}

export function updateSwapnaEntryAi(
  id: string,
  aiInterpretation: SwapnaAiInterpretation
): SwapnaJournalEntry[] {
  const existing = loadSwapnaJournal();
  const updated = existing.map((item) =>
    item.id === id ? { ...item, aiInterpretation } : item
  );
  try {
    localStorage.setItem(STORAGE_SWAPNA_JOURNAL_KEY, JSON.stringify(updated));
    emitLocalMutation();
  } catch {
    // ignore
  }
  return updated;
}

export function deleteSwapnaJournalEntry(id: string): SwapnaJournalEntry[] {
  const existing = loadSwapnaJournal();
  const updated = existing.filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_SWAPNA_JOURNAL_KEY, JSON.stringify(updated));
    emitLocalMutation();
  } catch {
    // ignore
  }
  return updated;
}
