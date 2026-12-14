import React, { useEffect, useRef, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';

export type JyotishTermKey =
  | 'vargottama'
  | 'neecha-bhanga'
  | 'baladi-avastha'
  | 'combust'
  | 'retrograde'
  | 'graha-yuddha'
  | 'sav-bindu'
  | 'shadbala'
  | 'yogakaraka'
  | 'badhakesh'
  | 'gandanta'
  | 'mahadasha'
  | 'gochar'
  | 'tarabala'
  | 'parivartana'
  | 'pushkara';

interface TermDefinition {
  titleEn: string;
  titleHi: string;
  analogyEn: string;
  analogyHi: string;
  impactEn: string;
  impactHi: string;
}

export const JYOTISH_TERM_DICTIONARY: Record<JyotishTermKey, TermDefinition> = {
  vargottama: {
    titleEn: 'Vargottama (Same Sign in D1 & D9)',
    titleHi: 'वर्गोत्तम (D1 व D9 दोनों में समान राशि)',
    analogyEn: 'Like a house built on bedrock instead of sand — the planet’s outer promise and inner strength completely match.',
    analogyHi: 'जैसे मज़बूत नींव पर बना घर — ग्रह का बाहरी वादा और भीतर की ताकत पूरी तरह एक जैसी होती है।',
    impactEn: 'Doubles reliability and delivers lasting, stable results over your lifetime.',
    impactHi: 'ग्रह का शुभ फल दोगुना स्थिर और दीर्घकालिक हो जाता है।',
  },
  'neecha-bhanga': {
    titleEn: 'Neecha Bhanga (Debilitation Cancelled)',
    titleHi: 'नीच भंग राजयोग (कमज़ोरी का उत्कर्ष में बदलना)',
    analogyEn: 'Like a setback early in a race that teaches you the exact skill needed to win the championship later.',
    analogyHi: 'जैसे शुरुआत में कठिन संघर्ष के बाद वही कमज़ोरी आपकी सबसे बड़ी कामयाबी बन जाए।',
    impactEn: 'Early friction or self-doubt turns into remarkable rise, grit, and authority in maturity.',
    impactHi: 'प्रारंभिक चुनौतियों के बाद यही ग्रह असाधारण सम्मान और सफलता देता है।',
  },
  'baladi-avastha': {
    titleEn: 'Baladi Avastha (Planetary Maturity Age)',
    titleHi: 'बलादि अवस्था (ग्रह की आयु व फल-क्षमता)',
    analogyEn: 'Measures whether a planet is an energetic young adult (Yuva = 100% delivery) or resting/asleep (Mrita = minimal output) based on its exact degree.',
    analogyHi: 'ग्रह के अंश से उसकी ऊर्जा अवस्था पता चलती है — युवा अवस्था (१००% फल) से लेकर वृद्ध/मृत अवस्था तक।',
    impactEn: 'Explains why two planets in the same sign can deliver very different real-world punch.',
    impactHi: 'इससे स्पष्ट होता है कि कोई ग्रह अपने वादे का कितना प्रतिशत फल जीवन में दे पाएगा।',
  },
  combust: {
    titleEn: 'Combust / Asta (Close to the Sun)',
    titleHi: 'अस्त ग्रह (सूर्य के अत्यंत निकट)',
    analogyEn: 'Like standing right beside a bright floodlight — the planet is still present, but the Sun’s glare makes it harder to express openly.',
    analogyHi: 'जैसे तेज़ धूप में दीपक — ग्रह मौजूद है, पर सूर्य के तेज से उसका बाहरी प्रभाव कुछ दब जाता है।',
    impactEn: 'External recognition may come slower, so inner humility and quiet consistency work best.',
    impactHi: 'बाहरी श्रेय मिलने में थोड़ा समय लग सकता है; विनम्रता और निरंतर अभ्यास से फल सुधरता है।',
  },
  retrograde: {
    titleEn: 'Retrograde / Vakri (Apparent Backward Motion)',
    titleHi: 'वक्री ग्रह (विपरीत प्रतीत होने वाली गति)',
    analogyEn: 'Like double-checking an important letter before sending it — extra intensity, inner reflection, and revisiting unfinished themes.',
    analogyHi: 'जैसे किसी ज़रूरी काम को दोबारा जाँचना — ग्रह की ऊर्जा भीतर की ओर गहरी और तीव्र हो जाती है।',
    impactEn: 'Often brings unconventional brilliance, second chances, or delayed-but-bigger breakthroughs.',
    impactHi: 'यह अनोखी सोच, दूसरा अवसर और देर से ही सही पर बड़ा परिणाम देने की क्षमता रखता है।',
  },
  'graha-yuddha': {
    titleEn: 'Graha Yuddha (Planetary War ≤ 1°)',
    titleHi: 'ग्रह युद्ध (१° के भीतर दो ग्रहों का टकराव)',
    analogyEn: 'Two planets crowded into the exact same degree of the sky, competing for the same steering wheel.',
    analogyHi: 'जब दो ग्रह आकाश में १° के भीतर आ जाते हैं और एक-दूसरे की ऊर्जा पर दबाव डालते हैं।',
    impactEn: 'The higher-power planet wins; the pressured planet needs extra patience and calm remedies.',
    impactHi: 'विजयी ग्रह स्पष्ट फल देता है, जबकि पराजित ग्रह से जुड़े मामलों में अतिरिक्त सावधानी ज़रूरी होती है।',
  },
  'sav-bindu': {
    titleEn: 'SAV Bindus (Sarvashtakavarga House Score)',
    titleHi: 'SAV बिंदु (सर्वाष्टकवर्ग भाव बल)',
    analogyEn: 'A 337-point strength budget split across all 12 houses — 28 is average, 30+ is abundant support, under 25 means build patiently.',
    analogyHi: 'सभी १२ भावों में बंटे कुल ३३७ अंक — २८ सामान्य, ३०+ प्रबल सहयोग और २५ से कम होने पर धैर्य आवश्यक।',
    impactEn: 'Instantly shows which life areas flow easily and where transits feel smoother.',
    impactHi: 'तुरंत बताता है कि जीवन के किन क्षेत्रों में सफलता सहज है और कहाँ अधिक प्रयास चाहिए।',
  },
  shadbala: {
    titleEn: 'Shadbala (6-Fold Classical Strength)',
    titleHi: 'षड्बल (६-स्तरीय शास्त्रीय ग्रह बल)',
    analogyEn: 'A complete 6-part fitness report (position, direction, time, motion, natural & aspect strength) measured in Rupas.',
    analogyHi: 'स्थान, दिशा, काल, चेष्टा, नैसर्गिक व दृष्टि — इन ६ पैमानों पर ग्रह की वास्तविक शक्ति (रूपों में)।',
    impactEn: 'Shows which planet is your chart’s strongest engine and which needs gentle support.',
    impactHi: 'यह स्पष्ट करता है कि आपकी कुंडली का सबसे भरोसेमंद ग्रह कौन-सा है।',
  },
  yogakaraka: {
    titleEn: 'Yogakaraka (Master Fortune Planet)',
    titleHi: 'योगकारक (सर्वश्रेष्ठ राजयोग-कारक ग्रह)',
    analogyEn: 'A single planet that owns both a pillar house (Kendra) and a luck house (Trikona) — your chart’s MVP.',
    analogyHi: 'वह दुर्लभ ग्रह जो केंद्र और त्रिकोण दोनों का स्वामी होकर अकेले ही राजयोग बनाता है।',
    impactEn: 'Its Dasha and weekday usually bring your most rewarding milestones.',
    impactHi: 'इसकी दशा व वार में किए गए प्रयास जीवन में सबसे बड़ा उत्कर्ष लाते हैं।',
  },
  badhakesh: {
    titleEn: 'Badhakesh (Friction / Speed-Breaker Lord)',
    titleHi: 'बाधकेश (अप्रत्याशित अड़चन का कारक)',
    analogyEn: 'Not an enemy — think of it as a speed-breaker that slows you down when you rush without checking details.',
    analogyHi: 'यह शत्रु नहीं, बल्कि स्पीड-ब्रेकर है जो जल्दबाज़ी करने पर आपको रुककर सोचने का संकेत देता है।',
    impactEn: 'Pausing 24 hours before big decisions completely neutralizes its delays.',
    impactHi: 'बड़े फ़ैसलों से पहले २४ घंटे शांत विराम लेने से इसकी अड़चनें दूर हो जाती हैं।',
  },
  gandanta: {
    titleEn: 'Gandanta (Water–Fire Zodiac Junction)',
    titleHi: 'गंडांत संधि (जल व अग्नि राशि का संधि बिंदु)',
    analogyEn: 'A sensitive bridge between emotional water signs and fiery action signs where feelings can swing sharply.',
    analogyHi: 'जल और अग्नि राशियों का अत्यंत संवेदनशील जोड़ जहाँ मन या परिस्थितियों में तीव्र उतार-चढ़ाव संभव है।',
    impactEn: 'Grounding routines, breathwork, and avoiding impulsive decisions turn sensitivity into wisdom.',
    impactHi: 'नियमित प्राणायाम और शांत निर्णय-शैली इस संवेदनशीलता को गहरी सूझबूझ में बदल देती है।',
  },
  mahadasha: {
    titleEn: 'Mahadasha & Antardasha (Life Chapters)',
    titleHi: 'महादशा व अन्तर्दशा (जीवन के समय-अध्याय)',
    analogyEn: 'Mahadasha is the overarching season of your life (6–20 years); Antardasha is the active sub-chapter shaping this year.',
    analogyHi: 'महादशा जीवन का बड़ा मौसम है और अन्तर्दशा इस वर्ष की मुख्य घटनाओं को दिशा देती है।',
    impactEn: 'Tells you which natal planets are "on stage" delivering results right now.',
    impactHi: 'बताती है कि आपकी कुंडली के कौन-से ग्रह इस समय सक्रिय रूप से फल दे रहे हैं।',
  },
  gochar: {
    titleEn: 'Gochar (Live Planetary Transits)',
    titleHi: 'गोचर (वर्तमान आकाश में ग्रहों की चाल)',
    analogyEn: 'Your birth chart is your permanent car; Gochar is today’s road and weather condition.',
    analogyHi: 'जन्म कुंडली आपकी गाड़ी है और गोचर आज की सड़क व मौसम की स्थिति बताता है।',
    impactEn: 'Triggers exact timing for opportunities, travels, and temporary caution windows.',
    impactHi: 'यह शुभ अवसरों और अस्थायी सावधानी के सही समय का संकेत देता है।',
  },
  tarabala: {
    titleEn: 'Tarabala (9-Fold Daily Nakshatra Luck)',
    titleHi: 'ताराबल (दैनिक नक्षत्र अनुकूलता)',
    analogyEn: 'Compares today’s Moon star against your birth star to tell if today has a tailwind or headwind.',
    analogyHi: 'आज के चन्द्र नक्षत्र और आपके जन्म नक्षत्र का मिलान जो बताता है कि आज का दिन कितना सहायक है।',
    impactEn: 'Sampat, Kshema, Sadhaka, Mitra & Ati-Mitra days are ideal for launches and meetings.',
    impactHi: 'सम्पत, क्षेम, साधक, मित्र व अतिमित्र तारा के दिन नए और बड़े कार्यों के लिए अत्यंत शुभ होते हैं।',
  },
  parivartana: {
    titleEn: 'Parivartana Yoga (Mutual Sign Exchange)',
    titleHi: 'परिवर्तन योग (दो ग्रहों का परस्पर राशि-विनिमय)',
    analogyEn: 'Two house lords living in each other’s homes — they cooperate tightly and protect each other’s domains.',
    analogyHi: 'दो भावों के स्वामी जब एक-दूसरे के घर में बैठते हैं, तो दोनों क्षेत्र आपस में जुड़कर बलवान हो जाते हैं।',
    impactEn: 'Creates a strong bond between those two areas of life (e.g. Career & Wealth).',
    impactHi: 'उन दोनों जीवन क्षेत्रों के बीच गहरा और दीर्घकालिक सहयोग स्थापित होता है।',
  },
  pushkara: {
    titleEn: 'Pushkara Navamsha (Nourishing Degree)',
    titleHi: 'पुष्कर नवांश (अमृत-तुल्य पोषक अंश)',
    analogyEn: 'A naturally fertile oasis degree in the zodiac that heals and nourishes any planet placed inside it.',
    analogyHi: 'राशि चक्र का अत्यंत शुभ और पोषक अंश जो ग्रह की कमज़ोरी को भी शांत कर देता है।',
    impactEn: 'Adds quiet grace, recovery power, and hidden protection in tough periods.',
    impactHi: 'कठिन समय में भी अदृश्य सुरक्षा, सुधार और शुभ परिणाम दिलाता है।',
  },
};

interface JyotishTermTooltipProps {
  term: JyotishTermKey;
  children: React.ReactNode;
  chartContextEn?: string;
  chartContextHi?: string;
  className?: string;
}

export const JyotishTermTooltip: React.FC<JyotishTermTooltipProps> = ({
  term,
  children,
  chartContextEn,
  chartContextHi,
  className = '',
}) => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const def = JYOTISH_TERM_DICTIONARY[term];
  const chartContext = isEn ? chartContextEn : chartContextHi;

  return (
    <span ref={wrapperRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className={`inline-flex items-center gap-0.5 underline decoration-dotted decoration-light-primary/60 dark:decoration-dark-primary/60 underline-offset-4 hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer ${className}`}
      >
        <span>{children}</span>
        <span
          className="material-symbols-outlined text-[13px] opacity-70 shrink-0"
          aria-hidden="true"
        >
          help
        </span>
      </button>

      {open && (
        <span
          role="dialog"
          aria-label={isEn ? def.titleEn : def.titleHi}
          className="absolute left-0 top-full mt-2 z-50 w-72 sm:w-80 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high p-3 shadow-lg text-left font-body font-normal normal-case tracking-normal whitespace-normal"
        >
          <span className="flex items-start justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-1.5 mb-2">
            <span className="font-title text-label-md font-semibold text-light-primary dark:text-dark-primary">
              {isEn ? def.titleEn : def.titleHi}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isEn ? 'Close explanation' : 'बंद करें'}
              className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
            </button>
          </span>

          <span className="block text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed mb-1.5">
            {isEn ? def.analogyEn : def.analogyHi}
          </span>

          <span className="block text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            <strong className="text-light-tertiary dark:text-dark-tertiary font-medium">
              {isEn ? 'Effect: ' : 'प्रभाव: '}
            </strong>
            {isEn ? def.impactEn : def.impactHi}
          </span>

          {chartContext && (
            <span className="block mt-2 pt-1.5 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-[12px] text-light-secondary dark:text-dark-secondary leading-relaxed">
              <strong className="font-medium">
                {isEn ? 'In your chart: ' : 'आपकी कुंडली में: '}
              </strong>
              {chartContext}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
