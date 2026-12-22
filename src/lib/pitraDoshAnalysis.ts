import { attachPitraPlain, type PlainReading, withPlain } from './plainReading';
import { KundaliData, KundaliPlanetPosition, PlanetKey } from './vedicKundali';

export type PitraDoshIntensity = 'none' | 'mild' | 'moderate' | 'high';

export interface PitraCombinationCheck {
  id: string;
  nameHi: string;
  classicalBasisHi: string;
  triggered: boolean;
  weight: number; // 0..35 contribution when triggered
  detectedPlacementHi: string;
  impactHi: string;
  affectedStreamHi: 'पितृ पक्ष (Paternal)' | 'मातृ पक्ष (Maternal)' | 'वंश व पूर्व-पुण्य (Lineage)' | 'भाग्य व धर्म (9th House)';
}

export interface PitraMitigatingFactor {
  id: string;
  titleHi: string;
  detailHi: string;
}

export type PitraRemedyCategory = 'tarpan' | 'shradh' | 'mantra' | 'daan-seva';

export interface PitraVedicRemedyItem {
  id: string;
  category: PitraRemedyCategory;
  categoryLabelHi: string;
  titleHi: string;
  timingHi: string;
  directionOrItemsHi: string;
  procedureHi: string;
  mantraSanskrit?: string;
  benefitHi: string;
  priority: 'essential' | 'recommended' | 'optional';
}

export interface PitraDoshAnalysisReport {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  hasPitraDosh: boolean;
  intensity: PitraDoshIntensity;
  intensityLabelHi: string;
  intensityScore: number; // 0..100
  primaryTypeHi: string;
  summaryHi: string;
  ninthHouseRashiHi: string;
  ninthHouseLord: KundaliPlanetPosition;
  sunPosition: KundaliPlanetPosition;
  rahuPosition: KundaliPlanetPosition;
  ketuPosition: KundaliPlanetPosition;
  saturnPosition: KundaliPlanetPosition;
  checks: PitraCombinationCheck[];
  triggeredChecks: PitraCombinationCheck[];
  mitigatingFactors: PitraMitigatingFactor[];
  lifeAreasAffectedHi: { areaHi: string; noteHi: string }[];
  remedies: PitraVedicRemedyItem[];
  auspiciousRitualDaysHi: string[];
}

const RASHI_LORD_KEYS: PlanetKey[] = [
  'mars',    // 0 Mesha
  'venus',   // 1 Vrishabha
  'mercury', // 2 Mithuna
  'moon',    // 3 Karka
  'sun',     // 4 Simha
  'mercury', // 5 Kanya
  'venus',   // 6 Tula
  'mars',    // 7 Vrishchika
  'jupiter', // 8 Dhanu
  'saturn',  // 9 Makara
  'saturn',  // 10 Kumbha
  'jupiter', // 11 Meena
];

function angularDistance(lon1: number, lon2: number): number {
  const diff = Math.abs(((lon1 - lon2 + 540) % 360) - 180);
  return Math.round(diff * 10) / 10;
}

function getHouseOffset(fromHouse: number, toHouse: number): number {
  return ((toHouse - fromHouse + 12) % 12) + 1;
}

