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
    idealUsesHi: ['तिजोरी व धन संग्रह', 'अध्ययन व लेखा कार्य', 'मुख्य प्रवेश द्वार', 'जल स्रोत / तुलसी'],
    idealUsesEn: ['Treasury & cash locker', 'Accounting & study desk', 'Auspicious entrance', 'Open light windows'],
    avoidHi: 'अधिक भारी निर्माण, कबाड़ या अग्नि स्थान न रखें।',
    avoidEn: 'Avoid heavy clutter, furnace, or blocked ventilation.',
    remedyHi: 'उत्तर दिशा स्वच्छ रखें, हल्का हरा या सफेद रंग व बुध यंत्र/तुलसी पौधा शुभ है।',
    remedyEn: 'Keep bright, open, and decluttered; soft green or ivory accents strengthen Budha clarity.',
    useCases: ['wealth', 'study', 'entrance'],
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
    idealUsesHi: ['पूजा घर व देवस्थान', 'ध्यान व प्राणायाम', 'अध्ययन कक्ष (पूर्व/उत्तर मुख)', 'स्वच्छ जल कलश'],
    idealUsesEn: ['Home Temple & Pooja Mandir', 'Meditation & Yoga', 'Quiet study space', 'Clean water fountain/kalash'],
    avoidHi: 'शौचालय, भारी भंडारण या रसोई की अग्नि ईशान में वर्जित है।',
    avoidEn: 'Strictly avoid toilets, heavy storage piles, or kitchen stoves here.',
    remedyHi: 'प्रातः ईशान कोण में दीपक प्रज्वलित करें व जल से भरा ताम्र कलश रखें।',
    remedyEn: 'Keep the zone sacred, airy, and serene; light a morning diya and keep a copper water vessel.',
    useCases: ['pooja', 'study', 'entrance'],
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
    idealUsesHi: ['प्रातः सूर्य दर्शन व प्रवेश द्वार', 'बैठक व अतिथि कक्ष', 'अध्ययन व रचनात्मक कार्य', 'बालकनी / उद्यान'],
    idealUsesEn: ['Morning sunlit entrance', 'Living room & guest reception', 'Study facing East', 'Balcony or plants'],
    avoidHi: 'ऊँची बंद दीवारें या सूर्य प्रकाश को अवरुद्ध न करें।',
    avoidEn: 'Avoid blocking morning sunlight with high walls or dark partitions.',
    remedyHi: 'पूर्व दिशा की दीवार पर उगते सूर्य की कलाकृति या ताँबे का सूर्य प्रतीक लगाएँ।',
    remedyEn: 'Invite morning sunlight and place natural wood or warm copper accents.',
    useCases: ['entrance', 'study', 'pooja'],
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
    idealUsesHi: ['रसोई घर व चूल्हा (पूर्व मुख)', 'विद्युत उपकरण व इन्वर्टर', 'ऊर्जा व पाचन केंद्र'],
    idealUsesEn: ['Kitchen & stove (cooking facing East)', 'Electrical panels & appliances', 'Warm lighting zone'],
    avoidHi: 'बड़े जल भंडार या पूजा घर आग्नेय में रखने से बचें।',
    avoidEn: 'Avoid placing large water tanks or main altar directly in Southeast.',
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
    idealUsesHi: ['भारी अलमारी व स्थायी संरचना', 'शयन कक्ष (सिर दक्षिण दिशा में)', 'व्यायाम व ऊर्जा स्थान'],
    idealUsesEn: ['Heavy cabinets & structural support', 'Sleeping with head toward South', 'Workout corner'],
    avoidHi: 'दक्षिण को अधिक खुला या नीचा न रखें।',
    avoidEn: 'Avoid leaving South overly hollow or lower than North/Northeast.',
    remedyHi: 'दक्षिण दिशा में भारी फर्नीचर व्यवस्थित करें और मिट्टी/ईंट रंगों का संतुलन रखें।',
    remedyEn: 'Anchor with sturdy furniture and earthy warm tones for stability and restful sleep.',
    useCases: ['bedroom'],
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
    idealUsesHi: ['गृहस्वामी का मुख्य शयनकक्ष', 'तिजोरी (उत्तर की ओर खुलती हुई)', 'पारिवारिक चित्र व स्थिरता'],
    idealUsesEn: ['Master bedroom', 'Wardrobe & safe (opening North)', 'Family portraits & grounding'],
    avoidHi: 'जल स्रोत, मुख्य प्रवेश द्वार या पूजा घर नैऋत्य में न रखें।',
    avoidEn: 'Avoid water tanks, bathrooms-over-entrances, or primary altars in Southwest.',
    remedyHi: 'नैऋत्य को सबसे भारी व स्थिर रखें; पीले/मिट्टी के रंग स्थायित्व बढ़ाते हैं।',
    remedyEn: 'Keep this corner grounded and heavier than the Northeast; ochre tones reinforce steadiness.',
    useCases: ['bedroom', 'wealth'],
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
    idealUsesHi: ['भोजन कक्ष व पारिवारिक संवाद', 'पुस्तकालय व शोध कार्य', 'बच्चों का कक्ष'],
    idealUsesEn: ['Dining room & calm conversation', 'Library & deep research', 'Disciplined workspace'],
    avoidHi: 'अत्यधिक अव्यवस्था या टूटे हुए उपकरण पश्चिम में न छोड़ें।',
    avoidEn: 'Avoid broken clocks or stagnant clutter along the West wall.',
    remedyHi: 'नीले, स्लेटी या सफेद रंग व व्यवस्थित पुस्तक-रैक शनि बल को संतुलित करते हैं।',
    remedyEn: 'Clean shelves and muted slate, cream, or cobalt accents support Shani discipline.',
    useCases: ['study'],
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
    idealUsesHi: ['अतिथि कक्ष व आवागमन', 'सामान व तैयार माल भंडारण', 'रचनात्मक विचार-विमर्श'],
    idealUsesEn: ['Guest room & movement', 'Finished inventory / pantry storage', 'Social & creative exchange'],
    avoidHi: 'अत्यंत भारी स्थायी तिजोरी वायव्य में अस्थिरता दे सकती है।',
    avoidEn: 'Avoid keeping long-term static locks or heavy master safes here.',
    remedyHi: 'वायु संचार और सफेद/रजत रंग की स्वच्छता चन्द्र मन को प्रसन्न रखती है।',
    remedyEn: 'Good cross-ventilation and soft white or pearl accents soothe Chandra energy.',
    useCases: ['kitchen'],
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
    idealUsesHi: ['खुला, प्रकाशमान व स्वच्छ आँगन', 'परिवार का शांत मिलन स्थान'],
    idealUsesEn: ['Open, bright, clutter-free central space', 'Calm household heart'],
    avoidHi: 'केंद्र में भारी खंभे, रसोई या कबाड़ रखने से प्राण-प्रवाह बाधित होता है।',
    avoidEn: 'Avoid placing heavy pillars, clutter, or heat appliances in the exact center.',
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

// Map Rashi Index (0..11) to its Lord's Vastu Direction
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
