/** शनि, गुरु और राहु-केतु के गोचर का आपकी राशि पर असर (पहले यह हिसाब कार्ड के अंदर था) */
import type { KundaliPlanetPosition } from './vedicKundali';
import { attachGocharImpactPlain, type PlainReading } from './plainReading';

export type ImpactTone = 'shubh' | 'madhyam' | 'sanyam';

export interface GocharImpactEvaluation {
  planetTitleHi: string;
  planetSymbol: string;
  transitRashiHi: string;
  degreeHi: string;
  isRetrograde: boolean;
  houseFromRef: number;
  statusTitleHi: string;
  tone: ImpactTone;
  detailHi: string;
  remedyOrTipHi: string;
  /** आम भाषा में मतलब */
  plain?: PlainReading;
}

export interface ElementResonanceResult {
  refElementHi: string;
  moonElementHi: string;
  statusLabelHi: string;
  tone: ImpactTone;
  explanationHi: string;
}

export function getHouseFromRashi(transitRashiIdx: number, refRashiIdx: number): number {
  return ((transitRashiIdx - refRashiIdx + 12) % 12) + 1;
}

export function evaluateSaturnTransit(
  saturn: KundaliPlanetPosition,
  refRashiIdx: number,
  basisLabelHi: string
): GocharImpactEvaluation {
  const house = getHouseFromRashi(saturn.rashiIndex, refRashiIdx);

  let statusTitleHi = 'सामान्य कर्म-गोचर';
  let tone: ImpactTone = 'madhyam';
  let detailHi = `${basisLabelHi} से ${house}वें भाव में शनि का गोचर अनुशासन, नियमित परिश्रम और दीर्घकालिक स्थिरता की अपेक्षा रखता है।`;
  let remedyOrTipHi = 'शनिवार को तिल के तेल का दीप जलाएँ और कार्यों में निरंतरता रखें।';

  if (house === 12) {
    statusTitleHi = 'साढ़े साती — प्रथम चरण (उदय)';
    tone = 'sanyam';
    detailHi = `शनि ${basisLabelHi} से द्वादश भाव में गोचर कर रहे हैं। यह साढ़े साती का आरंभिक चरण है — व्यय-नियंत्रण, धैर्य और दूरदर्शी योजना आवश्यक है।`;
    remedyOrTipHi = 'अनावश्यक जोखिम व उधार से बचें; सायं हनुमान चालीसा या शनि स्तोत्र का पाठ लाभकारी है।';
  } else if (house === 1) {
    statusTitleHi = 'साढ़े साती — द्वितीय चरण (शिखर)';
    tone = 'sanyam';
    detailHi = `शनि ${basisLabelHi} पर ही (प्रथम भाव में) संचरण कर रहे हैं। यह साढ़े साती का मध्य शिखर चरण है जो आत्म-परिशोधन, जिम्मेदारी और स्वास्थ्य संयम की परीक्षा लेता है।`;
    remedyOrTipHi = 'प्रातः प्राणायाम करें, वरिष्ठजनों का सम्मान करें और धीमे पर ठोस निर्णय लें।';
  } else if (house === 2) {
    statusTitleHi = 'साढ़े साती — तृतीय चरण (अस्त)';
    tone = 'madhyam';
    detailHi = `शनि ${basisLabelHi} से द्वितीय भाव में हैं। साढ़े साती का यह अंतिम चरण पुराने परिश्रम का स्थायी परिणाम, वाणी संयम और पारिवारिक परिपक्वता देता है।`;
    remedyOrTipHi = 'वाणी में सौम्यता रखें और संचित धन का सुरक्षित प्रबंधन करें।';
  } else if (house === 4) {
    statusTitleHi = 'कंटक शनि · चतुर्थ ढैया';
    tone = 'sanyam';
    detailHi = `शनि ${basisLabelHi} से चतुर्थ भाव में गोचर कर रहे हैं। इसे शास्त्रीय रूप से कंटक शनि (चतुर्थ ढैया) कहा जाता है — गृह-सुख, माता के स्वास्थ्य व कार्य-संतुलन में शांत धैर्य आवश्यक है।`;
    remedyOrTipHi = 'घर में शांत संवाद बनाए रखें और संपत्ति संबंधी बड़े अनुबंध भलीभाँति परखकर करें।';
  } else if (house === 8) {
    statusTitleHi = 'अष्टम ढैया (अष्टम शनि)';
    tone = 'sanyam';
    detailHi = `शनि ${basisLabelHi} से अष्टम भाव में हैं। यह अष्टम ढैया का समय है जो गहन शोध, रूपांतरण और स्वास्थ्य-सुरक्षा के प्रति अतिरिक्त सतर्कता माँगता है।`;
    remedyOrTipHi = 'वाहन सावधानी से चलाएँ, नियमित स्वास्थ्य जाँच रखें और शनिवार को अन्न या छाया दान करें।';
  } else if (house === 7 || house === 10) {
    statusTitleHi = 'कंटक शनि (केन्द्र गोचर)';
    tone = 'madhyam';
    detailHi = `शनि ${basisLabelHi} से ${house === 7 ? 'सप्तम' : 'दशम'} केन्द्र भाव में हैं। साझेदारी और कर्मक्षेत्र में अतिरिक्त परिश्रम के बाद मजबूत आधार बनता है।`;
    remedyOrTipHi = 'साझेदारों व सहकर्मियों के साथ पारदर्शी संवाद और समय-पालन बनाए रखें।';
  } else if (house === 3 || house === 6 || house === 11) {
    statusTitleHi = 'शुभ शनि गोचर (उपचय बल)';
    tone = 'shubh';
    detailHi = `शनि ${basisLabelHi} से ${house}वें उपचय भाव में अत्यंत अनुकूल हैं। पराक्रम, प्रतिस्पर्धा में विजय, ऋण-मुक्ति और स्थायी आर्थिक लाभ के प्रबल योग हैं।`;
    remedyOrTipHi = 'महत्वपूर्ण दीर्घकालिक लक्ष्यों और संस्थागत निर्माण में पूर्ण निष्ठा से आगे बढ़ें।';
  }

  return attachGocharImpactPlain({
    planetTitleHi: 'शनि गोचर',
    planetSymbol: saturn.symbol,
    transitRashiHi: saturn.rashiNameHi,
    degreeHi: saturn.degreeFormatted,
    isRetrograde: saturn.isRetrograde,
    houseFromRef: house,
    statusTitleHi,
    tone,
    detailHi,
    remedyOrTipHi,
  }, 'saturn', house);
}

