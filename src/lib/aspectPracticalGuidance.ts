import type { AppLanguageMode } from './i18n';
import type {
  ObservatoryAspectChord,
  ObservatoryGrahanStatus,
  ObservatoryPlanetNode,
  ObservatoryPlanetTelemetry,
  ObservatorySadeSatiZones,
} from './observatory3d';
import type { PlanetKey } from './vedicKundali';

export type PracticalPolarity = 'benefic' | 'balanced' | 'malefic';

export type PracticalLifeDomain =
  | 'career'
  | 'finance'
  | 'relationships'
  | 'health'
  | 'decisions';

export interface PracticalEffectGuidance {
  polarity: PracticalPolarity;
  badgeLabel: string;
  severityScore: number; // 1–100 (for sorting most impactful first)
  domains: { id: PracticalLifeDomain; label: string }[];
  realLifeEffect: string;
  doAction: string;
  precautionAvoid: string;
  remedy: string;
}

export interface SkyConditionAlert {
  id: string;
  planetKey?: PlanetKey;
  polarity: PracticalPolarity;
  badgeLabel: string;
  title: string;
  astroReason: string;
  realLifeEffect: string;
  doAction: string;
  precautionAvoid: string;
  remedy: string;
}

const NATURAL_BENEFICS = new Set<PlanetKey>(['jupiter', 'venus', 'moon', 'mercury']);
const NATURAL_MALEFICS = new Set<PlanetKey>(['saturn', 'mars', 'rahu', 'ketu', 'sun']);

function tr(mode: AppLanguageMode, hi: string, hinglish: string, en: string): string {
  if (mode === 'en') return en;
  if (mode === 'hinglish') return hinglish;
  return hi;
}

const HOUSE_REAL_LIFE_MAP: Record<
  number,
  {
    domain: PracticalLifeDomain;
    hi: string;
    hinglish: string;
    en: string;
  }
> = {
  1: {
    domain: 'health',
    hi: 'व्यक्तित्व, स्वास्थ्य और आत्म-निर्णय',
    hinglish: 'Personality, health aur self-decisions',
    en: 'Vitality, confidence, and personal decisions',
  },
  2: {
    domain: 'finance',
    hi: 'धन-बचत, पारिवारिक संवाद और वाणी',
    hinglish: 'Savings, family baat-cheet aur vaani',
    en: 'Cashflow, savings, and family speech',
  },
  3: {
    domain: 'decisions',
    hi: 'साहस, छोटी यात्रा और कार्य-पहल',
    hinglish: 'Himmat, short travel aur daily effort',
    en: 'Initiative, short trips, and communication',
  },
  4: {
    domain: 'relationships',
    hi: 'घर-परिवार की शांति, वाहन व मानसिक सुकून',
    hinglish: 'Ghar ki shanti, gadi aur mental peace',
    en: 'Home peace, vehicle safety, and emotional rest',
  },
  5: {
    domain: 'decisions',
    hi: 'रचनात्मकता, शिक्षा, संतान और निवेश-विवेक',
    hinglish: 'Creativity, padhai, bachhe aur investment sense',
    en: 'Learning, creativity, children, and calculated risk',
  },
  6: {
    domain: 'health',
    hi: 'दैनिक दिनचर्या, प्रतिस्पर्धा, ऋण व स्वास्थ्य-संतुलन',
    hinglish: 'Daily routine, competition, loan aur health care',
    en: 'Work routine, conflict resolution, and digestion/health',
  },
  7: {
    domain: 'relationships',
    hi: 'दांपत्य, व्यावसायिक साझेदारी और ग्राहक-संबंध',
    hinglish: 'Life partner, business partnership aur dealings',
    en: 'Marriage, business partnerships, and public dealings',
  },
  8: {
    domain: 'finance',
    hi: 'अप्रत्याशित बदलाव, कर/बीमा और मानसिक गहराई',
    hinglish: 'Sudden changes, tax/insurance aur deep stress',
    en: 'Sudden shifts, shared finances, and hidden stress',
  },
  9: {
    domain: 'career',
    hi: 'भाग्य-सहायता, वरिष्ठ सलाह और लंबी यात्रा',
    hinglish: 'Luck support, mentors aur long travel',
    en: 'Mentors, higher learning, ethics, and long travel',
  },
  10: {
    domain: 'career',
    hi: 'करियर, प्रतिष्ठा, बॉस व कार्यक्षेत्र का दायित्व',
    hinglish: 'Career, boss, reputation aur kaam ki zimmedari',
    en: 'Career authority, public reputation, and leadership',
  },
  11: {
    domain: 'finance',
    hi: 'आय वृद्धि, मित्र-संपर्क और लक्ष्य सिद्धि',
    hinglish: 'Income growth, network aur goal completion',
    en: 'Income gains, allies, and long-term ambitions',
  },
  12: {
    domain: 'health',
    hi: 'नींद, अनियोजित खर्च और एकांत-विश्राम',
    hinglish: 'Neend, extra kharch aur rest/solitude',
    en: 'Sleep quality, unexpected expenses, and quiet retreat',
  },
};

const DOMAIN_LABELS: Record<PracticalLifeDomain, { hi: string; hinglish: string; en: string }> = {
  career: { hi: 'करियर व प्रतिष्ठा', hinglish: 'Career & Kaam', en: 'Career & Work' },
  finance: { hi: 'धन व निर्णय', hinglish: 'Money & Deals', en: 'Money & Deals' },
  relationships: { hi: 'रिश्ते व संवाद', hinglish: 'Rishte & Baat', en: 'Relations & Speech' },
  health: { hi: 'स्वास्थ्य व ऊर्जा', hinglish: 'Health & Energy', en: 'Health & Focus' },
  decisions: { hi: 'योजना व यात्रा', hinglish: 'Plans & Travel', en: 'Plans & Travel' },
};

const PLANET_PAIR_MATTER: Partial<
  Record<
    string,
    {
      beneficHi: string;
      beneficEn: string;
      maleficHi: string;
      maleficEn: string;
      doHi: string;
      doEn: string;
      avoidHi: string;
      avoidEn: string;
      remedyHi: string;
      remedyEn: string;
    }
  >
