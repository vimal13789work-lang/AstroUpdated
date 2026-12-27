import { NATURAL_FRIENDS as PLANET_FRIENDS, NATURAL_ENEMIES as PLANET_ENEMIES } from './grahaMaitri';
import { tzOffsetAtLocal, wallDate } from './cityTime';
import {
  BirthMoonPosition,
  HINDI_MONTHS_GREGORIAN,
  getBirthMoonPosition,
} from './vedicPanchang';

export type DashaPlanetKey =
  | 'ketu'
  | 'venus'
  | 'sun'
  | 'moon'
  | 'mars'
  | 'rahu'
  | 'jupiter'
  | 'saturn'
  | 'mercury';

export interface DashaPlanetMeta {
  key: DashaPlanetKey;
  nameHi: string;
  symbol: string;
  years: number;
  deityHi: string;
  elementHi: string;
  mahadashaThemeHi: string;
  mahadashaImpactHi: string;
  antardashaNuanceHi: string;
  sadhanaUpayaHi: string;
  mantraHi: string;
}

// Classical Parashari Vimshottari order starting from Ashwini (index 0 = Ketu)
export const VIMSHOTTARI_PLANETS: DashaPlanetMeta[] = [
  {
    key: 'ketu',
    nameHi: 'केतु',
    symbol: '☋',
    years: 7,
    deityHi: 'भगवान गणेश एवं मोक्ष तत्व',
    elementHi: 'सूक्ष्म अग्नि',
    mahadashaThemeHi: 'अंतर्मुखी वैराग्य, सूक्ष्म बोध एवं आत्म-अन्वेषण',
    mahadashaImpactHi:
      'केतु महादशा बाहरी कोलाहल से मन को भीतर की ओर मोड़ती है। यह अवधि अनावश्यक मोह त्यागकर गहरे आत्म-ज्ञान, ध्यान, शोध और आध्यात्मिक परिपक्वता प्राप्त करने का श्रेष्ठ काल होती है।',
    antardashaNuanceHi:
      'केतु अन्तर्दशा में पुराने बंधनों व व्यर्थ चिंताओं से अनासक्ति बढ़ती है और अंतर्ज्ञान (अंतःप्रेरणा) तीव्र होता है।',
    sadhanaUpayaHi:
      'प्रतिदिन 10 मिनट शांत मौन ध्यान करें, श्री गणेश जी का स्मरण करें तथा मूक जीवों को भोजन अर्पित करें।',
    mantraHi: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः।',
  },
  {
    key: 'venus',
    nameHi: 'शुक्र',
    symbol: '♀',
    years: 20,
    deityHi: 'माँ महालक्ष्मी',
    elementHi: 'जल तत्व',
    mahadashaThemeHi: 'सौंदर्य बोध, करुणा, सृजन एवं सात्विक समृद्धि',
    mahadashaImpactHi:
      'शुक्र महादशा जीवन में कला, सद्भाव, संबंधों की मधुरता और रचनात्मक विस्तार लाती है। आध्यात्मिक दृष्टि से यह काल भोग के बजाय कृतज्ञता, सौंदर्य-सम्मान और हृदय की कोमलता विकसित करने का अवसर देता है।',
    antardashaNuanceHi:
      'शुक्र अन्तर्दशा पारिवारिक सौहार्द, कलात्मक रुचि, मानसिक प्रसन्नता और सहयोगी वातावरण को प्रबल करती है।',
    sadhanaUpayaHi:
      'शुक्रवार को स्वच्छता व सात्विक दान का नियम रखें, वाणी में मधुरता बनाए रखें और माँ लक्ष्मी का शांत स्मरण करें।',
    mantraHi: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः।',
  },
  {
    key: 'sun',
    nameHi: 'सूर्य',
    symbol: '☉',
    years: 6,
    deityHi: 'भगवान सूर्य नारायण',
    elementHi: 'तेज (अग्नि)',
    mahadashaThemeHi: 'आत्मबल, सत्यनिष्ठा, नेतृत्व एवं स्पष्ट उद्देश्य',
    mahadashaImpactHi:
      'सूर्य महादशा आत्मा के तेज, स्वाभिमान और धर्मसम्मत उत्तरदायित्व को जागृत करती है। यह छह वर्ष का काल अहंकार को विनम्र नेतृत्व में बदलने और जीवन में स्पष्ट दिशा स्थापित करने के लिए अत्यंत प्रभावशाली होता है।',
    antardashaNuanceHi:
      'सूर्य अन्तर्दशा आत्मविश्वास, निर्णय-क्षमता, अनुशासन और सार्वजनिक प्रतिष्ठा में नई ऊर्जा का संचार करती है।',
    sadhanaUpayaHi:
      'प्रातः उदीयमान सूर्य को तांबे के पात्र से अर्घ्य दें, आदित्य हृदय स्तोत्र पढ़ें और पिता व गुरुजनों का सम्मान करें।',
    mantraHi: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः।',
  },
  {
    key: 'moon',
    nameHi: 'चन्द्र',
    symbol: '☽',
    years: 10,
    deityHi: 'भगवान शिव एवं माँ गौरी',
    elementHi: 'जल तत्व',
    mahadashaThemeHi: 'मन की निर्मलता, संवेदनशीलता एवं पोषण भाव',
    mahadashaImpactHi:
      'चन्द्र महादशा भावनात्मक गहराई, कल्पनाशक्ति और परिवार के प्रति करुणा को प्रबल करती है। इस अवधि में मन की चंचलता को शांत कर ध्यान और भक्ति द्वारा स्थायी मानसिक शांति पाना सबसे बड़ा आध्यात्मिक लाभ है।',
    antardashaNuanceHi:
      'चन्द्र अन्तर्दशा में संवेदनशीलता, अंतर्मन की शांति, यात्रा और आत्मीय संबंधों की मधुरता प्रमुख रहती है।',
    sadhanaUpayaHi:
      'सोमवार को भगवान शिव को शुद्ध जल अर्पित करें, रात्रि में शांत प्राणायाम करें और माता का आशीर्वाद लें।',
    mantraHi: 'ॐ श्रां श्रीं श्रौं सः चन्द्रमसे नमः।',
  },
  {
    key: 'mars',
    nameHi: 'मंगल',
    symbol: '♂',
    years: 7,
    deityHi: 'श्री हनुमान जी एवं स्वामी कार्तिकेय',
    elementHi: 'अग्नि तत्व',
    mahadashaThemeHi: 'साहस, संकल्प-शक्ति एवं अनुशासित कर्मयोग',
    mahadashaImpactHi:
      'मंगल महादशा प्रचंड ऊर्जा, निर्भयता और कठिन चुनौतियों का सामना करने का सामर्थ्य प्रदान करती है। आध्यात्मिक रूप से यह चरण क्रोध व जल्दबाज़ी पर संयम रखकर अपनी शक्ति को सेवा और रचनात्मक संकल्प में लगाने की शिक्षा देता है।',
    antardashaNuanceHi:
      'मंगल अन्तर्दशा सक्रियता, पहल करने की क्षमता और लंबित कार्यों को गति से पूर्ण करने का उत्साह देती है।',
    sadhanaUpayaHi:
      'नियमित सूर्य नमस्कार या व्यायाम करें, श्री हनुमान चालीसा का पाठ करें और संवाद में धैर्य बनाए रखें।',
    mantraHi: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः।',
  },
  {
    key: 'rahu',
    nameHi: 'राहु',
    symbol: '☊',
    years: 18,
    deityHi: 'माँ सरस्वती एवं माँ दुर्गा',
    elementHi: 'वायु तत्व',
    mahadashaThemeHi: 'नवीन क्षितिज, रूपांतरण एवं विवेक की परीक्षा',
    mahadashaImpactHi:
      'राहु महादशा पारंपरिक सीमाओं से बाहर निकलकर नवीन प्रयोग, आधुनिक ज्ञान और तीव्र बदलावों का अनुभव कराती है। इस काल का सच्चा आध्यात्मिक सार भ्रम से बचकर सजग विवेक, सरलता और जमीनी स्थिरता बनाए रखना है।',
    antardashaNuanceHi:
      'राहु अन्तर्दशा अप्रत्याशित अवसर, नए दृष्टिकोण और मन में तीव्र जिज्ञासा उत्पन्न करती है — सजगता अत्यंत आवश्यक रहती है।',
    sadhanaUpayaHi:
      'दैनिक दिनचर्या नियमित रखें, माँ दुर्गा या सरस्वती का ध्यान करें और भ्रामक सूचनाओं से दूरी बनाए रखें।',
    mantraHi: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः।',
  },
  {
    key: 'jupiter',
    nameHi: 'बृहस्पति',
    symbol: '♃',
    years: 16,
    deityHi: 'भगवान विष्णु एवं देवगुरु बृहस्पति',
    elementHi: 'आकाश तत्व',
    mahadashaThemeHi: 'प्रज्ञा, धर्मनिष्ठा, स्वाध्याय एवं सात्विक विस्तार',
    mahadashaImpactHi:
      'बृहस्पति महादशा ज्ञान, नैतिकता, उदारता और आध्यात्मिक उत्थान का सर्वाधिक कल्याणकारी काल मानी गई है। यह अवधि गुरु-कृपा, उच्च शिक्षा, सन्मार्ग पर स्थिरता और समाज के कल्याण में योगदान की प्रेरणा देती है।',
    antardashaNuanceHi:
      'बृहस्पति अन्तर्दशा जीवन में आशावाद, सही मार्गदर्शन, धार्मिक रुचि और संतुलित निर्णय-क्षमता को सशक्त करती है।',
    sadhanaUpayaHi:
      'गुरुवार को स्वाध्याय (गीता या उपनिषद पठन) करें, हल्दी का तिलक धारण करें और विद्या-दान में सहयोग दें।',
    mantraHi: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः।',
  },
  {
    key: 'saturn',
    nameHi: 'शनि',
    symbol: '♄',
    years: 19,
    deityHi: 'भगवान शिव एवं श्री हनुमान जी',
    elementHi: 'वायु तत्व',
    mahadashaThemeHi: 'धैर्य, कर्म-शुद्धि, विनम्रता एवं स्थायी परिपक्वता',
    mahadashaImpactHi:
      'शनि महादशा जीवन के सबसे महान गुरु की भाँति अनुशासन, सत्यनिष्ठा और दीर्घकालिक परिश्रम की शिक्षा देती है। यह उन्नीस वर्ष का काल सतही दिखावे को हटाकर भीतर से अडिग, शांत और न्यायप्रिय व्यक्तित्व गढ़ता है।',
    antardashaNuanceHi:
      'शनि अन्तर्दशा कार्यों में क्रमबद्धता, धैर्यपूर्ण प्रयास और पुराने कर्तव्यों को जिम्मेदारी से निभाने का संकेत देती है।',
    sadhanaUpayaHi:
      'शनिवार को सायं तिल के तेल का दीप जलाएँ, श्रमजीवी व वृद्धजनों की विनम्र सहायता करें और नियमित ध्यान करें।',
    mantraHi: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः।',
  },
  {
    key: 'mercury',
    nameHi: 'बुध',
    symbol: '☿',
    years: 17,
    deityHi: 'भगवान विष्णु एवं श्री गणेश',
    elementHi: 'पृथ्वी तत्व',
    mahadashaThemeHi: 'विवेक, संवाद-कौशल, अध्ययन एवं बौद्धिक संतुलन',
    mahadashaImpactHi:
      'बुध महादशा तीव्र बुद्धि, सीखने की ललक, लेखन, व्यापारिक सूझबूझ और सौम्य संवाद का विकास करती है। आध्यात्मिक दृष्टि से यह काल केवल तर्क-वितर्क के स्थान पर शांत प्रज्ञा और सत्य वचन को जीवन में उतारने का अवसर देता है।',
    antardashaNuanceHi:
      'बुध अन्तर्दशा नई विद्या सीखने, विचारों को स्पष्ट रूप से व्यक्त करने और बौद्धिक कार्यों में दक्षता लाती है।',
    sadhanaUpayaHi:
      'बुधवार को भगवान विष्णु सहस्रनाम या गणेश स्तुति करें, प्रकृति में समय बिताएँ और सार्थक स्वाध्याय करें।',
    mantraHi: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः।',
  },
];

