import { PlainMeaning } from '../common/PlainMeaning';
import { plainFaceReading } from '../../lib/plainReading';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AppLanguageMode } from '../../lib/i18n';
import type { KundaliData } from '../../lib/vedicKundali';
import type { SamudrikaSelection } from '../../lib/bhavishyaVidyaEngine';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { faceChartMatch } from '../../lib/bodyScans';
import { formatDigits } from '../../lib/numeralUtils';
import { compressHandImage, loadImageElement } from '../../lib/handPhotoEngine';
import {
  analyzeSamudrikaPhotoOffline,
  deleteSamudrikaReading,
  loadSamudrikaReadings,
  renderSamudrikaOverlayCanvas,
  SAMUDRIKA_ENGINE_CATALOG,
  saveSamudrikaReading,
  warmSamudrikaEngines,
  type SamudrikaPhotoAnalysisResult,
  type SamudrikaScanMode,
  type SavedSamudrikaPhotoReading,
} from '../../lib/samudrikaPhotoEngine';

interface SamudrikaPhotoAnalyzerCardProps {
  languageMode: AppLanguageMode;
  kundali: KundaliData;
  onApplySamudrikaSelection: (sel: SamudrikaSelection) => void;
}

export const SamudrikaPhotoAnalyzerCard: React.FC<SamudrikaPhotoAnalyzerCardProps> = ({
  languageMode,
  kundali,
  onApplySamudrikaSelection,
}) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const { activeProfileId: profileId } = useUserProfile();
  const fmt = useCallback((v: string | number) => formatDigits(v, numeralStyle), [numeralStyle]);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  const [scanMode, setScanMode] = useState<SamudrikaScanMode>('auto');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [result, setResult] = useState<SamudrikaPhotoAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<boolean>(false);

  // Interactive calibration controls
  const [calibrationOpen, setCalibrationOpen] = useState<boolean>(false);
  const [manualHairlinePct, setManualHairlinePct] = useState<number | null>(null);
  const [dismissedMoles, setDismissedMoles] = useState<SamudrikaSelection['moleLocation'][]>([]);

  // Canvas overlay visibility toggles
  const [showFaceMesh, setShowFaceMesh] = useState<boolean>(true);
  const [showPoseSkeleton, setShowPoseSkeleton] = useState<boolean>(true);
  const [showMoleMarkers, setShowMoleMarkers] = useState<boolean>(true);
  const [showTriBhagGuides, setShowTriBhagGuides] = useState<boolean>(true);

  const [savedReadings, setSavedReadings] = useState<SavedSamudrikaPhotoReading[]>(() =>
    loadSamudrikaReadings(profileId)
  );

  // Warm MediaPipe FaceLandmarker + PoseLandmarker silently in background
  useEffect(() => {
    void warmSamudrikaEngines();
  }, []);

  // Re-render preview canvas whenever overlay toggles or result change
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img || !imageDataUrl) return;
    renderSamudrikaOverlayCanvas(canvas, img, result, {
      showFaceMesh,
      showPoseSkeleton,
      showMoleMarkers,
      showTriBhagGuides,
    });
  }, [imageDataUrl, result, showFaceMesh, showPoseSkeleton, showMoleMarkers, showTriBhagGuides]);

  const runAnalysis = useCallback(
    async (
      img: HTMLImageElement,
      thumbnailDataUrl: string,
      nextMode: SamudrikaScanMode,
      shouldSave: boolean,
      hairlineFracOverride?: number | null,
      dismissedOverride?: SamudrikaSelection['moleLocation'][]
    ) => {
      setIsAnalyzing(true);
      setErrorMsg(null);
      setAppliedNotice(false);
      try {
        const analyzed = await analyzeSamudrikaPhotoOffline({
          img,
          scanMode: nextMode,
          languageMode,
          kundali,
          manualHairlineFrac: hairlineFracOverride ?? undefined,
          dismissedMoleLocations: dismissedOverride ?? [],
        });
        setResult(analyzed);
        if (analyzed.isValidSubject) {
          onApplySamudrikaSelection(analyzed.recommendedSelection);
          if (shouldSave) {
            const updated = saveSamudrikaReading({
              profileId,
              scanMode: nextMode,
              languageMode,
              thumbnailDataUrl,
              result: analyzed,
            });
            setSavedReadings(updated);
          }
        }
      } catch (err) {
        console.error('[SamudrikaPhotoAnalyzerCard]', err);
        setErrorMsg(
          isEn
            ? 'Could not process this image. Please try a clearer front-facing photo.'
            : 'फ़ोटो का विश्लेषण नहीं हो सका। कृपया साफ़ रोशनी वाला फ्रंट फ़ोटो चुनें।'
        );
      } finally {
        setIsAnalyzing(false);
      }
    },
    [languageMode, kundali, onApplySamudrikaSelection, isEn, profileId]
  );

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setErrorMsg(
          isEn
            ? 'Please choose a valid image file (JPG, PNG, WEBP).'
            : 'कृपया एक मान्य छवि फ़ाइल (JPG, PNG, WEBP) चुनें।'
        );
        return;
      }
      setErrorMsg(null);
      setManualHairlinePct(null);
      setDismissedMoles([]);
      try {
        const compressed = await compressHandImage(file, 960);
        const img = await loadImageElement(compressed.dataUrl);
        loadedImgRef.current = img;
        setImageDataUrl(compressed.dataUrl);
        await runAnalysis(img, compressed.thumbnailDataUrl, scanMode, true, null, []);
      } catch {
        setErrorMsg(isEn ? 'Failed to load image file.' : 'छवि लोड करने में समस्या आई।');
      }
    },
    [isEn, runAnalysis, scanMode]
  );

  const handleReAnalyze = async (
    nextMode: SamudrikaScanMode,
    hairPct = manualHairlinePct,
    dismissed = dismissedMoles
  ) => {
    setScanMode(nextMode);
    if (loadedImgRef.current && imageDataUrl) {
      await runAnalysis(
        loadedImgRef.current,
        imageDataUrl,
        nextMode,
        false,
        hairPct !== null ? hairPct / 100 : null,
        dismissed
      );
    }
  };

  const handleDismissMole = async (loc: SamudrikaSelection['moleLocation']) => {
    const next = [...dismissedMoles, loc];
    setDismissedMoles(next);
    await handleReAnalyze(scanMode, manualHairlinePct, next);
  };

  const handleApplyToForm = () => {
    if (!result) return;
    onApplySamudrikaSelection(result.recommendedSelection);
    setAppliedNotice(true);
    window.setTimeout(() => setAppliedNotice(false), 2600);
  };

  const handleLoadSaved = (saved: SavedSamudrikaPhotoReading) => {
    setImageDataUrl(saved.thumbnailDataUrl);
    setResult(saved.result);
    setScanMode(saved.scanMode);
    setManualHairlinePct(null);
    setDismissedMoles([]);
    onApplySamudrikaSelection(saved.result.recommendedSelection);
    loadImageElement(saved.thumbnailDataUrl)
      .then((img) => {
        loadedImgRef.current = img;
        if (canvasRef.current) {
          renderSamudrikaOverlayCanvas(canvasRef.current, img, saved.result, {
            showFaceMesh,
            showPoseSkeleton,
            showMoleMarkers,
            showTriBhagGuides,
          });
        }
      })
      .catch(() => {
        // ignore thumbnail decode errors
      });
  };

  const handleDeleteSaved = (id: string) => {
    setSavedReadings(deleteSamudrikaReading(id, profileId));
  };

  return (
    <section className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-4 sm:p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-light-primary dark:text-dark-primary">
            <ScanFace className="w-4 h-4 shrink-0" />
            <span>
              {isEn
                ? '100% Offline MediaPipe 3D Face + Blendshapes + Pose + Forehead 7-Lines'
                : '१००% ऑफ़लाइन MediaPipe ३D मुख + भाव वैधता + ७ ललाट + देह विश्लेषण'}
            </span>
          </div>
          <h3 className="font-headline text-base sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Samudrika Photo Analyzer — Face, Tri-Bhag, Til & Full-Body Frame'
              : 'सामुद्रिक फ़ोटो विश्लेषक — ३D मुख, त्रिभाग, तिल व अष्टताल देह विश्लेषण'}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
            {isEn
              ? 'Measures 478 facial mesh + iris landmarks, 3D head yaw/pitch/roll validity, 52 expression blendshapes, hairline Tri-Bhag balance, 7 planetary forehead lines, skin-verified Tils, and 33-point Ashta-Tala posture locally.'
              : 'यह इंजन ४७८ मुख व नेत्र-तारा बिंदु, ३D मुख-कोण (Yaw/Pitch/Roll) वैधता, ५२ मुखाभिव्यक्ति जाँच, वास्तविक केश-रेखा त्रिभाग, ७ ग्रह ललाट रेखाएँ, त्वचा-सत्यापित तिल और ३३-बिंदु अष्टताल देह माप सीधे ब्राउज़र में करता है।'}
          </p>
        </div>

        {/* Scan Mode Selector */}
        <div className="flex flex-wrap gap-1.5 shrink-0">
          {(
            [
              { id: 'auto', hi: 'स्वतः (मुख + शरीर)', en: 'Auto (Face + Body)' },
              { id: 'face', hi: 'मुख व ललाट', en: 'Face & Forehead' },
              { id: 'body', hi: 'शरीर मुद्रा', en: 'Body Frame' },
            ] as { id: SamudrikaScanMode; hi: string; en: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => void handleReAnalyze(m.id)}
              className={`px-2.5 py-1.5 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                scanMode === m.id
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              {isEn ? m.en : m.hi}
            </button>
          ))}
        </div>
      </div>

      {/* Upload / Camera Dropzone + Live Canvas Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Dropzone / Canvas Preview */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void handleFile(f);
            }}
            className={`rounded-xl border-2 border-dashed p-3 flex flex-col items-center justify-center gap-3 min-h-[240px] transition-colors ${
              isDragging
                ? 'border-light-primary dark:border-dark-primary bg-light-primary/5 dark:bg-dark-primary/10'
                : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface'
            }`}
          >
            {imageDataUrl ? (
              <div className="w-full flex flex-col items-center gap-2">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[340px] rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 object-contain"
                />
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowFaceMesh((v) => !v)}
                    className={`px-2 py-1 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      showFaceMesh
                        ? 'border-amber-600/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {isEn ? '478 Face + Iris' : '४७८ मुख + तारा'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTriBhagGuides((v) => !v)}
                    className={`px-2 py-1 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      showTriBhagGuides
                        ? 'border-violet-600/50 bg-violet-500/15 text-violet-800 dark:text-violet-300'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {isEn ? 'Tri-Bhag Lines' : 'त्रिभाग रेखा'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPoseSkeleton((v) => !v)}
                    className={`px-2 py-1 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      showPoseSkeleton
                        ? 'border-sky-600/50 bg-sky-500/15 text-sky-800 dark:text-sky-300'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {isEn ? '33 Body Frame' : '३३ देह कंकाल'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMoleMarkers((v) => !v)}
                    className={`px-2 py-1 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      showMoleMarkers
                        ? 'border-rose-600/50 bg-rose-500/15 text-rose-800 dark:text-rose-300'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {isEn ? 'Til / Moles' : 'तिल चिह्न'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center flex flex-col items-center gap-2 py-6 px-3">
                <ScanFace className="w-10 h-10 text-light-primary dark:text-dark-primary opacity-85" />
                <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? 'Drop portrait or full-body photo here'
                    : 'यहाँ फ्रंट फेस या पूरे शरीर का साफ़ फ़ोटो चुनें या खींचें'}
                </p>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs">
                  {isEn
                    ? 'Neutral face without glasses and front daylight yield peak 3D & Tri-Bhag accuracy.'
                    : 'बिना चश्मे, तटस्थ मुद्रा और सामने की रोशनी से ३D व त्रिभाग गणना सर्वाधिक सटीक होती है।'}
                </p>
              </div>
            )}

            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = '';
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFile(f);
                e.target.value = '';
              }}
            />

            <div className="flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isEn ? 'Upload Photo' : 'फ़ोटो चुनें'}</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{isEn ? 'Use Camera' : 'कैमरा खोलें'}</span>
              </button>
              {imageDataUrl && loadedImgRef.current && (
                <>
                  <button
                    type="button"
                    onClick={() => setCalibrationOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      calibrationOpen
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Calibrate' : 'अंशांकन'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReAnalyze(scanMode)}
                    disabled={isAnalyzing}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                    <span>{isEn ? 'Re-Scan' : 'पुनः स्कैन'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Interactive Hairline & Til Calibration Drawer */}
          {calibrationOpen && result && (
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 flex flex-col gap-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Hairline Position Fine-Tune' : 'केश-रेखा (Hairline) समायोजन'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setManualHairlinePct(null);
                    setDismissedMoles([]);
                    void handleReAnalyze(scanMode, null, []);
                  }}
                  className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
                >
                  {isEn ? 'Reset Auto' : 'ऑटो रीसेट'}
                </button>
              </div>
              <input
                type="range"
                min={3}
                max={34}
                step={0.5}
                value={manualHairlinePct ?? Math.round(result.facial.triBhag.hairlineYNorm * 100)}
                onChange={(e) => setManualHairlinePct(Number(e.target.value))}
                onMouseUp={() => void handleReAnalyze(scanMode)}
                onTouchEnd={() => void handleReAnalyze(scanMode)}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  {isEn ? 'Top Y' : 'शीर्ष Y'}:{' '}
                  {fmt(manualHairlinePct ?? Math.round(result.facial.triBhag.hairlineYNorm * 100))}%
                </span>
                <button
                  type="button"
                  onClick={() => void handleReAnalyze(scanMode)}
                  className="px-2 py-0.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-semibold cursor-pointer"
                >
                  {isEn ? 'Apply' : 'लागू करें'}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-500/35 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Right: Structured Samudrika Geometry & Validity Report */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {isAnalyzing ? (
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-6 text-center flex flex-col items-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-light-primary dark:text-dark-primary" />
              <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? 'Extracting 3D Face Matrix, Blendshapes, Iris, 7 Forehead Lines & 33 Body Landmarks...'
                  : '३D मुख कोण, ५२ भाव, नेत्र-तारा, ७ ललाट रेखाएँ व ३३ देह जोड़ मापे जा रहे हैं...'}
              </p>
            </div>
          ) : result ? (
            <div className="flex flex-col gap-3">
              {/* Top Verdict Banner */}
              <div className="rounded-xl border border-amber-700/30 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 p-4 flex flex-col gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-mono tabular-nums uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      {isEn
                        ? `Validity ${result.facial.validity.overallValidityScore}% · Face ${result.facial.landmarkCount} pts · Pose ${result.body.landmarkCount} pts`
                        : `वैधता ${fmt(result.facial.validity.overallValidityScore)}% · मुख ${fmt(result.facial.landmarkCount)} बिंदु · देह ${fmt(result.body.landmarkCount)} बिंदु`}
                    </span>
                    <h4 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? result.headlineEn : result.headlineHi}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-lg font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                      {fmt(result.overallHarmonyScore)}%
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyToForm}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-700/35 dark:border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {appliedNotice
                          ? isEn
                            ? 'Synced!'
                            : 'सिंक हुआ!'
                          : isEn
                            ? 'Apply to Form'
                            : 'फॉर्म में भरें'}
                      </span>
                    </button>
                  </div>
                </div>

                <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? result.summaryEn : result.summaryHi}
                </p>
                <p className="text-[11px] font-medium text-amber-900 dark:text-amber-200 leading-relaxed">
                  {faceChartMatch(result, kundali, isEn)}
                </p>
                <PlainMeaning reading={result.plain ?? plainFaceReading(result)} />
              </div>

              {/* Photo Validity Telemetry & Warnings */}
              {result.facial.faceDetected && (
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 flex flex-col gap-2 text-xs">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? '3D Head Pose' : '३D मुख कोण'}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        Y{fmt(result.facial.validity.yawDeg)}° P{fmt(result.facial.validity.pitchDeg)}° R{fmt(result.facial.validity.rollDeg)}°
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Expression Neutral' : 'मुद्रा तटस्थता'}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {fmt(result.facial.validity.expressionNeutralityPct)}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Light Balance' : 'प्रकाश संतुलन'}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {fmt(result.facial.validity.lightingUniformityPct)}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn ? 'Symmetry / φ' : 'समरूपता / φ'}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                        {fmt(result.facial.symmetryScore)}% / {fmt(result.facial.goldenRatioScore)}%
                      </span>
                    </div>
                  </div>

                  {(result.facial.validity.headPoseWarningHi ||
                    result.facial.validity.lightingWarningHi ||
                    result.facial.validity.glassesGlareDetected) && (
                    <div className="flex flex-col gap-1 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[11px] text-amber-800 dark:text-amber-300">
                      {result.facial.validity.headPoseWarningHi && (
                        <span>
                          {isEn
                            ? result.facial.validity.headPoseWarningEn
                            : result.facial.validity.headPoseWarningHi}
                        </span>
                      )}
                      {result.facial.validity.lightingWarningHi && (
                        <span>
                          {isEn
                            ? result.facial.validity.lightingWarningEn
                            : result.facial.validity.lightingWarningHi}
                        </span>
                      )}
                      {result.facial.validity.glassesGlareDetected && (
                        <span>
                          {isEn
                            ? 'Specular eye glare detected (glasses/reflection) — remove glasses for exact Iris & gaze analysis.'
                            : 'आँखों पर चश्मे या चमक का प्रतिबिंब मिला — सटीक नेत्र-तारा विश्लेषण हेतु चश्मा उतारकर फ़ोटो लें।'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Classical Tri-Bhag 3-Zone Visual Bar */}
              {result.facial.faceDetected && (
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 flex flex-col gap-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                      {isEn
                        ? 'Classical Tri-Bhag 3-Zone Facial Balance'
                        : 'शास्त्रीय त्रिभाग मुख संतुलन (ब्रह्मा · विष्णु · रुद्र)'}
                    </span>
                    <span className="font-mono font-bold tabular-nums text-violet-700 dark:text-violet-300">
                      {fmt(result.facial.triBhag.balanceScore)}%
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full rounded-full overflow-hidden border border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                    <div
                      className="bg-violet-500/80"
                      style={{ width: `${result.facial.triBhag.upperThirdPct}%` }}
                      title="Brahma / Upper Third"
                    />
                    <div
                      className="bg-amber-500/80"
                      style={{ width: `${result.facial.triBhag.middleThirdPct}%` }}
                      title="Vishnu / Middle Third"
                    />
                    <div
                      className="bg-emerald-500/80"
                      style={{ width: `${result.facial.triBhag.lowerThirdPct}%` }}
                      title="Rudra / Lower Third"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>
                      {isEn ? 'Brahma (Forehead)' : 'ब्रह्मांश (ललाट)'}: {fmt(result.facial.triBhag.upperThirdPct)}%
                    </span>
                    <span>
                      {isEn ? 'Vishnu (Mid)' : 'विष्ण्वांश (मध्य)'}: {fmt(result.facial.triBhag.middleThirdPct)}%
                    </span>
                    <span>
                      {isEn ? 'Rudra (Lower)' : 'रुद्रांश (अधो)'}: {fmt(result.facial.triBhag.lowerThirdPct)}%
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? result.facial.triBhag.dominantZoneEn : result.facial.triBhag.dominantZoneHi}
                  </p>
                </div>
              )}

              {/* Sub-Features: Iris/Eyes, Eyebrows, Lips, Chin */}
              {result.facial.faceDetected && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-2.5">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-light-primary dark:text-dark-primary">
                      {isEn ? 'Iris & Gaze (Netra)' : 'नेत्र-तारा व दृष्टि'}
                    </span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? result.facial.subFeatures.eyeTypeEn : result.facial.subFeatures.eyeTypeHi}
                    </span>
                  </div>
                  <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-2.5">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-light-primary dark:text-dark-primary">
                      {isEn ? 'Eyebrows (Bhrukuti)' : 'भृकुटि व आज्ञा अंतर'}
                    </span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? result.facial.subFeatures.eyebrowTypeEn : result.facial.subFeatures.eyebrowTypeHi}
                    </span>
                  </div>
                  <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-2.5">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-light-primary dark:text-dark-primary">
                      {isEn ? 'Lips & Speech (Oshtha)' : 'ओष्ठ व वाणी गुण'}
                    </span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? result.facial.subFeatures.lipTypeEn : result.facial.subFeatures.lipTypeHi}
                    </span>
                  </div>
                  <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-2.5">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-light-primary dark:text-dark-primary">
                      {isEn ? 'Chin & Will (Hanu)' : 'हनु (ठोड़ी) व संकल्प'}
                    </span>
                    <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? result.facial.subFeatures.chinTypeEn : result.facial.subFeatures.chinTypeHi}
                    </span>
                  </div>
                </div>
              )}

              {/* 7-Planetary Forehead Lines Breakdown */}
              {result.facial.faceDetected && (
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 flex flex-col gap-2 text-xs">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn
                      ? '7-Planetary Forehead Line Scan (Shani -> Chandra)'
                      : 'ललाट सप्त-ग्रह रेखा स्कैन (शनि से चन्द्र)'}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {result.facial.foreheadPlanetaryLines.map((line) => (
                      <div
                        key={line.planetKey}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
                      >
                        <span className="text-[11px] font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                          {isEn ? line.nameEn : line.nameHi}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                            line.status === 'clear'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : line.status === 'subtle'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {line.status === 'clear'
                            ? isEn
                              ? `Clear (${line.strengthPct}%)`
                              : `स्पष्ट (${fmt(line.strengthPct)}%)`
                            : line.status === 'subtle'
                              ? isEn
                                ? `Subtle (${line.strengthPct}%)`
                                : `सूक्ष्म (${fmt(line.strengthPct)}%)`
                              : isEn
                                ? 'Smooth'
                                : 'निर्मल'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Body Frame / Ashta-Tala + Skin-Verified Til List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 flex flex-col gap-1">
                  <span className="font-bold text-light-primary dark:text-dark-primary">
                    {isEn ? result.body.archetypeTitleEn : result.body.archetypeTitleHi}
                  </span>
                  <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    {isEn ? result.body.archetypeSummaryEn : result.body.archetypeSummaryHi}
                  </p>
                  {result.body.poseDetected && (
                    <div className="flex flex-col gap-0.5 pt-1 text-[11px] font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                      <span>
                        {isEn
                          ? `Shoulder/Hip: ${result.body.shoulderToHipRatio} · Posture: ${result.body.postureScore}%`
                          : `कंधा/कमर: ${fmt(result.body.shoulderToHipRatio)} · मुद्रा: ${fmt(result.body.postureScore)}%`}
                      </span>
                      {result.body.talaLabelHi && (
                        <span>
                          {isEn ? result.body.talaLabelEn : result.body.talaLabelHi}
                        </span>
                      )}
                      {result.body.ajanubahuDetected && (
                        <span className="font-bold text-emerald-700 dark:text-emerald-300">
                          {isEn
                            ? 'Ajanubahu Sign Detected (Long Reach Stature)'
                            : 'आजानुबाहु लक्षण (दीर्घ बाहु राजयोग संकेत)'}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-3 flex flex-col gap-1.5">
                  <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                    {isEn ? 'Verified Til Marks & Ratios' : 'सत्यापित तिल व सूक्ष्म अनुपात'}
                  </span>
                  <ul className="flex flex-col gap-1 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {(isEn ? result.highlightsEn : result.highlightsHi).map((h, i) => (
                      <li key={i} className="font-mono tabular-nums">
                        {h}
                      </li>
                    ))}
                  </ul>
                  {result.facial.detectedMoles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {result.facial.detectedMoles.map((m, idx) => (
                        <span
                          key={`${m.location}-${idx}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-rose-500/40 bg-rose-500/10 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                        >
                          <span>{isEn ? m.labelEn : m.labelHi}</span>
                          <button
                            type="button"
                            title={isEn ? 'Dismiss false mark' : 'यह चिह्न हटाएँ'}
                            onClick={() => void handleDismissMole(m.location)}
                            className="hover:text-rose-900 dark:hover:text-rose-100 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {isEn
                    ? 'Included Open-License Engines (100% Free & Offline)'
                    : 'शामिल ओपन-लाइसेंस व ऑफ़लाइन इंजन'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {SAMUDRIKA_ENGINE_CATALOG.map((eng) => (
                  <div
                    key={eng.name}
                    className="rounded-lg border border-light-outline-variant/70 dark:border-dark-outline-variant/70 p-2.5 flex flex-col gap-1"
                  >
                    <span className="font-bold text-light-on-surface dark:text-dark-on-surface leading-snug">
                      {eng.name}
                    </span>
                    <span className="text-[11px] font-mono text-light-primary dark:text-dark-primary">
                      {isEn ? eng.roleEn : eng.roleHi}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {eng.license}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Saved Scans Strip */}
          {savedReadings.length > 0 && (
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn
                  ? `Saved On-Device Scans (${savedReadings.length})`
                  : `डिवाइस पर सहेजे गए सामुद्रिक स्कैन (${fmt(savedReadings.length)})`}
              </span>
              <div className="flex flex-wrap gap-2">
                {savedReadings.map((item) => (
                  <div
                    key={item.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface p-1.5 pr-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(item)}
                      className="inline-flex items-center gap-2 text-left cursor-pointer"
                    >
                      <img
                        src={item.thumbnailDataUrl}
                        alt={isEn ? item.result.headlineEn : item.result.headlineHi}
                        className="w-8 h-8 rounded object-cover"
                      />
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-light-on-surface dark:text-dark-on-surface max-w-[150px] truncate">
                          {isEn ? item.result.headlineEn : item.result.headlineHi}
                        </span>
                        <span className="text-[10px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {fmt(item.result.overallHarmonyScore)}% · {item.createdAt.slice(0, 10)}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={isEn ? 'Delete scan' : 'स्कैन हटाएँ'}
                      onClick={() => handleDeleteSaved(item.id)}
                      className="p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
