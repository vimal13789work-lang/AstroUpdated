import { isHidden } from '../data/unverifiedFeatures';
import { HORA_WORKS } from './horaWorks';
import { cityAtLocal, cityAtUtc } from './cityTime';
import { attachMomentPlain, attachPanchangPlain, type PlainReading, withPlain } from './plainReading';
import { CityLocation } from '../data/indianCities';
import { OBSERVANCE_RULE, lunarObservances, type LunarObservance, type ObservanceDay } from './observance';
import {
  type PanchangMonthSystem,
  getPanchangRuleset,
} from './jyotishCore';
import {
  calculateHighPrecisionMoonRiseSet,
  calculateHighPrecisionSunTimes,
  getMoonApparentTropical,
  getSunApparentTropical,
  getTrueLahiriAyanamsa,
} from './highPrecisionEphemeris';

export type QualityLevel = 'ati-shubh' | 'shubh' | 'samanya' | 'ashubh';

export type ActivityCategory =
  | 'all'
  | 'yatra'
  | 'vyapar'
  | 'puja'
  | 'vahan'
  | 'vidya'
  | 'manglik';

export interface TimeWindow {
  id: string;
  nameHi: string;
  subtitleHi: string;
  startMinutes: number; // minutes from 00:00 of selected local date (may exceed 1440 for next day pre-sunrise)
  endMinutes: number;
  quality: QualityLevel;
  qualityLabelHi: string;
  rulingPlanetHi?: string;
  planetKey?: 'sun' | 'moon' | 'mars' | 'mercury' | 'jupiter' | 'venus' | 'saturn';
  planetSymbol?: string;
  elementHi?: string;
  avoidForHi?: string;
  horaNumber?: number;
  isDayHora?: boolean;
  descriptionHi: string;
  suitableForHi: string[];
  categories: ActivityCategory[];
}

export interface ActiveHoraState {
  activeHora: TimeWindow;
  nextHora: TimeWindow | null;
  remainingMinutes: number;
  progressPercent: number;
  isPreSunriseCarryover: boolean;
}

export interface PanchangLimbDetail {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  key: 'tithi' | 'vara' | 'nakshatra' | 'yoga' | 'karana';
  labelHi: string;
  nameHi: string;
  subInfoHi: string;
  endTimeMinutes: number | null;
  nextNameHi: string | null;
  deityHi: string;
  lordHi: string;
  natureHi: string;
  quality: QualityLevel;
  qualityLabelHi: string;
  guidanceHi: string;
}

export interface PanchangData {
  date: Date;
  dateStrHi: string;
  weekdayHi: string;
  weekdayIndex: number; // 0=Sun..6=Sat
  city: CityLocation;

  // Solar & Lunar Timings (minutes from local midnight)
  sunriseMinutes: number;
  sunsetMinutes: number;
  nextSunriseMinutes: number;
  solarNoonMinutes: number;
  dayDurationMinutes: number;
  nightDurationMinutes: number;
  moonriseMinutes: number | null;
  moonsetMinutes: number | null;

  // Astronomical Longitudes (Nirayana / Sidereal degrees)
  sunLongitude: number;
  moonLongitude: number;
  ayanamsa: number;
  moonIllumination: number; // 0..100
  moonPhaseAngle: number; // 0..360 (0=Amavasya, 180=Purnima)

  // Hindu Calendar Metadata
  vikramSamvat: number;
  shakaSamvat: number;
  purnimantaMonthHi: string;
  amantaMonthHi: string;
  primaryMonthHi?: string;
  monthSystemUsed?: PanchangMonthSystem;
  elevationMeters?: number;
  pakshaHi: string;
  isShuklaPaksha: boolean;
  tithiNumber: number; // 1..30
  rituHi: string;
  ayanaHi: string;
  suryaRashiHi: string;
  chandraRashiHi: string;
  dishaShoolHi: string;
  dishaShoolRemedyHi: string;
  chandraNivasHi: string;
  agniVaasHi: string;
  specialNoteHi: string | null;

  // 5 Limbs (Panchang)
  limbs: PanchangLimbDetail[];
  karanaSecondHi: string;
  karanaSecondEndMinutes: number | null;

  // Complete Day Muhurat, Ashubh Kaal, Choghadiya, Hora
  shubhMuhurats: TimeWindow[];
  ashubhKaals: TimeWindow[];
  dayChoghadiya: TimeWindow[];
  nightChoghadiya: TimeWindow[];
  /** ग्रंथ न मिलने से ऊपर की दोनों सूचियाँ खाली रहती हैं; यह सिर्फ़ सेटिंग के पॉपअप के लिए है */
  unverifiedChoghadiya: { day: TimeWindow[]; night: TimeWindow[] };
  unverifiedAmrit: TimeWindow;
  dayHoras: TimeWindow[];
  nightHoras: TimeWindow[];
}

export interface MomentInspection {
  /** आम भाषा में मतलब — इसी इंजन के नतीजे से बनता है (plainReading.ts) */
  plain?: PlainReading;
  minuteOfDay: number;
  isDaytime: boolean;
  sunProgress: number; // 0 at sunrise, 0.5 at solar noon, 1 at sunset; <0 or >1 at night
  activeShubh: TimeWindow[];
  activeAshubh: TimeWindow[];
  activeChoghadiya: TimeWindow | null;
  activeHora: TimeWindow | null;
  overallQuality: QualityLevel;
  overallLabelHi: string;
  summaryHi: string;
}

export interface CalendarDayCell {
  date: Date;
  dayNum: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  tithiShortHi: string;
  pakshaShortHi: string;
  isShukla: boolean;
  specialTagHi: string | null;
}

// ============================================================================
// HINDI ASTRONOMICAL CONSTANTS & VEDIC TABLES
// ============================================================================

export const HINDI_MONTHS_GREGORIAN = [
  'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
  'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर',
];

export const HINDI_WEEKDAYS = [
  'रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार',
];

export const HINDI_WEEKDAYS_SHORT = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

export const ACTIVITY_FILTERS: { id: ActivityCategory; labelHi: string }[] = [
  { id: 'all', labelHi: 'सभी शुभ मुहूर्त' },
  { id: 'puja', labelHi: 'पूजा व साधना' },
  { id: 'vyapar', labelHi: 'व्यापार व धन' },
  { id: 'yatra', labelHi: 'यात्रा प्रस्थान' },
  { id: 'vahan', labelHi: 'वाहन व संपत्ति' },
  { id: 'vidya', labelHi: 'शिक्षा व विद्या' },
  { id: 'manglik', labelHi: 'मांगलिक कार्य' },
];

const VARA_META = [
  { lord: 'सूर्य देव', deity: 'भगवान सूर्य', nature: 'स्थिर एवं तेजस्वी', dishaShool: 'पश्चिम दिशा', remedy: 'दलिया या घी खाकर प्रस्थान करें', guidance: 'सरकारी कार्य, औषधि निर्माण, स्वर्ण क्रय एवं सूर्य उपासना हेतु श्रेष्ठ वार।' },
  { lord: 'चन्द्र देव', deity: 'भगवान शिव', nature: 'चर एवं सौम्य', dishaShool: 'पूर्व दिशा', remedy: 'दर्पण देखकर या दूध पीकर प्रस्थान करें', guidance: 'कृषि, जल संबंधी कार्य, वस्त्र क्रय, यात्रा एवं शांति कर्म हेतु शुभ वार।' },
  { lord: 'मंगल देव', deity: 'श्री हनुमान जी', nature: 'उग्र एवं पराक्रमी', dishaShool: 'उत्तर दिशा', remedy: 'गुड़ खाकर प्रस्थान करें', guidance: 'भूमि, भवन, साहसपूर्ण कार्य, वाद-विवाद समाधान एवं शक्ति उपासना हेतु उपयुक्त।' },
  { lord: 'बुध देव', deity: 'भगवान गणेश एवं विष्णु', nature: 'मिश्र एवं बौद्धिक', dishaShool: 'उत्तर दिशा', remedy: 'धनिया या तिल खाकर प्रस्थान करें', guidance: 'व्यापार आरंभ, लेखा-जोखा, विद्याध्ययन, संवाद एवं कला कार्यों हेतु उत्तम।' },
  { lord: 'बृहस्पति देव', deity: 'भगवान विष्णु', nature: 'क्षिप्र एवं सर्वाधिक शुभ', dishaShool: 'दक्षिण दिशा', remedy: 'दही या जीरा खाकर प्रस्थान करें', guidance: 'मांगलिक संस्कार, शिक्षा आरंभ, धार्मिक अनुष्ठान, निवेश एवं नवीन कार्य हेतु अत्यंत शुभ।' },
  { lord: 'शुक्र देव', deity: 'माँ लक्ष्मी एवं दुर्गा', nature: 'मृदु एवं कलात्मक', dishaShool: 'पश्चिम दिशा', remedy: 'जौ या दही खाकर प्रस्थान करें', guidance: 'आभूषण, वाहन क्रय, गृह सज्जा, संगीत, कला एवं सामाजिक उत्सव हेतु शुभ वार।' },
  { lord: 'शनि देव', deity: 'श्री भैरव एवं हनुमान जी', nature: 'दारुण एवं स्थायी', dishaShool: 'पूर्व दिशा', remedy: 'अदरक या उड़द का सेवन कर प्रस्थान करें', guidance: 'गृह निर्माण, यंत्र-मशीनरी स्थापना, लोहा एवं दीर्घकालिक स्थिर कार्यों हेतु अनुकूल।' },
];

const TITHI_NAMES_15 = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
];

const TITHI_META: { deity: string; group: string; quality: QualityLevel; guidance: string }[] = [
  { deity: 'अग्नि देव', group: 'नन्दा तिथि', quality: 'samanya', guidance: 'गृह प्रवेश, नवीन योजना, धार्मिक संकल्प व उत्सव हेतु अनुकूल (शुक्ल प्रतिपदा में सावधानी अपेक्षित)।' },
  { deity: 'ब्रह्मा जी', group: 'भद्रा तिथि', quality: 'shubh', guidance: 'यात्रा, नींव पूजन, वाहन क्रय, विवाह व दीर्घकालिक कार्यों हेतु अत्यंत शुभ।' },
  { deity: 'माँ गौरी', group: 'जया तिथि', quality: 'ati-shubh', guidance: 'अन्नप्राशन, संगीत, शिल्प, कला, व्यापार आरंभ एवं मांगलिक कार्यों हेतु श्रेष्ठ।' },
  { deity: 'भगवान गणेश', group: 'रिक्ता तिथि', quality: 'ashubh', guidance: 'विघ्नहर्ता गणेश पूजन व शत्रु शमन हेतु उत्तम; नवीन मांगलिक आरंभ टालना श्रेयस्कर।' },
  { deity: 'नाग देव', group: 'पूर्णा तिथि', quality: 'ati-shubh', guidance: 'विद्या आरंभ, औषधि सेवन, नवीन व्यवसाय, संस्कार व आध्यात्मिक उन्नति हेतु श्रेष्ठ।' },
  { deity: 'स्वामी कार्तिकेय', group: 'नन्दा तिथि', quality: 'shubh', guidance: 'गृह निर्माण, वस्त्र-आभूषण क्रय, मित्र मिलन व सरकारी कार्यों हेतु शुभ।' },
  { deity: 'सूर्य देव', group: 'भद्रा तिथि', quality: 'shubh', guidance: 'यात्रा, वाहन क्रय, संगीत, गृह प्रवेश एवं राजकीय कार्यों हेतु अत्यंत शुभ।' },
  { deity: 'भगवान शिव', group: 'जया तिथि', quality: 'samanya', guidance: 'शक्ति साधना, कला, शिल्प, वस्त्र निर्माण व रक्षा संबंधी कार्यों हेतु अनुकूल।' },
  { deity: 'माँ दुर्गा', group: 'रिक्ता तिथि', quality: 'ashubh', guidance: 'माँ दुर्गा उपासना व साधना हेतु उत्तम; सामान्यतः नवीन मांगलिक अनुबंध से बचें।' },
  { deity: 'धर्मराज / यम', group: 'पूर्णा तिथि', quality: 'ati-shubh', guidance: 'गृह प्रवेश, यात्रा, विवाह, राजकीय कार्य एवं सर्वार्थ सिद्धि हेतु अत्यंत शुभ।' },
  { deity: 'विश्वेदेवा / विष्णु', group: 'नन्दा तिथि', quality: 'ati-shubh', guidance: 'व्रत, भगवान विष्णु आराधना, दान-पुण्य, उपवास व मांगलिक कार्यों हेतु पावन तिथि।' },
  { deity: 'भगवान विष्णु', group: 'भद्रा तिथि', quality: 'shubh', guidance: 'धार्मिक अनुष्ठान, पारण, विवाह, गृह कार्य व स्थिर संपत्ति क्रय हेतु शुभ।' },
  { deity: 'कामदेव / प्रदोष शिव', group: 'जया तिथि', quality: 'ati-shubh', guidance: 'प्रदोष व्रत, शिव आराधना, यात्रा, वस्त्र-आभूषण एवं नवीन संबंध हेतु उत्तम।' },
  { deity: 'भगवान शिव', group: 'रिक्ता तिथि', quality: 'ashubh', guidance: 'रुद्राभिषेक, मंत्र साधना व तांत्रिक कर्म हेतु श्रेष्ठ; मांगलिक आरंभ वर्जित।' },
  { deity: 'चन्द्र देव', group: 'पूर्णा तिथि', quality: 'ati-shubh', guidance: 'सत्यनारायण कथा, स्नान-दान, यज्ञ, ध्यान एवं सर्वशुभ कार्यों हेतु सर्वोत्तम।' },
];

const AMAVASYA_META = {
  deity: 'पितृ देव',
  group: 'पूर्णा (दर्श) तिथि',
  quality: 'samanya' as QualityLevel,
  guidance: 'पितृ तर्पण, श्राद्ध, दान-पुण्य, पवित्र स्नान व आध्यात्मिक चिंतन हेतु विशेष; नवीन मांगलिक कार्य वर्जित।',
};

