/**
 * अर्थ ए. ई. वेट, The Pictorial Key to the Tarot (1911) से मिलाए; शब्द ऐप के अपने।
 * सिंपल मोड का "आज का टैरो": पूरी 78 पत्तों की गड्डी (22 बड़े + 56 छोटे पत्ते)।
 * हर पत्ते की तीन लाइनें: आज का हाल, किससे संभलें, क्या करें। भाषा आम बोलचाल की है।
 */
export type TarotSuit = 'wands' | 'cups' | 'swords' | 'coins';
export type TarotMajor =
  | 'fool' | 'magician' | 'priestess' | 'empress' | 'emperor' | 'teacher' | 'lovers' | 'chariot' | 'strength' | 'hermit' | 'wheel'
  | 'justice' | 'hanged' | 'change' | 'temperance' | 'devil' | 'tower' | 'star' | 'moon' | 'sun' | 'judgement' | 'world';
export type TarotArtRef = { major: TarotMajor } | { suit: TarotSuit; rank: number };

type Line = readonly [hi: string, en: string];
export interface EasyTarotCard {
  id: string;
  name: Line;
  /** [आज का हाल, किससे संभलें, क्या करें] */
  lines: readonly [Line, Line, Line];
  art: TarotArtRef;
}

/** नाम | हाल | संभलें | करें, हर एक "हिंदी / English" */
const MAJORS: Record<TarotMajor, string> = {
  fool: 'नया मुसाफ़िर / The Fool | आज कुछ नया आज़माने का मन करेगा। / You will feel like trying something new. | बिना देखे छलाँग न लगाएँ। / Look before you leap. | छोटा-सा नया कदम उठाएँ। / Take one small new step.',
  magician: 'जादूगर / The Magician | आज नया काम शुरू करने के लिए अच्छा दिन है। / A good day to start something new. | आधी तैयारी के साथ वादा न करें। / Do not promise when half prepared. | जो सोचा है, उसका छोटा हिस्सा आज ही करें। / Do a small part of your plan today.',
  priestess: 'रहस्य की देवी / The High Priestess | आज मन की आवाज़ साफ़ सुनाई देगी। / Your inner voice will be clear today. | अपने राज़ हर किसी को न बताएँ। / Do not share secrets with everyone. | बोलने से पहले ध्यान से सुनें। / Listen carefully before you speak.',
  empress: 'महारानी / The Empress | आज घर-परिवार में सुख और प्यार रहेगा। / Home and family will feel warm. | आलस और फ़ालतू खर्च से बचें। / Avoid laziness and needless spending. | घर वालों के साथ थोड़ा समय बिताएँ। / Spend some time with your family.',
  emperor: 'महाराजा / The Emperor | आज आपकी बात का वज़न रहेगा। / Your word will carry weight today. | हर बात में ज़िद न करें। / Do not be stubborn about everything. | काम की साफ़ योजना बनाएँ। / Make a clear plan for your work.',
  teacher: 'गुरु / The Hierophant | आज बड़ों की सलाह काम आएगी। / Advice from elders will help today. | पुराने तरीके से चिपके न रहें। / Do not cling to old ways. | किसी जानकार से पूछकर आगे बढ़ें। / Ask someone who knows, then go ahead.',
  lovers: 'प्रेमी जोड़ा / The Lovers | आज रिश्तों में अपनापन बढ़ेगा। / Relationships will feel closer today. | दो नावों में पैर न रखें। / Do not try to choose both ways. | जो दिल को सही लगे, वही चुनें। / Choose what feels right to you.',
  chariot: 'विजय रथ / The Chariot | आज काम तेज़ी से आगे बढ़ेगा। / Work will move fast today. | जल्दी में किसी का दिल न दुखाएँ। / Do not hurt anyone in your hurry. | आज के काम लिखकर एक-एक पूरे करें। / List today’s tasks and finish them one by one.',
  strength: 'शक्ति / Strength | आज धैर्य से मुश्किल काम भी बन जाएगा। / Patience will solve even hard work. | गुस्से में बात न बिगाड़ें। / Do not spoil things in anger. | अपनी बात नरमी से, पर साफ़ कहें। / Speak gently but clearly.',
  hermit: 'ऋषि / The Hermit | आज सोचने, पढ़ने और समझने का अच्छा दिन है। / A good day to think, read and understand. | दूसरों की बातों में आकर फ़ैसला न लें। / Do not decide just because others say so. | थोड़ी देर अकेले, शांति से बैठें। / Sit alone quietly for a while.',
  wheel: 'भाग्य चक्र / Wheel of Fortune | रुका हुआ काम आज चल सकता है। / Stuck work may move today. | बदलाव देखकर घबराएँ नहीं। / Do not panic when things change. | मौका मिले तो पहला कदम आज ही उठाएँ। / If a chance comes, take the first step today.',
  justice: 'न्याय / Justice | आज सही बात का साथ मिलेगा। / What is right will find support today. | बिना पढ़े कागज़ पर दस्तखत न करें। / Do not sign papers without reading. | हर लेन-देन लिखकर रखें। / Keep every deal in writing.',
  hanged: 'ठहराव / The Hanged Man | आज काम थोड़ा रुक-रुककर चलेगा। / Things may pause and move today. | रुकावट पर झुँझलाएँ नहीं। / Do not get annoyed by delays. | बात को दूसरे के नज़रिये से देखें। / Look at it from the other side.',
  change: 'बदलाव / Death (change) | आज कुछ पुराना छूटेगा, कुछ नया आएगा। / Something old ends and something new begins. | बीती बात को पकड़कर न बैठें। / Do not hold on to the past. | एक बेकार आदत या काम आज छोड़ दें। / Drop one useless habit or task today.',
  temperance: 'संतुलन / Temperance | आज दिन शांत और संतुलित रहेगा। / A calm and balanced day. | किसी भी चीज़ की अति न करें। / Do not overdo anything. | काम और आराम, दोनों को समय दें। / Make time for both work and rest.',
  devil: 'बंधन / The Devil | आज कोई लालच मन को खींच सकता है। / Some temptation may pull you today. | बुरी आदत और उधार से दूर रहें। / Stay away from bad habits and loans. | एक चीज़ को आज साफ़ "ना" कहें। / Say a clear no to one thing today.',
  tower: 'अचानक बदलाव / The Tower | आज कोई योजना अचानक बदल सकती है। / A plan may change suddenly today. | घबराहट में बड़ा कदम न उठाएँ। / Do not take a big step in panic. | ज़रूरी चीज़ें सँभालें, फिर नई योजना बनाएँ। / Secure what matters, then plan again.',
  star: 'उम्मीद का तारा / The Star | आज मन हल्का रहेगा, अच्छे लोग साथ देंगे। / You will feel lighter, with good people around. | सिर्फ़ सोचते न रहें। / Do not only dream. | अपनी एक इच्छा लिखें और छोटा कदम उठाएँ। / Write down one wish and take a small step.',
  moon: 'चाँद / The Moon | आज बातें पूरी तरह साफ़ नहीं दिखेंगी। / Things may not be fully clear today. | अफ़वाह और बेकार की चिंता से दूर रहें। / Stay away from rumours and needless worry. | बड़ा फ़ैसला एक दिन टाल दें। / Put off a big decision by a day.',
  sun: 'सूरज / The Sun | आज मेहनत दिखेगी, लोग तारीफ़ करेंगे। / Your effort will be noticed today. | ज़्यादा जोश में छोटी बातें न छोड़ें। / Do not miss small details in excitement. | सबसे ज़रूरी काम सुबह ही निपटाएँ। / Finish the most important work early.',
  judgement: 'जागने का बुलावा / Judgement | आज कोई पुरानी बात सुलझ सकती है। / An old matter may get settled today. | खुद को या दूसरों को कोसें नहीं। / Do not blame yourself or others. | जो गलती हुई, उससे सीखकर आगे बढ़ें। / Learn from the mistake and move on.',
  world: 'पूरी दुनिया / The World | पुरानी मेहनत का अच्छा नतीजा मिल सकता है। / Past effort may bring a good result. | एक काम पूरा होते ही नया बोझ न लें। / Do not take a new load right after finishing one. | साथ देने वालों को धन्यवाद कहें। / Thank those who helped you.',
};

