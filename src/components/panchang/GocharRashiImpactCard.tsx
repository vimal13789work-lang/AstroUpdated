import React, { useMemo, useState } from 'react';
import { PanchangData, formatDegreesHi } from '../../lib/vedicPanchang';
import { KundaliData, KundaliPlanetPosition, RASHI_NAMES_HI } from '../../lib/vedicKundali';
import { RASHI_META_TABLE } from '../../lib/dailyRashifal';

interface GocharRashiImpactCardProps {
  panchang: PanchangData;
  kundali: KundaliData;
  transitKundali: KundaliData;
  activeRashiIdx: number;
  isDefaultProfile: boolean;
  profileName: string;
  onOpenKundaliProfile?: () => void;
}

type ImpactTone = 'shubh' | 'madhyam' | 'sanyam';

interface TransitEvaluation {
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
}

interface ElementResonanceResult {
  refElementHi: string;
  moonElementHi: string;
  statusLabelHi: string;
  tone: ImpactTone;
  explanationHi: string;
}

function getHouseFromRashi(transitRashiIdx: number, refRashiIdx: number): number {
  return ((transitRashiIdx - refRashiIdx + 12) % 12) + 1;
}

function evaluateSaturnTransit(
  saturn: KundaliPlanetPosition,
  refRashiIdx: number,
  basisLabelHi: string
): TransitEvaluation {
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

  return {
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
  };
}

function evaluateJupiterTransit(
  jupiter: KundaliPlanetPosition,
  refRashiIdx: number,
  basisLabelHi: string
): TransitEvaluation {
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

  return {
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
  };
}

function evaluateRahuKetuTransit(
  rahu: KundaliPlanetPosition,
  ketu: KundaliPlanetPosition,
  refRashiIdx: number,
  basisLabelHi: string
): TransitEvaluation {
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

  return {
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
  };
}