> = {
  'jupiter-moon': {
    beneficHi: 'मन में आशा, स्पष्ट निर्णय और बड़ों/गुरुजनों से सहयोग मिलता है (गजकेसरी-तुल्य संयोग)।',
    beneficEn: 'Emotional clarity, optimistic judgement, and supportive guidance from elders or mentors.',
    maleficHi: 'अति-विश्वास या भावुक उदारता में आकर बिना जाँचे बड़े वादे करने की प्रवृत्ति बढ़ सकती है।',
    maleficEn: 'Over-optimism or emotional generosity could lead to overcommitting without checking facts.',
    doHi: 'महत्वपूर्ण बातचीत, सीखने और परिवार संग शांत योजना बनाने के लिए समय अनुकूल है।',
    doEn: 'Schedule mentoring talks, learning sessions, and calm family planning.',
    avoidHi: 'बिना बजट देखे किसी को उधार या भावनात्मक आश्वासन देने से बचें।',
    avoidEn: 'Avoid lending money or making open-ended promises purely out of goodwill.',
    remedyHi: 'सुबह केसर या हल्दी तिलक लगाएँ और बड़ों का आशीर्वाद लें।',
    remedyEn: 'Take five quiet breaths before decisions and honor a mentor or teacher.',
  },
  'mars-saturn': {
    beneficHi: 'कठोर अनुशासन और दृढ़ मेहनत से जटिल या रुका हुआ काम पूरा हो सकता है।',
    beneficEn: 'Sustained grit and disciplined stamina can finish heavy, long-pending work.',
    maleficHi: 'काम में अवरोध, जल्दबाज़ी से झुंझलाहट, बॉस/सहकर्मी से टकराव या वाहन/मशीन से चोट की आशंका।',
    maleficEn: 'Stop-and-go delays, sharp irritability, friction with authority, or mechanical/driving haste.',
    doHi: 'काम को छोटे चरणों में बाँटें, सुरक्षित गति से चलें और लिखित प्रमाण रखें।',
    doEn: 'Break heavy tasks into checklists, drive unhurriedly, and document agreements.',
    avoidHi: 'क्रोध में तीखा जवाब, जोखिम भरी ड्राइविंग और तुरंत परिणाम की ज़िद से बचें।',
    avoidEn: 'Avoid heated arguments, speeding, impulsive confrontations, or forcing immediate results.',
    remedyHi: 'हनुमान चालीसा पाठ या श्रमिकों को मीठा जल/भोजन अर्पित करें।',
    remedyEn: 'Channel physical tension through a brisk walk before answering tough messages.',
  },
  'moon-rahu': {
    beneficHi: 'असाधारण रचनात्मक सोच और नए ट्रेंड समझने की तेज़ अंतर्दृष्टि मिल सकती है।',
    beneficEn: 'Heightened imagination and unconventional intuition for spotting emerging trends.',
    maleficHi: 'अकारण चिंता, ओवरथिंकिंग, नींद में खलल या अफवाहों पर तुरंत प्रतिक्रिया देने का जोखिम।',
    maleficEn: 'Restless mind, overthinking, disrupted sleep, or reacting strongly to unverified rumors.',
    doHi: 'निर्णय से पहले तथ्य लिखकर जाँचें, पानी अधिक पिएँ और स्क्रीन-समय सीमित रखें।',
    doEn: 'Write worries down to reality-check facts, hydrate well, and limit late-night scrolling.',
    avoidHi: 'अफवाहों पर भरोसा, रात देर तक बहस और घबराहट में बड़े बदलाव करने से बचें।',
    avoidEn: 'Avoid late-night overanalysis, knee-jerk emotional texts, or sudden life pivots.',
    remedyHi: 'सोमवार को शिवलिंग पर जल अर्पित करें और 10 मिनट अनुलोम-विलोम करें।',
    remedyEn: 'Practice slow nasal breathing for 10 minutes and keep evenings screen-light.',
  },
  'sun-saturn': {
    beneficHi: 'जिम्मेदारी, समय-पालन और वरिष्ठों के सामने गंभीर कार्यकुशलता सिद्ध होती है।',
    beneficEn: 'Credibility grows through reliability, punctuality, and mature responsibility.',
    maleficHi: 'अधिकारियों/पिता से मतभेद, आत्मविश्वास में अस्थायी थकान या अतिरिक्त कार्यभार का दबाव।',
    maleficEn: 'Ego friction with authority/seniors, temporary fatigue, or feeling overly burdened.',
    doHi: 'विनम्र पर स्पष्ट संवाद रखें और पुराने पेंडिंग कार्य पहले निपटाएँ।',
    doEn: 'Stay respectful yet factual with superiors and clear older pending tasks first.',
    avoidHi: 'अहंकार टकराव, काम टालने या सार्वजनिक रूप से किसी की आलोचना से बचें।',
    avoidEn: 'Avoid ego clashes with managers/elders or taking shortcuts on compliance.',
    remedyHi: 'प्रातः सूर्य को अर्घ्य दें और समयबद्ध दिनचर्या का पालन करें।',
    remedyEn: 'Get 10 minutes of morning sunlight and honor strict work-rest boundaries.',
  },
  'sun-mars': {
    beneficHi: 'तेज़ नेतृत्व, साहसिक पहल और खेल/प्रतियोगिता में प्रभावशाली प्रदर्शन।',
    beneficEn: 'Bold leadership, decisive courage, and high energy for challenging goals.',
    maleficHi: 'अत्यधिक आवेश, तीखी वाणी, पित्त/गर्मी बढ़ना या सहकर्मियों पर हावी होने की प्रवृत्ति।',
    maleficEn: 'Short temper, sharp speech, physical heat/acidity, or domineering behavior.',
    doHi: 'साहसिक लक्ष्यों, व्यायाम और स्पष्ट निर्णय-निर्माण में ऊर्जा लगाएँ।',
    doEn: 'Channel drive into workouts, decisive execution, and clear leadership.',
    avoidHi: 'ऊँची आवाज़ में बहस, तीखा-मसालेदार भोजन और अहंकारी रवैया टालें।',
    avoidEn: 'Avoid raising your voice, overly spicy food, or turning debates into battles.',
    remedyHi: 'तांबे के पात्र का जल पिएँ और बोलने से पहले 3 सेकंड रुकें।',
    remedyEn: 'Pause 3 seconds before replying and stay hydrated through the afternoon.',
  },
  'venus-saturn': {
    beneficHi: 'रिश्तों में परिपक्वता, कला में बारीकी और टिकाऊ वित्तीय निवेश का विवेक।',
    beneficEn: 'Mature loyalty in relationships, refined craftsmanship, and steady financial prudence.',
    maleficHi: 'रिश्तों में ठंडापन, कला/सुख में संकोच या अपनी खुशी को बार-बार टालने का भाव।',
    maleficEn: 'Emotional reserve, feeling unappreciated in relationships, or postponing joy.',
    doHi: 'दीर्घकालिक बजट, गुणवत्तापूर्ण खरीद और पार्टनर से ईमानदार संवाद चुनें।',
    doEn: 'Focus on durable investments, quality commitments, and honest, steady affection.',
    avoidHi: 'दिखावे के खर्च या भावनात्मक दूरी बनाकर मौन साध लेने से बचें।',
    avoidEn: 'Avoid silent withdrawal from loved ones or status-driven impulse spending.',
    remedyHi: 'शुक्रवार को स्वच्छ श्वेत वस्त्र पहनें व परिवार संग शांत भोजन करें।',
    remedyEn: 'Express genuine appreciation aloud to someone close today.',
  },
  'mercury-rahu': {
    beneficHi: 'टेक्नोलॉजी, डेटा, मार्केटिंग और आउट-ऑफ-बॉक्स समस्या-समाधान में तेज़ बढ़त।',
    beneficEn: 'Rapid ideation in tech, strategy, marketing, and clever problem-solving.',
    maleficHi: 'दस्तावेज़/अंकों में चूक, भ्रामक जानकारी, अति-चतुराई से गलतफहमी या गपशप से नुकसान।',
    maleficEn: 'Clerical slips in numbers/contracts, misleading claims, or misunderstandings from fast talk.',
    doHi: 'हर ईमेल, अनुबंध और पेमेंट विवरण को दो बार पढ़कर ही भेजें/स्वीकार करें।',
    doEn: 'Double-check contracts, payment figures, and fine print before signing or sending.',
    avoidHi: 'बिना पढ़े क्लिक करने, दो-अर्थी मज़ाक और अधूरी जानकारी साझा करने से बचें।',
    avoidEn: 'Avoid signing unverified terms, gossip, or multitasking during critical calls.',
    remedyHi: 'तुलसी पत्र या हरी मूंग का सेवन करें और नोट्स लिखकर बात करें।',
    remedyEn: 'Keep written meeting notes and verify links/amounts twice.',
  },
  'jupiter-saturn': {
    beneficHi: 'योजना और परिश्रम का दुर्लभ संतुलन—सही नीति से दीर्घकालिक प्रगति व प्रतिष्ठा।',
    beneficEn: 'Rare synergy of wisdom and execution—disciplined plans build lasting progress.',
    maleficHi: 'आदर्श बनाम व्यावहारिक मजबूरी के बीच दुविधा, निर्णय में सुस्ती या अत्यधिक संदेह।',
    maleficEn: 'Tug-of-war between big ideals and practical limits, causing hesitation or fatigue.',
    doHi: 'ठोस चरणबद्ध रोडमैप बनाएँ और अनुभवी विशेषज्ञ की सलाह को कार्यरूप दें।',
    doEn: 'Translate big goals into weekly milestones with steady, patient follow-through.',
    avoidHi: 'नया काम शुरू करने में अनंत टालमटोल या निराशावादी सोच टालें।',
    avoidEn: 'Avoid cynicism or postponing sound action waiting for "perfect" conditions.',
    remedyHi: 'गुरुवार को पीले वस्त्र/हल्दी व शनिवार को विनम्र सेवा अपनाएँ।',
    remedyEn: 'Review long-term goals calmly and take one concrete, unhurried step.',
  },
  'moon-mars': {
    beneficHi: 'मन और साहस साथ हैं—काम तुरंत निपटाने का उत्साह और त्वरित निर्णय-शक्ति।',
    beneficEn: 'Heart and drive align—great enthusiasm for tackling tasks swiftly.',
    maleficHi: 'भावनात्मक उबाल, छोटी बात पर चिड़चिड़ापन या जल्दबाज़ी में अनावश्यक खरीदारी।',
    maleficEn: 'Emotional reactivity, sudden impatience, or impulsive spending when stressed.',
    doHi: 'ऊर्जा को शारीरिक गतिविधि, घर के अधूरे काम या रचनात्मक कार्य में लगाएँ।',
    doEn: 'Direct restless drive into physical exercise or clearing practical errands.',
    avoidHi: 'भावुक क्षणों में किसी प्रियजन को कटु शब्द कहने से बचें।',
    avoidEn: 'Avoid firing off emotional texts or making reactive purchases.',
    remedyHi: 'शीतल जल पिएँ और घर के पौधों को पानी दें।',
    remedyEn: 'Cool down with water and take a 5-minute break before reacting.',
  },
  'venus-mars': {
    beneficHi: 'आकर्षण, रचनात्मक जोश और सामाजिक जीवन में जीवंतता व सौहार्द।',
    beneficEn: 'Warm charisma, creative passion, and vibrant social harmony.',
    maleficHi: 'आकर्षण/खर्च में अति, रिश्तों में ईर्ष्या या अपेक्षाओं को लेकर अनावश्यक तनाव।',
    maleficEn: 'Indulgence, luxury impulse buys, or heightened sensitivity/jealousy in relationships.',
    doHi: 'कला, संगीत, फिटनेस और पार्टनर के लिए सोच-समझकर स्नेह व्यक्त करें।',
    doEn: 'Enjoy art, music, healthy movement, and thoughtful quality time.',
    avoidHi: 'अति-खर्च, स्वामित्व भाव (possessiveness) और जल्दबाज़ी के रोमांटिक वादों से बचें।',
    avoidEn: 'Avoid splurging on impulse or letting impatience spill into close relationships.',
    remedyHi: 'सौंदर्य व संयम का संतुलन रखें; सुगंधित पुष्प घर में रखें।',
    remedyEn: 'Pause before luxury checkout carts and listen actively to your partner.',
  },
  'jupiter-venus': {
    beneficHi: 'ज्ञान, सौहार्द, शुभ आयोजन, आर्थिक सद्भाव और पारिवारिक सुख का उत्तम योग।',
    beneficEn: 'Warm abundance, harmonious teamwork, pleasant gatherings, and ethical financial gain.',
    maleficHi: 'मीठे के प्रति आकर्षण या सुख-सुविधा में आलस्य थोड़ा बढ़ सकता है।',
    maleficEn: 'Tendency toward comfort, rich foods, or putting off disciplined chores.',
    doHi: 'शुभ कार्य, अनुबंध, कला-शिक्षा और पारिवारिक उत्सव हेतु श्रेष्ठ समय।',
    doEn: 'Ideal for agreements, social goodwill, teaching, and pleasant celebrations.',
    avoidHi: 'मीठे/तले भोजन की अधिकता और बजट से बाहर विलासिता से बचें।',
    avoidEn: 'Avoid overindulging in sweets or overspending on celebratory extras.',
    remedyHi: 'आभार व्यक्त करें और किसी ज़रूरतमंद को मिष्ठान्न/फल भेंट करें।',
    remedyEn: 'Practice gratitude and share kindness or sweets with someone around you.',
  },
};