function analyzePitraDoshCore(kundali: KundaliData): PitraDoshAnalysisReport {
  const byKey = new Map<PlanetKey, KundaliPlanetPosition>();
  for (const p of kundali.planets) {
    byKey.set(p.key, p);
  }

  const sun = byKey.get('sun')!;
  const moon = byKey.get('moon')!;
  const jupiter = byKey.get('jupiter')!;
  const saturn = byKey.get('saturn')!;
  const rahu = byKey.get('rahu')!;
  const ketu = byKey.get('ketu')!;

  const ninthHouse = kundali.houses[8];
  const ninthLordKey = RASHI_LORD_KEYS[ninthHouse.rashiIndex];
  const ninthLord = byKey.get(ninthLordKey)!;

  const checks: PitraCombinationCheck[] = [];

  // 1. Sun–Rahu or Sun–Ketu Conjunction (Primary Grahan Pitra Yoga)
  const sunWithRahu = sun.rashiIndex === rahu.rashiIndex;
  const sunWithKetu = sun.rashiIndex === ketu.rashiIndex;
  const sunNodeOrb = sunWithRahu
    ? angularDistance(sun.siderealLon, rahu.siderealLon)
    : sunWithKetu
    ? angularDistance(sun.siderealLon, ketu.siderealLon)
    : null;
  const isTightSunNode = sunNodeOrb !== null && sunNodeOrb <= 12;

  checks.push({
    id: 'sun-node-conjunction',
    nameHi: 'सूर्य–राहु / सूर्य–केतु युति (पितृ कारक ग्रहण योग)',
    classicalBasisHi: 'बृहत् पाराशर होरा शास्त्र: सूर्य पितृकारक है; राहु/केतु युति से पितृ ऋण प्रमुख होता है।',
    triggered: sunWithRahu || sunWithKetu,
    weight: sunWithRahu || sunWithKetu ? (isTightSunNode ? 34 : 26) : 0,
    detectedPlacementHi: sunWithRahu
      ? `सूर्य व राहु दोनों भाव ${sun.house} (${sun.rashiNameHi}) में युति · अंतर ${sunNodeOrb?.toFixed(1)}°`
      : sunWithKetu
      ? `सूर्य व केतु दोनों भाव ${sun.house} (${sun.rashiNameHi}) में युति · अंतर ${sunNodeOrb?.toFixed(1)}°`
      : `सूर्य भाव ${sun.house} (${sun.rashiNameHi}) में राहु–केतु युति से मुक्त है`,
    impactHi:
      sunWithRahu || sunWithKetu
        ? 'पिता या पूर्वज परंपरा से जुड़े अधूरे दायित्व, आत्मविश्वास में उतार-चढ़ाव और महत्वपूर्ण कार्यों में अंतिम चरण पर विलंब का संकेत मिलता है।'
        : 'पितृकारक सूर्य छाया ग्रहों के सीधे ग्रहण से सुरक्षित है, जो पैतृक आशीर्वाद और स्पष्ट आत्मबल दर्शाता है।',
    affectedStreamHi: 'पितृ पक्ष (Paternal)',
  });

  // 2. Malefics (Rahu / Ketu / Saturn) in 9th House (Pitra & Dharma Bhava)
  const ninthMalefics: KundaliPlanetPosition[] = [];
  if (rahu.house === 9) ninthMalefics.push(rahu);
  if (ketu.house === 9) ninthMalefics.push(ketu);
  if (saturn.house === 9) ninthMalefics.push(saturn);
  const ninthHasNode = rahu.house === 9 || ketu.house === 9;

  checks.push({
    id: 'ninth-house-malefics',
    nameHi: 'नवम (पितृ एवं भाग्य) भाव में राहु, केतु या शनि की स्थिति',
    classicalBasisHi: 'नवम भाव पिता, पूर्वज, कुल-परंपरा और भाग्य का मुख्य स्थान है।',
    triggered: ninthMalefics.length > 0,
    weight: ninthHasNode ? 26 : saturn.house === 9 ? 14 : 0,
    detectedPlacementHi:
      ninthMalefics.length > 0
        ? `नवम भाव (${ninthHouse.rashiNameHi}) में ${ninthMalefics
            .map((p) => `${p.nameHi} (${p.degreeFormatted})`)
            .join(', ')} स्थित`
        : `नवम भाव (${ninthHouse.rashiNameHi}) में राहु, केतु या शनि स्थित नहीं हैं`,
    impactHi:
      ninthMalefics.length > 0
        ? 'भाग्य-वृद्धि में अप्रत्याशित रुकावट, कुल-देवता/पितृ परंपरा से दूरी या उच्च लक्ष्य प्राप्त करने में अतिरिक्त धैर्य की आवश्यकता रहती है।'
        : 'नवम (पितृ/भाग्य) भाव छाया व क्रूर ग्रहों के प्रत्यक्ष दबाव से मुक्त है।',
    affectedStreamHi: 'भाग्य व धर्म (9th House)',
  });

  // 3. 9th Lord (Bhagyesh / Pitra-Bhava Lord) Affliction or Dusthana Placement
  const ninthLordWithRahu = ninthLord.rashiIndex === rahu.rashiIndex;
  const ninthLordWithKetu = ninthLord.rashiIndex === ketu.rashiIndex;
  const ninthLordWithSaturn =
    ninthLord.key !== 'saturn' && ninthLord.rashiIndex === saturn.rashiIndex;
  const ninthLordInDusthana = [6, 8, 12].includes(ninthLord.house);
  const ninthLordDebilitated = ninthLord.dignity === 'debilitated';
  const ninthLordAfflicted =
    ninthLordWithRahu ||
    ninthLordWithKetu ||
    ninthLordWithSaturn ||
    ninthLordInDusthana ||
    ninthLordDebilitated;

  const ninthLordReasons: string[] = [];
  if (ninthLordWithRahu) ninthLordReasons.push('राहु से युति');
  if (ninthLordWithKetu) ninthLordReasons.push('केतु से युति');
  if (ninthLordWithSaturn) ninthLordReasons.push('शनि से युति');
  if (ninthLordInDusthana) ninthLordReasons.push(`दुस्थान (भाव ${ninthLord.house})`);
  if (ninthLordDebilitated) ninthLordReasons.push('नीच राशि अवस्था');

  checks.push({
    id: 'ninth-lord-affliction',
    nameHi: `नवमेश (${ninthLord.nameHi}) की पीड़ित या दुस्थान स्थिति`,
    classicalBasisHi: 'नवम भाव के स्वामी का राहु–केतु–शनि से पीड़ित या ६/८/१२ भाव में होना पितृ-बल क्षीण करता है।',
    triggered: ninthLordAfflicted,
    weight:
      ninthLordWithRahu || ninthLordWithKetu
        ? 22
        : ninthLordDebilitated || (ninthLordInDusthana && ninthLordWithSaturn)
        ? 18
        : ninthLordAfflicted
        ? 12
        : 0,
    detectedPlacementHi: ninthLordAfflicted
      ? `नवमेश ${ninthLord.nameHi} भाव ${ninthLord.house} (${ninthLord.rashiNameHi}) में — ${ninthLordReasons.join(', ')}`
      : `नवमेश ${ninthLord.nameHi} भाव ${ninthLord.house} (${ninthLord.rashiNameHi}, ${ninthLord.dignityLabelHi}) में संतुलित स्थित`,
    impactHi:
      ninthLordAfflicted
        ? 'परिश्रम के अनुपात में भाग्य-सहयोग विलंब से मिलता है; नियमित पितृ तर्पण व धर्म-सेवा से नवमेश का बल शीघ्र जागृत होता है।'
        : 'नवमेश की सुदृढ़ स्थिति पूर्वजों के पुण्य और भाग्य-संरक्षण का शुभ संकेत है।',
    affectedStreamHi: 'भाग्य व धर्म (9th House)',
  });

  // 4. Sun–Saturn Conjunction or Exact Opposition (7th Aspect)
  const sunWithSaturn = sun.rashiIndex === saturn.rashiIndex;
  const sunOppSaturn = (sun.rashiIndex + 6) % 12 === saturn.rashiIndex;
  const sunSaturnTrigger = sunWithSaturn || sunOppSaturn;

  checks.push({
    id: 'sun-saturn-axis',
    nameHi: 'सूर्य–शनि युति या समसप्तक दृष्टि (पितृ–कर्म तनाव)',
    classicalBasisHi: 'सूर्य (पिता) और शनि (कर्म) के प्रत्यक्ष संबंध से पैतृक अपेक्षाओं व वैचारिक अंतर के कर्म-पाठ बनते हैं।',
    triggered: sunSaturnTrigger,
    weight: sunWithSaturn ? 16 : sunOppSaturn ? 11 : 0,
    detectedPlacementHi: sunWithSaturn
      ? `सूर्य व शनि दोनों भाव ${sun.house} (${sun.rashiNameHi}) में युति में`
      : sunOppSaturn
      ? `सूर्य (भाव ${sun.house}) और शनि (भाव ${saturn.house}) परस्पर समसप्तक दृष्टि में`
      : `सूर्य (भाव ${sun.house}) व शनि (भाव ${saturn.house}) के बीच सीधा संघर्ष नहीं है`,
    impactHi:
      sunSaturnTrigger
        ? 'पिता या परिवार के वरिष्ठों के साथ वैचारिक मतभेद या कर्तव्यों का भारी बोझ अनुभव हो सकता है; विनम्र संवाद व सेवा से यह कर्मयोग में बदलता है।'
        : 'पिता व कर्म-भाव के बीच स्वाभाविक सामंजस्य बना रहता है।',
    affectedStreamHi: 'पितृ पक्ष (Paternal)',
  });

  // 5. Moon–Rahu / Moon–Ketu Conjunction (Matru-Pitra / Maternal Ancestral Stream)
  const moonWithRahu = moon.rashiIndex === rahu.rashiIndex;
  const moonWithKetu = moon.rashiIndex === ketu.rashiIndex;
  const moonNodeTrigger = moonWithRahu || moonWithKetu;

  checks.push({
    id: 'moon-node-matru',
    nameHi: 'चन्द्र–राहु / चन्द्र–केतु युति (मातृ-पितृ पक्ष संवेदनशीलता)',
    classicalBasisHi: 'चन्द्रमा मातृ पक्ष और पारिवारिक मनःशांति का कारक है; राहु/केतु युति मातृ-पितृ ऋण दर्शाती है।',
    triggered: moonNodeTrigger,
    weight: moonNodeTrigger ? 15 : 0,
    detectedPlacementHi: moonNodeTrigger
      ? `चन्द्र व ${moonWithRahu ? 'राहु' : 'केतु'} दोनों भाव ${moon.house} (${moon.rashiNameHi}) में युति में`
      : `चन्द्रमा भाव ${moon.house} (${moon.rashiNameHi}) में राहु–केतु युति से मुक्त है`,
    impactHi:
      moonNodeTrigger
        ? 'परिवार में अकारण भावनात्मक अशांति, मानसिक चिंता या मातृ पक्ष के पूर्वजों की स्मृति से जुड़े संस्कारों की आवश्यकता उभरती है।'
        : 'मातृ-पितृ धारा सौम्य है, जिससे घरेलू शांति और भावनात्मक स्थिरता को बल मिलता है।',
    affectedStreamHi: 'मातृ पक्ष (Maternal)',
  });

  // 6. 5th House (Purva-Punya & Lineage) Rahu / Ketu Influence
  const fifthNode = rahu.house === 5 ? rahu : ketu.house === 5 ? ketu : null;

  checks.push({
    id: 'fifth-house-purva-punya',
    nameHi: 'पंचम (पूर्व-पुण्य व वंश) भाव में राहु या केतु',
    classicalBasisHi: 'पंचम भाव पूर्व-पुण्य, संतान व कुल-वंश वृद्धि का स्थान है; यहाँ छाया ग्रह वंश-ऋण का संकेत देते हैं।',
    triggered: fifthNode !== null,
    weight: fifthNode ? 14 : 0,
    detectedPlacementHi: fifthNode
      ? `${fifthNode.nameHi} पंचम भाव (${fifthNode.rashiNameHi}) में स्थित — नवम भाव पर भी त्रिकोण दृष्टि`
      : `पंचम भाव (${kundali.houses[4].rashiNameHi}) राहु–केतु के प्रत्यक्ष प्रभाव से मुक्त है`,
    impactHi:
      fifthNode
        ? 'संतान, शिक्षा या सृजनात्मक योजनाओं में अचानक मोड़ आते हैं; अमावस्या तर्पण और पीपल सेवा से पूर्व-पुण्य सशक्त होता है।'
        : 'पंचम (पूर्व-पुण्य) भाव स्पष्ट और संतुलित है।',
    affectedStreamHi: 'वंश व पूर्व-पुण्य (Lineage)',
  });

  // 7. Jupiter (Guru / Ancestral Grace) Affliction
  const jupWithRahu = jupiter.rashiIndex === rahu.rashiIndex;
  const jupWithKetu = jupiter.rashiIndex === ketu.rashiIndex;
  const jupDebilitated = jupiter.dignity === 'debilitated';
  const jupAfflicted = jupWithRahu || jupWithKetu || jupDebilitated;

  checks.push({
    id: 'jupiter-ancestral-grace',
    nameHi: 'बृहस्पति (कुलगुरु व वंश-आशीर्वाद कारक) की पीड़ित स्थिति',
    classicalBasisHi: 'गुरु वंश-परंपरा, आध्यात्मिक पुण्य और पितृ-कृपा का रक्षक ग्रह है।',
    triggered: jupAfflicted,
    weight: jupWithRahu || jupWithKetu ? 14 : jupDebilitated ? 10 : 0,
    detectedPlacementHi: jupAfflicted
      ? `बृहस्पति भाव ${jupiter.house} (${jupiter.rashiNameHi}) में ${
          jupWithRahu
            ? 'राहु युति (गुरु-चांडाल)'
            : jupWithKetu
            ? 'केतु युति'
            : 'नीच अवस्था'
        }`
      : `बृहस्पति भाव ${jupiter.house} (${jupiter.rashiNameHi}, ${jupiter.dignityLabelHi}) में शुभ बल में स्थित`,
    impactHi:
      jupAfflicted
        ? 'शुभ कार्यों (विवाह, गृह निर्माण, उच्च शिक्षा) में प्रारंभिक बाधा या गुरु-मार्गदर्शन मिलने में विलंब हो सकता है।'
        : 'बृहस्पति का संतुलित बल कुल-परंपरा और शुभ कार्यों की रक्षा करता है।',
    affectedStreamHi: 'वंश व पूर्व-पुण्य (Lineage)',
  });

  // 8. Sun Debilitated or in Dusthana / Rahu's Trinal Aspect on 9th House
  const sunWeakHouse = [6, 8, 12].includes(sun.house);
  const sunDebilitated = sun.dignity === 'debilitated';
  const rahuAspects9th = rahu.house === 1 || rahu.house === 5;
  const auxiliaryTrigger = sunDebilitated || (sunWeakHouse && rahuAspects9th);

  checks.push({
    id: 'sun-weakness-rahu-drishti',
    nameHi: 'सूर्य नीच/दुस्थान स्थिति अथवा राहु की नवम भाव पर त्रिकोण दृष्टि',
    classicalBasisHi: 'पितृकारक सूर्य के क्षीण होने या राहु की नवम दृष्टि से पैतृक ऊर्जा को नियमित पोषण की आवश्यकता होती है।',
    triggered: auxiliaryTrigger,
    weight: sunDebilitated ? 12 : auxiliaryTrigger ? 10 : 0,
    detectedPlacementHi: auxiliaryTrigger
      ? `सूर्य भाव ${sun.house} (${sun.rashiNameHi}, ${sun.dignityLabelHi}) · राहु भाव ${rahu.house}`
      : `सूर्य (${sun.dignityLabelHi}, भाव ${sun.house}) और राहु दृष्टि दोनों नियंत्रित हैं`,
    impactHi:
      auxiliaryTrigger
        ? 'प्रातःकालीन सूर्य अर्घ्य और पिता/वरिष्ठों के आशीर्वाद से पितृकारक तेज तुरंत प्रबल होता है।'
        : 'पितृकारक सूर्य को अतिरिक्त दुस्थान या नीच बाधा नहीं है।',
    affectedStreamHi: 'पितृ पक्ष (Paternal)',
  });

  // Positive Mitigating Factors (Cancellation / Relief)
  const mitigatingFactors: PitraMitigatingFactor[] = [];

  const jupTo9 = getHouseOffset(jupiter.house, 9);
  const jupToSun = getHouseOffset(jupiter.house, sun.house);
  if ([1, 5, 7, 9].includes(jupTo9) && !jupAfflicted) {
    mitigatingFactors.push({
      id: 'jup-protects-9th',
      titleHi: 'नवम (पितृ) भाव पर शुभ बृहस्पति का संरक्षण',
      detailHi: `बृहस्पति भाव ${jupiter.house} से नवम भाव को शुभ दृष्टि/युति दे रहे हैं, जिससे पितृ दोष का प्रभाव स्वतः सौम्य होता है।`,
    });
  }
  if ([1, 5, 7, 9].includes(jupToSun) && !jupAfflicted) {
    mitigatingFactors.push({
      id: 'jup-protects-sun',
      titleHi: 'पितृकारक सूर्य पर देवगुरु बृहस्पति की कृपा दृष्टि',
      detailHi: `बृहस्पति की शुभ दृष्टि सूर्य के तेज और पैतृक आशीर्वाद की रक्षा करती है।`,
    });
  }
  if (sun.dignity === 'exalted' || sun.dignity === 'own') {
    mitigatingFactors.push({
      id: 'sun-strong-dignity',
      titleHi: `सूर्य की ${sun.dignityLabelHi} स्थिति`,
      detailHi: `सूर्य ${sun.rashiNameHi} राशि में सशक्त होने से पितृ-बल उच्च रहता है और सरल उपायों से शीघ्र शांति मिलती है।`,
    });
  }
  if (ninthLord.dignity === 'exalted' || ninthLord.dignity === 'own') {
    mitigatingFactors.push({
      id: 'ninth-lord-strong',
      titleHi: `नवमेश ${ninthLord.nameHi} की ${ninthLord.dignityLabelHi} स्थिति`,
      detailHi: `भाग्येश ${ninthLord.nameHi} का सशक्त होना दर्शाता है कि पूर्वजों का पुण्य संकट के समय आपकी रक्षा करता है।`,
    });
  }

  const triggeredChecks = checks.filter((c) => c.triggered);
  const rawScore = triggeredChecks.reduce((sum, c) => sum + c.weight, 0);
  const mitigationDiscount = Math.min(20, mitigatingFactors.length * 7);
  const intensityScore = Math.max(
    0,
    Math.min(100, rawScore > 0 ? Math.max(12, rawScore - mitigationDiscount) : 0)
  );

  // Determine intensity tier
  const hasCoreTrigger =
    sunWithRahu || sunWithKetu || ninthHasNode || ninthLordWithRahu || ninthLordWithKetu;

  let intensity: PitraDoshIntensity = 'none';
  if (intensityScore >= 52 || (hasCoreTrigger && triggeredChecks.length >= 3)) {
    intensity = 'high';
  } else if (intensityScore >= 28 || hasCoreTrigger) {
    intensity = 'moderate';
  } else if (triggeredChecks.length > 0) {
    intensity = 'mild';
  }

  const intensityLabelMap: Record<PitraDoshIntensity, string> = {
    none: 'पितृ दोष अनुपस्थित (शुभ पितृ-आशीर्वाद)',
    mild: 'सौम्य पितृ ऋण संकेत (सरल घरेलू तर्पण पर्याप्त)',
    moderate: 'मध्यम पितृ दोष योग (नियमित तर्पण व अमावस्या श्राद्ध अनुशंसित)',
    high: 'प्रबल पितृ दोष योग (विधिवत तर्पण, श्राद्ध व शांति अनुष्ठान आवश्यक)',
  };

  let primaryTypeHi = 'पितृ-अनुग्रह (दोष-मुक्त स्थिति)';
  if (sunWithRahu || sunWithKetu) {
    primaryTypeHi = sunWithRahu
      ? 'सूर्य–राहु प्रमुख पितृ दोष योग'
      : 'सूर्य–केतु पितृ ऋण योग';
  } else if (ninthHasNode) {
    primaryTypeHi = rahu.house === 9
      ? 'नवम भाव राहु पितृ दोष'
      : 'नवम भाव केतु पितृ योग';
  } else if (ninthLordWithRahu || ninthLordWithKetu) {
    primaryTypeHi = `नवमेश (${ninthLord.nameHi})–छाया ग्रह पितृ योग`;
  } else if (moonNodeTrigger) {
    primaryTypeHi = 'मातृ-पितृ ऋण संकेत (चन्द्र–छाया युति)';
  } else if (fifthNode) {
    primaryTypeHi = 'पूर्व-पुण्य / वंश पितृ संकेत (पंचम भाव)';
  } else if (sunSaturnTrigger) {
    primaryTypeHi = 'सूर्य–शनि सौम्य पितृ कर्मयोग';
  } else if (triggeredChecks.length > 0) {
    primaryTypeHi = triggeredChecks[0].nameHi;
  }

  const summaryHi =
    intensity === 'none'
      ? `आपकी जन्म कुंडली में सूर्य (भाव ${sun.house}), नवम (पितृ) भाव (${ninthHouse.rashiNameHi}) और नवमेश ${ninthLord.nameHi} की समग्र जाँच में कोई प्रमुख पितृ दोष नहीं पाया गया। पूर्वजों के प्रति कृतज्ञता, अमावस्या अन्नदान और माता-पिता की सेवा से यह शुभ पितृ-आशीर्वाद और भी सुदृढ़ बना रहेगा।`
      : intensity === 'mild'
      ? `कुंडली के ८ शास्त्रीय मानकों में से ${triggeredChecks.length} सौम्य संकेत मिले हैं (${primaryTypeHi})। यह भय का विषय नहीं है — यह केवल पूर्वजों के प्रति कृतज्ञ स्मरण, नियमित सूर्य अर्घ्य और अमावस्या पर सरल तर्पण व सेवा का संकेत देता है।`
      : intensity === 'moderate'
      ? `आपकी जन्म कुंडली में ${triggeredChecks.length} पितृ दोष योग (${primaryTypeHi}) चिन्हित हुए हैं${
          mitigatingFactors.length > 0
            ? `, हालांकि ${mitigatingFactors.length} शुभ रक्षक योग इसके प्रभाव को काफी हद तक संतुलित करते हैं`
            : ''
        }। पितृ पक्ष व अमावस्या पर विधिवत तर्पण, श्राद्ध एवं पंचबलि सेवा से पारिवारिक सौहार्द और भाग्य-प्रवाह सहज होता है।`
      : `कुंडली में ${triggeredChecks.length} प्रबल पितृ दोष संयोजन (${primaryTypeHi}) सक्रिय हैं। शास्त्रीय विधान के अनुसार नियमित अमावस्या तर्पण, पितृ पक्ष में विधिवत श्राद्ध/पिंडदान और पीपल-सूर्य साधना द्वारा पूर्वजों को संतुष्ट करने से जीवन की दीर्घकालिक बाधाएँ शांत होती हैं।`;

  const lifeAreasAffectedHi: { areaHi: string; noteHi: string }[] =
    intensity === 'none'
      ? [
          {
            areaHi: 'पैतृक आशीर्वाद व स्थिरता',
            noteHi: 'परिवार की परंपरा और वरिष्ठों के मार्गदर्शन से जीवन के महत्वपूर्ण निर्णयों में सहज सहयोग मिलता है।',
          },
          {
            areaHi: 'शुभ कार्य व उन्नति',
            noteHi: 'मांगलिक कार्यों, शिक्षा और करियर विकास में पूर्वजों के पुण्य से अनुकूल अवसर बनते हैं।',
          },
        ]
      : [
          {
            areaHi: 'भाग्य व करियर निरंतरता',
            noteHi: 'कठिन परिश्रम के बाद अंतिम क्षण में कार्य अटकना या पदोन्नति/व्यापारिक विस्तार में अनावश्यक विलंब होना।',
          },
          {
            areaHi: 'पारिवारिक सौहार्द व वरिष्ठ संवाद',
            noteHi: 'परिवार में पीढ़ीगत मतभेद, बिना बड़े कारण के तनाव या घर के वातावरण में भारीपन अनुभव होना।',
          },
          {
            areaHi: 'मांगलिक कार्य व वंश-सुख',
            noteHi: 'विवाह, गृह निर्माण या संतान से जुड़े शुभ संकल्पों में प्रारंभिक देरी — जो पितृ शांति उपायों से शीघ्र सुगम होती है।',
          },
        ];

  const remedies: PitraVedicRemedyItem[] = [
    {
      id: 'pitra-remedy-tarpan',
      category: 'tarpan',
      categoryLabelHi: 'तर्पण विधि (Tarpan)',
      titleHi: 'दक्षिणाभिमुख तिल–जल पितृ तर्पण',
      timingHi: 'प्रत्येक अमावस्या एवं पितृ पक्ष (आश्विन कृष्ण पक्ष) · प्रातः या अपराह्न (कुतप काल ११:३०–१२:३०)',
      directionOrItemsHi: 'दक्षिण दिशा · ताँबे का पात्र · शुद्ध जल, काले तिल, कुशा (दूर्वा) व जौ',
      procedureHi:
        'स्नान के उपरांत दक्षिण दिशा की ओर मुख कर बैठें। ताँबे के पात्र में शुद्ध जल, थोड़े काले तिल, जौ और कुशा मिलाकर दाहिने हाथ के अँगूठे व तर्जनी के मध्य भाग (पितृ तीर्थ) से पूर्वजों का नाम/गोत्र स्मरण करते हुए ३–३ अंजलि जल अर्पित करें।',
      mantraSanskrit: 'ॐ आगच्छन्तु मे पितरः इमं गृह्णन्तु जलान्जलिम्। ॐ पितृभ्यः स्वधा नमः॥',
      benefitHi:
        'शास्त्रों में तिल-जल तर्पण को पितरों की तृप्ति का सबसे सरल, तत्काल फलदायी और सर्वसुलभ वैदिक उपाय कहा गया है।',
      priority: intensity === 'none' ? 'optional' : 'essential',
    },
    {
      id: 'pitra-remedy-shradh',
      category: 'shradh',
      categoryLabelHi: 'श्राद्ध व पिंडदान (Shradh Rituals)',
      titleHi:
        intensity === 'high'
          ? 'पितृ पक्ष तिथि श्राद्ध, पंचबलि एवं त्रिपिंडी/नारायण बलि संकल्प'
          : 'सर्वपितृ अमावस्या श्राद्ध एवं पंचबलि भोग',
      timingHi: 'पितृ पक्ष (महालय श्राद्ध) · सर्वपितृ अमावस्या · पूर्वजों की पुण्यतिथि',
      directionOrItemsHi: 'सात्त्विक खीर-पूरी/अन्न · पंचबलि (गौ, श्वान, काक, देव, पिपीलिका) · दक्षिणा',
      procedureHi:
        intensity === 'high'
          ? 'पितृ पक्ष में पूर्वजों की तिथि या सर्वपितृ अमावस्या पर योग्य विद्वान के मार्गदर्शन में विधिवत श्राद्ध व पिंडदान करें। पंचबलि (गाय, कुत्ता, कौआ, चींटी व देवता के निमित्त अन्न) अवश्य निकालें। प्रबल योग में गया जी, हरिद्वार, प्रयागराज या त्र्यंबकेश्वर में त्रिपिंडी श्राद्ध करना अत्यंत श्रेष्ठ माना गया है।'
          : 'पितृ पक्ष की अमावस्या व पूर्वजों की पुण्यतिथि पर शुद्ध सात्त्विक भोजन बनाकर सर्वप्रथम गाय, कौए, कुत्ते और चींटियों (पंचबलि) को अर्पित करें तथा किसी विद्वान या ज़रूरतमंद बुजुर्ग को श्रद्धापूर्वक भोजन कराएँ।',
      benefitHi:
        'अतृप्त पितृ-ऋण शांत होता है, कुल-परंपरा में शुभ कार्यों के अवरोध दूर होते हैं और पारिवारिक समृद्धि का मार्ग खुलता है।',
      priority: intensity === 'high' || intensity === 'moderate' ? 'essential' : 'recommended',
    },
    {
      id: 'pitra-remedy-mantra',
      category: 'mantra',
      categoryLabelHi: 'वैदिक पितृ मंत्र (Mantras)',
      titleHi: 'पितृ गायत्री मंत्र एवं पितृ सूक्त पाठ',
      timingHi: 'अमावस्या, रविवार व शनिवार · प्रातः २१ या १०८ जप',
      directionOrItemsHi: 'शांत पूजा स्थान · घी या तिल के तेल का दीपक · शुद्ध उच्चारण',
      procedureHi:
        'प्रातः स्नान के बाद शांत मन से पितृ गायत्री मंत्र का २१ या १०८ बार जप करें। अमावस्या के दिन भगवद्गीता के ७वें अध्याय या गरुड़ पुराण/पितृ स्तोत्र का पाठ कर उसका पुण्य पूर्वजों को समर्पित करें।',
      mantraSanskrit:
        'ॐ देवताभ्यः पितृभ्यश्च महायोगिभ्य एव च। नमः स्वाहायै स्वधायै नित्यमेव नमो नमः॥',
      benefitHi:
        'पूर्वजों के प्रति आध्यात्मिक संवेदना और सूक्ष्म कृतज्ञता जागृत होती है तथा सूर्य–राहु/नवम भाव की अशांति शांत होती है।',
      priority: intensity === 'none' ? 'recommended' : 'essential',
    },
    {
      id: 'pitra-remedy-surya-peepal',
      category: 'daan-seva',
      categoryLabelHi: 'सूर्य अर्घ्य, पीपल सेवा व दीपदान',
      titleHi: 'दैनिक सूर्य अर्घ्य, पीपल जल-अर्पण एवं दक्षिणाभिमुख दीपदान',
      timingHi: 'दैनिक प्रातः (सूर्य अर्घ्य) · शनिवार व अमावस्या सायं (पीपल व दीपदान)',
      directionOrItemsHi: 'ताँबे का लोटा · पीपल वृक्ष को मीठा जल · अमावस्या सायं दक्षिण दिशा में तिल के तेल का दीपक',
      procedureHi:
        'प्रतिदिन उगते सूर्य को ताँबे के पात्र से जल अर्पित करें। प्रत्येक शनिवार और अमावस्या को पीपल के वृक्ष की जड़ में कच्चा दूध मिश्रित जल चढ़ाकर ७ परिक्रमा करें तथा सायंकाल घर की दक्षिण दिशा में पितरों के निमित्त सरसों/तिल के तेल का दीपक जलाएँ।',
      mantraSanskrit: 'ॐ नमो भगवते वासुदेवाय। ॐ घृणि सूर्याय नमः॥',
      benefitHi:
        'पीपल में श्री विष्णु व पितरों का वास माना गया है; यह नियमित अभ्यास ग्रह-दोष और पितृ-असंतोष दोनों को शांत करता है।',
      priority: 'essential',
    },
    {
      id: 'pitra-remedy-seva-daan',
      category: 'daan-seva',
      categoryLabelHi: 'अमावस्या अन्नदान व जीवित पितृ सेवा',
      titleHi: 'माता-पिता की सेवा, वृद्धाश्रम अन्नदान एवं छायादार वृक्षारोपण',
      timingHi: 'प्रत्येक अमावस्या, संक्रांति एवं दैनिक आचरण',
      directionOrItemsHi: 'अन्न, वस्त्र, जल-पात्र, काले तिल, गुड़ दान · पीपल/बरगद/आँवला वृक्ष लगाना',
      procedureHi:
        'जीवित माता-पिता, दादा-दादी और परिवार के वरिष्ठों का सम्मान व सेवा सबसे बड़ा प्रत्यक्ष पितृ-यज्ञ है। अमावस्या पर ज़रूरतमंद बुजुर्गों को अन्न-वस्त्र दान करें और वर्ष में कम से कम एक पीपल, बरगद या तुलसी का पौधा लगाकर उसकी देखभाल करें।',
      benefitHi:
        'वैदिक परंपरा में जीवित पितरों की प्रसन्नता और निस्वार्थ अन्नदान को समस्त अनुष्ठानों का सार माना गया है।',
      priority: 'recommended',
    },
  ];

  const auspiciousRitualDaysHi = [
    'पितृ पक्ष (आश्विन कृष्ण प्रतिपदा से सर्वपितृ अमावस्या — १६ दिवसीय महाकाल)',
    'मासिक अमावस्या (विशेषकर सोमवती अमावस्या, मौनी अमावस्या एवं शनैश्चरी अमावस्या)',
    'मकर संक्रांति, अक्षय तृतीया एवं पूर्वजों की वार्षिक पुण्यतिथि',
  ];

  return {
    hasPitraDosh: intensity !== 'none',
    intensity,
    intensityLabelHi: intensityLabelMap[intensity],
    intensityScore,
    primaryTypeHi,
    summaryHi,
    ninthHouseRashiHi: ninthHouse.rashiNameHi,
    ninthHouseLord: ninthLord,
    sunPosition: sun,
    rahuPosition: rahu,
    ketuPosition: ketu,
    saturnPosition: saturn,
    checks,
    triggeredChecks,
    mitigatingFactors,
    lifeAreasAffectedHi,
    remedies,
    auspiciousRitualDaysHi,
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function analyzePitraDosh(
  ...args: Parameters<typeof analyzePitraDoshCore>
): ReturnType<typeof analyzePitraDoshCore> {
  return withPlain(attachPitraPlain, analyzePitraDoshCore(...args));
}