function evaluateElementResonance(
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

function toneTextClass(tone: ImpactTone): string {
  if (tone === 'shubh') return 'text-light-tertiary dark:text-dark-tertiary';
  if (tone === 'sanyam') return 'text-light-error dark:text-dark-error';
  return 'text-light-secondary dark:text-dark-secondary';
}

function toneSymbol(tone: ImpactTone): string {
  if (tone === 'shubh') return '●';
  if (tone === 'sanyam') return '▲';
  return '◆';
}

export const GocharRashiImpactCard: React.FC<GocharRashiImpactCardProps> = ({
  panchang,
  kundali,
  transitKundali,
  activeRashiIdx,
  isDefaultProfile,
  profileName,
  onOpenKundaliProfile,
}) => {
  const [referenceBasis, setReferenceBasis] = useState<'moon' | 'lagna'>('moon');

  const refRashiIdx =
    referenceBasis === 'lagna' ? kundali.lagnaRashiIndex : activeRashiIdx;
  const refMeta = RASHI_META_TABLE[refRashiIdx] ?? RASHI_META_TABLE[0];
  const basisLabelHi =
    referenceBasis === 'lagna'
      ? `लग्न राशि (${refMeta.nameHi})`
      : `चन्द्र राशि (${refMeta.nameHi})`;

  const todayMoonRashiIdx = Math.max(0, RASHI_NAMES_HI.indexOf(panchang.chandraRashiHi));
  const todayMoonMeta = RASHI_META_TABLE[todayMoonRashiIdx] ?? RASHI_META_TABLE[0];

  const { saturnEval, jupiterEval, rahuKetuEval, elementResonance, moonHouse } = useMemo(() => {
    const saturn = transitKundali.planets.find((p) => p.key === 'saturn') ?? transitKundali.planets[6];
    const jupiter = transitKundali.planets.find((p) => p.key === 'jupiter') ?? transitKundali.planets[4];
    const rahu = transitKundali.planets.find((p) => p.key === 'rahu') ?? transitKundali.planets[7];
    const ketu = transitKundali.planets.find((p) => p.key === 'ketu') ?? transitKundali.planets[8];

    return {
      saturnEval: evaluateSaturnTransit(saturn, refRashiIdx, basisLabelHi),
      jupiterEval: evaluateJupiterTransit(jupiter, refRashiIdx, basisLabelHi),
      rahuKetuEval: evaluateRahuKetuTransit(rahu, ketu, refRashiIdx, basisLabelHi),
      elementResonance: evaluateElementResonance(
        refMeta.elementHi,
        todayMoonMeta.elementHi,
        refMeta.nameHi,
        todayMoonMeta.nameHi
      ),
      moonHouse: getHouseFromRashi(todayMoonRashiIdx, refRashiIdx),
    };
  }, [
    transitKundali.planets,
    refRashiIdx,
    basisLabelHi,
    refMeta.elementHi,
    refMeta.nameHi,
    todayMoonMeta.elementHi,
    todayMoonMeta.nameHi,
    todayMoonRashiIdx,
  ]);

  const nakshatraLimb = panchang.limbs[2];
  const evaluations = [saturnEval, jupiterEval, rahuKetuEval];

  return (
    <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 lg:p-6 flex flex-col justify-between gap-4">
      <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
            साढ़े साती · कंटक शनि · गुरु बल · राहु–केतु व तत्व सामंजस्य
          </div>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            गोचर राशि प्रभाव कार्ड
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            आधार: {basisLabelHi} · स्वामी {refMeta.lordHi} · तत्व {refMeta.elementHi}
            {profileName.trim() ? ` · प्रोफ़ाइल: ${profileName.trim()}` : ''}
          </p>
        </div>

        {/* Interactive Reference Basis Toggle (Moon Sign vs Lagna Sign) */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 self-start shrink-0"
          role="group"
          aria-label="गोचर गणना आधार"
        >
          <button
            type="button"
            aria-pressed={referenceBasis === 'moon'}
            onClick={() => setReferenceBasis('moon')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              referenceBasis === 'moon'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            चन्द्र राशि से
          </button>
          <button
            type="button"
            aria-pressed={referenceBasis === 'lagna'}
            onClick={() => setReferenceBasis('lagna')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              referenceBasis === 'lagna'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            लग्न से ({kundali.lagnaRashiNameHi})
          </button>
        </div>
      </header>

      {/* Fallback Prompt if User Has Not Saved Personal Birth Profile */}
      {isDefaultProfile && (
        <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            <strong className="text-light-primary dark:text-dark-primary">
              व्यक्तिगत जन्म कुंडली जोड़ें:
            </strong>{' '}
            अभी मानक उदाहरण विवरण के आधार पर गोचर दिख रहा है। अपनी सटीक जन्म चन्द्र राशि, लग्न, साढ़े साती व कंटक शनि जानने के लिए जन्म विवरण दर्ज करें।
          </div>
          {onOpenKundaliProfile && (
            <button
              type="button"
              onClick={onOpenKundaliProfile}
              className="px-3.5 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              जन्म विवरण जोड़ें →
            </button>
          )}
        </div>
      )}

      {/* Element Resonance Bar (तत्व सामंजस्य) */}
      <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
            तत्व सामंजस्य · {elementResonance.refElementHi} (आपका तत्व) × {elementResonance.moonElementHi} (आज का चन्द्र)
          </span>
          <span className={`font-semibold ${toneTextClass(elementResonance.tone)}`}>
            {toneSymbol(elementResonance.tone)} {elementResonance.statusLabelHi}
          </span>
        </div>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
          {elementResonance.explanationHi}
        </p>
      </div>

      {/* Major Slow-Planet Transits: Saturn, Jupiter, Rahu-Ketu */}
      <div className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
        {evaluations.map((item) => (
          <div key={item.planetTitleHi} className="py-3 first:pt-1 last:pb-1 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2 text-xs sm:text-sm">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {item.planetSymbol} {item.planetTitleHi}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.transitRashiHi}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.degreeHi}
                </span>
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  · भाव {item.houseFromRef}
                  {item.isRetrograde ? ' · वक्री' : ''}
                </span>
              </div>

              <span className={`text-xs font-semibold ${toneTextClass(item.tone)}`}>
                {toneSymbol(item.tone)} {item.statusTitleHi}
              </span>
            </div>

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {item.detailHi}
            </p>
            <div className="text-[11px] text-light-on-surface dark:text-dark-on-surface">
              <span className="font-medium text-light-secondary dark:text-dark-secondary">
                व्यावहारिक सुझाव:
              </span>{' '}
              {item.remedyOrTipHi}
            </div>
          </div>
        ))}
      </div>

      {/* Compact Daily Sun/Moon/Vaas Coordinate Footer */}
      <footer className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            आज का चन्द्र गोचर
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            {panchang.chandraRashiHi} · भाव {moonHouse}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            सूर्य स्थिति
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            {panchang.suryaRashiHi} ({formatDegreesHi(panchang.sunLongitude % 30)})
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            नक्षत्र
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
            {nakshatraLimb.nameHi} · {nakshatraLimb.lordHi}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            चन्द्र निवास / अग्निवास
          </span>
          <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
            {panchang.chandraNivasHi} · {panchang.agniVaasHi.split(' ')[0]}
          </span>
        </div>
      </footer>
    </article>
  );
};
