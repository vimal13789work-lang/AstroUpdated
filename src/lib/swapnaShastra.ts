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

export const DREAM_PRAHARA_META: DreamPraharaMeta[] = [
  {
    id: 'pradosh',
    nameHi: 'प्रथम प्रहर (प्रदोष / रात्रि आरंभ)',
    nameEn: '1st Prahara (Early Night)',
    timeRangeHi: 'सूर्यास्त से रात्रि ~9:30 तक',
    timeRangeEn: 'Sunset to ~9:30 PM',
    classicalManifestHi: 'दैनिक विचारों व स्मृतियों का प्रतिबिंब (प्रायः सामान्य फल)',
    classicalManifestEn: 'Mirror of waking impressions (usually reflective, not prophetic)',
    reliabilityNoteHi:
      'स्वप्न शास्त्र के अनुसार प्रथम प्रहर के स्वप्न प्रायः दिन भर की थकान, चिंतन या तात्कालिक भावनाओं को दर्शाते हैं।',
    reliabilityNoteEn:
      'Classical texts treat 1st Prahara dreams as digestion of daytime thoughts and emotional residue.',
  },
  {
    id: 'nishitha',
    nameHi: 'द्वितीय प्रहर (निशीथ काल)',
    nameEn: '2nd Prahara (Late Evening)',
    timeRangeHi: 'रात्रि ~9:30 से मध्यरात्रि ~12:30',
    timeRangeEn: '~9:30 PM to ~12:30 AM',
    classicalManifestHi: 'अवचेतन इच्छाएँ व मध्यम अवधि संकेत (६–१२ माह)',
    classicalManifestEn: 'Subconscious desires & medium-term patterns (6–12 months)',
    reliabilityNoteHi:
      'द्वितीय प्रहर मन के गहरे संस्कारों और दबे हुए संकल्पों को प्रकट करता है; व्यवहारिक आत्मनिरीक्षण के लिए उपयोगी।',
    reliabilityNoteEn:
      '2nd Prahara surfaces deeper samskaras and unspoken intentions; useful for behavioural reflection.',
  },
  {
    id: 'triyama',
    nameHi: 'तृतीय प्रहर (गहन रात्रि)',
    nameEn: '3rd Prahara (Deep Night)',
    timeRangeHi: 'मध्यरात्रि ~12:30 से ~3:30 बजे',
    timeRangeEn: '~12:30 AM to ~3:30 AM',
    classicalManifestHi: 'स्पष्ट अंतर्दृष्टि व कर्म-संकेत (१–३ माह)',
    classicalManifestEn: 'Clearer intuitive signal (1–3 months)',
    reliabilityNoteHi:
      'इस प्रहर में मन बाहरी कोलाहल से मुक्त होता है, अतः प्रतीकात्मक संकेत अधिक स्पष्ट रूप से उभरते हैं।',
    reliabilityNoteEn:
      'With sensory chatter quieted, symbolic patterns in this watch carry stronger intuitive clarity.',
  },
  {
    id: 'brahma-muhurta',
    nameHi: 'चतुर्थ प्रहर (ब्राह्म मुहूर्त / उषा)',
    nameEn: '4th Prahara (Brahma Muhurta)',
    timeRangeHi: 'रात्रि ~3:30 से सूर्योदय तक',
    timeRangeEn: '~3:30 AM to Sunrise',
    classicalManifestHi: 'सत्त्वगुण प्रधान · शीघ्र व स्पष्ट फलदायी संकेत',
    classicalManifestEn: 'Sattvic watch · Most lucid & immediate insight',
    reliabilityNoteHi:
      'परंपरागत स्वप्न शास्त्र में ब्राह्म मुहूर्त का स्वप्न अत्यंत सात्त्विक, स्पष्ट और दिशा-सूचक माना गया है।',
    reliabilityNoteEn:
      'Brahma Muhurta dreams are traditionally regarded as the clearest, most sattvic inner guidance.',
  },
  {
    id: 'daytime',
    nameHi: 'दिवा-स्वप्न (दिन की झपकी)',
    nameEn: 'Daytime Nap',
    timeRangeHi: 'सूर्योदय के बाद दिन में',
    timeRangeEn: 'Daytime hours',
    classicalManifestHi: 'विश्राम व शारीरिक थकान का संकेत (निष्फल श्रेणी)',
    classicalManifestEn: 'Fatigue / nervous reset (non-omen category)',
    reliabilityNoteHi:
      'दिन में देखे गए स्वप्न अधिकतर शरीर की थकान, पाचन या पित्त-वात असंतुलन का संकेत देते हैं।',
    reliabilityNoteEn:
      'Daytime dreams are classically attributed to physical fatigue or doshic restlessness rather than omens.',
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
  auspiciousLean: 'shubh' | 'reflective' | 'caution';
}

export const DREAM_SYMBOLS: DreamSymbolMeta[] = [
  {
    id: 'clear-water',
    labelHi: 'स्वच्छ जल / नदी / सरोवर',
    labelEn: 'Clear Water / River',
    categoryHi: 'तत्त्व प्रतीक',
    categoryEn: 'Elemental',
    classicalMeaningHi: 'मन की शुद्धि, भावनात्मक प्रवाह और सौम्य समृद्धि का शुभ संकेत।',
    classicalMeaningEn: 'Auspicious sign of emotional clarity, inner cleansing, and gentle flow.',
    behaviourCueHi: 'भावनाओं को दबाने के बजाय सहज संवाद और जल-सेवन/ध्यान बढ़ाएँ।',
    behaviourCueEn: 'Express feelings calmly rather than bottling them up; stay hydrated and mindful.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'temple-deity',
    labelHi: 'मंदिर / देवता / मंत्र ध्वनि',
    labelEn: 'Temple / Deity / Chanting',
    categoryHi: 'आध्यात्मिक',
    categoryEn: 'Spiritual',
    classicalMeaningHi: 'आंतरिक संरक्षण, सही मार्गदर्शन और धर्मनिष्ठ संकल्प की पुष्टि।',
    classicalMeaningEn: 'Signals inner protection, ethical alignment, and spiritual steadiness.',
    behaviourCueHi: 'किसी महत्वपूर्ण निर्णय से पहले अपने मूल्यों व अंतःकरण की सुनें।',
    behaviourCueEn: 'Pause and align upcoming choices with your core values and morning sadhana.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'serpent-naga',
    labelHi: 'सर्प / नाग दर्शन',
    labelEn: 'Serpent / Naga',
    categoryHi: 'रूपांतरण',
    categoryEn: 'Transformation',
    classicalMeaningHi: 'कुंडलिनी ऊर्जा, गुप्त भय का सामना या जीवन में बड़े बदलाव की आहट।',
    classicalMeaningEn: 'Awakened energy, confronting hidden anxiety, or a major inner transition.',
    behaviourCueHi: 'किस विषय से आप बच रहे हैं? शांत मन से उस अधूरे काम को सुलझाएँ।',
    behaviourCueEn: 'Notice what you have been avoiding; address lingering tension with calm clarity.',
    auspiciousLean: 'reflective',
  },
  {
    id: 'ancestors',
    labelHi: 'पूर्वज / पितृ / दिवंगत परिजन',
    labelEn: 'Ancestors / Pitru',
    categoryHi: 'कुल व स्मृति',
    categoryEn: 'Lineage',
    classicalMeaningHi: 'आशीर्वाद, पारिवारिक कर्तव्य की स्मृति या कृतज्ञता व्यक्त करने का संकेत।',
    classicalMeaningEn: 'Call for gratitude, family responsibility, or ancestral blessing.',
    behaviourCueHi: 'बड़ों का सम्मान करें, सरल दान-पुण्य या मौन कृतज्ञता का अभ्यास करें।',
    behaviourCueEn: 'Offer silent gratitude, reconnect with elders, or perform a small act of charity.',
    auspiciousLean: 'reflective',
  },
  {
    id: 'flying-sky',
    labelHi: 'आकाश में उड़ना / ऊँचाई',
    labelEn: 'Flying / High Sky',
    categoryHi: 'विस्तार',
    categoryEn: 'Expansion',
    classicalMeaningHi: 'सीमाओं से मुक्ति, महत्वाकांक्षा और नए दृष्टिकोण के खुलने का प्रतीक।',
    classicalMeaningEn: 'Desire for freedom, rising ambition, and gaining broader perspective.',
    behaviourCueHi: 'बड़े सपनों को व्यावहारिक दैनिक चरणों में बाँटकर ज़मीन से जुड़े रहें।',
    behaviourCueEn: 'Channel big vision into grounded, step-by-step daily execution.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'lamp-fire',
    labelHi: 'दीपक / अग्नि / सूर्य प्रकाश',
    labelEn: 'Lamp / Fire / Sunlight',
    categoryHi: 'तेजस्',
    categoryEn: 'Tejas',
    classicalMeaningHi: 'विवेक का जागरण, आत्मविश्वास वृद्धि और भ्रम के समाप्त होने का संकेत।',
    classicalMeaningEn: 'Awakening of discernment, vitality, and clearing away confusion.',
    behaviourCueHi: 'प्रातः सूर्य-दर्शन करें और क्रोध की जगह रचनात्मक उत्साह को चुनें।',
    behaviourCueEn: 'Welcome morning sunlight and transform restlessness into purposeful focus.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'mountain-climb',
    labelHi: 'पर्वत आरोहण / शिखर',
    labelEn: 'Climbing Mountain',
    categoryHi: 'परिश्रम',
    categoryEn: 'Ascent',
    classicalMeaningHi: 'कठिन प्रयास के बाद स्थिर सफलता और धैर्य की परीक्षा में विजय।',
    classicalMeaningEn: 'Steady achievement earned through patience, discipline, and perseverance.',
    behaviourCueHi: 'परिणाम की जल्दबाज़ी छोड़ें; आज केवल एक ठोस सीढ़ी ऊपर चढ़ें।',
    behaviourCueEn: 'Release impatience for instant outcomes; focus on one steady step today.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'falling-chased',
    labelHi: 'गिरना / पीछा किया जाना',
    labelEn: 'Falling / Being Chased',
    categoryHi: 'तनाव संकेत',
    categoryEn: 'Stress Cue',
    classicalMeaningHi: 'असंतुलित नियंत्रण, निर्णय-थकान या अनसुलझे मानसिक दबाव का संकेत।',
    classicalMeaningEn: 'Indicates feeling ungrounded, decision fatigue, or unprocessed stress.',
    behaviourCueHi: 'अति-प्रतिबद्धता कम करें, नींद का समय नियमित करें और भार बाँटें।',
    behaviourCueEn: 'Trim overcommitments, restore regular sleep hours, and ask for support.',
    auspiciousLean: 'caution',
  },
  {
    id: 'elephant-horse',
    labelHi: 'हाथी / श्वेत अश्व / वाहन',
    labelEn: 'Elephant / White Horse',
    categoryHi: 'समृद्धि',
    categoryEn: 'Prosperity',
    classicalMeaningHi: 'राजयोग तुल्य सम्मान, कार्यसिद्धि और गुरु-बल से प्रगति का संकेत।',
    classicalMeaningEn: 'Classical emblem of dignity, steady momentum, and fortunate progress.',
    behaviourCueHi: 'नए अवसर के लिए तैयारी पक्की रखें और विनम्र नेतृत्व अपनाएँ।',
    behaviourCueEn: 'Prepare quietly for responsibility and lead with calm generosity.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'rain-storm',
    labelHi: 'वर्षा / बादल / आँधी',
    labelEn: 'Rain / Storm',
    categoryHi: 'परिवर्तन',
    categoryEn: 'Weather',
    classicalMeaningHi: 'मन का भावनात्मक बोझ हल्का होने और नई ताज़गी आने का संकेत।',
    classicalMeaningEn: 'Release of pent-up emotion; stormy change followed by renewal.',
    behaviourCueHi: 'विवादों में प्रतिक्रिया देने से पहले २४ घंटे का धैर्य रखें।',
    behaviourCueEn: 'Wait calmly before reacting to sudden disruptions; clarity follows the storm.',
    auspiciousLean: 'reflective',
  },
  {
    id: 'lotus-garden',
    labelHi: 'कमल / पुष्प / हरा उपवन',
    labelEn: 'Lotus / Blossoming Garden',
    categoryHi: 'सौम्य वृद्धि',
    categoryEn: 'Growth',
    classicalMeaningHi: 'रचनात्मकता, पारिवारिक सौहार्द और मानसिक शांति का शुभ लक्षण।',
    classicalMeaningEn: 'Sign of creative flowering, domestic harmony, and peaceful mind.',
    behaviourCueHi: 'कृतज्ञता व्यक्त करें और किसी कलात्मक या पोषक कार्य को समय दें।',
    behaviourCueEn: 'Nurture creative hobbies and express warmth toward loved ones.',
    auspiciousLean: 'shubh',
  },
  {
    id: 'dark-crow-maze',
    labelHi: 'अंधकार / भूलभुलैया / रास्ता भूलना',
    labelEn: 'Darkness / Lost in Maze',
    categoryHi: 'अस्पष्टता',
    categoryEn: 'Uncertainty',
    classicalMeaningHi: 'वर्तमान योजना में स्पष्टता की कमी या अति-विचार से उत्पन्न भ्रम।',
    classicalMeaningEn: 'Signals unclear priorities or overthinking around a current decision.',
    behaviourCueHi: 'बड़े निर्णय आज टालें; तथ्यों को कागज़ पर लिखकर सरल बनाएँ।',
    behaviourCueEn: 'Postpone major commitments today; write options down simply to regain clarity.',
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