function getPairKey(a: PlanetKey, b: PlanetKey): string {
  const sorted = [a, b].sort();
  return `${sorted[0]}-${sorted[1]}`;
}

export function classifyAspectPolarity(chord: ObservatoryAspectChord): PracticalPolarity {
  if (chord.personalTone === 'shubh') return 'benefic';
  if (chord.personalTone === 'sanyam') return 'malefic';

  const aBen = NATURAL_BENEFICS.has(chord.fromKey);
  const bBen = NATURAL_BENEFICS.has(chord.toKey);
  const hasRahuKetuSaturnMars =
    NATURAL_MALEFICS.has(chord.fromKey) && chord.fromKey !== 'sun' ||
    NATURAL_MALEFICS.has(chord.toKey) && chord.toKey !== 'sun';

  if (chord.kind === 'trine') {
    return aBen || bBen ? 'benefic' : 'balanced';
  }
  if (chord.kind === 'square') {
    return 'malefic';
  }
  if (chord.kind === 'conjunction') {
    if (aBen && bBen) return 'benefic';
    if (chord.fromKey === 'rahu' || chord.toKey === 'rahu' || chord.fromKey === 'ketu' || chord.toKey === 'ketu') {
      return 'malefic';
    }
    if (chord.fromKey === 'saturn' && chord.toKey === 'mars') return 'malefic';
    if (chord.toKey === 'saturn' && chord.fromKey === 'mars') return 'malefic';
    return 'balanced';
  }
  // Parashari drishti
  if (chord.fromKey === 'jupiter' || chord.fromKey === 'venus') return 'benefic';
  if (hasRahuKetuSaturnMars && chord.fromKey !== 'moon') return 'malefic';
  return 'balanced';
}