export interface BirthInputProfile {
  birthDateStr: string; // YYYY-MM-DD
  birthTimeStr: string; // HH:MM
  cityId: string;
  cityNameHi: string;
  tzOffset: number;
  isDefault: boolean;
}

export interface AntardashaPeriod {
  planet: DashaPlanetMeta;
  startDate: Date;
  endDate: Date;
  startStrHi: string;
  endStrHi: string;
  isActive: boolean;
  progressPct: number;
}

export interface MahadashaPeriod {
  planet: DashaPlanetMeta;
  startDate: Date;
  endDate: Date;
  startStrHi: string;
  endStrHi: string;
  durationYears: number;
  isBirthBalance: boolean;
  isActive: boolean;
  progressPct: number;
  antardashas: AntardashaPeriod[];
}

export interface DashaElapsedMetrics {
  elapsedPctExact: number; // 0.0..100.0 (1 decimal place)
  remainingPctExact: number; // 0.0..100.0
  elapsedDurationHi: string;
  remainingDurationHi: string;
  totalDurationHi: string;
  elapsedDays: number;
  totalDays: number;
}

export interface VimshottariResult {
  birthMoon: BirthMoonPosition;
  birthBalanceLabelHi: string;
  birthBalanceBreakdown?: {
    nakshatraNameHi: string;
    nakshatraPada: number;
    degRemainingInNakshatra: number;
    years: number;
    months: number;
    days: number;
  };
  referenceDateStrHi: string;
  mahadashas: MahadashaPeriod[];
  activeMahadasha: MahadashaPeriod;
  activeAntardasha: AntardashaPeriod;
  activePratyantardasha: {
    planet: DashaPlanetMeta;
    startDate: Date;
    endDate: Date;
    startStrHi: string;
    endStrHi: string;
  };
  activePratyantardashas: AntardashaPeriod[];
  activeSookshmaDasha?: {
    planet: DashaPlanetMeta;
    startDate: Date;
    endDate: Date;
    startStrHi: string;
    endStrHi: string;
  };
  activeSookshmaDashas?: AntardashaPeriod[];
  remainingMahaHi: string;
  remainingAntarHi: string;
  mahaElapsed: DashaElapsedMetrics;
  antarElapsed: DashaElapsedMetrics;
  pratyantarElapsed: DashaElapsedMetrics;
  sookshmaElapsed?: DashaElapsedMetrics;
  spiritualSynthesisHi: string;
}

const MS_PER_YEAR = 365.2425 * 24 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface Period { startDate: Date; endDate: Date; startStrHi: string; endStrHi: string }
/** सारी तारीखें जन्म के शहर की घड़ी में; फ़ोन किसी भी देश के समय पर हो, तारीख वही रहे */
function onBirthClock(r: VimshottariResult, tzOffset: number): VimshottariResult {
  const seen = new Set<object>();
  const fix = (p: Period | undefined) => {
    if (!p || seen.has(p)) return;
    seen.add(p);
    p.startDate = wallDate(p.startDate.getTime(), tzOffset);
    p.endDate = wallDate(p.endDate.getTime(), tzOffset);
    p.startStrHi = formatShortHindiDate(p.startDate);
    p.endStrHi = formatShortHindiDate(p.endDate);
  };
  for (const m of r.mahadashas) {
    fix(m);
    m.antardashas.forEach(fix);
  }
  [r.activeMahadasha, r.activeAntardasha, r.activePratyantardasha, r.activeSookshmaDasha].forEach(fix);
  r.activePratyantardashas.forEach(fix);
  r.activeSookshmaDashas?.forEach(fix);
  return r;
}

export function formatShortHindiDate(date: Date): string {
  const d = date.getDate();
  const m = HINDI_MONTHS_GREGORIAN[date.getMonth()];
  const y = date.getFullYear();
  return `${d} ${m} ${y}`;
}