/** हर रंग में क्रम: इक्का, 2-10, गुलाम, सवार, रानी, राजा */
const MINORS: Record<TarotSuit, string[]> = {
  wands: [
    'आज नया जोश और नया विचार आएगा। / New energy and a new idea today. | जोश में सब कुछ एक साथ शुरू न करें। / Do not start everything at once. | एक विचार चुनकर शुरू करें। / Pick one idea and begin.',
    'आज आगे की योजना साफ़ होगी। / Your next plan will become clear. | सोच-सोचकर देर न करें। / Do not delay by overthinking. | अगले महीने की योजना लिख लें। / Write a plan for the next month.',
    'आज जमे हुए काम और व्यापार में बढ़त दिखेगी। / Settled work and trade will show growth today. | जो मदद मिले उसे परखकर लें। / Check the help you are offered. | आगे के रास्ते पर नज़र रखें। / Keep your eyes on the road ahead.',
    'आज घर में खुशी का माहौल रहेगा। / A happy mood at home today. | छोटी बात पर मज़ा खराब न करें। / Do not spoil the fun over small things. | अपनों के साथ छोटी खुशी मनाएँ। / Celebrate something small with loved ones.',
    'आज राय में टकराव हो सकता है। / Opinions may clash today. | हर बहस जीतने की कोशिश न करें। / Do not try to win every argument. | पहले दूसरे की बात पूरी सुनें। / Hear the other side out first.',
    'आज काम की तारीफ़ मिलेगी। / Your work will be praised today. | जीत पर घमंड न करें। / Do not let success go to your head. | टीम को भी श्रेय दें। / Share the credit with your team.',
    'आज अपनी बात पर टिकना पड़ेगा। / You will have to stand your ground today. | दबाव में हार न मानें। / Do not give up under pressure. | अपनी बात सबूत के साथ रखें। / Back your point with facts.',
    'आज खबरें और काम तेज़ी से आएँगे। / News and work will come fast today. | जल्दी में गलत मैसेज न भेजें। / Do not send a wrong message in haste. | ज़रूरी जवाब तुरंत दें। / Reply to important things right away.',
    'आज विरोध के सामने भी आप डटे रहेंगे। / You will stand firm against opposition today. | देर होने पर हिम्मत न हारें। / Do not lose heart over delay. | तैयारी रखें और सामना करें। / Stay prepared and face it.',
    'आज काम का बोझ ज़्यादा लगेगा। / The workload will feel heavy today. | सब कुछ अकेले न उठाएँ। / Do not carry it all alone. | एक काम किसी और को सौंपें। / Hand one task to someone else.',
    'आज कोई अच्छी खबर या मौका आ सकता है। / Good news or a chance may come. | हर नई चीज़ के पीछे न भागें। / Do not chase every new thing. | कुछ नया सीखना शुरू करें। / Start learning something new.',
    'आज जोश से भरा, भाग-दौड़ वाला दिन है। / An energetic, busy day. | लापरवाही से गाड़ी या काम न चलाएँ। / Do not be careless on the road or at work. | जोश को एक ही काम में लगाएँ। / Put your energy into one task.',
    'आज आपका आत्मविश्वास लोगों को खींचेगा। / Your confidence will draw people today. | दूसरों से जलन न रखें। / Do not be jealous of others. | खुलकर अपनी राय दें। / Share your opinion openly.',
    'आज लोग आपसे रास्ता पूछेंगे। / People will look to you to lead. | हुक्म चलाने से बचें। / Avoid being bossy. | खुद करके दिखाएँ। / Lead by example.',
  ],
  cups: [
    'आज दिल में प्यार और सुकून रहेगा। / Your heart will feel love and calm. | भावना में बहकर वादा न करें। / Do not promise in the flow of emotion. | किसी अपने को प्यार जताएँ। / Show someone you care.',
    'आज किसी से अच्छी जमेगी। / You will get along well with someone. | छोटी गलतफ़हमी को बढ़ने न दें। / Do not let a small misunderstanding grow. | मिलकर कोई काम करें। / Do something together.',
    'आज दोस्तों के साथ मज़ा आएगा। / Fun with friends today. | खाने-पीने और खर्च में अति न करें। / Do not overdo food or spending. | किसी पुराने दोस्त को फ़ोन करें। / Call an old friend.',
    'आज मन थोड़ा उचाट रह सकता है। / You may feel a bit bored today. | सामने आया मौका अनदेखा न करें। / Do not ignore a chance in front of you. | जो पास है, उसकी तीन अच्छी बातें सोचें। / Think of three good things you have.',
    'आज कोई बात मन दुखा सकती है। / Something may make you sad today. | सिर्फ़ नुकसान को न देखते रहें। / Do not look only at the loss. | जो बचा है, उस पर ध्यान दें। / Focus on what remains.',
    'आज पुरानी यादें या पुराने लोग मिलेंगे। / Old memories or old friends today. | बीते कल में खो न जाएँ। / Do not get lost in the past. | किसी बच्चे या बुज़ुर्ग के साथ समय बिताएँ। / Spend time with a child or an elder.',
    'आज मन में बहुत सारे विकल्प होंगे। / Many choices will fill your mind. | ख्याली पुलाव न पकाएँ। / Do not build castles in the air. | एक विकल्प चुनकर आगे बढ़ें। / Choose one and move on.',
    'आज किसी चीज़ से मन हट सकता है। / You may lose interest in something. | गुस्से में रिश्ता या काम न छोड़ें। / Do not quit in anger. | सोचें कि आपको सच में क्या चाहिए। / Ask what you really want.',
    'आज मन की कोई इच्छा पूरी हो सकती है। / A wish may come true today. | खुशी में लापरवाह न हों। / Do not get careless in happiness. | अपनी खुशी दूसरों से बाँटें। / Share your happiness.',
    'आज परिवार में खुशी और साथ रहेगा। / Joy and togetherness in the family. | पुरानी शिकायत बीच में न लाएँ। / Do not bring up old complaints. | सब साथ बैठकर खाना खाएँ। / Eat together as a family.',
    'आज कोई प्यारा संदेश आ सकता है। / A sweet message may come. | छोटी बात पर रूठें नहीं। / Do not sulk over small things. | दिल की बात कह दें। / Say what is in your heart.',
    'आज कोई अच्छा प्रस्ताव आ सकता है। / A nice offer may come today. | मीठी बातों पर तुरंत भरोसा न करें। / Do not trust sweet talk at once. | सोच-समझकर हाँ कहें। / Think before you say yes.',
    'आज आप दूसरों का दर्द समझेंगे। / You will understand others’ feelings. | दूसरों की चिंता में खुद को न भूलें। / Do not forget yourself. | किसी की बात प्यार से सुनें। / Listen to someone with love.',
    'आज मन शांत और सँभला रहेगा। / Your mind will be calm and steady. | मन की बात दबाकर न रखें। / Do not bottle up your feelings. | झगड़े में शांत रहकर बीच का रास्ता निकालें। / Stay calm and find a middle way.',
  ],
  swords: [
    'आज दिमाग साफ़ और तेज़ चलेगा। / Your mind will be clear and sharp. | सच बोलते समय कड़वे न हों। / Do not be harsh with the truth. | एक अटका हुआ फ़ैसला ले लें। / Take one pending decision.',
    'आज दो पक्षों में संतुलन और मेल बनेगा। / Two sides find balance and accord today. | दिखावे की शांति से काम न चलाएँ। / Do not settle for a surface peace. | किसी दोस्त से बात करके सुलह करें। / Talk to a friend and make up.',
    'आज किसी की बात दिल को लग सकती है। / Someone’s words may hurt today. | दुख में कड़वा जवाब न दें। / Do not reply bitterly when hurt. | किसी भरोसेमंद से मन की बात कहें। / Talk to someone you trust.',
    'आज शरीर और मन को आराम चाहिए। / Body and mind need rest today. | थके हुए बड़ा काम न उठाएँ। / Do not take on big work when tired. | आज जल्दी सो जाएँ। / Go to bed early.',
    'आज बहस में जीतकर भी मज़ा नहीं आएगा। / Winning an argument will not feel good. | ताने और चालाकी से बचें। / Avoid taunts and tricks. | बात बढ़े तो वहाँ से हट जाएँ। / Walk away if it heats up.',
    'आज मुश्किल से निकलने का रास्ता दिखेगा। / A way out of trouble will appear. | पुरानी परेशानी साथ न ढोएँ। / Do not carry old troubles along. | माहौल बदलें, थोड़ा घूम आएँ। / Change the scene; go for a walk.',
    'आज कोई बात छिपी रह सकती है। / Something may stay hidden today. | फ़ोन, पैसे और पासवर्ड सँभालकर रखें। / Keep phone, money and passwords safe. | सीधी और सच्ची बात करें। / Be direct and honest.',
    'आज खुद को फँसा हुआ लग सकता है। / You may feel stuck today. | यह न मानें कि कोई रास्ता नहीं है। / Do not believe there is no way. | किसी से मदद माँग लें। / Ask someone for help.',
    'आज चिंता ज़्यादा हो सकती है। / You may worry more today. | रात को फ़ोन देखकर मन भारी न करें। / Do not scroll at night and feel worse. | चिंता को कागज़ पर लिखें या किसी से कहें। / Write the worry down or tell someone.',
    'एक मुश्किल दौर अब खत्म होने को है। / A hard phase is about to end. | पुरानी हार को दोहराते न रहें। / Do not keep replaying an old defeat. | कल से नई शुरुआत की तैयारी करें। / Get ready for a fresh start.',
    'आज नई जानकारी काम आएगी। / New information will help today. | इधर की बात उधर न करें। / Do not gossip. | सवाल पूछें और नोट कर लें। / Ask questions and take notes.',
    'आज आप जल्दी में रहेंगे। / You will be in a hurry today. | बिना सोचे बोलने से बचें। / Avoid speaking without thinking. | भेजने से पहले एक बार दोबारा पढ़ें। / Read once more before you send.',
    'आज आप साफ़ और सीधी बात करेंगे। / You will speak clearly and directly. | बहुत सख्त न हों। / Do not be too strict. | भावना और तथ्य को अलग रखें। / Keep facts and feelings apart.',
    'आज दिमाग से लिया फ़ैसला सही रहेगा। / A logical decision will work today. | सिर्फ़ अपनी बात सही न मानें। / Do not assume only you are right. | नियम और कागज़ जाँचकर फ़ैसला लें। / Check rules and papers, then decide.',
  ],
  coins: [
    'आज पैसे या काम का नया मौका दिख सकता है। / A new money or work chance may appear. | जल्दी अमीर बनने के चक्कर से बचें। / Avoid get-rich-quick ideas. | थोड़ी बचत आज से शुरू करें। / Start saving a little today.',
    'आज कई काम साथ सँभालने होंगे। / You will juggle many things today. | खर्च और कमाई का हिसाब न बिगड़ने दें। / Do not lose track of money. | ज़रूरी काम पहले, बाकी बाद में। / Do the important things first.',
    'आज मिलकर किया काम अच्छा बनेगा। / Teamwork will turn out well. | दूसरे के काम में कमी ही न निकालें। / Do not only find faults. | किसी हुनर वाले से सीखें। / Learn from someone skilled.',
    'आज पैसा सँभालकर रखने का मन होगा। / You will want to hold on to money. | कंजूसी में ज़रूरी खर्च न रोकें। / Do not stop necessary spending. | बजट देखें और थोड़ा बाँटें भी। / Check your budget, and share a little.',
    'आज पैसे या साथ की कमी लग सकती है। / You may feel short of money or support. | शर्म से मदद माँगना न टालें। / Do not avoid asking for help. | एक फ़ालतू खर्च आज बंद करें। / Stop one needless expense today.',
    'आज मदद मिलेगी या आप मदद करेंगे। / You will get help or give it. | एहसान जताने से बचें। / Do not remind people of favours. | किसी ज़रूरतमंद की छोटी मदद करें। / Help someone in need a little.',
    'मेहनत का फल धीरे-धीरे पक रहा है। / Your effort is slowly bearing fruit. | बीच में काम न छोड़ें। / Do not quit midway. | अब तक का काम देखकर सुधार करें। / Review the work so far and improve it.',
    'आज मन लगाकर काम होगा। / You will work with focus today. | एक ही गलती न दोहराएँ। / Do not repeat the same mistake. | अपने हुनर का रोज़ थोड़ा अभ्यास करें। / Practise your skill a little daily.',
    'आज अपनी कमाई और मेहनत पर खुशी होगी। / You will feel proud of what you earned. | दिखावे में खर्च न करें। / Do not spend to impress. | अपने लिए कुछ अच्छा करें। / Do something nice for yourself.',
    'आज घर और पैसे की बात अच्छी रहेगी। / Home and money matters look good. | परिवार में पैसे पर बहस न करें। / Do not argue over money at home. | घर वालों के साथ आगे की योजना बनाएँ। / Plan ahead with your family.',
    'आज कुछ नया सीखने का मौका मिलेगा। / A chance to learn something useful. | पढ़ाई या काम को टालें नहीं। / Do not put off study or work. | एक छोटा लक्ष्य तय करें। / Set one small goal.',
    'आज काम धीमा, पर पक्का होगा। / Work will be slow but solid. | बोरियत में काम न छोड़ें। / Do not quit out of boredom. | रोज़ का काम समय पर पूरा करें। / Finish your routine on time.',
    'आज घर और काम दोनों सँभल जाएँगे। / You will manage both home and work. | सबका खयाल रखते हुए खुद न थकें। / Do not tire yourself caring for all. | घर की कोई चीज़ ठीक कर लें। / Fix something at home.',
    'आज पैसे के मामले मज़बूत रहेंगे। / Money matters will be strong today. | पैसे को ही सब कुछ न मानें। / Do not treat money as everything. | बचत या निवेश का हिसाब देखें। / Review your savings.',
  ],
};