export function getPolarityBadgeLabel(polarity: PracticalPolarity, mode: AppLanguageMode): string {
  if (polarity === 'benefic') {
    return tr(mode, 'शुभ प्रभाव · Benefic', 'Shubh · Benefic', 'Benefic Opportunity');
  }
  if (polarity === 'malefic') {
    return tr(mode, 'अशुभ / सावधानी · Malefic', 'Savdhani · Caution', 'Malefic / Precaution');
  }
  return tr(mode, 'मिश्रित / संतुलित', 'Balanced · Mixed', 'Balanced Influence');
}

export function buildAspectPracticalGuidance(
  chord: ObservatoryAspectChord,
  mode: AppLanguageMode
): PracticalEffectGuidance {
  const polarity = classifyAspectPolarity(chord);
  const badgeLabel = getPolarityBadgeLabel(polarity, mode);
  const pairMeta = PLANET_PAIR_MATTER[getPairKey(chord.fromKey, chord.toKey)];

  const hFrom = Math.max(1, Math.min(12, chord.fromHouse ?? 1));
  const hTo = Math.max(1, Math.min(12, chord.toHouse ?? 7));
  const mFrom = HOUSE_REAL_LIFE_MAP[hFrom] ?? HOUSE_REAL_LIFE_MAP[1];
  const mTo = HOUSE_REAL_LIFE_MAP[hTo] ?? HOUSE_REAL_LIFE_MAP[7];

  const domainSet = new Set<PracticalLifeDomain>([mFrom.domain, mTo.domain]);
  if (chord.fromKey === 'sun' || chord.toKey === 'sun' || chord.fromKey === 'saturn') {
    domainSet.add('career');
  }
  if (chord.fromKey === 'venus' || chord.toKey === 'venus' || chord.fromKey === 'moon') {
    domainSet.add('relationships');
  }
  if (chord.fromKey === 'jupiter' || chord.toKey === 'mercury') {
    domainSet.add('finance');
  }

  const domains = Array.from(domainSet)
    .slice(0, 3)
    .map((id) => ({
      id,
      label: tr(mode, DOMAIN_LABELS[id].hi, DOMAIN_LABELS[id].hinglish, DOMAIN_LABELS[id].en),
    }));

  const strength = Math.round((chord.balaScore ?? 0.6) * 100);
  const orbBonus = Math.max(0, Math.round((8 - Math.min(8, chord.orbDeg)) * 4));
  const severityScore = Math.min(100, Math.round(strength * 0.72 + orbBonus + (chord.isCrossTransit ? 12 : 0)));

  const houseTextHi =
    hFrom === hTo
      ? `भाव ${hFrom} (${mFrom.hi})`
      : `भाव ${hFrom} (${mFrom.hi}) और भाव ${hTo} (${mTo.hi})`;
  const houseTextHinglish =
    hFrom === hTo
      ? `House ${hFrom} (${mFrom.hinglish})`
      : `House ${hFrom} (${mFrom.hinglish}) aur House ${hTo} (${mTo.hinglish})`;
  const houseTextEn =
    hFrom === hTo
      ? `House ${hFrom} (${mFrom.en})`
      : `House ${hFrom} (${mFrom.en}) and House ${hTo} (${mTo.en})`;

  let realLifeEffect: string;
  let doAction: string;
  let precautionAvoid: string;
  let remedy: string;

  if (pairMeta) {
    const coreHi = polarity === 'malefic' ? pairMeta.maleficHi : pairMeta.beneficHi;
    const coreEn = polarity === 'malefic' ? pairMeta.maleficEn : pairMeta.beneficEn;
    realLifeEffect = tr(
      mode,
      `${houseTextHi} में सक्रिय: ${coreHi}`,
      `${houseTextHinglish} par asar: ${coreEn}`,
      `Active across ${houseTextEn}: ${coreEn}`
    );
    doAction = tr(mode, pairMeta.doHi, pairMeta.doEn, pairMeta.doEn);
    precautionAvoid = tr(mode, pairMeta.avoidHi, pairMeta.avoidEn, pairMeta.avoidEn);
    remedy = tr(mode, pairMeta.remedyHi, pairMeta.remedyEn, pairMeta.remedyEn);
  } else if (polarity === 'benefic') {
    realLifeEffect = tr(
      mode,
      `${houseTextHi} के बीच शुभ ऊर्जा प्रवाह: कार्य आसान बनते हैं, सही समय पर मदद मिलती है और निर्णय स्पष्ट रहते हैं।`,
      `${houseTextHinglish} mein shubh flow hai: kaam smoothly aage badhega aur sahi support milega.`,
      `Smooth harmonic flow between ${houseTextEn}: tasks advance naturally, support arrives on time, and decisions stay clear.`
    );
    doAction = tr(
      mode,
      'रुके काम आगे बढ़ाएँ, रचनात्मक चर्चा करें और सकारात्मक अवसर स्वीकार करें।',
      'Ruke hue kaam aage badhayein aur achhe opportunities ko haan kahein.',
      'Advance pending plans, initiate constructive talks, and accept helpful opportunities.'
    );
    precautionAvoid = tr(
      mode,
      'शुभ समय में आलस्य या ज़रूरत से ज़्यादा वादे करने से बचें; प्राथमिकता तय रखें।',
      'Overconfidence ya laziness mein kaam kal par na taalein.',
      'Avoid complacency or taking on too many parallel promises at once.'
    );
    remedy = tr(
      mode,
      'कार्य आरंभ से पहले इष्ट स्मरण और किसी सहयोगी के प्रति आभार प्रकट करें।',
      'Kaam shuru karne se pehle shant man se focus set karein.',
      'Start key tasks with clear intent and express appreciation to collaborators.'
    );
  } else if (polarity === 'malefic') {
    realLifeEffect = tr(
      mode,
      `${houseTextHi} पर तनावपूर्ण प्रभाव: अनावश्यक देरी, गलतफहमी, जल्दबाज़ी में निर्णय या मानसिक थकान महसूस हो सकती है।`,
      `${houseTextHinglish} par pressure: delay, misunderstanding ya jaldbazi mein galat decision ka risk hai.`,
      `Friction across ${houseTextEn}: watch for avoidable delays, miscommunication, rushed decisions, or nervous fatigue.`
    );
    doAction = tr(
      mode,
      'धीमी और क्रमबद्ध गति रखें, हर निर्णय के तथ्य दोबारा जाँचें और कठिन बातचीत लिखकर स्पष्ट करें।',
      'Slow pace rakhein, facts double-check karein aur zaroori baat likh kar clear karein.',
      'Slow your pace, double-check details in writing, and verify expectations before acting.'
    );
    precautionAvoid = tr(
      mode,
      'क्रोध में जवाब देने, बड़े वित्तीय जोखिम, विवाद या जल्दबाज़ी में कागज़ात हस्ताक्षर करने से बचें।',
      'Gusse mein react karne, bade financial risk ya bina padhe sign karne se bachein.',
      'Avoid reactive arguments, risky financial bets, or signing agreements in a hurry.'
    );
    remedy = tr(
      mode,
      'बोलने से पहले ५ गहरी साँसें लें, जल ग्रहण करें और शाम को सात्विक शांत विश्राम चुनें।',
      'Bolne se pehle 5 deep breaths lein aur shaam ko thoda rest zaroor karein.',
      'Take 5 slow breaths before responding to friction and protect evening rest.'
    );
  } else {
    realLifeEffect = tr(
      mode,
      `${houseTextHi} सक्रिय हो रहे हैं—प्रयास और अनुशासन के अनुसार परिणाम शुभ या दबावपूर्ण मोड़ ले सकते हैं।`,
      `${houseTextHinglish} active hain—aapki planning par result depend karega.`,
      `${houseTextEn} are activated—outcomes depend closely on calm preparation and balanced pacing.`
    );
    doAction = tr(
      mode,
      'पहले से तय समय-सारिणी पर टिके रहें और प्राथमिकता वाले १–२ कार्य ही पूरे करें।',
      'Apne main 1–2 priorities par steady focus rakhein.',
      'Stick to a structured schedule and complete 1–2 top-priority tasks thoroughly.'
    );
    precautionAvoid = tr(
      mode,
      'एक साथ कई अनिश्चित काम खोलने या अनावश्यक तुलना में ऊर्जा गँवाने से बचें।',
      'Ek saath bahut saare naye kaam kholne se bachein.',
      'Avoid scattering focus across too many side commitments.'
    );
    remedy = tr(
      mode,
      'प्रातः १० मिनट योजना-लेखन व ध्यान करें।',
      'Subah 10 minute din ki planning likh kar shuru karein.',
      'Spend 10 minutes writing your top priorities before opening messages.'
    );
  }

  return {
    polarity,
    badgeLabel,
    severityScore,
    domains,
    realLifeEffect,
    doAction,
    precautionAvoid,
    remedy,
  };
}

