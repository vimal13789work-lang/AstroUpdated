/** ग्रह किन बातों के कारक हैं (फलदीपिका 2.1-7) और भाव के बिंदुओं का मतलब (पाराशर 72)। */
import type { PlanetKey } from './vedicKundali';

export interface PlainGuideEntry {
  plainMeaningHi: string;
  plainMeaningEn: string;
}

const PLANET_PLAIN_GUIDES: Record<PlanetKey, PlainGuideEntry> = {
  sun: { plainMeaningHi: 'सूर्य: पिता, अपना आप, साहस, अधिकार और यश।', plainMeaningEn: 'Sun: father, the self, courage, authority and glory.' },
  moon: { plainMeaningHi: 'चन्द्र: मन की शांति, माता, यश, खेती और जल।', plainMeaningEn: 'Moon: peace of mind, mother, fame, farming and water.' },
  mars: { plainMeaningHi: 'मंगल: बल, भाई, साहस, ज़मीन, अग्नि और शत्रु।', plainMeaningEn: 'Mars: strength, brothers, courage, land, fire and enemies.' },
  mercury: { plainMeaningHi: 'बुध: विद्या, बोली, कला, मामा और मित्र।', plainMeaningEn: 'Mercury: learning, speech, arts, maternal uncle and friends.' },
  jupiter: { plainMeaningHi: 'गुरु: ज्ञान, संतान, आचरण, धर्म और मान।', plainMeaningEn: 'Jupiter: knowledge, children, conduct, dharma and honour.' },
  venus: { plainMeaningHi: 'शुक्र: धन, वाहन, वस्त्र, संगीत, विवाह और सुख।', plainMeaningEn: 'Venus: wealth, vehicles, clothes, music, marriage and happiness.' },
  saturn: { plainMeaningHi: 'शनि: आयु, डर, कर्ज़, सेवा, मेहनत और धैर्य।', plainMeaningEn: 'Saturn: longevity, fear, debt, service, labour and constancy.' },
  rahu: { plainMeaningHi: 'राहु: छाया ग्रह; फलदीपिका की कारक सूची में नहीं है।', plainMeaningEn: 'Rahu: a shadow planet; not in the Phaladeepika list of significators.' },
  ketu: { plainMeaningHi: 'केतु: छाया ग्रह; फलदीपिका की कारक सूची में नहीं है।', plainMeaningEn: 'Ketu: a shadow planet; not in the Phaladeepika list of significators.' },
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

/** सर्वाष्टकवर्ग: 30 से ज़्यादा बिंदु भाव का फल बढ़ाते हैं, 25 से 30 मध्यम, 25 से कम घटाते हैं (पाराशर 72.6) */
export function getAshtakavargaHouseGuide(houseNum: number, savBindus: number): PlainGuideEntry {
  const h = ((houseNum - 1) % 12) + 1;
  const [hi, en] = savBindus > 30 ? ['फल बढ़ता है', 'its results grow'] : savBindus >= 25 ? ['फल मध्यम रहता है', 'its results are medium'] : ['फल घटता है', 'its results shrink'];
  return {
    plainMeaningHi: `भाव ${h} (${HOUSE_DOMAIN_PLAIN_HI[h]}) में ${savBindus} बिंदु हैं: ${hi}।`,
    plainMeaningEn: `House ${h} (${HOUSE_DOMAIN_PLAIN_EN[h]}) has ${savBindus} points: ${en}.`,
  };
}
