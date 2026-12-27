import { CityLocation } from '../data/indianCities';
import { type EkadashiSchool, getPanchangRuleset } from './jyotishCore';
import { cityAtLocal } from './cityTime';
import { buildTithiSpans } from './observance';
import { isHidden } from '../data/unverifiedFeatures';
import { getUpcomingVedicFestivals } from './vedicFestivals';
import {
  calculateVedicPanchang,
  formatDateFullHi,
  formatTimeHi,
  formatTimeShortHi,
} from './vedicPanchang';

export type VratParanaKind = 'ekadashi' | 'pradosh' | 'purnima';

export interface VratParanaEntry {
  id: string;
  kind: VratParanaKind;
  titleHi: string;
  titleEn: string;
  vratDate: Date;
  vratDateStrHi: string;
  vratWeekdayHi: string;
  paranaDate: Date;
  paranaDateStrHi: string;
  paranaWeekdayHi: string;
  sunriseHi: string;
  sunsetHi: string;
  tithiNameHi: string;
  ekadashiStartHi?: string;
  ekadashiEndHi?: string;
  harivasaraEndHi?: string;
  harivasaraNoteHi?: string;
  harivasaraNoteEn?: string;
  paranaWindowHi: string;
  paranaWindowEn: string;
  pujaWindowHi: string;
  pujaWindowEn: string;
  dashamiCautionHi?: string;
  dashamiCautionEn?: string;
  deityHi: string;
  mantraHi: string;
  paranaFoodHi: string;
  paranaFoodEn: string;
  ekadashiSchoolApplied?: EkadashiSchool;
}

/** उस तारीख की शहर वाली आधी रात का असली पल */
const midnightOf = (d: Date, city: CityLocation): number =>
  Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - cityAtLocal(city, d.getFullYear(), d.getMonth() + 1, d.getDate(), 0).tzOffset * 3600000;

function addDays(base: Date, days: number): Date {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
}

