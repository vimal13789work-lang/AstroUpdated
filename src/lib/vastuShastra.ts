export type VastuDirectionId =
  | 'N'
  | 'NE'
  | 'E'
  | 'SE'
  | 'S'
  | 'SW'
  | 'W'
  | 'NW'
  | 'CENTER';

export type VastuUseCaseId =
  | 'all'
  | 'pooja'
  | 'study'
  | 'kitchen'
  | 'bedroom'
  | 'wealth'
  | 'entrance';

export interface VastuSectorInfo {
  id: VastuDirectionId;
  angleDeg: number; // 0 = North, clockwise (NE=45, E=90, etc.), -1 for center
  nameHi: string;
  nameEn: string;
  sanskritZoneHi: string;
  dikpalaHi: string;
  dikpalaEn: string;
  planetKey: 'mercury' | 'jupiter' | 'sun' | 'venus' | 'mars' | 'rahu' | 'saturn' | 'moon' | 'brahma';
  planetHi: string;
  planetEn: string;
  elementHi: string;
  elementEn: string;
  idealUsesHi: string[];
  idealUsesEn: string[];
  avoidHi: string;
  avoidEn: string;
  remedyHi: string;
  remedyEn: string;
  useCases: VastuUseCaseId[];
}

export const VASTU_USE_CASES: {
  id: VastuUseCaseId;
  labelHi: string;
  labelEn: string;
}[] = [
  { id: 'all', labelHi: 'संपूर्ण वास्तु चक्र', labelEn: 'Full Vastu Mandala' },
  { id: 'pooja', labelHi: 'पूजा व ध्यान कक्ष', labelEn: 'Pooja & Meditation' },
  { id: 'study', labelHi: 'अध्ययन व कार्य डेस्क', labelEn: 'Study & Work Desk' },
  { id: 'kitchen', labelHi: 'रसोई व अग्नि', labelEn: 'Kitchen & Hearth' },
  { id: 'bedroom', labelHi: 'मुख्य शयनकक्ष', labelEn: 'Master Bedroom' },
  { id: 'wealth', labelHi: 'धन व तिजोरी', labelEn: 'Treasury & Wealth' },
  { id: 'entrance', labelHi: 'मुख्य प्रवेश द्वार', labelEn: 'Main Entrance' },
];

/**
 * किस दिशा में कौन सा कमरा: बृहद्वास्तुमाला 150-155, वास्तुसौख्य 274-280, विश्वकर्मप्रकाश 2.94-98 (तीनों की सोलह घर वाली सूची)।
 * कुआँ: बृहद्वास्तुमाला 115 (मुहूर्त चिन्तामणि का श्लोक), विश्वकर्मप्रकाश, जलाशय 15-17। सोने की दिशा: विश्वकर्मप्रकाश, शयन 52-54।
 * उपाय (remedy) के रंग और सजावट ऐप के अपने सुझाव हैं।
 */
