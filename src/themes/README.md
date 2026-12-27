# नई थीम कैसे जोड़ें

1. `ticket.ts` जैसी एक फ़ाइल बनाओ: नाम, दस रंग, कोने, `box` और `home`।
2. `index.ts` की `LOOKS` सूची में नाम डालो।
3. `components/app/ThemeSketch.tsx` में उसका छोटा नक्शा।

बस। मेन्यू, बटन, तालिका, टैब, शीर्षक: सब `box` के साथ जँचने वाले अपने आप मिल जाते हैं (`types.ts` का `KIT`)।
कुछ अलग चाहिए तो थीम में सिर्फ़ वही लिखो, जैसे `menu: 'side'`। चुनने की पूरी सूची `types.ts` का `FORMS` है।

## नया रूप चाहिए तो

नाम `FORMS` में, और उसका कोड एक ही जगह:

| हिस्सा | कोड |
| --- | --- |
| box, title, button, tabs | `css/parts.css` |
| home | `components/look/heroes.tsx` या `heroesTen.tsx`, फिर `DayHero.tsx` का `HOMES` |
| menu | `components/look/LookTabs.tsx` |
| tile, facts, result | `components/look/groupsTen.tsx` की TILES, FACTS, RESULTS सूची |
| stage | `components/look/groups.tsx` |
| time | `components/app/dayTimesTen.tsx` की TIMES सूची; "अच्छा समय" और पंचांग भी यही लगाते हैं |
| header | `components/pro/ProChrome.tsx`, `components/look/LookToday.tsx` |

फिर वह रूप हर पुरानी और नई थीम चुन सकती है।

## अंदर के पन्ने

`tools/themeParts.ts` ऐप बनाते समय हर पन्ने के डिब्बे, शीर्षक, बटन, टैब, खाने और तालिकाएँ खुद पहचानकर `data-part` लिखता है।
नया पन्ना भी अपने आप हर थीम में ढल जाता है। पहचान गलत हो तो उस टैग पर `data-part="panel"` खुद लिखो, और थीम से बचाना हो तो `data-part="none"`।

`npx tsx --test tests/theme.test.ts` रंगों की पढ़ाई, हर रूप का कोड और हिस्सों की पहचान जाँचता है।
