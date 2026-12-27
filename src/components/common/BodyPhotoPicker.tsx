import { FAULT_TEXT } from '../../lib/cvCalibration';
import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, Circle, CircleAlert, CircleCheck, Images, Loader2, Video, X } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppLanguageMode } from '../../lib/i18n';
import { formatDigits } from '../../lib/numeralUtils';
import { ALL_SLOTS, completenessOf, savedPhotoOf, slotKind, type BodyPhotoKind, type CheckedPhoto, type PhotoSlot } from '../../lib/scanPhoto';
import { isVideo, verify, VIDEO_ENGINE_NAME, type VerifyProgress } from '../../lib/videoVerificationEngine';
import { CameraDialog } from './CameraDialog';

/** सेव दबाने तक रुके बदलाव: नई फ़ोटो, या 'remove' = सेव फ़ोटो हटानी है */
export type PendingPhotos = Partial<Record<PhotoSlot, CheckedPhoto | 'remove'>>;

const ROWS: Record<PhotoSlot, { hi: string; en: string; tipHi: string; tipEn: string }> = {
  'palm-left': { hi: 'बाईं हथेली', en: 'Left palm', tipHi: 'खुली हथेली, उँगलियों और अंगूठे समेत, पास से। कम से कम दो फ़ोटो, या एक वीडियो दें।', tipEn: 'Open palm with fingers and thumb, up close. At least two photos, or one video.' },
  'palm-right': { hi: 'दाईं हथेली', en: 'Right palm', tipHi: 'खुली हथेली, उँगलियों और अंगूठे समेत, पास से। कम से कम दो फ़ोटो, या एक वीडियो दें।', tipEn: 'Open palm with fingers and thumb, up close. At least two photos, or one video.' },
  'thumb-left': { hi: 'बायाँ अंगूठा', en: 'Left thumb', tipHi: 'अंदर वाली तरफ़ की 2 फ़ोटो बहुत पास से (नाखून वाली तरफ़ नहीं), और एक जिसमें बीच का जोड़ दिखे।', tipEn: 'Two very close photos of the inner side (not the nail) and one showing the middle joint.' },
  'thumb-right': { hi: 'दायाँ अंगूठा', en: 'Right thumb', tipHi: 'अंदर वाली तरफ़ की 2 फ़ोटो बहुत पास से (नाखून वाली तरफ़ नहीं), और एक जिसमें बीच का जोड़ दिखे।', tipEn: 'Two very close photos of the inner side (not the nail) and one showing the middle joint.' },
  face: { hi: 'चेहरा', en: 'Face', tipHi: 'तीन फ़ोटो: एक सामने से, एक थोड़ा बाईं तरफ़ से, एक थोड़ा दाईं तरफ़ से। या एक वीडियो।', tipEn: 'Three photos: front, a little from the left, a little from the right. Or one video.' },
};
/** वीडियो बनाते समय क्या करना है */
const VIDEO_TIP: Record<'palm' | 'thumb' | 'face', readonly [string, string]> = {
  palm: ['खुली हथेली पास से, उँगलियाँ और अंगूठा फ़्रेम में, हाथ बहुत धीरे-धीरे थोड़ा दाएँ-बाएँ झुकाएँ।', 'open palm up close with fingers and thumb in frame, tilting very slowly from side to side.'],
  thumb: ['अंगूठे की अंदर वाली तरफ़ (नाखून वाली नहीं), बीच के जोड़ तक दिखे, धीरे-धीरे कैमरे के पास लाएँ और फ़ोकस होने दें।', 'the inner side of the thumb (not the nail), down to the middle joint, moving slowly closer and letting it focus.'],
  face: ['पहले सीधा देखें, फिर धीरे-धीरे चेहरा एक तरफ़, फिर दूसरी तरफ़ घुमाएँ। बिना चश्मे, मुँह बंद।', 'look straight, then turn slowly to one side and then the other. No glasses, mouth closed.'],
};
const NOT_SEEN = { palm: 'पूरी हथेली साफ़ नहीं दिखी', thumb: 'अंगूठा साफ़ नहीं दिखा', face: 'चेहरा साफ़ नहीं दिखा' };
const READING_LABEL: Record<BodyPhotoKind, { hi: string; en: string }> = {
  palm: { hi: 'हस्तरेखा (हथेली)', en: 'hand reading' },
  thumb: { hi: 'अंगूठा शास्त्र', en: 'thumb reading' },
  face: { hi: 'सामुद्रिक (चेहरा)', en: 'face reading' },
};

