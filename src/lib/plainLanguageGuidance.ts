/**
 * ============================================================================
 * PLAIN-LANGUAGE & DAILY-LIFE IMPLEMENTATION GUIDANCE REGISTRY
 * ============================================================================
 * Translates classical Jyotish terms (Planets, Houses, SAV Bindus, Dashas,
 * Yogas, Doshas, Ashtakoota, Panchang limbs) into everyday human language plus
 * practical daily routine steps modeled after All-Shastra Time-Span Verdict.
 */

import type { PlanetKey } from './vedicKundali';

export interface PlainGuideEntry {
  plainMeaningHi: string;
  plainMeaningEn: string;
  dailyLifeStepHi: string;
  dailyLifeStepEn: string;
}

const PLANET_PLAIN_GUIDES: Record<PlanetKey, PlainGuideEntry> = {
  sun: {
    plainMeaningHi: 'सूर्य आत्मविश्वास, सम्मान, पिता और कार्यक्षेत्र में नेतृत्व क्षमता को दर्शाता है।',
    plainMeaningEn: 'Sun governs self-confidence, authority, reputation, and leadership clarity.',
    dailyLifeStepHi: 'सुबह सूर्योदय के १ घंटे भीतर सूर्य को जल अर्पित करें, कमर सीधी रखकर काम करें और अपनी बात संक्षिप्त व स्पष्ट रखें।',
    dailyLifeStepEn: 'Get 10 minutes of morning sunlight, maintain upright posture, and speak concisely when leading.',
  },
  moon: {
    plainMeaningHi: 'चन्द्रमा मन की शांति, भावनाएँ, माता से संबंध, नींद और रोज़मर्रा के मूड का कारक है।',
    plainMeaningEn: 'Moon shapes emotional steadiness, mood, sleep quality, home warmth, and intuition.',
    dailyLifeStepHi: 'दिनभर पर्याप्त पानी पिएँ, मन घबराने पर ५ गहरी साँसें लें और रात को शांत मन से समय पर सोएँ।',
    dailyLifeStepEn: 'Stay hydrated, take 5 slow breaths before reacting emotionally, and protect calm sleep hours.',
  },
  mars: {
    plainMeaningHi: 'मंगल शारीरिक साहस, ऊर्जा, ज़मीन-जायदाद, पहल करने की शक्ति और क्रोध नियंत्रण दिखाता है।',
    plainMeaningEn: 'Mars drives physical stamina, courage, property matters, initiative, and temper control.',
    dailyLifeStepHi: 'सुबह २० मिनट तेज टहलना या व्यायाम करें ताकि ऊर्जा सही दिशा में लगे; गुस्से में तुरंत जवाब न दें।',
    dailyLifeStepEn: 'Channel energy into a 20-minute morning workout and pause before sending heated replies.',
  },
  mercury: {
    plainMeaningHi: 'बुध बोलने की कला, बुद्धि, हिसाब-किताब, व्यापार, लिखा-पढ़ी और सीखने की गति बताता है।',
    plainMeaningEn: 'Mercury rules communication, math, commerce, contracts, learning, and sharp wit.',
    dailyLifeStepHi: 'महत्वपूर्ण ईमेल/बिल भेजने से पहले दो बार पढ़ें, काम की सूची लिखकर रखें और मीठा-संयमित बोलें।',
    dailyLifeStepEn: 'Proofread numbers and emails twice, keep a written checklist, and choose diplomatic words.',
  },
  jupiter: {
    plainMeaningHi: 'बृहस्पति विवेक, सही सलाह, धर्म-नैतिकता, संतान सुख, बचत और दीर्घकालीन भाग्य बढ़ाता है।',
    plainMeaningEn: 'Jupiter brings wisdom, sound mentors, ethics, financial growth, and steady good fortune.',
    dailyLifeStepHi: 'बड़ों या अनुभवी व्यक्ति से सलाह लें, कुछ नई ज्ञानवर्धक पुस्तक पढ़ें और जरूरतमंद छात्र की मदद करें।',
    dailyLifeStepEn: 'Seek advice from an experienced mentor, read something uplifting, and teach or help someone.',
  },
  venus: {
    plainMeaningHi: 'शुक्र दांपत्य प्रेम, आराम, कला-सौंदर्य, वाहन सुख, मिलनसार स्वभाव और धन-वैभव देता है।',
    plainMeaningEn: 'Venus governs partnership harmony, comfort, creativity, aesthetics, grace, and income flow.',
    dailyLifeStepHi: 'अपने काम करने व रहने की जगह साफ-सुंदर रखें, जीवनसाथी/मित्रों की सराहना करें और साफ़ वस्त्र पहनें।',
    dailyLifeStepEn: 'Keep your desk tidy and pleasant, express appreciation to loved ones, and invest in neat presentation.',
  },
  saturn: {
    plainMeaningHi: 'शनि अनुशासन, धैर्य, लंबी मेहनत का पक्का फल, न्याय और ज़िम्मेदारी सिखाता है।',
    plainMeaningEn: 'Saturn rewards discipline, patience, consistent hard work, ethics, and long-term durability.',
    dailyLifeStepHi: 'आलस्य छोड़कर रोज़ का काम समय पर निपटाएँ, सहकर्मियों से विनम्र रहें और पुराने बकाया काम पूरे करें।',
    dailyLifeStepEn: 'Show up on time, finish pending backlog patiently, and treat service staff with genuine respect.',
  },
  rahu: {
    plainMeaningHi: 'राहु बड़ी महत्वाकांक्षा, नई तकनीक, अनजान क्षेत्रों में अवसर और अचानक बदलाव की ऊर्जा लाता है।',
    plainMeaningEn: 'Rahu brings bold ambition, technology, unconventional paths, and sudden shifts—needing clarity.',
    dailyLifeStepHi: 'अफवाह या शॉर्टकट से बचें, किसी भी बड़े वादे की तथ्य-जाँच करें और डिजिटल स्क्रीन का समय सीमित रखें।',
    dailyLifeStepEn: 'Verify facts before trusting hype, avoid shortcuts, and set clear limits on distracting screen time.',
  },
  ketu: {
    plainMeaningHi: 'केतु गहरी समझ, बारीक शोध, वैराग्य, अंतर्ज्ञान और दिखावे से दूर रहकर असली काम करवाता है।',
    plainMeaningEn: 'Ketu deepens research focus, intuition, detachment from ego drama, and quiet mastery.',
    dailyLifeStepHi: 'रोज़ १० मिनट मौन व ध्यान में बैठें, एकाग्र शोध/पढ़ाई करें और परिणाम की अत्यधिक चिंता छोड़ दें।',
    dailyLifeStepEn: 'Take 10 quiet mindful minutes daily, work deeply without seeking applause, and let go of over-control.',
  },
};

