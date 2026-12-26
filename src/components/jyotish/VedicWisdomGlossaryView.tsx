import { isHidden } from '../../data/unverifiedFeatures';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useMemo, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import {
  OfflinePanchangWisdomData,
  OfflineVedicInsightData,
  buildOfflinePanchangWisdom,
  buildOfflineVedicInsight,
} from '../../lib/offlineContentGenerators';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface VedicWisdomGlossaryViewProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

type GlossaryCategory =
  | 'all'
  | 'panchang'
  | 'kundali'
  | 'dasha'
  | 'behaviour'
  | 'muhurat';

interface GlossaryEntry {
  id: string;
  termHi: string;
  termEn: string;
  category: Exclude<GlossaryCategory, 'all'>;
  definitionHi: string;
  definitionEn: string;
  usageHi: string;
  usageEn: string;
}

const VEDIC_GLOSSARY: GlossaryEntry[] = ([
  {
    id: 'tithi',
    termHi: 'तिथि',
    termEn: 'Tithi',
    category: 'panchang',
    definitionHi: 'सूर्य और चन्द्रमा के मध्य प्रत्येक १२° का कोणीय अंतर एक तिथि कहलाता है; एक चान्द्र मास में ३० तिथियाँ होती हैं।',
    definitionEn: 'Each 12° longitudinal separation between Sun and Moon; 30 Tithis complete one lunar synodic month.',
    usageHi: 'व्रत, पर्व, जल-तत्व संतुलन और शुभ आरंभ के चयन में आधारभूत।',
    usageEn: 'Governs festivals, fasting days, emotional fluidity, and auspicious starts.',
  },
  {
    id: 'nakshatra',
    termHi: 'नक्षत्र',
    termEn: 'Nakshatra',
    category: 'panchang',
    definitionHi: '३६०° भचक्र के २७ बराबर खंड (प्रत्येक १३°२०′), जो आगे चार पादों (३°२०′) में बँटे हैं।',
    definitionEn: '27 lunar mansions of 13°20′ each across the 360° sidereal zodiac, subdivided into four 3°20′ Padas.',
    usageHi: 'जन्म स्वभाव, नामकरण अक्षर, विंशोत्तरी दशा और दैनिक मानसिक प्रवृत्ति का मुख्य सूचक।',
    usageEn: 'Drives natal temperament, baby naming syllables, Vimshottari Dasha, and daily mood rhythm.',
  },
  {
    id: 'yoga',
    termHi: 'नित्य योग',
    termEn: 'Nitya Yoga',
    category: 'panchang',
    definitionHi: 'सूर्य और चन्द्रमा के निरयण अंशों के योग को १३°२०′ से विभाजित करने पर प्राप्त २७ दैनिक योग (विष्कुम्भ से वैधृति)।',
    definitionEn: '27 daily solar-lunar combinations derived from the sum of sidereal Sun and Moon longitudes divided by 13°20′.',
    usageHi: 'दिन के वातावरण की सहजता, रचनात्मकता या सावधानी दर्शाता है।',
    usageEn: 'Indicates whether the day carries natural synergy, steadiness, or need for patience.',
  },
  {
    id: 'karana',
    termHi: 'करण',
    termEn: 'Karana',
    category: 'panchang',
    definitionHi: 'तिथि का आधा भाग (६° सूर्य-चन्द्र अंतर)। ७ चर करण (बव से विष्टि/भद्रा) और ४ स्थिर करण होते हैं।',
    definitionEn: 'Half of a Tithi (6° Sun-Moon angle), comprising 7 movable Karanas (including Bhadra/Vishti) and 4 fixed Karanas.',
    usageHi: 'कार्य की व्यावहारिक गति और भद्रा काल की पहचान में उपयोगी।',
    usageEn: 'Guides execution momentum and flags Bhadra (Vishti) windows requiring caution.',
  },
  {
    id: 'ayanamsa',
    termHi: 'अयनांश (चित्रापक्ष)',
    termEn: 'Ayanamsa (Lahiri)',
    category: 'panchang',
    definitionHi: 'सायन (Tropical) और निरयण (Sidereal) राशि चक्र के बीच का अयन-चलन अंतर (~२४°१४′)।',
    definitionEn: 'Precessional angular offset (~24°14′) between the Tropical zodiac and the fixed-star Vedic Sidereal zodiac.',
    usageHi: 'सटीक निरयण ग्रह स्थिति और पंचांग गणना का खगोलीय आधार।',
    usageEn: 'Anchors sidereal planetary longitudes to fixed constellations like Chitra (Spica).',
  },
  {
    id: 'lagna',
    termHi: 'लग्न (प्रथम भाव)',
    termEn: 'Lagna (Ascendant)',
    category: 'kundali',
    definitionHi: 'जन्म के ठीक क्षण और स्थान पर पूर्वी क्षितिज में उदित होती राशि, जो कुंडली का प्रथम भाव बनती है।',
    definitionEn: 'The zodiac sign rising on the eastern horizon at the exact birth moment and location, forming House 1.',
    usageHi: 'शारीरिक ऊर्जा, जीवन-दृष्टिकोण, निर्णय शैली और सभी १२ भावों की धुरी।',
    usageEn: 'Defines vitality, outward demeanor, life path, and the framework of all 12 houses.',
  },
  {
    id: 'navamsha',
    termHi: 'नवांश (D9 वर्ग)',
    termEn: 'Navamsha (D9 Chart)',
    category: 'kundali',
    definitionHi: 'प्रत्येक राशि के ९ भागों (३°२०′) से निर्मित सूक्ष्म कुंडली, जिसे ग्रहों के वास्तविक फल-बल की कसौटी माना जाता है।',
    definitionEn: 'Ninth-harmonic divisional chart (3°20′ slices) revealing true planetary maturity, dharma, and partnership depth.',
    usageHi: 'दांपत्य सामंजस्य, उत्तरार्ध जीवन और ग्रहों के वर्गोत्तम बल की जाँच हेतु।',
    usageEn: 'Essential for marriage harmony, later-life resilience, and Vargottama planet strength.',
  },
  {
    id: 'bhava-chalit',
    termHi: 'भाव चलित',
    termEn: 'Bhava Chalit',
    category: 'kundali',
    definitionHi: 'लग्न अंश के मध्यबिंदु से ±१५° की भाव-संधियों पर आधारित कुंडली, जिसमें संधि-स्थ ग्रह भाव बदल सकते हैं।',
    definitionEn: 'Cusp-centered house chart (±15° around Lagna degree) showing where planets actually deliver house results.',
    usageHi: 'राशि चक्र (D1) में भाव-सीमा के पास स्थित ग्रहों का सटीक प्रभाव समझने हेतु।',
    usageEn: 'Clarifies planetary house delivery when a planet sits near a house cusp in D1.',
  },
  {
    id: 'ashtakavarga',
    termHi: 'अष्टकवर्ग (३३७ बिंदु)',
    termEn: 'Ashtakavarga (337 Bindus)',
    category: 'kundali',
    definitionHi: '७ ग्रहों व लग्न के सापेक्ष प्रत्येक भाव को मिलने वाले शुभ बिंदुओं की प्रणाली; सर्वाष्टकवर्ग का कुल योग ३३७ होता है।',
    definitionEn: 'Point-based strength matrix across 12 houses totaling 337 Sarvashtakavarga Bindus (28+ = strong house).',
    usageHi: 'गोचर फल और किस जीवन-क्षेत्र में स्वाभाविक सहयोग मिलेगा, इसके मापन में।',
    usageEn: 'Quantifies house resilience and filters which planetary transits produce tangible results.',
  },
  {
    id: 'shadbala',
    termHi: 'षड्बल',
    termEn: 'Shadbala',
    category: 'kundali',
    definitionHi: 'स्थान, दिग, काल, चेष्टा, नैसर्गिक और दृग्बल — इन ६ आयामों से ग्रह की वास्तविक शक्ति का आकलन।',
    definitionEn: 'Six-fold strength evaluation (Positional, Directional, Temporal, Motional, Natural, Aspectual) of each planet.',
    usageHi: 'कौन-सा ग्रह जीवन और संबंधों में प्रमुख नेतृत्व देता है, यह जानने में।',
    usageEn: 'Determines which planets strongly execute promises in career, intellect, and domestic life.',
  },
  {
    id: 'vimshottari',
    termHi: 'विंशोत्तरी दशा (१२० वर्ष)',
    termEn: 'Vimshottari Dasha',
    category: 'dasha',
    definitionHi: 'जन्म नक्षत्र के स्वामी से प्रारंभ होने वाला १२०-वर्षीय ग्रह-काल चक्र (महादशा, अंतर्दशा, प्रत्यंतरदशा)।',
    definitionEn: '120-year planetary period system starting from the Janma Nakshatra lord, nested into Maha, Antar, and Pratyantar Dashas.',
    usageHi: 'समय के साथ बदलते मानसिक विषयों, अवसरों और प्रमुख जीवन अध्यायों का समय-मानचित्र।',
    usageEn: 'Maps shifting psychological focus, opportunities, and life chapters over time.',
  },
  {
    id: 'gochar',
    termHi: 'गोचर',
    termEn: 'Gochar (Transit)',
    category: 'dasha',
    definitionHi: 'वर्तमान आकाश में ग्रहों की वास्तविक गति और जन्म चन्द्र राशि से उनके भाव-स्थान का प्रभाव।',
    definitionEn: 'Live movement of planets in the sky evaluated relative to the natal Moon sign and Ascendant.',
    usageHi: 'दैनिक व मासिक मानसिक मौसम तथा तात्कालिक घटनाओं के उत्प्रेरक के रूप में।',
    usageEn: 'Acts as the timing trigger for daily emotional climate and current events.',
  },
  {
    id: 'chandrabala',
    termHi: 'चन्द्रबल',
    termEn: 'Chandrabala',
    category: 'dasha',
    definitionHi: 'गोचर चन्द्रमा का जन्म राशि से १, ३, ६, ७, १० या ११वें भाव में होना शुभ चन्द्रबल कहलाता है।',
    definitionEn: 'Favorable lunar strength when transit Moon occupies houses 1, 3, 6, 7, 10, or 11 from natal Moon.',
    usageHi: 'यात्रा, नए संकल्प और सहज भावनात्मक प्रवाह के लिए देखा जाता है।',
    usageEn: 'Evaluated before important meetings, travel, and emotional conversations.',
  },
  {
    id: 'varshaphal',
    termHi: 'ताजिक वर्षफल व मुंथा',
    termEn: 'Tajika Varshaphal & Muntha',
    category: 'dasha',
    definitionHi: 'प्रतिवर्ष सूर्य के ठीक जन्म-अंश पर लौटने के क्षण की वार्षिक कुंडली; मुंथा प्रतिवर्ष एक राशि आगे बढ़ती है।',
    definitionEn: 'Annual solar-return horoscope cast when the Sun returns to its exact natal degree; Muntha advances 1 sign per year.',
    usageHi: 'आगामी जन्मवर्ष के मुख्य विषय, वर्षेश और वार्षिक प्राथमिकताओं के लिए।',
    usageEn: 'Highlights the ruling Year Lord (Varshesh) and annual focal theme.',
  },
  {
    id: 'gana',
    termHi: 'गण (देव, मनुष्य, राक्षस)',
    termEn: 'Gana Temperament',
    category: 'behaviour',
    definitionHi: 'नक्षत्र आधारित तीन स्वाभाविक प्रवृत्तियाँ: देव (सौम्य व समन्वयी), मनुष्य (व्यावहारिक व संतुलित), राक्षस (तीव्र व स्वतंत्र)।',
    definitionEn: 'Three Nakshatra temperament archetypes: Deva (harmonizing), Manushya (pragmatic), Rakshasa (independent & intense).',
    usageHi: 'मानव व्यवहार, तनाव-प्रतिक्रिया और पारस्परिक संवाद-शैली को समझने में।',
    usageEn: 'Illuminates instinctive communication style, conflict response, and relational pace.',
  },
  {
    id: 'tattva',
    termHi: 'पंचतत्व (अग्नि, पृथ्वी, वायु, जल)',
    termEn: 'Elemental Tattva',
    category: 'behaviour',
    definitionHi: 'राशियों के चार व्यावहारिक तत्व — अग्नि (प्रेरणा), पृथ्वी (स्थिरता), वायु (विचार), जल (अनुभूति)।',
    definitionEn: 'Four zodiacal elements shaping cognition: Fire (drive), Earth (stability), Air (ideation), Water (empathy).',
    usageHi: 'स्वभाव संतुलन, आहार-विहार और दैनिक कार्य-शैली के चयन हेतु।',
    usageEn: 'Guides work cadence, emotional self-regulation, and complementary team/partner balance.',
  },
  {
    id: 'guna-sattva',
    termHi: 'त्रिगुण (सत्त्व, रजस्, तमस्)',
    termEn: 'Tri-Guna (Sattva, Rajas, Tamas)',
    category: 'behaviour',
    definitionHi: 'चित्त की तीन अवस्थाएँ — सत्त्व (स्पष्टता व संतुलन), रजस् (सक्रियता व चंचलता), तमस् (जड़ता व विश्राम)।',
    definitionEn: 'Three mental qualities: Sattva (clarity & poise), Rajas (momentum & restlessness), Tamas (inertia & rest).',
    usageHi: 'दैनिक चेक-इन और प्राणायाम-साधना द्वारा चित्त को सत्त्व की ओर लाने में।',
    usageEn: 'Core framework for daily mood check-ins, diet, and shifting toward clarity.',
  },
  {
    id: 'abhijit',
    termHi: 'अभिजित मुहूर्त',
    termEn: 'Abhijit Muhurat',
    category: 'muhurat',
    definitionHi: 'मध्याह्न के ठीक मध्य लगभग ४८ मिनट का अत्यंत शुभ काल, जो अनेक सामान्य दोषों का शमन करता है।',
    definitionEn: 'Highly auspicious ~48-minute window centered on local solar noon, mitigating minor daily blemishes.',
    usageHi: 'महत्वपूर्ण कार्य आरंभ, अनुबंध हस्ताक्षर और शुभ निर्णय हेतु।',
    usageEn: 'Preferred midday slot for launches, important calls, and decisive starts.',
  },
  {
    id: 'choghadiya',
    termHi: 'चौघड़िया',
    termEn: 'Choghadiya',
    category: 'muhurat',
    definitionHi: 'सूर्योदय से सूर्यास्त और सूर्यास्त से अगले सूर्योदय के ८-८ भाग (अमृत, शुभ, लाभ, चर, रोग, काल, उद्वेग)।',
    definitionEn: 'Eight day and eight night planetary windows (Amrit, Shubh, Labh, Char favorable; Rog, Kaal, Udveg cautious).',
    usageHi: 'यात्रा, व्यापार और दैनिक कार्यों के लिए त्वरित समय चयन।',
    usageEn: 'Quick operational guide for travel departures, commerce, and daily scheduling.',
  },
  {
    id: 'rahu-kaal',
    termHi: 'राहु काल व यमगण्ड',
    termEn: 'Rahu Kaal & Yamaganda',
    category: 'muhurat',
    definitionHi: 'प्रत्येक वार को दिनमान का आठवाँ भाग (~९० मिनट), जिसे नए शुभ आरंभ के बजाय नियमित व शोध कार्यों हेतु रखा जाता है।',
    definitionEn: 'One-eighth of daytime (~90 min) daily where new ventures are deferred in favor of routine work or research.',
    usageHi: 'अनावश्यक विघ्न से बचने और शांत नियमित कार्य करने हेतु।',
    usageEn: 'Used to schedule routine maintenance or research instead of fresh launches.',
  },
  {
    id: 'brahma-muhurta',
    termHi: 'ब्रह्म मुहूर्त',
    termEn: 'Brahma Muhurta',
    category: 'muhurat',
    definitionHi: 'सूर्योदय से ९६ मिनट पूर्व से ४८ मिनट पूर्व तक का शांत प्रातःकाल, जो ध्यान और अध्ययन हेतु सर्वोत्तम है।',
    definitionEn: '48-minute pre-dawn window starting 96 minutes before sunrise, ideal for meditation, pranayama, and study.',
    usageHi: 'साधना, मंत्र जप और गहन चिंतन के लिए।',
    usageEn: 'Premier window for Japa, Dhyana, and distraction-free mental clarity.',
  },
  {
    id: 'ashtakoota',
    termHi: 'अष्टकूट मिलान (३६ गुण)',
    termEn: 'Ashtakoota Milan (36 Gunas)',
    category: 'kundali',
    definitionHi: 'वर्ण, वश्य, तारा, योनि, ग्रह-मैत्री, गण, भकूट और नाड़ी — इन ८ कूटों पर आधारित ३६ अंकों का पारंपरिक विवाह मिलान।',
    definitionEn: 'Eight-factor compatibility score out of 36 (Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi).',
    usageHi: 'जन्म कुंडली सामंजस्य व मांगलिक-नाड़ी परीक्षण का मानक ढाँचा।',
    usageEn: 'Standard compatibility matrix paired with Lagna, Navamsha, and Graha strength review.',
  },
] as GlossaryEntry[]).filter((t) => t.id !== 'choghadiya' || !isHidden('choghadiya'));