interface Props {
  languageMode: AppLanguageMode;
  /** इस व्यक्ति की सेव फ़ोटो भी दिखाएँ */
  profileId?: string;
  slots?: PhotoSlot[];
  pending: PendingPhotos;
  onChange: (update: (prev: PendingPhotos) => PendingPhotos) => void;
  onBusyChange: (busy: boolean) => void;
  /** फ़ोटो देते ही सेव होती है (पेज पर), सेव बटन का इंतज़ार नहीं (पॉपअप में) */
  savesNow?: boolean;
}

export const BodyPhotoPicker: React.FC<Props> = ({ languageMode, profileId, slots = ALL_SLOTS, pending, onChange, onBusyChange, savesNow = false }) => {
  const isEn = languageMode === 'en';
  const { numeralStyle } = useAppSettings();
  const { kundali } = useUserProfile();
  const [busy, setBusy] = useState<PhotoSlot | null>(null);
  const [problem, setProblem] = useState<Partial<Record<PhotoSlot, string>>>({});
  /** दोहराई हुई फ़ोटो हटाने की सूचना */
  const [tidied, setTidied] = useState<Partial<Record<PhotoSlot, string>>>({});
  /** साफ़ फ़ोटो, पर दूसरे हाथ की लगती है: पूछकर ही लें */
  const [doubt, setDoubt] = useState<CheckedPhoto | null>(null);
  /** लैपटॉप का वेबकैम खुला है */
  const [webcam, setWebcam] = useState<{ slot: PhotoSlot; mode: 'photo' | 'video' } | null>(null);
  /** कैमरा दबाया है, अब फ़ोटो या वीडियो चुनना है */
  const [choosing, setChoosing] = useState<PhotoSlot | null>(null);
  const [readingVideo, setReadingVideo] = useState(false);
  const [progress, setProgress] = useState<VerifyProgress | null>(null);
  const gallery = useRef<Partial<Record<PhotoSlot, HTMLInputElement | null>>>({});
  const camera = useRef<Partial<Record<PhotoSlot, HTMLInputElement | null>>>({});
  const videoCamera = useRef<Partial<Record<PhotoSlot, HTMLInputElement | null>>>({});

  /** अभी इस जगह जो फ़ोटो मानी जा रही है: रुकी हुई नई, नहीं तो सेव वाली */
  const current = (slot: PhotoSlot) => {
    const p = pending[slot];
    if (p === 'remove') return null;
    if (p) return p.result ? { thumbnail: p.thumbnail, result: p.result } : null;
    return profileId ? savedPhotoOf(slot, profileId) : null;
  };

  const pick = async (slot: PhotoSlot, files: File[]) => {
    if (files.length === 0) return;
    const say = (hi: string, en: string) => setProblem((p) => ({ ...p, [slot]: isEn ? en : formatDigits(hi, numeralStyle) }));
    setBusy(slot);
    setChoosing(null);
    setReadingVideo(files.some(isVideo));
    setProgress(null);
    onBusyChange(true);
    setProblem((p) => ({ ...p, [slot]: undefined }));
    setTidied((p) => ({ ...p, [slot]: undefined }));
    setDoubt(null);
    try {
      const checked = await verify(slot, files, kundali, languageMode, current(slot) ?? undefined, setProgress);
      const left = checked.unclear + checked.skippedOther;
      if (!checked.ok && checked.fault) say(...FAULT_TEXT[checked.fault]);
      else if (!checked.ok) say(`इस ${files.some(isVideo) ? 'वीडियो' : 'फ़ोटो'} में ${NOT_SEEN[slotKind(slot)]}। अच्छी रोशनी में, पास से दोबारा दें।`, `No clear ${slotKind(slot)} found in this photo. Try another, closer and in good light.`);
      else {
        if (left > 0)
          say(
            `${left} फ़ोटो नहीं ली: ${checked.skippedOther ? 'दूसरे हाथ की लगी' : checked.fault === 'blurry' ? 'धुंधली थी' : checked.fault === 'dark' ? 'बहुत अँधेरी थी' : 'साफ़ नहीं थी'}।`,
            `${left} photo(s) left out: ${checked.skippedOther ? 'they look like the other hand' : checked.fault === 'blurry' ? 'blurry' : checked.fault === 'dark' ? 'too dark' : 'not clear'}.`
          );
        const kept = checked.result?.samples?.length ?? 1;
        if (checked.dropped && !checked.otherHand)
          setTidied((p) => ({
            ...p,
            [slot]: isEn ? `Kept the ${kept} useful photo(s) and removed ${checked.dropped} repeated one(s).` : formatDigits(`काम की ${kept} फ़ोटो रखी, दोहराई हुई ${checked.dropped} हटा दी।`, numeralStyle),
          }));
        if (checked.otherHand) setDoubt(checked);
        else onChange((p) => ({ ...p, [slot]: checked }));
      }
    } catch {
      if (files.some(isVideo)) say('यह वीडियो इस ब्राउज़र में नहीं खुला। फ़ोटो देकर देखें।', 'This video did not open in this browser. Try photos instead.');
      else say('यह फ़ोटो नहीं खुली। दूसरी फ़ोटो चुनें।', 'Could not open this photo. Try another.');
    } finally {
      setBusy(null);
      setProgress(null);
      onBusyChange(false);
    }
  };

  const openCamera = (slot: PhotoSlot, mode: 'photo' | 'video') => {
    // फ़ोन और टैबलेट पर उनका अपना कैमरा खुलता है; लैपटॉप पर वेबकैम
    if (window.matchMedia('(pointer: coarse)').matches) (mode === 'photo' ? camera : videoCamera).current[slot]?.click();
    else setWebcam({ slot, mode });
  };

  const button =
    'flex-1 min-h-[44px] px-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-primary dark:text-dark-primary disabled:opacity-50';

  return (
    <fieldset className="flex flex-col gap-2 pt-1 min-w-0">
      <legend className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pb-1.5">
        {isEn
          ? 'Photos (optional). They stay on this device. A result is made only when the photos are complete.'
          : 'फ़ोटो (ज़रूरी नहीं)। ये इसी डिवाइस में रहती हैं। फ़ोटो पूरी होने पर ही नतीजा बनता है।'}
      </legend>
      {slots.map((slot) => {
        const row = ROWS[slot];
        const shown = current(slot);
        const working = busy === slot;
        const check = completenessOf(slot, shown?.result);
        const old = shown !== null && check.count === 0;
        const label = isEn ? row.en : row.hi;
        const ask = isEn ? check.askEn : check.askHi;
        return (
          <div
            key={slot}
            data-photo-row={slot}
            data-photo-state={working ? 'busy' : !shown ? 'empty' : check.complete ? 'complete' : 'partial'}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (busy === null) void pick(slot, Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/') || isVideo(f)));
            }}
            className="flex flex-col gap-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-3"
          >
            <div className="flex items-start gap-3">
              {shown?.thumbnail && <img src={shown.thumbnail} alt="" className="w-12 h-12 rounded-md object-cover shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="text-body-sm font-semibold leading-snug text-light-on-surface dark:text-dark-on-surface">
                  {label}
                  {check.count > 0 && (
                    <span className="font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant"> · {formatDigits(String(check.count), numeralStyle)} {isEn ? 'photo(s)' : 'फ़ोटो'}</span>
                  )}
                </p>
                {!working && !shown && (
                  <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? row.tipEn : row.tipHi}
                  </p>
                )}
              </div>
              {shown && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => {
                    if (savesNow && !window.confirm(isEn ? `Remove the ${row.en.toLowerCase()} photos?` : `${row.hi} की फ़ोटो हटा दें?`)) return;
                    setProblem((p) => ({ ...p, [slot]: undefined }));
                    setTidied((p) => ({ ...p, [slot]: undefined }));
                    onChange((p) => ({ ...p, [slot]: profileId ? 'remove' : undefined }));
                  }}
                  className="min-h-[44px] -mt-2 px-1 text-xs whitespace-nowrap text-light-error dark:text-dark-error disabled:opacity-50"
                >
                  {isEn ? 'Remove' : 'हटाएँ'}
                </button>
              )}
            </div>
            {shown && !old && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label={isEn ? 'What has been found' : 'क्या-क्या मिल गया'}>
                {check.parts.filter((p) => p.done || !p.extra).map((p) => (
                  <li key={p.id} data-part={p.id} data-done={p.done} className={`inline-flex items-center gap-1 ${p.done ? 'text-emerald-800 dark:text-emerald-300' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}>
                    {p.done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Circle className="w-3 h-3" aria-hidden="true" />}
                    {isEn ? p.en : p.hi}
                    {p.faint ? (isEn ? ' (faint)' : ' (हल्की)') : ''}
                    <span className="sr-only">{p.done ? (isEn ? 'found' : 'मिल गई') : isEn ? 'missing' : 'बाकी'}</span>
                  </li>
                ))}
              </ul>
            )}
            {doubt?.kind === slot && (
              <div role="alert" className="text-xs leading-snug text-light-on-surface dark:text-dark-on-surface">
                {slot === 'palm-left' ? (isEn ? 'This looks like the right hand.' : 'यह दाएँ हाथ की लग रही है।') : isEn ? 'This looks like the left hand.' : 'यह बाएँ हाथ की लग रही है।'}
                <div className="flex flex-wrap gap-x-4">
                  <button
                    type="button"
                    className="min-h-[44px] font-semibold text-light-primary dark:text-dark-primary"
                    onClick={() => {
                      const photo = doubt;
                      onChange((p) => ({ ...p, [slot]: photo }));
                      setDoubt(null);
                    }}
                  >
                    {slot === 'palm-left' ? (isEn ? 'No, it is my left hand' : 'नहीं, बायाँ ही है') : isEn ? 'No, it is my right hand' : 'नहीं, दायाँ ही है'}
                  </button>
                  <button type="button" className="min-h-[44px] font-semibold text-light-primary dark:text-dark-primary" onClick={() => setDoubt(null)}>
                    {isEn ? 'Leave this photo out' : 'यह फ़ोटो छोड़ दें'}
                  </button>
                </div>
              </div>
            )}
            {!working && shown && tidied[slot] && <p data-photo-tidied role="status" className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">{tidied[slot]}</p>}
            <input
              ref={(el) => {
                gallery.current[slot] = el;
              }}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              data-source="gallery"
              aria-label={isEn ? `${label} from gallery` : `${label}, गैलरी से`}
              onChange={(e) => {
                void pick(slot, Array.from(e.target.files ?? []));
                e.target.value = '';
              }}
            />
            <input
              ref={(el) => {
                camera.current[slot] = el;
              }}
              type="file"
              accept="image/*"
              capture={slot === 'face' ? 'user' : 'environment'}
              className="hidden"
              data-source="camera"
              aria-label={isEn ? `${label} from camera` : `${label}, कैमरे से`}
              onChange={(e) => {
                void pick(slot, Array.from(e.target.files ?? []));
                e.target.value = '';
              }}
            />
            <input
              ref={(el) => {
                videoCamera.current[slot] = el;
              }}
              type="file"
              accept="video/*"
              capture={slot === 'face' ? 'user' : 'environment'}
              className="hidden"
              data-source="video"
              aria-label={isEn ? `${label}, video` : `${label}, वीडियो`}
              onChange={(e) => {
                void pick(slot, Array.from(e.target.files ?? []));
                e.target.value = '';
              }}
            />
            {/* प्रोसेसिंग पट्टी: जब फ़ोटो या वीडियो की जाँच चल रही हो */}
            {working && (() => {
              const kind = slotKind(slot);
              const rLabel = READING_LABEL[kind];
              const pct = progress && progress.total > 0 ? Math.min(100, Math.round((progress.current / progress.total) * 100)) : null;
              const headline = readingVideo
                ? isEn
                  ? `Processing video for ${rLabel.en}…`
                  : `${rLabel.hi} के लिए वीडियो प्रोसेस हो रहा है…`
                : isEn
                  ? `Processing image for ${rLabel.en}…`
                  : `${rLabel.hi} के लिए फ़ोटो प्रोसेस हो रही है…`;
              const detail = readingVideo
                ? progress?.phase === 'extracting-video'
                  ? isEn
                    ? `Extracting clearest frames (${progress.current}/${progress.total}) · stays on this device`
                    : formatDigits(`वीडियो से सबसे साफ़ फ़्रेम निकाले जा रहे हैं (${progress.current}/${progress.total}) · इसी डिवाइस पर`, numeralStyle)
                  : progress?.phase === 'analyzing-image'
                    ? isEn
                      ? `${VIDEO_ENGINE_NAME.en}: checking frame ${progress.current} of ${progress.total}…`
                      : formatDigits(`${VIDEO_ENGINE_NAME.hi}: फ़्रेम ${progress.current}/${progress.total} जाँच रहे हैं…`, numeralStyle)
                    : isEn
                      ? `${VIDEO_ENGINE_NAME.en} is checking the video… (may take up to a minute)`
                      : `${VIDEO_ENGINE_NAME.hi} वीडियो जाँच रहा है… (एक मिनट तक लग सकता है)`
                : progress && progress.total > 1
                  ? isEn
                    ? `Checking image ${progress.current} of ${progress.total} on this device…`
                    : formatDigits(`फ़ोटो ${progress.current}/${progress.total} की जाँच इसी डिवाइस पर हो रही है…`, numeralStyle)
                  : isEn
                    ? 'Checking image clarity and reading features on this device…'
                    : 'फ़ोटो की स्पष्टता और लक्षण इसी डिवाइस पर जाँचे जा रहे हैं…';
              return (
                <div
                  role="status"
                  aria-live="polite"
                  data-photo-bar="processing"
                  className="flex items-start gap-2.5 rounded-lg border-l-4 border-amber-600 bg-amber-50 dark:border-amber-400 dark:bg-amber-950/50 px-3 py-2.5 text-sm leading-relaxed text-amber-950 dark:text-amber-100"
                >
                  <Loader2 className="w-5 h-5 mt-0.5 shrink-0 animate-spin text-amber-700 dark:text-amber-300" aria-hidden="true" />
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <p className="font-semibold">{headline}</p>
                    <p className="text-xs opacity-90">{detail}</p>
                    {pct !== null && progress && progress.total > 1 && (
                      <div className="w-full h-1.5 rounded-full bg-amber-900/15 dark:bg-amber-100/15 overflow-hidden mt-0.5">
                        <div
                          className="h-full bg-amber-600 dark:bg-amber-400 transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
            {/* लाल पट्टी: अभी क्या बाकी है। हरी पट्टी: सब मिल गया। */}
            {!working && (problem[slot] || (shown && !check.complete)) && (
              <div role="alert" data-photo-bar="red" className="flex items-start gap-2 rounded-lg border-l-4 border-red-700 bg-red-100 dark:border-red-400 dark:bg-red-950 px-3 py-2.5 text-sm leading-relaxed text-red-900 dark:text-red-100">
                <CircleAlert className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  {problem[slot] && <p>{problem[slot]}</p>}
                  {shown && !check.complete && (
                    <p>
                      <strong>{isEn ? 'Not complete yet, please give more photos. ' : 'अभी पूरा नहीं हुआ, और फ़ोटो दें। '}</strong>
                      {old ? (isEn ? 'This is an older photo, so new ones are needed.' : 'यह पुरानी फ़ोटो है, इसलिए नई फ़ोटो चाहिए।') : ask}
                    </p>
                  )}
                </div>
              </div>
            )}
            {!working && shown && check.complete && (
              <div role="status" data-photo-bar="green" className="flex items-start gap-2 rounded-lg border-l-4 border-green-700 bg-green-100 dark:border-green-400 dark:bg-green-950 px-3 py-2.5 text-sm leading-relaxed text-green-900 dark:text-green-100">
                <CircleCheck className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                  <strong>{isEn ? 'All the information has been found.' : 'पूरी जानकारी मिल गई है।'}</strong>
                  {isEn ? ' No more photos needed.' : ' और फ़ोटो की ज़रूरत नहीं।'}
                  {!savesNow && pending[slot] ? (isEn ? ' Press save.' : ' अब सेव दबाएँ।') : ''}
                </p>
              </div>
            )}
            {choosing === slot && !working ? (
              <div data-camera-choice className="flex flex-col gap-2">
                <p className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <strong>{isEn ? 'Video of about 10 seconds (20 at most): ' : 'वीडियो क़रीब 10 सेकंड का (20 से ज़्यादा नहीं): '}</strong>
                  {VIDEO_TIP[slotKind(slot)][isEn ? 1 : 0]}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => openCamera(slot, 'photo')} className={button}>
                    <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {isEn ? 'Take photo' : 'फ़ोटो खींचें'}
                  </button>
                  <button type="button" onClick={() => openCamera(slot, 'video')} className={button}>
                    <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {isEn ? 'Make video' : 'वीडियो बनाएँ'}
                  </button>
                  <button type="button" onClick={() => setChoosing(null)} aria-label={isEn ? 'Go back' : 'वापस'} className="w-11 min-h-[44px] shrink-0 inline-flex items-center justify-center rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <button type="button" disabled={busy !== null} onClick={() => setChoosing(slot)} className={button}>
                  <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {isEn ? 'Use camera' : 'कैमरे से लें'}
                </button>
                <button type="button" disabled={busy !== null} onClick={() => gallery.current[slot]?.click()} className={button}>
                  <Images className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {isEn ? 'From gallery' : 'गैलरी से चुनें'}
                </button>
              </div>
            )}
          </div>
        );
      })}
      {webcam &&
        createPortal(
          <CameraDialog
            isEn={isEn}
            mode={webcam.mode}
            tip={
              webcam.mode === 'video'
                ? `${isEn ? '10 seconds. ' : '10 सेकंड का वीडियो। '}${VIDEO_TIP[slotKind(webcam.slot)][isEn ? 1 : 0]}`
                : completenessOf(webcam.slot, current(webcam.slot)?.result)[isEn ? 'askEn' : 'askHi'] ?? ROWS[webcam.slot][isEn ? 'tipEn' : 'tipHi']
            }
            onFiles={(files) => void pick(webcam.slot, files)}
            onClose={() => setWebcam(null)}
          />,
          document.body
        )}
    </fieldset>
  );
};
