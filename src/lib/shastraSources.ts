/**
 * कौन सा नियम कहाँ से है। `level`:
 *  - verse   : श्लोक संख्या प्रकाशित पाठ से मिलाई गई
 *  - chapter : ग्रंथ और अध्याय/प्रकरण; श्लोक संख्या अभी छपी पुस्तक से मिलानी बाकी
 *  - unchecked: परंपरा में प्रसिद्ध, पर किस ग्रंथ में है यह अभी नहीं मिलाया
 *  - modern  : 20वीं सदी की पद्धति या ऐप का अपना मेल, प्राचीन ग्रंथ का नियम नहीं
 */
export type SourceLevel = 'verse' | 'chapter' | 'modern' | 'unchecked';
export interface ShastraSource { hi: string; en: string; level: SourceLevel }

export const SOURCE_LEVEL_LABEL: Record<SourceLevel, readonly [string, string]> = {
  verse: ['श्लोक मिलाया गया', 'Verse checked'],
  chapter: ['अध्याय तक', 'Chapter only'],
  modern: ['आधुनिक', 'Modern'],
  unchecked: ['ग्रंथ मिलाना बाकी', 'Text not checked yet'],
};

/** सर्व-शास्त्र कार्ड के 14 शास्त्र */
export const SHASTRA_SOURCE: Record<string, ShastraSource> = {
  'parashari-dasha': { hi: 'बृहत् पाराशर होरा शास्त्र, अध्याय 46-47 (दशा)', en: 'BPHS ch. 46-47 (dashas)', level: 'chapter' },
  'gochar-sav': { hi: 'फलदीपिका (गोचर, वेध); बृहत् पाराशर होरा शास्त्र, अध्याय 66-70 (अष्टकवर्ग)', en: 'Phaladeepika (transits, vedha); BPHS ch. 66-70 (Ashtakavarga)', level: 'chapter' },
  'panchang-muhurat': { hi: 'मुहूर्त चिन्तामणि, शुभाशुभ व नक्षत्र प्रकरण', en: 'Muhurta Chintamani', level: 'chapter' },
  'kp-system': { hi: 'के. एस. कृष्णमूर्ति की पद्धति (20वीं सदी)', en: 'K.S. Krishnamurti’s system (20th century)', level: 'modern' },
  'lal-kitab': { hi: 'लाल किताब (1939 से 1952)', en: 'Lal Kitab (1939 to 1952)', level: 'modern' },
  jaimini: { hi: 'जैमिनि सूत्र 1.1.26-29, 2.3.29; बृ.पा.हो.शा., चर दशा 151-162', en: 'Jaimini Sutras 1.1.26-29, 2.3.29; BPHS, Chara Dasha 151-162', level: 'verse' },
  'nandi-nadi': { hi: 'आर. जी. राव, भृगु नंदी नाड़ी (कारक, साथ, 2, 7, 12, परिवर्तन); अंक ऐप के अपने', en: 'R. G. Rao, Bhrigu Nandi Nadi (karaka, companions, 2, 7, 12, exchange); scoring is the app’s own', level: 'modern' },
  numerology: { hi: 'कीरो, Book of Numbers (अक्षरों के अंक, शुभ वार, मेल); प्रतिशत ऐप का अपना', en: 'Cheiro, Book of Numbers (letter values, days, matching numbers); percentages are the app’s own', level: 'modern' },
  'micro-timing': { hi: 'पंच पक्षी (तमिल सिद्ध परंपरा) और शिव स्वरोदय; अंक ऐप के अपने', en: 'Pancha Pakshi and Shiva Svarodaya; scoring is the app’s own', level: 'modern' },
  hastarekha: { hi: 'रेखाएँ: कीरो, Language of the Hand; चक्र और मछली: सामुद्रिकतिलक 170-176; फ़ोटो से पढ़ना ऐप का अपना', en: 'Lines: Cheiro, Language of the Hand; wheel and fish: Samudrika Tilaka 170-176; photo reading is the app’s own', level: 'modern' },
  angootha: { hi: 'भोजराज द्विवेदी, हाथ का अंगूठा, पृ. 25-31; सामुद्रिकतिलक 182-183; फ़ोटो से पढ़ना ऐप का अपना', en: 'Bhojraj Dwivedi, Hath ka Angutha, pp. 25-31; Samudrika Tilaka 182-183; photo reading is the app’s own', level: 'modern' },
  'samudrika-forehead': { hi: 'सामुद्रिकतिलक (दुर्लभराज) 213-216, 237-252, 277-289; फ़ोटो से पढ़ना और अंक ऐप के अपने', en: 'Samudrika Tilaka (Durlabharaja) 213-216, 237-252, 277-289; photo reading and scoring are the app’s own', level: 'verse' },
  'ayur-jyotish': { hi: 'प्रकृति: बृ.पा.हो.शा., ग्रह अध्याय 24-31 और राशि अध्याय; कौन सी बातें गिनें: विनायक भट्ट, आयुर्ज्योतिष भाग 1-2 (आधुनिक); सबको बराबर गिनना और सलाह ऐप की अपनी', en: 'Natures: BPHS, planet chapter 24-31 and sign chapter; which factors to weigh: Vinayak Bhatt, Ayur Jyotish parts 1-2 (modern); equal counting and the advice are the app’s own', level: 'chapter' },
  'global-vastu': { hi: 'कमरे: बृहद्वास्तुमाला 150-155, विश्वकर्मप्रकाश 2.94-98; दिशा-शूल मुहूर्त चिन्तामणि; लग्न से दिशा का मेल ऐप का अपना', en: 'Rooms: Brihad Vastumala 150-155, Vishwakarma Prakash 2.94-98; Disha-shool from Muhurta Chintamani; the Lagna mapping is the app’s own', level: 'modern' },
};