const SUIT_NAME: Record<TarotSuit, Line> = {
  wands: ['छड़ी', 'Wands'], cups: ['प्याले', 'Cups'], swords: ['तलवार', 'Swords'], coins: ['सिक्के', 'Pentacles'],
};
/** [हिंदी, अंग्रेज़ी]; {s} की जगह रंग का नाम */
const RANK_NAME: Line[] = [
  ['{s} का इक्का', 'Ace'], ['{s} की दुग्गी', 'Two'], ['{s} की तिग्गी', 'Three'], ['{s} का चौका', 'Four'], ['{s} का पंजा', 'Five'],
  ['{s} का छक्का', 'Six'], ['{s} का सत्ता', 'Seven'], ['{s} का अट्ठा', 'Eight'], ['{s} का नहला', 'Nine'], ['{s} का दहला', 'Ten'],
  ['{s} का गुलाम', 'Page'], ['{s} का सवार', 'Knight'], ['{s} की रानी', 'Queen'], ['{s} का राजा', 'King'],
];

const pair = (text: string): Line => {
  const i = text.indexOf(' / ');
  return [text.slice(0, i).trim(), text.slice(i + 3).trim()];
};
const threeLines = (parts: string[]): EasyTarotCard['lines'] => [pair(parts[0]), pair(parts[1]), pair(parts[2])];

export const EASY_TAROT_DECK: EasyTarotCard[] = [
  ...(Object.keys(MAJORS) as TarotMajor[]).map((key): EasyTarotCard => {
    const [name, ...rest] = MAJORS[key].split(' | ');
    return { id: key, name: pair(name), lines: threeLines(rest), art: { major: key } };
  }),
  ...(Object.keys(MINORS) as TarotSuit[]).flatMap((suit) =>
    MINORS[suit].map((text, i): EasyTarotCard => ({
      id: `${suit}-${i + 1}`,
      name: [RANK_NAME[i][0].replace('{s}', SUIT_NAME[suit][0]), `${RANK_NAME[i][1]} of ${SUIT_NAME[suit][1]}`],
      lines: threeLines(text.split(' | ')),
      art: { suit, rank: i + 1 },
    }))
  ),
];

/** पूरी गड्डी फेंटकर ऊपर के कुछ पत्ते */
export function dealTarot(count: number): EasyTarotCard[] {
  const deck = [...EASY_TAROT_DECK];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count);
}
