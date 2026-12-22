import { PlainMeaning } from '../common/PlainMeaning';
import { plainThumbReading } from '../../lib/plainReading';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Camera,
  Check,
  Compass,
  Crop,
  Fingerprint,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { KundaliData } from '../../lib/vedicKundali';
import { THUMB_PATTERNS, type ThumbPatternId } from '../../lib/bhavishyaVidyaEngine';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { thumbChartMatch } from '../../lib/bodyScans';
import { formatDigits } from '../../lib/numeralUtils';
import { compressHandImage, loadImageElement } from '../../lib/handPhotoEngine';
import {
  analyzeThumbprintOfflineAsync,
  ANGOOTHA_ENGINE_INFO,
  compareThumbsOffline,
  deleteAngoothaReading,
  loadAngoothaReadings,
  renderAngoothaOverlayCanvas,
  saveAngoothaReading,
  type AngoothaAnalysisResult,
  type SavedAngoothaReading,
  type ThumbCaptureSource,
  type ThumbCropBox,
  type ThumbFlexibility,
  type ThumbHandSide,
} from '../../lib/angoothaPhotoEngine';

interface AngoothaPhotoAnalyzerCardProps {
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  activePattern: ThumbPatternId;
  onDetectedPattern: (pattern: ThumbPatternId) => void;
  onApplyThumbPattern: (pattern: ThumbPatternId) => void;
}

interface DualThumbSlot {
  imageDataUrl: string;
  result: AngoothaAnalysisResult | null;
}

const EMPTY_SLOT: DualThumbSlot = {
  imageDataUrl: '',
  result: null,
};

