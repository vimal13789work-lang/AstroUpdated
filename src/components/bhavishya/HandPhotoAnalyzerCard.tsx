import { PlainMeaning } from '../common/PlainMeaning';
import { plainHandReading } from '../../lib/plainReading';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  Check,
  Clock,
  Eye,
  Hand,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { PalmSelection } from '../../lib/bhavishyaVidyaEngine';
import type { KundaliData } from '../../lib/vedicKundali';
import { formatDigits } from '../../lib/numeralUtils';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { palmChartMatch } from '../../lib/bodyScans';
import {
  analyzeHandPhotoOfflineAsync,
  compareHandsOffline,
  compressHandImage,
  deleteHandPhotoReading,
  loadHandPhotoReadings,
  loadImageElement,
  OPEN_SOURCE_ENGINES,
  recalculateAnalysisWithCalibration,
  renderPalmOverlayCanvas,
  runMediaPipeHandDetection,
  saveHandPhotoReading,
  warmOfflineHandEngine,
  type HandGeometryResult,
  type HandPhotoAnalysisResponse,
  type SavedHandPhotoReading,
} from '../../lib/handPhotoEngine';

interface HandPhotoAnalyzerCardProps {
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  onApplyLineMappings: (mappings: PalmSelection) => void;
}

interface DualSlotState {
  imageDataUrl: string;
  geometry: HandGeometryResult | null;
  analysis: HandPhotoAnalysisResponse | null;
}

const EMPTY_DUAL_SLOT: DualSlotState = {
  imageDataUrl: '',
  geometry: null,
  analysis: null,
};

