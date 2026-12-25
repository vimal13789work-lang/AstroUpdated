# प्रगति फ़ाइल (AstroPI UI/UX Revamp)

## स्टैक
- फ़्रेमवर्क / बिल्ड: React 19 + Vite + TypeScript
- स्टाइलिंग: Tailwind CSS v4 (@theme tokens, index.css)
- रूटिंग: Custom client router (`appRouter.ts`)
- i18n: Hindi / Hinglish / English translation keys
- स्टोरेज कुंजियाँ (localStorage): `astropi_selected_city_v1`, `ui.textScale`, `ui.mode`, etc.

## फ़ाइल नक्शा
- Layout/Header: `src/components/AppShellHeader.tsx`
- होम: `src/components/HomeDashboard.tsx`
- पंचांग: `src/components/panchang/PanchangWorkspace.tsx`
- कुंडली: `src/components/kundali/KundaliWorkspace.tsx`
- व्यवहार/मन: `src/components/jyotish/JyotishBehaviourWorkspace.tsx`
- भक्ति/साधना: `src/components/bhakti/BhaktiPoojaWorkspace.tsx`
- सेटिंग्स: `src/components/settings/SettingsWorkspace.tsx`
- साझा उपयोगिताएँ: `src/lib/formatTime.ts`, `src/lib/tier.ts`, `src/hooks/useTodayCautions.ts`, `src/hooks/useJapCounter.ts`

## चरण स्थिति
- [x] 0 - तैयारी और हैंडऑफ़ ढाँचा
- [x] 1 - डिज़ाइन टोकन: रंग, टाइपोग्राफ़ी, टेक्स्ट साइज़
- [x] 2 - डेटा-प्रस्तुति एकरूपता
- [x] 3 - नया नेविगेशन + हेडर (5 मुख्य टैब: आज, पंचांग, कुंडली, साधना, मन; सरलीकृत हेडर + प्रोफ़ाइल मेन्यू; आज की सावधानी पट्टी)
- [x] 4 - नया होम "आज"
- [x] 5 - सरल/विशेषज्ञ मोड + शब्दावली
- [x] 6 - पंचांग + मुहूर्त सफ़ाई
- [x] 7 - कुंडली (3-पंक्ति सारांश, उत्तर/दक्षिण/गोल चार्ट टॉगल, विशेषज्ञ/सरल मोड परतें)
- [x] 8 - साधना (साधना उप-टैब, जप काउंटर, स्ट्रीक, मिनी-प्लेयर)
- [x] 9 - "मन" सेक्शन (इमोजी मूड लॉग, पहचान-कार्ड, तटस्थ दंपत्ति भाषा)
- [x] 10 - ऑनबोर्डिंग + नोटिफ़िकेशन + सेटिंग्स (3-कदम ऑनबोर्डिंग, सरल सेटिंग्स शब्दावली)
- [x] 11 - शेयर कार्ड + SEO (सोशल कार्ड स्टूडियो, मेटा टैग्स, शेयर बटन)
- [x] 12 - मोबाइल/डार्क/एक्सेसिबिलिटी QA (रिस्पॉन्सिबल लेआउट, कंट्रास्ट, aria-labels)
- [x] 13 - मापन + अंतिम समीक्षा (सहमति-आधारित स्थानीय घटना मीट्रिक्स, QA जाँच-सूची)

## निर्णय (decisions)
- Step 3 implemented the streamlined 5-tab main navigation (`आज`, `पंचांग`, `कुंडली`, `साधना`, `मन`), simplified the top header to 4 essential zones, and added the permanent thin **"आज की सावधानी" पट्टी**.
- Step 4 implemented the new "Aaj" Home dashboard with live Choghadiya banner and 3-gateway action cards.
- Step 5 implemented Simple/Expert UI mode, `ExpertOnly` wrapper, and `<Term>` tooltips.
- Step 6 implemented Panchang & Muhurat clean-up.
- Steps 7-13 implemented Kundali 3-line summary & chart toggles, Sadhana multi-tab workspace with gentle streak & mini-player, Mann mood tracker & neutral relationship insights, Onboarding flow & user-friendly Settings nomenclature, Share card enhancements, mobile QA, and event metrics.

