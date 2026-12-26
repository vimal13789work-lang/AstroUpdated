import { isHidden, isShareCardHidden } from '../../data/unverifiedFeatures';
import { plainShareLines } from '../../lib/plainReading';
import React, { useEffect, useMemo, useState } from 'react';
import { INDIAN_CITIES } from '../../data/indianCities';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { RASHI_META_TABLE, computeDailyRashifal } from '../../lib/dailyRashifal';
import {
  BehaviourCheckInEntry,
  calculateDailyBehaviourPulse,
} from '../../lib/vedicBehaviour';
import {
  UpcomingVedicEvent,
  getUpcomingVedicFestivals,
} from '../../lib/vedicFestivals';
import { calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import {
  SHARE_CARD_DIMENSIONS,
  ShareCardAspectRatio,
  ShareCardMode,
  ShareCardTheme,
  buildCosmicTransitShareText,
  buildDashaShareCardText,
  buildFestivalGreetingText,
  buildGunaMilanCardText,
  buildMonthlyTrendShareText,
  getShareCardPlain,
  renderVisualShareCardDataUrl,
} from '../../lib/visualShareCard';
import { useUserProfile } from '../../context/UserProfileContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDateParam } from '../../lib/appRouter';
import { buildMonthlyCosmicTrend } from '../../lib/monthlyCosmicTrend';
import { buildCosmicTransitMapData } from '../../lib/cosmicTransitMap';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

export type StudioTemplateMode =
  | 'panchang'
  | 'festival'
  | 'guna-milan'
  | 'rashifal'
  | 'kundali'
  | 'behaviour'
  | 'dasha'
  | 'monthly-trend'
  | 'transit-map';

interface VisualShareCardStudioProps {
  isOpen: boolean;
  onClose: () => void;
  panchang: PanchangData;
  selectedDate: Date;
  languageMode: AppLanguageMode;
  initialMode?: StudioTemplateMode;
  initialFestival?: UpcomingVedicEvent | null;
  behaviourLogs?: BehaviourCheckInEntry[];
  onJumpToGunaMilan?: () => void;
}

const ALL_TEMPLATE_OPTIONS: {
  id: StudioTemplateMode;
  icon: string;
  titleHi: string;
  titleEn: string;
  subHi: string;
  subEn: string;
}[] = [
  {
    id: 'panchang',
    icon: 'calendar_today',
    titleHi: 'दैनिक पंचांग',
    titleEn: 'Daily Panchang',
    subHi: 'पंचांग और मुहूर्त',
    subEn: '5 limbs and muhurat',
  },
  {
    id: 'festival',
    icon: 'celebration',
    titleHi: 'त्योहार व व्रत कार्ड',
    titleEn: 'Festival & Vrat',
    subHi: 'एकादशी, पर्व व संक्रांति शुभकामना पत्र',
    subEn: 'Ekadashi, Parva & Sankranti greeting',
  },
  {
    id: 'guna-milan',
    icon: 'favorite',
    titleHi: 'गुण मिलान कार्ड',
    titleEn: 'Guna Milan',
    subHi: '३६-गुण अष्टकूट स्कोर व मांगलिक सारांश',
    subEn: '36-point Ashtakoota & Manglik score',
  },
  {
    id: 'rashifal',
    icon: 'stars',
    titleHi: 'दैनिक राशिफल',
    titleEn: 'Daily Rashifal',
    subHi: 'चन्द्रबल, कार्य, अर्थ व उपाय',
    subEn: 'Chandrabala, career & upaya',
  },
  {
    id: 'kundali',
    icon: 'auto_awesome',
    titleHi: 'कुंडली सारांश',
    titleEn: 'Kundali Summary',
    subHi: 'लग्न, जन्म राशि, ग्रह स्थिति व दशा',
    subEn: 'Lagna, Moon Sign, Planets & Dasha',
  },
  {
    id: 'behaviour',
    icon: 'psychology',
    titleHi: 'व्यवहार पल्स',
    titleEn: 'Behaviour Pulse',
    subHi: 'संतुलन स्कोर, सार्थक अभ्यास व गोचर लय',
    subEn: 'Harmony score & mind-transit rhythm',
  },
  {
    id: 'dasha',
    icon: 'hourglass_top',
    titleHi: 'दशा अंतर्दृष्टि',
    titleEn: 'Dasha Insights',
    subHi: 'महादशा–अन्तर्दशा, मानसिक स्वर व उपाय',
    subEn: 'Maha/Antardasha, Mindset & Remedies',
  },
  {
    id: 'monthly-trend',
    icon: 'ssid_chart',
    titleHi: '३०-दिवसीय प्रवृत्ति',
    titleEn: '30-Day Trend',
    subHi: 'मासिक चन्द्र कला, पूर्णिमा, एकादशी व संक्रांति',
    subEn: 'Monthly lunar curve, Purnima & Ekadashi',
  },
  {
    id: 'transit-map',
    icon: 'timeline',
    titleHi: '३०-दिवसीय गोचर मानचित्र',
    titleEn: 'Transit Map',
    subHi: '१२-भाव ग्रह गोचर, अष्टकवर्ग व जन्म युति',
    subEn: '12-house planetary map, SAV & natal triggers',
  },
];
const TEMPLATE_OPTIONS = ALL_TEMPLATE_OPTIONS.filter((t) => !isShareCardHidden(t.id));

const ASPECT_OPTIONS: {
  id: ShareCardAspectRatio;
  icon: string;
  shortHi: string;
  shortEn: string;
  channelHi: string;
  channelEn: string;
}[] = [
  {
    id: '4:5',
    icon: 'crop_portrait',
    shortHi: '४:५ फ़ीड',
    shortEn: '4:5 Feed',
    channelHi: 'Instagram / WhatsApp',
    channelEn: 'Instagram / WhatsApp',
  },
  {
    id: '9:16',
    icon: 'smartphone',
    shortHi: '९:१६ स्टोरी',
    shortEn: '9:16 Story',
    channelHi: 'Reels / Status',
    channelEn: 'Stories / Status',
  },
  {
    id: '1:1',
    icon: 'crop_square',
    shortHi: '१:१ स्क्वायर',
    shortEn: '1:1 Square',
    channelHi: 'X / LinkedIn',
    channelEn: 'X / LinkedIn',
  },
];

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export const VisualShareCardStudio: React.FC<VisualShareCardStudioProps> = ({
  isOpen,
  onClose,
  panchang,
  selectedDate,
  languageMode,
  initialMode = 'panchang',
  initialFestival = null,
  behaviourLogs = [],
  onJumpToGunaMilan,
}) => {
  const isEn = languageMode === 'en';
  const { isDarkMode } = useAppSettings();
  const {
    profile,
    kundali,
    dasha,
    ashtakavargaReport,
    effectiveMilanPerson1,
    effectiveMilanPerson2,
  } = useUserProfile();

  const natalMoonRashi = useMemo(
    () => kundali.planets.find((p) => p.key === 'moon')?.rashiIndex ?? 1,
    [kundali.planets]
  );

  const upcomingFestivals = useMemo(
    () => getUpcomingVedicFestivals(selectedDate, panchang.city, 60),
    [selectedDate, panchang.city]
  );

  const selectedDateKey = useMemo(() => formatDateParam(selectedDate), [selectedDate]);
  const todayCheckIn = useMemo(
    () => behaviourLogs.find((entry) => entry.dateKey === selectedDateKey) ?? null,
    [behaviourLogs, selectedDateKey]
  );

  const [mode, setMode] = useState<StudioTemplateMode>(isShareCardHidden(initialMode) ? 'panchang' : initialMode);
  const [aspectRatio, setAspectRatio] = useState<ShareCardAspectRatio>('4:5');
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>(
    isDarkMode ? 'sandhya' : 'parchment'
  );
  const [selectedRashiIdx, setSelectedRashiIdx] = useState<number>(natalMoonRashi);
  useEffect(() => setSelectedRashiIdx(natalMoonRashi), [natalMoonRashi]);
  const [selectedFestivalId, setSelectedFestivalId] = useState<string>('');
  const [showMuhurat, setShowMuhurat] = useState(true);
  const [showAlignment, setShowAlignment] = useState(!isHidden('behaviour-hub'));
  const [showCoordinates, setShowCoordinates] = useState(true);
  const [showPlain, setShowPlain] = useState(true);
  const [customBlessing, setCustomBlessing] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(isShareCardHidden(initialMode) ? 'panchang' : initialMode);
    setCardTheme(isDarkMode ? 'sandhya' : 'parchment');
    setStatusMessage(null);
    if (initialFestival) {
      setSelectedFestivalId(initialFestival.id);
    } else if (upcomingFestivals.length > 0) {
      setSelectedFestivalId((prev) =>
        upcomingFestivals.some((ev) => ev.id === prev) ? prev : upcomingFestivals[0].id
      );
    }
  }, [isOpen, initialMode, initialFestival, isDarkMode, upcomingFestivals]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const activeFestival: UpcomingVedicEvent | null = useMemo(() => {
    if (initialFestival && (!selectedFestivalId || selectedFestivalId === initialFestival.id)) {
      return initialFestival;
    }
    return (
      upcomingFestivals.find((ev) => ev.id === selectedFestivalId) ??
      upcomingFestivals[0] ??
      null
    );
  }, [initialFestival, upcomingFestivals, selectedFestivalId]);

  const milanReport = useMemo(() => {
    const city1 =
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson1.cityId) ?? INDIAN_CITIES[0];
    const city2 =
      INDIAN_CITIES.find((c) => c.id === effectiveMilanPerson2.cityId) ?? INDIAN_CITIES[0];
    return calculateAshtakootaMilan(
      {
        name: effectiveMilanPerson1.name,
        birthDateStr: effectiveMilanPerson1.birthDateStr,
        birthTimeStr: effectiveMilanPerson1.birthTimeStr,
        city: city1,
      },
      {
        name: effectiveMilanPerson2.name,
        birthDateStr: effectiveMilanPerson2.birthDateStr,
        birthTimeStr: effectiveMilanPerson2.birthTimeStr,
        city: city2,
      },
      selectedDate
    );
  }, [effectiveMilanPerson1, effectiveMilanPerson2, selectedDate]);

  const dailyRashifal = useMemo(
    () => computeDailyRashifal(panchang, selectedRashiIdx),
    [panchang, selectedRashiIdx]
  );

  const behaviourPulse = useMemo(
    () => calculateDailyBehaviourPulse(panchang, kundali, dasha),
    [panchang, kundali, dasha]
  );

  const monthlyTrend = useMemo(
    () =>
      mode === 'monthly-trend'
        ? buildMonthlyCosmicTrend(selectedDate, panchang.city, kundali, 'forward30', 30)
        : null,
    [mode, selectedDate, panchang.city, kundali]
  );

  const cosmicTransitMap = useMemo(
    () =>
      mode === 'transit-map'
        ? buildCosmicTransitMapData({
            selectedDate,
            kundali,
            city: panchang.city,
            ashtakavargaReport,
            anchorMode: 'lagna',
            windowMode: 'forward30',
          })
        : null,
    [mode, selectedDate, kundali, panchang.city, ashtakavargaReport]
  );

  const activeDimensions = SHARE_CARD_DIMENSIONS[aspectRatio];

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'festival' && !activeFestival) {
      setPreviewUrl(null);
      setRendering(false);
      return;
    }
    let cancelled = false;
    setRendering(true);

    const timer = window.setTimeout(async () => {
      try {
        const url = await renderVisualShareCardDataUrl({
          mode: mode as ShareCardMode,
          theme: cardTheme,
          aspectRatio,
          panchang,
          rashifal: dailyRashifal,
          kundali,
          dasha,
          behaviourPulse,
          todayCheckIn,
          festival: activeFestival,
          festivalSenderName: customBlessing.trim() || profile.name.trim() || undefined,
          gunaMilan: milanReport,
          monthlyTrend,
          cosmicTransitMap,
          profileName: profile.name.trim() || undefined,
          showMuhurat,
          showAlignment,
          showCoordinates,
          showPlain,
          customBlessing: customBlessing.trim() || undefined,
          languageMode,
        });
        if (!cancelled) {
          setPreviewUrl(url);
        }
      } catch {
        if (!cancelled) {
          setStatusMessage(
            pickLang(
              languageMode,
              'इस ब्राउज़र में शेयर कार्ड प्रीव्यू तैयार नहीं हो सका।',
              'Could not render share card preview in this browser.'
            )
          );
        }
      } finally {
        if (!cancelled) {
          setRendering(false);
        }
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    isOpen,
    mode,
    aspectRatio,
    cardTheme,
    panchang,
    dailyRashifal,
    kundali,
    dasha,
    behaviourPulse,
    todayCheckIn,
    activeFestival,
    milanReport,
    monthlyTrend,
    cosmicTransitMap,
    profile.name,
    showMuhurat,
    showAlignment,
    showCoordinates,
    showPlain,
    customBlessing,
    languageMode,
  ]);

  const baseTextSummary = useMemo(() => {
    const tithi = panchang.limbs[0]?.nameHi ?? '';
    const nakshatra = panchang.limbs[2]?.nameHi ?? '';
    const yoga = panchang.limbs[3]?.nameHi ?? '';
    const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
    const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

    if (mode === 'festival' && activeFestival) {
      return buildFestivalGreetingText(
        activeFestival,
        panchang.city.nameHi,
        customBlessing.trim() || profile.name.trim() || undefined
      );
    }
    if (mode === 'guna-milan') {
      return buildGunaMilanCardText(milanReport);
    }
    if (mode === 'rashifal') {
      return [
        `सूर्य पंचांग · ${dailyRashifal.rashiMeta.nameHi} राशि — ${panchang.dateStrHi}`,
        `${dailyRashifal.forecast.chandrabalaLabelHi} · ${dailyRashifal.forecast.toneHi}`,
        `कार्य: ${dailyRashifal.forecast.careerHi}`,
        `अर्थ: ${dailyRashifal.forecast.financeHi}`,
        ...(isHidden('day-number-color') ? [] : [`शुभ रंग/अंक: ${dailyRashifal.rashiMeta.luckyColorHi} · ${dailyRashifal.rashiMeta.luckyNumber}`]),
        `उपाय: ${dailyRashifal.rashiMeta.dailyUpayaHi}`,
      ].join('\n');
    }
    if (mode === 'kundali') {
      return [
        `सूर्य पंचांग · ${profile.name || 'जन्म कुंडली सारांश'}`,
        `लग्न: ${kundali.lagnaRashiNameHi} · जन्म राशि: ${kundali.avakahada.janmaRashiHi} · नक्षत्र: ${kundali.avakahada.janmaNakshatraHi}`,
        `महादशा / अन्तर्दशा: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`,
        `गण: ${kundali.avakahada.ganaHi} · नाड़ी: ${kundali.avakahada.nadiHi} · योनि: ${kundali.avakahada.yoniHi}`,
      ].join('\n');
    }
    if (mode === 'behaviour') {
      return [
        `मानव व्यवहार पल्स · ${panchang.dateStrHi}`,
        `${behaviourPulse.weatherLabelHi} (${behaviourPulse.harmonyScore}%)`,
        `${behaviourPulse.mindToneHi}`,
        `सार्थक अभ्यास: ${behaviourPulse.doActionHi}`,
        `सावधानी: ${behaviourPulse.avoidActionHi}`,
      ].join('\n');
    }
    if (mode === 'dasha') {
      return buildDashaShareCardText(dasha, kundali, profile.name, isEn);
    }
    if (mode === 'monthly-trend' && monthlyTrend) {
      return buildMonthlyTrendShareText(monthlyTrend, panchang.city.nameHi, isEn);
    }
    if (mode === 'transit-map' && cosmicTransitMap) {
      return buildCosmicTransitShareText(cosmicTransitMap, profile.name, isEn);
    }

    if (isEn) {
      return [
        `Surya Panchang — ${panchang.dateStrHi} (${panchang.city.nameEn})`,
        `Tithi: ${tithi} · Nakshatra: ${nakshatra} · Yoga: ${yoga}`,
        `Sunrise: ${formatTimeShortHi(panchang.sunriseMinutes)} · Sunset: ${formatTimeShortHi(panchang.sunsetMinutes)}`,
        showAlignment
          ? `Daily Alignment: ${behaviourPulse.harmonyScore}% (${behaviourPulse.weatherLabelHi}) · Dasha: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`
          : '',
        abhijit
          ? `Abhijit Muhurat: ${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`
          : '',
        rahu
          ? `Rahu Kaal: ${formatTimeShortHi(rahu.startMinutes)} – ${formatTimeShortHi(rahu.endMinutes)}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    return [
      `सूर्य पंचांग — ${panchang.dateStrHi} (${panchang.weekdayHi})`,
      `नगर: ${panchang.city.nameHi} · विक्रम संवत् ${panchang.vikramSamvat}`,
      `तिथि: ${tithi} · नक्षत्र: ${nakshatra} · योग: ${yoga}`,
      `सूर्योदय: ${formatTimeShortHi(panchang.sunriseMinutes)} · सूर्यास्त: ${formatTimeShortHi(panchang.sunsetMinutes)}`,
      showAlignment
        ? `दैनिक संतुलन: ${behaviourPulse.harmonyScore}% (${behaviourPulse.weatherLabelHi}) · दशा: ${dasha.activeMahadasha.planet.nameHi} / ${dasha.activeAntardasha.planet.nameHi}`
        : '',
      abhijit
        ? `अभिजित मुहूर्त: ${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(abhijit.endMinutes)}`
        : '',
      rahu
        ? `राहुकाल: ${formatTimeShortHi(rahu.startMinutes)} – ${formatTimeShortHi(rahu.endMinutes)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [
    mode,
    panchang,
    activeFestival,
    milanReport,
    dailyRashifal,
    kundali,
    dasha,
    behaviourPulse,
    monthlyTrend,
    cosmicTransitMap,
    profile.name,
    customBlessing,
    showAlignment,
    isEn,
  ]);

  // कॉपी और शेयर वाले मैसेज में भी वही आसान मतलब
  const textSummary = useMemo(() => {
    if (!showPlain) return baseTextSummary;
    const plain = getShareCardPlain({
      mode: mode as ShareCardMode,
      panchang,
      rashifal: dailyRashifal,
      kundali,
      dasha,
      behaviourPulse,
      festival: activeFestival,
      gunaMilan: milanReport,
      monthlyTrend,
      cosmicTransitMap,
    });
    return [baseTextSummary, ...plainShareLines(plain, isEn)].join('\n');
  }, [
    baseTextSummary,
    showPlain,
    mode,
    panchang,
    dailyRashifal,
    kundali,
    dasha,
    behaviourPulse,
    activeFestival,
    milanReport,
    monthlyTrend,
    cosmicTransitMap,
    isEn,
  ]);

  const dateStamp = selectedDateKey;
  const fileName = `surya-panchang-${mode}-${aspectRatio.replace(':', 'x')}-${dateStamp}.png`;

  const handleDownloadPng = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusMessage(
      pickLang(
        languageMode,
        `${fileName} (${activeDimensions.width}×${activeDimensions.height} PNG) डाउनलोड हो गया।`,
        `Saved ${fileName} (${activeDimensions.width}×${activeDimensions.height} PNG).`
      )
    );
  };

  const handleCopyImage = async () => {
    if (!previewUrl) return;
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        handleDownloadPng();
        return;
      }
      const blob = dataUrlToBlob(previewUrl);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatusMessage(
        pickLang(
          languageMode,
          'PNG कार्ड छवि क्लिपबोर्ड पर कॉपी हो गई — सीधे पेस्ट करें।',
          'Card image copied to clipboard — ready to paste.'
        )
      );
    } catch {
      setStatusMessage(
        pickLang(
          languageMode,
          'छवि क्लिपबोर्ड पर कॉपी नहीं हो सकी — PNG डाउनलोड बटन का उपयोग करें।',
          'Clipboard image copy is blocked here — use Download PNG instead.'
        )
      );
    }
  };

  const handleNativeShare = async () => {
    if (!previewUrl) return;
    try {
      const blob = dataUrlToBlob(previewUrl);
      const file = new File([blob], fileName, { type: 'image/png' });
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: pickLang(languageMode, 'सूर्य पंचांग — विजुअल शेयर कार्ड', 'Surya Panchang — Share Card'),
          text: textSummary,
          files: [file],
        });
        setStatusMessage(
          pickLang(languageMode, 'कार्ड सफलतापूर्वक साझा किया गया।', 'Card shared successfully.')
        );
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: pickLang(languageMode, 'सूर्य पंचांग', 'Surya Panchang'),
          text: textSummary,
        });
        setStatusMessage(
          pickLang(languageMode, 'सारांश साझा किया गया।', 'Summary shared.')
        );
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }
    handleDownloadPng();
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(textSummary);
      setStatusMessage(
        pickLang(
          languageMode,
          'कार्ड का टेक्स्ट सारांश क्लिपबोर्ड पर कॉपी हो गया।',
          'Text summary copied to clipboard.'
        )
      );
    } catch {
      setStatusMessage(
        pickLang(languageMode, 'क्लिपबोर्ड अनुमति उपलब्ध नहीं है।', 'Clipboard permission unavailable.')
      );
    }
  };

  if (!isOpen) return null;

  const previewFrameClass =
    aspectRatio === '9:16'
      ? 'w-full max-w-[260px] aspect-[9/16]'
      : aspectRatio === '1:1'
        ? 'w-full max-w-[380px] aspect-square'
        : 'w-full max-w-[380px] aspect-[4/5]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={pickLang(languageMode, 'विजुअल शेयर कार्ड स्टूडियो', 'Visual Share Card Studio')}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Studio Header */}
        <header className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                auto_awesome_mosaic
              </span>
            </span>
            <div className="min-w-0">
              <h2 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                {pickLang(languageMode, 'विजुअल शेयर कार्ड स्टूडियो', 'Visual Share Card Studio')}
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {pickLang(
                  languageMode,
                  'सोशल मीडिया फ़ीड, स्टोरी और स्टेटस के लिए उच्च-गुणवत्ता पंचांग व संतुलन कार्ड तैयार करें',
                  'Export high-resolution Panchang & Daily Alignment cards for Feed, Stories, and Social'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={pickLang(languageMode, 'स्टूडियो बंद करें', 'Close studio')}
            className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </header>

        {/* Main Studio Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Controls */}
          <div className="lg:col-span-5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-5">
            {/* Template Picker */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, '१. कार्ड टेम्पलेट चुनें', '1. Select Card Template')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {TEMPLATE_OPTIONS.map((tpl) => {
                  const active = mode === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setMode(tpl.id)}
                      className={`p-3 rounded-lg border text-left transition-colors flex flex-col gap-1 ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                          {tpl.icon}
                        </span>
                        <span className="text-xs font-semibold truncate">
                          {isEn ? tpl.titleEn : tpl.titleHi}
                        </span>
                      </div>
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-1">
                        {isEn ? tpl.subEn : tpl.subHi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Social Aspect Ratio Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, '२. सोशल मीडिया आकार', '2. Social Aspect Ratio')}
              </span>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = aspectRatio === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAspectRatio(opt.id)}
                      className={`p-2 sm:p-2.5 rounded-lg border text-left transition-colors flex flex-col gap-0.5 ${
                        active
                          ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                          {opt.icon}
                        </span>
                        <span className="text-xs font-semibold tabular-nums whitespace-nowrap">
                          {isEn ? opt.shortEn : opt.shortHi}
                        </span>
                      </div>
                      <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {isEn ? opt.channelEn : opt.channelHi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Festival Selector when in Festival Mode */}
            {mode === 'festival' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="share-festival-select"
                  className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {pickLang(
                    languageMode,
                    'आगामी पर्व या व्रत चुनें (अगले ६० दिन)',
                    'Upcoming Festival or Vrat (Next 60 Days)'
                  )}
                </label>
                {upcomingFestivals.length === 0 ? (
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant">
                    {pickLang(
                      languageMode,
                      'इस अवधि में कोई आगामी पर्व उपलब्ध नहीं है।',
                      'No upcoming festivals in this 60-day window.'
                    )}
                  </p>
                ) : (
                  <select
                    id="share-festival-select"
                    value={activeFestival?.id ?? ''}
                    onChange={(e) => setSelectedFestivalId(e.target.value)}
                    className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {upcomingFestivals.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.titleHi} — {ev.dateStrHi} ({ev.relativeLabelHi})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Guna Milan Active Couple Summary */}
            {mode === 'guna-milan' && (
              <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {milanReport.person1.name} × {milanReport.person2.name}
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary shrink-0">
                    {milanReport.totalObtained} / 36 गुण
                  </span>
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {milanReport.verdictTitleHi} · {milanReport.manglikComparison.verdictTitleHi}
                </div>
                {onJumpToGunaMilan && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToGunaMilan();
                    }}
                    className="self-start text-xs font-medium text-light-primary dark:text-dark-primary hover:underline pt-0.5 whitespace-nowrap"
                  >
                    {pickLang(languageMode, 'वर / वधू विवरण बदलें →', 'Edit Partner Details →')}
                  </button>
                )}
              </div>
            )}

            {/* Active Dasha Summary */}
            {mode === 'dasha' && (
              <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {dasha.activeMahadasha.planet.nameHi} महादशा / {dasha.activeAntardasha.planet.nameHi} अन्तर्दशा
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary shrink-0">
                    {Math.round(dasha.activeAntardasha.progressPct)}% {isEn ? 'elapsed' : 'पूर्ण'}
                  </span>
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? `Active until ${dasha.activeAntardasha.endStrHi}` : `${dasha.activeAntardasha.endStrHi} तक सक्रिय`} · {dasha.activeMahadasha.planet.mahadashaThemeHi}
                </div>
              </div>
            )}

            {/* Rashi Selector when in Rashifal Mode */}
            {mode === 'rashifal' && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="share-rashi-select"
                  className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {pickLang(languageMode, 'जन्म राशि चुनें', 'Select Moon Sign')}
                </label>
                <select
                  id="share-rashi-select"
                  value={selectedRashiIdx}
                  onChange={(e) => setSelectedRashiIdx(Number(e.target.value))}
                  className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  {RASHI_META_TABLE.map((r) => (
                    <option key={r.rashiIndex} value={r.rashiIndex}>
                      {isEn ? `${r.nameEn} (${r.nameHi})` : `${r.nameHi} राशि`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Theme Picker */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, '३. डिज़ाइन थीम चुनें', '3. Card Theme')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCardTheme('parchment')}
                  className={`p-3 rounded-lg border text-left transition-colors flex items-center gap-2.5 ${
                    cardTheme === 'parchment'
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                  }`}
                >
                  <span className="w-6 h-6 rounded-md border border-[#D4C5B3] bg-[#FEF9F1] flex items-center justify-center shrink-0">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#6E091C]" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {pickLang(languageMode, 'सूर्य उत्सव', 'Surya Utsav')}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pickLang(languageMode, 'उज्ज्वल हस्तपत्र', 'Warm Parchment')}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setCardTheme('sandhya')}
                  className={`p-3 rounded-lg border text-left transition-colors flex items-center gap-2.5 ${
                    cardTheme === 'sandhya'
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container'
                  }`}
                >
                  <span className="w-6 h-6 rounded-md border border-[#44372C] bg-[#161210] flex items-center justify-center shrink-0">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#E5AA4E]" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {pickLang(languageMode, 'नक्षत्र दीप', 'Nakshatra Deep')}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {pickLang(languageMode, 'गहन रात्रि', 'Observatory Dark')}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Layer Toggles & Blessing / Sender */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {pickLang(languageMode, '४. विवरण व शुभकामना पंक्ति', '4. Details & Personal Note')}
              </span>

              {mode === 'panchang' && !isHidden('behaviour-hub') && (
                <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                      {pickLang(
                        languageMode,
                        'दैनिक संतुलन, दशा व चेक-इन जोड़ें',
                        'Include Daily Alignment & Dasha'
                      )}
                    </div>
                    {todayCheckIn && (
                      <div className="text-[11px] text-light-tertiary dark:text-dark-tertiary tabular-nums">
                        {pickLang(
                          languageMode,
                          `आज का लॉग शामिल: फ़ोकस ${todayCheckIn.focus}/5 · ऊर्जा ${todayCheckIn.energy}/5`,
                          `Includes check-in: Focus ${todayCheckIn.focus}/5 · Energy ${todayCheckIn.energy}/5`
                        )}
                      </div>
                    )}
                  </div>
                  <input aria-label="Toggle option in Visual Share Card Studio"
                    type="checkbox"
                    checked={showAlignment}
                    onChange={(e) => setShowAlignment(e.target.checked)}
                    className="w-4 h-4 accent-[#6E091C] shrink-0"
                  />
                </label>
              )}

              {mode === 'panchang' && (
                <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer">
                  <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                    {pickLang(
                      languageMode,
                      'अभिजित मुहूर्त व राहुकाल दर्शाएँ',
                      'Show Abhijit Muhurat & Rahu Kaal'
                    )}
                  </span>
                  <input aria-label="Toggle option in Visual Share Card Studio"
                    type="checkbox"
                    checked={showMuhurat}
                    onChange={(e) => setShowMuhurat(e.target.checked)}
                    className="w-4 h-4 accent-[#6E091C] shrink-0"
                  />
                </label>
              )}

              <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer">
                <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                  {pickLang(languageMode, 'आसान भाषा में मतलब जोड़ें', 'Add meaning in simple words')}
                </span>
                <input
                  type="checkbox"
                  checked={showPlain}
                  onChange={(e) => setShowPlain(e.target.checked)}
                  className="w-4 h-4 accent-[#6E091C] shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer">
                <span className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
                  {pickLang(
                    languageMode,
                    'नगर अक्षांश-देशांतर फ़ुटर दिखाएँ',
                    'Show Location Coordinates Footer'
                  )}
                </span>
                <input aria-label="Toggle option in Visual Share Card Studio"
                  type="checkbox"
                  checked={showCoordinates}
                  onChange={(e) => setShowCoordinates(e.target.checked)}
                  className="w-4 h-4 accent-[#6E091C] shrink-0"
                />
              </label>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="share-custom-blessing"
                  className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {mode === 'festival'
                    ? pickLang(languageMode, 'प्रेषक का नाम / परिवार (वैकल्पिक)', 'Sender / Family Name (Optional)')
                    : pickLang(languageMode, 'व्यक्तिगत शुभकामना / नाम (वैकल्पिक)', 'Personal Blessing / Name (Optional)')}
                </label>
                <input
                  id="share-custom-blessing"
                  type="text"
                  maxLength={72}
                  value={customBlessing}
                  onChange={(e) => setCustomBlessing(e.target.value)}
                  placeholder={
                    mode === 'festival'
                      ? pickLang(languageMode, 'उदा. शर्मा परिवार की ओर से सस्नेह शुभकामनाएँ', 'e.g. Warm wishes from Sharma Family')
                      : pickLang(languageMode, 'उदा. शुभं भवतु — शर्मा परिवार', 'e.g. Shubham Bhavatu — Focused & Aligned')
                  }
                  className="min-h-[40px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline"
                />
              </div>
            </div>

            {/* Export Actions */}
            <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2">
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!previewUrl || rendering}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    download
                  </span>
                  <span>{pickLang(languageMode, 'PNG डाउनलोड', 'Download PNG')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  disabled={!previewUrl || rendering}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-lg border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    share
                  </span>
                  <span>{pickLang(languageMode, 'कार्ड साझा करें', 'Share Card')}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyImage}
                  disabled={!previewUrl || rendering}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    image
                  </span>
                  <span>{pickLang(languageMode, 'छवि कॉपी करें', 'Copy Image')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    content_copy
                  </span>
                  <span>{pickLang(languageMode, 'टेक्स्ट कॉपी करें', 'Copy Text')}</span>
                </button>
              </div>
              {statusMessage && (
                <p className="text-xs text-light-tertiary dark:text-dark-tertiary font-medium pt-1">
                  {statusMessage}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Live Preview Stage */}
          <div className="lg:col-span-7 p-4 sm:p-5 bg-light-surface-container-low dark:bg-dark-surface flex flex-col items-center justify-center gap-3">
            <div
              className={`${previewFrameClass} rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container overflow-hidden shadow-lg flex items-center justify-center relative transition-all duration-200 motion-reduce:transition-none`}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={pickLang(languageMode, 'विजुअल शेयर कार्ड प्रीव्यू', 'Visual share card preview')}
                  decoding="async"
                  loading="lazy"
                  className={`w-full h-full object-contain transition-opacity duration-150 motion-reduce:transition-none ${
                    rendering ? 'opacity-65' : 'opacity-100'
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="material-symbols-outlined text-[28px] animate-spin motion-reduce:animate-none" aria-hidden="true">
                    progress_activity
                  </span>
                  <span className="tabular-nums">
                    {activeDimensions.width}×{activeDimensions.height}{' '}
                    {pickLang(languageMode, 'कार्ड तैयार हो रहा है...', 'card rendering...')}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                {activeDimensions.width} × {activeDimensions.height} px ({aspectRatio})
              </span>
              <span>·</span>
              <span>{isEn ? panchang.city.nameEn : panchang.city.nameHi}</span>
              <span>·</span>
              <span>{dateStamp}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