export const VASTU_SECTORS: VastuSectorInfo[] = [
  {
    id: 'N',
    angleDeg: 0,
    nameHi: 'उत्तर दिशा',
    nameEn: 'North',
    sanskritZoneHi: 'उदीची (कुबेर क्षेत्र)',
    dikpalaHi: 'श्री कुबेर देव',
    dikpalaEn: 'Kubera (Lord of Abundance)',
    planetKey: 'mercury',
    planetHi: 'बुध (Mercury)',
    planetEn: 'Budha (Mercury)',
    elementHi: 'जल तत्व',
    elementEn: 'Water (Jala)',
    idealUsesHi: ['धन और कीमती सामान', 'दवाइयाँ और इलाज (ईशान की तरफ़)', 'मनोरंजन या दंपती का कमरा (वायव्य की तरफ़)', 'कुआँ, बोरिंग या पानी'],
    idealUsesEn: ['Money and valuables', 'Medicines and care (towards north-east)', 'Leisure or couple’s room (towards north-west)', 'Well, borewell or water'],
    avoidHi: 'सोते समय सिर उत्तर की ओर न रखें।',
    avoidEn: 'Do not sleep with your head to the north.',
    remedyHi: 'उत्तर दिशा स्वच्छ रखें, हल्का हरा या सफेद रंग व बुध यंत्र/तुलसी पौधा शुभ है।',
    remedyEn: 'Keep bright, open, and decluttered; soft green or ivory accents strengthen Budha clarity.',
    useCases: ['wealth', 'entrance'],
  },
  {
    id: 'NE',
    angleDeg: 45,
    nameHi: 'ईशान कोण (उत्तर-पूर्व)',
    nameEn: 'Northeast (Ishanya)',
    sanskritZoneHi: 'ईशान कोण (शिव व गुरु क्षेत्र)',
    dikpalaHi: 'भगवान शिव (ईशान)',
    dikpalaEn: 'Ishana (Shiva)',
    planetKey: 'jupiter',
    planetHi: 'बृहस्पति (Jupiter)',
    planetEn: 'Guru (Jupiter)',
    elementHi: 'जल व आकाश',
    elementEn: 'Water + Ether (Sacred Clarity)',
    idealUsesHi: ['पूजा घर', 'रोज़ के सामान का भंडार (पूर्व की तरफ़)', 'दवाइयाँ (उत्तर की तरफ़)', 'कुआँ, बोरिंग या पानी'],
    idealUsesEn: ['Prayer room', 'General store (towards east)', 'Medicines (towards north)', 'Well, borewell or water'],
    avoidHi: 'रसोई और शौचालय यहाँ की सूची में नहीं हैं; उन्हें उनकी अपनी दिशा दें।',
    avoidEn: 'Kitchen and toilet are not on this corner’s list; give them their own directions.',
    remedyHi: 'प्रातः ईशान कोण में दीपक प्रज्वलित करें व जल से भरा ताम्र कलश रखें।',
    remedyEn: 'Keep the zone sacred, airy, and serene; light a morning diya and keep a copper water vessel.',
    useCases: ['pooja'],
  },
  {
    id: 'E',
    angleDeg: 90,
    nameHi: 'पूर्व दिशा',
    nameEn: 'East',
    sanskritZoneHi: 'प्राची (इन्द्र व सूर्य क्षेत्र)',
    dikpalaHi: 'देवराज इन्द्र एवं सूर्य',
    dikpalaEn: 'Indra & Surya',
    planetKey: 'sun',
    planetHi: 'सूर्य (Sun)',
    planetEn: 'Surya (Sun)',
    elementHi: 'वायु व प्रकाश',
    elementEn: 'Air & Morning Light',
    idealUsesHi: ['स्नानघर, या लक्ष्मी का स्थान (दो ग्रंथ, दो मत)', 'घर के सामान का भंडार (ईशान की तरफ़)', 'दही मथने, यानी रसोई की तैयारी की जगह (आग्नेय की तरफ़)'],
    idealUsesEn: ['Bathroom, or the place of Lakshmi (two texts differ)', 'General store (towards north-east)', 'Churning or food preparation (towards south-east)'],
    avoidHi: 'यहाँ कुएँ पर ग्रंथों में मतभेद है: एक समृद्धि कहता है, गर्ग मना करते हैं।',
    avoidEn: 'Texts differ on a well here: one promises prosperity, Garga advises against it.',
    remedyHi: 'पूर्व दिशा की दीवार पर उगते सूर्य की कलाकृति या ताँबे का सूर्य प्रतीक लगाएँ।',
    remedyEn: 'Invite morning sunlight and place natural wood or warm copper accents.',
    useCases: ['entrance'],
  },
  {
    id: 'SE',
    angleDeg: 135,
    nameHi: 'आग्नेय कोण (दक्षिण-पूर्व)',
    nameEn: 'Southeast (Agneya)',
    sanskritZoneHi: 'आग्नेय कोण (अग्नि क्षेत्र)',
    dikpalaHi: 'अग्नि देव',
    dikpalaEn: 'Agni (Fire Deity)',
    planetKey: 'venus',
    planetHi: 'शुक्र (Venus)',
    planetEn: 'Shukra (Venus)',
    elementHi: 'अग्नि तत्व',
    elementEn: 'Fire (Agni)',
    idealUsesHi: ['रसोई और चूल्हा', 'रसोई की तैयारी (पूर्व की तरफ़)', 'घी और तेल रखना (दक्षिण की तरफ़)'],
    idealUsesEn: ['Kitchen and stove', 'Food preparation (towards east)', 'Storing ghee and oil (towards south)'],
    avoidHi: 'कुआँ या बोरिंग यहाँ मना है।',
    avoidEn: 'A well or borewell is advised against here.',
    remedyHi: 'यदि रसोई अन्यत्र हो तो आग्नेय में संध्या दीपक या गर्म लाल/नारंगी प्रकाश रखें।',
    remedyEn: 'Balance with warm terracotta or coral hues and an evening lamp if kitchen is elsewhere.',
    useCases: ['kitchen'],
  },
  {
    id: 'S',
    angleDeg: 180,
    nameHi: 'दक्षिण दिशा',
    nameEn: 'South',
    sanskritZoneHi: 'अवाची (यम क्षेत्र)',
    dikpalaHi: 'धर्मराज यम देव',
    dikpalaEn: 'Yama (Lord of Order)',
    planetKey: 'mars',
    planetHi: 'मंगल (Mars)',
    planetEn: 'Mangala (Mars)',
    elementHi: 'पृथ्वी व अग्नि',
    elementEn: 'Earth & Strength',
    idealUsesHi: ['सोने का कमरा', 'घी और तेल रखना (आग्नेय की तरफ़)', 'शौचालय (नैऋत्य की तरफ़)'],
    idealUsesEn: ['Bedroom', 'Storing ghee and oil (towards south-east)', 'Toilet (towards south-west)'],
    avoidHi: 'कुआँ या बोरिंग यहाँ मना है।',
    avoidEn: 'A well or borewell is advised against here.',
    remedyHi: 'दक्षिण दिशा में भारी फर्नीचर व्यवस्थित करें और मिट्टी/ईंट रंगों का संतुलन रखें।',
    remedyEn: 'Anchor with sturdy furniture and earthy warm tones for stability and restful sleep.',
    useCases: ['bedroom', 'entrance'],
  },
  {
    id: 'SW',
    angleDeg: 225,
    nameHi: 'नैऋत्य कोण (दक्षिण-पश्चिम)',
    nameEn: 'Southwest (Nairitya)',
    sanskritZoneHi: 'नैऋत्य कोण (स्थिरता क्षेत्र)',
    dikpalaHi: 'निर्ऋति देव एवं पितृ',
    dikpalaEn: 'Nirriti (Grounding)',
    planetKey: 'rahu',
    planetHi: 'राहु (Rahu)',
    planetEn: 'Rahu (North Node)',
    elementHi: 'पृथ्वी तत्व',
    elementEn: 'Heavy Earth (Prithvi)',
    idealUsesHi: ['औज़ार और भारी सामान (ग्रंथ में शस्त्र का कमरा)', 'शौचालय (दक्षिण की तरफ़)', 'पढ़ाई का कमरा (पश्चिम की तरफ़)'],
    idealUsesEn: ['Tools and heavy things (the texts say weapons room)', 'Toilet (towards south)', 'Study room (towards west)'],
    avoidHi: 'कुआँ या बोरिंग यहाँ सबसे ज़्यादा मना है।',
    avoidEn: 'A well or borewell is most strongly advised against here.',
    remedyHi: 'नैऋत्य को सबसे भारी व स्थिर रखें; पीले/मिट्टी के रंग स्थायित्व बढ़ाते हैं।',
    remedyEn: 'Keep this corner grounded and heavier than the Northeast; ochre tones reinforce steadiness.',
    useCases: ['study'],
  },
  {
    id: 'W',
    angleDeg: 270,
    nameHi: 'पश्चिम दिशा',
    nameEn: 'West',
    sanskritZoneHi: 'प्रतीची (वरुण क्षेत्र)',
    dikpalaHi: 'वरुण देव',
    dikpalaEn: 'Varuna (Cosmic Law)',
    planetKey: 'saturn',
    planetHi: 'शनि (Saturn)',
    planetEn: 'Shani (Saturn)',
    elementHi: 'अंतरिक्ष व वायु',
    elementEn: 'Space & Discipline',
    idealUsesHi: ['भोजन का कमरा', 'पढ़ाई का कमरा (नैऋत्य की तरफ़)', 'अकेले शांत होने की जगह (वायव्य की तरफ़)'],
    idealUsesEn: ['Dining room', 'Study room (towards south-west)', 'A place to be alone and calm down (towards north-west)'],
    avoidHi: 'सोते समय सिर पश्चिम की ओर न रखें; सफ़र में ही ठीक माना गया है।',
    avoidEn: 'Do not sleep with your head to the west; it is accepted only while travelling.',
    remedyHi: 'नीले, स्लेटी या सफेद रंग व व्यवस्थित पुस्तक-रैक शनि बल को संतुलित करते हैं।',
    remedyEn: 'Clean shelves and muted slate, cream, or cobalt accents support Shani discipline.',
    useCases: ['study', 'entrance'],
  },
  {
    id: 'NW',
    angleDeg: 315,
    nameHi: 'वायव्य कोण (उत्तर-पश्चिम)',
    nameEn: 'Northwest (Vayavya)',
    sanskritZoneHi: 'वायव्य कोण (वायु क्षेत्र)',
    dikpalaHi: 'वायु देव',
    dikpalaEn: 'Vayu (Wind Deity)',
    planetKey: 'moon',
    planetHi: 'चन्द्र (Moon)',
    planetEn: 'Chandra (Moon)',
    elementHi: 'वायु तत्व',
    elementEn: 'Air (Vayu)',
    idealUsesHi: ['अनाज और बचत का भंडार', 'मनोरंजन या दंपती का कमरा (उत्तर की तरफ़)', 'अकेले शांत होने की जगह (पश्चिम की तरफ़)'],
    idealUsesEn: ['Store for grain and savings', 'Leisure or couple’s room (towards north)', 'A place to be alone and calm down (towards west)'],
    avoidHi: 'कुआँ या बोरिंग यहाँ मना है।',
    avoidEn: 'A well or borewell is advised against here.',
    remedyHi: 'वायु संचार और सफेद/रजत रंग की स्वच्छता चन्द्र मन को प्रसन्न रखती है।',
    remedyEn: 'Good cross-ventilation and soft white or pearl accents soothe Chandra energy.',
    useCases: ['wealth'],
  },
  {
    id: 'CENTER',
    angleDeg: -1,
    nameHi: 'ब्रह्मस्थान (मध्य क्षेत्र)',
    nameEn: 'Brahmasthana (Center)',
    sanskritZoneHi: 'ब्रह्मस्थान (नाभि केंद्र)',
    dikpalaHi: 'सृष्टिकर्ता ब्रह्मा जी',
    dikpalaEn: 'Lord Brahma',
    planetKey: 'brahma',
    planetHi: 'आकाश तत्व (समन्वय)',
    planetEn: 'Akasha (Space Harmony)',
    elementHi: 'आकाश तत्व',
    elementEn: 'Ether (Akasha)',
    idealUsesHi: ['खुली जगह या आँगन'],
    idealUsesEn: ['Open space or courtyard'],
    avoidHi: 'बीच में कुआँ या पानी का गड्ढा सब ग्रंथ मना करते हैं।',
    avoidEn: 'All the texts advise against a well or water pit in the middle.',
    remedyHi: 'घर के मध्य भाग को हल्का, स्वच्छ और हवादार रखें।',
    remedyEn: 'Keep the center open, softly lit, and free of visual obstructions.',
    useCases: ['all'],
  },
];