/** इंजन के अंदर के मुख्य नियम */
export const RULE_SOURCES: { ruleHi: string; ruleEn: string; source: ShastraSource }[] = [
  { ruleHi: 'मंगल दोष: लग्न से 1, 4, 7, 8, 12, शुभ दृष्टि या युति न हो तभी', ruleEn: 'Mangal dosha: houses 1, 4, 7, 8, 12 from Lagna without benefic aspect or conjunction', source: { hi: 'बृ.पा.हो.शा. 80.47', en: 'BPHS 80.47', level: 'verse' } },
  { ruleHi: 'दोनों मांगलिक हों तो दोष कटता है', ruleEn: 'The dosha cancels when both partners have it', source: { hi: 'बृ.पा.हो.शा. 80.48-49', en: 'BPHS 80.48-49', level: 'verse' } },
  { ruleHi: 'शनि, मंगल, गुरु की विशेष दृष्टि के अंश', ruleEn: 'Special aspects of Saturn, Mars and Jupiter by degree', source: { hi: 'बृ.पा.हो.शा. 26.9-12', en: 'BPHS 26.9-12', level: 'verse' } },
  { ruleHi: 'ग्रह युद्ध: बल का अंतर विजेता में जुड़ता, हारे में घटता है', ruleEn: 'Planetary war: the strength gap is added to the winner and taken from the loser', source: { hi: 'बृ.पा.हो.शा. 27.20', en: 'BPHS 27.20', level: 'verse' } },
  { ruleHi: 'षड्बल के छह बल', ruleEn: 'The six strengths (Shadbala)', source: { hi: 'बृ.पा.हो.शा. 27.1-33', en: 'BPHS 27.1-33', level: 'verse' } },
  { ruleHi: 'विंशांश (D20) की गिनती', ruleEn: 'Counting of D20', source: { hi: 'बृ.पा.हो.शा. 6.17', en: 'BPHS 6.17', level: 'verse' } },
  { ruleHi: 'अक्षवेदांश (D45) की गिनती', ruleEn: 'Counting of D45', source: { hi: 'बृ.पा.हो.शा. 6.31', en: 'BPHS 6.31', level: 'verse' } },
  { ruleHi: 'बाकी वर्ग कुंडलियाँ', ruleEn: 'The other divisional charts', source: { hi: 'बृ.पा.हो.शा. 6.5-32', en: 'BPHS 6.5-32', level: 'verse' } },
  { ruleHi: 'षष्ट्यंश (D60): ग्रह की अपनी राशि से गिनती', ruleEn: 'D60 counted from the planet’s own sign', source: { hi: 'बृ.पा.हो.शा. 6.33, दो हिंदी संस्करणों के उदाहरण से', en: 'BPHS 6.33, by the worked examples of two Hindi editions', level: 'verse' } },
  { ruleHi: 'भाव का स्वामी किस भाव में: 144 फल', ruleEn: 'House lord in each house: 144 results', source: { hi: 'बृ.पा.हो.शा. 24.1-144; मानसागरी अध्याय 2 से मिलान', en: 'BPHS 24.1-144; checked with Manasagari ch. 2', level: 'verse' } },
  { ruleHi: 'भावेश का फल बल से पूरा, आधा या चौथाई; उल्टे फल कटते हैं', ruleEn: 'House-lord results full, half or quarter by strength; opposite results cancel', source: { hi: 'बृ.पा.हो.शा. 24.145-148', en: 'BPHS 24.145-148', level: 'verse' } },
  { ruleHi: 'षड्बल से पूरा (100%+), मध्यम (80%+), कम तय करना', ruleEn: 'Full (100%+), medium (80%+) and low cut-offs from Shadbala', source: { hi: 'ऐप की अपनी सीमा', en: 'The app’s own cut-offs', level: 'modern' } },
  { ruleHi: 'अष्टकवर्ग की तालिका और दोनों शोधन', ruleEn: 'Ashtakavarga table and both reductions', source: { hi: 'बृ.पा.हो.शा. 66.16-60, 67-68', en: 'BPHS 66.16-60, ch. 67-68', level: 'verse' } },
  { ruleHi: 'विपरीत राजयोग: 6-8-12 के स्वामी वहीं हों और दूसरे ग्रहों से न जुड़ें', ruleEn: 'Vipareeta Rajayoga: lords of 6, 8, 12 there and unconnected with others', source: { hi: 'उत्तर कालामृत 4.22', en: 'Uttara Kalamrita 4.22', level: 'verse' } },
  { ruleHi: 'नीच भंग: नीच या उच्च राशि का स्वामी लग्न या चन्द्र से केंद्र में', ruleEn: 'Neecha Bhanga: lord of the debilitation or exaltation sign in a kendra from Lagna or Moon', source: { hi: 'फलदीपिका 7.26-29', en: 'Phaladeepika 7.26-29', level: 'verse' } },
  { ruleHi: 'नीच भंग राजयोग के लिए कम से कम दो नियम', ruleEn: 'At least two rules for a Neecha Bhanga Rajayoga', source: { hi: 'आधुनिक ज्योतिषियों की सावधानी', en: 'A modern precaution', level: 'modern' } },
  { ruleHi: 'विवाह लग्न शुद्धि, गुरु-शुक्र अस्त, गृह प्रवेश व भूमि पूजन के लग्न', ruleEn: 'Marriage lagna purity, Jupiter/Venus asta, griha pravesh and bhoomi pujan lagnas', source: { hi: 'मुहूर्त चिन्तामणि 6.86, 6.89-91, 12.15-18, 13.1-4', en: 'Muhurta Chintamani 6.86, 6.89-91, 12.15-18, 13.1-4', level: 'verse' } },
  { ruleHi: 'गुण मिलान: आठ कूट, उनके 36 अंक और परिहार', ruleEn: 'Guna Milan: eight kootas, their 36 points and the cancellations', source: { hi: 'मुहूर्त चिन्तामणि 6.21-37, पीयूषधारा टीका सहित; अंक मुहूर्त मार्तण्ड, विवाह प्रकरण 10-12 से', en: 'Muhurta Chintamani 6.21-37 with Piyushadhara; points from Muhurta Martanda, marriage chapter 10-12', level: 'verse' } },
  { ruleHi: 'योनि के अंक (0 से 4)', ruleEn: 'Yoni points (0 to 4)', source: { hi: 'मुहूर्त मार्तण्ड पृ. 49; मुहूर्त चिन्तामणि (केदारदत्त जोशी) पृ. 335। महीधर संस्करण की तालिका कुछ खानों में अलग है', en: 'Muhurta Martanda p. 49; Muhurta Chintamani (Kedar Datt Joshi) p. 335. The Mahidhar edition differs in some cells', level: 'verse' } },
  { ruleHi: 'रज्जु, वेध, महेन्द्र और स्त्री-दीर्घ (36 गुणों से अलग), और उनका परिहार', ruleEn: 'Rajju, Vedha, Mahendra and Stree-Deergha (outside the 36 points), with their relief', source: { hi: 'कालप्रकाशिका, विवाह अध्याय, पृ. 68-77; प्रश्नमार्ग 21.24-26, 21.43-46', en: 'Kalaprakasika, marriage chapter, pp. 68-77; Prasna Marga 21.24-26, 21.43-46', level: 'verse' } },
  { ruleHi: 'पंच पक्षी: जन्म पक्षी, हर याम की अवस्था, छोटे हिस्सों के मिनट, मित्र पक्षी और दिशा', ruleEn: 'Pancha Pakshi: birth bird, activity of each Yama, sub-period minutes, friendly birds and directions', source: { hi: 'डॉ. यू.एस. पुलिप्पाणि, Biorhythms of Natal Moon (1993), पृ. 25, 39-57, 115-124', en: 'Dr U.S. Pulippani, Biorhythms of Natal Moon (1993), pp. 25, 39-57, 115-124', level: 'modern' } },
  { ruleHi: 'स्वर: तिथि से सूर्योदय का स्वर, हर ढाई घटी पर बदलाव, वार और काम', ruleEn: 'Breath: sunrise side from the tithi, change every 60 minutes, weekdays and suitable work', source: { hi: 'शिव स्वरोदय 62-69, 74-75, 98-132', en: 'Shiva Swarodaya 62-69, 74-75, 98-132', level: 'verse' } },
  { ruleHi: 'लाल किताब: नौ ऋण, सोए ग्रह, टेवे की किस्में, दृष्टि और बनावटी ग्रह', ruleEn: 'Lal Kitab: nine debts, sleeping planets, chart types, aspects and artificial planets', source: { hi: 'लाल किताब 1952, पृ. 42-48, 102, 125-129, 169', en: 'Lal Kitab 1952, pp. 42-48, 102, 125-129, 169', level: 'modern' } },
  { ruleHi: 'सात चर कारक: अंश के क्रम से', ruleEn: 'Seven chara karakas by degrees', source: { hi: 'बृ.पा.हो.शा., कारक अध्याय 1-18', en: 'BPHS, karaka chapter 1-18', level: 'verse' } },
  { ruleHi: 'भक्ति का देवता: कारकांश से बारहवें का ग्रह (श्लोक केतु के साथ होने पर कहता है)', ruleEn: 'Deity of devotion: planet in the 12th from Karakamsa (the verse says this when Ketu joins it)', source: { hi: 'बृ.पा.हो.शा., कारकांश फल 68-74', en: 'BPHS, Karakamsa results 68-74', level: 'verse' } },
  { ruleHi: 'बारहवाँ खाली हो तो उस राशि के स्वामी का देवता', ruleEn: 'If the 12th is empty, the deity of that sign’s lord', source: { hi: 'प्रचलित रीति, श्लोक नहीं मिला', en: 'Common practice; no verse found', level: 'unchecked' } },
  { ruleHi: 'वास्तु: सोलह कमरों की दिशा, कुएँ की जगह, मुख्य द्वार और सोने की दिशा', ruleEn: 'Vastu: directions of sixteen rooms, the well, the main door and sleeping', source: { hi: 'बृहद्वास्तुमाला 115, 149-155; वास्तुसौख्य 274-280; विश्वकर्मप्रकाश 2.94-98, 7.14-16', en: 'Brihad Vastumala 115, 149-155; Vastu Saukhya 274-280; Vishwakarma Prakash 2.94-98, 7.14-16', level: 'verse' } },
  { ruleHi: 'लाल किताब: हर ग्रह के श्रेष्ठ और मन्दे घर, 108 घर-फल और उपाय', ruleEn: 'Lal Kitab: good and weak houses of each planet, 108 house results and remedies', source: { hi: 'असली प्राचीन लाल किताब (गिरधारी लाल शर्मा), पृ. 33 से 208', en: 'Asli Prachin Lal Kitab (Girdhari Lal Sharma), pp. 33 to 208', level: 'modern' } },
  { ruleHi: 'हनुमान ज्योतिष: 28 सवाल, हर एक के दस वचन', ruleEn: 'Hanuman Jyotish: 28 questions with ten sayings each', source: { hi: 'हनुमज्ज्यौतिषम् (रणधीर बुक सेल्स), श्लोक 4-11 और 28 चक्र', en: 'Hanumat Jyotisham (Randhir Book Sales), verses 4-11 and 28 chakras', level: 'verse' } },
  { ruleHi: 'सपने: शुभ और सावधानी वाले सपने, और किस पहर का सपना कब फलता है', ruleEn: 'Dreams: good and cautionary ones, and when each watch bears fruit', source: { hi: 'प्रश्नमार्ग 31.20-41; पाराशर संहिता (स्वप्न-दर्शन में उद्धृत)। नाग और आँधी: स्वप्न संहिता, आधुनिक', en: 'Prasna Marga 31.20-41; Parashara Samhita (quoted in Svapna-darshan). Serpent and storm: Swapna Samhita, modern', level: 'verse' } },
  { ruleHi: 'टैरो के पत्तों के अर्थ', ruleEn: 'Tarot card meanings', source: { hi: 'ए. ई. वेट, The Pictorial Key to the Tarot; यूरोप की पद्धति', en: 'A. E. Waite, The Pictorial Key to the Tarot; a European practice', level: 'modern' } },
  { ruleHi: 'चीनी ज्योतिष: बारह जानवरों का स्वभाव और मेल', ruleEn: 'Chinese zodiac: nature and matches of the twelve animals', source: { hi: 'पॉला डेलसोल, Chinese Astrology (1969); हेनरी डोरे, Researches into Chinese Superstitions भाग 4, पृ. 326', en: 'Paula Delsol, Chinese Astrology (1969); Henri Doré, Researches into Chinese Superstitions vol. 4, p. 326', level: 'modern' } },
  { ruleHi: 'गुह्य विद्या: त्राटक, त्रिकाल, मधु, परा-अपरा', ruleEn: 'Guhya Vidya: Trataka, Trikal, Madhu, Para-Apara', source: { hi: 'हठयोग प्रदीपिका 2.31-32; योगसूत्र 3.16; बृहदारण्यक 2.5; मुण्डक 1.1.4-5। तंत्र, इन्द्रजाल, दर्पण का श्लोक नहीं मिला', en: 'Hatha Yoga Pradipika 2.31-32; Yoga Sutra 3.16; Brihadaranyaka 2.5; Mundaka 1.1.4-5. No verse for Tantra, Indrajal, Darpan', level: 'verse' } },
  { ruleHi: 'नाड़ी के बारह घर: जीव और शरीर ग्रह', ruleEn: 'Twelve houses in Nadi: the Jeeva and Shareera planets', source: { hi: 'मीन, नाड़ी ज्योतिष भाग 2, भाव फल काण्ड', en: 'Meena, Nadi Jyothisha part 2, house results', level: 'modern' } },
  { ruleHi: 'सर्वार्थ सिद्धि योग', ruleEn: 'Sarvartha Siddhi Yoga', source: { hi: 'मुहूर्त चिन्तामणि 1.28-29', en: 'Muhurta Chintamani 1.28-29', level: 'verse' } },
  { ruleHi: 'गोचर वेध के स्थान', ruleEn: 'Transit vedha places', source: { hi: 'फलदीपिका 26.2-8', en: 'Phaladeepika 26.2-8', level: 'verse' } },
  { ruleHi: 'नौ ग्रह बारह भावों में: 108 फल, हर एक कम से कम दो ग्रंथों से', ruleEn: 'Nine planets in twelve houses: 108 results, each from at least two texts', source: { hi: 'फलदीपिका 8.1-33; सारावली 30.2-85; बृहज्जातक 20.1-9; जातक पारिजात 8.56-99; चमत्कारचिन्तामणि', en: 'Phaladeepika 8.1-33; Saravali 30.2-85; Brihat Jataka 20.1-9; Jataka Parijata 8.56-99; Chamatkara Chintamani', level: 'verse' } },
  { ruleHi: 'महादशा का फल: ग्रह की हालत और उसके भावों से', ruleEn: 'Mahadasha results from the planet’s condition and the houses it rules', source: { hi: 'फलदीपिका 19.5-26, 20.2-20; बृ.पा.हो.शा. 47.5-89, 48.1-8; जातक पारिजात 18.42-51, 18.155; सर्वार्थ चिन्तामणि 2.27-32, 15-16', en: 'Phaladeepika 19.5-26, 20.2-20; BPHS 47.5-89, 48.1-8; Jataka Parijata 18.42-51, 18.155; Sarvartha Chintamani 2.27-32, 15-16', level: 'verse' } },
  { ruleHi: 'राम शलाका: 225 अक्षरों का चक्र, नौ चौपाइयाँ और उनके फल', ruleEn: 'Ram Shalaka: the 225-letter grid, nine verses and their results', source: { hi: 'श्रीरामचरितमानस, गीता प्रेस गोरखपुर, श्रीरामशलाका प्रश्नावली', en: 'Shri Ramcharitmanas, Gita Press Gorakhpur, Shri Ram Shalaka Prashnavali', level: 'verse' } },
  { ruleHi: 'रमल: सोलह शकलें, आठ पाँसे, प्रस्तार और उत्तर', ruleEn: 'Ramal: sixteen figures, eight dice, the chart and the answer', source: { hi: 'रमलनवरत्न 1.8-31, 4.2-12, 5.7-17, 5.74-75', en: 'Ramal Navaratna 1.8-31, 4.2-12, 5.7-17, 5.74-75', level: 'verse' } },
  { ruleHi: 'KP के चार दर्जे के कार्येश और राहु-केतु का दूसरों का फल देना', ruleEn: 'KP’s four grades of significators, and the nodes acting for other planets', source: { hi: 'KP रीडर 3, पृ. 161; KP रीडर 2, पृ. 460-462', en: 'KP Reader 3, p. 161; KP Reader 2, pp. 460-462', level: 'modern' } },
  { ruleHi: 'KP प्रश्न अंक 1-249: लग्न अंक से, ग्रह पूछने के समय के, उत्तर उप-स्वामी से', ruleEn: 'KP number 1-249: Lagna from the number, planets of the moment, answer from the sub-lord', source: { hi: 'KP रीडर 3, पृ. 143, 368-371, 424', en: 'KP Reader 3, pp. 143, 368-371, 424', level: 'modern' } },
  { ruleHi: 'KP में वार का स्वामी सूर्योदय से बदलता है', ruleEn: 'In KP the day lord changes at local sunrise', source: { hi: 'के.एस. कृष्णमूर्ति, कृष्णमूर्ति पद्धति भाग 1; KP रीडर 3, पृ. 510', en: 'K.S. Krishnamurti, Krishnamurti Padhdhati Vol. 1; KP Reader 3, p. 510', level: 'modern' } },
  { ruleHi: 'अन्तर्दशा स्वामी महादशा स्वामी से 6, 8, 12 में हो तो तनाव', ruleEn: 'Sub-period lord 6th, 8th or 12th from the main lord brings strain', source: { hi: 'फलदीपिका 20.29', en: 'Phaladeepika 20.29', level: 'verse' } },
  { ruleHi: 'अन्तर्दशा का फल: 79 जोड़ियाँ, कम से कम दो ग्रंथों से', ruleEn: 'Sub-period results: 79 pairs, from at least two texts', source: { hi: 'सारावली 42.12-53; जातक पारिजात 18.63-167; होरासार 18.10-56; फलदीपिका 21.3-83', en: 'Saravali 42.12-53; Jataka Parijata 18.63-167; Hora Sara 18.10-56; Phaladeepika 21.3-83', level: 'verse' } },
  { ruleHi: 'दो ग्रहों की युति: 20 जोड़ियाँ', ruleEn: 'Two planets together: 20 pairs', source: { hi: 'बृहज्जातक 14.1-5; फलदीपिका 18.1-5', en: 'Brihat Jataka 14.1-5; Phaladeepika 18.1-5', level: 'verse' } },
  { ruleHi: 'राशि के बल से भाव फल कितना: उच्च पूरा, नीच या अस्त शून्य', ruleEn: 'How much of a house result comes: full in exaltation, none in fall or combust', source: { hi: 'बृहज्जातक 20.11', en: 'Brihat Jataka 20.11', level: 'verse' } },
  { ruleHi: 'नतीजे में दशा का मत दो गिनना', ruleEn: 'Counting the dasha vote twice in the result', source: { hi: 'ऐप का अपना नियम; क्रम पाराशरी का', en: 'The app’s own rule, following the Parashari order', level: 'modern' } },
  { ruleHi: 'गोचर के शुभ भाव और हर ग्रह का 12 भावों में फल', ruleEn: 'Good transit houses and each planet’s result in the 12 houses', source: { hi: 'बृहत्संहिता, भाग 2, 57.4-44', en: 'Brihat Samhita, part 2, 57.4-44', level: 'verse' } },
  { ruleHi: 'गोचर उतना ही फल देता है जितना दशा दे', ruleEn: 'A transit gives only as much as the dasha allows', source: { hi: 'बृहत्संहिता, भाग 2, 57.45', en: 'Brihat Samhita, part 2, 57.45', level: 'verse' } },
  { ruleHi: 'विवाह: नक्षत्र, वार, चन्द्र का साथ', ruleEn: 'Marriage: nakshatra, weekday and the Moon’s company', source: { hi: 'बृहत्संहिता, भाग 2, 53.1-2', en: 'Brihat Samhita, part 2, 53.1-2', level: 'verse' } },
  { ruleHi: 'वर्षेश: पाँच अधिकारी, पंचवर्गी बल, लग्न पर दृष्टि', ruleEn: 'Year lord: five candidates, five-fold strength, aspect on the Lagna', source: { hi: 'ताजिकनीलकण्ठी, ग्रहाध्याय 30-40, 60-64', en: 'Tajika Neelakanthi, Grahadhyaya 30-40, 60-64', level: 'verse' } },
  { ruleHi: 'इत्थशाल, ईसराफ, नक्त, यमया, मणऊ, कम्बूल', ruleEn: 'Itthashala, Ishrafa, Nakta, Yamaya, Manau, Kamboola', source: { hi: 'ताजिकनीलकण्ठी, षोडशयोग 17-36', en: 'Tajika Neelakanthi, Shodashayoga 17-36', level: 'verse' } },
  { ruleHi: 'पात्यायिनी दशा और सहम', ruleEn: 'Patyayini dasha and sahamas', source: { hi: 'ताजिकनीलकण्ठी, दशा 1-4, सहमाध्याय 5-32', en: 'Tajika Neelakanthi, Dasha 1-4, Sahama 5-32', level: 'verse' } },
  { ruleHi: 'वर्षेश और मुंथा को मिलाकर साल अच्छा, मिला-जुला या सावधानी वाला कहना', ruleEn: 'Combining year lord and Muntha into good, mixed or care', source: { hi: 'ऐप का अपना मेल', en: 'The app’s own combination', level: 'modern' } },
];