export function buildPlanetQuickGuidance(
  node: ObservatoryPlanetNode,
  tel: ObservatoryPlanetTelemetry | undefined,
  mode: AppLanguageMode
): PracticalEffectGuidance {
  const polarity: PracticalPolarity =
    tel?.isCombust || tel?.inPlanetaryWarWith || node.personalTone === 'sanyam'
      ? 'malefic'
      : node.personalTone === 'shubh'
        ? 'benefic'
        : 'balanced';

  const hInfo = HOUSE_REAL_LIFE_MAP[Math.max(1, Math.min(12, node.house))] ?? HOUSE_REAL_LIFE_MAP[1];
  const reasons: string[] = [];
  if (tel?.isCombust) {
    reasons.push(tr(mode, 'सूर्य से अस्त (बल में कमी)', 'Combust (Sun ke kareeb)', 'Combust near Sun'));
  }
  if (tel?.inPlanetaryWarWith) {
    reasons.push(tr(mode, 'ग्रह युद्ध (तीव्र घर्षण)', 'Planetary War', 'Graha Yuddha (Planetary War)'));
  }
  if (node.isRetrograde) {
    reasons.push(tr(mode, 'वक्री गति (पुनर्विचार योग)', 'Vakri / Retrograde', 'Retrograde (Review phase)'));
  }
  if (node.isVargottama) {
    reasons.push(tr(mode, 'वर्गोत्तम (अत्यंत सुदृढ़)', 'Vargottama Strong', 'Vargottama (High Strength)'));
  }

  const reasonStr = reasons.length > 0 ? `${reasons.join(' · ')} — ` : '';
  const realLifeEffect = `${reasonStr}${tr(mode, hInfo.hi, hInfo.hinglish, hInfo.en)}${
    node.personalImpactHi
      ? ` · ${mode === 'en' ? node.personalImpactEn : node.personalImpactHi}`
      : ''
  }`;

  const doAction =
    polarity === 'benefic'
      ? tr(
          mode,
          `इस ग्रह के गुणों (${hInfo.hi}) से जुड़े काम आत्मविश्वास से आगे बढ़ाएँ।`,
          `${hInfo.hinglish} se jude kaam aage badhayein.`,
          `Lean confidently into ${hInfo.en.toLowerCase()} initiatives today.`
        )
      : tr(
          mode,
          `${hInfo.hi} के मामलों में धीरज रखें, दोबारा समीक्षा करें और छोटे कदम लें।`,
          `${hInfo.hinglish} mein jaldbazi na karein aur steps re-check karein.`,
          `Review details twice and move deliberately in ${hInfo.en.toLowerCase()} matters.`
        );

  const precautionAvoid =
    polarity === 'malefic'
      ? tr(
          mode,
          tel?.isCombust
            ? 'अहंकार, थकान या जल्दबाज़ी के निर्णय टालें; स्पष्ट प्रमाण के बिना भरोसा न करें।'
            : node.isRetrograde
              ? 'नए जोखिम भरे अनुबंध से पहले पुरानी गलतियों की समीक्षा अवश्य करें।'
              : 'तीखे विवाद, आवेग और अनियोजित खर्च से बचें।',
          'Jaldbazi, ego clash ya bina check kiye bade commitment se bachein.',
          tel?.isCombust
            ? 'Avoid ego friction, overexertion, or opaque promises while visibility is weak.'
            : node.isRetrograde
              ? 'Avoid rushing brand-new contracts before resolving past follow-ups.'
              : 'Avoid heated debates, impulsive commitments, or unbudgeted spending.'
        )
      : tr(
          mode,
          'अनुकूल समय में अति-उत्साह या अनुशासन ढीला करने से बचें।',
          'Achhe samay mein overconfidence ya routine bigadne se bachein.',
          'Avoid overpromising or dropping daily structure during smooth periods.'
        );

  const remedy =
    polarity === 'malefic'
      ? tr(
          mode,
          'संबंधित ग्रह का मंत्र जप/ध्यान करें व जल व श्वास पर ध्यान दें।',
          'Shant man se saans par dhyan dein aur simple charity/prayer karein.',
          'Keep hydrated, take a mindful pause before commitments, and favor simplicity.'
        )
      : tr(
          mode,
          'इस शुभ ऊर्जा का उपयोग सार्थक कार्य और सहयोग में करें।',
          'Is shubh energy ko productive kaam aur help mein lagayein.',
          'Invest this constructive clarity into meaningful work and kindness.'
        );

  return {
    polarity,
    badgeLabel: getPolarityBadgeLabel(polarity, mode),
    severityScore: polarity === 'malefic' ? 78 : polarity === 'benefic' ? 72 : 55,
    domains: [
      {
        id: hInfo.domain,
        label: tr(mode, DOMAIN_LABELS[hInfo.domain].hi, DOMAIN_LABELS[hInfo.domain].hinglish, DOMAIN_LABELS[hInfo.domain].en),
      },
    ],
    realLifeEffect,
    doAction,
    precautionAvoid,
    remedy,
  };
}