const NAKSHATRA_DATA: {
  name: string;
  lord: string;
  deity: string;
  nature: string;
  quality: QualityLevel;
  amritGhatiStart: number; // traditional start in Ghatis from Nakshatra start (out of 60)
  guidance: string;
}[] = [
  { name: 'अश्विनी', lord: 'केतु', deity: 'अश्विनी कुमार', nature: 'क्षिप्र (लघु)', quality: 'ati-shubh', amritGhatiStart: 42, guidance: 'औषधि ग्रहण, यात्रा, वाहन क्रय, शिक्षा आरंभ एवं व्यापार हेतु अत्यंत शुभ।' },
  { name: 'भरणी', lord: 'शुक्र', deity: 'यम देव', nature: 'उग्र (क्रूर)', quality: 'samanya', amritGhatiStart: 48, guidance: 'कृषि कार्य, अग्नि कर्म एवं साहसिक निर्णयों हेतु उपयुक्त; कोमल मांगलिक कार्य टालें।' },
  { name: 'कृत्तिका', lord: 'सूर्य', deity: 'अग्नि देव', nature: 'मिश्र (साधारण)', quality: 'samanya', amritGhatiStart: 54, guidance: 'अग्निहोत्र, धातु कर्म, वाद-विवाद एवं प्रशासनिक कार्यों हेतु अनुकूल।' },
  { name: 'रोहिणी', lord: 'चन्द्र', deity: 'ब्रह्मा जी', nature: 'ध्रुव (स्थिर)', quality: 'ati-shubh', amritGhatiStart: 52, guidance: 'विवाह, गृह प्रवेश, भूमि पूजन, वृक्षारोपण एवं स्थायी निवेश हेतु सर्वोत्तम।' },
  { name: 'मृगशिरा', lord: 'मंगल', deity: 'सोम (चन्द्र)', nature: 'मृदु (मैत्र)', quality: 'ati-shubh', amritGhatiStart: 38, guidance: 'यात्रा, संगीत, वस्त्र-आभूषण क्रय, मित्रता एवं मांगलिक संस्कार हेतु शुभ।' },
  { name: 'आर्द्रा', lord: 'राहु', deity: 'रुद्र (शिव)', nature: 'तीक्ष्ण (दारुण)', quality: 'ashubh', amritGhatiStart: 35, guidance: 'शिव आराधना, शोध एवं गूढ़ ज्ञान हेतु उपयुक्त; नवीन मांगलिक कार्य से बचें।' },
  { name: 'पुनर्वसु', lord: 'बृहस्पति', deity: 'अदिति', nature: 'चर (चल)', quality: 'ati-shubh', amritGhatiStart: 54, guidance: 'गृह प्रवेश, वाहन क्रय, यात्रा, पूजा-पाठ एवं व्यापार आरंभ हेतु अत्यंत शुभ।' },
  { name: 'पुष्य', lord: 'शनि', deity: 'बृहस्पति देव', nature: 'क्षिप्र (सर्वश्रेष्ठ)', quality: 'ati-shubh', amritGhatiStart: 44, guidance: 'नक्षत्रों का राजा — स्वर्ण क्रय, व्यापार, शिक्षा, निवेश व लगभग सभी शुभ कार्यों हेतु श्रेष्ठ।' },
  { name: 'आश्लेषा', lord: 'बुध', deity: 'सर्प देव', nature: 'तीक्ष्ण (दारुण)', quality: 'ashubh', amritGhatiStart: 56, guidance: 'मंत्र साधना व गूढ़ चिंतन हेतु अनुकूल; धन उधार व मांगलिक कार्य टालें।' },
  { name: 'मघा', lord: 'केतु', deity: 'पितृ गण', nature: 'उग्र (क्रूर)', quality: 'samanya', amritGhatiStart: 54, guidance: 'पितृ कार्य, राजकीय सम्मान, कृषि एवं वैदिक अनुष्ठान हेतु अनुकूल।' },
  { name: 'पूर्वा फाल्गुनी', lord: 'शुक्र', deity: 'भग देव', nature: 'उग्र', quality: 'samanya', amritGhatiStart: 44, guidance: 'कला, मनोरंजन, वस्त्र सज्जा एवं रचनात्मक कार्यों हेतु उपयोगी।' },
  { name: 'उत्तरा फाल्गुनी', lord: 'सूर्य', deity: 'अर्यमा', nature: 'ध्रुव (स्थिर)', quality: 'ati-shubh', amritGhatiStart: 42, guidance: 'विवाह, गृह प्रवेश, पदभार ग्रहण एवं दीर्घकालिक अनुबंध हेतु अत्यंत शुभ।' },
  { name: 'हस्त', lord: 'चन्द्र', deity: 'सविता (सूर्य)', nature: 'क्षिप्र (लघु)', quality: 'ati-shubh', amritGhatiStart: 45, guidance: 'व्यापार, हस्तशिल्प, वाहन क्रय, विद्या आरंभ एवं यात्रा हेतु सर्वोत्तम।' },
  { name: 'चित्रा', lord: 'मंगल', deity: 'त्वष्टा (विश्वकर्मा)', nature: 'मृदु (मैत्र)', quality: 'shubh', amritGhatiStart: 44, guidance: 'वास्तुकला, आभूषण निर्माण, गृह सज्जा एवं नवीन वस्त्र धारण हेतु शुभ।' },
  { name: 'स्वाति', lord: 'राहु', deity: 'वायु देव', nature: 'चर (चल)', quality: 'ati-shubh', amritGhatiStart: 38, guidance: 'व्यापार विस्तार, यात्रा, वाहन क्रय, शिक्षा व संगीत हेतु अत्यंत शुभ।' },
  { name: 'विशाखा', lord: 'बृहस्पति', deity: 'इन्द्राग्नि', nature: 'मिश्र', quality: 'samanya', amritGhatiStart: 38, guidance: 'संकल्प सिद्धि, कृषि, आभूषण व यज्ञादि कार्यों हेतु मध्यम शुभ।' },
  { name: 'अनुराधा', lord: 'शनि', deity: 'मित्र देव', nature: 'मृदु (मैत्र)', quality: 'ati-shubh', amritGhatiStart: 34, guidance: 'यात्रा, गृह प्रवेश, मित्र संधि, व्यापार एवं आध्यात्मिक साधना हेतु श्रेष्ठ।' },
  { name: 'ज्येष्ठा', lord: 'बुध', deity: 'इन्द्र देव', nature: 'तीक्ष्ण', quality: 'ashubh', amritGhatiStart: 38, guidance: 'प्रशासनिक नियंत्रण एवं रक्षा कार्यों हेतु अनुकूल; विवाह व शुभ आरंभ से बचें।' },
  { name: 'मूल', lord: 'केतु', deity: 'निर्ऋति', nature: 'तीक्ष्ण', quality: 'ashubh', amritGhatiStart: 44, guidance: 'बागवानी, औषधि संग्रह एवं आध्यात्मिक त्याग हेतु उपयुक्त; सामान्य शुभ कार्य टालें।' },
  { name: 'पूर्वाषाढ़ा', lord: 'शुक्र', deity: 'जल देव (आपः)', nature: 'उग्र', quality: 'samanya', amritGhatiStart: 48, guidance: 'जलाशय निर्माण, कला एवं साहसिक कार्यों हेतु अनुकूल।' },
  { name: 'उत्तराषाढ़ा', lord: 'सूर्य', deity: 'विश्वेदेवा', nature: 'ध्रुव (स्थिर)', quality: 'ati-shubh', amritGhatiStart: 44, guidance: 'गृह प्रवेश, राज्याभिषेक, विवाह, नींव पूजन एवं स्थायी समृद्धि हेतु सर्वोत्तम।' },
  { name: 'श्रवण', lord: 'चन्द्र', deity: 'भगवान विष्णु', nature: 'चर (चल)', quality: 'ati-shubh', amritGhatiStart: 34, guidance: 'विद्या आरंभ, यात्रा, गृह प्रवेश, वाहन क्रय एवं मंत्र दीक्षा हेतु अत्यंत शुभ।' },
  { name: 'धनिष्ठा', lord: 'मंगल', deity: 'अष्ट वसु', nature: 'चर (चल)', quality: 'shubh', amritGhatiStart: 34, guidance: 'संगीत, नृत्य, वाहन क्रय, यात्रा एवं धार्मिक उत्सव हेतु शुभ।' },
  { name: 'शतभिषा', lord: 'राहु', deity: 'वरुण देव', nature: 'चर (चल)', quality: 'shubh', amritGhatiStart: 42, guidance: 'चिकित्सा, औषधि सेवन, वाहन क्रय एवं शोध कार्यों हेतु शुभ।' },
  { name: 'पूर्व भाद्रपद', lord: 'बृहस्पति', deity: 'अज एकपाद', nature: 'उग्र', quality: 'samanya', amritGhatiStart: 40, guidance: 'आध्यात्मिक साधना व कृषि कार्यों हेतु अनुकूल; सामान्य मांगलिक कार्य टालें।' },
  { name: 'उत्तर भाद्रपद', lord: 'शनि', deity: 'अहिर्बुध्न्य', nature: 'ध्रुव (स्थिर)', quality: 'ati-shubh', amritGhatiStart: 48, guidance: 'गृह प्रवेश, विवाह, दान-पुण्य एवं दीर्घकालिक कल्याणकारी कार्यों हेतु श्रेष्ठ।' },
  { name: 'रेवती', lord: 'बुध', deity: 'पूषा देव', nature: 'मृदु (मैत्र)', quality: 'ati-shubh', amritGhatiStart: 54, guidance: 'यात्रा, विवाह, व्यापार आरंभ, वाहन क्रय एवं सर्वशुभ कार्यों हेतु सर्वोत्तम।' },
];

const YOGA_DATA: { name: string; quality: QualityLevel; guidance: string }[] = [
  { name: 'विष्कम्भ', quality: 'ashubh', guidance: 'प्रथम 3 घटी त्याग कर शेष समय सामान्य कार्यों हेतु प्रयोग करें।' },
  { name: 'प्रीति', quality: 'ati-shubh', guidance: 'प्रेम, सौहार्द, विवाह एवं नवीन संबंध आरंभ हेतु अत्यंत शुभ योग।' },
  { name: 'आयुष्मान', quality: 'ati-shubh', guidance: 'दीर्घायु, स्वास्थ्य लाभ, औषधि एवं मांगलिक संस्कार हेतु श्रेष्ठ योग।' },
  { name: 'सौभाग्य', quality: 'ati-shubh', guidance: 'मंगलकारी योग — विवाह, गृह प्रवेश व समृद्धि के कार्यों हेतु सर्वोत्तम।' },
  { name: 'शोभन', quality: 'shubh', guidance: 'यात्रा, वस्त्र-आभूषण एवं कलात्मक कार्यों में सफलता देने वाला शुभ योग।' },
  { name: 'अतिगण्ड', quality: 'ashubh', guidance: 'प्रारंभिक भाग में विघ्न संभव; सावधानीपूर्वक नित्य कर्म करें।' },
  { name: 'सुकर्मा', quality: 'ati-shubh', guidance: 'धर्म, दान, नवीन उद्यम व पुण्य कार्यों में निश्चित सफलतादायक योग।' },
  { name: 'धृति', quality: 'shubh', guidance: 'धैर्य, स्थिरता, गृह निर्माण व दीर्घकालिक योजनाओं हेतु अत्यंत शुभ।' },
  { name: 'शूल', quality: 'ashubh', guidance: 'नवीन यात्रा व बड़े निवेश से बचें; शिव आराधना से शांति प्राप्त होती है।' },
  { name: 'गण्ड', quality: 'ashubh', guidance: 'नवीन मांगलिक कार्य टालें; नियमित दिनचर्या व ध्यान हेतु उपयुक्त।' },
  { name: 'वृद्धि', quality: 'ati-shubh', guidance: 'धन, व्यापार, निवेश एवं उन्नति के कार्यों में निरंतर वृद्धि करने वाला योग।' },
  { name: 'ध्रुव', quality: 'ati-shubh', guidance: 'स्थिर संपत्ति, भवन, वाहन एवं स्थायी कार्यों हेतु अत्यंत शुभ योग।' },
  { name: 'व्याघात', quality: 'ashubh', guidance: 'कार्य में बाधा की आशंका; महत्वपूर्ण निर्णय स्थगित करना उत्तम।' },
  { name: 'हर्षण', quality: 'shubh', guidance: 'उत्सव, आनंद, मंगल कार्य एवं शुभ समाचार हेतु श्रेष्ठ योग।' },
  { name: 'वज्र', quality: 'samanya', guidance: 'प्रारंभिक 3 घटी छोड़कर दृढ़ निश्चय व साहसिक कार्यों हेतु अनुकूल।' },
  { name: 'सिद्धि', quality: 'ati-shubh', guidance: 'संकल्प सिद्धि, विद्या आरंभ, मंत्र जाप एवं नवीन व्यवसाय हेतु सर्वोत्तम।' },
  { name: 'व्यतीपात', quality: 'ashubh', guidance: 'मांगलिक कार्य वर्जित; दान-पुण्य व प्रभु स्मरण हेतु उपयुक्त।' },
  { name: 'वरीयान', quality: 'shubh', guidance: 'सुख-समृद्धि, शांति एवं पारिवारिक मंगल कार्यों हेतु शुभ योग।' },
  { name: 'परिघ', quality: 'ashubh', guidance: 'पूर्वार्ध में शुभ कार्य न करें; शत्रु विजय व सुरक्षा कार्यों हेतु उपयुक्त।' },
  { name: 'शिव', quality: 'ati-shubh', guidance: 'कल्याणकारी योग — पूजा-पाठ, विवाह, यात्रा व सभी शुभ कार्यों हेतु श्रेष्ठ।' },
  { name: 'सिद्ध', quality: 'ati-shubh', guidance: 'कार्य सिद्धि, कौशल विकास, परीक्षा व नवीन आरंभ हेतु अत्यंत शुभ।' },
  { name: 'साध्य', quality: 'shubh', guidance: 'साधना, लक्ष्य प्राप्ति एवं योजनाबद्ध कार्यों की सफलता हेतु उत्तम।' },
  { name: 'शुभ', quality: 'ati-shubh', guidance: 'नाम के अनुरूप सर्वशुभ — प्रत्येक मांगलिक एवं धार्मिक कार्य हेतु श्रेष्ठ।' },
  { name: 'शुक्ल', quality: 'shubh', guidance: 'विद्या, कला, संगीत, धर्म व सात्विक कार्यों हेतु शुभ योग।' },
  { name: 'ब्रह्म', quality: 'ati-shubh', guidance: 'ज्ञान, वेद अध्ययन, यज्ञ, व्यापार एवं मांगलिक कार्यों हेतु उत्तम।' },
  { name: 'इन्द्र', quality: 'shubh', guidance: 'राजकीय कार्य, नेतृत्व, प्रतिष्ठा व बड़े निर्णयों हेतु अत्यंत शुभ।' },
  { name: 'वैधृति', quality: 'ashubh', guidance: 'नवीन मांगलिक कार्य वर्जित; ध्यान, जप व नियमित कर्म करें।' },
];

const KARANA_META: Record<string, { lord: string; deity: string; nature: string; quality: QualityLevel; guidance: string }> = {
  'किंस्तुघ्न': { lord: 'बुध', deity: 'वायु देव', nature: 'स्थिर करण', quality: 'shubh', guidance: 'मांगलिक, धार्मिक व स्थायी कार्यों हेतु शुभ करण।' },
  'बव': { lord: 'सूर्य', deity: 'इन्द्र देव', nature: 'चर करण', quality: 'ati-shubh', guidance: 'सभी शुभ कार्य, यात्रा, व्यापार एवं स्वास्थ्य लाभ हेतु श्रेष्ठ।' },
  'बालव': { lord: 'चन्द्र', deity: 'ब्रह्मा जी', nature: 'चर करण', quality: 'ati-shubh', guidance: 'धार्मिक अनुष्ठान, शिक्षा, विवाह व नवीन आरंभ हेतु अत्यंत शुभ।' },
  'कौलव': { lord: 'मंगल', deity: 'मित्र देव', nature: 'चर करण', quality: 'shubh', guidance: 'मित्रता, साझेदारी, विवाह एवं सामाजिक कार्यों हेतु शुभ।' },
  'तैतिल': { lord: 'बुध', deity: 'सूर्य / अर्यमा', nature: 'चर करण', quality: 'shubh', guidance: 'संपत्ति क्रय, गृह निर्माण एवं धन वृद्धि के कार्यों हेतु शुभ।' },
  'गर': { lord: 'बृहस्पति', deity: 'पृथ्वी देवी', nature: 'चर करण', quality: 'shubh', guidance: 'कृषि, भूमि कार्य, गृह निर्माण एवं परिश्रम के कार्यों हेतु उत्तम।' },
  'वणिज': { lord: 'शुक्र', deity: 'माँ लक्ष्मी', nature: 'चर करण', quality: 'ati-shubh', guidance: 'व्यापार, क्रय-विक्रय, निवेश एवं आर्थिक सौदों हेतु सर्वोत्तम।' },
  'विष्टि (भद्रा)': { lord: 'शनि', deity: 'यम देव', nature: 'चर (भद्रा) करण', quality: 'ashubh', guidance: 'भद्रा काल में नवीन मांगलिक कार्य, यात्रा व गृह प्रवेश वर्जित माने जाते हैं।' },
  'शकुनि': { lord: 'राहु', deity: 'काली देवी', nature: 'स्थिर करण', quality: 'samanya', guidance: 'औषधि, उपचार व मंत्र साधना हेतु उपयुक्त; मांगलिक कार्य टालें।' },
  'चतुष्पाद': { lord: 'सूर्य', deity: 'रुद्र (शिव)', nature: 'स्थिर करण', quality: 'samanya', guidance: 'पशु-धन, पितृ कार्य व राजकीय विषयों हेतु अनुकूल।' },
  'नाग': { lord: 'केतु', deity: 'नाग देव', nature: 'स्थिर करण', quality: 'ashubh', guidance: 'सामान्यतः शुभ आरंभ टालें; नियमित कार्य व साधना करें।' },
};

const RASHI_NAMES = [
  'मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या',
  'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन',
];

const HINDU_MONTH_NAMES = [
  'चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद',
  'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन',
];

const RITU_NAMES = ['वसंत ऋतु', 'ग्रीष्म ऋतु', 'वर्षा ऋतु', 'शरद ऋतु', 'हेमंत ऋतु', 'शिशिर ऋतु'];

const CHOGHADIYA_META: Record<
  string,
  {
    quality: QualityLevel;
    qualityLabel: string;
    planet: string;
    description: string;
    suitableFor: string[];
    categories: ActivityCategory[];
  }
> = {
  'अमृत': {
    quality: 'ati-shubh',
    qualityLabel: 'अति उत्तम',
    planet: 'चन्द्र',
    description: 'सभी प्रकार के मांगलिक, धार्मिक, व्यापारिक एवं नवीन कार्यों के लिए सर्वोत्तम चौघड़िया।',
    suitableFor: ['नवीन कार्य आरंभ', 'पूजा-पाठ', 'यात्रा', 'व्यापार व निवेश', 'विवाह व संस्कार'],
    categories: ['puja', 'vyapar', 'yatra', 'vahan', 'vidya', 'manglik'],
  },
  'शुभ': {
    quality: 'ati-shubh',
    qualityLabel: 'उत्तम',
    planet: 'बृहस्पति',
    description: 'धार्मिक अनुष्ठान, विवाह, शिक्षा, गृह प्रवेश तथा शुभ संकल्पों हेतु अत्यंत कल्याणकारी समय।',
    suitableFor: ['मांगलिक कार्य', 'शिक्षा व विद्या', 'पूजा-पाठ', 'गृह कार्य', 'दान-पुण्य'],
    categories: ['puja', 'vidya', 'manglik', 'vahan'],
  },
  'लाभ': {
    quality: 'shubh',
    qualityLabel: 'शुभ',
    planet: 'बुध',
    description: 'व्यापार आरंभ, धन निवेश, लेखा-जोखा, खरीदारी एवं ज्ञानार्जन के लिए अत्यंत लाभकारी समय।',
    suitableFor: ['व्यापार व सौदे', 'निवेश व धन कार्य', 'विद्या आरंभ', 'खरीदारी'],
    categories: ['vyapar', 'vidya', 'vahan'],
  },
  'चर': {
    quality: 'samanya',
    qualityLabel: 'सामान्य (गतिशील)',
    planet: 'शुक्र',
    description: 'यात्रा प्रस्थान, वाहन संचालन, कला, वस्त्र क्रय एवं गतिशील कार्यों हेतु अनुकूल समय।',
    suitableFor: ['यात्रा प्रस्थान', 'वाहन क्रय व संचालन', 'भेंट-वार्ता'],
    categories: ['yatra', 'vahan'],
  },
  'उद्वेग': {
    quality: 'ashubh',
    qualityLabel: 'अशुभ',
    planet: 'सूर्य',
    description: 'नवीन शुभ कार्य वर्जित; केवल सरकारी या आवश्यक नियमित कार्य सावधानी से किए जा सकते हैं।',
    suitableFor: ['नियमित राजकीय कार्य (नया आरंभ टालें)'],
    categories: [],
  },
  'रोग': {
    quality: 'ashubh',
    qualityLabel: 'अशुभ',
    planet: 'मंगल',
    description: 'शुभ व मांगलिक कार्य वर्जित; शत्रु शमन, चिकित्सा परामर्श या विवाद समाधान हेतु सीमित उपयोग।',
    suitableFor: ['मांगलिक कार्य वर्जित'],
    categories: [],
  },
  'काल': {
    quality: 'ashubh',
    qualityLabel: 'अशुभ',
    planet: 'शनि',
    description: 'इस अवधि में किसी भी नवीन, मांगलिक या धन संबंधी कार्य का आरंभ नहीं करना चाहिए।',
    suitableFor: ['शुभ कार्य वर्जित'],
    categories: [],
  },
};

// Day Choghadiya order (7-item cycle): उद्वेग(0), चर(1), लाभ(2), अमृत(3), काल(4), शुभ(5), रोग(6)
const DAY_CHOGHADIYA_CYCLE = ['उद्वेग', 'चर', 'लाभ', 'अमृत', 'काल', 'शुभ', 'रोग'];
// Starting index in DAY_CHOGHADIYA_CYCLE for Sun(0)..Sat(6)
const DAY_CHOGHADIYA_START = [0, 3, 6, 2, 5, 1, 4];