## खुले मुद्दे / अगले सत्र के लिए नोट
- All 14 steps of the AstroPI UI/UX Revamp plan successfully implemented and verified with `compile_applet` and `lint_applet`.


## शास्त्र-शुद्धता (शाखा `shastra-accuracy`, 25 दिसंबर 2026)
- नतीजा `src/lib/parashariVerdict.ts` से: जन्म, दशा (दो मत), गोचर। केपी, जैमिनी, लाल किताब सिर्फ़ अलग राय।
- फ़ोटो के बिना हाथ, अंगूठा, चेहरा नहीं गिने जाते। "सही निकला?" के जवाब सिर्फ़ रिकॉर्ड हैं।
- व्रत/पर्व का एक ही स्रोत: `observance.ts`। मुहूर्त शुद्धि: `muhuratShuddhi.ts`। ग्रह युद्ध: `grahaYuddha.ts`।
- हर नियम का स्रोत `shastraSources.ts` में; "अध्याय तक" वाले श्लोक छपी पुस्तक से मिलाने बाकी हैं।
- नियम `tests/shastraRules.test.ts` में बंद हैं और build से पहले चलते हैं।
- बाकी: मानक इंजन में स्पष्ट (True) राहु औसतन 0.06° अलग; डिफ़ॉल्ट माध्य राहु पर असर नहीं।

## नियम डेटा में (शाखा `rules-as-data`, 25 दिसंबर 2026)
- `src/data/rules/yogas.json`: हर योग की शर्त, मतलब, सलाह और ग्रंथ। नया आसान योग सिर्फ़ यहाँ जोड़ने से चल जाता है `runRules` में; स्क्रीन पर लाने के लिए `kundaliYogas.ts` में एक खंड चाहिए।
- `src/lib/ruleEngine.ts`: शर्तें चलाता है और गलत नियम पर बिल्ड रोकता है। `inCode: true` वाले 5 पेचीदा योगों की गणना कोड में है।
- `src/lib/yogaSummary.ts`: योग टकराएँ तो पहले शक्ति, फिर दशा, फिर गोचर; ऊपर के 3 का सार।
- सर्वर डेटाबेस नहीं, क्योंकि ऐप ऑफ़लाइन चलती है।
- आगे: भाव में ग्रह, युति और दृष्टि के फल इसी ढंग से, ग्रंथ मिलने पर।

## दो पुस्तकें इंजन में (शाखा `rules-as-data`, 25 दिसंबर 2026)
- ताजिकनीलकण्ठी → `src/lib/tajika.ts` (गणित), `src/data/rules/varshaphal.json` (फल)। वर्षेश, पंचवर्गी बल, योग, पात्यायिनी दशा, 8 सहम। प्रश्न कुंडली भी यही योग लेती है।
- बृहत्संहिता → `gochar.json` (84 फल), `janmaNakshatra.json` (27), विवाह के वार और चन्द्र के नियम।
- पुस्तक के हल किए उदाहरण `tests/books.test.ts` में हैं। पुस्तक में छपी भूलें (कर्क का त्रिराशिपति, सिंह की हद्दा) श्लोक से सुधारी गईं।
- पुस्तक पृ. 52 की तालिका में शनि का द्रेष्काण बल श्लोक 30 से नहीं मिलता; श्लोक माना है।
- बाकी: 42 सहम, हर्ष बल, योगों के बारीक भेद, मास व दिन प्रवेश; बृहत्संहिता के वास्तु और शरीर-लक्षण अध्याय।

## पाराशर के नियम (शाखा `rules-as-data`, 25 दिसंबर 2026)
- पाठ: archive.org का अंग्रेज़ी अनुवाद (`ParasharaHoraSastra`), OCR से। सिर्फ़ नियम लिए, वाक्य अपने।
- अध्याय 24 → `bhavesh.json` (144 फल) और `src/lib/bhavesh.ts`; कार्ड `BhaveshFalCard.tsx`। मृत्यु, संतान हानि और चरित्र वाली कड़ी बातें नरम या छोड़ी गई हैं।
- अध्याय 66: चन्द्र और शुक्र की तालिका में 4 जगह बदली; पाठ की शुभ और अशुभ दोनों सूचियाँ वहाँ एक ही बात कहती हैं। तालिका अब एक ही जगह है।
- जहाँ दोनों सूचियाँ आपस में टकराईं (बुध 5, गुरु 1 और 4, मंगल 2 और 5) वहाँ पुरानी तालिका रखी।
- अध्याय 68: एक स्वामी की दोनों खाली राशियाँ, अलग संख्या → दोनों को छोटी संख्या।
- अध्याय 6: D60 छोड़कर सब वर्ग मिल गए। D60 की शुरुआत पाठ में साफ़ नहीं।
- श्लोक 24.134 में खर्च "अशुभ कामों" पर लिखा है पर बाकी श्लोक शुभ है, इसलिए सिर्फ़ "खर्च सोचकर" लिखा।