const CATEGORY_TABS: { id: GlossaryCategory; labelHi: string; labelEn: string }[] = [
  { id: 'all', labelHi: 'सभी', labelEn: 'All' },
  { id: 'panchang', labelHi: 'पंचांग', labelEn: 'Panchang' },
  { id: 'kundali', labelHi: 'कुंडली व वर्ग', labelEn: 'Kundali & Vargas' },
  { id: 'dasha', labelHi: 'दशा व गोचर', labelEn: 'Dasha & Transit' },
  { id: 'behaviour', labelHi: 'व्यवहार व गुण', labelEn: 'Behaviour & Gunas' },
  { id: 'muhurat', labelHi: 'मुहूर्त', labelEn: 'Muhurat' },
];

export const VedicWisdomGlossaryView: React.FC<VedicWisdomGlossaryViewProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [wisdomMode, setWisdomMode] = useState<'tithi' | 'nakshatra' | 'yoga-karana'>('tithi');
  const [aiInsight, setAiInsight] = useState<OfflineVedicInsightData | null>(null);
  const [aiPanchangWisdom, setAiPanchangWisdom] = useState<OfflinePanchangWisdomData | null>(null);
  const [wisdomLoading, setWisdomLoading] = useState(false);
  const [wisdomNote, setWisdomNote] = useState<string | null>(null);

  const [glossaryCategory, setGlossaryCategory] = useState<GlossaryCategory>('all');
  const [glossarySearch, setGlossarySearch] = useState('');

  const offlineTithiInsight = useMemo(
    () => buildOfflineVedicInsight(panchang, 'tithi'),
    [panchang]
  );
  const offlineNakshatraInsight = useMemo(
    () => buildOfflineVedicInsight(panchang, 'nakshatra'),
    [panchang]
  );
  const offlineYogaKarana = useMemo(
    () => buildOfflinePanchangWisdom(panchang),
    [panchang]
  );

  const activeInsight =
    aiInsight ?? (wisdomMode === 'nakshatra' ? offlineNakshatraInsight : offlineTithiInsight);
  const activeYogaKarana = aiPanchangWisdom ?? offlineYogaKarana;

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    return VEDIC_GLOSSARY.filter((item) => {
      if (glossaryCategory !== 'all' && item.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        item.termHi.toLowerCase().includes(q) ||
        item.termEn.toLowerCase().includes(q) ||
        item.definitionHi.toLowerCase().includes(q) ||
        item.definitionEn.toLowerCase().includes(q)
      );
    });
  }, [glossaryCategory, glossarySearch]);

  const handleSwitchWisdomMode = (nextMode: 'tithi' | 'nakshatra' | 'yoga-karana') => {
    setWisdomMode(nextMode);
    setAiInsight(null);
    setAiPanchangWisdom(null);
    setWisdomNote(null);
  };

  const handleDeepenWisdom = async () => {
    if (wisdomLoading) return;
    setWisdomLoading(true);
    setWisdomNote(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);
    try {
      const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
      const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
      const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');
      const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');

      if (wisdomMode === 'yoga-karana') {
        const res = await fetch('/api/panchang-wisdom', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            dateStrHi: panchang.dateStrHi,
            weekdayHi: panchang.weekdayHi,
            yogaName: yogaLimb?.nameHi ?? '',
            yogaQualityLabel: yogaLimb?.qualityLabelHi ?? '',
            yogaGuidance: yogaLimb?.guidanceHi ?? '',
            karanaName: karanaLimb?.nameHi ?? '',
            karanaSecond: panchang.karanaSecondHi,
            karanaDeity: karanaLimb?.deityHi ?? '',
            karanaNature: karanaLimb?.natureHi ?? '',
            karanaQualityLabel: karanaLimb?.qualityLabelHi ?? '',
            tithiName: tithiLimb?.nameHi ?? '',
            nakshatraName: nakshatraLimb?.nameHi ?? '',
            refresh: true,
          }),
        });
        window.clearTimeout(timeoutId);
        const data = (await res.json()) as {
          wisdom?: OfflinePanchangWisdomData;
          error?: string;
        };
        if (!res.ok || !data.wisdom) {
          setWisdomNote(
            data.error ||
              pickLang(languageMode, 'स्थानीय वैदिक व्याख्या सक्रिय है।', 'Offline synthesis active.')
          );
        } else {
          setAiPanchangWisdom(data.wisdom);
        }
      } else {
        const res = await fetch('/api/vedic-insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            focus: wisdomMode,
            dateStrHi: panchang.dateStrHi,
            weekdayHi: panchang.weekdayHi,
            tithiName: tithiLimb?.nameHi ?? '',
            tithiDeity: tithiLimb?.deityHi ?? '',
            tithiGroup: tithiLimb?.natureHi ?? '',
            nakshatraName: nakshatraLimb?.nameHi ?? '',
            nakshatraDeity: nakshatraLimb?.deityHi ?? '',
            nakshatraLord: nakshatraLimb?.lordHi ?? '',
            pakshaHi: panchang.pakshaHi,
            monthHi: panchang.purnimantaMonthHi,
            yogaName: yogaLimb?.nameHi ?? '',
            refresh: true,
          }),
        });
        window.clearTimeout(timeoutId);
        const data = (await res.json()) as {
          insight?: OfflineVedicInsightData;
          error?: string;
        };
        if (!res.ok || !data.insight) {
          setWisdomNote(
            data.error ||
              pickLang(languageMode, 'स्थानीय वैदिक व्याख्या सक्रिय है।', 'Offline synthesis active.')
          );
        } else {
          setAiInsight(data.insight);
        }
      }
    } catch {
      setWisdomNote(
        pickLang(
          languageMode,
          'नेटवर्क ऑफ़लाइन है — प्रामाणिक ऑफ़लाइन वैदिक ज्ञान प्रदर्शित है।',
          'Offline mode — authentic local Vedic commentary is displayed.'
        )
      );
    } finally {
      window.clearTimeout(timeoutId);
      setWisdomLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Daily Vedic Wisdom Section */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
              {pickLang(languageMode, 'दैनिक पंचांग तत्त्व-विवेचन', 'Daily Vedic Spiritual Deep-Dive')}
              {' · '}
              {panchang.dateStrHi}
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {wisdomMode === 'yoga-karana'
                ? activeYogaKarana.headlineHi
                : activeInsight.titleHi}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              {(
                [
                  { id: 'tithi', hi: 'तिथि ज्ञान', en: 'Tithi' },
                  { id: 'nakshatra', hi: 'नक्षत्र ज्ञान', en: 'Nakshatra' },
                  { id: 'yoga-karana', hi: 'योग व करण', en: 'Yoga & Karana' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchWisdomMode(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    wisdomMode === tab.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {isEn ? tab.en : tab.hi}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDeepenWisdom}
              disabled={wisdomLoading}
              className="px-3.5 min-h-[36px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary disabled:opacity-50 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              {wisdomLoading
                ? pickLang(languageMode, 'व्याख्या बन रही है...', 'Generating...')
                : pickLang(languageMode, 'AI गहन व्याख्या', 'Refresh Commentary')}
            </button>
          </div>
        </header>

        {wisdomNote && (
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {wisdomNote}
          </p>
        )}

        {wisdomMode === 'yoga-karana' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-sm">
            <div className="lg:col-span-7 flex flex-col gap-3">
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {activeYogaKarana.synthesisHi}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
                <div>
                  <div className="font-semibold text-light-primary dark:text-dark-primary mb-1">
                    {pickLang(languageMode, 'योग मार्गदर्शन', 'Yoga Guidance')}
                  </div>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {activeYogaKarana.yogaAdviceHi}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-light-secondary dark:text-dark-secondary mb-1">
                    {pickLang(languageMode, 'करण मार्गदर्शन', 'Karana Guidance')}
                  </div>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {activeYogaKarana.karanaAdviceHi}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 pt-4 lg:pt-0 lg:pl-5 border-t lg:border-t-0 lg:border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="font-semibold text-light-tertiary dark:text-dark-tertiary mb-1.5">
                  {pickLang(languageMode, 'व्यावहारिक कर्म-सूत्र', 'Practical Action Steps')}
                </div>
                <ul className="flex flex-col gap-1.5 text-light-on-surface dark:text-dark-on-surface">
                  {activeYogaKarana.actionStepsHi.map((step, idx) => (
                    <li key={idx}>• {step}</li>
                  ))}
                </ul>
              </div>
              <p className="text-light-error dark:text-dark-error">
                <strong>{pickLang(languageMode, 'सावधानी:', 'Caution:')}</strong>{' '}
                {activeYogaKarana.avoidNoteHi}
              </p>
              <p className="italic text-light-on-surface-variant dark:text-dark-on-surface-variant">
                “{activeYogaKarana.closingSutraHi}”
              </p>
              <PlainMeaning reading={activeYogaKarana.plain} />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-sm">
            <div className="lg:col-span-8 flex flex-col gap-3">
              <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
                {activeInsight.kickerHi}
              </div>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {activeInsight.significanceHi}
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                <strong className="text-light-on-surface dark:text-dark-on-surface">
                  {pickLang(languageMode, 'शास्त्र परंपरा:', 'Scriptural Tradition:')}
                </strong>{' '}
                {activeInsight.traditionHi}
              </p>
            </div>

            <div className="lg:col-span-4 pt-4 lg:pt-0 lg:pl-5 border-t lg:border-t-0 lg:border-l border-light-outline-variant dark:border-dark-outline-variant flex flex-col justify-between gap-3 text-xs">
              <div>
                <div className="font-semibold text-light-tertiary dark:text-dark-tertiary mb-1">
                  {pickLang(languageMode, 'आज का आध्यात्मिक अभ्यास', 'Today’s Spiritual Practice')}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {activeInsight.dailyPracticeHi}
                </p>
              </div>
              <p className="italic text-light-secondary dark:text-dark-secondary leading-relaxed">
                “{activeInsight.reflectionQuoteHi}”
              </p>
              <PlainMeaning reading={activeInsight.plain} />
            </div>
          </div>
        )}
      </section>

      {/* Searchable Vedic Glossary (matches code_5c4a4ebd.html) */}
      <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-light-primary dark:text-dark-primary">
              {pickLang(languageMode, 'वैदिक कोष · प्रामाणिक परिभाषाएँ', 'Vedic Glossary · Authentic Definitions')}
              {' · '}
              <span className="font-mono tabular-nums">{filteredGlossary.length}</span>
            </div>
            <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
              {pickLang(languageMode, 'ज्योतिष व पंचांग शब्दकोश', 'Jyotish & Panchang Glossary')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              inputMode="search"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setGlossarySearch('');
              }}
              aria-label={pickLang(languageMode, 'वैदिक शब्दकोश में खोजें', 'Filter Vedic glossary terms')}
              placeholder={pickLang(
                languageMode,
                'शब्द खोजें (तिथि, अयनांश, नवांश, गण)...',
                'Filter terms (Tithi, Ayanamsa, Gana, Navamsha)...'
              )}
              className="w-full sm:w-64 min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>
        </header>

        <div className="flex items-center gap-1.5 flex-wrap pb-1">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setGlossaryCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                glossaryCategory === cat.id
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {isEn ? cat.labelEn : cat.labelHi}
            </button>
          ))}
        </div>

        {filteredGlossary.length === 0 ? (
          <div className="py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(
              languageMode,
              'आपकी खोज से मेल खाने वाला कोई शब्द नहीं मिला।',
              'No glossary terms matched your search.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGlossary.map((entry) => (
              <article
                key={entry.id}
                className="p-4 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col justify-between gap-2.5"
              >
                <div>
                  <h3 className="font-title text-base font-semibold text-light-primary dark:text-dark-primary">
                    {isEn ? `${entry.termEn} (${entry.termHi})` : `${entry.termHi} (${entry.termEn})`}
                  </h3>
                  <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed mt-1.5">
                    {isEn ? entry.definitionEn : entry.definitionHi}
                  </p>
                </div>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  {isEn ? entry.usageEn : entry.usageHi}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