export function getPlanetPlainGuide(key: PlanetKey): PlainGuideEntry {
  return PLANET_PLAIN_GUIDES[key] ?? PLANET_PLAIN_GUIDES.sun;
}

const HOUSE_DOMAIN_PLAIN_HI: Record<number, string> = {
  1: 'स्वयं का स्वास्थ्य, आत्मविश्वास, व्यक्तित्व और नई शुरुआत',
  2: 'बचत धन, वाणी की मिठास और पारिवारिक माहौल',
  3: 'साहस, छोटे प्रयास, यात्रा, भाई-बहन और संवाद कौशल',
  4: 'घर का सुख, माता, वाहन, ज़मीन और मन की शांति',
  5: 'बुद्धि, रचनात्मकता, पढ़ाई, संतान और सही निर्णय',
  6: 'रोग-प्रतिरोध, रोज़ की मेहनत, नौकरी-सेवा और कर्ज/विवाद समाधान',
  7: 'विवाह, जीवनसाथी, साझेदारी और ग्राहकों से संबंध',
  8: 'अचानक बदलाव, गहरा शोध, बीमा/पैतृक धन और धैर्य परीक्षा',
  9: 'भाग्य सहयोग, गुरु मार्गदर्शन, उच्च शिक्षा और लंबी यात्रा',
  10: 'करियर, पद-प्रतिष्ठा, कर्म और समाज में पहचान',
  11: 'आय में वृद्धि, लाभ, बड़े लक्ष्य की पूर्ति और मित्र सहयोग',
  12: 'खर्च नियंत्रण, विदेश संपर्क, दान, नींद और विश्राम',
};

const HOUSE_DOMAIN_PLAIN_EN: Record<number, string> = {
  1: 'Personal vitality, confidence, mindset, and fresh starts',
  2: 'Savings, speech diplomacy, and family warmth',
  3: 'Initiative, short trips, skills, and everyday communication',
  4: 'Home peace, mother’s comfort, vehicles, and emotional grounding',
  5: 'Creativity, learning, children, and smart decision-making',
  6: 'Daily routine, health recovery, work service, and resolving disputes',
  7: 'Marriage, spouse harmony, business partnerships, and client trust',
  8: 'Deep transitions, research, shared finances, and resilience',
  9: 'Luck support, mentors, higher learning, and meaningful travel',
  10: 'Career growth, authority, public image, and visible results',
  11: 'Income gains, fulfilled goals, bonuses, and supportive networks',
  12: 'Expense control, restful sleep, charity, and foreign/remote links',
};