export function buildSkyConditionAlerts(params: {
  nodes: ObservatoryPlanetNode[];
  telemetryByPlanet?: Record<PlanetKey, ObservatoryPlanetTelemetry>;
  grahanStatus?: ObservatoryGrahanStatus;
  sadeSatiZones?: ObservatorySadeSatiZones;
  inRahuKaal?: boolean;
  inAbhijit?: boolean;
  mode: AppLanguageMode;
}): SkyConditionAlert[] {
  const { nodes, telemetryByPlanet, grahanStatus, sadeSatiZones, inRahuKaal, inAbhijit, mode } = params;
  const alerts: SkyConditionAlert[] = [];

  if (inRahuKaal) {
    alerts.push({
      id: 'rahu-kaal-now',
      polarity: 'malefic',
      badgeLabel: getPolarityBadgeLabel('malefic', mode),
      title: tr(mode, 'राहुकाल सक्रिय (अशुभ मुहूर्त खंड)', 'Rahu Kaal Active Right Now', 'Rahu Kaal Active Window'),
      astroReason: tr(mode, 'सूर्योदय-आधारित दैनिक वर्जित समय', 'Daily inauspicious solar segment', 'Daily solar caution segment'),
      realLifeEffect: tr(
        mode,
        'नई शुरुआत, शुभ खरीदारी या औपचारिक समझौते में भ्रम, देरी या अनपेक्षित रुकावट आ सकती है।',
        'Nayi shuruat ya deals mein confusion aur delay ho sakta hai.',
        'New launches, major purchases, or formal signings may hit avoidable confusion or delays.'
      ),
      doAction: tr(
        mode,
        'नियमित रूटीन काम, शोध, सफाई, योजना-समीक्षा और मंत्र/ध्यान जारी रखें।',
        'Routine kaam, research aur pending review continue rakhein.',
        'Stick to routine work, research, auditing, and quiet planning.'
      ),
      precautionAvoid: tr(
        mode,
        'नया अनुबंध, यात्रा आरंभ, बड़े लेनदेन और मांगलिक निर्णय अभी टालें।',
        'Naya agreement, shubh yatra ya bada payment abhi taal dein.',
        'Avoid signing new contracts, launching journeys, or making major financial transfers now.'
      ),
      remedy: tr(mode, 'राहुकाल समाप्ति की प्रतीक्षा करें; जल पीकर शांत रहें।', 'Rahu Kaal khatam hone ka wait karein.', 'Wait for the next auspicious Muhurat slot before signing.'),
    });
  } else if (inAbhijit) {
    alerts.push({
      id: 'abhijit-now',
      polarity: 'benefic',
      badgeLabel: getPolarityBadgeLabel('benefic', mode),
      title: tr(mode, 'अभिजित मुहूर्त सक्रिय (सर्वश्रेष्ठ शुभ योग)', 'Abhijit Muhurat Active', 'Abhijit Muhurat Active'),
      astroReason: tr(mode, 'मध्याह्न सूर्य-बल का विजयी मुहूर्त', 'Midday solar peak window', 'Midday solar zenith Muhurat'),
      realLifeEffect: tr(
        mode,
        'महत्वपूर्ण कॉल, प्रोजेक्ट लॉन्च, आवेदन और सकारात्मक निर्णय के लिए अत्यंत अनुकूल समय।',
        'Important calls, application aur naye kaam shuru karne ke liye best time.',
        'Peak window for decisive calls, important submissions, and constructive launches.'
      ),
      doAction: tr(
        mode,
        'आज का सबसे ज़रूरी कार्य, महत्वपूर्ण संदेश या शुभ आरंभ अभी करें।',
        'Aaj ka sabse important kaam abhi shuru karein.',
        'Tackle your highest-priority milestone or important outreach right now.'
      ),
      precautionAvoid: tr(
        mode,
        'अभिजित समय को व्यर्थ विवाद या टालमटोल में न गँवाएँ।',
        'Is shubh samay ko faltu debate mein waste na karein.',
        'Avoid wasting this brief midday peak on distractions or trivial debates.'
      ),
      remedy: tr(mode, 'ईश्वर स्मरण कर कार्य आरंभ करें।', 'Positive intention ke saath start karein.', 'Begin with calm clarity and gratitude.'),
    });
  }

  if (grahanStatus?.hasEclipseWindow) {
    alerts.push({
      id: 'grahan-window',
      planetKey: 'rahu',
      polarity: 'malefic',
      badgeLabel: getPolarityBadgeLabel('malefic', mode),
      title: tr(mode, 'ग्रहण छाया निकटता (राहु-केतु संवेदनशीलता)', 'Eclipse Node Proximity', 'Eclipse Shadow Proximity'),
      astroReason: mode === 'en' ? grahanStatus.labelEn : grahanStatus.labelHi,
      realLifeEffect: tr(
        mode,
        'भावनात्मक उतार-चढ़ाव, आँखों/सिर पर भारीपन या निर्णयों में अस्पष्टता रह सकती है।',
        'Mood swings ya decisions mein dhundhlapan reh sakta hai.',
        'Heightened emotional sensitivity, subtle fatigue, or cloudy judgement around big choices.'
      ),
      doAction: tr(
        mode,
        'ध्यान, हल्का सुपाच्य भोजन और अधूरे काम समेटने पर ध्यान दें।',
        'Dhyan, halka bhojan aur pending kaam sametne par focus karein.',
        'Prioritize light meals, calm reflection, and tying up existing loose ends.'
      ),
      precautionAvoid: tr(
        mode,
        'आवेशपूर्ण फैसले, नया निवेश और विवादित चर्चाएँ टालें।',
        'Emotional decisions, naya investment aur bahas se bachein.',
        'Avoid irreversible decisions, high-stakes trades, or heated debates.'
      ),
      remedy: tr(mode, 'महामृत्युंजय या गायत्री जप व स्वच्छ जल का सेवन।', 'Gayatri mantra aur rest apnayein.', 'Rest eyes, hydrate well, and delay major commitments by 24–48h.'),
    });
  }

  if (
    sadeSatiZones &&
    (sadeSatiZones.activeStatusEn.includes('Sade-Sati Phase') ||
      sadeSatiZones.activeStatusEn.includes('Shani Dhaiya'))
  ) {
    alerts.push({
      id: 'sade-sati-zone',
      planetKey: 'saturn',
      polarity: 'malefic',
      badgeLabel: getPolarityBadgeLabel('malefic', mode),
      title: mode === 'en' ? sadeSatiZones.activeStatusEn : sadeSatiZones.activeStatusHi,
      astroReason: tr(mode, 'चन्द्र राशि के सापेक्ष शनि गोचर चक्र', 'Saturn transit relative to Natal Moon', 'Saturn transit across Natal Moon band'),
      realLifeEffect: tr(
        mode,
        'कार्य-जिम्मेदारियाँ बढ़ती हैं, मेहनत का फल थोड़ा विलंब से पर स्थायी रूप से मिलता है; मन पर गंभीर दबाव संभव।',
        'Mehnat zyada aur result thoda late milta hai; par kaam pakka hota hai.',
        'Heavier responsibilities and slower timelines test patience, rewarding steady discipline and realism.'
      ),
      doAction: tr(
        mode,
        'समय-निष्ठा, वित्तीय अनुशासन, पर्याप्त नींद और बड़ों/कर्मचारियों से विनम्र व्यवहार रखें।',
        'Time discipline, savings aur staff/elders ke saath humble behaviour rakhein.',
        'Maintain strict routines, conservative finances, sound sleep, and respectful humility.'
      ),
      precautionAvoid: tr(
        mode,
        'शॉर्टकट, अहंकार, अनावश्यक कर्ज और निराशा में बड़ा बदलाव करने से बचें।',
        'Shortcuts, ego, bina soche loan aur frustration mein job/relation change se bachein.',
        'Avoid shortcuts, unnecessary debt, stubborn ego, or quitting commitments out of fatigue.'
      ),
      remedy: tr(mode, 'शनिवार को तिल-तेल दीप या जरूरतमंद की सहायता करें।', 'Shaniwar ko sewa ya daan karein.', 'Keep promises faithfully and assist elders or workers patiently.'),
    });
  }

  if (telemetryByPlanet) {
    nodes.forEach((n) => {
      const tel = telemetryByPlanet[n.key];
      if (!tel) return;
      if (tel.isCombust) {
        alerts.push({
          id: `combust-${n.key}`,
          planetKey: n.key,
          polarity: 'malefic',
          badgeLabel: getPolarityBadgeLabel('malefic', mode),
          title: tr(
            mode,
            `${n.nameHi} अस्त अवस्था (${tel.sunSeparationDeg.toFixed(1)}° सूर्य-सामीप्य)`,
            `${n.nameEn.split(' ')[0]} Combust (${tel.sunSeparationDeg.toFixed(1)}° from Sun)`,
            `${n.nameEn.split(' ')[0]} Combust (${tel.sunSeparationDeg.toFixed(1)}° from Sun)`
          ),
          astroReason: tr(mode, `सूर्य के तेज़ से ग्रह-बल क्षीण · भाव ${n.house}`, `Solar glare weakens expression · H${n.house}`, `Solar glare weakens planet · House ${n.house}`),
          realLifeEffect: tr(
            mode,
            `${n.nameHi} से जुड़े विषय (भाव ${n.house}) अपेक्षा से धीमे चल सकते हैं या आपके योगदान की अनदेखी हो सकती है।`,
            `${n.nameEn.split(' ')[0]} (House ${n.house}) ke results thode dab sakte hain.`,
            `${n.nameEn.split(' ')[0]}'s themes (House ${n.house}) feel muted or overshadowed by authority/urgency.`
          ),
          doAction: tr(
            mode,
            'पर्दे के पीछे तैयारी पुख्ता रखें और अपने काम का लिखित प्रमाण सहेजें।',
            'Silent preparation strong rakhein aur work proofs save karein.',
            'Prepare quietly behind the scenes and document contributions clearly.'
          ),
          precautionAvoid: tr(
            mode,
            'श्रेय लेने की जल्दबाज़ी या वरिष्ठों से सीधी तकरार टालें।',
            'Credit ke liye turant clash ya ego battle se bachein.',
            'Avoid forcing visibility or fighting ego battles for immediate credit.'
          ),
          remedy: tr(mode, 'सूर्योदय के समय शांत प्राणायाम करें।', 'Subah shant pranayama karein.', 'Let results speak over a few days rather than pushing now.'),
        });
      }
      if (tel.inPlanetaryWarWith) {
        alerts.push({
          id: `war-${n.key}`,
          planetKey: n.key,
          polarity: 'malefic',
          badgeLabel: getPolarityBadgeLabel('malefic', mode),
          title: tr(
            mode,
            `${n.nameHi} ग्रह युद्ध (${tel.warOrbDeg?.toFixed(2) ?? '0.8'}° अति-निकटता)`,
            `${n.nameEn.split(' ')[0]} in Planetary War`,
            `${n.nameEn.split(' ')[0]} Graha Yuddha (Planetary War)`
          ),
          astroReason: tr(mode, `१° से कम देशांतर टकराव · भाव ${n.house}`, `<1° Planetary clash · House ${n.house}`, `<1° close conjunction clash · House ${n.house}`),
          realLifeEffect: tr(
            mode,
            'दो विपरीत प्राथमिकताएँ आपस में टकरा सकती हैं—मन में असमंजस या अचानक बहस की स्थिति।',
            'Do priorities mein clash ya achanak behes ho sakti hai.',
            'Competing priorities collide cleanly—watch for indecisiveness or sudden friction.'
          ),
          doAction: tr(
            mode,
            'एक बार में एक ही लक्ष्य चुनें और निर्णय २४ घंटे टालकर ठंडे दिमाग से लें।',
            'Ek time par ek focus rakhein aur major decision 24h baad lein.',
            'Pick one clear priority at a time and sleep on big choices for 24 hours.'
          ),
          precautionAvoid: tr(
            mode,
            'द्वंद्व या क्रोध में किसी समझौते को तोड़ने से बचें।',
            'Gusse mein koi deal ya rishta todne se bachein.',
            'Avoid ultimatums, aggressive negotiations, or hasty commitments.'
          ),
          remedy: tr(mode, 'मौन व जल-सेवन से मानसिक संतुलन बनाए रखें।', 'Thoda maun aur pani ke saath shaant rahein.', 'De-escalate tense threads and postpone decisive talks briefly.'),
        });
      }
      if (tel.isStationary && n.key !== 'rahu' && n.key !== 'ketu') {
        alerts.push({
          id: `stn-${n.key}`,
          planetKey: n.key,
          polarity: 'balanced',
          badgeLabel: tr(mode, 'स्तम्भी तीव्रता · Stationary', 'Stationary High Focus', 'Stationary Peak Intensity'),
          title: tr(
            mode,
            `${n.nameHi} स्तम्भी अवस्था (दिशा परिवर्तन बिंदु)`,
            `${n.nameEn.split(' ')[0]} Stationary Pivot`,
            `${n.nameEn.split(' ')[0]} Stationary Turn`
          ),
          astroReason: tr(mode, `दैनिक गति अत्यंत धीमी (${tel.speedDegPerDay.toFixed(2)}°/दिन) · भाव ${n.house}`, `Near-zero speed · House ${n.house}`, `Near-zero daily speed · House ${n.house}`),
          realLifeEffect: tr(
            mode,
            `भाव ${n.house} का विषय अत्यंत केंद्रित होकर जीवन में प्रमुख मोड़ या पुरानी बात की वापसी ला सकता है।`,
            `House ${n.house} ke topics par deep turning point aa sakta hai.`,
            `House ${n.house} themes intensify sharply, spotlighting a turning point or delayed realization.`
          ),
          doAction: tr(
            mode,
            'संबंधित विषय पर गहन समीक्षा करें और नए सिरे से सुधार लागू करें।',
            'Is topic ka deep review karke sudhar laayein.',
            'Audit ongoing systems in this life area and refine your long-term strategy.'
          ),
          precautionAvoid: tr(
            mode,
            'जल्दबाज़ी में अंतिम निर्णय सुनाने से बचें जब तक धुंध छँट न जाए।',
            'Jab tak clarity na aaye tab tak final decision na sunayein.',
            'Avoid locking in rigid conclusions while direction is shifting.'
          ),
          remedy: tr(mode, 'नोटबुक में लाभ-हानि लिखकर स्पष्टता पाएँ।', 'Pros aur cons likh kar clarity paayein.', 'Write down pros and cons carefully before acting.'),
        });
      }
    });
  }

  return alerts;
}