function formatDurationYMD(ms: number): string {
  const totalDays = Math.max(0, Math.round(ms / MS_PER_DAY));
  const years = Math.floor(totalDays / 365.2425);
  const remAfterYears = Math.max(0, Math.round(totalDays - years * 365.2425));
  const months = Math.floor(remAfterYears / 30.437);
  const days = Math.max(0, Math.round(remAfterYears - months * 30.437));

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} वर्ष`);
  if (months > 0) parts.push(`${months} माह`);
  if (years === 0 && days > 0) parts.push(`${days} दिन`);
  if (parts.length === 0) return '1 दिन से कम';
  return parts.join(' ');
}

function buildPhaseSynthesisHi(maha: DashaPlanetMeta, antar: DashaPlanetMeta): string {
  if (maha.key === antar.key) {
    return `वर्तमान में ${maha.nameHi} की स्व-अन्तर्दशा (महादशा व अन्तर्दशा दोनों के स्वामी ${maha.nameHi}) सक्रिय है। इस संयोग में ${maha.nameHi} का मूल आध्यात्मिक संदेश — “${maha.mahadashaThemeHi}” — सर्वाधिक स्पष्टता से अनुभव होता है। आत्म-सजगता और नियमित साधना से इस चक्र की नींव अत्यंत सुदृढ़ बनती है।`;
  }
  return `${maha.nameHi} महादशा के दीर्घकालिक प्रवाह (${maha.mahadashaThemeHi}) के भीतर वर्तमान ${antar.nameHi} अन्तर्दशा एक विशिष्ट आंतरिक लय जोड़ रही है। जहाँ ${maha.nameHi} आपको व्यापक जीवन-दृष्टि दे रहा है, वहीं ${antar.nameHi} इस वर्तमान चरण में ${antar.elementHi} तत्व और ${antar.deityHi} की कृपा से व्यावहारिक संतुलन व परिपक्वता का अवसर प्रदान कर रहा है।`;
}

export function calculateVimshottariDasha(
  profile: BirthInputProfile,
  referenceDate: Date
): VimshottariResult {
  const [yStr, mStr, dStr] = profile.birthDateStr.split('-');
  const [hhStr, mmStr, ssStr] = profile.birthTimeStr.split(':');

  const parsedY = Number(yStr);
  const bYear =
    Number.isFinite(parsedY) && parsedY >= 1700 && parsedY <= 2300
      ? Math.trunc(parsedY)
      : 1995;
  const parsedM = Number(mStr);
  const bMonth = Number.isFinite(parsedM) ? Math.max(1, Math.min(12, Math.trunc(parsedM))) : 8;
  const parsedD = Number(dStr);
  const bDay = Number.isFinite(parsedD) ? Math.max(1, Math.min(31, Math.trunc(parsedD))) : 15;
  const parsedH = hhStr !== undefined && hhStr !== '' ? Number(hhStr) : NaN;
  const bHour = Number.isFinite(parsedH) ? Math.max(0, Math.min(23, Math.trunc(parsedH))) : 8;
  const parsedMin = mmStr !== undefined && mmStr !== '' ? Number(mmStr) : NaN;
  const bMin = Number.isFinite(parsedMin) ? Math.max(0, Math.min(59, Math.trunc(parsedMin))) : 30;
  const parsedSec = ssStr !== undefined && ssStr !== '' ? Number(ssStr) : NaN;
  const bSec = Number.isFinite(parsedSec) ? Math.max(0, Math.min(59, Math.trunc(parsedSec))) : 0;
  const localMinutes = bHour * 60 + bMin + bSec / 60;

  const tzOffset = tzOffsetAtLocal(profile.cityId, profile.tzOffset, bYear, bMonth, bDay, localMinutes);
  const birthMoon = getBirthMoonPosition(bYear, bMonth, bDay, localMinutes, tzOffset);

  // Convert local birth date/time (to second precision) to UTC timestamp
  const birthMs =
    Date.UTC(bYear, bMonth - 1, bDay, bHour, bMin, bSec) - tzOffset * 3600000;
  // Reference evaluation timestamp at noon of selected date
  const refMs = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
    12,
    0
  ) - profile.tzOffset * 3600000;

  // Determine starting planet index in 9-planet Vimshottari sequence
  const startLordIdx = birthMoon.nakshatraIndex % 9;
  const startPlanet = VIMSHOTTARI_PLANETS[startLordIdx];
  const remainingFraction = 1 - birthMoon.elapsedFractionInNakshatra;
  const birthBalanceMs = remainingFraction * startPlanet.years * MS_PER_YEAR;
  const virtualStartMs = birthMs - birthMoon.elapsedFractionInNakshatra * startPlanet.years * MS_PER_YEAR;

  const mahadashas: MahadashaPeriod[] = [];
  let cursorMs = virtualStartMs;

  // Compute full 120-year cycle (9 Mahadashas; if referenceDate is >120y after birth, cycle wraps gracefully)
  for (let i = 0; i < 9; i++) {
    const planetIdx = (startLordIdx + i) % 9;
    const planet = VIMSHOTTARI_PLANETS[planetIdx];
    const fullMahaMs = planet.years * MS_PER_YEAR;
    const rawStartMs = cursorMs;
    const rawEndMs = cursorMs + fullMahaMs;
    const displayStartMs = i === 0 ? birthMs : rawStartMs;
    const displayEndMs = rawEndMs;

    const isMahaActive = refMs >= displayStartMs && refMs < displayEndMs;
    const mahaSpan = Math.max(1, displayEndMs - displayStartMs);
    const mahaProgressPct = isMahaActive
      ? Math.max(0, Math.min(100, Math.round(((refMs - displayStartMs) / mahaSpan) * 100)))
      : refMs >= displayEndMs
      ? 100
      : 0;

    // Calculate 9 Antardashas within this Mahadasha
    const antardashas: AntardashaPeriod[] = [];
    let antarCursorMs = rawStartMs;

    for (let j = 0; j < 9; j++) {
      const antarIdx = (planetIdx + j) % 9;
      const antarPlanet = VIMSHOTTARI_PLANETS[antarIdx];
      const antarMs = ((planet.years * antarPlanet.years) / 120) * MS_PER_YEAR;
      const aRawStart = antarCursorMs;
      const aRawEnd = antarCursorMs + antarMs;
      antarCursorMs = aRawEnd;

      // Skip Antardashas that ended completely before birth
      if (i === 0 && aRawEnd <= birthMs) {
        continue;
      }

      const aDisplayStart = i === 0 && aRawStart < birthMs ? birthMs : aRawStart;
      const aDisplayEnd = aRawEnd;
      const isAntarActive = isMahaActive && refMs >= aDisplayStart && refMs < aDisplayEnd;
      const aSpan = Math.max(1, aDisplayEnd - aDisplayStart);
      const aProgressPct = isAntarActive
        ? Math.max(0, Math.min(100, Math.round(((refMs - aDisplayStart) / aSpan) * 100)))
        : refMs >= aDisplayEnd
        ? 100
        : 0;

      const sDate = new Date(aDisplayStart);
      const eDate = new Date(aDisplayEnd);

      antardashas.push({
        planet: antarPlanet,
        startDate: sDate,
        endDate: eDate,
        startStrHi: formatShortHindiDate(sDate),
        endStrHi: formatShortHindiDate(eDate),
        isActive: isAntarActive,
        progressPct: aProgressPct,
      });
    }

    const msDate = new Date(displayStartMs);
    const meDate = new Date(displayEndMs);

    const actualDurationYears =
      i === 0
        ? Math.max(0.1, Math.round(((displayEndMs - displayStartMs) / MS_PER_YEAR) * 10) / 10)
        : planet.years;

    mahadashas.push({
      planet,
      startDate: msDate,
      endDate: meDate,
      startStrHi: formatShortHindiDate(msDate),
      endStrHi: formatShortHindiDate(meDate),
      durationYears: actualDurationYears,
      isBirthBalance: i === 0,
      isActive: isMahaActive,
      progressPct: mahaProgressPct,
      antardashas,
    });

    cursorMs = rawEndMs;
  }

  // Fallback if referenceDate is before birthDate or beyond 120y
  const activeMahadasha =
    mahadashas.find((m) => m.isActive) ??
    (refMs < birthMs ? mahadashas[0] : mahadashas[mahadashas.length - 1]);

  const activeAntardasha =
    activeMahadasha.antardashas.find((a) => a.isActive) ??
    activeMahadasha.antardashas[0];

  // Compute active Pratyantardasha inside activeAntardasha
  const antarPlanetIdx = VIMSHOTTARI_PLANETS.findIndex((p) => p.key === activeAntardasha.planet.key);
  const fullAntarMs =
    ((activeMahadasha.planet.years * activeAntardasha.planet.years) / 120) * MS_PER_YEAR;
  const antarVirtualStartMs = activeAntardasha.endDate.getTime() - fullAntarMs;

  let pratCursorMs = antarVirtualStartMs;
  const activePratyantardashas: AntardashaPeriod[] = [];
  let activePratyantardasha = {
    planet: activeAntardasha.planet,
    startDate: activeAntardasha.startDate,
    endDate: activeAntardasha.endDate,
    startStrHi: activeAntardasha.startStrHi,
    endStrHi: activeAntardasha.endStrHi,
  };

  for (let k = 0; k < 9; k++) {
    const pIdx = (antarPlanetIdx + k) % 9;
    const pPlanet = VIMSHOTTARI_PLANETS[pIdx];
    const pratMs = (fullAntarMs * pPlanet.years) / 120;
    const pStart = pratCursorMs;
    const pEnd = pratCursorMs + pratMs;
    pratCursorMs = pEnd;

    // Skip Pratyantardashas that ended completely before the active Antardasha display start (e.g. before birth)
    if (pEnd <= activeAntardasha.startDate.getTime()) {
      continue;
    }

    const pDisplayStart = Math.max(pStart, activeAntardasha.startDate.getTime());
    const pDisplayEnd = pEnd;
    const isPratActive = refMs >= pDisplayStart && refMs < pDisplayEnd;
    const pSpan = Math.max(1, pDisplayEnd - pDisplayStart);
    const pProgressPct = isPratActive
      ? Math.max(0, Math.min(100, Math.round(((refMs - pDisplayStart) / pSpan) * 100)))
      : refMs >= pDisplayEnd
      ? 100
      : 0;

    const clampedStart = new Date(pDisplayStart);
    const clampedEnd = new Date(pDisplayEnd);
    const startStrHi = formatShortHindiDate(clampedStart);
    const endStrHi = formatShortHindiDate(clampedEnd);

    activePratyantardashas.push({
      planet: pPlanet,
      startDate: clampedStart,
      endDate: clampedEnd,
      startStrHi,
      endStrHi,
      isActive: isPratActive,
      progressPct: pProgressPct,
    });

    if (isPratActive) {
      activePratyantardasha = {
        planet: pPlanet,
        startDate: clampedStart,
        endDate: clampedEnd,
        startStrHi,
        endStrHi,
      };
    }
  }

  // Compute active Sookshma Dasha (Level 4) inside activePratyantardasha
  const pratPlanetIdx = VIMSHOTTARI_PLANETS.findIndex(
    (p) => p.key === activePratyantardasha.planet.key
  );
  const fullPratMs = (fullAntarMs * activePratyantardasha.planet.years) / 120;
  const pratVirtualStartMs = activePratyantardasha.endDate.getTime() - fullPratMs;

  let sookCursorMs = pratVirtualStartMs;
  const activeSookshmaDashas: AntardashaPeriod[] = [];
  let activeSookshmaDasha = {
    planet: activePratyantardasha.planet,
    startDate: activePratyantardasha.startDate,
    endDate: activePratyantardasha.endDate,
    startStrHi: activePratyantardasha.startStrHi,
    endStrHi: activePratyantardasha.endStrHi,
  };

  for (let s = 0; s < 9; s++) {
    const sIdx = (pratPlanetIdx + s) % 9;
    const sPlanet = VIMSHOTTARI_PLANETS[sIdx];
    const sookMs = (fullPratMs * sPlanet.years) / 120;
    const sStart = sookCursorMs;
    const sEnd = sookCursorMs + sookMs;
    sookCursorMs = sEnd;

    if (sEnd <= activePratyantardasha.startDate.getTime()) {
      continue;
    }

    const sDisplayStart = Math.max(sStart, activePratyantardasha.startDate.getTime());
    const sDisplayEnd = Math.min(sEnd, activePratyantardasha.endDate.getTime());
    const isSookActive = refMs >= sDisplayStart && refMs < sDisplayEnd;
    const sSpan = Math.max(1, sDisplayEnd - sDisplayStart);
    const sProgressPct = isSookActive
      ? Math.max(0, Math.min(100, Math.round(((refMs - sDisplayStart) / sSpan) * 100)))
      : refMs >= sDisplayEnd
      ? 100
      : 0;

    const clampedStart = new Date(sDisplayStart);
    const clampedEnd = new Date(sDisplayEnd);
    const startStrHi = formatShortHindiDate(clampedStart);
    const endStrHi = formatShortHindiDate(clampedEnd);

    activeSookshmaDashas.push({
      planet: sPlanet,
      startDate: clampedStart,
      endDate: clampedEnd,
      startStrHi,
      endStrHi,
      isActive: isSookActive,
      progressPct: sProgressPct,
    });

    if (isSookActive) {
      activeSookshmaDasha = {
        planet: sPlanet,
        startDate: clampedStart,
        endDate: clampedEnd,
        startStrHi,
        endStrHi,
      };
    }
  }
  if (
    activeSookshmaDashas.length > 0 &&
    !activeSookshmaDashas.some((sd) => sd.isActive)
  ) {
    const fallbackSook =
      refMs < activePratyantardasha.startDate.getTime()
        ? activeSookshmaDashas[0]
        : activeSookshmaDashas[activeSookshmaDashas.length - 1];
    activeSookshmaDasha = {
      planet: fallbackSook.planet,
      startDate: fallbackSook.startDate,
      endDate: fallbackSook.endDate,
      startStrHi: fallbackSook.startStrHi,
      endStrHi: fallbackSook.endStrHi,
    };
  }

  const buildElapsedMetrics = (
    startMs: number,
    endMs: number,
    allowSubDay = false
  ): DashaElapsedMetrics => {
    const spanMs = Math.max(allowSubDay ? 60000 : MS_PER_DAY, endMs - startMs);
    const clampedElapsedMs = Math.max(0, Math.min(spanMs, refMs - startMs));
    const remainingMs = Math.max(0, spanMs - clampedElapsedMs);
    const elapsedPctExact = Math.round((clampedElapsedMs / spanMs) * 1000) / 10;
    const remainingPctExact = Math.round((100 - elapsedPctExact) * 10) / 10;
    const totalDays = Math.max(1, Math.round(spanMs / MS_PER_DAY));
    const elapsedDays = Math.max(0, Math.min(totalDays, Math.round(clampedElapsedMs / MS_PER_DAY)));

    return {
      elapsedPctExact,
      remainingPctExact,
      elapsedDurationHi: formatDurationYMD(clampedElapsedMs),
      remainingDurationHi: formatDurationYMD(remainingMs),
      totalDurationHi: formatDurationYMD(spanMs),
      elapsedDays,
      totalDays,
    };
  };

  const mahaElapsed = buildElapsedMetrics(
    activeMahadasha.startDate.getTime(),
    activeMahadasha.endDate.getTime()
  );
  const antarElapsed = buildElapsedMetrics(
    activeAntardasha.startDate.getTime(),
    activeAntardasha.endDate.getTime()
  );
  const pratyantarElapsed = buildElapsedMetrics(
    activePratyantardasha.startDate.getTime(),
    activePratyantardasha.endDate.getTime()
  );
  const sookshmaElapsed = buildElapsedMetrics(
    activeSookshmaDasha.startDate.getTime(),
    activeSookshmaDasha.endDate.getTime(),
    true
  );

  const remainingMahaHi = mahaElapsed.remainingDurationHi;
  const remainingAntarHi = antarElapsed.remainingDurationHi;
  const birthBalanceLabelHi = `${startPlanet.nameHi} — ${formatDurationYMD(birthBalanceMs)}`;

  const totalBalDays = Math.max(0, Math.round(birthBalanceMs / MS_PER_DAY));
  const balYears = Math.floor(totalBalDays / 365.2425);
  const balRemAfterY = Math.max(0, Math.round(totalBalDays - balYears * 365.2425));
  const balMonths = Math.floor(balRemAfterY / 30.437);
  const balDays = Math.max(0, Math.round(balRemAfterY - balMonths * 30.437));
  const degRemainingInNakshatra = Number(
    ((1 - birthMoon.elapsedFractionInNakshatra) * (360 / 27)).toFixed(3)
  );

  return onBirthClock({
    birthMoon,
    birthBalanceLabelHi,
    birthBalanceBreakdown: {
      nakshatraNameHi: birthMoon.nakshatraNameHi,
      nakshatraPada: birthMoon.nakshatraPada,
      degRemainingInNakshatra,
      years: balYears,
      months: balMonths,
      days: balDays,
    },
    referenceDateStrHi: formatShortHindiDate(referenceDate),
    mahadashas,
    activeMahadasha,
    activeAntardasha,
    activePratyantardasha,
    activePratyantardashas,
    activeSookshmaDasha,
    activeSookshmaDashas,
    remainingMahaHi,
    remainingAntarHi,
    mahaElapsed,
    antarElapsed,
    pratyantarElapsed,
    sookshmaElapsed,
    spiritualSynthesisHi: buildPhaseSynthesisHi(
      activeMahadasha.planet,
      activeAntardasha.planet
    ),
  }, profile.tzOffset);
}

// ============================================================================
// DASHA–BHUKTI BEHAVIORAL IMPACTS, LIFESTYLE SUGGESTIONS & REMEDY SYNTHESIS
// ============================================================================

export type DashaHarmonyTier = 'self' | 'harmonious' | 'balanced' | 'sensitive';

export interface DashaBhuktiGuidance {
  mahaKey: DashaPlanetKey;
  antarKey: DashaPlanetKey;
  pairId: string;
  harmonyTier: DashaHarmonyTier;
  harmonyLabelHi: string;
  behaviourSummaryHi: string;
  behavioralShiftHi: string;
  positiveBehaviourHi: string[];
  behaviourWatchoutsHi: string[];
  emotionalToneLabelHi: string;
  emotionalTendenciesHi: string;
  emotionalGroundingHi: string;
  professionalToneLabelHi: string;
  professionalOutlookHi: string;
  professionalFocusHi: string;
  lifestyleSuggestionsHi: string[];
  homeRemedyHi: string;
  precautionNoteHi: string;
  mantraHi: string;
  weekdayHi: string;
  deityHi: string;
}

interface PlanetBehaviourLifestyleSpec {
  weekdayHi: string;
  mahaMindsetHi: string;
  bhuktiTriggerHi: string;
  behavioralShiftHi: string;
  positiveTraitsHi: string[];
  watchoutTraitsHi: string[];
  emotionalToneLabelHi: string;
  emotionalPatternHi: string;
  emotionalGroundingHi: string;
  professionalToneLabelHi: string;
  professionalOutlookHi: string;
  professionalFocusHi: string;
  lifestyleHabitsHi: string[];
  homeRemedyHi: string;
  precautionHi: string;
}

const PLANET_BEHAVIOUR_LIFESTYLE: Record<
  DashaPlanetKey,
  PlanetBehaviourLifestyleSpec
> = {
  sun: {
    weekdayHi: 'रविवार',
    mahaMindsetHi: 'आत्म-गौरव, स्पष्ट नेतृत्व, उत्तरदायित्व और सम्मान की आकांक्षा',
    bhuktiTriggerHi: 'निर्णयों में दृढ़ता, अधिकार की चाह और सार्वजनिक छवि के प्रति सजगता',
    behavioralShiftHi:
      'अनिश्चय से हटकर स्पष्ट निर्णय, सीधी बात कहने और नेतृत्व की भूमिका स्वीकारने की ओर स्वाभाविक बदलाव आता है।',
    positiveTraitsHi: [
      'स्पष्ट लक्ष्य निर्धारण, सत्यनिष्ठा और कठिन दायित्वों का निडर नेतृत्व।',
      'उच्च आत्मविश्वास के साथ समयबद्ध कार्य-संस्कृति और उदार मार्गदर्शन।',
    ],
    watchoutTraitsHi: [
      'मतभेद होने पर अहंकार, अधीरता या दूसरों के विचार अनसुने करने की प्रवृत्ति।',
      'अधिक कार्यभार से चिड़चिड़ापन, आँखों की थकान या अनियमित विश्राम।',
    ],
    emotionalToneLabelHi: 'स्वाभिमानी, ऊर्जावान व सम्मान-संवेदनशील',
    emotionalPatternHi:
      'मन में आत्म-सम्मान और सराहना की अपेक्षा प्रबल रहती है; उपेक्षा या अनावश्यक टोकने पर भीतर शीघ्र उष्णता या खीझ उभर सकती है।',
    emotionalGroundingHi:
      'आलोचना को व्यक्तिगत चुनौती न मानकर सुधार के संकेत की तरह लें और प्रतिदिन ५ मिनट कृतज्ञता अभ्यास करें।',
    professionalToneLabelHi: 'नेतृत्व, पद-प्रतिष्ठा एवं प्रशासनिक उत्कर्ष',
    professionalOutlookHi:
      'कार्यक्षेत्र में उच्च दायित्व, पदोन्नति, सरकारी/प्रशासनिक कार्य या स्वतंत्र नेतृत्व के अवसर बनते हैं। वरिष्ठों से समन्वय रखकर निर्णायक परियोजनाओं में प्रतिष्ठा बढ़ती है।',
    professionalFocusHi:
      'श्रेय साझा करने और टीम को साथ लेकर चलने से दीर्घकालिक करियर स्थिरता व उच्च समर्थन मिलता है।',
    lifestyleHabitsHi: [
      'सूर्योदय के १ घंटे के भीतर जागकर १० मिनट प्रातःकालीन धूप व हल्का प्राणायाम लें।',
      'ताँबे के पात्र का जल पिएँ, दोपहर में संतुलित भोजन करें और रात्रि देर तक जागने से बचें।',
      'टीम या परिवार में आदेश के बजाय संवाद और सराहना की शैली अपनाएँ।',
    ],
    homeRemedyHi:
      'प्रातः ताँबे के लोटे से उगते सूर्य को जल अर्पित करें, रविवार को गुड़-गेहूँ दान करें और पिता/वरिष्ठों का आशीर्वाद लें।',
    precautionHi:
      'क्रोध में कटु वचन बोलने, झूठे वादे करने और सूर्योदय के बाद देर तक सोने से बचें।',
  },
  moon: {
    weekdayHi: 'सोमवार',
    mahaMindsetHi: 'भावनात्मक गहराई, पारिवारिक आत्मीयता, संवेदनशीलता और मानसिक शांति की खोज',
    bhuktiTriggerHi: 'मनःस्थिति में उतार-चढ़ाव, स्मृतियों से जुड़ाव और घरेलू सौहार्द की आवश्यकता',
    behavioralShiftHi:
      'कठोर तर्क के बजाय सौम्यता, देखभाल और सहयोगात्मक संवाद की प्रवृत्ति बढ़ती है — परिवेश का प्रभाव मन पर शीघ्र पड़ता है।',
    positiveTraitsHi: [
      'गहरी सहानुभूति, सौम्य संवाद, कलात्मक कल्पनाशीलता और अपनों की देखभाल का भाव।',
      'अंतर्ज्ञान (Intuition) तीव्र रहता है जिससे संबंधों की सूक्ष्म भावनाएँ सहज समझ आती हैं।',
    ],
    watchoutTraitsHi: [
      'छोटी बातों को हृदय से लगा लेना, अकारण चिंता या निर्णय बार-बार बदलना।',
      'रात्रि में अधिक सोचने (Overthinking) से निद्रा और भावनात्मक ऊर्जा में कमी।',
    ],
    emotionalToneLabelHi: 'संवेदनशील, करुणामय व तरल मनःस्थिति',
    emotionalPatternHi:
      'भावनाएँ गहराई से अनुभव होती हैं; चंद्र-कलाओं व पारिवारिक माहौल के अनुसार उत्साह और उदासी के बीच उतार-चढ़ाव आ सकता है।',
    emotionalGroundingHi:
      'बड़े भावनात्मक निर्णयों को २४ घंटे टालें, पर्याप्त जल पिएँ और रात्रि में शांत प्राणायाम से मन को स्थिर रखें।',
    professionalToneLabelHi: 'जनसंपर्क, सृजनात्मकता एवं सेवा-केंद्रित प्रगति',
    professionalOutlookHi:
      'शिक्षा, परामर्श, जनसंपर्क, डिज़ाइन, स्वास्थ्य, आतिथ्य व ग्राहक-संबंध क्षेत्रों में सराहना मिलती है। काम के माहौल में सौहार्द और विश्वसनीयता आपकी सबसे बड़ी पूँजी बनती है।',
    professionalFocusHi:
      'कार्यस्थल की टिप्पणी को व्यक्तिगत न लें; लिखित कार्य-योजना रखने से मन की चंचलता कार्य-प्रदर्शन को प्रभावित नहीं करती।',
    lifestyleHabitsHi: [
      'पर्याप्त शुद्ध जल पिएँ, रात्रि भोजन हल्का व सूर्यास्त के निकट रखें तथा शीतल आहार संतुलित करें।',
      'सोने से पहले १५ मिनट स्क्रीन बंद कर अनुलोम-विलोम या शांत ध्यान करें।',
      'प्रतिदिन ५ मिनट अपनी भावनाएँ डायरी में लिखकर मन को हल्का रखें।',
    ],
    homeRemedyHi:
      'चाँदी के गिलास में जल पिएँ, सोमवार को भगवान शिव को जल चढ़ाएँ और माता के चरण स्पर्श कर आशीर्वाद लें।',
    precautionHi:
      'भावनात्मक आवेश में बड़े निर्णय लेने, जल की बर्बादी और देर रात तनावपूर्ण चर्चा से बचें।',
  },
  mars: {
    weekdayHi: 'मंगलवार',
    mahaMindsetHi: 'प्रचंड संकल्प-शक्ति, साहसिक पहल, प्रतिस्पर्धा और त्वरित कर्म की ऊर्जा',
    bhuktiTriggerHi: 'लंबित कार्यों को वेग से निपटाने की उत्तेजना और स्पष्टवादिता',
    behavioralShiftHi:
      'प्रतीक्षा या संकोच छोड़कर प्रत्यक्ष पहल, तेज़ कार्यशैली और चुनौतियों से सीधे टकराने का व्यवहार उभरता है।',
    positiveTraitsHi: [
      'निर्भीक निर्णय, बाधाओं से जूझने का साहस और उच्च शारीरिक सक्रियता।',
      'अधूरे लक्ष्यों को समय-सीमा में पूर्ण करने की प्रबल क्रियान्वयन क्षमता।',
    ],
    watchoutTraitsHi: [
      'क्षणिक क्रोध, अधीरता, बहस में जीतने की ज़िद या जल्दबाज़ी में चूक।',
      'अति-परिश्रम या तीखे मसालेदार आहार से रक्तचाप व शरीर में उष्णता बढ़ना।',
    ],
    emotionalToneLabelHi: 'तीव्र, जोशीला व आवेग-प्रवण',
    emotionalPatternHi:
      'मन में उच्च उत्साह और अन्याय के विरुद्ध तुरंत प्रतिक्रिया देने की आग रहती है; धीमी गति या अवरोध से शीघ्र झुँझलाहट आ सकती है।',
    emotionalGroundingHi:
      'तीखी प्रतिक्रिया से पहले १० सेकंड शांत श्वास लें और अतिरिक्त ऊर्जा को व्यायाम या स्पष्ट लक्ष्य-साधना में लगाएँ।',
    professionalToneLabelHi: 'तेज़ क्रियान्वयन, प्रतिस्पर्धा व तकनीकी दक्षता',
    professionalOutlookHi:
      'इंजीनियरिंग, संचालन, उद्यमशीलता, भूमि/संपत्ति, रक्षा, खेल व लक्ष्य-आधारित भूमिकाओं में तीव्र प्रगति संभव है। अटके प्रोजेक्ट्स को पूरा करने के लिए यह श्रेष्ठ समय है।',
    professionalFocusHi:
      'सहकर्मियों से तीखी बहस या जल्दबाज़ी में नौकरी बदलने से बचें; रणनीति के साथ साहस जोड़ने पर बड़ा लाभ होगा।',
    lifestyleHabitsHi: [
      'प्रतिदिन ३० मिनट सूर्य नमस्कार, तेज चाल या शारीरिक व्यायाम से अतिरिक्त अग्नि ऊर्जा को रचनात्मक दिशा दें।',
      'तीखे, तले व उत्तेजक भोजन कम कर ठंडा-संतुलित सात्त्विक आहार लें।',
      'किसी भी तीखी प्रतिक्रिया से पहले १० सेकंड गहरी श्वास लेकर उत्तर दें।',
    ],
    homeRemedyHi:
      'मंगलवार को श्री हनुमान चालीसा पाठ करें, मीठी रोटी/गुड़ का वितरण करें और भाई-बहनों से मधुर व्यवहार रखें।',
    precautionHi:
      'वाहन चलाते समय जल्दबाज़ी, आवेशपूर्ण विवाद और बिना योजना जोखिम भरे निवेश से बचें।',
  },
  mercury: {
    weekdayHi: 'बुधवार',
    mahaMindsetHi: 'बौद्धिक जिज्ञासा, संवाद-कौशल, व्यापारिक सूझबूझ और निरंतर सीखने की प्रवृत्ति',
    bhuktiTriggerHi: 'विश्लेषण, लेखन, नेटवर्किंग और बहु-कार्य (Multitasking) की सक्रियता',
    behavioralShiftHi:
      'व्यवहार अधिक जिज्ञासु, संवादात्मक और विश्लेषणपरक होता है — नए कौशल सीखने व लोगों से जुड़ने की गति बढ़ती है।',
    positiveTraitsHi: [
      'तीव्र समझ, प्रभावी वक्तृत्व कला, समस्या का तार्किक समाधान और विनम्र हाज़िरजवाबी।',
      'नए कौशल, तकनीक, लेखा-जोखा और व्यापारिक अनुबंधों में स्पष्ट दक्षता।',
    ],
    watchoutTraitsHi: [
      'एक साथ अनेक योजनाओं में ध्यान बँटना, तंत्रिका थकान या अति-विश्लेषण से विलंब।',
      'जल्दी बोलने के कारण अनजाने में संवेदनशील बात या व्यंग्य निकल जाना।',
    ],
    emotionalToneLabelHi: 'तार्किक, जिज्ञासु व मानसिक रूप से चंचल',
    emotionalPatternHi:
      'भावनाओं को महसूस करने से पहले उनका विश्लेषण करने की आदत बढ़ती है; एक साथ बहुत विचार चलने से मानसिक थकान या बेचैनी हो सकती है।',
    emotionalGroundingHi:
      'दिन में २० मिनट डिजिटल विराम लेकर हरियाली में टहलें और विचारों को कागज़ पर क्रमबद्ध करें।',
    professionalToneLabelHi: 'व्यापार, संचार, तकनीक व कौशल विस्तार',
    professionalOutlookHi:
      'व्यापार, आईटी, डेटा, वित्त, लेखन, विपणन, परामर्श और नए समझौतों के लिए अत्यंत अनुकूल समय है। प्रस्तुति कौशल और नेटवर्किंग से नई आय या अवसर खुलते हैं।',
    professionalFocusHi:
      'एक साथ अनेक कार्य फैलाने के बजाय ३ मुख्य लक्ष्यों पर केंद्रित रहें और हर अनुबंध की शर्तें ध्यान से जाँचें।',
    lifestyleHabitsHi: [
      'प्रतिदिन सुबह ३ प्राथमिकताएँ लिखित रूप में तय कर एक समय में एक कार्य पूर्ण करें।',
      'हरी पत्तेदार सब्ज़ियाँ, अंकुरित अन्न और पर्याप्त विश्राम से तंत्रिका तंत्र को पोषित रखें।',
      'प्रतिदिन २० मिनट हरियाली में टहलें और डिजिटल शोर से विराम लें।',
    ],
    homeRemedyHi:
      'बुधवार को हरी साबुत मूँग पक्षियों को डालें, तुलसी को जल दें और बहन-कन्याओं का सम्मान करें।',
    precautionHi:
      'बिना पढ़े दस्तावेज़ पर हस्ताक्षर करने, गपशप और अनियमित खान-पान से बचें।',
  },
  jupiter: {
    weekdayHi: 'गुरुवार',
    mahaMindsetHi: 'विवेक, धर्मनिष्ठा, ज्ञान-विस्तार, उदारता और दीर्घकालिक जीवन-दृष्टि',
    bhuktiTriggerHi: 'सही मार्गदर्शन, आशावाद, शिक्षा-स्वाध्याय और नैतिक निर्णयों का उत्कर्ष',
    behavioralShiftHi:
      'तात्कालिक लाभ के बजाय नैतिकता, उदारता, स्वाध्याय और व्यापक जीवन-मूल्यों के अनुरूप आचरण विकसित होता है।',
    positiveTraitsHi: [
      'संतुलित विवेक, क्षमाशीलता, दूरदर्शी योजना और समाज में सम्मानजनक परामर्श भूमिका।',
      'आशावादी दृष्टिकोण से कठिन दौर में भी सही मार्ग और गुरु-सहयोग मिलना।',
    ],
    watchoutTraitsHi: [
      'अति-आत्मविश्वास, शारीरिक आलस्य या बिना माँगे अधिक उपदेश देने की प्रवृत्ति।',
      'मीठे/गरिष्ठ भोजन की अधिकता से वजन या पाचन मंद पड़ना।',
    ],
    emotionalToneLabelHi: 'आशावादी, उदार व संतोषप्रद',
    emotionalPatternHi:
      'मन में विश्वास, धैर्य और सकारात्मक आस्था बनी रहती है; कभी-कभी अधिक आदर्शवाद के कारण दूसरों की व्यावहारिक कमियों से निराशा हो सकती है।',
    emotionalGroundingHi:
      'विनम्र श्रोता बनें और सिद्धांतों के साथ व्यावहारिक लचीलापन बनाए रखें।',
    professionalToneLabelHi: 'ज्ञान-विस्तार, परामर्श, सम्मान एवं दीर्घकालिक उन्नति',
    professionalOutlookHi:
      'शिक्षा, विधि, वित्त, प्रबंधन, अनुसंधान, नेतृत्व और संस्थागत विस्तार में स्थिर व सम्मानजनक उन्नति होती है। अनुभवी गुरु या वरिष्ठ का मार्गदर्शन करियर को नई दिशा देता है।',
    professionalFocusHi:
      'अति-आत्मविश्वास में विवरण न छोड़ें; नई योग्यता या प्रमाणन जोड़ने से दीर्घकालिक लाभ कई गुना बढ़ेगा।',
    lifestyleHabitsHi: [
      'प्रतिदिन १५ मिनट सद्ग्रंथ (गीता, उपनिषद या श्रेष्ठ पुस्तक) का स्वाध्याय नियम बनाएँ।',
      'सुपाच्य, हल्का व समयबद्ध भोजन लें और नियमित प्रातःकालीन भ्रमण रखें।',
      'सप्ताह में एक बार किसी विद्यार्थी या ज़रूरतमंद को ज्ञान/संसाधन से सहयोग दें।',
    ],
    homeRemedyHi:
      'गुरुवार को माथे पर हल्दी या केसर का तिलक लगाएँ, चने की दाल या पीले फल दान करें और पीपल को जल दें।',
    precautionHi:
      'गुरुजनों-बुजुर्गों के प्रति अधीरता, अधूरे वादे और मीठे/आलस्य की अति से बचें।',
  },
  venus: {
    weekdayHi: 'शुक्रवार',
    mahaMindsetHi: 'सौंदर्य बोध, संबंधों की मधुरता, कला-सृजन और संतुलित जीवन-सुख',
    bhuktiTriggerHi: 'दांपत्य सौहार्द, सामाजिक आकर्षण, आराम और रचनात्मक अभिव्यक्ति की वृद्धि',
    behavioralShiftHi:
      'व्यवहार में शिष्टता, कलात्मक रुचि, सुरुचिपूर्ण प्रस्तुति और संबंधों में सामंजस्य साधने की कला निखरती है।',
    positiveTraitsHi: [
      'मधुर आचरण, कलात्मक रुचि, सुरुचिपूर्ण प्रस्तुति और रिश्तों में स्नेह-सहयोग।',
      'कूटनीतिक सौम्यता से कठिन संवादों को भी शांतिपूर्ण निष्कर्ष तक पहुँचाना।',
    ],
    watchoutTraitsHi: [
      'विलासिता या दिखावे पर अनावश्यक खर्च, आरामप्रियता और कार्य टालने की प्रवृत्ति।',
      'संबंधों में अत्यधिक अपेक्षा रखने से अस्थायी असंतोष।',
    ],
    emotionalToneLabelHi: 'स्नेही, सौंदर्यप्रिय व सामंजस्य-प्रेमी',
    emotionalPatternHi:
      'मन प्रेम, प्रशंसा और सुखद वातावरण की ओर आकर्षित रहता है; संबंधों में असंतुलन या रूखेपन से भावनात्मक खिन्नता शीघ्र हो सकती है।',
    emotionalGroundingHi:
      'बाहरी अपेक्षाओं के बजाय कृतज्ञता, कलात्मक सृजन और संतुलित आत्म-संयम से आंतरिक प्रसन्नता बनाए रखें।',
    professionalToneLabelHi: 'रचनात्मकता, साझेदारी एवं समृद्धि विस्तार',
    professionalOutlookHi:
      'डिज़ाइन, मीडिया, कला, फैशन, आतिथ्य, परामर्श, वित्त और ग्राहक-केंद्रित साझेदारियों में विशेष लाभ मिलता है। मधुर व्यवहार व आकर्षक प्रस्तुति से कार्यक्षेत्र में सहयोग बढ़ता है।',
    professionalFocusHi:
      'आरामप्रियता से समय-सीमा न टालें और विलासिता व्यय के बजाय निवेश व बचत का अनुशासन रखें।',
    lifestyleHabitsHi: [
      'घर व कार्य-स्थल को स्वच्छ, सुगंधित व व्यवस्थित रखें — व्यवस्था से शुक्र ऊर्जा प्रबल होती है।',
      'मासिक बचत सीमा तय करें ताकि सुख-सुविधाओं का व्यय आर्थिक संतुलन न बिगाड़े।',
      'संगीत, कला या प्रकृति के बीच रचनात्मक विश्राम को दिनचर्या का हिस्सा बनाएँ।',
    ],
    homeRemedyHi:
      'शुक्रवार को गाय को रोटी/मीठा खिलाएँ, स्वच्छ वस्त्र धारण करें और माँ महालक्ष्मी का स्मरण करें।',
    precautionHi:
      'अस्त-व्यस्त रहन-सहन, दिखावे के लिए ऋण लेने और संबंधों में अविश्वास से बचें।',
  },
  saturn: {
    weekdayHi: 'शनिवार',
    mahaMindsetHi: 'अनुशासन, धैर्य, कर्म-शुद्धि, मितव्ययिता और स्थायी संरचना का निर्माण',
    bhuktiTriggerHi: 'जिम्मेदारियों का बढ़ना, गंभीरता, परिणाम में विलंब पर धैर्य की परीक्षा',
    behavioralShiftHi:
      'चंचलता घटकर गंभीरता, यथार्थवाद, समयनिष्ठा और दीर्घकालिक उत्तरदायित्व निभाने की परिपक्व आदत बनती है।',
    positiveTraitsHi: [
      'अडिग सहनशीलता, यथार्थवादी योजना, समयनिष्ठा और दीर्घकालिक ठोस सफलता।',
      'कठिन परिश्रम और न्यायप्रिय आचरण से स्थायी प्रतिष्ठा व आत्मनिर्भरता।',
    ],
    watchoutTraitsHi: [
      'निराशावाद, एकाकीपन, कार्य टालने का भारीपन या स्वयं व दूसरों के प्रति कठोर आलोचना।',
      'लंबे समय तक बैठने या तनाव से जोड़ों, पीठ व घुटनों में जकड़न।',
    ],
    emotionalToneLabelHi: 'गंभीर, संयत व कर्तव्य-भारित',
    emotionalPatternHi:
      'मन में दायित्वों का बोझ और भविष्य के प्रति सतर्कता अधिक रहती है; परिणाम देर से दिखने पर कभी-कभी एकाकीपन या निराशा का भाव आ सकता है।',
    emotionalGroundingHi:
      'स्वयं के प्रति कठोर आलोचना कम करें, छोटे दैनिक प्रयासों को सराहें और विश्वसनीय मित्रों से संवाद रखें।',
    professionalToneLabelHi: 'दीर्घकालिक संरचना, अनुशासन एवं स्थायी पदोन्नति',
    professionalOutlookHi:
      'यह अवधि त्वरित चमक के बजाय ठोस नींव रखने की है — संचालन, विनिर्माण, कानून, प्रबंधन, तकनीक व सेवा कार्यों में निरंतर परिश्रम से स्थायी अधिकार और विश्वास अर्जित होता है।',
    professionalFocusHi:
      'शॉर्टकट या अधूरे कार्य से बचें; स्पष्ट प्रक्रिया, दस्तावेज़ीकरण और धैर्यपूर्ण निरंतरता आपको दीर्घकालिक विजय दिलाएगी।',
    lifestyleHabitsHi: [
      'कठोर किंतु यथार्थवादी दैनिक समय-सारणी अपनाएँ — प्रातः उठना और कार्य समय पर पूर्ण करना श्रेष्ठ फल देता है।',
      'नियमित स्ट्रेचिंग, योग और गर्म सुपाच्य भोजन से वात-संतुलन व जोड़ों का स्वास्थ्य सुरक्षित रखें।',
      'छोटी दैनिक प्रगति को स्वीकार करें और अधीनस्थों व बुजुर्गों के प्रति विनम्र रहें।',
    ],
    homeRemedyHi:
      'शनिवार सायं पीपल के नीचे सरसों के तेल का दीपक जलाएँ, काले तिल या छाया दान करें और श्रमजीवियों की सहायता करें।',
    precautionHi:
      'शॉर्टकट अपनाने, आलस्य, झूठ बोलने और कामगारों के प्रति कठोर व्यवहार से बचें।',
  },
  rahu: {
    weekdayHi: 'शनिवार / बुधवार',
    mahaMindsetHi: 'नवाचार, महत्वाकांक्षा, पारंपरिक सीमाओं से बाहर विस्तार और तीव्र परिवर्तन',
    bhuktiTriggerHi: 'अप्रत्याशित अवसर, तीव्र जिज्ञासा, भ्रम या अचानक दिशा बदलने की प्रवृत्ति',
    behavioralShiftHi:
      'पारंपरिक ढाँचों से हटकर नवीन प्रयोग, आधुनिक उपकरण अपनाने और तीव्र गति से विस्तार करने की प्रवृत्ति उभरती है।',
    positiveTraitsHi: [
      'आधुनिक तकनीक, शोध, विदेश संपर्क और लीक से हटकर रचनात्मक समाधान की क्षमता।',
      'बड़े लक्ष्यों को साधने का साहस और जटिल परिस्थितियों में चतुर अनुकूलन।',
    ],
    watchoutTraitsHi: [
      'अनिश्चितता से मानसिक उद्वेग, शंका, अनिद्रा या रातोंरात बड़े परिणाम की बेचैनी।',
      'अधिक स्क्रीन समय, सूचना-अतिभार या भ्रामक सलाह से निर्णय भटकना।',
    ],
    emotionalToneLabelHi: 'महत्वाकांक्षी, तीव्र जिज्ञासु व बेचैनी-संवेदनशील',
    emotionalPatternHi:
      'मन में कुछ बड़ा व असाधारण करने की तीव्र प्यास रहती है; अस्पष्टता होने पर अनावश्यक संदेह, बेचैनी या अति-विचार शीघ्र बढ़ सकते हैं।',
    emotionalGroundingHi:
      'अफवाहों व देर रात स्क्रीन से दूरी रखें; हर बड़े विचार को २४ घंटे ठंडे मन से परखें और सरल दिनचर्या निभाएँ।',
    professionalToneLabelHi: 'नवाचार, विदेश/डिजिटल अवसर व अचानक मोड़',
    professionalOutlookHi:
      'आधुनिक तकनीक, डिजिटल मीडिया, शोध, अंतर्राष्ट्रीय संपर्क और अनूठे उद्यमों में अचानक बड़े अवसर मिल सकते हैं। हालांकि कार्यक्षेत्र की राजनीति व अति-महत्वाकांक्षी वादों से सतर्क रहना आवश्यक है।',
    professionalFocusHi:
      'तथ्यों और लिखित अनुबंध पर ही भरोसा करें; बिना जाँचे जोखिम भरे निवेश या त्वरित लाभ प्रस्तावों से दूर रहें।',
    lifestyleHabitsHi: [
      'प्रतिदिन निश्चित समय पर रसोई में बैठकर शांत सात्त्विक भोजन करें — यह राहु को तुरंत संतुलित करता है।',
      'रात्रि १० बजे के बाद मोबाइल/समाचार बंद कर १० मिनट धीमी श्वास-साधना करें।',
      'किसी भी बड़े निवेश या बदलाव से पहले २४ घंटे रुककर किसी अनुभवी व्यक्ति से तथ्य सत्यापित करें।',
    ],
    homeRemedyHi:
      'घर की छत व कोनों से कबाड़ हटाएँ, पक्षियों को सतनाजा डालें और माँ दुर्गा या सरस्वती का नियमित स्मरण करें।',
    precautionHi:
      'अफ़वाहों, जुए/त्वरित लाभ योजनाओं, रात्रि जागरण और घर में टूटे इलेक्ट्रॉनिक्स रखने से बचें।',
  },
  ketu: {
    weekdayHi: 'मंगलवार / गुरुवार',
    mahaMindsetHi: 'अंतर्मुखी चिंतन, अनासक्ति, सूक्ष्म सत्य की खोज और आध्यात्मिक परिपक्वता',
    bhuktiTriggerHi: 'बाहरी दिखावे से विरक्ति, एकांत प्रियता और अचानक आंतरिक स्पष्टता',
    behavioralShiftHi:
      'सतही कोलाहल व दिखावे से मन हटकर गहराई, सादगी, सूक्ष्म निरीक्षण और आंतरिक अर्थ खोजने की ओर मुड़ता है।',
    positiveTraitsHi: [
      'गहन एकाग्रता, शोध-विश्लेषण, निस्वार्थ सेवा और मानसिक मोह से मुक्ति का बोध।',
      'कोलाहल के बीच भी शांत, निष्पक्ष और अंतर्ज्ञान-युक्त दृष्टिकोण।',
    ],
    watchoutTraitsHi: [
      'अचानक कार्य या संबंधों से मन उचट जाना, संवाद कम करना या बिना बताए दूरी बनाना।',
      'भविष्य को लेकर अस्पष्ट उदासीनता या व्यावहारिक विवरणों की अनदेखी।',
    ],
    emotionalToneLabelHi: 'अंतर्मुखी, शांत व अनासक्त',
    emotionalPatternHi:
      'मन एकांत और सार्थक संवाद चाहता है; कभी-कभी बिना स्पष्ट कारण के विरक्ति या अपनों से दूरी का एहसास उभर सकता है।',
    emotionalGroundingHi:
      'आंतरिक ध्यान के साथ परिवार व विश्वसनीय मित्रों से नियमित सौम्य संपर्क बनाए रखें — मौन को दूरी न बनने दें।',
    professionalToneLabelHi: 'शोध, विशेषज्ञता, आंतरिक पुनर्मूल्यांकन व सार्थक कार्य',
    professionalOutlookHi:
      'गहन शोध, आध्यात्मिक/शिक्षा कार्य, चिकित्सा, डेटा-विश्लेषण और विशेषज्ञ भूमिकाओं में सूक्ष्म अंतर्दृष्टि से उत्कृष्ट परिणाम मिलते हैं। पद-प्रदर्शन के बजाय कार्य की गुणवत्ता व सार्थकता मुख्य प्रेरणा बनती है।',
    professionalFocusHi:
      'वैराग्य या तात्कालिक असंतोष में अचानक नौकरी या प्रोजेक्ट न छोड़ें; स्पष्ट वैकल्पिक योजना के बाद ही बदलाव करें।',
    lifestyleHabitsHi: [
      'प्रातः १०–१५ मिनट मौन ध्यान या प्राणायाम के बाद दिन के ३ व्यावहारिक कार्य अवश्य लिखें।',
      'एकांत के साथ परिवार व विश्वसनीय मित्रों से नियमित सौम्य संवाद बनाए रखें।',
      'स्वच्छ, सादा जीवनशैली और नंगे पाँव प्राकृतिक भूमि पर थोड़ा चलना मानसिक स्थिरता देता है।',
    ],
    homeRemedyHi:
      'प्रतिदिन कुत्ते या मूक पशुओं को रोटी खिलाएँ, श्री गणेश जी का स्मरण करें और माथे पर हल्दी तिलक लगाएँ।',
    precautionHi:
      'आवेश या वैराग्य में आकर नौकरी/रिश्ते अचानक तोड़ने और स्वयं को पूर्णतः अलग-थलग करने से बचें।',
  },
};

// Classical Parashari Natural Planetary Friendship Matrix (Mitra / Sama / Shatru)


function getPairHarmony(
  mahaKey: DashaPlanetKey,
  antarKey: DashaPlanetKey
): { tier: DashaHarmonyTier; labelHi: string; dynamicHi: string } {
  if (mahaKey === antarKey) {
    return {
      tier: 'self',
      labelHi: 'स्व-दशा (Swadasha) · केंद्रित स्पष्ट ऊर्जा',
      dynamicHi:
        'महादशा और भुक्ति दोनों के स्वामी समान होने से इस चरण में ग्रह का स्वभाव पूरी स्पष्टता से व्यवहार और निर्णयों में प्रकट होता है।',
    };
  }

  const mahaLikesAntar = PLANET_FRIENDS[mahaKey].includes(antarKey);
  const antarLikesMaha = PLANET_FRIENDS[antarKey].includes(mahaKey);
  const mahaDislikesAntar = PLANET_ENEMIES[mahaKey].includes(antarKey);
  const antarDislikesMaha = PLANET_ENEMIES[antarKey].includes(mahaKey);

  if ((mahaLikesAntar && !antarDislikesMaha) || (antarLikesMaha && !mahaDislikesAntar)) {
    return {
      tier: 'harmonious',
      labelHi: 'मित्र-योग · सहज व सहयोगी समन्वय',
      dynamicHi:
        'दोनों दशा स्वामियों में स्वाभाविक मित्रता होने से मन, व्यवहार और कार्य-गति में सहज तालमेल रहता है — सकारात्मक आदतें शीघ्र परिणाम देती हैं।',
    };
  }

  if (mahaDislikesAntar || antarDislikesMaha) {
    return {
      tier: 'sensitive',
      labelHi: 'परस्पर विपरीत ऊर्जा · धैर्य व सचेत संतुलन आवश्यक',
      dynamicHi:
        'महादशा और भुक्ति स्वामियों की प्रकृति भिन्न होने से भीतर दो विपरीत प्रवृत्तियों का खिंचाव महसूस हो सकता है — शांत दिनचर्या, स्पष्ट संवाद और नियमित उपाय इस अवधि को अत्यंत परिपक्व बना देते हैं।',
    };
  }

  return {
    tier: 'balanced',
    labelHi: 'सम-योग · अनुशासन से स्थिर परिणाम',
    dynamicHi:
      'दोनों ग्रहों का सम-संबंध दर्शाता है कि यह चरण आपके दैनिक आचरण, समय-प्रबंधन और सात्त्विक जीवनशैली के अनुरूप स्थिर व विश्वसनीय फल देगा।',
  };
}

export function getHouseProfessionalNoteHi(
  house: number,
  planetNameHi: string
): string {
  switch (house) {
    case 1:
      return `${planetNameHi} लग्न (प्रथम भाव) में होने से व्यक्तिगत पहचान, स्वतंत्र पहल और नेतृत्व छवि कार्यक्षेत्र में प्रमुख रहेगी।`;
    case 2:
      return `${planetNameHi} द्वितीय भाव (धन-वाणी) में होने से आय-संचय, पारिवारिक व्यवसाय और प्रभावी संवाद करियर को गति देंगे।`;
    case 3:
      return `${planetNameHi} तृतीय भाव (पराक्रम-संवाद) में होने से कौशल-निर्माण, बिक्री, लेखन व साहसिक प्रयासों से व्यावसायिक लाभ बनेगा।`;
    case 4:
      return `${planetNameHi} चतुर्थ भाव (सुख-स्थिरता) में होने से कार्य-जीवन संतुलन, संपत्ति/वाहन व घरेलू आधार को मजबूत करने पर ध्यान रहेगा।`;
    case 5:
      return `${planetNameHi} पंचम भाव (बुद्धि-सृजन) में होने से रचनात्मक रणनीति, परामर्श, शिक्षा व नवाचार से पहचान बढ़ेगी।`;
    case 6:
      return `${planetNameHi} षष्ठ भाव (सेवा-प्रतिस्पर्धा) में होने से समस्या-समाधान, अनुशासित सेवा व प्रतियोगी कार्यों में विजय मिलेगी।`;
    case 7:
      return `${planetNameHi} सप्तम भाव (साझेदारी-जनसंपर्क) में होने से व्यापारिक साझेदारी, ग्राहक-समन्वय और सार्वजनिक भूमिकाएँ प्रबल होंगी।`;
    case 8:
      return `${planetNameHi} अष्टम भाव (शोध-रूपांतरण) में होने से गहन शोध, वित्त/बीमा, रणनीति व आंतरिक पुनर्गठन से अप्रत्याशित परिपक्वता आएगी।`;
    case 9:
      return `${planetNameHi} नवम भाव (भाग्य-उच्च ज्ञान) में होने से उच्च प्रशिक्षण, गुरु-सहयोग, यात्रा व दीर्घकालिक लक्ष्य स्पष्ट होंगे।`;
    case 10:
      return `${planetNameHi} दशम भाव (कर्म-प्रतिष्ठा) में होने से करियर में सीधी जिम्मेदारी, पदोन्नति और सार्वजनिक मान-सम्मान के प्रबल योग हैं।`;
    case 11:
      return `${planetNameHi} एकादश भाव (लाभ-नेटवर्क) में होने से आय-वृद्धि, प्रभावशाली संपर्कों और दीर्घकालिक आकांक्षाओं की पूर्ति का संकेत है।`;
    default:
      return `${planetNameHi} द्वादश भाव (विदेश-विश्राम) में होने से दूरस्थ/विदेशी सहयोग, शोध और अनावश्यक व्यय पर नियंत्रण रखना करियर हेतु श्रेयस्कर रहेगा।`;
  }
}

export function buildDashaBhuktiGuidance(
  maha: DashaPlanetMeta,
  antar: DashaPlanetMeta
): DashaBhuktiGuidance {
  const mahaSpec = PLANET_BEHAVIOUR_LIFESTYLE[maha.key];
  const antarSpec = PLANET_BEHAVIOUR_LIFESTYLE[antar.key];
  const harmony = getPairHarmony(maha.key, antar.key);

  const behaviourSummaryHi =
    maha.key === antar.key
      ? `${maha.nameHi} महादशा में ${antar.nameHi} भुक्ति के दौरान आपका मनोभाव मुख्यतः ${mahaSpec.mahaMindsetHi} पर केंद्रित रहता है। ${harmony.dynamicHi}`
      : `${maha.nameHi} महादशा आपके जीवन में दीर्घकालिक रूप से ${mahaSpec.mahaMindsetHi} की पृष्ठभूमि बनाती है, जबकि सक्रिय ${antar.nameHi} भुक्ति दैनिक व्यवहार में ${antarSpec.bhuktiTriggerHi} को सक्रिय करती है। ${harmony.dynamicHi}`;

  const behavioralShiftHi =
    maha.key === antar.key
      ? antarSpec.behavioralShiftHi
      : `${antarSpec.behavioralShiftHi} इसके साथ ही ${maha.nameHi} महादशा की दीर्घकालिक पृष्ठभूमि (${mahaSpec.mahaMindsetHi}) आपके निर्णयों को दिशा देती है।`;

  const positiveBehaviourHi =
    maha.key === antar.key
      ? antarSpec.positiveTraitsHi
      : [antarSpec.positiveTraitsHi[0], mahaSpec.positiveTraitsHi[0]];

  const behaviourWatchoutsHi =
    maha.key === antar.key
      ? antarSpec.watchoutTraitsHi
      : [antarSpec.watchoutTraitsHi[0], mahaSpec.watchoutTraitsHi[0]];

  const emotionalTendenciesHi =
    maha.key === antar.key
      ? antarSpec.emotionalPatternHi
      : `वर्तमान ${antar.nameHi} भुक्ति में ${antarSpec.emotionalPatternHi} वहीं ${maha.nameHi} महादशा के कारण भीतर ${mahaSpec.emotionalToneLabelHi} भाव का स्थायी स्वर बना रहता है${
          harmony.tier === 'sensitive'
            ? ' — इन दोनों स्वरों के बीच संतुलन रखने से मानसिक स्पष्टता शीघ्र लौटती है।'
            : '।'
        }`;

  const emotionalGroundingHi =
    maha.key === antar.key
      ? antarSpec.emotionalGroundingHi
      : `${antarSpec.emotionalGroundingHi} (महादशा संतुलन: ${mahaSpec.emotionalGroundingHi})`;

  const professionalOutlookHi =
    maha.key === antar.key
      ? antarSpec.professionalOutlookHi
      : `${antarSpec.professionalOutlookHi} दीर्घकालिक स्तर पर ${maha.nameHi} महादशा इस अवधि को “${mahaSpec.professionalToneLabelHi}” की दिशा में आगे बढ़ाती है।`;

  const professionalFocusHi =
    maha.key === antar.key
      ? antarSpec.professionalFocusHi
      : `${antarSpec.professionalFocusHi} साथ ही, ${mahaSpec.professionalFocusHi}`;

  const lifestyleSuggestionsHi =
    maha.key === antar.key
      ? antarSpec.lifestyleHabitsHi
      : [
          antarSpec.lifestyleHabitsHi[0],
          antarSpec.lifestyleHabitsHi[1],
          mahaSpec.lifestyleHabitsHi[0],
        ];

  const homeRemedyHi =
    maha.key === antar.key
      ? antarSpec.homeRemedyHi
      : `${antarSpec.homeRemedyHi} (महादशा आधार हेतु: ${maha.sadhanaUpayaHi})`;

  const precautionNoteHi =
    maha.key === antar.key
      ? antarSpec.precautionHi
      : `${antarSpec.precautionHi} साथ ही, ${mahaSpec.precautionHi}`;

  return {
    mahaKey: maha.key,
    antarKey: antar.key,
    pairId: `${maha.key}-${antar.key}`,
    harmonyTier: harmony.tier,
    harmonyLabelHi: harmony.labelHi,
    behaviourSummaryHi,
    behavioralShiftHi,
    positiveBehaviourHi,
    behaviourWatchoutsHi,
    emotionalToneLabelHi: antarSpec.emotionalToneLabelHi,
    emotionalTendenciesHi,
    emotionalGroundingHi,
    professionalToneLabelHi: antarSpec.professionalToneLabelHi,
    professionalOutlookHi,
    professionalFocusHi,
    lifestyleSuggestionsHi,
    homeRemedyHi,
    precautionNoteHi,
    mantraHi: antar.mantraHi,
    weekdayHi: antarSpec.weekdayHi,
    deityHi: antar.deityHi,
  };
}