// Weekday Disha Shool mapping matching vedicPanchang VARA_META
export const WEEKDAY_DISHA_SHOOL_ID: Record<number, VastuDirectionId> = {
  0: 'W', // Sun -> West
  1: 'E', // Mon -> East
  2: 'N', // Tue -> North
  3: 'N', // Wed -> North
  4: 'S', // Thu -> South
  5: 'W', // Fri -> West
  6: 'E', // Sat -> East
};

/**
 * मुख्य द्वार, चन्द्र राशि के वर्ण से। पहला: बृहद्वास्तुमाला 149; दूसरा: विश्वकर्मप्रकाश 7.14-16।
 * वैश्य और शूद्र राशियों पर दोनों एक हैं, बाकी दो पर अलग, इसलिए वहाँ दोनों दिशाएँ दिखती हैं।
 */
export function doorDirectionsForMoon(rashiIndex: number): VastuDirectionId[] {
  return ([['N', 'E'], ['S'], ['W'], ['E', 'N']] as const)[((rashiIndex % 4) + 4) % 4].slice();
}

// राशि के स्वामी ग्रह की दिशा (बृहज्जातक 2.5)। इसे "आपकी शुभ दिशा" मानना ऐप का अपना मेल है
export function getPersonalLagnaVastuDirection(rashiIndex: number): VastuDirectionId {
  // 0 Mesha (Mars->S), 1 Vrishabha (Venus->SE), 2 Mithuna (Mercury->N), 3 Karka (Moon->NW),
  // 4 Simha (Sun->E), 5 Kanya (Mercury->N), 6 Tula (Venus->SE), 7 Vrishchika (Mars->S),
  // 8 Dhanu (Jupiter->NE), 9 Makara (Saturn->W), 10 Kumbha (Saturn->W), 11 Meena (Jupiter->NE)
  const map: Record<number, VastuDirectionId> = {
    0: 'S',
    1: 'SE',
    2: 'N',
    3: 'NW',
    4: 'E',
    5: 'N',
    6: 'SE',
    7: 'S',
    8: 'NE',
    9: 'W',
    10: 'W',
    11: 'NE',
  };
  return map[rashiIndex % 12] ?? 'NE';
}

/** इस दिशा की बातें किस श्लोक से हैं: कमरे और कुआँ अलग श्लोकों में हैं */
export function vastuVerse(id: VastuDirectionId, isEn: boolean): string {
  const rooms = isEn ? 'Rooms: Brihad Vastumala 150-155, Vastu Saukhya 274-280, Vishwakarma Prakash 2.94-98.' : 'कमरे: बृहद्वास्तुमाला 150-155, वास्तुसौख्य 274-280, विश्वकर्मप्रकाश 2.94-98।';
  const well = isEn ? ' Well: Brihad Vastumala 115 (a verse of Muhurta Chintamani).' : ' कुआँ: बृहद्वास्तुमाला 115 (मुहूर्त चिन्तामणि का श्लोक)।';
  const sleep = isEn ? ' Sleeping: Vishwakarma Prakash.' : ' सोने की दिशा: विश्वकर्मप्रकाश।';
  if (id === 'NE') return rooms;
  return rooms + (id === 'W' || id === 'N' ? sleep : '') + (id === 'W' ? '' : well);
}