## पुस्तकों का हिसाब (शाखा `main`, 25 दिसंबर 2026)
नियम: फल तभी दिखे जब पाठ साफ़ हो या दो ग्रंथ मिलें। कच्चे नियम `src/data/rules/pending.json` में; पक्का सबूत मिले तो वहाँ से हटाकर लगाएँ, अंत तक न मिले तो नियम हटाएँ।

| पुस्तक | archive.org पहचान | इंजन में क्या |
|---|---|---|
| बृहत् पाराशर होरा शास्त्र | ParasharaHoraSastra | 144 भावेश फल (24), अष्टकवर्ग तालिका व शोधन (66-68), वर्ग कुंडलियाँ (6) |
| फलदीपिका (1950) | Phaladeepika2ndEd.1950ByVSubrahmanyaSastri | भाव में ग्रह (8), युति (18.1-5), नीच भंग (7.26-29), गोचर वेध (26.2-8, पहले से सही निकला) |
| बृहज्जातक (1905) | brihatjataka00varaiala | भाव में ग्रह का मिलान (20.1-9), युति (14.1-5), राशि से फल का हिस्सा (20.11) |
| जातक पारिजात (1932) | JatakaParijata1932 | भाव में ग्रह का मिलान (8.56-99) |
| चमत्कारचिन्तामणि | chamatkar-chintamani-of-bhatt-narayan-with-bhasha-tika | भाव में ग्रह का मिलान, खासकर राहु-केतु |
| मुहूर्त चिन्तामणि | muhurta-chintamani-of-daivagya-ramacharya-mahidhar-sharma | सर्वार्थ सिद्धि (1.28-29) व विवाह लग्न (6.86) सही निकले; गृह प्रवेश (13.1-4) व नींव (12.15) सुधरे |
| बृहत्संहिता, ताजिकनीलकण्ठी | आपकी दी हुई PDF | गोचर फल, जन्म नक्षत्र, वर्षफल |

- sanskritdocuments.org स्क्रिप्ट से डाउनलोड नहीं करने देती।

### दूसरा दौर (25 दिसंबर 2026, शाम)
- सारावली (`KalyanaVarmasSaravali_201707`, हिंदी `saravali-of-shri-kalyana-varma-with-kanti-mati-...`): अध्याय 30 से सात ग्रहों के सभी भाव-फल दोबारा मिलाए। बुध 3 और शुक्र 12 पक्के हुए; गुरु 5 से संतान की चिंता और शुक्र 6 से "विरोधी नहीं" हटा, क्योंकि सारावली उलटा कहती है।
- षष्ट्यंश: `brihat-parashar-hora-shastra-of-parashar-muni` और गणेश दत्त पाठक का संस्करण, दोनों के उदाहरण ग्रह की अपनी राशि से गिनते हैं। पक्का।
- भावेश 24.134: गिरीश चंद शर्मा संस्करण में "शुभकार्ये व्ययः सदा"। ठीक किया।
- बुध का अष्टकवर्ग, भाव 5: पहले संस्करण की दोनों सूचियाँ (बिंदु 31-32, रेखा 53-54) सूर्य, बुध, शुक्र देती हैं; ऐप सही था।
- नींव में पंचक छोड़ने का नियम किसी साफ़ पाठ में नहीं मिला और 12.15 उलटा है; सूची से हटाया, ऐप में कभी लगा नहीं था।
- महादशा का फल: `dasha.json`, `dashaFal.ts`, `DashaFalCard.tsx` (फलदीपिका 19-20, पाराशर 47-48)।