// Night Choghadiya order (7-item cycle): शुभ(0), अमृत(1), चर(2), रोग(3), काल(4), लाभ(5), उद्वेग(6)
const NIGHT_CHOGHADIYA_CYCLE = ['शुभ', 'अमृत', 'चर', 'रोग', 'काल', 'लाभ', 'उद्वेग'];
// Starting index in NIGHT_CHOGHADIYA_CYCLE for Sun(0)..Sat(6)
const NIGHT_CHOGHADIYA_START = [0, 2, 4, 6, 1, 3, 5];

// Chaldean Planetary Hora order (starting from Sun=0, Ven=1, Mer=2, Moon=3, Sat=4, Jup=5, Mar=6)
export const HORA_PLANET_FILTERS: {
  key: 'all' | 'jupiter' | 'venus' | 'mercury' | 'moon' | 'sun' | 'mars' | 'saturn';
  labelHi: string;
  symbol?: string;
}[] = [
  { key: 'all', labelHi: 'सभी ग्रह' },
  { key: 'jupiter', labelHi: 'बृहस्पति', symbol: '♃' },
  { key: 'venus', labelHi: 'शुक्र', symbol: '♀' },
  { key: 'mercury', labelHi: 'बुध', symbol: '☿' },
  { key: 'moon', labelHi: 'चन्द्र', symbol: '☽' },
  { key: 'sun', labelHi: 'सूर्य', symbol: '☉' },
  { key: 'mars', labelHi: 'मंगल', symbol: '♂' },
  { key: 'saturn', labelHi: 'शनि', symbol: '♄' },
];

/** होरा के काम horaWorks.ts में हैं; शुभ और पाप ग्रह बृ.पा.हो.शा. 3.11 से */
const HORA_PLANETS = ([
  ['sun', 'सूर्य', '☉', 'अग्नि तत्व', false, ['puja', 'vahan']],
  ['venus', 'शुक्र', '♀', 'जल तत्व', true, ['vyapar', 'manglik']],
  ['mercury', 'बुध', '☿', 'पृथ्वी तत्व', true, ['vidya', 'manglik']],
  ['moon', 'चन्द्र', '☽', 'जल तत्व', true, ['yatra', 'vahan']],
  ['saturn', 'शनि', '♄', 'वायु तत्व', false, []],
  ['jupiter', 'बृहस्पति', '♃', 'आकाश तत्व', true, ['puja', 'vyapar', 'vahan', 'vidya', 'manglik']],
  ['mars', 'मंगल', '♂', 'अग्नि तत्व', false, []],
] as const).map(([key, planetHi, symbol, elementHi, good, categories]) => {
  const works = HORA_WORKS.find((w) => w.planetHi === planetHi)!;
  return {
    key,
    planetHi,
    symbol,
    name: `${planetHi} होरा`,
    elementHi,
    quality: (good ? 'shubh' : 'samanya') as QualityLevel,
    qualityLabel: good ? 'शुभ ग्रह' : 'पाप ग्रह',
    description: works.bestForHi,
    suitableFor: [...works.worksHi],
    categories: [...categories] as ActivityCategory[],
  };
});

// Weekday (0=Sun..6=Sat) -> index in HORA_PLANETS
const WEEKDAY_TO_HORA_START = [0, 3, 6, 2, 5, 1, 4];

// Rahu Kaal, Yamaganda, Gulika Kaal 1-indexed octant (out of 8 segments of Dinamana) for Sun..Sat
const RAHU_KAAL_OCTANT = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_OCTANT = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_OCTANT = [7, 6, 5, 4, 3, 2, 1];

/**
 * विषघटी: नक्षत्र को 60 घटी मानकर इतनी घटी बाद की 4 घटी (अश्विनी से रेवती)।
 * मुहूर्त चिन्तामणि 6.49-51 और वहीं कश्यप; मुहूर्त मार्तण्ड और कालप्रकाशिका में भी
 * (कालप्रकाशिका मूल में 20 और पूर्व भाद्रपद में 6 लिखती है)।
 */
export const VISHA_GHATI = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 56, 24, 20, 10, 10, 18, 16, 24, 30];

/**
 * वार दोष, सिर्फ़ दिन में: मुहूर्त चिन्तामणि 1.37 (कश्यप सहित) और मुहूर्त मार्तण्ड।
 * आज के वार से शनि, बुध या मंगल तक गिनें और दूना करें: दिन का उतनावाँ सोलहवाँ हिस्सा।
 * यमघण्ट (गुरु तक) यमगण्ड के भीतर ही पड़ता है, इसलिए अलग नहीं दिखाते।
 */
export const VARA_DOSHA_TO = [['kulika', 'कुलिक', 6], ['kalavela', 'कालवेला', 3], ['kantaka', 'कण्टक', 2]] as const;
export const varaDoshaPart = (weekday: number, to: number): number => (((to - weekday + 7) % 7) + 1) * 2;
/** दिन का आठवाँ हिस्सा; कालप्रकाशिका पाँच वारों में दूसरा हिस्सा देती है, यहाँ बाकी दोनों ग्रंथ लिए */
export const ARDHAYAMA = [4, 7, 2, 5, 8, 3, 6];

// मुहूर्त चिन्तामणि 6.54 और नारद
// Durmuhurta 1-indexed muhurtas (out of 15 segments of Dinamana) for Sun..Sat
const DURMUHURTA_SLOTS: number[][] = [
  [14],       // Sun: 14th
  [9, 12],    // Mon: 9th & 12th
  [4],        // Tue: 4th (+ night)
  [8],        // Wed: 8th
  [6, 12],    // Thu: 6th & 12th
  [4, 9],     // Fri: 4th & 9th
  [1, 2],     // Sat: 1st & 2nd
];

// ============================================================================
// MATH & ASTRONOMICAL ENGINE (NOAA SOLAR + MEEUS LUNAR + LAHIRI AYANAMSA)
// ============================================================================

const DEG2RAD = Math.PI / 180;

function mod360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

function cosD(deg: number): number {
  return Math.cos(deg * DEG2RAD);
}

function toJulianDayUTC(year: number, month: number, day: number, utcHours: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    utcHours / 24 +
    B -
    1524.5
  );
}

function localMinutesToJD(year: number, month: number, day: number, localMinutes: number, tzOffset: number): number {
  const utcHours = localMinutes / 60 - tzOffset;
  return toJulianDayUTC(year, month, day, utcHours);
}

/**
 * High-precision True Lahiri (Chitrapaksha) Ayanamsa with full 77-term IAU 2000B Nutation (Δψ)
 * powered by NASA VSOP87 / astronomy-engine.
 */
function getLahiriAyanamsa(jd: number): number {
  return getTrueLahiriAyanamsa(jd);
}

function getSiderealLongitudes(
  jd: number,
  observer?: { lat: number; lon: number; elevationMeters?: number }
): {
  sunTrop: number;
  moonTrop: number;
  sunSid: number;
  moonSid: number;
  ayanamsa: number;
} {
  const sunTrop = getSunApparentTropical(jd).lon;
  const moonTrop = getMoonApparentTropical(jd, observer).lon;
  const ayanamsa = getLahiriAyanamsa(jd);
  return {
    sunTrop,
    moonTrop,
    sunSid: mod360(sunTrop - ayanamsa),
    moonSid: mod360(moonTrop - ayanamsa),
    ayanamsa,
  };
}

function calculateSunTimes(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number
): { sunriseMin: number; sunsetMin: number; solarNoonMin: number } {
  return calculateHighPrecisionSunTimes(year, month, day, lat, lon, tzOffset);
}

function calculateMoonRiseSet(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number
): { moonriseMin: number | null; moonsetMin: number | null } {
  return calculateHighPrecisionMoonRiseSet(year, month, day, lat, lon, tzOffset);
}

function findTransitionMinutes(
  year: number,
  month: number,
  day: number,
  tzOffset: number,
  startMinutes: number,
  getIndex: (jd: number) => number,
  maxAheadMinutes = 2400
): { endMinutes: number | null; nextIndex: number } {
  const startJd = localMinutesToJD(year, month, day, startMinutes, tzOffset);
  const startIdx = getIndex(startJd);
  const step = 30;

  for (let offset = step; offset <= maxAheadMinutes; offset += step) {
    const m = startMinutes + offset;
    const idx = getIndex(localMinutesToJD(year, month, day, m, tzOffset));
    if (idx !== startIdx) {
      let lo = m - step;
      let hi = m;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        const midIdx = getIndex(localMinutesToJD(year, month, day, mid, tzOffset));
        if (midIdx === startIdx) lo = mid;
        else hi = mid;
      }
      return { endMinutes: Math.round((lo + hi) / 2), nextIndex: idx };
    }
  }
  return { endMinutes: null, nextIndex: startIdx };
}

function getTithiIndex(jd: number): number {
  const { sunTrop, moonTrop } = getSiderealLongitudes(jd);
  const diff = mod360(moonTrop - sunTrop);
  return Math.floor(diff / 12); // 0..29
}

function getNakshatraIndex(jd: number): number {
  const { moonSid } = getSiderealLongitudes(jd);
  return Math.floor(moonSid / (360 / 27)) % 27; // 0..26
}

function getNakshatraPada(jd: number): number {
  const { moonSid } = getSiderealLongitudes(jd);
  const withinNak = moonSid % (360 / 27);
  return Math.floor(withinNak / (360 / 108)) + 1; // 1..4
}

function getYogaIndex(jd: number): number {
  const { sunSid, moonSid } = getSiderealLongitudes(jd);
  const sum = mod360(sunSid + moonSid);
  return Math.floor(sum / (360 / 27)) % 27; // 0..26
}

function getKaranaHalfTithiIndex(jd: number): number {
  const { sunTrop, moonTrop } = getSiderealLongitudes(jd);
  const diff = mod360(moonTrop - sunTrop);
  return Math.floor(diff / 6); // 0..59
}

function getKaranaNameFromHalfTithi(halfIdx: number): string {
  // 0 -> किंस्तुघ्न
  // 1..56 -> cycling बव, बालव, कौलव, तैतिल, गर, वणिज, विष्टि (भद्रा)
  // 57 -> शकुनि, 58 -> चतुष्पाद, 59 -> नाग
  if (halfIdx === 0) return 'किंस्तुघ्न';
  if (halfIdx === 57) return 'शकुनि';
  if (halfIdx === 58) return 'चतुष्पाद';
  if (halfIdx === 59) return 'नाग';
  const movable = ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)'];
  return movable[(halfIdx - 1) % 7];
}

function getTithiDisplay(tithiIdx0: number): {
  name: string;
  paksha: string;
  isShukla: boolean;
  meta: { deity: string; group: string; quality: QualityLevel; guidance: string };
} {
  const isShukla = tithiIdx0 < 15;
  const paksha = isShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  if (tithiIdx0 === 14) {
    return { name: 'पूर्णिमा', paksha, isShukla: true, meta: TITHI_META[14] };
  }
  if (tithiIdx0 === 29) {
    return { name: 'अमावस्या', paksha, isShukla: false, meta: AMAVASYA_META };
  }
  const idx15 = tithiIdx0 % 15;
  return {
    name: TITHI_NAMES_15[idx15],
    paksha,
    isShukla,
    meta: TITHI_META[idx15],
  };
}

/**
 * Finds the exact Julian Day of Amavasya (Moon - Sun tropical elongation = 0°)
 * near an initial JD estimate using Newton/angular-velocity iterations.
 */
function findExactAmavasyaJD(initialGuessJd: number): number {
  let jd = initialGuessJd;
  const synodicSpeedDegPerDay = 360 / 29.530588853; // ~12.19075 deg/day
  for (let i = 0; i < 6; i++) {
    const { sunTrop, moonTrop } = getSiderealLongitudes(jd);
    let diff = mod360(moonTrop - sunTrop);
    if (diff > 180) diff -= 360;
    if (Math.abs(diff) < 0.002) break;
    jd -= diff / synodicSpeedDegPerDay;
  }
  return jd;
}

function findPrevTransitionMinutes(
  year: number,
  month: number,
  day: number,
  tzOffset: number,
  startMinutes: number,
  getIndex: (jd: number) => number,
  maxBackMinutes = 2400
): number | null {
  const startJd = localMinutesToJD(year, month, day, startMinutes, tzOffset);
  const startIdx = getIndex(startJd);
  const step = 30;

  for (let offset = step; offset <= maxBackMinutes; offset += step) {
    const m = startMinutes - offset;
    const idx = getIndex(localMinutesToJD(year, month, day, m, tzOffset));
    if (idx !== startIdx) {
      let lo = m;
      let hi = m + step;
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) / 2;
        const midIdx = getIndex(localMinutesToJD(year, month, day, mid, tzOffset));
        if (midIdx !== startIdx) lo = mid;
        else hi = mid;
      }
      return Math.round((lo + hi) / 2);
    }
  }
  return null;
}

function computeHinduMonths(
  jd: number,
  isShukla: boolean
): {
  purnimanta: string;
  amanta: string;
  amantaBaseIdx: number;
  isAdhikMaas: boolean;
} {
  // Find exact preceding Amavasya & upcoming Amavasya
  const { sunTrop, moonTrop } = getSiderealLongitudes(jd);
  const elongation = mod360(moonTrop - sunTrop);
  const approxDaysSinceAmavasya = (elongation / 360) * 29.530588853;
  let jdPrevAmavasya = findExactAmavasyaJD(jd - approxDaysSinceAmavasya);
  if (jdPrevAmavasya > jd + 0.01) {
    jdPrevAmavasya = findExactAmavasyaJD(jdPrevAmavasya - 29.530588853);
  }
  const jdNextAmavasya = findExactAmavasyaJD(jdPrevAmavasya + 29.530588853);

  const sunAtPrevNewMoon = getSiderealLongitudes(jdPrevAmavasya).sunSid;
  const sunAtNextNewMoon = getSiderealLongitudes(jdNextAmavasya).sunSid;

  const rashiPrev = Math.floor(sunAtPrevNewMoon / 30) % 12;
  const rashiNext = Math.floor(sunAtNextNewMoon / 30) % 12;

  // Adhik Maas occurs when zero solar Sankrantis fall between two New Moons
  const amantaIsAdhik = rashiPrev === rashiNext;
  const amantaBaseIdx = (rashiPrev + 1) % 12;
  const amantaName = amantaIsAdhik
    ? `अधिक ${HINDU_MONTH_NAMES[amantaBaseIdx]}`
    : HINDU_MONTH_NAMES[amantaBaseIdx];

  let purnimantaName: string;
  if (isShukla) {
    purnimantaName = amantaName;
  } else {
    // पूर्णिमान्त कृष्ण पक्ष अगले शुक्ल पक्ष के मास का नाम लेता है। अधिक मास बीच में बैठता है:
    // शुद्ध कृष्ण, अधिक शुक्ल, अधिक कृष्ण, शुद्ध शुक्ल। इसलिए "अधिक" नाम सिर्फ़ अधिक चान्द्रमास के कृष्ण पक्ष का है।
    purnimantaName = amantaIsAdhik ? amantaName : HINDU_MONTH_NAMES[(amantaBaseIdx + 1) % 12];
  }

  return {
    amanta: amantaName,
    purnimanta: purnimantaName,
    amantaBaseIdx,
    isAdhikMaas: amantaIsAdhik,
  };
}

function getQualityLabelHi(q: QualityLevel): string {
  switch (q) {
    case 'ati-shubh':
      return 'अति शुभ';
    case 'shubh':
      return 'शुभ';
    case 'samanya':
      return 'सामान्य';
    case 'ashubh':
      return 'अशुभ';
  }
}

// ============================================================================
// FORMATTING HELPERS (100% HINDI, TABULAR READABLE)
// ============================================================================