export const HandPhotoAnalyzerCard: React.FC<HandPhotoAnalyzerCardProps> = ({
  languageMode,
  kundali,
  onApplyLineMappings,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const { activeProfileId: profileId } = useUserProfile();
  const fmt = useCallback((v: string | number) => formatDigits(v, numeralStyle), [numeralStyle]);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const leftInputRef = useRef<HTMLInputElement | null>(null);
  const rightInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [scanMode, setScanMode] = useState<'single' | 'compare'>('single');
  const [handNote, setHandNote] = useState<'auto' | 'left' | 'right'>('auto');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [geometry, setGeometry] = useState<HandGeometryResult | null>(null);
  const [savedGeoSummary, setSavedGeoSummary] = useState<
    SavedHandPhotoReading['geometrySummary'] | null
  >(null);
  const [analysis, setAnalysis] = useState<HandPhotoAnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [appliedNotice, setAppliedNotice] = useState(false);
  const [calibrationOpen, setCalibrationOpen] = useState(false);

  // Dual-hand Left (Innate) vs Right (Karma) comparison slots
  const [leftSlot, setLeftSlot] = useState<DualSlotState>(EMPTY_DUAL_SLOT);
  const [rightSlot, setRightSlot] = useState<DualSlotState>(EMPTY_DUAL_SLOT);
  const [dualBusy, setDualBusy] = useState<'left' | 'right' | null>(null);

  // Canvas overlay toggles
  const [showCreaseFilter, setShowCreaseFilter] = useState(false);
  const [showDetectedLines, setShowDetectedLines] = useState(true);
  const [showAgeMarkers, setShowAgeMarkers] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showMounts, setShowMounts] = useState(true);

  const [modelState, setModelState] = useState<'idle' | 'caching' | 'ready' | 'fallback'>('idle');
  const [savedReadings, setSavedReadings] = useState<SavedHandPhotoReading[]>(() =>
    loadHandPhotoReadings(profileId)
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || !imageDataUrl) return;
    renderPalmOverlayCanvas(canvas, img, geometry, {
      showSkeleton,
      showMounts,
      showDetectedLines,
      showAgeMarkers,
      creaseFilter: showCreaseFilter,
      lineMappings: analysis?.lineMappings,
      isEn,
    });
  }, [
    imageDataUrl,
    geometry,
    showSkeleton,
    showMounts,
    showDetectedLines,
    showAgeMarkers,
    showCreaseFilter,
    analysis,
    isEn,
  ]);

  useEffect(() => {
    let active = true;
    warmOfflineHandEngine().then((ok) => {
      if (!active) return;
      setModelState(ok ? 'ready' : 'fallback');
    });
    return () => {
      active = false;
    };
  }, []);

  const handlePrepareOffline = async () => {
    setModelState('caching');
    const ok = await warmOfflineHandEngine();
    setModelState(ok ? 'ready' : 'fallback');
  };

  const runFullAnalysis = useCallback(
    async (
      img: HTMLImageElement,
      thumbnailDataUrl: string,
      sideNote: 'auto' | 'left' | 'right',
      saveToHistory: boolean,
      fullDataUrl?: string
    ) => {
      setIsAnalyzing(true);
      setErrorMsg(null);
      try {
        const detectedGeo = await runMediaPipeHandDetection(img);
        setGeometry(detectedGeo);
        setSavedGeoSummary(null);
        setModelState(detectedGeo ? 'ready' : (prev) => (prev === 'idle' ? 'fallback' : prev));

        const result = await analyzeHandPhotoOfflineAsync({
          img,
          geometry: detectedGeo,
          handNote: sideNote,
          languageMode,
          kundali,
        });
        setAnalysis(result);

        // Auto-populate matching side in Dual-Hand Comparison
        if (result.isValidHand && fullDataUrl) {
          if (result.detectedSide === 'left') {
            setLeftSlot({ imageDataUrl: fullDataUrl, geometry: detectedGeo, analysis: result });
          } else if (result.detectedSide === 'right') {
            setRightSlot({ imageDataUrl: fullDataUrl, geometry: detectedGeo, analysis: result });
          }
        }

        if (saveToHistory && result.isValidHand) {
          const entry: SavedHandPhotoReading = {
            profileId,
            id: `palm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: new Date().toISOString(),
            handNote: sideNote,
            languageMode,
            thumbnailDataUrl,
            geometrySummary: detectedGeo
              ? {
                  element: detectedGeo.element,
                  elementLabelHi: detectedGeo.elementLabelHi,
                  elementLabelEn: detectedGeo.elementLabelEn,
                  palmAspectRatio: detectedGeo.palmAspectRatio,
                  digitRatio2D4D: detectedGeo.digitRatio2D4D,
                  thumbSpreadDeg: detectedGeo.thumbSpreadDeg,
                  handedness: detectedGeo.handedness,
                }
              : undefined,
            analysis: result,
          };
          setSavedReadings(saveHandPhotoReading(entry));
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isEn
              ? 'Unable to analyze this image locally.'
              : 'इस फ़ोटो का स्थानीय विश्लेषण नहीं हो सका।'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [isEn, kundali, languageMode, profileId]
  );

  const handleFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setAppliedNotice(false);
    setIsAnalyzing(true);

    try {
      const payload = await compressHandImage(file, 1024, 0.85);
      const img = await loadImageElement(payload.dataUrl);
      loadedImageRef.current = img;
      setImageDataUrl(payload.dataUrl);
      await runFullAnalysis(img, payload.thumbnailDataUrl, handNote, true, payload.dataUrl);
    } catch (err) {
      setIsAnalyzing(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not open image file.'
            : 'फ़ोटो फ़ाइल खोली नहीं जा सकी।'
      );
    }
  };

  const handleDualFileSelected = async (
    side: 'left' | 'right',
    file: File | null | undefined
  ) => {
    if (!file) return;
    setDualBusy(side);
    setErrorMsg(null);
    try {
      const payload = await compressHandImage(file, 1024, 0.85);
      const img = await loadImageElement(payload.dataUrl);
      const detectedGeo = await runMediaPipeHandDetection(img);
      const result = await analyzeHandPhotoOfflineAsync({
        img,
        geometry: detectedGeo,
        handNote: side,
        languageMode,
        kundali,
      });
      const slotData: DualSlotState = {
        imageDataUrl: payload.dataUrl,
        geometry: detectedGeo,
        analysis: result,
      };
      if (side === 'left') setLeftSlot(slotData);
      else setRightSlot(slotData);

      if (result.isValidHand) {
        setSavedReadings(
          saveHandPhotoReading({
            profileId,
            id: `palm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: new Date().toISOString(),
            handNote: side,
            languageMode,
            thumbnailDataUrl: payload.thumbnailDataUrl,
            geometrySummary: detectedGeo
              ? {
                  element: detectedGeo.element,
                  elementLabelHi: detectedGeo.elementLabelHi,
                  elementLabelEn: detectedGeo.elementLabelEn,
                  palmAspectRatio: detectedGeo.palmAspectRatio,
                  digitRatio2D4D: detectedGeo.digitRatio2D4D,
                  thumbSpreadDeg: detectedGeo.thumbSpreadDeg,
                  handedness: detectedGeo.handedness,
                }
              : undefined,
            analysis: result,
          })
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not process hand image.'
            : 'फ़ोटो का विश्लेषण नहीं हो सका।'
      );
    } finally {
      setDualBusy(null);
    }
  };

  const dualComparison = useMemo(() => {
    if (!leftSlot.analysis || !rightSlot.analysis) return null;
    return compareHandsOffline(leftSlot.analysis, rightSlot.analysis, languageMode);
  }, [leftSlot.analysis, rightSlot.analysis, languageMode]);

  const handleReanalyze = async (nextHandNote?: 'auto' | 'left' | 'right') => {
    const img = loadedImageRef.current;
    if (!img) return;
    const effectiveSide = nextHandNote ?? handNote;
    await runFullAnalysis(img, '', effectiveSide, false);
  };

  const handleCalibrateLine = <K extends keyof Omit<PalmSelection, 'signs'>>(
    key: K,
    value: PalmSelection[K]
  ) => {
    if (!analysis) return;
    const nextMappings: PalmSelection = {
      ...analysis.lineMappings,
      [key]: value,
    };
    setAnalysis(recalculateAnalysisWithCalibration(analysis, nextMappings, languageMode));
  };

  const handleApplyToDiagram = () => {
    if (!analysis) return;
    onApplyLineMappings(analysis.lineMappings);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 3000);
  };

  const handleReset = () => {
    loadedImageRef.current = null;
    setImageDataUrl('');
    setGeometry(null);
    setSavedGeoSummary(null);
    setAnalysis(null);
    setErrorMsg(null);
    setAppliedNotice(false);
    setCalibrationOpen(false);
  };

  const handleLoadSaved = (item: SavedHandPhotoReading) => {
    setScanMode('single');
    setErrorMsg(null);
    setAppliedNotice(false);
    setHandNote(item.handNote);
    setAnalysis(item.analysis);
    setGeometry(null);
    setSavedGeoSummary(item.geometrySummary ?? null);
    if (item.thumbnailDataUrl) {
      loadImageElement(item.thumbnailDataUrl)
        .then((img) => {
          loadedImageRef.current = img;
          setImageDataUrl(item.thumbnailDataUrl);
        })
        .catch(() => {
          setImageDataUrl('');
        });
    } else {
      setImageDataUrl('');
    }
  };

  const handleDeleteSaved = (id: string) => {
    setSavedReadings(deleteHandPhotoReading(id, profileId));
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3.5">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{isEn ? '100% On-Device' : '१००% डिवाइस पर'}</span>
            <span aria-hidden="true">·</span>
            <span>{isEn ? 'Auto-Tilt & DoG Valley Filter' : 'ऑटो-सीधा व DoG वैली फ़िल्टर'}</span>
            <span aria-hidden="true">·</span>
            <span>{isEn ? 'Complete Offline' : 'पूर्णतः ऑफ़लाइन'}</span>
          </div>
          <h3 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Hand Photo & Crease Analyzer (Offline Computer Vision)'
              : 'हथेली फ़ोटो एवं रेखा स्कैनर (ऑफ़लाइन कंप्यूटर विज़न)'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Single vs Dual-Hand Comparison Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
            role="tablist"
            aria-label={isEn ? 'Scan mode' : 'स्कैन मोड'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={scanMode === 'single'}
              onClick={() => setScanMode('single')}
              className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                scanMode === 'single'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {isEn ? 'Single Palm' : 'एकल हथेली'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={scanMode === 'compare'}
              onClick={() => setScanMode('compare')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                scanMode === 'compare'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Left vs Right' : 'बायाँ बनाम दायाँ'}</span>
            </button>
          </div>

          {scanMode === 'single' && (
            <div
              className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
              role="group"
              aria-label={isEn ? 'Hand selection' : 'हाथ चुनें'}
            >
              {(
                [
                  { id: 'auto', hi: 'स्वतः', en: 'Auto' },
                  { id: 'left', hi: 'बायाँ', en: 'Left' },
                  { id: 'right', hi: 'दायाँ', en: 'Right' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setHandNote(opt.id);
                    if (loadedImageRef.current) {
                      void handleReanalyze(opt.id);
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    handNote === opt.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? opt.en : opt.hi}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handlePrepareOffline}
            disabled={modelState === 'caching'}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
            title={
              isEn
                ? 'Verify or pre-cache local MediaPipe model for offline use'
                : 'ऑफ़लाइन उपयोग हेतु स्थानीय मॉडल जाँचें'
            }
          >
            <ShieldCheck className="w-3.5 h-3.5 text-light-tertiary dark:text-dark-tertiary" aria-hidden="true" />
            <span>
              {modelState === 'ready'
                ? isEn
                  ? 'Offline Ready'
                  : 'ऑफ़लाइन तैयार'
                : modelState === 'caching'
                  ? isEn
                    ? 'Preparing...'
                    : 'तैयार हो रहा...'
                  : isEn
                    ? 'Verify Offline'
                    : 'ऑफ़लाइन जाँचें'}
            </span>
          </button>
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={leftInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleDualFileSelected('left', e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={rightInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleDualFileSelected('right', e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {scanMode === 'compare' ? (
        /* -------------------------------------------------------------------
         * DUAL-HAND COMPARISON MODE (Left Innate vs Right Karma)
         * ----------------------------------------------------------------- */
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                {
                  side: 'left' as const,
                  slot: leftSlot,
                  titleHi: 'बायाँ हाथ (जन्मजात / स्वाभाविक प्रवृत्ति)',
                  titleEn: 'Left Hand (Innate / Birth Potential)',
                  inputRef: leftInputRef,
                },
                {
                  side: 'right' as const,
                  slot: rightSlot,
                  titleHi: 'दायाँ हाथ (कर्म / वर्तमान जीवन दिशा)',
                  titleEn: 'Right Hand (Active Karma / Current Path)',
                  inputRef: rightInputRef,
                },
              ] as const
            ).map((cfg) => (
              <div
                key={cfg.side}
                className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/40 dark:bg-dark-surface-container/30 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? cfg.titleEn : cfg.titleHi}
                  </span>
                  <button
                    type="button"
                    onClick={() => cfg.inputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {dualBusy === cfg.side
                        ? isEn
                          ? 'Scanning...'
                          : 'स्कैन...'
                        : cfg.slot.analysis
                          ? isEn
                            ? 'Replace'
                            : 'बदलें'
                          : isEn
                            ? 'Upload Photo'
                            : 'फ़ोटो अपलोड'}
                    </span>
                  </button>
                </div>

                {cfg.slot.imageDataUrl && cfg.slot.analysis ? (
                  <div className="flex items-start gap-3">
                    <img
                      src={cfg.slot.imageDataUrl}
                      alt={isEn ? cfg.titleEn : cfg.titleHi}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                    />
                    <div className="flex flex-col gap-1 text-xs min-w-0">
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {cfg.slot.analysis.headline}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                        {isEn
                          ? `Quality ${cfg.slot.analysis.imageQualityScore}% · Money Triangle ${cfg.slot.analysis.secondaryInsights.moneyTriangle.strength}%`
                          : `स्पष्टता ${fmt(cfg.slot.analysis.imageQualityScore)}% · धन-त्रिकोण ${fmt(cfg.slot.analysis.secondaryInsights.moneyTriangle.strength)}%`}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                        {cfg.slot.analysis.handShapeSummary}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant border border-dashed border-light-outline-variant/70 dark:border-dark-outline-variant/70 rounded">
                    {isEn
                      ? 'Upload this palm to compare innate tendencies vs. active karma.'
                      : 'तुलना के लिए इस हाथ की फ़ोटो अपलोड करें।'}
                  </div>
                )}
              </div>
            ))}
          </div>

          {dualComparison ? (
            <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {dualComparison.elementShift}
                </div>
                <h4 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {dualComparison.headline}
                </h4>
                <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {dualComparison.summary}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table
                  aria-label={isEn ? 'Left vs Right line comparison' : 'बाएँ बनाम दाएँ रेखा तुलना'}
                  className="w-full text-left text-xs border-collapse"
                >
                  <thead>
                    <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <th scope="col" className="py-2 pr-3 font-medium">
                        {isEn ? 'Line' : 'रेखा'}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium text-right">
                        {isEn ? 'Left (Innate)' : 'बायाँ (जन्मजात)'}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium text-right">
                        {isEn ? 'Right (Karma)' : 'दायाँ (कर्म)'}
                      </th>
                      <th scope="col" className="py-2 pr-3 font-medium text-right">
                        {isEn ? 'Shift' : 'परिवर्तन'}
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        {isEn ? 'Interpretation' : 'निष्कर्ष'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {dualComparison.lineDeltas.map((row) => (
                      <tr
                        key={row.key}
                        className="border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 last:border-0"
                      >
                        <td className="py-2 pr-3 font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                          {row.label}
                        </td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">
                          {fmt(row.leftPct)}%
                        </td>
                        <td className="py-2 pr-3 text-right font-mono tabular-nums">
                          {fmt(row.rightPct)}%
                        </td>
                        <td
                          className={`py-2 pr-3 text-right font-mono tabular-nums font-semibold ${
                            row.delta >= 3
                              ? 'text-light-tertiary dark:text-dark-tertiary'
                              : row.delta <= -3
                                ? 'text-light-secondary dark:text-dark-secondary'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {row.delta >= 0 ? `+${fmt(row.delta)}%` : `${fmt(row.delta)}%`}
                        </td>
                        <td className="py-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {row.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <ul className="flex flex-col gap-1 text-xs text-light-on-surface dark:text-dark-on-surface">
                {dualComparison.karmaHighlights.map((h, i) => (
                  <li key={i}>• {h}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Upload both your Left and Right palm photos above to see your side-by-side Karma evolution table.'
                : 'दोनों हाथों का जन्म-बनाम-कर्म तुलनात्मक विश्लेषण देखने के लिए ऊपर बायाँ और दायाँ दोनों फ़ोटो अपलोड करें।'}
            </p>
          )}
        </div>
      ) : (
        /* -------------------------------------------------------------------
         * SINGLE PALM ANALYZER MODE
         * ----------------------------------------------------------------- */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Guided Framing Dropzone OR Live Canvas */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            {!imageDataUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className={`flex-1 min-h-[300px] rounded-md border border-dashed p-5 flex flex-col items-center justify-center text-center gap-4 transition-colors ${
                  isDragging
                    ? 'border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/40'
                }`}
              >
                {/* Guided Palm Alignment Silhouette */}
                <svg
                  viewBox="0 0 140 160"
                  className="w-24 h-28 text-light-primary/70 dark:text-dark-primary/70"
                  aria-hidden="true"
                >
                  <rect
                    x="6"
                    y="6"
                    width="128"
                    height="148"
                    rx="10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                    opacity="0.45"
                  />
                  <path
                    d="M46,142 L43,108 C34,100 28,89 24,79 C21,72 26,67 31,71 L40,79 L40,44 C40,39 48,39 48,44 L49,70 L54,30 C55,25 63,25 63,30 L64,67 L71,25 C72,20 80,20 80,25 L79,68 L87,35 C89,30 97,31 96,36 L92,76 L102,52 C104,47 110,49 108,54 L99,94 C98,114 92,131 86,142 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>

                <div className="flex flex-col gap-1 max-w-sm">
                  <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? 'Frame Open Palm Inside Guide'
                      : 'गाइड फ्रेम अनुसार खुली हथेली की फ़ोटो लें'}
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn
                      ? 'Even daylight · Plain backdrop · Fingers slightly relaxed · Zero cloud upload.'
                      : 'साफ दिन की रोशनी · सादा बैकग्राउंड · पाँचों उंगलियाँ सीधी व स्पष्ट · १००% ऑफ़लाइन।'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'Upload Photo' : 'फ़ोटो चुनें'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'Take Photo' : 'कैमरा खोलें'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 h-full">
                {/* Overlay Layer Toggles */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowCreaseFilter((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showCreaseFilter
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'DoG Filter' : 'रेखा उभार'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDetectedLines((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showDetectedLines
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Lines' : 'रेखा पथ'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAgeMarkers((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showAgeMarkers
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Age Timing' : 'आयु काल'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSkeleton((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showSkeleton
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Joints' : 'जॉइंट्स'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMounts((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showMounts
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span>{isEn ? 'Mounts' : 'पर्वत'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0"
                    >
                      {isEn ? 'Retake' : 'बदलें'}
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-2.5 py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error whitespace-nowrap shrink-0"
                    >
                      {isEn ? 'Clear' : 'हटाएँ'}
                    </button>
                  </div>
                </div>

                {/* Rendered Palm Canvas */}
                <div className="relative rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-[#12101A] overflow-hidden flex items-center justify-center min-h-[260px]">
                  <canvas
                    ref={canvasRef}
                    className="max-w-full max-h-[400px] w-auto h-auto object-contain block"
                  />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-2 text-white text-xs font-medium">
                      <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>
                        {isEn
                          ? 'Aligning palm & running DoG valley crease scan...'
                          : 'हथेली सीधी कर DoG वैली क्रीज़ स्कैन जारी...'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Line Legend + Quality Gate Readout */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-[#16A34A] inline-block" aria-hidden="true" />
                      {isEn ? 'Life (20–75y)' : 'जीवन (२०–७५)'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-[#2563EB] inline-block" aria-hidden="true" />
                      {isEn ? 'Head' : 'मस्तिष्क'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-[#E11D48] inline-block" aria-hidden="true" />
                      {isEn ? 'Heart' : 'हृदय'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-[#D97706] inline-block" aria-hidden="true" />
                      {isEn ? 'Fate (35/52y)' : 'भाग्य (३५/५२)'}
                    </span>
                  </div>
                  {analysis && (
                    <span className="font-mono tabular-nums">
                      {isEn
                        ? `Quality ${analysis.imageQualityScore}%`
                        : `स्पष्टता ${fmt(analysis.imageQualityScore)}%`}
                    </span>
                  )}
                </div>

                {analysis && analysis.imageQualityScore < 65 && (
                  <div className="rounded border border-light-secondary/60 dark:border-dark-secondary/60 bg-light-secondary-container/40 dark:bg-dark-secondary-container/25 px-3 py-2 text-xs text-light-on-surface dark:text-dark-on-surface flex items-center justify-between gap-2">
                    <span>
                      {isEn
                        ? 'Low lighting/blur detected. Retaking in daylight improves crease accuracy.'
                        : 'रोशनी या स्पष्टता कम है — दिन की रोशनी में पुनः फ़ोटो लेने से सटीकता बढ़ेगी।'}
                    </span>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="px-2.5 py-1 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-semibold whitespace-nowrap shrink-0"
                    >
                      {isEn ? 'Retake' : 'पुनः लें'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md border border-light-error/50 dark:border-dark-error/50 bg-light-error-container/50 dark:bg-dark-error-container/30 px-3 py-2 text-xs text-light-on-error-container dark:text-dark-on-error-container"
              >
                {errorMsg}
              </div>
            )}
          </div>

          {/* Right: Biometric Geometry, Phalanges, Calibration & Verdict Summary */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {!analysis ? (
              <div className="h-full rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/30 p-4 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2.5">
                  <h4 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Offline Palmistry Engine Capabilities' : 'ऑफ़लाइन हस्तरेखा इंजन की विशेषताएँ'}
                  </h4>
                  <ul className="flex flex-col gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    <li>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '1. Auto-Tilt & DoG Valley Filter: ' : '१. ऑटो-झुकाव सुधार व DoG वैली फ़िल्टर: '}
                      </strong>
                      {isEn
                        ? 'Rotates tilted hands upright and strips broad shadows so real palm lines stand out.'
                        : 'तिरछे हाथ को स्वतः सीधा कर छाया हटाता है और सूक्ष्म रेखाओं को अलग पहचानता है।'}
                    </li>
                    <li>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '2. 3-Phalanx & Thumb Will/Logic Ratios: ' : '२. तीन-पोर व अंगूठा इच्छा/तर्क अनुपात: '}
                      </strong>
                      {isEn
                        ? 'Measures top/middle/base finger segments plus thumb willpower vs. logic balance.'
                        : 'प्रत्येक उंगली के तीनों पोर और अंगूठे के इच्छाशक्ति व तर्क पर्व को मापता है।'}
                    </li>
                    <li>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '3. Money Triangle, Age Timing & Left/Right Karma: ' : '३. धन-त्रिकोण, आयु-काल व बायाँ-दायाँ तुलना: '}
                      </strong>
                      {isEn
                        ? 'Marks 20y–75y milestones on your palm, scans Money Triangle Yoga, and compares Left vs Right hands.'
                        : 'फ़ोटो पर २०–७५ वर्ष आयु-बिंदु, धन-त्रिकोण योग और बाएँ-दाएँ हाथ की कर्म तुलना दिखाता है।'}
                    </li>
                  </ul>
                </div>

                <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Tip: Switch to "Left vs Right" at top right to compare birth potential against active karma.'
                    : 'सुझाव: जन्मजात बनाम कर्म तुलना के लिए ऊपर "बायाँ बनाम दायाँ" टैब चुनें।'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {/* Verdict Headline + Calibrate & Apply Actions */}
                <div className="flex flex-col gap-2 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {analysis.detectedSide === 'left'
                        ? isEn
                          ? 'Left Hand (Innate)'
                          : 'बायाँ हस्त (जन्मजात)'
                        : analysis.detectedSide === 'right'
                          ? isEn
                            ? 'Right Hand (Karma)'
                            : 'दायाँ हस्त (कर्म)'
                          : isEn
                            ? 'Hand Scan'
                            : 'हस्त स्कैन'}
                      {' · '}
                      {analysis.qualityNote}
                      {analysis.calibratedByUser
                        ? isEn
                          ? ' · User Verified'
                          : ' · उपयोगकर्ता सत्यापित'
                        : ''}
                    </span>
                  </div>
                  <h4 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {analysis.headline}
                  </h4>
                  <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {analysis.overallSummary}
                  </p>
                  <PlainMeaning reading={analysis.plain ?? plainHandReading(analysis)} />

                  {analysis.isValidHand && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleApplyToDiagram}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
                      >
                        {appliedNotice ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {appliedNotice
                            ? isEn
                              ? 'Synced to Diagram'
                              : 'मानचित्र पर लागू'
                            : isEn
                              ? 'Apply Lines to Diagram'
                              : 'रेखा मानचित्र पर लागू करें'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCalibrationOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {calibrationOpen
                            ? isEn
                              ? 'Hide Calibration'
                              : 'संशोधन छिपाएँ'
                            : isEn
                              ? 'Adjust / Confirm Lines'
                              : 'रेखाएँ सत्यापित/बदलें'}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Quick 1-Tap Line Calibration Panel */}
                  {calibrationOpen && analysis.isValidHand && (
                    <div className="mt-2 p-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Life Line' : 'जीवन रेखा'}
                        </span>
                        <select
                          aria-label={isEn ? 'Calibrate Life Line' : 'जीवन रेखा चुनें'}
                          value={analysis.lineMappings.lifeLine}
                          onChange={(e) =>
                            handleCalibrateLine('lifeLine', e.target.value as PalmSelection['lifeLine'])
                          }
                          className="h-9 px-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                        >
                          <option value="deep-long">{isEn ? 'Deep & Long' : 'गहरी व लंबी'}</option>
                          <option value="forked">{isEn ? 'Forked at Base' : 'द्विशाखित (यात्रा)'}</option>
                          <option value="chained">{isEn ? 'Chained / Delicate' : 'जंजीरदार / संवेदनशील'}</option>
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Head Line' : 'मस्तिष्क रेखा'}
                        </span>
                        <select
                          aria-label={isEn ? 'Calibrate Head Line' : 'मस्तिष्क रेखा चुनें'}
                          value={analysis.lineMappings.headLine}
                          onChange={(e) =>
                            handleCalibrateLine('headLine', e.target.value as PalmSelection['headLine'])
                          }
                          className="h-9 px-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                        >
                          <option value="straight">{isEn ? 'Straight & Practical' : 'सीधी व व्यावहारिक'}</option>
                          <option value="sloping">{isEn ? 'Sloping to Moon' : 'चन्द्र की ओर झुकी'}</option>
                          <option value="short-sharp">{isEn ? 'Crisp & Short' : 'छोटी व तीक्ष्ण'}</option>
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Heart Line' : 'हृदय रेखा'}
                        </span>
                        <select
                          aria-label={isEn ? 'Calibrate Heart Line' : 'हृदय रेखा चुनें'}
                          value={analysis.lineMappings.heartLine}
                          onChange={(e) =>
                            handleCalibrateLine(
                              'heartLine',
                              e.target.value as PalmSelection['heartLine']
                            )
                          }
                          className="h-9 px-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                        >
                          <option value="curved-up">{isEn ? 'Curving to Jupiter' : 'गुरु की ओर मुड़ी'}</option>
                          <option value="branched">{isEn ? 'Branched / Trident' : 'शाखाओं युक्त'}</option>
                          <option value="straight-deep">{isEn ? 'Straight & Composed' : 'सीधी व शांत'}</option>
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Fate Line' : 'भाग्य रेखा'}
                        </span>
                        <select
                          aria-label={isEn ? 'Calibrate Fate Line' : 'भाग्य रेखा चुनें'}
                          value={analysis.lineMappings.fateLine}
                          onChange={(e) =>
                            handleCalibrateLine('fateLine', e.target.value as PalmSelection['fateLine'])
                          }
                          className="h-9 px-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
                        >
                          <option value="clear-saturn">{isEn ? 'Clear to Saturn' : 'शनि तक स्पष्ट'}</option>
                          <option value="broken-shift">{isEn ? 'Shifting / Multi-Phase' : 'बदलती / बहु-चरणीय'}</option>
                          <option value="subtle">{isEn ? 'Subtle / Self-Made' : 'हल्की / स्व-निर्मित'}</option>
                        </select>
                      </label>
                    </div>
                  )}
                </div>

                {/* Biometric Chirognomy Grid */}
                {geometry ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Element' : 'हस्त तत्त्व'}
                        </div>
                        <div className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5 truncate">
                          {isEn
                            ? geometry.elementLabelEn.split(' (')[0]
                            : geometry.elementLabelHi.split(' (')[0]}
                        </div>
                      </div>
                      <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Thumb Will/Logic' : 'इच्छा / तर्क'}
                        </div>
                        <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                          {fmt(geometry.thumbWillPct)}/{fmt(geometry.thumbLogicPct)}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? '2D:4D Ratio' : '2D:4D अनुपात'}
                        </div>
                        <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                          {fmt(geometry.digitRatio2D4D)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {isEn ? 'Thumb Angle' : 'अंगूठा कोण'}
                        </div>
                        <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                          {fmt(geometry.thumbSpreadDeg)}°
                        </div>
                      </div>
                    </div>

                    {/* 5-Finger + 3-Phalanx Proportions Table */}
                    <div className="overflow-x-auto">
                      <table
                        aria-label={isEn ? 'Finger and phalanx proportions' : 'उंगली व पोर अनुपात तालिका'}
                        className="w-full text-left text-xs border-collapse"
                      >
                        <thead>
                          <tr className="border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            <th scope="col" className="py-1.5 pr-2 font-medium">
                              {isEn ? 'Finger' : 'अंगुली'}
                            </th>
                            <th scope="col" className="py-1.5 pr-2 font-medium">
                              {isEn ? 'Planet' : 'ग्रह'}
                            </th>
                            <th scope="col" className="py-1.5 pr-2 font-medium">
                              {isEn ? 'Phalanges (Base/Mid/Top)' : 'पोर (मूल/मध्य/शीर्ष)'}
                            </th>
                            <th scope="col" className="py-1.5 font-medium text-right">
                              {isEn ? 'Palm Ratio' : 'अनुपात'}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {geometry.fingers.map((f) => (
                            <tr
                              key={f.id}
                              className="border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 last:border-0"
                            >
                              <td className="py-1.5 pr-2 font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                                {isEn ? f.labelEn : f.labelHi}
                              </td>
                              <td className="py-1.5 pr-2 text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                                {isEn ? f.planetEn : f.planetHi}
                              </td>
                              <td className="py-1.5 pr-2 font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                                {f.phalanges
                                  ? `${fmt(f.phalanges.basePct)}/${fmt(f.phalanges.midPct)}/${fmt(f.phalanges.topPct)}%`
                                  : `${fmt(geometry.thumbWillPct)}/${fmt(geometry.thumbLogicPct)}%`}
                              </td>
                              <td className="py-1.5 text-right font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                                {fmt(f.ratioToPalm.toFixed(2))}×
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : savedGeoSummary ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Element' : 'हस्त तत्त्व'}
                      </div>
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5 truncate">
                        {isEn
                          ? savedGeoSummary.elementLabelEn.split(' (')[0]
                          : savedGeoSummary.elementLabelHi.split(' (')[0]}
                      </div>
                    </div>
                    <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Palm Aspect' : 'हथेली अनुपात'}
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {fmt(savedGeoSummary.palmAspectRatio.toFixed(2))}
                      </div>
                    </div>
                    <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? '2D:4D Ratio' : '2D:4D अनुपात'}
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {fmt(savedGeoSummary.digitRatio2D4D)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Thumb Angle' : 'अंगूठा कोण'}
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                        {fmt(savedGeoSummary.thumbSpreadDeg)}°
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Kundali Correlation */}
                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-3 text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                  <span className="font-semibold block mb-1">
                    {isEn ? 'Natal Kundali Correlation' : 'जन्म-कुंडली एवं हस्तरेखा समन्वय'}
                  </span>
                  {palmChartMatch(analysis, kundali, isEn)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Detailed Analysis Sections (Major Lines, Secondary Yogas, Mounts, Remedies) */}
      {scanMode === 'single' && analysis && analysis.isValidHand && (
        <div className="flex flex-col gap-5 pt-4 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70">
          {/* 5 Major Lines */}
          <div className="flex flex-col gap-2.5">
            <h4 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? '5 Major Palmar Lines (Measured On-Device)' : '५ प्रमुख हस्तरेखाएँ (डिवाइस पर मापित)'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {analysis.majorLines.map((line) => (
                <div
                  key={line.key}
                  className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/40 dark:bg-dark-surface-container/30 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? line.nameEn : line.nameHi}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                      {fmt(line.strength)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary"
                      style={{ width: `${line.strength}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {line.appearance}
                  </div>
                  <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {line.interpretation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Money Triangle Yoga, Secondary Lines & Phalanx/Thumb Synthesis */}
          <div className="flex flex-col gap-2.5">
            <h4 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? 'Money Triangle Yoga, Secondary Lines & Phalanx Profile'
                : 'धन-त्रिकोण योग, सहायक रेखाएँ एवं पोर विश्लेषण'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {analysis.secondaryInsights.moneyTriangle.label}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-light-primary dark:text-dark-primary">
                    {fmt(analysis.secondaryInsights.moneyTriangle.strength)}%
                  </span>
                </div>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  {analysis.secondaryInsights.moneyTriangle.detail}
                </p>
                <div className="pt-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-1 text-light-on-surface dark:text-dark-on-surface">
                  <span>{analysis.secondaryInsights.phalanxSummary}</span>
                  <span>{analysis.secondaryInsights.thumbSummary}</span>
                </div>
              </div>

              <div className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-2">
                {analysis.secondaryInsights.secondaryNotes.map((sec, idx) => (
                  <div
                    key={idx}
                    className="pb-1.5 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 last:border-0 last:pb-0"
                  >
                    <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {sec.title}
                    </div>
                    <div className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                      {sec.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6 Vedic Mounts */}
          <div className="flex flex-col gap-2.5">
            <h4 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? '6 Vedic Palm Mounts (Graha Parvat)' : '६ वैदिक ग्रह पर्वत विश्लेषण'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {analysis.mounts.map((mount) => (
                <div
                  key={mount.key}
                  className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? mount.nameEn : mount.nameHi}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {mount.prominence === 'high'
                        ? isEn
                          ? 'Prominent'
                          : 'उभरा हुआ'
                        : mount.prominence === 'flat'
                          ? isEn
                            ? 'Subtle'
                            : 'शांत'
                          : isEn
                            ? 'Balanced'
                            : 'संतुलित'}
                    </span>
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {mount.observation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Highlights / Watch-outs / Remedies */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1.5">
              <span className="font-semibold text-light-tertiary dark:text-dark-tertiary">
                {isEn ? 'Key Strengths' : 'शुभ पक्ष एवं शक्तियाँ'}
              </span>
              <ul className="flex flex-col gap-1.5 text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {analysis.goodHighlights.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1.5">
              <span className="font-semibold text-light-secondary dark:text-dark-secondary">
                {isEn ? 'Mindful Watch-Outs' : 'सावधानी योग्य बिंदु'}
              </span>
              <ul className="flex flex-col gap-1.5 text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {analysis.watchOuts.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
                {analysis.specialMarks.map((mark, idx) => (
                  <li key={`m-${idx}`}>
                    • <strong>{mark.name}</strong> ({mark.location}): {mark.meaning}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1.5">
              <span className="font-semibold text-light-primary dark:text-dark-primary">
                {isEn ? 'Practical & Lal Kitab Remedies' : 'सरल व्यवहारिक व लाल किताब उपाय'}
              </span>
              <ul className="flex flex-col gap-1.5 text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {analysis.practicalRemedies.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {analysis.disclaimer}
          </p>
        </div>
      )}

      {/* Saved Offline History */}
      {savedReadings.length > 0 && (
        <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `Saved Palm Scans (${savedReadings.length})`
                : `सहेजे गए ऑफ़लाइन स्कैन (${fmt(savedReadings.length)})`}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {savedReadings.map((entry) => (
              <div
                key={entry.id}
                className="p-2.5 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center gap-2.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container/30"
              >
                {entry.thumbnailDataUrl ? (
                  <img
                    src={entry.thumbnailDataUrl}
                    alt={isEn ? 'Saved palm scan' : 'सहेजी गई हथेली'}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded object-cover shrink-0 border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
                  />
                ) : (
                  <div className="w-11 h-11 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-center shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <Hand className="w-4 h-4" aria-hidden="true" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleLoadSaved(entry)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {entry.geometrySummary
                      ? isEn
                        ? entry.geometrySummary.elementLabelEn.split(' (')[0]
                        : entry.geometrySummary.elementLabelHi.split(' (')[0]
                      : entry.analysis.headline}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums truncate">
                    {new Date(entry.createdAt).toLocaleDateString()} · {entry.analysis.imageQualityScore}%
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteSaved(entry.id)}
                  aria-label={isEn ? 'Delete saved scan' : 'सहेजा गया स्कैन हटाएँ'}
                  className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Open-Source Offline Architecture Transparency */}
      <details className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-xs">
        <summary className="cursor-pointer font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface select-none">
          {isEn
            ? 'How the 100% Free & Offline Engines Work (Zero Third-Party Servers)'
            : '१००% निःशुल्क एवं ऑफ़लाइन इंजन कैसे कार्य करते हैं (बिना बाहरी सर्वर)'}
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          {OPEN_SOURCE_ENGINES.map((eng) => (
            <div
              key={eng.name}
              className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1"
            >
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {eng.name}
              </div>
              <div className="text-[11px] text-light-primary dark:text-dark-primary">
                {eng.license} · {isEn ? eng.roleEn : eng.roleHi}
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mt-0.5">
                {isEn ? eng.strengthsEn : eng.strengthsHi}
              </p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
};