export function computeUpcomingVratParanaList(
  startDate: Date,
  city: CityLocation,
  lookaheadDays = 60,
  /** true: ऐप के लिखे देवता, मंत्र और पारण का भोजन भी (सिर्फ़ पॉपअप) */
  ownTexts = !isHidden('vrat-guide')
): VratParanaEntry[] {
  const events = getUpcomingVedicFestivals(startDate, city, lookaheadDays);
  const results: VratParanaEntry[] = [];
  const seenKeys = new Set<string>();

  for (const ev of events) {
    const idLower = ev.id.toLowerCase();
    let kind: VratParanaKind | null = null;
    if (idLower.includes('ekadashi')) kind = 'ekadashi';
    else if (idLower.includes('pradosh')) kind = 'pradosh';
    else if (idLower.includes('purnima')) kind = 'purnima';
    if (!kind) continue;

    const dateKey = `${kind}-${ev.date.getFullYear()}-${ev.date.getMonth()}-${ev.date.getDate()}`;
    if (seenKeys.has(dateKey)) continue;
    seenKeys.add(dateKey);

    const vratDate = ev.date;
    const prevDate = addDays(vratDate, -1);
    const paranaDate = addDays(vratDate, 1);

    const prevP = calculateVedicPanchang(prevDate, city);
    const vratP = calculateVedicPanchang(vratDate, city);
    const paranaP = calculateVedicPanchang(paranaDate, city);

    const sunriseHi = formatTimeShortHi(vratP.sunriseMinutes);
    const sunsetHi = formatTimeShortHi(vratP.sunsetMinutes);
    const tithiLimb = vratP.limbs.find((l) => l.key === 'tithi');

    if (kind === 'ekadashi') {
      const ekadashiSchool = getPanchangRuleset().ekadashiSchool;
      // Dashami ends before or around Ekadashi start
      const prevEnd = prevP.limbs[0]?.endTimeMinutes;
      const initialStartRelVrat =
        prevP.tithiNumber % 15 === 10 && prevEnd !== null ? prevEnd - 1440 : null;

      // Arunodaya Dashami viddha check (96 minutes prior to sunrise)
      const arunodayaMin = vratP.sunriseMinutes - 96;
      const hasDashamiOverlap =
        initialStartRelVrat !== null && initialStartRelVrat > arunodayaMin;

      // Vaishnava school observes Viddha-free Ekadashi on the following day (Dwadashi-linked)
      const vaishnavaShifted = ekadashiSchool === 'vaishnava' && hasDashamiOverlap;
      const effVratDate = vaishnavaShifted ? paranaDate : vratDate;
      const effPrevP = vaishnavaShifted ? vratP : prevP;
      const effVratP = vaishnavaShifted ? paranaP : vratP;
      const effParanaDate = addDays(effVratDate, 1);
      const effParanaP = { ...calculateVedicPanchang(effParanaDate, city), midnightMsOf: midnightOf(effParanaDate, city) };

      const effPrevEnd = effPrevP.limbs[0]?.endTimeMinutes;
      const ekadashiStartRelVrat =
        effPrevP.tithiNumber % 15 === 10 && effPrevEnd !== null ? effPrevEnd - 1440 : null;

      // Ekadashi end relative to effective vratDate midnight
      const ekadashiEndRelVrat = effVratP.limbs[0]?.endTimeMinutes ?? 1440;

      const ekadashiEndOnParana = ekadashiEndRelVrat - 1440;
      // द्वादशी का पूरा दौर; उसका पहला चौथाई हरिवासर (विष्णुधर्म; धर्मसिन्धु: "द्वादशीप्रथमपादं हरिवासरसंज्ञकम्")
      const dwadashiAt = effParanaP.midnightMsOf + (ekadashiEndOnParana + 5) * 60000;
      const dwadashi = buildTithiSpans(dwadashiAt, dwadashiAt + 60000)[0];
      const toMinutes = (ms: number) => (ms - effParanaP.midnightMsOf) / 60000;
      const harivasaraEndOnParana = toMinutes(dwadashi.start + (dwadashi.end - dwadashi.start) / 4);

      const paranaSunrise = effParanaP.sunriseMinutes;
      // सुबह के तीन मुहूर्त = दिन का पाँचवाँ हिस्सा (धर्मसिन्धु: बहुत से आचार्य; कुछ अपराह्न कहते हैं)
      const morningEnd = paranaSunrise + (effParanaP.sunsetMinutes - paranaSunrise) / 5;
      const dwadashiEnd = toMinutes(dwadashi.end);
      const paranaStartMin = Math.max(paranaSunrise, harivasaraEndOnParana);
      const day = effParanaP.sunsetMinutes - paranaSunrise;
      // द्वादशी सूर्योदय तक न बचे तो त्रयोदशी में ही, सुबह; हरिवासर सुबह के बाद उतरे तो उतरते ही, उसी दिन अपराह्न के अंत तक
      const laterEnd = paranaStartMin < paranaSunrise + day * 0.8 ? paranaSunrise + day * 0.8 : effParanaP.sunsetMinutes;
      const paranaEndMin =
        dwadashiEnd <= paranaSunrise ? morningEnd : paranaStartMin < morningEnd ? Math.min(morningEnd, dwadashiEnd) : Math.min(laterEnd, dwadashiEnd);

      const harivasaraSpansMorning = harivasaraEndOnParana > paranaSunrise;
      const effSunriseHi = formatTimeShortHi(effVratP.sunriseMinutes);
      const effSunsetHi = formatTimeShortHi(effVratP.sunsetMinutes);
      const effTithiLimb = effVratP.limbs.find((l) => l.key === 'tithi');

      results.push({
        id: ev.id,
        kind: 'ekadashi',
        titleHi: vaishnavaShifted ? `${ev.titleHi} (वैष्णव पक्ष)` : ev.titleHi,
        titleEn: vaishnavaShifted
          ? `${ev.titleHi} (Vaishnava Ekadashi)`
          : `${ev.titleHi} (Ekadashi)`,
        vratDate: effVratDate,
        vratDateStrHi: formatDateFullHi(effVratDate),
        vratWeekdayHi: effVratP.weekdayHi,
        paranaDate: effParanaDate,
        paranaDateStrHi: formatDateFullHi(effParanaDate),
        paranaWeekdayHi: effParanaP.weekdayHi,
        sunriseHi: effSunriseHi,
        sunsetHi: effSunsetHi,
        tithiNameHi: `${effVratP.pakshaHi} · ${effTithiLimb?.nameHi ?? 'एकादशी'}`,
        ekadashiStartHi:
          ekadashiStartRelVrat !== null
            ? formatTimeHi(ekadashiStartRelVrat, true)
            : undefined,
        ekadashiEndHi: formatTimeHi(ekadashiEndRelVrat, true),
        harivasaraEndHi: harivasaraEndOnParana < 0 ? `पिछले दिन ${formatTimeHi(harivasaraEndOnParana + 1440)}` : formatTimeHi(harivasaraEndOnParana, true),
        harivasaraNoteHi: harivasaraSpansMorning
          ? `हरिवासर (द्वादशी का प्रथम चतुर्थांश) ${formatTimeHi(harivasaraEndOnParana)} तक रहेगा; इसके बाद ही पारण करें।`
          : `हरिवासर प्रातः सूर्योदय (${formatTimeShortHi(paranaSunrise)}) से पूर्व ही समाप्त हो जाएगा, अतः सूर्योदय के तुरंत बाद पारण शुभ है।`,
        harivasaraNoteEn: harivasaraSpansMorning
          ? `Harivasara (first quarter of Dwadashi) ends at ${formatTimeHi(harivasaraEndOnParana)}. Break fast only after this time.`
          : `Harivasara concludes before Dwadashi sunrise (${formatTimeShortHi(paranaSunrise)}), allowing Parana right after sunrise.`,
        paranaWindowHi: `${formatTimeShortHi(paranaStartMin)} – ${formatTimeShortHi(paranaEndMin)}`,
        paranaWindowEn: `${formatTimeShortHi(paranaStartMin)} – ${formatTimeShortHi(paranaEndMin)}`,
        pujaWindowHi: `प्रातः ${effSunriseHi} से श्री विष्णु पूजन व रात्रि जागरण`,
        pujaWindowEn: `Morning Vishnu Archana from ${effSunriseHi} & evening Tulsi lamp`,
        dashamiCautionHi: vaishnavaShifted
          ? 'वैष्णव नियम लागू: पूर्व दिन अरुणोदय दशमी वेध होने से द्वादशी-युक्त शुद्ध एकादशी उपवास निर्धारित।'
          : hasDashamiOverlap
            ? 'दशमी वेध सूर्योदय के समीप है (स्मार्त पक्ष) — वैष्णव परंपरा अगले दिन द्वादशी-युक्त उपवास चुनती है।'
            : 'शुद्ध एकादशी (दशमी वेध रहित) — स्मार्त व वैष्णव दोनों परंपराओं के लिए समान।',
        dashamiCautionEn: vaishnavaShifted
          ? 'Vaishnava rule applied: Dashami overlapped Arunodaya on the preceding day, shifting observance to the pure Dwadashi-linked day.'
          : hasDashamiOverlap
            ? 'Dashami ends near Arunodaya (Smarta); Vaishnava tradition shifts observance to next day.'
            : 'Shuddha Ekadashi (free of Dashami overlap) — identical for Smarta & Vaishnava schools.',
        deityHi: 'भगवान श्रीहरि विष्णु',
        mantraHi: 'ॐ नमो भगवते वासुदेवाय',
        paranaFoodHi: 'तुलसी दल व शुद्ध जल के साथ सात्विक अन्न (आँवला / खिचड़ी) से पारण करें।',
        paranaFoodEn: 'Break fast humbly with Tulsi water and sattvic warm meal.',
        ekadashiSchoolApplied: ekadashiSchool,
      });
    } else if (kind === 'pradosh') {
      // सूर्यास्तोत्तरं त्रिमुहूर्तं प्रदोषः (धर्मसिन्धु पृ. 9): सूर्यास्त के बाद 144 मिनट
      const pradoshStart = vratP.sunsetMinutes;
      const pradoshEnd = vratP.sunsetMinutes + 144;
      const paranaStart = paranaP.sunriseMinutes;
      const paranaEnd = paranaP.sunriseMinutes + 120;

      results.push({
        id: ev.id,
        kind: 'pradosh',
        titleHi: ev.titleHi,
        titleEn: `${ev.titleHi} (Pradosh)`,
        vratDate,
        vratDateStrHi: formatDateFullHi(vratDate),
        vratWeekdayHi: vratP.weekdayHi,
        paranaDate,
        paranaDateStrHi: formatDateFullHi(paranaDate),
        paranaWeekdayHi: paranaP.weekdayHi,
        sunriseHi,
        sunsetHi,
        tithiNameHi: `${vratP.pakshaHi} · त्रयोदशी`,
        paranaWindowHi: `${formatTimeShortHi(paranaStart)} – ${formatTimeShortHi(paranaEnd)}`,
        paranaWindowEn: `${formatTimeShortHi(paranaStart)} – ${formatTimeShortHi(paranaEnd)}`,
        pujaWindowHi: `प्रदोष वेला: ${formatTimeShortHi(pradoshStart)} – ${formatTimeShortHi(pradoshEnd)}`,
        pujaWindowEn: `Pradosh Kaal: ${formatTimeShortHi(pradoshStart)} – ${formatTimeShortHi(pradoshEnd)}`,
        deityHi: 'भगवान शिव एवं माँ पार्वती',
        mantraHi: 'ॐ नमः शिवाय',
        paranaFoodHi: 'संध्या प्रदोष पूजन के पश्चात सात्विक फलाहार अथवा अगले प्रातः अन्न ग्रहण करें।',
        paranaFoodEn: 'Light sattvic fruit after dusk Shiva Puja or full meal at next sunrise.',
      });
    } else {
      const moonRiseStr =
        vratP.moonriseMinutes !== null
          ? formatTimeShortHi(vratP.moonriseMinutes)
          : sunsetHi;
      results.push({
        id: ev.id,
        kind: 'purnima',
        titleHi: ev.titleHi,
        titleEn: `${ev.titleHi} (Purnima)`,
        vratDate,
        vratDateStrHi: formatDateFullHi(vratDate),
        vratWeekdayHi: vratP.weekdayHi,
        paranaDate,
        paranaDateStrHi: formatDateFullHi(paranaDate),
        paranaWeekdayHi: paranaP.weekdayHi,
        sunriseHi,
        sunsetHi,
        tithiNameHi: 'शुक्ल पक्ष · पूर्णिमा',
        paranaWindowHi: `${formatTimeShortHi(paranaP.sunriseMinutes)} – ${formatTimeShortHi(paranaP.sunriseMinutes + 120)}`,
        paranaWindowEn: `${formatTimeShortHi(paranaP.sunriseMinutes)} – ${formatTimeShortHi(paranaP.sunriseMinutes + 120)}`,
        pujaWindowHi: `सत्यनारायण कथा एवं चन्द्रोदय अर्घ्य (${moonRiseStr})`,
        pujaWindowEn: `Satyanarayan Katha & Moonrise Arghya (${moonRiseStr})`,
        deityHi: 'भगवान सत्यनारायण व चन्द्र देव',
        mantraHi: 'ॐ सों सोमाय नमः',
        paranaFoodHi: 'चन्द्र दर्शन व सत्यनारायण प्रसाद ग्रहण कर अथवा अगले प्रातः पारण करें।',
        paranaFoodEn: 'Partake prasad after moonrise arghya or next morning after sunrise.',
      });
    }
  }

  if (ownTexts) return results;
  return results.map((e) => ({
    ...e,
    deityHi: '', mantraHi: '', paranaFoodHi: '', paranaFoodEn: '',
    // प्रदोष की वेला समय है; बाकी दो में ऐप की बताई पूजा थी
    ...(e.kind === 'pradosh' ? {} : { pujaWindowHi: '', pujaWindowEn: '' }),
  }));
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIcsDate(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
}

export function buildVratParanaIcs(entry: VratParanaEntry, cityName: string): string {
  const vratStart = toIcsDate(entry.vratDate);
  const vratEnd = toIcsDate(entry.paranaDate);
  const paranaEnd = toIcsDate(addDays(entry.paranaDate, 1));
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstroPI Surya Panchang//Vrat Parana//EN',
    'BEGIN:VEVENT',
    `UID:vrat-${entry.id}-${vratStart}@astropi.local`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${vratStart}`,
    `DTEND;VALUE=DATE:${vratEnd}`,
    `SUMMARY:${entry.titleHi} (${cityName})`,
    `DESCRIPTION:${[entry.pujaWindowHi, entry.mantraHi].filter(Boolean).join(' | ') || entry.tithiNameHi}`,
    'END:VEVENT',
    'BEGIN:VEVENT',
    `UID:parana-${entry.id}-${vratEnd}@astropi.local`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;VALUE=DATE:${vratEnd}`,
    `DTEND;VALUE=DATE:${paranaEnd}`,
    `SUMMARY:पारण: ${entry.titleHi} (${entry.paranaWindowHi})`,
    `DESCRIPTION:${[entry.paranaFoodHi, entry.harivasaraNoteHi].filter(Boolean).join(' ') || entry.paranaWindowHi}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