export function evaluateJupiterTransit(
  jupiter: KundaliPlanetPosition,
  refRashiIdx: number,
  basisLabelHi: string
): GocharImpactEvaluation {
  const house = getHouseFromRashi(jupiter.rashiIndex, refRashiIdx);

  let statusTitleHi = 'मध्यम गुरु गोचर';
  let tone: ImpactTone = 'madhyam';
  let detailHi = `बृहस्पति ${basisLabelHi} से ${house}वें भाव में हैं। नियमित स्वाध्याय, धैर्य और विवेकपूर्ण सलाह से कार्य सहज बनते हैं।`;
  let remedyOrTipHi = 'गुरुवार को गुरुजनों का आदर करें और हल्दी का सौम्य तिलक धारण करें।';

  if (house === 2 || house === 5 || house === 7 || house === 9 || house === 11) {
    statusTitleHi = 'प्रबल गुरु बल (अत्यंत शुभ)';
    tone = 'shubh';
    detailHi = `बृहस्पति ${basisLabelHi} से ${house}वें शुभ भाव में गोचर कर रहे हैं। विद्या, भाग्य, पारिवारिक मांगलिक कार्य, संतान-सुख और धन-वृद्धि के लिए श्रेष्ठ गुरु बल है।`;
    remedyOrTipHi = 'नए शुभ संकल्प, शिक्षा, निवेश या मांगलिक योजनाओं के लिए यह अवधि अत्यंत सहायक है।';
  } else if (house === 1 || house === 4 || house === 8 || house === 12) {
    statusTitleHi = 'संयम व आंतरिक विकास';
    tone = 'sanyam';
    detailHi = `बृहस्पति ${basisLabelHi} से ${house}वें भाव में हैं। बाहरी विस्तार की अपेक्षा स्वास्थ्य, आध्यात्मिक स्पष्टता और व्यय-विवेक पर ध्यान देना श्रेष्ठ है।`;
    remedyOrTipHi = 'बड़े वित्तीय निर्णय में अनुभवी सलाह लें और विष्णु सहस्रनाम या गायत्री जप करें।';
  } else {
    statusTitleHi = 'प्रयास-प्रेरक गुरु गोचर';
    tone = 'madhyam';
    detailHi = `बृहस्पति ${basisLabelHi} से ${house}वें भाव में स्थित हैं। निरंतर कौशल विकास और सेवा-भाव से कार्यक्षेत्र में धीरे-धीरे सम्मान बढ़ेगा।`;
    remedyOrTipHi = 'संवाद में विनम्रता रखें और प्रतिदिन 10 मिनट सद्ग्रंथ स्वाध्याय करें।';
  }

  return attachGocharImpactPlain({
    planetTitleHi: 'बृहस्पति (गुरु) गोचर',
    planetSymbol: jupiter.symbol,
    transitRashiHi: jupiter.rashiNameHi,
    degreeHi: jupiter.degreeFormatted,
    isRetrograde: jupiter.isRetrograde,
    houseFromRef: house,
    statusTitleHi,
    tone,
    detailHi,
    remedyOrTipHi,
  }, 'jupiter', house);
}