export function getAshtakavargaHouseGuide(
  houseNum: number,
  savBindus: number,
  isBavMode = false,
  bavScore = 4
): PlainGuideEntry {
  const hIdx = ((houseNum - 1) % 12) + 1;
  const domainHi = HOUSE_DOMAIN_PLAIN_HI[hIdx] ?? '';
  const domainEn = HOUSE_DOMAIN_PLAIN_EN[hIdx] ?? '';

  if (isBavMode) {
    if (bavScore >= 5) {
      return {
        plainMeaningHi: `सरल अर्थ: इस ग्रह का ${bavScore}/8 बल बताता है कि जब यह ग्रह भाव ${hIdx} (${domainHi}) से गुजरेगा, तो काम अपेक्षाकृत कम मेहनत में सहज बनेंगे।`,
        plainMeaningEn: `Plain meaning: ${bavScore}/8 BAV means transits through House ${hIdx} (${domainEn}) give smooth cooperation and reliable progress.`,
        dailyLifeStepHi: `इस विषय (${domainHi}) से जुड़े रुके काम आगे बढ़ाएँ और समय का पूरा लाभ उठाएँ।`,
        dailyLifeStepEn: `Advance pending goals tied to ${domainEn} while this transit house offers strong support.`,
      };
    }
    return {
      plainMeaningHi: `सरल अर्थ: ${bavScore}/8 बल संकेत देता है कि भाव ${hIdx} (${domainHi}) में ग्रह गोचर के समय धैर्य व अतिरिक्त तैयारी से काम लेना बेहतर होगा।`,
      plainMeaningEn: `Plain meaning: ${bavScore}/8 BAV asks for extra preparation and patience when transits activate House ${hIdx} (${domainEn}).`,
      dailyLifeStepHi: `इस क्षेत्र में जल्दबाज़ी न करें—हर काम की योजना लिखकर और समय से पहले शुरू करें।`,
      dailyLifeStepEn: `Avoid rushing matters in ${domainEn}; plan checklists ahead and confirm details twice.`,
    };
  }

  if (savBindus >= 30) {
    return {
      plainMeaningHi: `सरल अर्थ: भाव ${hIdx} में ${savBindus} बिंदु (२८ से ऊपर) होने का मतलब है कि '${domainHi}' आपके जीवन का प्राकृतिक मजबूत पक्ष है—ग्रह यहाँ से गुजरते हुए शुभ फल बढ़ाते हैं।`,
      plainMeaningEn: `Plain meaning: ${savBindus} SAV points (above the 28-point benchmark) make House ${hIdx} (${domainEn}) a natural lifelong strength.`,
      dailyLifeStepHi: `अपने मुख्य लक्ष्य व बड़ी पहल '${domainHi}' से जोड़कर रखें; यहाँ की गई मेहनत दोगुना परिणाम देती है।`,
      dailyLifeStepEn: `Lean confidently into ${domainEn}—consistent effort in this life area delivers strong returns.`,
    };
  }
  if (savBindus >= 26) {
    return {
      plainMeaningHi: `सरल अर्थ: भाव ${hIdx} में ${savBindus} संतुलित बिंदु हैं—'${domainHi}' क्षेत्र आपकी नियमित लगन और समझदारी से स्थिर व अच्छा परिणाम देता रहेगा।`,
      plainMeaningEn: `Plain meaning: ${savBindus} SAV points indicate balanced capacity in House ${hIdx} (${domainEn})—steady habits keep results positive.`,
      dailyLifeStepHi: `'${domainHi}' में छोटे-छोटे दैनिक सुधार जारी रखें; अचानक उतार-चढ़ाव नहीं आएगा।`,
      dailyLifeStepEn: `Maintain steady weekly routines in ${domainEn} to turn balanced capacity into reliable gains.`,
    };
  }
  return {
    plainMeaningHi: `सरल अर्थ: भाव ${hIdx} में ${savBindus} बिंदु (२८ से कम) बताते हैं कि '${domainHi}' में बिना सोचे जोखिम लेने से काम अटक सकता है—यहाँ सावधानी और अनुशासन ही कुंजी है।`,
    plainMeaningEn: `Plain meaning: ${savBindus} SAV points (below 28) mean House ${hIdx} (${domainEn}) works best with structured care rather than impulsive leaps.`,
    dailyLifeStepHi: `'${domainHi}' से जुड़े फैसलों में अनुभवी सलाह लें, लिखित नियम रखें और धीरे-धीरे कदम बढ़ाएँ।`,
    dailyLifeStepEn: `Move deliberately in ${domainEn}—consult trusted experts, double-check documents, and avoid rushing.`,
  };
}