export const AngoothaPhotoAnalyzerCard: React.FC<AngoothaPhotoAnalyzerCardProps> = ({
  languageMode,
  kundali,
  activePattern,
  onDetectedPattern,
  onApplyThumbPattern,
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
  const [sourceMode, setSourceMode] = useState<ThumbCaptureSource>('auto');
  const [thumbSide, setThumbSide] = useState<ThumbHandSide>('auto');
  const [flexibility, setFlexibility] = useState<ThumbFlexibility>('unspecified');

  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [result, setResult] = useState<AngoothaAnalysisResult | null>(null);
  const [confirmedPattern, setConfirmedPattern] = useState<ThumbPatternId | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedNotice, setAppliedNotice] = useState(false);

  // Interactive Zoom & Crop Framing Controls
  const [cropOpen, setCropOpen] = useState(false);
  const [cropZoom, setCropZoom] = useState(100); // 100 = auto-crop; <100 = tighter manual square crop
  const [cropOffsetX, setCropOffsetX] = useState(50);
  const [cropOffsetY, setCropOffsetY] = useState(50);

  // Dual Left vs Right Thumb Comparison Slots
  const [leftSlot, setLeftSlot] = useState<DualThumbSlot>(EMPTY_SLOT);
  const [rightSlot, setRightSlot] = useState<DualThumbSlot>(EMPTY_SLOT);
  const [dualBusy, setDualBusy] = useState<'left' | 'right' | null>(null);

  // Canvas overlay layer controls
  const [ridgeFilter, setRidgeFilter] = useState(true);
  const [showOrientation, setShowOrientation] = useState(true);
  const [showSingularPoints, setShowSingularPoints] = useState(true);

  const [savedReadings, setSavedReadings] = useState<SavedAngoothaReading[]>(() =>
    loadAngoothaReadings(profileId)
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img || !imageDataUrl) return;
    renderAngoothaOverlayCanvas(canvas, img, result, {
      ridgeFilter,
      showOrientation,
      showSingularPoints,
      isEn,
    });
  }, [imageDataUrl, result, ridgeFilter, showOrientation, showSingularPoints, isEn]);

  const buildCropBox = useCallback(
    (zoomVal: number, cxPct: number, cyPct: number): ThumbCropBox | undefined => {
      if (zoomVal >= 99) return undefined;
      const size = Math.max(0.35, Math.min(0.95, zoomVal / 100));
      const x = Math.max(0, Math.min(1 - size, (cxPct / 100) * (1 - size)));
      const y = Math.max(0, Math.min(1 - size, (cyPct / 100) * (1 - size)));
      return { x, y, size };
    },
    []
  );

  const runAnalysis = useCallback(
    async (
      img: HTMLImageElement,
      thumbnailDataUrl: string,
      nextSource: ThumbCaptureSource,
      nextSide: ThumbHandSide,
      nextFlex: ThumbFlexibility,
      shouldSave: boolean,
      cropBox?: ThumbCropBox,
      fullDataUrl?: string
    ) => {
      setIsAnalyzing(true);
      setErrorMsg(null);
      try {
        const analyzed = await analyzeThumbprintOfflineAsync({
          img,
          sourceMode: nextSource,
          thumbSide: nextSide,
          flexibility: nextFlex,
          languageMode,
          kundali,
          cropBox,
        });
        setResult(analyzed);
        setConfirmedPattern(analyzed.primaryPattern);
        if (analyzed.isValidThumb) {
          onDetectedPattern(analyzed.primaryPattern);
          if (fullDataUrl) {
            if (nextSide === 'left') setLeftSlot({ imageDataUrl: fullDataUrl, result: analyzed });
            else if (nextSide === 'right')
              setRightSlot({ imageDataUrl: fullDataUrl, result: analyzed });
          }
        }
        if (shouldSave && analyzed.isValidThumb) {
          const entry: SavedAngoothaReading = {
            profileId,
            id: `angootha_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: new Date().toISOString(),
            sourceMode: nextSource,
            thumbSide: nextSide,
            languageMode,
            thumbnailDataUrl,
            result: analyzed,
          };
          setSavedReadings(saveAngoothaReading(entry));
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isEn
              ? 'Unable to scan thumb image locally.'
              : 'अंगूठे की छवि का स्थानीय विश्लेषण नहीं हो सका।'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [isEn, kundali, languageMode, onDetectedPattern, profileId]
  );

  const handleFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setAppliedNotice(false);
    setCropZoom(100);
    setCropOffsetX(50);
    setCropOffsetY(50);
    setIsAnalyzing(true);

    try {
      const payload = await compressHandImage(file, 900, 0.88);
      const img = await loadImageElement(payload.dataUrl);
      loadedImageRef.current = img;
      setImageDataUrl(payload.dataUrl);
      runAnalysis(
        img,
        payload.thumbnailDataUrl,
        sourceMode,
        thumbSide,
        flexibility,
        true,
        undefined,
        payload.dataUrl
      );
    } catch (err) {
      setIsAnalyzing(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not open image file.'
            : 'छवि फ़ाइल खोली नहीं जा सकी।'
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
      const payload = await compressHandImage(file, 900, 0.88);
      const img = await loadImageElement(payload.dataUrl);
      const analyzed = await analyzeThumbprintOfflineAsync({
        img,
        sourceMode,
        thumbSide: side,
        flexibility,
        languageMode,
        kundali,
      });
      const slotData: DualThumbSlot = { imageDataUrl: payload.dataUrl, result: analyzed };
      if (side === 'left') setLeftSlot(slotData);
      else setRightSlot(slotData);

      if (analyzed.isValidThumb) {
        setSavedReadings(
          saveAngoothaReading({
            profileId,
            id: `angootha_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: new Date().toISOString(),
            sourceMode,
            thumbSide: side,
            languageMode,
            thumbnailDataUrl: payload.thumbnailDataUrl,
            result: analyzed,
          })
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Unable to process thumb image.'
            : 'अंगूठे की छवि का विश्लेषण नहीं हो सका।'
      );
    } finally {
      setDualBusy(null);
    }
  };

  const dualComparison = useMemo(() => {
    if (!leftSlot.result || !rightSlot.result) return null;
    return compareThumbsOffline(leftSlot.result, rightSlot.result, languageMode);
  }, [leftSlot.result, rightSlot.result, languageMode]);

  const handleSourceModeChange = (nextMode: ThumbCaptureSource) => {
    setSourceMode(nextMode);
    if (loadedImageRef.current) {
      runAnalysis(
        loadedImageRef.current,
        '',
        nextMode,
        thumbSide,
        flexibility,
        false,
        buildCropBox(cropZoom, cropOffsetX, cropOffsetY)
      );
    }
  };

  const handleThumbSideChange = (nextSide: ThumbHandSide) => {
    setThumbSide(nextSide);
    if (loadedImageRef.current) {
      runAnalysis(
        loadedImageRef.current,
        '',
        sourceMode,
        nextSide,
        flexibility,
        false,
        buildCropBox(cropZoom, cropOffsetX, cropOffsetY)
      );
    }
  };

  const handleFlexibilityChange = (nextFlex: ThumbFlexibility) => {
    setFlexibility(nextFlex);
    if (loadedImageRef.current) {
      runAnalysis(
        loadedImageRef.current,
        '',
        sourceMode,
        thumbSide,
        nextFlex,
        false,
        buildCropBox(cropZoom, cropOffsetX, cropOffsetY)
      );
    }
  };

  const handleApplyCrop = (nextZoom: number, nextX: number, nextY: number) => {
    setCropZoom(nextZoom);
    setCropOffsetX(nextX);
    setCropOffsetY(nextY);
    if (loadedImageRef.current) {
      runAnalysis(
        loadedImageRef.current,
        '',
        sourceMode,
        thumbSide,
        flexibility,
        false,
        buildCropBox(nextZoom, nextX, nextY)
      );
    }
  };

  const handleConfirmPattern = (pat: ThumbPatternId) => {
    setConfirmedPattern(pat);
    onDetectedPattern(pat);
    setAppliedNotice(false);
  };

  const handleApplyToPatternGuide = () => {
    const chosen = confirmedPattern ?? result?.primaryPattern ?? activePattern;
    onApplyThumbPattern(chosen);
    setAppliedNotice(true);
    setTimeout(() => setAppliedNotice(false), 3000);
  };

  const handleReset = () => {
    loadedImageRef.current = null;
    setImageDataUrl('');
    setResult(null);
    setConfirmedPattern(null);
    setCropOpen(false);
    setCropZoom(100);
    setErrorMsg(null);
    setAppliedNotice(false);
  };

  const handleLoadSaved = (item: SavedAngoothaReading) => {
    setScanMode('single');
    setErrorMsg(null);
    setAppliedNotice(false);
    setSourceMode(item.sourceMode);
    setThumbSide(item.thumbSide ?? 'auto');
    setFlexibility(item.result.flexibility ?? 'unspecified');
    setResult(item.result);
    setConfirmedPattern(item.result.primaryPattern);
    onDetectedPattern(item.result.primaryPattern);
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
    setSavedReadings(deleteAngoothaReading(id, profileId));
  };

  const effectivePattern = confirmedPattern ?? result?.primaryPattern ?? activePattern;
  const effectiveMeta = THUMB_PATTERNS[effectivePattern];

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3.5">
        <div className="flex flex-col gap-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>{isEn ? 'Auto-Crop & Tilt Align' : 'ऑटो-क्रॉप व झुकाव सुधार'}</span>
            <span aria-hidden="true">·</span>
            <span>{isEn ? 'Gabor + Poincaré Engine' : 'Gabor व Poincaré इंजन'}</span>
            <span aria-hidden="true">·</span>
            <span>{isEn ? '100% Offline' : 'पूर्णतः ऑफ़लाइन'}</span>
          </div>
          <h3 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Thumbprint, Yava & Phalanx Analyzer (Photo or Ink Print)'
              : 'अंगूठा छाप, यव व पोर स्कैनर (फ़ोटो या स्याही छाप)'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Single vs Left/Right Thumb Comparison */}
          <div
            className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
            role="tablist"
            aria-label={isEn ? 'Thumb scan mode' : 'अंगूठा स्कैन मोड'}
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
              {isEn ? 'Single Thumb' : 'एकल अंगूठा'}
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

          {/* Capture Source Switcher */}
          <div
            className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
            role="group"
            aria-label={isEn ? 'Thumb capture type' : 'छवि का प्रकार'}
          >
            {(
              [
                { id: 'auto', hi: 'स्वतः', en: 'Auto' },
                { id: 'photo', hi: 'फ़ोटो', en: 'Photo' },
                { id: 'ink-print', hi: 'स्याही छाप', en: 'Ink Print' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSourceModeChange(opt.id)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  sourceMode === opt.id
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {isEn ? opt.en : opt.hi}
              </button>
            ))}
          </div>

          {scanMode === 'single' && (
            <div
              className="inline-flex items-center p-0.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container"
              role="group"
              aria-label={isEn ? 'Thumb side' : 'अंगूठे का हाथ'}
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
                  onClick={() => handleThumbSideChange(opt.id)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    thumbSide === opt.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {isEn ? opt.en : opt.hi}
                </button>
              ))}
            </div>
          )}

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-light-tertiary dark:text-dark-tertiary" aria-hidden="true" />
            <span>{isEn ? 'Offline Private' : 'ऑफ़लाइन गोपनीय'}</span>
          </span>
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
         * DUAL-THUMB COMPARISON MODE (Left Innate vs Right Active Karma)
         * ----------------------------------------------------------------- */
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                {
                  side: 'left' as const,
                  slot: leftSlot,
                  titleHi: 'बायाँ अंगूठा (जन्मजात / नाड़ी मूल स्वभाव)',
                  titleEn: 'Left Thumb (Innate / Birth Nadi Class)',
                  inputRef: leftInputRef,
                },
                {
                  side: 'right' as const,
                  slot: rightSlot,
                  titleHi: 'दायाँ अंगूठा (वर्तमान कर्म / अर्जित दिशा)',
                  titleEn: 'Right Thumb (Active Karma / Current Path)',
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
                        : cfg.slot.result
                          ? isEn
                            ? 'Replace'
                            : 'बदलें'
                          : isEn
                            ? 'Upload Thumb'
                            : 'फ़ोटो अपलोड'}
                    </span>
                  </button>
                </div>

                {cfg.slot.imageDataUrl && cfg.slot.result ? (
                  <div className="flex items-start gap-3">
                    <img
                      src={cfg.slot.result.alignedDataUrl || cfg.slot.imageDataUrl}
                      alt={isEn ? cfg.titleEn : cfg.titleHi}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
                    />
                    <div className="flex flex-col gap-1 text-xs min-w-0">
                      <div className="font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                        {isEn ? cfg.slot.result.patternSubTypeEn : cfg.slot.result.patternSubTypeHi}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                        {isEn
                          ? `Yava ${cfg.slot.result.yavaScore}% · Will ${cfg.slot.result.willpowerPct}% · Ridges ${cfg.slot.result.coreDeltaRidgeCount}`
                          : `यव ${fmt(cfg.slot.result.yavaScore)}% · इच्छा ${fmt(cfg.slot.result.willpowerPct)}% · रिज ${fmt(cfg.slot.result.coreDeltaRidgeCount)}`}
                      </div>
                      <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                        {cfg.slot.result.structureSummary}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant border border-dashed border-light-outline-variant/70 dark:border-dark-outline-variant/70 rounded">
                    {isEn
                      ? 'Upload photo or ink print to compare innate Nadi vs. active Karma.'
                      : 'तुलना के लिए इस अंगूठे की फ़ोटो या स्याही छाप अपलोड करें।'}
                  </div>
                )}
              </div>
            ))}
          </div>

          {dualComparison ? (
            <div className="p-4 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 flex flex-col gap-3">
              <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {dualComparison.patternEvolution}
              </div>
              <h4 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                {dualComparison.headline}
              </h4>
              <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {dualComparison.summary}
              </p>
              <ul className="flex flex-col gap-1.5 text-xs text-light-on-surface dark:text-dark-on-surface pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                {dualComparison.karmaHighlights.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Upload both Left and Right thumbprints above to view your Nadi & Karma comparison.'
                : 'दोनों अंगूठों का जन्म-बनाम-कर्म नाड़ी विश्लेषण देखने के लिए ऊपर बायाँ व दायाँ दोनों अपलोड करें।'}
            </p>
          )}
        </div>
      ) : (
        /* -------------------------------------------------------------------
         * SINGLE THUMB ANALYZER MODE
         * ----------------------------------------------------------------- */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Guided Dropzone OR Interactive Canvas */}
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
                {/* Guided Thumb + Yava Joint Silhouette */}
                <svg
                  viewBox="0 0 140 165"
                  className="w-24 h-28 text-light-primary/75 dark:text-dark-primary/75"
                  aria-hidden="true"
                >
                  <rect
                    x="10"
                    y="8"
                    width="120"
                    height="149"
                    rx="10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                    opacity="0.45"
                  />
                  <path
                    d="M40,148 L40,66 C40,34 100,34 100,66 L100,148"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx="70"
                    cy="74"
                    rx="18"
                    ry="24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                    opacity="0.7"
                  />
                  <ellipse
                    cx="70"
                    cy="74"
                    rx="9"
                    ry="13"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    opacity="0.55"
                  />
                  <path
                    d="M45,118 Q70,108 95,118 Q70,128 45,118 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    opacity="0.85"
                  />
                </svg>

                <div className="flex flex-col gap-1 max-w-sm">
                  <p className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? 'Frame Close-Up Thumb & Joint — or Ink Print on Paper'
                      : 'अंगूठे व जोड़ की क्लोज़-अप फ़ोटो या कागज़ पर स्याही छाप डालें'}
                  </p>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn
                      ? 'Auto-crops background & aligns tilted thumbs. Use side light or stamp-pad ink print.'
                      : 'बैकग्राउंड स्वतः क्रॉप कर झुके अंगूठे को सीधा करता है। साफ़ साइड लाइट या स्याही छाप डालें।'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>{isEn ? 'Upload Photo / Print' : 'फ़ोटो / छाप चुनें'}</span>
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
                {/* Overlay Layer Toggles + Crop Adjust */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRidgeFilter((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        ridgeFilter
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Gabor Ridges' : 'Gabor रिज'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowOrientation((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showOrientation
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Flow' : 'दिशा'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSingularPoints((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        showSingularPoints
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Core/Delta/Yava' : 'कोर/डेल्टा/यव'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCropOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        cropOpen || cropZoom < 99
                          ? 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isEn ? 'Zoom Crop' : 'ज़ूम क्रॉप'}</span>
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

                {/* Zoom / Crop Framing Drawer */}
                {cropOpen && (
                  <div className="p-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/40 flex flex-col gap-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {isEn
                          ? 'Manual Thumb Framing (Tighten around thumb pad & joint)'
                          : 'अंगूठा ज़ूम व क्रॉप फ्रेम मिलाएँ'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApplyCrop(100, 50, 50)}
                        className="text-[11px] font-semibold text-light-primary dark:text-dark-primary whitespace-nowrap shrink-0"
                      >
                        {isEn ? 'Reset Auto-Crop' : 'ऑटो-क्रॉप रीसेट'}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                          {isEn ? `Frame ${cropZoom}%` : `फ्रेम ${fmt(cropZoom)}%`}
                        </span>
                        <input
                          type="range"
                          min={40}
                          max={100}
                          step={5}
                          value={cropZoom}
                          onChange={(e) =>
                            handleApplyCrop(Number(e.target.value), cropOffsetX, cropOffsetY)
                          }
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                          {isEn ? `Left/Right ${cropOffsetX}%` : `बायाँ/दायाँ ${fmt(cropOffsetX)}%`}
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={cropZoom >= 99}
                          value={cropOffsetX}
                          onChange={(e) =>
                            handleApplyCrop(cropZoom, Number(e.target.value), cropOffsetY)
                          }
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums">
                          {isEn ? `Up/Down ${cropOffsetY}%` : `ऊपर/नीचे ${fmt(cropOffsetY)}%`}
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={cropZoom >= 99}
                          value={cropOffsetY}
                          onChange={(e) =>
                            handleApplyCrop(cropZoom, cropOffsetX, Number(e.target.value))
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* Rendered Thumb Canvas */}
                <div className="relative rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-[#12101A] overflow-hidden flex items-center justify-center min-h-[260px]">
                  <canvas
                    ref={canvasRef}
                    className="max-w-full max-h-[380px] w-auto h-auto object-contain block"
                  />
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center gap-2 text-white text-xs font-medium">
                      <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
                      <span>
                        {isEn
                          ? 'Aligning thumb, applying Gabor ridge pass & tracing Yava...'
                          : 'अंगूठा सीधा कर Gabor रिज व यव आकृति स्कैन जारी...'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Canvas Legend + Quality Readout */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-[#C81E3A] inline-block" aria-hidden="true" />
                      {isEn ? 'Core' : 'कोर'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full border-2 border-[#2563EB] inline-block" aria-hidden="true" />
                      {isEn ? 'Delta' : 'डेल्टा'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-[#D97706] inline-block" aria-hidden="true" />
                      {isEn ? 'Yava Contour' : 'यव आकृति'}
                    </span>
                  </div>
                  {result && (
                    <span className="font-mono tabular-nums">
                      {isEn
                        ? `Clarity ${result.imageQualityScore}% · Ridges ${result.coreDeltaRidgeCount}`
                        : `स्पष्टता ${fmt(result.imageQualityScore)}% · रिज ${fmt(result.coreDeltaRidgeCount)}`}
                    </span>
                  )}
                </div>

                {result && (result.imageQualityScore < 60 || !result.isValidThumb) && (
                  <div className="rounded border border-light-secondary/60 dark:border-dark-secondary/60 bg-light-secondary-container/40 dark:bg-dark-secondary-container/25 px-3 py-2 text-xs text-light-on-surface dark:text-dark-on-surface flex items-center justify-between gap-2">
                    <span>
                      {isEn
                        ? 'Ridges appear faint. Use Zoom Crop above, stronger side lighting, or an ink-on-paper print.'
                        : 'रेखाएँ हल्की दिख रही हैं — ऊपर "ज़ूम क्रॉप" मिलाएँ या साफ़ साइड रोशनी में फ़ोटो लें।'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCropOpen(true)}
                      className="px-2.5 py-1 rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-semibold whitespace-nowrap shrink-0"
                    >
                      {isEn ? 'Adjust Crop' : 'क्रॉप मिलाएँ'}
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

          {/* Right: Classification, Sub-Types, Dual-Arc Yava, Structure & Kundali Nadi */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {!result ? (
              <div className="h-full rounded-md border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/40 dark:bg-dark-surface-container/30 p-4 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2.5">
                  <h4 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Offline Angootha Shastra Capabilities' : 'ऑफ़लाइन अंगूठा शास्त्र इंजन की क्षमताएँ'}
                  </h4>
                  <ul className="flex flex-col gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    <li>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '1. Auto-Crop, Tilt Align & Gabor Ridges: ' : '१. ऑटो-क्रॉप, झुकाव सुधार व Gabor फ़िल्टर: '}
                      </strong>
                      {isEn
                        ? 'Isolates tilted thumbs, equalizes lighting, and reinforces broken ridges before computing Cores, Deltas & Ridge Counts.'
                        : 'तिरछे अंगूठे को स्वतः सीधा कर रोशनी संतुलित करता है और कोर, डेल्टा व रिज संख्या निकालता है।'}
                    </li>
                    <li>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '2. Dual-Arc Yava & Sub-Types: ' : '२. पूर्ण यव आकृति व सूक्ष्म नाड़ी भेद: '}
                      </strong>
                      {isEn
                        ? 'Distinguishes Purna Yava, Yava-Mala, Radial/Ulnar Shankh, and Twin-Loop Chakra.'
                        : 'पूर्ण यव, यव-माला, अंतर्मुखी/बहिर्मुखी शंख और द्वि-चक्र की अलग पहचान करता है।'}
                    </li>
                    <li>
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '3. Tip Shape, Waist & Left/Right Karma: ' : '३. शीर्ष आकृति, कमर, रेखाएँ व बायाँ-दायाँ तुलना: '}
                      </strong>
                      {isEn
                        ? 'Evaluates Conic/Square/Spatulate tips, lower phalanx wealth vs. obstacle lines, and Left vs. Right thumb evolution.'
                        : 'शीर्ष बनावट, निचले पोर की धन/आड़ी रेखाएँ और बाएँ-दाएँ अंगूठे की कर्म तुलना दिखाता है।'}
                    </li>
                  </ul>
                </div>

                <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Tip: Switch to "Left vs Right" at top right to compare birth potential against active karma.'
                    : 'सुझाव: जन्मजात बनाम वर्तमान कर्म तुलना के लिए ऊपर "बायाँ बनाम दायाँ" टैब चुनें।'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {/* Verdict Header */}
                <div className="flex flex-col gap-2 pb-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>
                      {result.detectedSource === 'ink-print'
                        ? isEn
                          ? 'Ink Print'
                          : 'स्याही छाप'
                        : isEn
                          ? 'Close-Up Photo'
                          : 'क्लोज़-अप फ़ोटो'}
                      {' · '}
                      {result.qualityNote}
                    </span>
                  </div>

                  <h4 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? `${result.primaryPattern === confirmedPattern ? result.patternSubTypeEn : effectiveMeta.nameEn} · ${effectiveMeta.nadiGroupEn}`
                      : `${result.primaryPattern === confirmedPattern ? result.patternSubTypeHi : effectiveMeta.nameHi} · ${effectiveMeta.nadiGroupHi}`}
                  </h4>

                  <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {result.ridgeSummary}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleApplyToPatternGuide}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
                    >
                      {appliedNotice ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {appliedNotice
                          ? isEn
                            ? 'Synced to Pattern Guide'
                            : 'पैटर्न गाइड पर लागू'
                          : isEn
                            ? 'Open in Pattern Guide'
                            : 'पैटर्न गाइड में खोलें'}
                      </span>
                    </button>

                    <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn
                        ? `Confidence ${result.patternConfidence}% · Secondary: ${THUMB_PATTERNS[result.secondaryPattern].nameEn.split(' (')[0]}`
                        : `विश्वसनीयता ${fmt(result.patternConfidence)}% · द्वितीयक: ${THUMB_PATTERNS[result.secondaryPattern].nameHi.split(' (')[0]}`}
                    </span>
                  </div>
                </div>

                {/* 1-Tap Pattern Verification */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn
                      ? '1-Tap Pattern Verification:'
                      : '१-टैप पैटर्न सत्यापन:'}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {(Object.keys(THUMB_PATTERNS) as ThumbPatternId[]).map((pid) => {
                      const meta = THUMB_PATTERNS[pid];
                      const selected = effectivePattern === pid;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => handleConfirmPattern(pid)}
                          className={`px-2.5 py-2 rounded border text-left text-xs transition-colors ${
                            selected
                              ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 font-semibold text-light-on-surface dark:text-dark-on-surface'
                              : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary/50'
                          }`}
                        >
                          <div className="truncate">
                            {isEn ? meta.nameEn.split(' (')[0] : meta.nameHi.split(' (')[0]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4 Biometric Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Yava Contour' : 'यव आकृति'}
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5 truncate">
                      {result.yavaEyeShape === 'yava-mala'
                        ? isEn
                          ? `Mala (${result.yavaScore}%)`
                          : `यव-माला (${fmt(result.yavaScore)}%)`
                        : result.yavaEyeShape === 'purna-yava'
                          ? isEn
                            ? `Purna (${result.yavaScore}%)`
                            : `पूर्ण (${fmt(result.yavaScore)}%)`
                          : result.yavaEyeShape === 'open-yava'
                            ? isEn
                              ? `Open (${result.yavaScore}%)`
                              : `आंशिक (${fmt(result.yavaScore)}%)`
                            : isEn
                              ? `Linear (${result.yavaScore}%)`
                              : `सरल (${fmt(result.yavaScore)}%)`}
                    </div>
                  </div>
                  <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Tip / Waist' : 'शीर्ष / कमर'}
                    </div>
                    <div className="font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5 truncate">
                      {isEn
                        ? `${result.tipShape} / ${result.waistType}`
                        : `${
                            result.tipShape === 'conic'
                              ? 'शंक्वाकार'
                              : result.tipShape === 'spatulate'
                                ? 'विस्तृत'
                                : 'चौकोर'
                          } / ${result.waistType === 'waisted' ? 'सँकरी' : 'पुष्ट'}`}
                    </div>
                  </div>
                  <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Ridge Count' : 'रिज संख्या'}
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {result.coreDeltaRidgeCount > 0
                        ? fmt(result.coreDeltaRidgeCount)
                        : `${fmt(result.ridgeDensityScore)}%`}
                    </div>
                  </div>
                  <div className="p-2.5 rounded border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40">
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Cores / Deltas' : 'कोर / डेल्टा'}
                    </div>
                    <div className="font-mono tabular-nums font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {fmt(result.coresCount)} / {fmt(result.deltasCount)}
                    </div>
                  </div>
                </div>

                {/* Phalanx Balance, Structure & Side-Bend Flexibility */}
                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-3 flex flex-col gap-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? 'Phalanx Balance & Bend Flexibility' : 'पोर अनुपात व अंगूठा लचीलापन'}
                    </span>
                    <div className="inline-flex items-center p-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
                      {(
                        [
                          { id: 'unspecified', hi: 'अनिर्दिष्ट', en: 'Skip' },
                          { id: 'supple', hi: 'लचीला', en: 'Supple' },
                          { id: 'firm', hi: 'दृढ़', en: 'Firm' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleFlexibilityChange(opt.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                            flexibility === opt.id
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {isEn ? opt.en : opt.hi}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>
                      {isEn
                        ? `Willpower ${result.willpowerPct}%`
                        : `इच्छाशक्ति ${fmt(result.willpowerPct)}%`}
                    </span>
                    <span>
                      {isEn ? `Logic ${result.logicPct}%` : `तर्क ${fmt(result.logicPct)}%`}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-variant dark:bg-dark-surface-variant overflow-hidden flex">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary"
                      style={{ width: `${result.willpowerPct}%` }}
                    />
                    <div
                      className="h-full bg-light-secondary dark:bg-dark-secondary"
                      style={{ width: `${result.logicPct}%` }}
                    />
                  </div>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {result.phalanxSummary}
                  </p>
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                    {result.yavaSummary}
                  </p>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                    {result.structureSummary}
                  </p>
                </div>

                {/* Natal Kundali Nadi Correlation */}
                <div className="rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/50 dark:bg-dark-surface-container/40 p-3 text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                  <span className="font-semibold block mb-1">
                    {isEn ? 'Natal Kundali Nadi Correlation' : 'जन्म-कुंडली एवं नाड़ी वर्ग समन्वय'}
                  </span>
                  {thumbChartMatch(result, kundali, isEn)}
                </div>
                <PlainMeaning reading={result.plain ?? plainThumbReading(result)} />

                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {result.disclaimer}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Saved Local Scans */}
      {savedReadings.length > 0 && (
        <div className="pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? `Saved Offline Thumb Scans (${savedReadings.length})`
              : `सहेजे गए अंगूठा स्कैन (${fmt(savedReadings.length)})`}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {savedReadings.map((entry) => {
              const patMeta = THUMB_PATTERNS[entry.result.primaryPattern];
              return (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center gap-2.5 bg-light-surface-container-low/40 dark:bg-dark-surface-container/30"
                >
                  {entry.thumbnailDataUrl ? (
                    <img
                      src={entry.thumbnailDataUrl}
                      alt={isEn ? 'Saved thumbprint scan' : 'सहेजी गई अंगूठा छाप'}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded object-cover shrink-0 border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-center shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <Fingerprint className="w-4 h-4" aria-hidden="true" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleLoadSaved(entry)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                      {isEn
                        ? entry.result.patternSubTypeEn || patMeta.nameEn
                        : entry.result.patternSubTypeHi || patMeta.nameHi}
                    </div>
                    <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono tabular-nums truncate">
                      {new Date(entry.createdAt).toLocaleDateString()} · {fmt(entry.result.patternConfidence)}%
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(entry.id)}
                    aria-label={isEn ? 'Delete saved thumb scan' : 'सहेजा गया अंगूठा स्कैन हटाएँ'}
                    className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Open-Source Pure-TS Architecture Transparency */}
      <details className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-xs">
        <summary className="cursor-pointer font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface select-none">
          {isEn
            ? 'How the 100% Free & Offline Angootha Shastra Engine Works'
            : '१००% निःशुल्क एवं ऑफ़लाइन अंगूठा शास्त्र इंजन कैसे कार्य करता है'}
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          {ANGOOTHA_ENGINE_INFO.map((eng) => (
            <div
              key={eng.name}
              className="p-3 rounded-md border border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex flex-col gap-1"
            >
              <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {eng.name}
              </div>
              <div className="text-[11px] text-light-primary dark:text-dark-primary">
                {eng.license}
              </div>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mt-0.5">
                {isEn ? eng.detailEn : eng.detailHi}
              </p>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
};