export function evaluateRahuKetuTransit(
  rahu: KundaliPlanetPosition,
  ketu: KundaliPlanetPosition,
  refRashiIdx: number,
  basisLabelHi: string
): GocharImpactEvaluation {
  const rahuHouse = getHouseFromRashi(rahu.rashiIndex, refRashiIdx);
  const ketuHouse = getHouseFromRashi(ketu.rashiIndex, refRashiIdx);

  let statusTitleHi = `भाव ${rahuHouse}–${ketuHouse} रूपांतरण अक्ष`;
  let tone: ImpactTone = 'madhyam';
  let detailHi = `राहु ${rahuHouse}वें (${rahu.rashiNameHi}) और केतु ${ketuHouse}वें (${ketu.rashiNameHi}) भाव में हैं। नई तकनीक, शोध और वैराग्य-विवेक के बीच संतुलन उपयोगी है।`;
  let remedyOrTipHi = 'भ्रम या जल्दबाज़ी में निर्णय न लें; प्रातः कुछ मिनट शांत ध्यान करें।';

  if (rahuHouse === 3 || rahuHouse === 6 || rahuHouse === 11) {
    statusTitleHi = 'अनुकूल राहु गोचर (प्रगतिशील अक्ष)';
    tone = 'shubh';
    detailHi = `${basisLabelHi} से राहु ${rahuHouse}वें भाव में प्रबल फलदायी हैं — साहस, नेटवर्क विस्तार, अप्रत्याशित अवसर और प्रतिस्पर्धा में बढ़त मिलेगी (केतु ${ketuHouse}वें भाव में)।`;
    remedyOrTipHi = 'नए विचार और आधुनिक अवसरों को अनुशासित योजना के साथ क्रियान्वित करें।';
  } else if (rahuHouse === 1 || rahuHouse === 7 || rahuHouse === 8 || rahuHouse === 12) {
    statusTitleHi = `संवेदनशील राहु–केतु अक्ष (${rahuHouse}–${ketuHouse})`;
    tone = 'sanyam';
    detailHi = `राहु ${rahuHouse}वें और केतु ${ketuHouse}वें भाव में संचरण कर रहे हैं। रिश्तों, मानसिक स्पष्टता और गोपनीय योजनाओं में अतिरिक्त धैर्य व पारदर्शिता रखें।`;
    remedyOrTipHi = 'शाम को भगवान शिव या माँ दुर्गा का स्मरण करें और अफवाहों से दूर रहें।';
  }

  return attachGocharImpactPlain({
    planetTitleHi: 'राहु–केतु अक्ष',
    planetSymbol: `${rahu.symbol}/${ketu.symbol}`,
    transitRashiHi: `${rahu.rashiNameHi} / ${ketu.rashiNameHi}`,
    degreeHi: rahu.degreeFormatted,
    isRetrograde: true,
    houseFromRef: rahuHouse,
    statusTitleHi,
    tone,
    detailHi,
    remedyOrTipHi,
  }, 'rahu', rahuHouse);
}

export function evaluateElementResonance(
  refElementHi: string,
  moonElementHi: string,
  refRashiHi: string,
  todayMoonRashiHi: string
): ElementResonanceResult {
  if (refElementHi === moonElementHi) {
    return {
      refElementHi,
      moonElementHi,
      statusLabelHi: 'प्रबल तत्व सामंजस्य (समान तत्व)',
      tone: 'shubh',
      explanationHi: `${refRashiHi} (${refElementHi}) और आज के गोचर चन्द्र ${todayMoonRashiHi} (${moonElementHi}) का तत्व एक समान है — मानसिक लय, आत्मविश्वास और कार्य-प्रवाह सहज रहेगा।`,
    };
  }

  const pair = [refElementHi, moonElementHi].sort().join('+');
  if (pair === 'अग्नि+वायु' || pair === 'जल+पृथ्वी') {
    return {
      refElementHi,
      moonElementHi,
      statusLabelHi: 'मित्र तत्व सामंजस्य (सहायक ऊर्जा)',
      tone: 'shubh',
      explanationHi: `${refElementHi} और ${moonElementHi} परस्पर पोषक तत्व हैं — आज के संवाद, सृजन और निर्णयों में संतुलित गति बनी रहेगी।`,
    };
  }

  if (pair === 'अग्नि+जल' || pair === 'पृथ्वी+वायु') {
    return {
      refElementHi,
      moonElementHi,
      statusLabelHi: 'विपरीत तत्व संयोजन (संतुलन अपेक्षित)',
      tone: 'sanyam',
      explanationHi: `${refElementHi} और ${moonElementHi} भिन्न प्रकृति के तत्व हैं — भावनात्मक प्रतिक्रिया या जल्दबाज़ी के बजाय शांत चिंतन व धैर्य अपनाएँ।`,
    };
  }

  return {
    refElementHi,
    moonElementHi,
    statusLabelHi: 'मिश्र तत्व समन्वय (व्यावहारिक संतुलन)',
    tone: 'madhyam',
    explanationHi: `${refElementHi} और ${moonElementHi} का संयोग स्थिरता व व्यवहारिकता के बीच मध्यम तालमेल देता है — योजनाबद्ध कार्य सफल रहेंगे।`,
  };
}
