import React from 'react';
import { AppLanguageMode } from '../../lib/i18n';

interface ScripturalAndPsychologicalGuideViewProps {
  languageMode: AppLanguageMode;
}

export const ScripturalAndPsychologicalGuideView: React.FC<ScripturalAndPsychologicalGuideViewProps> = ({
  languageMode,
}) => {
  const isEn = languageMode === 'en';

  const featuresGuide = [
    {
      id: 'orrery',
      titleHi: '१. लाइव ग्रह गोचर और आकाशीय चक्र (Live Planetary Transits & Orrery)',
      scriptureHi: 'सूर्य सिद्धान्त एवं बृहत् पराशर होरा शास्त्र (गोचर अध्याय)।',
      basisHi: 'खगोलीय क्रांतिवृत्त (Zodiac) पर ग्रहों की तात्कालिक स्थिति, वेध (Transit Aspects) और अष्टकवर्ग बिन्दु।',
      laymanImpactHi: 'यह देखना कि आज शनि या गुरु किस राशि में गोचर कर रहे हैं, व्यक्ति को यह समझने में मदद करता है कि उसके दैनिक जीवन में कौन सा ग्रह कौन सा क्षेत्र प्रभावित कर रहा है (जैसे नौकरी, धन या स्वास्थ्य)।',
      laymanPitfallHi: 'गोचर में क्रूर ग्रहों (जैसे शनि, राहु) को देखकर लोग अनावश्यक भयभीत हो जाते हैं कि "आज मेरा बुरा दिन होगा।"',
      laymanFixHi: 'गोचर को भाग्य का अंतिम निर्णय मानने के बजाय इसे "मौसम के पूर्वानुमान" की तरह समझें—जैसे बारिश में छाता लेकर चलना, वैसे ही गोचर में सावधानी बरतना।',
      guruDepthHi: 'जन्मकालीन चन्द्र राशि (Janma Rashi) और लग्न से गोचर ग्रहों की स्थिति, वेध स्थान, गोचर वेद, और वेदांश चक्र का सूक्ष्म मूल्यांकन। गोचर फल तभी प्रभावी होता है जब विंशोत्तरी दशा उसका समर्थन करे ("दशा नानाथ गोचरः फलं ददाति")।',
    },
    {
      id: 'dasha-psychology',
      titleHi: '२. AI दशा मनोविज्ञान और जीवन मार्गदर्शक (AI Dasha Psychology & Life Coach)',
      scriptureHi: 'फलदीपिका (मंत्रराजेश्वर कृत) एवं सारावली (कल्याण वर्मा कृत)।',
      basisHi: 'विंशोत्तरी दशा क्रम (Mahadasha-Antardasha sequence) और ग्रहों के नैसर्गिका स्वभाव व मनोवैज्ञानिक प्रवृत्तियां।',
      laymanImpactHi: 'यह समझना कि वर्तमान समय में मन क्यों बेचैन है या किस विशेष क्षेत्र (जैसे करियर या रिश्ते) में अधिक मेहनत की आवश्यकता है। यह मानसिक तनाव को कम करने और सही समय पर सही निर्णय लेने में मदद करता है।',
      laymanPitfallHi: 'जातक यह मान सकता है कि "चूंकि मेरी शनि की साढ़ेसाती या दशा खराब है, इसलिए मैं कुछ नहीं कर सकता," जिससे वह निराशावादी (Fatalist) बन जाता है।',
      laymanFixHi: 'ज्योतिषीय दशा को कभी भी लाचारी का बहाना न बनाएं; इसे आत्म-सुधार और आंतरिक विकास (Shadow Work) का अवसर मानें।',
      guruDepthHi: 'महादशानाथ की तात्कालिक स्थिति (भाव, षड्बल, कारकत्व) और अंतर्दशानाथ के साथ उसका षडाष्टक या केंद्र-कोण संबंध। दशा जातक की चेतना के फोकस को बदलती है—यह केवल घटना नहीं, बल्कि मानसिक विकास की दिशा है।',
    },
    {
      id: 'guna-milan',
      titleHi: '३. विस्तृत गुण मिलान और वैवाहिक कुंडली मिलान (Advanced Guna Milan Studio)',
      scriptureHi: 'मुहूर्त चिंतामणि (रामदैवज्ञ कृत) एवं जातक पारिजात।',
      basisHi: 'अष्टकूट मिलान (वर्ण, वश्य, तारा, योनि, ग्रह मैत्री, गण, भकूट, नाड़ी) एवं मंगलिक दोष / नाड़ी दोष परिहार।',
      laymanImpactHi: 'विवाह से पूर्व वर-वधू के वैचारिक, स्वास्थ्य और भावनात्मक तालमेल का आकलन, जिससे भविष्य के मतभेदों को समय रहते समझा जा सके।',
      laymanPitfallHi: 'केवल 36 में से कम गुण आने या मामूली दोष (जैसे नाड़ी दोष) के कारण अच्छे रिश्तों को ठुकरा देना।',
      laymanFixHi: 'गुण मिलान केवल प्राथमिक फिल्टर है; आपसी संवाद, सम्मान, पारिवारिक पृष्ठभूमि और मानसिक परिपक्वता सबसे महत्वपूर्ण हैं। शास्त्रीय परिहार (Exceptions) की जानकारी होना आवश्यक है।',
      guruDepthHi: 'अष्टकूट के 36 अंकों के साथ-साथ सप्तम भाव, सप्तमेश, कारक (शुक्र/गुरु), उपप पद, और दोनों कुंडलियों में ग्रह बल संतुलन (Graha Maitri & Darakaraka) का समग्र विश्लेषण।',
    },
    {
      id: 'japa-mala',
      titleHi: '४. डिजिटल जप माला और मंत्र साधना टाइमर (Digital Japa Mala & Sadhana Counter)',
      scriptureHi: 'रुद्राक्षजाबालोपनिषद्, शिव पुराण एवं तंत्रसार।',
      basisHi: 'संख्यात्मक अनुष्ठान, मन की एकाग्रता (Trataka/Japa), और ध्वनि कंपन (Sound Frequency / Naad Yoga)।',
      laymanImpactHi: 'दैनिक ध्यान और मंत्र जाप के दौरान मन को भभकने से रोकना, एकाग्रता बढ़ाना और मानसिक शांति प्राप्त करना। डिजिटल टाइमर और घंटी की ध्वनि (Bell Chime) ध्यान को अनुशासित रखती है।',
      laymanPitfallHi: 'माला के 108 मनके केवल संख्या पूरी करने का यंत्र बन जाना, बिना किसी आंतरिक भाव या समर्पण के।',
      laymanFixHi: 'संख्या पर ध्यान देने के साथ-साथ मंत्र के अर्थ और उसके आंतरिक भाव पर ध्यान केंद्रित करें।',
      guruDepthHi: 'वार, नक्षत्र और तिथि के अनुसार विशिष्ट देवताओं के मंत्रों का जाप। मंत्र जप से सूक्ष्म शरीर की नाड़ियाँ शुद्ध होती हैं और ग्रह जनित नकारात्मक अस्वाभाविक तरंगों (Aura Imbalance) का शमन होता है।',
    },
    {
      id: 'gemstones',
      titleHi: '५. रत्न, रुद्राक्ष और उपाय संदर्शिका (Gemstone & Remedy Prescription)',
      scriptureHi: 'बृहत् पराशर होरा शास्त्र (रत्न-अध्याय) एवं श्रीमद्देवीभागवत पुराण (रुद्राक्ष महिमा)।',
      basisHi: 'लग्नेश, योगकारक ग्रहों की स्थिति, कमजोर भावों को बल देना और रत्न/रुद्राक्ष की विद्युत-चुंबकीय तरंगों का प्रभाव।',
      laymanImpactHi: 'सही रत्न या रुद्राक्ष पहनने से आत्मविश्वास, स्वास्थ्य या ऊर्जा में सकारात्मक वृद्धि महसूस होना।',
      laymanPitfallHi: 'रत्नों को जादुई तावीज मान लेना और बिना कुंडली विश्लेषण के महंगे रत्न खरीदकर पहनना।',
      laymanFixHi: 'र रत्न केवल उत्प्रेरक (Catalyst) हैं; असली परिवर्तन आंतरिक कर्म, सत्कर्म और पुरुषार्थ से आता है।',
      guruDepthHi: 'मारक ग्रहों या षडष्टक दोष वाले ग्रहों के रत्न कभी नहीं पहनने चाहिए। केवल योगकारक, लग्नेश, पंचमेश या भाग्येश के रत्न ही उचित दशा-काल में धातु एवं उंगली के नियम के अनुसार धारण करने योग्य होते हैं।',
    },
  ];

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {isEn ? 'Scriptural Foundations & Perspectives' : 'शास्त्रीय ग्रंथ संदर्भ एवं दोहरी दृष्टिकोण मार्गदर्शिका'}
          </span>
          <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? 'AstroPI Features: Scriptures, Real-Life Impact & Guru Guidance' : 'AstroPI फीचर्स: ग्रंथ, वास्तविक प्रभाव, मनोवैज्ञानिक पक्ष और गुरु मार्गदर्शन'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Comprehensive exploration connecting Vedic scriptures to laymen practicality and Jyotish Guru depth.'
              : 'वैदिक ग्रंथों, सामान्य व्यक्ति के दृष्टिकोण, ज्योतिष गुरु की तकनीकी गहराई और मनोवैज्ञानिक सुधारों का संपूर्ण संकलन।'}
          </p>
        </div>
      </section>

      {/* Feature Cards Loop */}
      <div className="flex flex-col gap-gutter-xl">
        {featuresGuide.map((item, idx) => (
          <article
            key={idx}
            className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-xl flex flex-col gap-gutter-lg shadow-sm"
          >
            <h2 className="font-headline text-title-xl text-light-primary dark:text-dark-primary border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
              {item.titleHi}
            </h2>

            {/* Scripture & Basis */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase block font-bold mb-1">
                  📚 शास्त्रीय ग्रंथ संदर्भ
                </span>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  {item.scriptureHi}
                </p>
              </div>
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase block font-bold mb-1">
                  ⚖️ शास्त्रीय आधार
                </span>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  {item.basisHi}
                </p>
              </div>
            </div>

            {/* Perspectives: Layman vs Guru */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Layman Perspective */}
              <div className="flex flex-col gap-3 p-5 rounded-lg border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10">
                <h3 className="font-headline text-title-md text-amber-700 dark:text-amber-400 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">person</span>
                  <span>सामान्य व्यक्ति (Layman) का दृष्टिकोण</span>
                </h3>
                <div className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  <div>
                    <strong className="text-light-secondary dark:text-dark-secondary block text-xs uppercase">वास्तविक प्रभाव:</strong>
                    <p className="mt-0.5">{item.laymanImpactHi}</p>
                  </div>
                  <div className="pt-2 border-t border-amber-500/20">
                    <strong className="text-red-600 dark:text-red-400 block text-xs uppercase">संभावित नकारात्मक प्रभाव (भय / अंधविश्वास):</strong>
                    <p className="mt-0.5">{item.laymanPitfallHi}</p>
                  </div>
                  <div className="pt-2 border-t border-amber-500/20">
                    <strong className="text-light-tertiary dark:text-dark-tertiary block text-xs uppercase">सुधार (क्या करना चाहिए):</strong>
                    <p className="mt-0.5">{item.laymanFixHi}</p>
                  </div>
                </div>
              </div>

              {/* Jyotish Guru Perspective */}
              <div className="flex flex-col gap-3 p-5 rounded-lg border border-indigo-500/30 bg-indigo-500/5 dark:bg-indigo-500/10">
                <h3 className="font-headline text-title-md text-indigo-700 dark:text-indigo-400 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">school</span>
                  <span>ज्योतिष गुरु (Jyotish Guru) का दृष्टिकोण</span>
                </h3>
                <div className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  <div>
                    <strong className="text-indigo-600 dark:text-indigo-400 block text-xs uppercase">तकनीकी गहराई व सूक्ष्म मूल्यांकन:</strong>
                    <p className="mt-0.5 leading-relaxed">{item.guruDepthHi}</p>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