export function getDashaDailyAdvice(planetKey: PlanetKey): PlainGuideEntry {
  const base = getPlanetPlainGuide(planetKey);
  return {
    plainMeaningHi: `वर्तमान दशा का सरल अर्थ: जीवन की मुख्य धुरी इस समय ${base.plainMeaningHi}`,
    plainMeaningEn: `Plain Dasha Meaning: right now your main life focus centers here — ${base.plainMeaningEn}`,
    dailyLifeStepHi: `दैनिक दिनचर्या में लागू करें: ${base.dailyLifeStepHi}`,
    dailyLifeStepEn: `Daily-Life Implementation: ${base.dailyLifeStepEn}`,
  };
}

export function getYogaOrDoshaDailyNote(isDosha: boolean, nameHi: string): PlainGuideEntry {
  if (!isDosha) {
    return {
      plainMeaningHi: `आम भाषा में: '${nameHi}' एक स्वाभाविक सहायक संयोग है—सही समय पर सही काम करने से यह आपकी पहचान और स्थिरता बढ़ाता है।`,
      plainMeaningEn: `In plain words: '${nameHi}' works like an extra tailwind whenever you back it up with steady real-world effort.`,
      dailyLifeStepHi: 'इसके पूर्ण फल के लिए आलस्य न करें, वाणी व आचरण साफ रखें और अपने गुणों का सक्रिय उपयोग करें।',
      dailyLifeStepEn: 'Activate this strength daily through punctual habits, ethical conduct, and visible initiative.',
    };
  }
  return {
    plainMeaningHi: `आम भाषा में: '${nameHi}' कोई डरने वाली चीज़ नहीं—यह बस बताता है कि जीवन के इस हिस्से में अधिक धैर्य और सचेत आदत अपनाने से बाधा स्वयं दूर हो जाती है।`,
    plainMeaningEn: `In plain words: '${nameHi}' is not a curse—it simply flags an area where calm patience and mindful habits prevent avoidable friction.`,
    dailyLifeStepHi: 'नियमित दिनचर्या, मीठा संवाद, सादा सात्त्विक जीवन और सरल घरेलू दान/सेवा इस प्रभाव को सहज शांत कर देते हैं।',
    dailyLifeStepEn: 'Steady daily routines, gentle speech, and simple acts of service neutralize friction naturally.',
  };
}

export function getGunaMilanDailyGuide(obtained: number, manglikCompatible: boolean): PlainGuideEntry {
  const strong = obtained >= 24;
  const moderate = obtained >= 18;
  return {
    plainMeaningHi: strong
      ? `सरल शब्दों में (${obtained}/36): स्वभाव, सोच और दैनिक जीवन की तालमेल क्षमता बहुत अच्छी है—आपसी समझ जल्दी बनेगी।`
      : moderate
        ? `सरल शब्दों में (${obtained}/36): यह एक संतुलित व चलने योग्य मिलान है—जहाँ छोटी-मोटी आदतों का अंतर संवाद और धैर्य से आसानी से सँभल जाता है।`
        : `सरल शब्दों में (${obtained}/36): स्वभाव व अपेक्षाओं में कुछ अंतर दिखता है, इसलिए शादी या साझेदारी से पहले खुलकर बातचीत और पारिवारिक समझदारी ज़रूरी है।`,
    plainMeaningEn: strong
      ? `In plain words (${obtained}/36): core temperament, values, and day-to-day rhythm align smoothly—mutual understanding comes naturally.`
      : moderate
        ? `In plain words (${obtained}/36): a workable, balanced match where minor style differences settle easily through honest communication.`
        : `In plain words (${obtained}/36): natural habits differ noticeably—clear expectations, patience, and family alignment beforehand are essential.`,
    dailyLifeStepHi: manglikCompatible
      ? 'रिश्ते में रोज़ाना १५ मिनट बिना मोबाइल शांत बातचीत, एक-दूसरे के परिवार का सम्मान और साझा निर्णय की आदत सुख बढ़ाती है।'
      : 'संवेदनशील विषयों पर तुरंत प्रतिक्रिया न दें, गुस्सा शांत होने पर बात करें और पारिवारिक बड़ों की सलाह से सामंजस्य रखें।',
    dailyLifeStepEn: manglikCompatible
      ? 'Build harmony daily with 15 screen-free minutes of listening, mutual family respect, and shared weekly planning.'
      : 'Pause before reacting during disagreements, align expectations calmly, and respect each other’s personal pace.',
  };
}