export function formatTimeHi(minutesFromMidnight: number | null, showPeriod = true): string {
  if (minutesFromMidnight === null || Number.isNaN(minutesFromMidnight)) return 'उपलब्ध नहीं';
  const rounded = Math.round(minutesFromMidnight);
  const isNextDay = rounded >= 1440;
  const norm = ((rounded % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const hh = String(h12).padStart(2, '0');
  const mm = String(m).padStart(2, '0');

  if (!showPeriod) return `${hh}:${mm}`;

  let period = 'प्रातः';
  if (h24 >= 0 && h24 < 4) period = 'रात्रि';
  else if (h24 >= 4 && h24 < 12) period = 'प्रातः';
  else if (h24 >= 12 && h24 < 16) period = 'अपराह्न';
  else if (h24 >= 16 && h24 < 20) period = 'सायं';
  else period = 'रात्रि';

  return `${hh}:${mm} ${period}${isNextDay ? ' (अगले दिन)' : ''}`;
}

export function formatTimeShortHi(minutesFromMidnight: number | null): string {
  if (minutesFromMidnight === null || Number.isNaN(minutesFromMidnight)) return '—';
  const rounded = Math.round(minutesFromMidnight);
  const norm = ((rounded % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const hh = String(h12).padStart(2, '0');
  const mm = String(m).padStart(2, '0');

  let period = 'प्रातः';
  if (h24 < 4) period = 'रात्रि';
  else if (h24 < 12) period = 'प्रातः';
  else if (h24 < 16) period = 'अपराह्न';
  else if (h24 < 20) period = 'सायं';
  else period = 'रात्रि';

  return `${hh}:${mm} ${period}`;
}

export function formatDurationHi(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h} घंटे ${String(m).padStart(2, '0')} मिनट`;
}

export function formatDateFullHi(date: Date): string {
  const d = date.getDate();
  const m = HINDI_MONTHS_GREGORIAN[date.getMonth()];
  const y = date.getFullYear();
  return `${d} ${m} ${y}`;
}

export function formatDegreesHi(deg: number): string {
  const norm = mod360(deg);
  const d = Math.floor(norm);
  const m = Math.floor((norm - d) * 60);
  return `${d}° ${String(m).padStart(2, '0')}'`;
}

export function formatCoordsHi(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'उ.' : 'द.';
  const lonDir = lon >= 0 ? 'पू.' : 'प.';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

export function formatLimbCountdownLabel(
  limb: PanchangLimbDetail,
  referenceMinutes: number,
  isEn = false
): string | null {
  if (limb.endTimeMinutes === null || !Number.isFinite(limb.endTimeMinutes)) {
    return null;
  }
  const diffMin = Math.round(limb.endTimeMinutes - referenceMinutes);
  if (diffMin <= 0) {
    return isEn ? 'Ended / Transitioning' : 'परिवर्तन पूर्ण';
  }
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  if (isEn) {
    return hrs > 0 ? `${hrs}h ${String(mins).padStart(2, '0')}m left` : `${mins}m left`;
  }
  return hrs > 0 ? `${hrs} घं ${String(mins).padStart(2, '0')} मि शेष` : `${mins} मि शेष`;
}

const OBSERVANCE_NOTE_HI: Record<LunarObservance, string> = {
  purnima: 'पूर्णिमा व्रत एवं पवित्र स्नान-दान पर्व',
  amavasya: 'अमावस्या — पितृ तर्पण एवं दान पर्व',
  ekadashi: 'पावन एकादशी व्रत',
  pradosh: 'प्रदोष व्रत (भगवान शिव उपासना)',
  vinayaka: 'विनायक चतुर्थी व्रत',
  sankashti: 'संकष्टी श्री गणेश चतुर्थी',
  shivaratri: 'मासिक शिवरात्रि',
};

const OBSERVANCE_TAG_HI: Record<LunarObservance, string> = {
  purnima: 'पूर्णिमा',
  amavasya: 'अमावस्या',
  ekadashi: 'एकादशी',
  pradosh: 'प्रदोष',
  vinayaka: 'विनायक चतुर्थी',
  sankashti: 'संकष्टी',
  shivaratri: 'शिवरात्रि',
};

/** काल-निर्णय के लिए एक दिन: वही मिनट-गोलाई जो PanchangData में है */
function observanceDay(cityStd: CityLocation, date: Date): ObservanceDay {
  const [y, m, d] = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
  const city = cityAtLocal(cityStd, y, m, d);
  const { sunriseMin, sunsetMin } = calculateSunTimes(y, m, d, city.lat, city.lon, city.tzOffset);
  const midnightMs = Date.UTC(y, m - 1, d) - city.tzOffset * 3600000;
  const sunrise = midnightMs + Math.round(sunriseMin) * 60000;
  let moonrise: number | null | undefined;
  return {
    midnightMs,
    sunrise,
    sunset: midnightMs + Math.round(sunsetMin) * 60000,
    nextSunrise: sunrise + 1440 * 60000,
    // चन्द्रोदय सिर्फ़ संकष्टी के लिए चाहिए, इसलिए माँगने पर ही निकलता है
    get moonriseMinutes() {
      if (moonrise === undefined) {
        const at = calculateMoonRiseSet(y, m, d, city.lat, city.lon, city.tzOffset).moonriseMin;
        moonrise = at === null ? null : Math.round(at);
      }
      return moonrise;
    },
  };
}

/** इस तारीख को कौन से व्रत; सूर्योदय की तिथि से दो आगे तक कोई व्रत-तिथि न हो तो गणना नहीं */
function observancesForDay(city: CityLocation, y: number, m: number, d: number, sunriseTithi: number): LunarObservance[] {
  if (![0, 1, 2].some((n) => OBSERVANCE_RULE[((sunriseTithi - 1 + n) % 30) + 1])) return [];
  const days = [-1, 0, 1].map((n) => observanceDay(city, new Date(y, m - 1, d + n)));
  return lunarObservances(days).get(1) ?? [];
}

/** सूर्योदय से अगले सूर्योदय तक भद्रा (विष्टि करण) के सारे टुकड़े, मिनटों में */
function findBhadraWindows(
  year: number, month: number, day: number, tzOffset: number, fromMin: number, toMin: number
): { start: number; end: number }[] {
  const windows: { start: number; end: number }[] = [];
  let at = fromMin;
  while (at < toMin) {
    const idx = getKaranaHalfTithiIndex(localMinutesToJD(year, month, day, at, tzOffset));
    const { endMinutes } = findTransitionMinutes(year, month, day, tzOffset, at, getKaranaHalfTithiIndex);
    const end = endMinutes ?? toMin;
    // खोज सीमा से 2 मिनट आगे से चलती है; लिखा समय असली सीमा का रहे
    if (getKaranaNameFromHalfTithi(idx) === 'विष्टि (भद्रा)') windows.push({ start: Math.round(at === fromMin ? at : at - 2), end });
    at = Math.max(end, at) + 2;
  }
  return windows;
}

// ============================================================================
// MAIN PANCHANG & FULL-DAY MUHURAT CALCULATOR
// ============================================================================

function calculateVedicPanchangCore(inputDate: Date, cityStd: CityLocation): PanchangData {
  const city = cityAtLocal(cityStd, inputDate.getFullYear(), inputDate.getMonth() + 1, inputDate.getDate());
  const year = inputDate.getFullYear();
  const month = inputDate.getMonth() + 1;
  const day = inputDate.getDate();
  const weekdayIndex = inputDate.getDay();

  // Solar times for today & tomorrow (for Night Choghadiya, Night Hora, Nishita Muhurat)
  const { sunriseMin, sunsetMin, solarNoonMin } = calculateSunTimes(
    year,
    month,
    day,
    city.lat,
    city.lon,
    city.tzOffset
  );

  const tomorrowDate = new Date(year, month - 1, day + 1);
  const tomorrowSun = calculateSunTimes(
    tomorrowDate.getFullYear(),
    tomorrowDate.getMonth() + 1,
    tomorrowDate.getDate(),
    city.lat,
    city.lon,
    city.tzOffset
  );
  const nextSunriseMinutes = 1440 + tomorrowSun.sunriseMin;

  const dayDurationMinutes = sunsetMin - sunriseMin;
  const nightDurationMinutes = nextSunriseMinutes - sunsetMin;

  // Moonrise & Moonset
  const { moonriseMin, moonsetMin } = calculateMoonRiseSet(
    year,
    month,
    day,
    city.lat,
    city.lon,
    city.tzOffset
  );

  // Evaluate Panchang at local Sunrise (Udaya Tithi principle)
  const ruleset = getPanchangRuleset();
  const sunriseJd = localMinutesToJD(year, month, day, sunriseMin, city.tzOffset);
  const { sunTrop, moonTrop, sunSid, moonSid, ayanamsa } = getSiderealLongitudes(sunriseJd, {
    lat: city.lat,
    lon: city.lon,
    elevationMeters: ruleset.elevationMeters,
  });

  const moonPhaseAngle = mod360(moonTrop - sunTrop);
  const moonIllumination = Math.round(((1 - cosD(moonPhaseAngle)) / 2) * 100);

  // 1. Tithi
  const tithiIdx = getTithiIndex(sunriseJd);
  const tithiDisp = getTithiDisplay(tithiIdx);
  const tithiTrans = findTransitionMinutes(year, month, day, city.tzOffset, sunriseMin, getTithiIndex);
  const nextTithiDisp = getTithiDisplay(tithiTrans.nextIndex);

  // 2. Vara
  const varaMeta = VARA_META[weekdayIndex];

  // 3. Nakshatra
  const nakIdx = getNakshatraIndex(sunriseJd);
  const nakPada = getNakshatraPada(sunriseJd);
  const nakMeta = NAKSHATRA_DATA[nakIdx];
  const nakTrans = findTransitionMinutes(year, month, day, city.tzOffset, sunriseMin, getNakshatraIndex);
  const nextNakMeta = NAKSHATRA_DATA[nakTrans.nextIndex];

  // 4. Yoga
  const yogaIdx = getYogaIndex(sunriseJd);
  const yogaMeta = YOGA_DATA[yogaIdx];
  const yogaTrans = findTransitionMinutes(year, month, day, city.tzOffset, sunriseMin, getYogaIndex);
  const nextYogaMeta = YOGA_DATA[yogaTrans.nextIndex];

  // 5. Karana (1st & 2nd)
  const karanaIdx1 = getKaranaHalfTithiIndex(sunriseJd);
  const karanaName1 = getKaranaNameFromHalfTithi(karanaIdx1);
  const karanaMeta1 = KARANA_META[karanaName1];
  const karanaTrans1 = findTransitionMinutes(
    year,
    month,
    day,
    city.tzOffset,
    sunriseMin,
    getKaranaHalfTithiIndex
  );
  const karanaName2 = getKaranaNameFromHalfTithi(karanaTrans1.nextIndex);
  const karanaTrans2 =
    karanaTrans1.endMinutes !== null
      ? findTransitionMinutes(
          year,
          month,
          day,
          city.tzOffset,
          karanaTrans1.endMinutes + 2,
          getKaranaHalfTithiIndex
        )
      : { endMinutes: null, nextIndex: karanaTrans1.nextIndex };

  // Hindu Calendar Samvat, Month, Ritu, Ayana, Rashi
  const {
    purnimanta: purnimantaMonthHi,
    amanta: amantaMonthHi,
    amantaBaseIdx,
    isAdhikMaas,
  } = computeHinduMonths(sunriseJd, tithiDisp.isShukla);
  // Vikram & Shaka Samvat increment strictly on Amanta Chaitra Shukla Pratipada (amantaBaseIdx === 0)
  const isBeforeChaitraShukla = month <= 4 && amantaBaseIdx >= 9;
  const vikramSamvat = year + (isBeforeChaitraShukla ? 56 : 57);
  const shakaSamvat = year - (isBeforeChaitraShukla ? 79 : 78);

  const ayanaHi = sunTrop >= 270 || sunTrop < 90 ? 'उत्तरायण' : 'दक्षिणायन';
  // Traditional Vedic Ritu from Sun's tropical longitude (330..30=Vasant, 30..90=Grishma, etc.)
  const rituIdx = Math.floor(mod360(sunTrop + 30) / 60) % 6;
  const rituHi = RITU_NAMES[rituIdx];

  const suryaRashiIdx = Math.floor(sunSid / 30) % 12;
  const chandraRashiIdx = Math.floor(moonSid / 30) % 12;
  const suryaRashiHi = RASHI_NAMES[suryaRashiIdx];
  const chandraRashiHi = RASHI_NAMES[chandraRashiIdx];

  // Chandra Nivas (direction based on Chandra Rashi element: Fire=East, Earth=South, Air=West, Water=North)
  const chandraDirMap = ['पूर्व दिशा', 'दक्षिण दिशा', 'पश्चिम दिशा', 'उत्तर दिशा'];
  const chandraNivasHi = chandraDirMap[chandraRashiIdx % 4];

  // Agni Vaas: (TithiNumber(1..30) + Weekday(1=Sun..7=Sat) + 1) % 4 -> 0 or 3 = पृथ्वी (शुभ), 1 = आकाश, 2 = पाताल
  const agniRemainder = ((tithiIdx + 1) + (weekdayIndex + 1) + 1) % 4;
  const agniVaasHi =
    agniRemainder === 0 || agniRemainder === 3
      ? 'पृथ्वी (हवन हेतु शुभ)'
      : agniRemainder === 1
      ? 'आकाश (हवन वर्जित)'
      : 'पाताल (हवन वर्जित)';

  // Special observance highlight (Ekadashi, Purnima, Amavasya, Pradosh, Sankashti/Vinayak Chaturthi, Shivratri)
  // हर व्रत अपने काल से तय होता है (observance.ts), सिर्फ़ सूर्योदय की तिथि से नहीं
  const observanceIds = observancesForDay(cityStd, year, month, day, tithiIdx + 1);
  let specialNoteHi: string | null = observanceIds.length
    ? observanceIds.map((id) => OBSERVANCE_NOTE_HI[id]).join(' · ')
    : null;
  if (isAdhikMaas) {
    specialNoteHi = specialNoteHi
      ? `${specialNoteHi} · पुरुषोत्तम (अधिक) मास पुण्यकाल`
      : 'पावन पुरुषोत्तम (अधिक) मास — दान, जप व हरि स्मरण हेतु विशेष फलदायी';
  }

  const limbs: PanchangLimbDetail[] = [
    {
      key: 'tithi',
      labelHi: 'तिथि',
      nameHi: `${tithiDisp.paksha} ${tithiDisp.name}`,
      subInfoHi: tithiDisp.meta.group,
      endTimeMinutes: tithiTrans.endMinutes,
      nextNameHi: `${nextTithiDisp.paksha} ${nextTithiDisp.name}`,
      deityHi: tithiDisp.meta.deity,
      lordHi: tithiDisp.isShukla ? 'वर्धमान चन्द्र' : 'क्षीण चन्द्र',
      natureHi: tithiDisp.meta.group,
      quality: tithiDisp.meta.quality,
      qualityLabelHi: getQualityLabelHi(tithiDisp.meta.quality),
      guidanceHi: tithiDisp.meta.guidance,
    },
    {
      key: 'vara',
      labelHi: 'वार',
      nameHi: HINDI_WEEKDAYS[weekdayIndex],
      subInfoHi: `स्वामी: ${varaMeta.lord}`,
      endTimeMinutes: nextSunriseMinutes,
      nextNameHi: HINDI_WEEKDAYS[(weekdayIndex + 1) % 7],
      deityHi: varaMeta.deity,
      lordHi: varaMeta.lord,
      natureHi: varaMeta.nature,
      quality: weekdayIndex === 4 || weekdayIndex === 5 || weekdayIndex === 1 || weekdayIndex === 3 ? 'shubh' : 'samanya',
      qualityLabelHi:
        weekdayIndex === 4
          ? 'अति शुभ'
          : weekdayIndex === 5 || weekdayIndex === 1 || weekdayIndex === 3
          ? 'शुभ'
          : 'सामान्य',
      guidanceHi: varaMeta.guidance,
    },
    {
      key: 'nakshatra',
      labelHi: 'नक्षत्र',
      nameHi: nakMeta.name,
      subInfoHi: `पाद ${nakPada} · स्वामी: ${nakMeta.lord}`,
      endTimeMinutes: nakTrans.endMinutes,
      nextNameHi: nextNakMeta.name,
      deityHi: nakMeta.deity,
      lordHi: nakMeta.lord,
      natureHi: nakMeta.nature,
      quality: nakMeta.quality,
      qualityLabelHi: getQualityLabelHi(nakMeta.quality),
      guidanceHi: nakMeta.guidance,
    },
    {
      key: 'yoga',
      labelHi: 'योग',
      nameHi: yogaMeta.name,
      subInfoHi: getQualityLabelHi(yogaMeta.quality),
      endTimeMinutes: yogaTrans.endMinutes,
      nextNameHi: nextYogaMeta.name,
      deityHi: 'सूर्य-चन्द्र संयुक्त ऊर्जा',
      lordHi: 'पंचांग योग',
      natureHi: yogaMeta.quality === 'ashubh' ? 'सावधानी अपेक्षित' : 'सिद्धिदायक',
      quality: yogaMeta.quality,
      qualityLabelHi: getQualityLabelHi(yogaMeta.quality),
      guidanceHi: yogaMeta.guidance,
    },
    {
      key: 'karana',
      labelHi: 'करण',
      nameHi: karanaName1,
      subInfoHi: `द्वितीय: ${karanaName2}`,
      endTimeMinutes: karanaTrans1.endMinutes,
      nextNameHi: karanaName2,
      deityHi: karanaMeta1.deity,
      lordHi: karanaMeta1.lord,
      natureHi: karanaMeta1.nature,
      quality: karanaMeta1.quality,
      qualityLabelHi: getQualityLabelHi(karanaMeta1.quality),
      guidanceHi: karanaMeta1.guidance,
    },
  ];

  // ==========================================================================
  // SHUBH MUHURAT (COMPLETE DAY AUSPICIOUS WINDOWS)
  // ==========================================================================
  const muhurtaUnit = dayDurationMinutes / 15; // 1 Vedic Muhurta (~48 min)
  const abhijitHalf = muhurtaUnit / 2;
  const abhijitStart = Math.round(solarNoonMin - abhijitHalf);
  const abhijitEnd = Math.round(solarNoonMin + abhijitHalf);

  const vijayStart = Math.round(sunriseMin + 10 * muhurtaUnit);
  const vijayEnd = Math.round(sunriseMin + 11 * muhurtaUnit);

  const brahmaStart = Math.round(sunriseMin - 96);
  const brahmaEnd = Math.round(sunriseMin - 48);

  const pratahSandhyaStart = Math.round(sunriseMin - 72);
  const pratahSandhyaEnd = Math.round(sunriseMin);

  const godhuliStart = Math.round(sunsetMin - 12);
  const godhuliEnd = Math.round(sunsetMin + 12);

  const sayahnaSandhyaStart = Math.round(sunsetMin);
  const sayahnaSandhyaEnd = Math.round(sunsetMin + 72);

  const midnightMid = Math.round((sunsetMin + nextSunriseMinutes) / 2);
  const nishitaStart = midnightMid - 24;
  const nishitaEnd = midnightMid + 24;

  // Amrit Kaal from exact Nakshatra entry/exit timestamps (using actual variable lunar motion)
  const nakPrevStart = findPrevTransitionMinutes(
    year,
    month,
    day,
    city.tzOffset,
    sunriseMin,
    getNakshatraIndex
  );
  const nakEnd = nakTrans.endMinutes ?? (nakPrevStart !== null ? nakPrevStart + 1440 : sunriseMin + 720);
  const nakStart = nakPrevStart ?? nakEnd - 1440;
  const nakActualSpan = Math.max(900, Math.min(1800, nakEnd - nakStart));
  let amritStart = Math.round(nakStart + (nakMeta.amritGhatiStart / 60) * nakActualSpan);
  let amritNakName = nakMeta.name;
  // If current Nakshatra's Amrit Kaal already elapsed before day start, inspect next Nakshatra within this Vedic day
  if (amritStart + 96 < sunriseMin - 120 && nakTrans.endMinutes !== null) {
    const nextNakTrans = findTransitionMinutes(
      year,
      month,
      day,
      city.tzOffset,
      nakTrans.endMinutes + 5,
      getNakshatraIndex
    );
    const nextSpan = Math.max(
      900,
      Math.min(1800, (nextNakTrans.endMinutes ?? nakTrans.endMinutes + 1440) - nakTrans.endMinutes)
    );
    const nextAmrit = Math.round(
      nakTrans.endMinutes + (nextNakMeta.amritGhatiStart / 60) * nextSpan
    );
    if (nextAmrit < nextSunriseMinutes) {
      amritStart = nextAmrit;
      amritNakName = nextNakMeta.name;
    }
  }
  const amritEnd = amritStart + Math.round((4 / 60) * nakActualSpan); // Classical 4 Ghatis of exact Nakshatra span

  const shubhMuhurats: TimeWindow[] = [
    {
      id: 'brahma',
      nameHi: 'ब्रह्म मुहूर्त',
      subtitleHi: 'प्रातःकालीन दिव्य वेला',
      startMinutes: brahmaStart,
      endMinutes: brahmaEnd,
      quality: 'ati-shubh',
      qualityLabelHi: 'अति शुभ',
      descriptionHi: 'सूर्योदय से पूर्व की सर्वोत्तम आध्यात्मिक वेला — ध्यान, योग, मंत्र जाप, अध्ययन व संकल्प हेतु श्रेष्ठ।',
      suitableForHi: ['ध्यान व योग', 'वेद अध्ययन', 'मंत्र साधना', 'दिन की योजना'],
      categories: ['puja', 'vidya'],
    },
    {
      id: 'pratah-sandhya',
      nameHi: 'प्रातः सन्ध्या',
      subtitleHi: 'उषाकालीन वन्दन समय',
      startMinutes: pratahSandhyaStart,
      endMinutes: pratahSandhyaEnd,
      quality: 'shubh',
      qualityLabelHi: 'शुभ',
      descriptionHi: 'सूर्योदय के पूर्व गायत्री उपासना, सन्ध्यावन्दन, देव पूजन एवं सात्विक आरंभ का पावन समय।',
      suitableForHi: ['सन्ध्यावन्दन', 'सूर्य अर्घ्य तैयारी', 'पूजा-पाठ'],
      categories: ['puja'],
    },
    {
      id: 'abhijit',
      nameHi: 'अभिजित मुहूर्त',
      subtitleHi: weekdayIndex === 3 ? 'बुधवार — सामान्य सावधानी' : 'मध्याह्न सर्वसिद्धि मुहूर्त',
      startMinutes: abhijitStart,
      endMinutes: abhijitEnd,
      quality: weekdayIndex === 3 ? 'samanya' : 'ati-shubh',
      qualityLabelHi: weekdayIndex === 3 ? 'मध्यम (बुधवार)' : 'सर्वोत्तम',
      descriptionHi:
        weekdayIndex === 3
          ? 'बुधवार को अभिजित मुहूर्त का प्रभाव मध्यम माना जाता है; कोई दूसरा शुभ मुहूर्त देखें।'
          : 'दिन का सर्वाधिक शक्तिशाली व सर्वदोषनाशक मुहूर्त — लगभग हर शुभ कार्य, यात्रा, व्यापार व निवेश हेतु श्रेष्ठ।',
      suitableForHi:
        weekdayIndex === 3
          ? ['नियमित कार्य', 'पूजा व अध्ययन']
          : ['नवीन व्यापार', 'यात्रा प्रस्थान', 'वाहन क्रय', 'मांगलिक आरंभ', 'महत्वपूर्ण निर्णय'],
      categories: weekdayIndex === 3 ? ['puja', 'vidya'] : ['puja', 'vyapar', 'yatra', 'vahan', 'vidya', 'manglik'],
    },
    {
      id: 'vijay',
      nameHi: 'विजय मुहूर्त',
      subtitleHi: 'अपराह्न विजयप्रद वेला',
      startMinutes: vijayStart,
      endMinutes: vijayEnd,
      quality: 'shubh',
      qualityLabelHi: 'शुभ',
      descriptionHi: 'दिन के पंद्रह मुहूर्तों में ग्यारहवाँ, जिसका नाम ही विजय है (बृहद्दैवज्ञरञ्जन, मुहूर्त प्रकरण 6-7)।',
      suitableForHi: ['अनुबंध व सौदे', 'यात्रा प्रस्थान', 'प्रतियोगी कार्य', 'नवीन उद्यम'],
      categories: ['vyapar', 'yatra', 'vahan', 'manglik'],
    },
    {
      id: 'amrit-kaal',
      nameHi: 'अमृत काल',
      subtitleHi: `${amritNakName} नक्षत्र विशेष योग`,
      startMinutes: amritStart,
      endMinutes: amritEnd,
      quality: 'ati-shubh',
      qualityLabelHi: 'अति शुभ',
      descriptionHi: 'अमृत समान फलदायी काल — व्यापार, गृह कार्य, शिक्षा, यात्रा तथा स्थायी उन्नति के कार्यों हेतु श्रेष्ठ।',
      suitableForHi: ['व्यापार व निवेश', 'शिक्षा आरंभ', 'वाहन व संपत्ति', 'मांगलिक कार्य'],
      categories: ['vyapar', 'vahan', 'vidya', 'manglik', 'yatra'],
    },
    {
      id: 'godhuli',
      nameHi: 'गोधूलि मुहूर्त',
      subtitleHi: 'सूर्यास्त सन्धिवेला',
      startMinutes: godhuliStart,
      endMinutes: godhuliEnd,
      quality: 'shubh',
      qualityLabelHi: 'शुभ',
      descriptionHi: 'सूर्यास्त के समय की पावन वेला — विवाह, दीपदान, संध्या आरती एवं शुभ संस्कारों हेतु मान्य।',
      suitableForHi: ['संध्या आरती व दीपदान', 'मांगलिक संस्कार', 'गृह प्रवेश'],
      categories: ['puja', 'manglik'],
    },
    {
      id: 'sayahna-sandhya',
      nameHi: 'सायाह्न सन्ध्या',
      subtitleHi: 'सायंकालीन उपासना समय',
      startMinutes: sayahnaSandhyaStart,
      endMinutes: sayahnaSandhyaEnd,
      quality: 'shubh',
      qualityLabelHi: 'शुभ',
      descriptionHi: 'संध्या उपासना, आरती, भजन-कीर्तन एवं पारिवारिक सत्संग हेतु पवित्र समय।',
      suitableForHi: ['संध्या वन्दन', 'देव आरती', 'ध्यान व स्तोत्र पाठ'],
      categories: ['puja'],
    },
    {
      id: 'nishita',
      nameHi: 'निशिता मुहूर्त',
      subtitleHi: 'मध्यरात्रि साधना वेला',
      startMinutes: nishitaStart,
      endMinutes: nishitaEnd,
      quality: 'shubh',
      qualityLabelHi: 'शुभ (साधना)',
      descriptionHi: 'मध्यरात्रि का शांत व सिद्ध समय — शिव-शक्ति उपासना, मंत्र सिद्धि एवं लक्ष्मी पूजन हेतु श्रेष्ठ।',
      suitableForHi: ['मंत्र साधना', 'रात्रि देव उपासना', 'ध्यान'],
      categories: ['puja'],
    },
  ];
  shubhMuhurats.sort((a, b) => a.startMinutes - b.startMinutes);
  const amritAt = shubhMuhurats.findIndex((w) => w.id === 'amrit-kaal');
  const unverifiedAmrit = shubhMuhurats[amritAt];
  if (isHidden('amrit-kaal')) shubhMuhurats.splice(amritAt, 1);

  // ==========================================================================
  // ASHUBH KAAL (INAUSPICIOUS WINDOWS TO AVOID)
  // ==========================================================================
  const octant = dayDurationMinutes / 8;
  const rahuOct = RAHU_KAAL_OCTANT[weekdayIndex] - 1;
  const yamaOct = YAMAGANDA_OCTANT[weekdayIndex] - 1;
  const gulikaOct = GULIKA_OCTANT[weekdayIndex] - 1;

  const ashubhKaals: TimeWindow[] = [
    {
      id: 'rahu-kaal',
      nameHi: 'राहुकाल',
      subtitleHi: 'प्रमुख वर्ज्य काल',
      startMinutes: Math.round(sunriseMin + rahuOct * octant),
      endMinutes: Math.round(sunriseMin + (rahuOct + 1) * octant),
      quality: 'ashubh',
      qualityLabelHi: 'वर्ज्य (अशुभ)',
      rulingPlanetHi: 'राहु',
      descriptionHi: 'राहुकाल में कोई भी नया शुभ कार्य, यात्रा प्रस्थान, व्यापार अनुबंध या मांगलिक संस्कार आरंभ नहीं करना चाहिए। पहले से चल रहे कार्य जारी रह सकते हैं।',
      suitableForHi: ['नवीन शुभ कार्य वर्जित'],
      categories: [],
    },
    {
      id: 'yamaganda',
      nameHi: 'यमगण्ड काल',
      subtitleHi: 'प्रमुख वर्ज्य काल',
      startMinutes: Math.round(sunriseMin + yamaOct * octant),
      endMinutes: Math.round(sunriseMin + (yamaOct + 1) * octant),
      quality: 'ashubh',
      qualityLabelHi: 'अशुभ',
      rulingPlanetHi: 'यम / केतु',
      descriptionHi: 'यमगण्ड में यात्रा आरंभ, महत्वपूर्ण सौदे व नवीन कार्य प्रारंभ करने से बचना चाहिए।',
      suitableForHi: ['नवीन आरंभ टालें'],
      categories: [],
    },
    {
      id: 'gulika',
      nameHi: 'गुलिक काल',
      subtitleHi: 'शनि पुत्र गुलिक अवधि',
      startMinutes: Math.round(sunriseMin + gulikaOct * octant),
      endMinutes: Math.round(sunriseMin + (gulikaOct + 1) * octant),
      quality: 'samanya',
      qualityLabelHi: 'सावधानी अपेक्षित',
      rulingPlanetHi: 'शनि / गुलिक',
      descriptionHi: 'गुलिक काल में किए गए कार्य की पुनरावृत्ति होती है; अतः अशुभ कर्म से बचें और केवल नियमित कार्य करें।',
      suitableForHi: ['मांगलिक कार्य में सावधानी'],
      categories: [],
    },
  ];

  // विषघटी: सूर्योदय वाले और उसके बाद वाले नक्षत्र की
  const nakIndexNow = nakIdx;
  const nextNakEnd = nakTrans.endMinutes === null ? null : findTransitionMinutes(year, month, day, city.tzOffset, nakTrans.endMinutes + 5, getNakshatraIndex).endMinutes;
  const nakSpans: [number, number, number][] = [[nakIndexNow, nakStart, nakEnd]];
  if (nakTrans.endMinutes !== null) nakSpans.push([(nakIndexNow + 1) % 27, nakTrans.endMinutes, nextNakEnd ?? nakTrans.endMinutes + 1440]);
  nakSpans.forEach(([idx, from, to], i) => {
    const start = from + (VISHA_GHATI[idx] / 60) * (to - from);
    const end = start + (4 / 60) * (to - from);
    if (end <= sunriseMin || start >= nextSunriseMinutes) return;
    ashubhKaals.push({
      id: `visha-ghati-${i + 1}`,
      nameHi: 'विषघटी (वर्ज्य)',
      subtitleHi: `${NAKSHATRA_DATA[idx].name} नक्षत्र की चार घटी`,
      startMinutes: Math.round(start),
      endMinutes: Math.round(end),
      quality: 'ashubh',
      qualityLabelHi: 'वर्ज्य',
      descriptionHi: 'विवाह, गृह प्रवेश, यात्रा और दूसरे शुभ काम इन घटियों में शुरू न करें। चन्द्र शुभ ग्रह की राशि में हो तो दोष कटा माना जाता है।',
      suitableForHi: ['शुभ आरंभ वर्जित'],
      categories: [],
    });
  });

  const addVaraDosha = (id: string, nameHi: string, part: number, parts: number, resultHi: string) =>
    ashubhKaals.push({
      id,
      nameHi,
      subtitleHi: 'वार का वर्जित समय',
      startMinutes: Math.round(sunriseMin + ((part - 1) / parts) * dayDurationMinutes),
      endMinutes: Math.round(sunriseMin + (part / parts) * dayDurationMinutes),
      quality: 'ashubh',
      qualityLabelHi: 'वर्ज्य',
      descriptionHi: resultHi,
      suitableForHi: ['शुभ आरंभ वर्जित'],
      categories: [],
    });
  for (const [id, nameHi, to] of VARA_DOSHA_TO) addVaraDosha(id, nameHi, varaDoshaPart(weekdayIndex, to), 16, `${nameHi} में शुभ काम शुरू न करें; रोज़ के काम की मनाही नहीं है।`);
  addVaraDosha('ardhayama', 'अर्धप्रहर', ARDHAYAMA[weekdayIndex], 8, 'अर्धप्रहर में शुभ काम शुरू न करें; रोज़ के काम की मनाही नहीं है।');

  // अभिजित का जो हिस्सा वार के वर्जित समय में है, उसी के नीचे लिखा जाए
  const abhijitWindow = shubhMuhurats.find((w) => w.id === 'abhijit');
  for (const k of ashubhKaals) {
    if (!abhijitWindow || !['kulika', 'kalavela', 'kantaka', 'ardhayama'].includes(k.id)) continue;
    const [a, z] = [Math.max(k.startMinutes, abhijitWindow.startMinutes), Math.min(k.endMinutes, abhijitWindow.endMinutes)];
    if (z > a) abhijitWindow.descriptionHi += ` इसमें ${formatTimeShortHi(a)} से ${formatTimeShortHi(z)} तक ${k.nameHi} है; शुभ काम बाकी हिस्से में रखें।`;
  }

  // Add Durmuhurta slots
  DURMUHURTA_SLOTS[weekdayIndex].forEach((slotNum, idx) => {
    ashubhKaals.push({
      id: `durmuhurta-${idx}`,
      nameHi: DURMUHURTA_SLOTS[weekdayIndex].length > 1 ? `दुर्मुहूर्त (${idx + 1})` : 'दुर्मुहूर्त',
      subtitleHi: 'दोषयुक्त मुहूर्त',
      startMinutes: Math.round(sunriseMin + (slotNum - 1) * muhurtaUnit),
      endMinutes: Math.round(sunriseMin + slotNum * muhurtaUnit),
      quality: 'ashubh',
      qualityLabelHi: 'अशुभ',
      descriptionHi: 'दुर्मुहूर्त अवधि में नवीन शुभ कार्यों, यात्रा एवं मांगलिक अनुबंधों से परहेज करें।',
      suitableForHi: ['शुभ आरंभ वर्जित'],
      categories: [],
    });
  });

  // दिन में तीन करण आ सकते हैं, इसलिए सूर्योदय से अगले सूर्योदय तक की हर भद्रा
  findBhadraWindows(year, month, day, city.tzOffset, sunriseMin, nextSunriseMinutes).forEach((w, i) => {
    ashubhKaals.push({
      id: `bhadra-${i + 1}`,
      nameHi: 'भद्रा काल (विष्टि करण)',
      subtitleHi: 'करण दोष अवधि',
      startMinutes: w.start,
      endMinutes: w.end,
      quality: 'ashubh',
      qualityLabelHi: 'भद्रा वर्ज्य',
      descriptionHi: 'विष्टि करण अर्थात भद्रा व्याप्त है। विवाह, गृह प्रवेश, मुंडन व शुभ यात्रा इस समय वर्जित हैं।',
      suitableForHi: ['मांगलिक कार्य वर्जित'],
      categories: [],
    });
  });

  ashubhKaals.sort((a, b) => a.startMinutes - b.startMinutes);

  // ==========================================================================
  // COMPLETE DAY & NIGHT CHOGHADIYA (16 SLOTS = FULL 24 HOURS)
  // ==========================================================================
  const dayChogLen = dayDurationMinutes / 8;
  const dayChogStartIdx = DAY_CHOGHADIYA_START[weekdayIndex];
  const dayChoghadiya: TimeWindow[] = Array.from({ length: 8 }, (_, i) => {
    const chogName = DAY_CHOGHADIYA_CYCLE[(dayChogStartIdx + i) % 7];
    const meta = CHOGHADIYA_META[chogName];
    return {
      id: `day-chog-${i}`,
      nameHi: `${chogName} चौघड़िया`,
      subtitleHi: `दिन का प्रहर ${i + 1} · स्वामी: ${meta.planet}`,
      startMinutes: Math.round(sunriseMin + i * dayChogLen),
      endMinutes: Math.round(sunriseMin + (i + 1) * dayChogLen),
      quality: meta.quality,
      qualityLabelHi: meta.qualityLabel,
      rulingPlanetHi: meta.planet,
      descriptionHi: meta.description,
      suitableForHi: meta.suitableFor,
      categories: meta.categories,
    };
  });

  const nightChogLen = nightDurationMinutes / 8;
  const nightChogStartIdx = NIGHT_CHOGHADIYA_START[weekdayIndex];
  const nightChoghadiya: TimeWindow[] = Array.from({ length: 8 }, (_, i) => {
    const chogName = NIGHT_CHOGHADIYA_CYCLE[(nightChogStartIdx + i) % 7];
    const meta = CHOGHADIYA_META[chogName];
    return {
      id: `night-chog-${i}`,
      nameHi: `${chogName} चौघड़िया`,
      subtitleHi: `रात्रि प्रहर ${i + 1} · स्वामी: ${meta.planet}`,
      startMinutes: Math.round(sunsetMin + i * nightChogLen),
      endMinutes: Math.round(sunsetMin + (i + 1) * nightChogLen),
      quality: meta.quality,
      qualityLabelHi: meta.qualityLabel,
      rulingPlanetHi: meta.planet,
      descriptionHi: meta.description,
      suitableForHi: meta.suitableFor,
      categories: meta.categories,
    };
  });

  // ==========================================================================
  // 24 PLANETARY HORAS (12 DAY + 12 NIGHT)
  // ==========================================================================
  const dayHoraLen = dayDurationMinutes / 12;
  const nightHoraLen = nightDurationMinutes / 12;
  const horaStartIdx = WEEKDAY_TO_HORA_START[weekdayIndex];

  const dayHoras: TimeWindow[] = Array.from({ length: 12 }, (_, i) => {
    const meta = HORA_PLANETS[(horaStartIdx + i) % 7];
    return {
      id: `day-hora-${i}`,
      nameHi: meta.name,
      subtitleHi: `दिन होरा ${i + 1} · स्वामी: ${meta.planetHi}`,
      startMinutes: Math.round(sunriseMin + i * dayHoraLen),
      endMinutes: Math.round(sunriseMin + (i + 1) * dayHoraLen),
      quality: meta.quality,
      qualityLabelHi: meta.qualityLabel,
      rulingPlanetHi: meta.planetHi,
      planetKey: meta.key,
      planetSymbol: meta.symbol,
      elementHi: meta.elementHi,
      horaNumber: i + 1,
      isDayHora: true,
      descriptionHi: meta.description,
      suitableForHi: meta.suitableFor,
      categories: meta.categories,
    };
  });

  const nightHoras: TimeWindow[] = Array.from({ length: 12 }, (_, i) => {
    const meta = HORA_PLANETS[(horaStartIdx + 12 + i) % 7];
    return {
      id: `night-hora-${i}`,
      nameHi: meta.name,
      subtitleHi: `रात्रि होरा ${i + 1} · स्वामी: ${meta.planetHi}`,
      startMinutes: Math.round(sunsetMin + i * nightHoraLen),
      endMinutes: Math.round(sunsetMin + (i + 1) * nightHoraLen),
      quality: meta.quality,
      qualityLabelHi: meta.qualityLabel,
      rulingPlanetHi: meta.planetHi,
      planetKey: meta.key,
      planetSymbol: meta.symbol,
      elementHi: meta.elementHi,
      horaNumber: i + 1,
      isDayHora: false,
      descriptionHi: meta.description,
      suitableForHi: meta.suitableFor,
      categories: meta.categories,
    };
  });

  return {
    date: new Date(year, month - 1, day),
    dateStrHi: formatDateFullHi(inputDate),
    weekdayHi: HINDI_WEEKDAYS[weekdayIndex],
    weekdayIndex,
    city,
    sunriseMinutes: Math.round(sunriseMin),
    sunsetMinutes: Math.round(sunsetMin),
    nextSunriseMinutes: Math.round(nextSunriseMinutes),
    solarNoonMinutes: Math.round(solarNoonMin),
    dayDurationMinutes: Math.round(dayDurationMinutes),
    nightDurationMinutes: Math.round(nightDurationMinutes),
    moonriseMinutes: moonriseMin !== null ? Math.round(moonriseMin) : null,
    moonsetMinutes: moonsetMin !== null ? Math.round(moonsetMin) : null,
    sunLongitude: sunSid,
    moonLongitude: moonSid,
    ayanamsa,
    moonIllumination,
    moonPhaseAngle,
    vikramSamvat,
    shakaSamvat,
    purnimantaMonthHi,
    amantaMonthHi,
    primaryMonthHi:
      ruleset.monthSystem === 'amanta' ? amantaMonthHi : purnimantaMonthHi,
    monthSystemUsed: ruleset.monthSystem,
    elevationMeters: ruleset.elevationMeters,
    pakshaHi: tithiDisp.paksha,
    isShuklaPaksha: tithiDisp.isShukla,
    tithiNumber: tithiIdx + 1,
    rituHi,
    ayanaHi,
    suryaRashiHi,
    chandraRashiHi,
    dishaShoolHi: varaMeta.dishaShool,
    dishaShoolRemedyHi: varaMeta.remedy,
    chandraNivasHi,
    agniVaasHi,
    specialNoteHi,
    limbs,
    karanaSecondHi: karanaName2,
    karanaSecondEndMinutes: karanaTrans2.endMinutes,
    shubhMuhurats,
    ashubhKaals,
    dayChoghadiya: isHidden('choghadiya') ? [] : dayChoghadiya,
    nightChoghadiya: isHidden('choghadiya') ? [] : nightChoghadiya,
    unverifiedAmrit,
    unverifiedChoghadiya: { day: dayChoghadiya, night: nightChoghadiya },
    dayHoras,
    nightHoras,
  };
}

// ============================================================================
// INTERACTIVE MOMENT INSPECTOR (FOR SOLAR DIAL & SCRUBBER)
// ============================================================================

function inspectMomentOfDayCore(panchang: PanchangData, minuteOfVedicDay: number): MomentInspection {
  // minuteOfVedicDay ranges from sunriseMinutes - 100 to nextSunriseMinutes
  const activeShubh = panchang.shubhMuhurats.filter(
    (w) => minuteOfVedicDay >= w.startMinutes && minuteOfVedicDay < w.endMinutes
  );
  const activeAshubh = panchang.ashubhKaals.filter(
    (w) => minuteOfVedicDay >= w.startMinutes && minuteOfVedicDay < w.endMinutes
  );

  const allChog = [...panchang.dayChoghadiya, ...panchang.nightChoghadiya];
  const activeChoghadiya =
    allChog.find((w) => minuteOfVedicDay >= w.startMinutes && minuteOfVedicDay < w.endMinutes) ??
    null;

  const allHoras = [...panchang.dayHoras, ...panchang.nightHoras];
  const activeHora =
    allHoras.find((w) => minuteOfVedicDay >= w.startMinutes && minuteOfVedicDay < w.endMinutes) ??
    null;

  const isDaytime =
    minuteOfVedicDay >= panchang.sunriseMinutes && minuteOfVedicDay <= panchang.sunsetMinutes;
  const sunProgress =
    (minuteOfVedicDay - panchang.sunriseMinutes) /
    Math.max(1, panchang.sunsetMinutes - panchang.sunriseMinutes);

  let overallQuality: QualityLevel = 'samanya';
  let overallLabelHi = 'सामान्य समय';
  let summaryHi = 'नियमित दिनचर्या के कार्यों हेतु अनुकूल समय।';

  const hasSevereAshubh = activeAshubh.some((a) => a.quality === 'ashubh');
  const hasAtiShubhMuhurat = activeShubh.some((s) => s.quality === 'ati-shubh');

  if (hasSevereAshubh && !hasAtiShubhMuhurat) {
    overallQuality = 'ashubh';
    overallLabelHi = 'वर्ज्य / अशुभ समय';
    summaryHi = `${activeAshubh[0].nameHi} सक्रिय है — नए शुभ या मांगलिक कार्य का आरंभ इस समय टालें।`;
  } else if (hasAtiShubhMuhurat && !hasSevereAshubh) {
    overallQuality = 'ati-shubh';
    overallLabelHi = 'अति शुभ मुहूर्त सक्रिय';
    summaryHi = `${activeShubh[0].nameHi} चल रहा है — ${activeShubh[0].descriptionHi}`;
  } else if (activeChoghadiya) {
    overallQuality = activeChoghadiya.quality;
    overallLabelHi = `${activeChoghadiya.nameHi} (${activeChoghadiya.qualityLabelHi})`;
    summaryHi = activeChoghadiya.descriptionHi;
  }

  return {
    minuteOfDay: minuteOfVedicDay,
    isDaytime,
    sunProgress,
    activeShubh,
    activeAshubh,
    activeChoghadiya,
    activeHora,
    overallQuality,
    overallLabelHi,
    summaryHi,
  };
}

// ============================================================================
// MONTHLY HINDI PANCHANG CALENDAR GENERATOR
// ============================================================================

export function generateHindiMonthGrid(
  year: number,
  monthIndex0: number, // 0..11
  city: CityLocation,
  todayDate: Date
): CalendarDayCell[] {
  const firstDay = new Date(year, monthIndex0, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();

  const cells: CalendarDayCell[] = [];
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const todayY = todayDate.getFullYear();
  const todayM = todayDate.getMonth();
  const todayD = todayDate.getDate();

  // दोनों ओर एक-एक दिन ज़्यादा, ताकि किनारे के व्रत भी सही दिन पर पड़ें
  const observed = lunarObservances(
    Array.from({ length: totalCells + 2 }, (_, i) =>
      observanceDay(city, new Date(year, monthIndex0, -startWeekday + i))
    )
  );

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex0, 1 - startWeekday + i);
    const cy = cellDate.getFullYear();
    const cm = cellDate.getMonth();
    const cd = cellDate.getDate();

    const jd = localMinutesToJD(cy, cm + 1, cd, 390, cityAtLocal(city, cy, cm + 1, cd).tzOffset); // ~6:30 AM local
    const tIdx = getTithiIndex(jd);
    const tDisp = getTithiDisplay(tIdx);

    const special = observed.get(i + 1)?.[0];
    const specialTagHi = special ? OBSERVANCE_TAG_HI[special] : null;

    cells.push({
      date: cellDate,
      dayNum: cd,
      isCurrentMonth: cm === monthIndex0,
      isToday: cy === todayY && cm === todayM && cd === todayD,
      tithiShortHi: tDisp.name,
      pakshaShortHi: tDisp.isShukla ? 'शु.' : 'कृ.',
      isShukla: tDisp.isShukla,
      specialTagHi,
    });
  }

  return cells;
}

// ============================================================================
// ACTIVE PLANETARY HORA RESOLVER (HANDLES PRE-SUNRISE VEDIC DAY CARRYOVER)
// ============================================================================

export function resolveActiveHora(
  panchang: PanchangData,
  minuteOfDay: number
): ActiveHoraState {
  const allHoras = [...panchang.dayHoras, ...panchang.nightHoras];

  // Case 1: Normal time from today's sunrise through next day's sunrise
  if (minuteOfDay >= panchang.sunriseMinutes) {
    const idx = allHoras.findIndex(
      (h) => minuteOfDay >= h.startMinutes && minuteOfDay < h.endMinutes
    );
    const resolvedIdx = idx >= 0 ? idx : allHoras.length - 1;
    const activeHora = allHoras[resolvedIdx];
    const nextHora = resolvedIdx + 1 < allHoras.length ? allHoras[resolvedIdx + 1] : null;
    const total = Math.max(1, activeHora.endMinutes - activeHora.startMinutes);
    const elapsed = Math.max(0, Math.min(total, minuteOfDay - activeHora.startMinutes));

    return {
      activeHora,
      nextHora,
      remainingMinutes: Math.max(0, activeHora.endMinutes - minuteOfDay),
      progressPercent: Math.round((elapsed / total) * 100),
      isPreSunriseCarryover: false,
    };
  }

  // Case 2: Pre-sunrise (00:00 .. sunriseMinutes) belongs to previous Vedic day's Night Hora
  const prevDate = new Date(
    panchang.date.getFullYear(),
    panchang.date.getMonth(),
    panchang.date.getDate() - 1
  );
  const prevPanchang = calculateVedicPanchang(prevDate, panchang.city);
  const shiftedMinute = 1440 + minuteOfDay; // e.g., 03:30 AM -> 1650 min from previous day's midnight
  const prevNightIdx = prevPanchang.nightHoras.findIndex(
    (h) => shiftedMinute >= h.startMinutes && shiftedMinute < h.endMinutes
  );

  if (prevNightIdx >= 0) {
    const rawPrev = prevPanchang.nightHoras[prevNightIdx];
    const activeHora: TimeWindow = {
      ...rawPrev,
      id: `prev-${rawPrev.id}`,
      startMinutes: rawPrev.startMinutes - 1440,
      endMinutes: rawPrev.endMinutes - 1440,
      subtitleHi: `पूर्व रात्रि होरा ${rawPrev.horaNumber ?? prevNightIdx + 1} · स्वामी: ${
        rawPrev.rulingPlanetHi ?? ''
      }`,
    };
    const nextHora =
      prevNightIdx + 1 < prevPanchang.nightHoras.length
        ? {
            ...prevPanchang.nightHoras[prevNightIdx + 1],
            startMinutes: prevPanchang.nightHoras[prevNightIdx + 1].startMinutes - 1440,
            endMinutes: prevPanchang.nightHoras[prevNightIdx + 1].endMinutes - 1440,
          }
        : panchang.dayHoras[0];

    const total = Math.max(1, rawPrev.endMinutes - rawPrev.startMinutes);
    const elapsed = Math.max(0, Math.min(total, shiftedMinute - rawPrev.startMinutes));

    return {
      activeHora,
      nextHora,
      remainingMinutes: Math.max(0, rawPrev.endMinutes - shiftedMinute),
      progressPercent: Math.round((elapsed / total) * 100),
      isPreSunriseCarryover: true,
    };
  }

  // Safe fallback to first Day Hora
  const fallback = panchang.dayHoras[0];
  return {
    activeHora: fallback,
    nextHora: panchang.dayHoras[1] ?? null,
    remainingMinutes: Math.max(0, fallback.endMinutes - fallback.startMinutes),
    progressPercent: 0,
    isPreSunriseCarryover: false,
  };
}

// ============================================================================
// CHANDRA GOCHAR (MOON TRANSIT) — EXACT NAKSHATRA, RASHI & PADA TRANSITIONS
// ============================================================================

export interface RashiSpiritualMeta {
  nameHi: string;
  symbol: string;
  lordHi: string;
  elementHi: string;
  spiritualSignificanceHi: string;
  emotionalToneHi: string;
  sadhanaTipHi: string;
}

export interface NakshatraTransitEvent {
  occursToday: boolean;
  transitMinutes: number; // minutes from 00:00 of selected date (may exceed 1440 if next day)
  transitDateStrHi: string;
  fromNameHi: string;
  toNameHi: string;
  toLordHi: string;
  toDeityHi: string;
  toNatureHi: string;
  toQuality: QualityLevel;
  toQualityLabelHi: string;
  spiritualSignificanceHi: string;
  sadhanaTipHi: string;
}

export interface RashiTransitEvent {
  occursToday: boolean;
  transitMinutes: number; // minutes from 00:00 of selected date (may exceed 1440 if next/later day)
  transitDateStrHi: string;
  fromRashi: RashiSpiritualMeta;
  toRashi: RashiSpiritualMeta;
  spiritualSignificanceHi: string;
}

export interface PadaSegment {
  id: string;
  nakshatraNameHi: string;
  pada: number;
  rashiNameHi: string;
  startMinutes: number;
  endMinutes: number;
}

export interface ChandraGocharData {
  dateStrHi: string;
  currentMoonLongitude: number;
  currentRashi: RashiSpiritualMeta;
  currentRashiDegree: number; // 0..30
  currentRashiProgressPct: number;
  currentNakshatraNameHi: string;
  currentNakshatraPada: number;
  currentNakshatraLordHi: string;
  currentNakshatraDeityHi: string;
  currentNakshatraDegree: number; // 0..13.333
  currentNakshatraProgressPct: number;
  nakshatraTransitsToday: NakshatraTransitEvent[];
  nextNakshatraTransit: NakshatraTransitEvent | null;
  rashiTransitsToday: RashiTransitEvent[];
  nextRashiTransit: RashiTransitEvent | null;
  padaSegments: PadaSegment[];
}

const RASHI_SPIRITUAL_META: RashiSpiritualMeta[] = [
  {
    nameHi: 'मेष',
    symbol: '♈',
    lordHi: 'मंगल देव',
    elementHi: 'अग्नि तत्व · चर राशि',
    spiritualSignificanceHi: 'मेष राशि में चन्द्र गोचर चेतना में उत्साह, संकल्प-शक्ति और नवीन आध्यात्मिक आरंभ की ऊर्जा जागृत करता है। यह आत्मबल संवर्धन और आलस्य त्यागने का प्रेरक समय है।',
    emotionalToneHi: 'स्पूर्ति, साहस एवं त्वरित निर्णय क्षमता',
    sadhanaTipHi: 'प्रातः सूर्य नमस्कार, प्राणायाम तथा गायत्री या हनुमान चालीसा पाठ से मानसिक ऊर्जा को संतुलित दिशा मिलती है।',
  },
  {
    nameHi: 'वृषभ',
    symbol: '♉',
    lordHi: 'शुक्र देव',
    elementHi: 'पृथ्वी तत्व · स्थिर राशि (चन्द्र उच्च)',
    spiritualSignificanceHi: 'वृषभ चन्द्रमा की उच्च राशि है। यहाँ चन्द्र गोचर मन को गहन शांति, कृतज्ञता, सौंदर्य-बोध और आध्यात्मिक स्थिरता प्रदान करता है — ध्यान व संकल्प सिद्धि हेतु सर्वोत्तम काल।',
    emotionalToneHi: 'स्थिरता, संतोष एवं सौम्य एकाग्रता',
    sadhanaTipHi: 'मौन ध्यान, भक्ति संगीत, अन्न-दान एवं प्रकृति के सान्निध्य में साधना अत्यंत फलदायी रहती है।',
  },
  {
    nameHi: 'मिथुन',
    symbol: '♊',
    lordHi: 'बुध देव',
    elementHi: 'वायु तत्व · द्विस्वभाव राशि',
    spiritualSignificanceHi: 'मिथुन में चन्द्र गोचर जिज्ञासा, स्वाध्याय, शास्त्र चिंतन और सार्थक संवाद की चेतना को जाग्रत करता है। यह ज्ञानार्जन, लेखन तथा मन की चंचलता को विवेक में बदलने का समय है।',
    emotionalToneHi: 'बौद्धिक स्फूर्ति, संवाद एवं सीखने की उत्सुकता',
    sadhanaTipHi: 'वेद-उपनिषद या गीता स्वाध्याय, जप तथा नाड़ी शोधन प्राणायाम से विचार स्पष्ट व शांत होते हैं।',
  },
  {
    nameHi: 'कर्क',
    symbol: '♋',
    lordHi: 'चन्द्र देव',
    elementHi: 'जल तत्व · चर राशि (स्वराशि)',
    spiritualSignificanceHi: 'कर्क चन्द्रमा की स्वराशि है। इस गोचर में करुणा, अंतर्ज्ञान, भक्ति-भाव और मातृवत संवेदनशीलता अपने शिखर पर होती है। हृदय से की गई प्रार्थना व शिव उपासना शीघ्र फलित होती है।',
    emotionalToneHi: 'गहन अंतर्ज्ञान, करुणा एवं भावनात्मक निर्मलता',
    sadhanaTipHi: 'भगवान शिव को जल अर्पण, “ॐ नमः शिवाय” जप तथा परिवार के प्रति कृतज्ञता भाव विशेष पुण्यदायी है।',
  },
  {
    nameHi: 'सिंह',
    symbol: '♌',
    lordHi: 'सूर्य देव',
    elementHi: 'अग्नि तत्व · स्थिर राशि',
    spiritualSignificanceHi: 'सिंह में चन्द्र संचरण आत्मसम्मान, उदारता, तेजस्विता और धर्मनिष्ठ नेतृत्व की भावना को प्रबल करता है। अहंकार त्याग कर सेवा-भाव से कार्य करने पर आध्यात्मिक तेज बढ़ता है।',
    emotionalToneHi: 'आत्मविश्वास, उदार हृदय एवं रचनात्मक तेज',
    sadhanaTipHi: 'सूर्योदय पर ताम्र पात्र से अर्घ्य, आदित्य हृदय स्तोत्र पाठ और निःस्वार्थ दान से चित्त प्रकाशित होता है।',
  },
  {
    nameHi: 'कन्या',
    symbol: '♍',
    lordHi: 'बुध देव',
    elementHi: 'पृथ्वी तत्व · द्विस्वभाव राशि',
    spiritualSignificanceHi: 'कन्या राशि में चन्द्र गोचर सूक्ष्म विवेक, स्वच्छता, सेवा-धर्म और स्वास्थ्य शुद्धि की ओर मन को प्रेरित करता है। यह दैनिक जीवनचर्या को व्यवस्थित व सात्विक बनाने का श्रेष्ठ समय है।',
    emotionalToneHi: 'विश्लेषणात्मक स्पष्टता, विनम्रता एवं सेवा-भाव',
    sadhanaTipHi: 'सात्विक आहार, विष्णु सहस्रनाम या गणेश स्मरण और अपने परिवेश की शुद्धि से मानसिक शांति प्राप्त होती है।',
  },
  {
    nameHi: 'तुला',
    symbol: '♎',
    lordHi: 'शुक्र देव',
    elementHi: 'वायु तत्व · चर राशि',
    spiritualSignificanceHi: 'तुला में चन्द्र गोचर मन में संतुलन, न्याय-भावना, क्षमा और पारस्परिक सौहार्द की ऊर्जा लाता है। यह संबंधों में सामंजस्य स्थापित करने व समभाव साधने का सुंदर अवसर है।',
    emotionalToneHi: 'संतुलन, सौहार्द एवं कलात्मक शांति',
    sadhanaTipHi: 'समत्व योग का अभ्यास, क्षमा-प्रार्थना, दीपदान एवं माँ लक्ष्मी-दुर्गा स्तुति विशेष शुभ फल देती है।',
  },
  {
    nameHi: 'वृश्चिक',
    symbol: '♏',
    lordHi: 'मंगल देव',
    elementHi: 'जल तत्व · स्थिर राशि',
    spiritualSignificanceHi: 'वृश्चिक में चन्द्र गोचर बाह्य आडंबर से हटाकर गहन आत्ममंथन, आंतरिक रूपांतरण और गूढ़ आध्यात्मिक साधना की ओर ले जाता है। भावनात्मक संयम से अद्भुत अंतर्दृष्टि प्राप्त होती है।',
    emotionalToneHi: 'गहन संवेदनशीलता, अंतर्मुखता एवं आत्म-शोध',
    sadhanaTipHi: 'मौन साधना, महामृत्युंजय मंत्र या रुद्राष्टकम पाठ तथा जल का पर्याप्त सेवन मन को स्थिर रखता है।',
  },
  {
    nameHi: 'धनु',
    symbol: '♐',
    lordHi: 'बृहस्पति देव',
    elementHi: 'अग्नि तत्व · द्विस्वभाव राशि',
    spiritualSignificanceHi: 'धनु में चन्द्र संचरण धर्म, उच्च दर्शन, आशावाद और गुरु-तत्व के प्रति श्रद्धा जाग्रत करता है। यह तीर्थ चिंतन, सत्संग, विद्याध्ययन और जीवन के उच्च उद्देश्य से जुड़ने का पावन समय है।',
    emotionalToneHi: 'आशावाद, श्रद्धा एवं व्यापक दृष्टिकोण',
    sadhanaTipHi: 'गुरु स्मरण, धार्मिक ग्रंथ अध्ययन, पीले पुष्प अर्पण व दान-पुण्य से आध्यात्मिक उन्नति होती है।',
  },
  {
    nameHi: 'मकर',
    symbol: '♑',
    lordHi: 'शनि देव',
    elementHi: 'पृथ्वी तत्व · चर राशि',
    spiritualSignificanceHi: 'मकर राशि में चन्द्र गोचर अनुशासन, धैर्य, कर्तव्य-निष्ठा और कर्मयोग की भावना को दृढ़ करता है। यह भावनात्मक विचलन छोड़कर निष्काम कर्म व दीर्घकालिक साधना में स्थित होने का काल है।',
    emotionalToneHi: 'गंभीरता, धैर्य एवं कर्तव्य-परक स्थिरता',
    sadhanaTipHi: 'शाम को तिल के तेल का दीप प्रज्वलन, कर्मयोग चिंतन और जरूरतमंदों की सहायता विशेष फलदायी है।',
  },
  {
    nameHi: 'कुम्भ',
    symbol: '♒',
    lordHi: 'शनि देव',
    elementHi: 'वायु तत्व · स्थिर राशि',
    spiritualSignificanceHi: 'कुम्भ में चन्द्र गोचर व्यक्तिगत सीमाओं से ऊपर उठकर विश्व-कल्याण, वैराग्य-बोध और नवीन आध्यात्मिक विचारों की ओर चेतना को विस्तारित करता है।',
    emotionalToneHi: 'निष्पक्षता, दूरदृष्टि एवं सामूहिक कल्याण भाव',
    sadhanaTipHi: 'ध्यान, प्राणायाम, सत्संग तथा समाजोपयोगी सेवा कार्य से मन को गहरी तृप्ति प्राप्त होती है।',
  },
  {
    nameHi: 'मीन',
    symbol: '♓',
    lordHi: 'बृहस्पति देव',
    elementHi: 'जल तत्व · द्विस्वभाव राशि',
    spiritualSignificanceHi: 'मीन राशि में चन्द्र गोचर मोक्ष-भावना, निःस्वार्थ भक्ति, करुणा और दिव्य समर्पण को जागृत करता है। यह ध्यान, कीर्तन, स्वप्न-विवेक और ईश्वरीय सान्निध्य अनुभव करने का अत्यंत कोमल काल है।',
    emotionalToneHi: 'समर्पण, करुणा एवं आध्यात्मिक संवेदनशीलता',
    sadhanaTipHi: 'भगवान नारायण का ध्यान, भजन-कीर्तन, जल-तर्पण एवं रात्रि विश्राम पूर्व कृतज्ञता प्रार्थना सर्वोत्तम है।',
  },
];

function buildNakshatraSpiritualSignificance(nakIdx: number): {
  spiritualSignificanceHi: string;
  sadhanaTipHi: string;
} {
  const nak = NAKSHATRA_DATA[nakIdx];
  const natureNote =
    nak.quality === 'ati-shubh'
      ? 'यह अत्यंत सात्विक व सिद्धिदायक नक्षत्र गोचर है, जो मन में स्पष्टता, शुभ संकल्प और आध्यात्मिक उन्नति का संचार करता है।'
      : nak.quality === 'shubh'
      ? 'यह सौम्य व रचनात्मक नक्षत्र गोचर है, जो शांतिपूर्ण कर्म, भक्ति और संतुलित व्यवहार में सहायक होता है।'
      : nak.quality === 'samanya'
      ? 'यह मध्यम एवं कर्मप्रधान नक्षत्र गोचर है, जो अनुशासन, धैर्य और दृढ़ संकल्प के अभ्यास का अवसर देता है।'
      : 'यह तीव्र व अंतर्मुखी नक्षत्र गोचर है, जो बाह्य विस्तार के स्थान पर साधना, मंत्र जप और आत्मसंयम के लिए विशेष उपयोगी है।';

  return {
    spiritualSignificanceHi: `${nak.name} नक्षत्र के अधिपति ${nak.deity} और स्वामी ग्रह ${nak.lord} हैं (${nak.nature} स्वभाव)। ${natureNote} ${nak.guidance}`,
    sadhanaTipHi: `${nak.deity} का स्मरण, शांत श्वास-प्रश्वास एवं ${nak.lord} ग्रह की शांति हेतु सात्विक आचरण करें।`,
  };
}

function getMoonRashiIndex(jd: number): number {
  const { moonSid } = getSiderealLongitudes(jd);
  return Math.floor(moonSid / 30) % 12;
}

function getMoonGlobalPadaIndex(jd: number): number {
  const { moonSid } = getSiderealLongitudes(jd);
  return Math.floor(moonSid / (360 / 108)) % 108; // 0..107
}

function formatOffsetDateHi(baseDate: Date, minutesFromBaseMidnight: number): string {
  const dayOffset = Math.floor(minutesFromBaseMidnight / 1440);
  const target = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + dayOffset
  );
  return formatDateFullHi(target);
}

export function calculateChandraGochar(
  inputDate: Date,
  cityStd: CityLocation,
  referenceMinute: number
): ChandraGocharData {
  const city = cityAtLocal(cityStd, inputDate.getFullYear(), inputDate.getMonth() + 1, inputDate.getDate());
  const year = inputDate.getFullYear();
  const month = inputDate.getMonth() + 1;
  const day = inputDate.getDate();

  // Moon exact state at referenceMinute (live time if Today, else solar noon / inspected time)
  const clampedRef = Math.max(0, Math.min(1439, referenceMinute));
  const refJd = localMinutesToJD(year, month, day, clampedRef, city.tzOffset);
  const { moonSid } = getSiderealLongitudes(refJd);

  const curRashiIdx = Math.floor(moonSid / 30) % 12;
  const curRashiDeg = moonSid % 30;
  const nakSpan = 360 / 27;
  const curNakIdx = Math.floor(moonSid / nakSpan) % 27;
  const curNakDeg = moonSid % nakSpan;
  const curPada = Math.floor(curNakDeg / (nakSpan / 4)) + 1;
  const curNakMeta = NAKSHATRA_DATA[curNakIdx];

  // Helper to scan for all transitions of an integer index function over [startMin, endMin]
  const scanTransitions = (
    startMin: number,
    endMin: number,
    stepMin: number,
    getIdx: (jd: number) => number,
    stopAfterFirst = false
  ): { minute: number; fromIdx: number; toIdx: number }[] => {
    const results: { minute: number; fromIdx: number; toIdx: number }[] = [];
    let prevMin = startMin;
    let prevIdx = getIdx(localMinutesToJD(year, month, day, prevMin, city.tzOffset));

    for (let m = startMin + stepMin; m <= endMin; m += stepMin) {
      const checkM = Math.min(m, endMin);
      const curIdx = getIdx(localMinutesToJD(year, month, day, checkM, city.tzOffset));
      if (curIdx !== prevIdx) {
        let lo = prevMin;
        let hi = checkM;
        for (let iter = 0; iter < 12; iter++) {
          const mid = (lo + hi) / 2;
          const midIdx = getIdx(localMinutesToJD(year, month, day, mid, city.tzOffset));
          if (midIdx === prevIdx) lo = mid;
          else hi = mid;
        }
        const exactMin = Math.round((lo + hi) / 2);
        results.push({ minute: exactMin, fromIdx: prevIdx, toIdx: curIdx });
        if (stopAfterFirst) return results;
        prevIdx = curIdx;
      }
      prevMin = checkM;
    }
    return results;
  };

  // 1. Nakshatra transits during selected calendar day (00:00..1440)
  const rawNakToday = scanTransitions(0, 1440, 20, getNakshatraIndex);
  const toNakshatraEvent = (tr: {
    minute: number;
    fromIdx: number;
    toIdx: number;
  }): NakshatraTransitEvent => {
    const fromMeta = NAKSHATRA_DATA[tr.fromIdx];
    const toMeta = NAKSHATRA_DATA[tr.toIdx];
    const spirit = buildNakshatraSpiritualSignificance(tr.toIdx);
    return {
      occursToday: tr.minute >= 0 && tr.minute < 1440,
      transitMinutes: tr.minute,
      transitDateStrHi: formatOffsetDateHi(inputDate, tr.minute),
      fromNameHi: fromMeta.name,
      toNameHi: toMeta.name,
      toLordHi: toMeta.lord,
      toDeityHi: toMeta.deity,
      toNatureHi: toMeta.nature,
      toQuality: toMeta.quality,
      toQualityLabelHi: getQualityLabelHi(toMeta.quality),
      spiritualSignificanceHi: spirit.spiritualSignificanceHi,
      sadhanaTipHi: spirit.sadhanaTipHi,
    };
  };

  const nakshatraTransitsToday = rawNakToday.map(toNakshatraEvent);

  // If no Nakshatra change occurred today (rare), find the immediate next one within +30h
  let nextNakshatraTransit: NakshatraTransitEvent | null = null;
  if (nakshatraTransitsToday.length === 0) {
    const upcoming = scanTransitions(1440, 3240, 30, getNakshatraIndex, true);
    if (upcoming.length > 0) {
      nextNakshatraTransit = toNakshatraEvent(upcoming[0]);
    }
  }

  // 2. Rashi transits during selected calendar day (00:00..1440)
  const rawRashiToday = scanTransitions(0, 1440, 20, getMoonRashiIndex);
  const toRashiEvent = (tr: {
    minute: number;
    fromIdx: number;
    toIdx: number;
  }): RashiTransitEvent => {
    const fromRashi = RASHI_SPIRITUAL_META[tr.fromIdx];
    const toRashi = RASHI_SPIRITUAL_META[tr.toIdx];
    return {
      occursToday: tr.minute >= 0 && tr.minute < 1440,
      transitMinutes: tr.minute,
      transitDateStrHi: formatOffsetDateHi(inputDate, tr.minute),
      fromRashi,
      toRashi,
      spiritualSignificanceHi: toRashi.spiritualSignificanceHi,
    };
  };

  const rashiTransitsToday = rawRashiToday.map(toRashiEvent);

  // If Moon remains in same Rashi all day, find the exact upcoming Rashi change (up to +70h)
  let nextRashiTransit: RashiTransitEvent | null = null;
  if (rashiTransitsToday.length === 0) {
    const upcomingRashi = scanTransitions(1440, 5640, 45, getMoonRashiIndex, true);
    if (upcomingRashi.length > 0) {
      nextRashiTransit = toRashiEvent(upcomingRashi[0]);
    }
  }

  // 3. Complete 24-hour Pada segments (00:00..1440)
  const rawPadaTransitions = scanTransitions(0, 1440, 15, getMoonGlobalPadaIndex);
  const padaSegments: PadaSegment[] = [];
  const startGlobalPada = getMoonGlobalPadaIndex(localMinutesToJD(year, month, day, 0, city.tzOffset));

  let segStart = 0;
  let segGlobalPada = startGlobalPada;

  const pushSegment = (startM: number, endM: number, globalPada: number) => {
    if (endM <= startM) return;
    const nakIdx = Math.floor(globalPada / 4) % 27;
    const padaNum = (globalPada % 4) + 1;
    const midJd = localMinutesToJD(year, month, day, (startM + endM) / 2, city.tzOffset);
    const rIdx = getMoonRashiIndex(midJd);
    padaSegments.push({
      id: `pada-${startM}-${globalPada}`,
      nakshatraNameHi: NAKSHATRA_DATA[nakIdx].name,
      pada: padaNum,
      rashiNameHi: RASHI_NAMES[rIdx],
      startMinutes: startM,
      endMinutes: endM,
    });
  };

  for (const pt of rawPadaTransitions) {
    pushSegment(segStart, pt.minute, segGlobalPada);
    segStart = pt.minute;
    segGlobalPada = pt.toIdx;
  }
  pushSegment(segStart, 1440, segGlobalPada);

  return {
    dateStrHi: formatDateFullHi(inputDate),
    currentMoonLongitude: moonSid,
    currentRashi: RASHI_SPIRITUAL_META[curRashiIdx],
    currentRashiDegree: curRashiDeg,
    currentRashiProgressPct: Math.round((curRashiDeg / 30) * 100),
    currentNakshatraNameHi: curNakMeta.name,
    currentNakshatraPada: curPada,
    currentNakshatraLordHi: curNakMeta.lord,
    currentNakshatraDeityHi: curNakMeta.deity,
    currentNakshatraDegree: curNakDeg,
    currentNakshatraProgressPct: Math.round((curNakDeg / nakSpan) * 100),
    nakshatraTransitsToday,
    nextNakshatraTransit,
    rashiTransitsToday,
    nextRashiTransit,
    padaSegments,
  };
}

export interface BirthMoonPosition {
  moonLongitude: number;
  nakshatraIndex: number; // 0..26
  nakshatraNameHi: string;
  nakshatraPada: number; // 1..4
  nakshatraLordHi: string;
  rashiIndex: number; // 0..11
  rashiNameHi: string;
  elapsedFractionInNakshatra: number; // 0..1
}

export function getBirthMoonPosition(
  year: number,
  month: number,
  day: number,
  localMinutes: number,
  tzOffset: number
): BirthMoonPosition {
  const jd = localMinutesToJD(year, month, day, localMinutes, tzOffset);
  const { moonSid } = getSiderealLongitudes(jd);
  const nakSpan = 360 / 27;
  const nakshatraIndex = Math.floor(moonSid / nakSpan) % 27;
  const degInNak = moonSid - nakshatraIndex * nakSpan;
  const elapsedFractionInNakshatra = Math.max(0, Math.min(0.999999, degInNak / nakSpan));
  const nakshatraPada = (Math.floor(degInNak / (nakSpan / 4)) % 4) + 1;
  const rashiIndex = Math.floor(moonSid / 30) % 12;
  const nakMeta = NAKSHATRA_DATA[nakshatraIndex];

  return {
    moonLongitude: moonSid,
    nakshatraIndex,
    nakshatraNameHi: nakMeta.name,
    nakshatraPada,
    nakshatraLordHi: nakMeta.lord,
    rashiIndex,
    rashiNameHi: RASHI_NAMES[rashiIndex],
    elapsedFractionInNakshatra,
  };
}

// ============================================================================
// MONTHLY LUNAR PHASE CALENDAR (PURNIMA, AMAVASYA & RITUAL PLANNING)
// ============================================================================

export type LunarRitualCategory =
  | 'purnima'
  | 'amavasya'
  | 'ekadashi'
  | 'pradosh'
  | 'chaturthi'
  | 'ashtami'
  | 'regular';

export interface MonthlyLunarPhaseCell {
  date: Date;
  dayNum: number;
  weekdayHi: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  tithiNumber: number; // 1..30 (15=Purnima, 30=Amavasya)
  tithiShortHi: string;
  tithiFullHi: string;
  pakshaHi: string;
  pakshaShortHi: string;
  isShukla: boolean;
  tithiEndMinutes: number | null;
  hinduMonthHi: string;
  nakshatraNameHi: string;
  chandraRashiHi: string;
  moonPhaseAngle: number; // 0..360 (0=New Moon, 180=Full Moon)
  moonIllumination: number; // 0..100
  phaseNameHi: string;
  ritualCategory: LunarRitualCategory;
  ritualTagHi: string | null;
  exactSyzygyMinutes: number | null; // exact 180° Full Moon or 0° New Moon local minutes if on this date
  sunriseMinutes: number;
  sunsetMinutes: number;
}

export interface MonthlyMajorLunarEvent {
  type: 'purnima' | 'amavasya';
  titleHi: string;
  observanceDate: Date;
  observanceDateStrHi: string;
  weekdayHi: string;
  hinduMonthHi: string;
  tithiStartDate: Date;
  tithiStartMinutes: number;
  tithiEndDate: Date;
  tithiEndMinutes: number;
  exactPeakDate: Date;
  exactPeakMinutes: number;
  nakshatraNameHi: string;
  chandraRashiHi: string;
  sunriseMinutes: number;
  sunsetMinutes: number;
}

export interface MonthlyLunarCalendarData {
  year: number;
  monthIndex0: number;
  monthNameHi: string;
  cells: MonthlyLunarPhaseCell[];
  purnimaEvents: MonthlyMajorLunarEvent[];
  amavasyaEvents: MonthlyMajorLunarEvent[];
  ekadashiCount: number;
  pradoshCount: number;
  hinduMonthsSpanHi: string;
}

function wrapSignedAngleDiff(angleDeg: number, targetDeg: number): number {
  let d = ((angleDeg - targetDeg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

function getElongationAtJD(jd: number): number {
  const { sunTrop, moonTrop } = getSiderealLongitudes(jd);
  return mod360(moonTrop - sunTrop);
}

function jdToLocalDateAndMinutes(jd: number, tzOffset: number): { date: Date; localMinutes: number } {
  const unixMs = (jd - 2440587.5) * 86400000;
  const shifted = new Date(unixMs + tzOffset * 3600000);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  const localMinutes = Math.round(shifted.getUTCHours() * 60 + shifted.getUTCMinutes() + shifted.getUTCSeconds() / 60);
  if (localMinutes >= 1440) {
    return {
      date: new Date(year, month, day + 1),
      localMinutes: localMinutes - 1440,
    };
  }
  return {
    date: new Date(year, month, day),
    localMinutes,
  };
}

function findPhaseCrossingBeforeJD(endJd: number, targetDeg: number, maxLookbackHours = 42): number {
  const stepDays = 2 / 24; // 2 hours
  let hi = endJd;
  let hiDiff = wrapSignedAngleDiff(getElongationAtJD(hi), targetDeg);

  for (let h = 2; h <= maxLookbackHours; h += 2) {
    const lo = endJd - h / 24;
    const loDiff = wrapSignedAngleDiff(getElongationAtJD(lo), targetDeg);
    if (loDiff <= 0 && hiDiff >= 0 && hiDiff - loDiff < 90) {
      let a = lo;
      let b = hi;
      for (let i = 0; i < 14; i++) {
        const mid = (a + b) / 2;
        const midDiff = wrapSignedAngleDiff(getElongationAtJD(mid), targetDeg);
        if (midDiff <= 0) a = mid;
        else b = mid;
      }
      return (a + b) / 2;
    }
    hi = lo;
    hiDiff = loDiff;
  }
  return endJd - 1;
}

function findMonthAngleCrossings(
  year: number,
  monthIndex0: number,
  tzOffset: number,
  targetDeg: number
): number[] {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const startJd = localMinutesToJD(year, monthIndex0 + 1, 1, 0, tzOffset);
  const endJd = localMinutesToJD(year, monthIndex0 + 1, daysInMonth, 1440, tzOffset);

  const stepDays = 6 / 24; // 6 hours
  const results: number[] = [];

  let prevJd = startJd;
  let prevDiff = wrapSignedAngleDiff(getElongationAtJD(prevJd), targetDeg);

  for (let curJd = startJd + stepDays; curJd <= endJd + 0.0001; curJd += stepDays) {
    const clampedJd = Math.min(curJd, endJd);
    const curDiff = wrapSignedAngleDiff(getElongationAtJD(clampedJd), targetDeg);

    if (prevDiff < 0 && curDiff >= 0 && curDiff - prevDiff < 90) {
      let lo = prevJd;
      let hi = clampedJd;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        const midDiff = wrapSignedAngleDiff(getElongationAtJD(mid), targetDeg);
        if (midDiff < 0) lo = mid;
        else hi = mid;
      }
      const crossingJd = (lo + hi) / 2;
      if (crossingJd >= startJd && crossingJd <= endJd) {
        results.push(crossingJd);
      }
    }

    prevJd = clampedJd;
    prevDiff = curDiff;
  }

  return results;
}

function getCompactLunarPhaseNameHi(tithiNum: number, phaseAngleDeg: number): string {
  const angle = mod360(phaseAngleDeg);
  if (tithiNum === 15 || (angle >= 173 && angle <= 187)) return 'पूर्णिमा (पूर्ण चन्द्र)';
  if (tithiNum === 30 || angle < 7 || angle >= 353) return 'अमावस्या (नव चन्द्र)';
  if (angle >= 83 && angle <= 97) return 'शुक्ल अर्ध चन्द्र';
  if (angle >= 263 && angle <= 277) return 'कृष्ण अर्ध चन्द्र';
  if (angle < 90) return 'वर्धमान बाल चन्द्र';
  if (angle < 180) return 'वर्धमान शुक्ल चन्द्र';
  if (angle < 270) return 'क्षीयमाण कृष्ण चन्द्र';
  return 'क्षीयमाण बाल चन्द्र';
}

export function generateMonthlyLunarPhaseCalendar(
  year: number,
  monthIndex0: number,
  cityStd: CityLocation,
  todayDate: Date
): MonthlyLunarCalendarData {
  const firstDay = new Date(year, monthIndex0, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const todayY = todayDate.getFullYear();
  const todayM = todayDate.getMonth();
  const todayD = todayDate.getDate();

  // Exact astronomical Full Moon (180°) and New Moon (0°) moments in this month
  const monthCity = cityAtLocal(cityStd, year, monthIndex0 + 1, 15);
  const purnimaPeakJds = findMonthAngleCrossings(year, monthIndex0, monthCity.tzOffset, 180);
  const amavasyaPeakJds = findMonthAngleCrossings(year, monthIndex0, monthCity.tzOffset, 0);

  const syzygyByDateKey = new Map<string, { type: 'purnima' | 'amavasya'; localMinutes: number; jd: number }>();

  for (const jd of purnimaPeakJds) {
    const loc = jdToLocalDateAndMinutes(jd, cityAtUtc(cityStd, (jd - 2440587.5) * 86400000).tzOffset);
    const key = `${loc.date.getFullYear()}-${loc.date.getMonth()}-${loc.date.getDate()}`;
    syzygyByDateKey.set(key, { type: 'purnima', localMinutes: loc.localMinutes, jd });
  }
  for (const jd of amavasyaPeakJds) {
    const loc = jdToLocalDateAndMinutes(jd, cityAtUtc(cityStd, (jd - 2440587.5) * 86400000).tzOffset);
    const key = `${loc.date.getFullYear()}-${loc.date.getMonth()}-${loc.date.getDate()}`;
    syzygyByDateKey.set(key, { type: 'amavasya', localMinutes: loc.localMinutes, jd });
  }

  const cells: MonthlyLunarPhaseCell[] = [];
  const hinduMonthsSeen: string[] = [];
  let ekadashiCount = 0;
  let pradoshCount = 0;

  const observed = lunarObservances(
    Array.from({ length: totalCells + 2 }, (_, i) =>
      observanceDay(cityStd, new Date(year, monthIndex0, -startWeekday + i))
    )
  );

  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex0, 1 - startWeekday + i);
    const cy = cellDate.getFullYear();
    const cm = cellDate.getMonth();
    const cd = cellDate.getDate();
    const isCurrentMonth = cm === monthIndex0;
    const dateKey = `${cy}-${cm}-${cd}`;

    const city = cityAtLocal(cityStd, cy, cm + 1, cd);
    const { sunriseMin, sunsetMin } = calculateSunTimes(
      cy,
      cm + 1,
      cd,
      city.lat,
      city.lon,
      city.tzOffset
    );

    const sunriseJd = localMinutesToJD(cy, cm + 1, cd, sunriseMin, city.tzOffset);
    const tIdx = getTithiIndex(sunriseJd); // 0..29
    const tithiNumber = tIdx + 1; // 1..30
    const tDisp = getTithiDisplay(tIdx);
    const tithiTrans = findTransitionMinutes(cy, cm + 1, cd, city.tzOffset, sunriseMin, getTithiIndex, 1680);

    const { moonSid } = getSiderealLongitudes(sunriseJd);
    const nakIdx = getNakshatraIndex(sunriseJd);
    const nakshatraNameHi = NAKSHATRA_DATA[nakIdx].name;
    const chandraRashiHi = RASHI_NAMES[Math.floor(moonSid / 30) % 12];
    const hinduMonthHi = computeHinduMonths(sunriseJd, tDisp.isShukla).purnimanta;

    if (isCurrentMonth && !hinduMonthsSeen.includes(hinduMonthHi)) {
      hinduMonthsSeen.push(hinduMonthHi);
    }

    // Visual moon phase angle evaluated at evening sky (20:00 local) or exact syzygy when on this date
    const syzygy = syzygyByDateKey.get(dateKey);
    const eveningJd = localMinutesToJD(cy, cm + 1, cd, 1200, city.tzOffset);
    let moonPhaseAngle = getElongationAtJD(eveningJd);
    if (syzygy?.type === 'purnima') moonPhaseAngle = 180;
    else if (syzygy?.type === 'amavasya') moonPhaseAngle = 0;

    const moonIllumination = Math.round(((1 - cosD(moonPhaseAngle)) / 2) * 100);

    let ritualCategory: LunarRitualCategory = 'regular';
    let ritualTagHi: string | null = null;

    // व्रत अपने काल से (observance.ts); पूर्ण/नया चाँद जिस दिन घटे वह भी चिह्नित रहे
    const special = observed.get(i + 1) ?? [];
    if (special.includes('purnima') || syzygy?.type === 'purnima') {
      ritualCategory = 'purnima';
      ritualTagHi = OBSERVANCE_TAG_HI.purnima;
    } else if (special.includes('amavasya') || syzygy?.type === 'amavasya') {
      ritualCategory = 'amavasya';
      ritualTagHi = OBSERVANCE_TAG_HI.amavasya;
    } else if (special.includes('ekadashi')) {
      ritualCategory = 'ekadashi';
      ritualTagHi = OBSERVANCE_TAG_HI.ekadashi;
      if (isCurrentMonth) ekadashiCount += 1;
    } else if (special.includes('pradosh')) {
      ritualCategory = 'pradosh';
      ritualTagHi = OBSERVANCE_TAG_HI.pradosh;
      if (isCurrentMonth) pradoshCount += 1;
    } else if (special.includes('vinayaka')) {
      ritualCategory = 'chaturthi';
      ritualTagHi = OBSERVANCE_TAG_HI.vinayaka;
    } else if (special.includes('sankashti')) {
      ritualCategory = 'chaturthi';
      ritualTagHi = 'संकष्टी चतुर्थी';
    } else if (tithiNumber === 8 || tithiNumber === 23) {
      ritualCategory = 'ashtami';
      ritualTagHi = tithiNumber === 8 ? 'शुक्ल अष्टमी' : 'कालाष्टमी';
    }

    const effectiveTithiNumForPhase =
      syzygy?.type === 'purnima' ? 15 : syzygy?.type === 'amavasya' ? 30 : tithiNumber;

    const tithiFullHi =
      tithiNumber === 15
        ? 'शुक्ल पूर्णिमा'
        : tithiNumber === 30
        ? 'कृष्ण अमावस्या'
        : `${tDisp.isShukla ? 'शुक्ल' : 'कृष्ण'} ${tDisp.name}`;

    cells.push({
      date: cellDate,
      dayNum: cd,
      weekdayHi: HINDI_WEEKDAYS[cellDate.getDay()],
      isCurrentMonth,
      isToday: cy === todayY && cm === todayM && cd === todayD,
      tithiNumber,
      tithiShortHi: tDisp.name,
      tithiFullHi,
      pakshaHi: tDisp.paksha,
      pakshaShortHi: tDisp.isShukla ? 'शु.' : 'कृ.',
      isShukla: tDisp.isShukla,
      tithiEndMinutes: tithiTrans.endMinutes,
      hinduMonthHi,
      nakshatraNameHi,
      chandraRashiHi,
      moonPhaseAngle,
      moonIllumination,
      phaseNameHi: getCompactLunarPhaseNameHi(effectiveTithiNumForPhase, moonPhaseAngle),
      ritualCategory,
      ritualTagHi,
      exactSyzygyMinutes: syzygy ? syzygy.localMinutes : null,
      sunriseMinutes: sunriseMin,
      sunsetMinutes: sunsetMin,
    });
  }

  const buildMajorEvent = (
    peakJd: number,
    type: 'purnima' | 'amavasya'
  ): MonthlyMajorLunarEvent => {
    const startTargetDeg = type === 'purnima' ? 168 : 348;
    const tithiStartJd = findPhaseCrossingBeforeJD(peakJd, startTargetDeg, 42);
    const city = cityAtUtc(cityStd, (peakJd - 2440587.5) * 86400000);
    const startLoc = jdToLocalDateAndMinutes(tithiStartJd, cityAtUtc(cityStd, (tithiStartJd - 2440587.5) * 86400000).tzOffset);
    const endLoc = jdToLocalDateAndMinutes(peakJd, city.tzOffset);

    // Find matching Udaya Tithi cell within ±1 day of the exact peak
    const targetTithiNum = type === 'purnima' ? 15 : 30;
    const udayaMatch = cells.find(
      (c) =>
        c.isCurrentMonth &&
        c.tithiNumber === targetTithiNum &&
        Math.abs(c.date.getTime() - endLoc.date.getTime()) <= 2 * 86400000
    );

    const obsDate = udayaMatch ? udayaMatch.date : endLoc.date;
    const obsSun = calculateSunTimes(
      obsDate.getFullYear(),
      obsDate.getMonth() + 1,
      obsDate.getDate(),
      city.lat,
      city.lon,
      city.tzOffset
    );
    const obsSunriseJd = localMinutesToJD(
      obsDate.getFullYear(),
      obsDate.getMonth() + 1,
      obsDate.getDate(),
      obsSun.sunriseMin,
      city.tzOffset
    );
    const peakSid = getSiderealLongitudes(peakJd);
    const peakNak = NAKSHATRA_DATA[getNakshatraIndex(peakJd)].name;
    const peakRashi = RASHI_NAMES[Math.floor(peakSid.moonSid / 30) % 12];
    const hinduMonthHi = computeHinduMonths(obsSunriseJd, type === 'purnima').purnimanta;

    return {
      type,
      titleHi:
        type === 'purnima'
          ? `${hinduMonthHi} पूर्णिमा (पूर्ण चन्द्र)`
          : `${hinduMonthHi} अमावस्या (नव चन्द्र)`,
      observanceDate: obsDate,
      observanceDateStrHi: `${obsDate.getDate()} ${HINDI_MONTHS_GREGORIAN[obsDate.getMonth()]} ${obsDate.getFullYear()}`,
      weekdayHi: HINDI_WEEKDAYS[obsDate.getDay()],
      hinduMonthHi,
      tithiStartDate: startLoc.date,
      tithiStartMinutes: startLoc.localMinutes,
      tithiEndDate: endLoc.date,
      tithiEndMinutes: endLoc.localMinutes,
      exactPeakDate: endLoc.date,
      exactPeakMinutes: endLoc.localMinutes,
      nakshatraNameHi: peakNak,
      chandraRashiHi: peakRashi,
      sunriseMinutes: obsSun.sunriseMin,
      sunsetMinutes: obsSun.sunsetMin,
    };
  };

  const purnimaEvents = purnimaPeakJds.map((jd) => buildMajorEvent(jd, 'purnima'));
  const amavasyaEvents = amavasyaPeakJds.map((jd) => buildMajorEvent(jd, 'amavasya'));

  return {
    year,
    monthIndex0,
    monthNameHi: HINDI_MONTHS_GREGORIAN[monthIndex0],
    cells,
    purnimaEvents,
    amavasyaEvents,
    ekadashiCount,
    pradoshCount,
    hinduMonthsSpanHi:
      hinduMonthsSeen.length > 1
        ? `${hinduMonthsSeen[0]} – ${hinduMonthsSeen[hinduMonthsSeen.length - 1]}`
        : hinduMonthsSeen[0] ?? '',
  };
}

/* आम भाषा की परत: हर नतीजे के साथ उसका आसान मतलब जोड़कर लौटाएँ */
export function calculateVedicPanchang(
  ...args: Parameters<typeof calculateVedicPanchangCore>
): ReturnType<typeof calculateVedicPanchangCore> {
  return withPlain(attachPanchangPlain, calculateVedicPanchangCore(...args));
}

export function inspectMomentOfDay(
  ...args: Parameters<typeof inspectMomentOfDayCore>
): ReturnType<typeof inspectMomentOfDayCore> {
  return withPlain(attachMomentPlain, inspectMomentOfDayCore(...args));
}

/** किसी भी पल (UTC ms) की तिथि, पूर्णिमान्त मास और सूर्य राशि: पर्वों के काल-निर्णय के लिए */
const msToJd = (ms: number) => ms / 86400000 + 2440587.5;

export function tithiAtMs(ms: number): number {
  return getTithiIndex(msToJd(ms)) + 1; // 1..30
}

export function tithiNameHi(tithiNumber: number): string {
  const d = getTithiDisplay(tithiNumber - 1);
  return `${d.paksha} ${d.name}`;
}

export function lunarMonthAtMs(ms: number): string {
  const jd = msToJd(ms);
  return computeHinduMonths(jd, getTithiIndex(jd) < 15).purnimanta;
}

export function sunRashiHiAtMs(ms: number): string {
  return RASHI_NAMES[Math.floor(getSiderealLongitudes(msToJd(ms)).sunSid / 30) % 12];
}
