import { NoBookNote } from '../common/NoBookNote';
import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { KundaliSubViewId } from '../../types/navigation';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { buildLalKitabDeepSuite } from '../../lib/lalKitabDeepEngine';
import {
  ANK_PLANET_TABLE,
  buildNandiNadiReport,
  calculateGanitiyaNumerology,
} from '../../lib/bhavishyaVidyaEngine';
import {
  PAKSHI_BIRDS,
  buildPanchapakshiSchedule,
} from '../../lib/panchapakshi';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';

interface VedicAndNadiProps {
  subView: 'kundali-jyotish' | 'lal-kitab' | 'ganitiya-ank' | 'nandi-nadi' | 'panch-pakshi';
  panchang: PanchangData;
  selectedDate: Date;
  nowMinutes: number;
  languageMode: AppLanguageMode;
  onJumpToKundaliSubView: (sub: KundaliSubViewId) => void;
}

export const VedicAndNadiOraclesView: React.FC<VedicAndNadiProps> = ({
  subView,
  panchang,
  selectedDate,
  nowMinutes,
  languageMode,
  onJumpToKundaliSubView,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const fmt = (v: string | number) => formatDigits(v, numeralStyle);
  const { kundali, ashtakavargaReport, dasha, profile } = useUserProfile();

  // Numerology custom override state (defaults & syncs with active user profile)
  const [customDob, setCustomDob] = useState<string>(() => kundali.birthDateStr);
  const [customName, setCustomName] = useState<string>(() => profile.name);
  const [selectedKandam, setSelectedKandam] = useState<number>(1);
  const [pakshiBirthPaksha, setPakshiBirthPaksha] = useState<'auto' | 'shukla' | 'krishna'>('auto');

  // Sync custom inputs whenever active user profile changes
  useEffect(() => {
    setCustomDob(kundali.birthDateStr);
    setCustomName(profile.name);
  }, [kundali.birthDateStr, profile.name]);

  const lalKitabSuite = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate),
    [kundali, ashtakavargaReport, selectedDate]
  );

  const numerologyReport = useMemo(() => {
    const dob = customDob.trim() || kundali.birthDateStr;
    const nm = customName.trim() || profile.name.trim() || (isEn ? 'My Kundali (Self)' : 'मेरी कुंडली (स्वयं)');
    return calculateGanitiyaNumerology(dob, nm, selectedDate.getFullYear());
  }, [customDob, customName, kundali.birthDateStr, profile.name, selectedDate, isEn]);

  const nandiReport = useMemo(() => buildNandiNadiReport(kundali), [kundali]);

  const moonPlanet = kundali.planets.find((p) => p.key === 'moon') ?? kundali.planets[0];
  const sunPlanet = kundali.planets.find((p) => p.key === 'sun') ?? kundali.planets[0];
  const autoBirthIsShukla = useMemo(() => {
    const diff = ((moonPlanet.siderealLon - sunPlanet.siderealLon) % 360 + 360) % 360;
    return diff < 180;
  }, [moonPlanet.siderealLon, sunPlanet.siderealLon]);

  const effectiveBirthShukla =
    pakshiBirthPaksha === 'auto' ? autoBirthIsShukla : pakshiBirthPaksha === 'shukla';

  const pakshiSchedule = useMemo(
    () =>
      buildPanchapakshiSchedule({
        panchang,
        janmaNakshatraIndex: moonPlanet.nakshatraIndex,
        birthIsShukla: effectiveBirthShukla,
        nowMinutes,
      }),
    [panchang, moonPlanet.nakshatraIndex, effectiveBirthShukla, nowMinutes]
  );

  /* -------------------------------------------------------------------------
   * 1. कुंडली ज्योतिष (KUNDALI JYOTISH — 3 CLASSICAL + 4 MODERN BRANCHES)
   * ----------------------------------------------------------------------- */
  if (subView === 'kundali-jyotish') {
    const threeSkandhas = [
      {
        num: '01',
        titleHi: 'सिद्धांत ज्योतिष (गणित व खगोल)',
        titleEn: 'Siddhanta Jyotish (Mathematical Astronomy)',
        descHi: 'सूर्य, चन्द्र, ९ ग्रहों की गति, अयन, ग्रहण और १२ राशियों की सटीक खगोलीय गणना—यही गणना ज्योतिष की नींव है।',
        descEn: 'Astronomical computation of planetary longitudes, eclipses, Lahiri ayanamsa, and 12 zodiac divisions.',
        statHi: `अयनांश ${kundali.ayanamsaFormatted} · लग्न ${kundali.lagnaRashiNameHi}`,
        statEn: `Ayanamsa ${kundali.ayanamsaFormatted} · Lagna ${kundali.lagnaRashiNameHi}`,
        action: () => onJumpToKundaliSubView('charts'),
        actionLabelHi: 'लग्न व वर्ग चक्र खोलें',
        actionLabelEn: 'Open Charts',
      },
      {
        num: '02',
        titleHi: 'संहिता ज्योतिष (विश्व व प्रकृति)',
        titleEn: 'Samhita Jyotish (Mundane & Natural Signs)',
        descHi: 'ऋतु, वर्षा, ग्रहण, वास्तु, भूकंप, समाज व राष्ट्र पर ग्रह-गोचर के सामूहिक प्रभावों का अध्ययन।',
        descEn: 'Collective impact of transits, eclipses, seasons, Vastu, and natural omens on society and environment.',
        statHi: `संवत् ${fmt(panchang.vikramSamvat)} · ${panchang.purnimantaMonthHi} ${panchang.pakshaHi}`,
        statEn: `Samvat ${fmt(panchang.vikramSamvat)} · ${panchang.purnimantaMonthHi}`,
        action: () => onJumpToKundaliSubView('gochar-dasha'),
        actionLabelHi: 'गोचर व दशा देखें',
        actionLabelEn: 'View Transits',
      },
      {
        num: '03',
        titleHi: 'होरा शास्त्र (फलित व व्यक्तिगत भविष्य)',
        titleEn: 'Hora Shastra (Predictive Personal Destiny)',
        descHi: 'जन्म कुंडली, १२ भाव, ९ ग्रह, २७ नक्षत्र और विंशोत्तरी दशा से व्यक्ति के कर्म, विवाह, स्वास्थ्य और भविष्य का फलित।',
        descEn: 'Personal birth-chart interpretation across 12 houses, 9 planets, 27 nakshatras, and Vimshottari Dasha.',
        statHi: `सक्रिय दशा: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`,
        statEn: `Active Dasha: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`,
        action: () => onJumpToKundaliSubView('overview'),
        actionLabelHi: 'पूर्ण कुंडली खोलें',
        actionLabelEn: 'Open Kundali',
      },
    ];

    const fourModernBranches = [
      {
        titleHi: '१. नवजात ज्योतिष (Natal / Janam)',
        titleEn: '1. Natal Astrology (Navajaat)',
        descHi: 'जन्म तिथि, समय व स्थान से जातक के स्वभाव, योग, दोष और आजीवन दशा का अध्ययन।',
        descEn: 'Life blueprint from exact birth moment, Ascendant, Moon sign, and planetary yogas.',
        ctaHi: 'जन्म कुंडली देखें',
        ctaEn: 'Open Natal Chart',
        target: 'overview' as KundaliSubViewId,
      },
      {
        titleHi: '२. कतार्चिक / मुहूर्त ज्योतिष (Electional)',
        titleEn: '2. Electional / Muhurat (Katarchik)',
        descHi: 'विवाह, गृह-प्रवेश, व्यापार या यात्रा हेतु ग्रह-नक्षत्रों का सर्वाधिक शुभ समय चुनना।',
        descEn: 'Selecting the most auspicious planetary window to launch vital milestones.',
        ctaHi: 'कार्य मुहूर्त खोलें',
        ctaEn: 'Open Muhurat',
        target: 'timing-muhurat' as KundaliSubViewId,
      },
      {
        titleHi: '३. प्रतिघंटा / प्रश्न कुंडली (Horary)',
        titleEn: '3. Horary / Prashna Kundali',
        descHi: 'प्रश्न पूछने के ठीक क्षण की कुंडली से तत्काल शंका, खोई वस्तु या निर्णय का उत्तर।',
        descEn: 'Instant chart cast for the exact moment a burning question arises.',
        ctaHi: 'प्रश्न कुंडली खोलें',
        ctaEn: 'Open Prashna',
        target: 'varshaphal-prashna' as KundaliSubViewId,
      },
      {
        titleHi: '४. विश्व ज्योतिष (Mundane / Global)',
        titleEn: '4. Mundane Astrology (Vishwa)',
        descHi: 'वृहद ग्रह-राशि परिवर्तन (शनि, गुरु, राहु गोचर) से आर्थिक, सामाजिक व वैश्विक रुझानों का विश्लेषण।',
        descEn: 'Macroeconomic, geopolitical, and seasonal cycles read through outer-planet transits.',
        ctaHi: 'जीवन व गोचर घटनाएँ',
        ctaEn: 'Open Life & Cycles',
        target: 'life-events' as KundaliSubViewId,
      },
    ];

    return (
      <div className="flex flex-col gap-5">
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? '12 Rashis · 9 Grahas · 27 Nakshatras · Ganana (Calculation) & Phalit (Prediction)'
                : '१२ राशियाँ · ९ ग्रह · २७ नक्षत्र · गणना ज्योतिष व फलित ज्योतिष'}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Kundali Jyotish — Three Classical Skandhas & Four Modern Branches' : 'कुंडली ज्योतिष — त्रिस्कंध परंपरा एवं चार आधुनिक शाखाएँ'}
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed max-w-3xl">
              {isEn
                ? 'Vedic Jyotish rests on three classical pillars—Siddhanta (astronomy), Samhita (collective/natural omens), and Hora (natal prediction)—and four applied branches: Natal, Muhurat, Horary (Prashna), and Mundane astrology.'
                : 'कुंडली पर आधारित वैदिक ज्योतिष विद्या के ३ शास्त्रीय अंग—सिद्धांत, संहिता और होरा शास्त्र—तथा आधुनिक युग के ४ व्यावहारिक भाग (नवजात, कतार्चिक/मुहूर्त, प्रतिघंटा/प्रश्न कुंडली और विश्व ज्योतिष) आपकी सक्रिय कुंडली से सीधे जुड़े हैं।'}
            </p>
          </div>

          {/* 3 Classical Skandhas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {threeSkandhas.map((s) => (
              <div
                key={s.num}
                className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/40 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex flex-col gap-1.5">
                  <span className="font-mono tabular-nums text-xs text-light-primary dark:text-dark-primary font-semibold">
                    {s.num}.
                  </span>
                  <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? s.titleEn : s.titleHi}
                  </h3>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? s.descEn : s.descHi}
                  </p>
                </div>
                <div className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {isEn ? s.statEn : s.statHi}
                  </span>
                  <button
                    type="button"
                    onClick={s.action}
                    className="font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                  >
                    {isEn ? s.actionLabelEn : s.actionLabelHi} →
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 4 Modern Branches */}
          <div className="pt-2">
            <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface mb-2.5">
              {isEn ? 'Four Applied Branches of Modern Kundali Jyotish' : 'आधुनिक कुंडली ज्योतिष के ४ प्रमुख भाग'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {fourModernBranches.map((b) => (
                <div
                  key={b.titleEn}
                  className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex flex-col gap-1">
                    <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? b.titleEn : b.titleHi}
                    </div>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {isEn ? b.descEn : b.descHi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToKundaliSubView(b.target)}
                    className="self-start text-xs font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap"
                  >
                    {isEn ? b.ctaEn : b.ctaHi} →
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Active Birth Profile 12-Rashi / 9-Graha / 27-Nakshatra Live Snapshot */}
          <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h4 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Your Live 9-Graha Sidereal Snapshot' : 'आपकी कुंडली के ९ ग्रह, राशि व नक्षत्र स्थिति'}
              </h4>
              <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {kundali.avakahada.lagnaRashiHi} लग्न · {kundali.avakahada.janmaRashiHi} राशि · {kundali.avakahada.janmaNakshatraHi} नक्षत्र
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
              {kundali.planets.map((p) => (
                <div
                  key={p.key}
                  className="px-2.5 py-2 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container-low"
                >
                  <div className="font-bold text-light-on-surface dark:text-dark-on-surface flex items-center justify-between">
                    <span>{p.nameHi}</span>
                    <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? `H${p.house}` : `भाव ${fmt(p.house)}`}
                    </span>
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {p.rashiNameHi} · {p.nakshatraNameHi}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={lalKitabSuite.overallLaymanVerdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 2. लाल किताब की विद्या (LAL KITAB VIDYA — 1939 PT. ROOP CHAND JOSHI)
   * ----------------------------------------------------------------------- */
  if (subView === 'lal-kitab') {
    const activeRins = lalKitabSuite.extendedRins.filter((r) => r.present);
    const activeTevas = lalKitabSuite.tevaTypes.filter((t) => t.active);

    return (
      <div className="flex flex-col gap-5">
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <div className="flex flex-col gap-1 max-w-3xl">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Practical Oral Wisdom · First Published 1939 (Lal Kitab ke Farman) by Pt. Roop Chand Joshi, Jalandhar'
                  : 'व्यावहारिक लोक-ज्योतिष · प्रथम प्रकाशन सन् १९३९ (लाल किताब के फरमान) — पं. रूपचंद जोशी, जालंधर'}
              </p>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Lal Kitab Vidya — Practical Karmic & Household Astrology' : 'लाल किताब की विद्या — व्यावहारिक ज्ञान व सरल उपाय'}
              </h2>
              <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn
                  ? 'Distinct from conventional predictive rules, Lal Kitab fixes the 12 houses to Kalpurush (Aries = 1st house) and treats planetary faults through practical, ethical, everyday household actions (Upaay) rather than expensive rituals.'
                  : 'परंपरागत सिद्धांतों से हटकर लाल किताब व्यावहारिक जीवन-ज्ञान पर आधारित है। पीढ़ी-दर-पीढ़ी मौखिक रूप से संचित इस विद्या को सन् १९३९ में पं. रूपचंद जोशी ने संकलित किया—इसमें महँगे कर्मकांड के बजाय सरल घरेलू व व्यवहारिक उपायों से ग्रह शांत किए जाते हैं।'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToKundaliSubView('lal-kitab')}
              className="px-3.5 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 whitespace-nowrap shrink-0"
            >
              {isEn ? 'Open Full Lal Kitab Studio →' : 'संपूर्ण लाल किताब स्टूडियो खोलें →'}
            </button>
          </div>

          {/* 4-column Key Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3">
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Nek vs Caution Planets' : 'नेक बनाम सावधानी ग्रह'}
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {fmt(lalKitabSuite.nekCount)} / {fmt(lalKitabSuite.badCount)}
              </div>
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                {isEn ? `Overall Balance ${lalKitabSuite.nekScorePct}%` : `समग्र संतुलन ${fmt(lalKitabSuite.nekScorePct)}%`}
              </div>
            </div>
            <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3">
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Active 35-Year Cycle' : 'सक्रिय ३५-वर्षीय महाचक्र'}
              </div>
              <div className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {isEn ? lalKitabSuite.activeCycle35.planetEn : lalKitabSuite.activeCycle35.planetHi}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                {isEn ? `Running Age ${lalKitabSuite.runningAge}` : `चलित आयु ${fmt(lalKitabSuite.runningAge)} वर्ष`}
              </div>
            </div>
            <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3">
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Karmic Rins Detected' : 'सक्रिय कर्मिक ऋण'}
              </div>
              <div className="font-mono tabular-nums text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                {fmt(lalKitabSuite.activeExtendedRinCount)} / {fmt(lalKitabSuite.extendedRins.length)}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {activeRins.length > 0
                  ? isEn
                    ? activeRins[0].nameEn
                    : activeRins[0].nameHi
                  : isEn
                    ? 'Clean karmic ledger'
                    : 'कोई प्रमुख ऋण नहीं'}
              </div>
            </div>
            <div className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3">
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Chart Teva Nature' : 'कुंडली टेवा प्रकार'}
              </div>
              <div className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5 truncate">
                {activeTevas.length > 0
                  ? isEn
                    ? activeTevas[0].nameEn
                    : activeTevas[0].nameHi
                  : isEn
                    ? 'Balanced Teva'
                    : 'संतुलित टेवा'}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? '43-Day Golden Remedy Rules' : '४३-दिवसीय उपाय नियम लागू'}
              </div>
            </div>
          </div>

          {/* Top 3 Priority Lal Kitab Remedies */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {lalKitabSuite.varshaphalShifts.slice(0, 3).map((shift) => (
              <div
                key={shift.planet.key}
                className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between font-bold text-light-on-surface dark:text-dark-on-surface">
                  <span>{shift.planet.nameHi}</span>
                  <span className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? `H${shift.natalHouse} → H${shift.annualHouse}` : `भाव ${fmt(shift.natalHouse)} → ${fmt(shift.annualHouse)}`}
                  </span>
                </div>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {isEn ? shift.annualThemeEn : shift.annualThemeHi}
                </p>
                <p className="text-light-on-surface dark:text-dark-on-surface font-medium pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                  {isEn ? shift.remedyEn : shift.remedyHi}
                </p>
              </div>
            ))}
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={lalKitabSuite.overallLaymanVerdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 3. गणितीय ज्योतिष / अंक विद्या (GANITIYA JYOTISH / NUMEROLOGY)
   * ----------------------------------------------------------------------- */
  if (subView === 'ganitiya-ank') {
    return (
      <div className="flex flex-col gap-5">
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Indian Ank Vidya · Planets, Rashis & Nakshatras mapped to Numbers 1–9'
                : 'भारतीय अंक विद्या · प्रत्येक ग्रह, नक्षत्र व राशि के निर्धारित अंकों से भाग्य गणना'}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Ganitiya Jyotish (Vedic Numerology Calculator)' : 'गणितीय ज्योतिष एवं अंक विद्या विश्लेषण'}
            </h2>
          </div>

          {/* Interactive Custom Calculator Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Birth Date (Default: Your Kundali)' : 'जन्म तिथि (डिफ़ॉल्ट: आपकी कुंडली)'}
              </span>
              <input aria-label="Select date"
                type="date"
                value={customDob || kundali.birthDateStr}
                onChange={(e) => setCustomDob(e.target.value)}
                className="h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-mono tabular-nums text-xs"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Name (For Name Number)' : 'नाम (नामांक गणना हेतु)'}
              </span>
              <input aria-label="Enter name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={profile.name || (isEn ? 'Enter name...' : 'अपना नाम लिखें...')}
                className="h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-xs"
              />
            </label>
            {(customDob || customName) && (
              <button
                type="button"
                onClick={() => {
                  setCustomDob('');
                  setCustomName('');
                }}
                className="h-10 px-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap transition-colors"
              >
                {isEn ? 'Reset to My Profile' : 'मेरी कुंडली पर लौटें'}
              </button>
            )}
          </div>

          {/* 4 Core Numerology KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                labelHi: 'मूलांक (जन्म दिवस)',
                labelEn: 'Mulank (Driver)',
                val: numerologyReport.mulank,
                subHi: `${numerologyReport.mulankProfile.planetHi} · ${numerologyReport.mulankProfile.rashiHi}`,
                subEn: `${numerologyReport.mulankProfile.planetEn}`,
              },
              {
                labelHi: 'भाग्यांक (संपूर्ण तिथि)',
                labelEn: 'Bhagyank (Destiny)',
                val: numerologyReport.bhagyank,
                subHi: `${numerologyReport.bhagyankProfile.planetHi} · ${numerologyReport.bhagyankProfile.rashiHi}`,
                subEn: `${numerologyReport.bhagyankProfile.planetEn}`,
              },
              {
                labelHi: 'नामांक (नाम ऊर्जा)',
                labelEn: 'Name Number',
                val: numerologyReport.nameNumber,
                subHi: `${numerologyReport.nameProfile.planetHi}`,
                subEn: `${numerologyReport.nameProfile.planetEn}`,
              },
              {
                labelHi: `व्यक्तिगत वर्ष (${fmt(selectedDate.getFullYear())})`,
                labelEn: `Personal Year (${selectedDate.getFullYear()})`,
                val: numerologyReport.personalYear,
                subHi: `${ANK_PLANET_TABLE[numerologyReport.personalYear].planetHi}`,
                subEn: `${ANK_PLANET_TABLE[numerologyReport.personalYear].planetEn}`,
              },
            ].map((card) => (
              <div
                key={card.labelEn}
                className="rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col gap-1"
              >
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? card.labelEn : card.labelHi}
                </span>
                <span className="font-mono tabular-nums text-2xl font-bold text-light-primary dark:text-dark-primary">
                  {fmt(card.val)}
                </span>
                <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? card.subEn : card.subHi}
                </span>
              </div>
            ))}
          </div>

          {/* Plain-Language Numerology Takeaway & Daily Action */}
          <div className="rounded-md border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-3.5 flex flex-col gap-1 text-xs leading-relaxed">
            <span className="font-bold text-light-tertiary dark:text-dark-tertiary">
              {isEn
                ? 'In Everyday Words & How to Apply Numerology Today'
                : 'सरल अर्थ · आज अंक विद्या को दैनिक जीवन में कैसे अपनाएँ'}
            </span>
            <p className="text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Your Driver (${numerologyReport.mulank}) shapes daily instinct while Destiny (${numerologyReport.bhagyank}) shapes long-term outcomes; Personal Year ${numerologyReport.personalYear} colors this year’s main opportunities.`
                : `मूलांक (${fmt(numerologyReport.mulank)}) आपका रोज़ का स्वभाव बताता है और भाग्यांक (${fmt(numerologyReport.bhagyank)}) दीर्घकालीन लक्ष्य; व्यक्तिगत वर्ष ${fmt(numerologyReport.personalYear)} इस वर्ष की मुख्य दिशा तय करता है।`}
            </p>
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <strong>{isEn ? 'Daily Practice: ' : 'दैनिक उपयोग: '}</strong>
              {isEn
                ? `Schedule important launches on dates matching ${numerologyReport.mulank} or ${numerologyReport.bhagyank}, and keep your workspace accent aligned with ${numerologyReport.mulankProfile.luckyColorsEn}.`
                : `जरूरी मीटिंग, आवेदन या शुरुआत अपने मूलांक (${fmt(numerologyReport.mulank)}) / भाग्यांक (${fmt(numerologyReport.bhagyank)}) से जुड़ी तिथियों पर रखें और ${numerologyReport.mulankProfile.luckyDaysHi} व ${numerologyReport.mulankProfile.luckyColorsHi} का प्रयोग करें।`}
            </p>
          </div>

          {/* 1-9 Planet-Rashi-Nakshatra Reference Table */}
          <div className="overflow-x-auto overscroll-x-contain">
            <table aria-label="Vedic And Nadi Oracles View data table" className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'No.' : 'अंक'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Planet' : 'स्वामी ग्रह'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Rashi' : 'राशि'}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Nakshatras' : 'संबद्ध नक्षत्र'}</th>
                  <th scope="col" className="py-2 font-semibold">{isEn ? 'Lucky Days & Colors' : 'शुभ वार व रंग'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                {Object.values(ANK_PLANET_TABLE).map((row) => {
                  const isMine =
                    row.num === numerologyReport.mulank || row.num === numerologyReport.bhagyank;
                  return (
                    <tr
                      key={row.num}
                      className={
                        isMine
                          ? 'bg-light-primary/8 dark:bg-dark-primary/12 font-medium'
                          : ''
                      }
                    >
                      <td className="py-2 pr-3 font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                        {fmt(row.num)}
                      </td>
                      <td className="py-2 pr-3 text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                        {isEn ? row.planetEn : row.planetHi}
                        {row.num === numerologyReport.mulank && (
                          <span className="ml-1.5 text-[10px] text-light-primary dark:text-dark-primary">
                            ({isEn ? 'Driver' : 'मूलांक'})
                          </span>
                        )}
                        {row.num === numerologyReport.bhagyank && (
                          <span className="ml-1.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                            ({isEn ? 'Destiny' : 'भाग्यांक'})
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {row.rashiHi}
                      </td>
                      <td className="py-2 pr-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {row.nakshatraHi}
                      </td>
                      <td className="py-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn
                          ? `${row.luckyDaysEn} · ${row.luckyColorsEn}`
                          : `${row.luckyDaysHi} · ${row.luckyColorsHi}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={numerologyReport.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 4. नंदी नाड़ी ज्योतिष (NANDI NADI JYOTISH — SOUTH INDIAN TADPATRA)
   * ----------------------------------------------------------------------- */
  if (subView === 'nandi-nadi') {
    const activeKandam =
      nandiReport.kandams.find((k) => k.kandamNumber === selectedKandam) ??
      nandiReport.kandams[0];

    return (
      <div className="flex flex-col gap-5">
        <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
            <div className="flex flex-col gap-1 max-w-3xl">
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? 'Method: R. G. Rao, Bhrigu Nandi Nadi. This is a calculation from your chart, not a reading of an actual palm leaf.'
                  : 'रीति: आर. जी. राव, भृगु नंदी नाड़ी। यह आपकी कुंडली से हिसाब है, किसी असली ताड़पत्र का पाठ नहीं।'}
              </p>
              <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Nandi Nadi: seven topics from their karakas' : 'नंदी नाड़ी: सात विषय, उनके कारक ग्रहों से'}
              </h2>
            </div>
            <div className="text-xs font-mono tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <div>{isEn ? nandiReport.jeevaKarakaEn : nandiReport.jeevaKarakaHi}</div>
              <div>{isEn ? nandiReport.shareeraKarakaEn : nandiReport.shareeraKarakaHi}</div>
            </div>
          </div>

          {/* Key Nadi Planetary Combinations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {nandiReport.keyCombinations.map((combo) => (
              <div
                key={combo.pairEn}
                className="rounded-md border border-amber-700/30 dark:border-amber-400/30 bg-amber-700/5 dark:bg-amber-400/5 p-3 flex flex-col gap-1"
              >
                <div className="font-bold text-amber-900 dark:text-amber-200">
                  {isEn ? combo.pairEn : combo.pairHi}
                </div>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? combo.meaningEn : combo.meaningHi}
                </p>
              </div>
            ))}
          </div>

          {/* 12 Kandam Selector */}
          <div className="flex flex-col gap-3">
            <NoBookNote
              isEn={isEn}
              hi="नीचे के बारह भाव वाले पन्ने और उनके प्रतिशत ऐप के अपने हैं; नाड़ी की जो किताब मिली उसमें यह तरीका नहीं है।"
              en="The twelve house pages below and their percentages are the app’s own; the Nadi book we found does not use this method."
            />
            <div className="flex flex-wrap gap-1.5">
              {nandiReport.kandams.map((k) => {
                const active = k.kandamNumber === selectedKandam;
                return (
                  <button
                    key={k.kandamNumber}
                    type="button"
                    onClick={() => setSelectedKandam(k.kandamNumber)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? `House ${k.kandamNumber}` : `भाव ${fmt(k.kandamNumber)}`}
                  </button>
                );
              })}
            </div>

            {/* Active Palm-Leaf Folio Presentation */}
            <div className="rounded-md border border-amber-800/30 dark:border-amber-500/30 bg-[#FBF6EA] dark:bg-[#231D15] p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-800/20 dark:border-amber-500/20 pb-2.5">
                <div>
                  <h3 className="font-headline text-lg font-bold text-[#4A2511] dark:text-amber-200">
                    {isEn ? activeKandam.titleEn : activeKandam.titleHi}
                  </h3>
                  <p className="text-xs text-[#734C2F] dark:text-amber-300/80">
                    {isEn
                      ? `Karaka: ${activeKandam.karakaEn} · Focus: ${activeKandam.focusEn}`
                      : `कारक: ${activeKandam.karakaHi} · विषय: ${activeKandam.focusHi}`}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-bold text-[#4A2511] dark:text-amber-200">
                  {isEn ? `App score ${activeKandam.strengthPct}%` : `ऐप का अंक ${fmt(activeKandam.strengthPct)}%`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#2F1B10] dark:text-amber-50/90 leading-relaxed">
                {isEn ? activeKandam.predictionEn : activeKandam.predictionHi}
              </p>
              <PlainMeaning reading={activeKandam.plain} />
              <div className="rounded border border-amber-800/25 dark:border-amber-500/25 bg-white/60 dark:bg-black/25 p-2.5 text-xs leading-snug flex flex-col gap-1">
                <span className="font-bold text-[#4A2511] dark:text-amber-200">
                  {isEn ? 'Practical Daily-Life Implementation' : 'दैनिक जीवन में व्यावहारिक उपयोग'}
                </span>
                <p className="text-[#2F1B10] dark:text-amber-50/90">
                  {isEn
                    ? `Treat this house (${activeKandam.focusEn}) as your action anchor—align daily habits with ${activeKandam.karakaEn} discipline instead of waiting passively.`
                    : `इस भाव (${activeKandam.focusHi}) को व्यावहारिक बनाने के लिए ${activeKandam.karakaHi} से जुड़े अपने दैनिक कर्तव्यों को नियमित व ईमानदारी से निभाएँ।`}
                </p>
              </div>
              <p className="text-xs text-[#5E2E14] dark:text-amber-200 pt-2 border-t border-amber-800/20 dark:border-amber-500/20">
                <strong>{isEn ? 'Nadi Shanti Remedy: ' : 'नाड़ी शांति उपाय: '}</strong>
                {isEn ? activeKandam.remedyEn : activeKandam.remedyHi}
              </p>
            </div>
          </div>
        </section>

        <LaymanAnalysisVerdictStrip
          bundle={nandiReport.verdict}
          onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
        />
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 5. पंच पक्षी सिद्धांत (PANCH PAKSHI SIDDHANTA — 5 SOUTH INDIAN BIRDS)
   * ----------------------------------------------------------------------- */
  const pakshiVerdict = {
    titleHi: `आपका जन्म पक्षी: ${pakshiSchedule.userBird.nameHi} · वर्तमान अवस्था: ${pakshiSchedule.currentSlot.activity.nameHi}`,
    titleEn: `Your Birth Bird: ${pakshiSchedule.userBird.nameEn} · Current State: ${pakshiSchedule.currentSlot.activity.nameEn}`,
    subtitleHi: `${pakshiSchedule.userBird.elementHi} · समय याम: ${pakshiSchedule.currentSlot.timeRangeLabel}`,
    subtitleEn: `${pakshiSchedule.userBird.elementEn} · Active Yama: ${pakshiSchedule.currentSlot.timeRangeLabel}`,
    tone: (pakshiSchedule.currentSlot.activity.tier === 'peak' ||
    pakshiSchedule.currentSlot.activity.tier === 'good'
      ? 'good'
      : pakshiSchedule.currentSlot.activity.tier === 'moderate'
        ? 'mixed'
        : 'caution') as 'good' | 'mixed' | 'caution',
    goodPct: pakshiSchedule.currentSlot.activity.strengthPct,
    lifeStoryHi: `दक्षिण भारतीय पंच पक्षी सिद्धांत समय को ५ भागों (याम) में बाँटकर ५ पक्षियों—गिद्ध, उल्लू, कौआ, मुर्गा और मोर—की पाँच अवस्थाओं (शासन, भोजन, गमन, निद्रा, मरण) से कार्य-सफलता बताता है। आपके जन्म नक्षत्र (${moonPlanet.nakshatraNameHi}) के अनुसार आपका पक्षी '${pakshiSchedule.userBird.nameHi}' है (${pakshiSchedule.userBird.natureHi})।`,
    lifeStoryEn: `South Indian Panch Pakshi Siddhanta divides day and night into 5 Yamas across 5 birds (Vulture, Owl, Crow, Rooster, Peacock). Derived from your Janma Nakshatra (${moonPlanet.nakshatraNameHi}), your ruling bird is ${pakshiSchedule.userBird.nameEn} (${pakshiSchedule.userBird.natureEn}).`,
    goodHi: `अभी ${pakshiSchedule.currentSlot.activity.nameHi} में सर्वोत्तम कार्य: ${pakshiSchedule.currentSlot.activity.bestForHi}`,
    goodEn: `Best suited right now (${pakshiSchedule.currentSlot.activity.nameEn}): ${pakshiSchedule.currentSlot.activity.bestForEn}`,
    badHi: 'जब आपका जन्म पक्षी निद्रा या मरण अवस्था में हो, तब बड़े निवेश, विवाद या नए अनुबंध टालना बुद्धिमानी है।',
    badEn: 'Avoid signing big contracts, confronting rivals, or taking risks during Sleep or Stillness (Death) Yamas.',
    laymanRemedyHi: 'नीचे दी सारणी से आज के ‘शासन’ और ‘भोजन’ याम चुनकर अपने सबसे महत्वपूर्ण फोन-कॉल, मीटिंग व निर्णय उसी समय करें।',
    laymanRemedyEn: 'Schedule crucial calls, proposals, and launches inside your Rule (100%) or Eat (80%) Yama slots below.',
    lalKitabAnalysisHi: 'पंच पक्षी के पाँच तत्त्व (पृथ्वी, जल, अग्नि, वायु, आकाश) सीधे लाल किताब के तत्व-संतुलन से मेल खाते हैं।',
    lalKitabAnalysisEn: 'The five Panch Pakshi elements correspond directly to Lal Kitab’s elemental harmony.',
    lalKitabRemedyHi: 'प्रातः पक्षियों को दाना व स्वच्छ जल दें—यह पंच पक्षी व राहु-बुध दोनों को अत्यंत अनुकूल करता है।',
    lalKitabRemedyEn: 'Offer clean water and grains to birds each morning—calms Rahu/Mercury and empowers your Birth Bird.',
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
          <div className="flex flex-col gap-1 max-w-3xl">
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'South Indian Siddhar Time Science · 5 Birds: Vulture, Owl, Crow, Rooster, Peacock'
                : 'दक्षिण भारतीय सिद्ध परंपरा · ५ पक्षी: गिद्ध, उल्लू, कौआ, मुर्गा व मोर'}
            </p>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Panch Pakshi Siddhanta — Live Yama Power Windows' : 'पंच पक्षी सिद्धांत — आपका जन्म पक्षी व आज के ५ याम'}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-xs">
            {(['auto', 'shukla', 'krishna'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPakshiBirthPaksha(mode)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap ${
                  pakshiBirthPaksha === mode
                    ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {mode === 'auto'
                  ? isEn
                    ? 'Auto Paksha'
                    : 'स्वतः पक्ष'
                  : mode === 'shukla'
                    ? isEn
                      ? 'Shukla Birth'
                      : 'शुक्ल पक्ष जन्म'
                    : isEn
                      ? 'Krishna Birth'
                      : 'कृष्ण पक्ष जन्म'}
              </button>
            ))}
          </div>
        </div>

        {/* Plain-Language Current Yama Action Guide */}
        <div className="rounded-md border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-3 text-xs leading-relaxed flex flex-col gap-1">
          <span className="font-bold text-light-tertiary dark:text-dark-tertiary">
            {isEn
              ? `Right Now (${pakshiSchedule.currentSlot.activity.nameEn} Yama · ${pakshiSchedule.currentSlot.timeRangeLabel}) — Everyday Guide`
              : `इस समय (${pakshiSchedule.currentSlot.activity.nameHi} याम · ${pakshiSchedule.currentSlot.timeRangeLabel}) — सरल दैनिक मार्गदर्शिका`}
          </span>
          <p className="text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? `Your Birth Bird ${pakshiSchedule.userBird.nameEn} operates at ${pakshiSchedule.currentSlot.activity.strengthPct}% vitality right now. Best for: ${pakshiSchedule.currentSlot.activity.bestForEn}.`
              : `आपका जन्म पक्षी ${pakshiSchedule.userBird.nameHi} अभी ${fmt(pakshiSchedule.currentSlot.activity.strengthPct)}% ऊर्जा स्तर पर है। सर्वोत्तम कार्य: ${pakshiSchedule.currentSlot.activity.bestForHi}`}
          </p>
        </div>

        {/* 5 Birds Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          {Object.values(PAKSHI_BIRDS).map((bird) => {
            const isMine = bird.id === pakshiSchedule.userBird.id;
            return (
              <div
                key={bird.id}
                className={`rounded-md border p-3 flex flex-col gap-1 ${
                  isMine
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary/8 dark:bg-dark-primary/12'
                    : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70'
                }`}
              >
                <div className="font-bold text-light-on-surface dark:text-dark-on-surface flex items-center justify-between gap-1">
                  <span>{isEn ? bird.nameEn : bird.nameHi}</span>
                  {isMine && (
                    <span className="text-[10px] font-semibold text-light-primary dark:text-dark-primary">
                      {isEn ? 'Yours' : 'आपका'}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? bird.elementEn : bird.elementHi}
                </span>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                  {isEn ? bird.natureEn : bird.natureHi}
                </p>
              </div>
            );
          })}
        </div>

        {/* Day & Night 5-Yama Schedule */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(['day', 'night'] as const).map((period) => (
            <div key={period} className="flex flex-col gap-2">
              <h3 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                {period === 'day'
                  ? isEn
                    ? 'Daytime 5 Yamas (Sunrise → Sunset)'
                    : 'दिवस के ५ याम (सूर्योदय → सूर्यास्त)'
                  : isEn
                    ? 'Nighttime 5 Yamas (Sunset → Next Sunrise)'
                    : 'रात्रि के ५ याम (सूर्यास्त → अगला सूर्योदय)'}
              </h3>
              <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 border border-light-outline-variant/70 dark:border-dark-outline-variant/70 rounded-md overflow-hidden text-xs">
                {pakshiSchedule.slots
                  .filter((s) => s.period === period)
                  .map((slot) => (
                    <div
                      key={slot.id}
                      className={`px-3 py-2.5 flex items-center justify-between gap-3 ${
                        slot.isCurrent
                          ? 'bg-light-primary/10 dark:bg-dark-primary/15'
                          : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono tabular-nums text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface">
                          {isEn ? `Yama ${slot.yamaIndex}` : `याम ${fmt(slot.yamaIndex)}`} · {slot.timeRangeLabel}
                          {slot.isCurrent && (
                            <span className="ml-2 text-light-primary dark:text-dark-primary font-sans">
                              ({isEn ? 'Active Now' : 'वर्तमान'})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {isEn ? slot.activity.bestForEn : slot.activity.bestForHi}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`font-semibold whitespace-nowrap ${
                            slot.activity.tier === 'peak'
                              ? 'text-emerald-800 dark:text-emerald-300'
                              : slot.activity.tier === 'good'
                                ? 'text-teal-800 dark:text-teal-300'
                                : slot.activity.tier === 'moderate'
                                  ? 'text-amber-800 dark:text-amber-300'
                                  : 'text-rose-800 dark:text-rose-300'
                          }`}
                        >
                          {isEn ? slot.activity.nameEn : slot.activity.nameHi}
                        </div>
                        <div className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {fmt(slot.activity.strengthPct)}% · {isEn ? 'Hora' : 'होरा'}: {slot.horaPlanetHi}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <LaymanAnalysisVerdictStrip
        bundle={pakshiVerdict}
        onOpenLalKitabStudio={() => onJumpToKundaliSubView('lal-kitab')}
      />
    </div>
  );
};
