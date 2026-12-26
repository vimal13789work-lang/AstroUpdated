/**
 * सात ग्रहों की होरा में कौन से काम: जिस वार को जो काम कहा है, वही उस ग्रह की होरा में।
 * मुहूर्त चिन्तामणि 1.56 (नियम), 2.2-8 (वार के काम) और वहीं नारद। अपने शब्दों में; हिंसा वाले काम नहीं लिए।
 */
export interface HoraWork {
  planetHi: string;
  planetEn: string;
  bestForHi: string;
  bestForEn: string;
  worksHi: readonly string[];
}

const h = (planetHi: string, planetEn: string, worksHi: readonly string[], bestForEn: string): HoraWork => ({
  planetHi, planetEn, worksHi, bestForEn, bestForHi: `${worksHi.join(', ')}।`,
});

export const HORA_WORKS: readonly HoraWork[] = [
  h('सूर्य', 'Sun Hora', ['सरकारी काम और नौकरी', 'सवारी', 'दवा', 'धातु का काम', 'बीज, घर और बगीचा'], 'Government work and service, vehicles, medicine, metal work, sowing, house and garden.'),
  h('चन्द्र', 'Moon Hora', ['सवारी और आना-जाना', 'मोती और चाँदी', 'फूल और बगीचा', 'गीत', 'खेती'], 'Riding and travel, pearls and silver, flowers and garden, song, farming.'),
  h('मंगल', 'Mars Hora', ['आग और धातु का काम', 'खान', 'संधि या विवाद निपटाना'], 'Work with fire and metal, mining, treaties and disputes.'),
  h('बुध', 'Mercury Hora', ['लिखना-पढ़ना', 'कला और शिल्प', 'नाच-गाना', 'विवाह के काम', 'अनाज जमा करना'], 'Writing, art and craft, dance and song, marriage work, storing grain.'),
  h('बृहस्पति', 'Jupiter Hora', ['यज्ञ और मंगल काम', 'पढ़ाई और ज्ञान', 'सोना, कपड़े और गहने', 'बेचना-खरीदना', 'सवारी'], 'Yajna and auspicious work, learning, gold, clothes and jewellery, trade, vehicles.'),
  h('शुक्र', 'Venus Hora', ['गीत और उत्सव', 'कपड़े, गहने और रत्न', 'दोस्तों के काम', 'ज़मीन और व्यापार'], 'Music and festivals, clothes, jewellery and gems, work with friends, land and trade.'),
  h('शनि', 'Saturn Hora', ['लोहा, सीसा और राँगा', 'टिकाऊ काम', 'मकान का सामान', 'पशुओं को सिखाना'], 'Iron, lead and tin, lasting work, building material, training animals.'),
];
