import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, Circle, CircleAlert, CircleCheck, Images } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppLanguageMode } from '../../lib/i18n';
import { formatDigits } from '../../lib/numeralUtils';
import { ALL_SLOTS, checkPhotos, completenessOf, savedPhotoOf, slotKind, type CheckedPhoto, type PhotoSlot } from '../../lib/scanPhoto';
import { CameraDialog } from './CameraDialog';

/** सेव दबाने तक रुके बदलाव: नई फ़ोटो, या 'remove' = सेव फ़ोटो हटानी है */
export type PendingPhotos = Partial<Record<PhotoSlot, CheckedPhoto | 'remove'>>;

const ROWS: Record<PhotoSlot, { hi: string; en: string; tipHi: string; tipEn: string }> = {
  'palm-left': { hi: 'बाईं हथेली', en: 'Left palm', tipHi: 'खुली हथेली, उँगलियों और अंगूठे समेत, पास से। एक साथ कई फ़ोटो दे सकते हैं।', tipEn: 'Open palm with fingers and thumb, up close. You can give several photos.' },
  'palm-right': { hi: 'दाईं हथेली', en: 'Right palm', tipHi: 'खुली हथेली, उँगलियों और अंगूठे समेत, पास से। एक साथ कई फ़ोटो दे सकते हैं।', tipEn: 'Open palm with fingers and thumb, up close. You can give several photos.' },
  'thumb-left': { hi: 'बायाँ अंगूठा', en: 'Left thumb', tipHi: 'पोर की 2 फ़ोटो बहुत पास से, और एक जिसमें बीच का जोड़ दिखे।', tipEn: 'Two very close photos of the pad and one showing the middle joint.' },
  'thumb-right': { hi: 'दायाँ अंगूठा', en: 'Right thumb', tipHi: 'पोर की 2 फ़ोटो बहुत पास से, और एक जिसमें बीच का जोड़ दिखे।', tipEn: 'Two very close photos of the pad and one showing the middle joint.' },
  face: { hi: 'चेहरा', en: 'Face', tipHi: 'तीन फ़ोटो: एक सामने से, एक थोड़ा बाईं तरफ़ से, एक थोड़ा दाईं तरफ़ से।', tipEn: 'Three photos: front, a little from the left, a little from the right.' },
};
const NOT_SEEN = { palm: 'पूरी हथेली साफ़ नहीं दिखी', thumb: 'अंगूठा साफ़ नहीं दिखा', face: 'चेहरा साफ़ नहीं दिखा' };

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
  /** साफ़ फ़ोटो, पर दूसरे हाथ की लगती है: पूछकर ही लें */
  const [doubt, setDoubt] = useState<CheckedPhoto | null>(null);
  const [webcam, setWebcam] = useState<PhotoSlot | null>(null);
  const gallery = useRef<Partial<Record<PhotoSlot, HTMLInputElement | null>>>({});
  const camera = useRef<Partial<Record<PhotoSlot, HTMLInputElement | null>>>({});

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
    onBusyChange(true);
    setProblem((p) => ({ ...p, [slot]: undefined }));
    setDoubt(null);
    try {
      const checked = await checkPhotos(slot, files, kundali, languageMode, current(slot) ?? undefined);
      const left = checked.unclear + checked.skippedOther;
      if (!checked.ok) say(`इस फ़ोटो में ${NOT_SEEN[slotKind(slot)]}। अच्छी रोशनी में, पास से दूसरी फ़ोटो दें।`, `No clear ${slotKind(slot)} found in this photo. Try another, closer and in good light.`);
      else {
        if (left > 0)
          say(
            `${left} फ़ोटो नहीं ली: ${checked.skippedOther ? 'दूसरे हाथ की लगी' : 'साफ़ नहीं थी'}।`,
            `${left} photo(s) left out: ${checked.skippedOther ? 'they look like the other hand' : 'not clear'}.`
          );
        if (checked.otherHand) setDoubt(checked);
        else onChange((p) => ({ ...p, [slot]: checked }));
      }
    } catch {
      say('यह फ़ोटो नहीं खुली। दूसरी फ़ोटो चुनें।', 'Could not open this photo. Try another.');
    } finally {
      setBusy(null);
      onBusyChange(false);
    }
  };

  const openCamera = (slot: PhotoSlot) => {
    // फ़ोन और टैबलेट पर उनका अपना कैमरा खुलता है; लैपटॉप पर वेबकैम
    if (window.matchMedia('(pointer: coarse)').matches) camera.current[slot]?.click();
    else setWebcam(slot);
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
              if (busy === null) void pick(slot, Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/')));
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
                {(working || !shown) && (
                  <p role="status" className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {working ? (isEn ? 'Checking the photo…' : 'फ़ोटो जाँच रहे हैं…') : isEn ? row.tipEn : row.tipHi}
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
            <input
              ref={(el) => {
                gallery.current[slot] = el;
              }}
              type="file"
              accept="image/*"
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
            <div className="flex gap-2">
              <button type="button" disabled={busy !== null} onClick={() => openCamera(slot)} className={button}>
                <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                {isEn ? 'Take photo' : 'कैमरे से खींचें'}
              </button>
              <button type="button" disabled={busy !== null} onClick={() => gallery.current[slot]?.click()} className={button}>
                <Images className="w-4 h-4 shrink-0" aria-hidden="true" />
                {isEn ? 'From gallery' : 'गैलरी से चुनें'}
              </button>
            </div>
          </div>
        );
      })}
      {webcam &&
        createPortal(
          <CameraDialog
            isEn={isEn}
            tip={(isEn ? completenessOf(webcam, current(webcam)?.result).askEn : completenessOf(webcam, current(webcam)?.result).askHi) ?? (isEn ? ROWS[webcam].tipEn : ROWS[webcam].tipHi)}
            onPhoto={(file) => void pick(webcam, [file])}
            onClose={() => setWebcam(null)}
          />,
          document.body
        )}
    </fieldset>
  );
};
