import React, { useRef, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import type { AppLanguageMode } from '../../lib/i18n';
import { checkBodyPhoto, savedPhotoOf, type BodyPhotoKind, type CheckedPhoto } from '../../lib/scanPhoto';

/** सेव दबाने तक रुके बदलाव: नई फ़ोटो, या 'remove' = सेव फ़ोटो हटानी है */
export type PendingPhotos = Partial<Record<BodyPhotoKind, CheckedPhoto | 'remove'>>;

const ROWS: { kind: BodyPhotoKind; hi: string; en: string; tipHi: string; tipEn: string }[] = [
  { kind: 'palm', hi: 'हस्तरेखा के लिए हथेली की फ़ोटो', en: 'Palm photo for palmistry', tipHi: 'पूरी खुली हथेली, उँगलियों समेत, अच्छी रोशनी में', tipEn: 'Whole open palm with fingers, in good light' },
  { kind: 'thumb', hi: 'अंगूठा शास्त्र के लिए अंगूठे की फ़ोटो', en: 'Thumb photo for Angootha Shastra', tipHi: 'अंगूठे का पोर पास से', tipEn: 'Close-up of the thumb pad' },
  { kind: 'face', hi: 'सामुद्रिक शास्त्र के लिए चेहरे की फ़ोटो', en: 'Face photo for Samudrika Shastra', tipHi: 'सीधे कैमरे की तरफ़ देखकर', tipEn: 'Look straight at the camera' },
];

interface Props {
  languageMode: AppLanguageMode;
  /** संपादन में: इस व्यक्ति की सेव फ़ोटो भी दिखाएँ */
  profileId?: string;
  pending: PendingPhotos;
  onChange: React.Dispatch<React.SetStateAction<PendingPhotos>>;
  onBusyChange: (busy: boolean) => void;
}

export const BodyPhotoPicker: React.FC<Props> = ({ languageMode, profileId, pending, onChange, onBusyChange }) => {
  const isEn = languageMode === 'en';
  const { kundali } = useUserProfile();
  const [busy, setBusy] = useState<BodyPhotoKind | null>(null);
  const [problem, setProblem] = useState<Partial<Record<BodyPhotoKind, string>>>({});
  const inputs = useRef<Partial<Record<BodyPhotoKind, HTMLInputElement | null>>>({});

  const pick = async (kind: BodyPhotoKind, file?: File) => {
    if (!file) return;
    setBusy(kind);
    onBusyChange(true);
    setProblem((p) => ({ ...p, [kind]: undefined }));
    try {
      const checked = await checkBodyPhoto(kind, file, kundali, languageMode);
      if (checked.ok) onChange((p) => ({ ...p, [kind]: checked }));
      else
        setProblem((p) => ({
          ...p,
          [kind]: isEn
            ? `No clear ${kind} found in this photo. Try another in good light.`
            : `इस फ़ोटो में ${{ palm: 'पूरी हथेली साफ़ नहीं दिखी', thumb: 'अंगूठा साफ़ नहीं दिखा', face: 'चेहरा साफ़ नहीं दिखा' }[kind]}। अच्छी रोशनी में दूसरी फ़ोटो दें।`,
        }));
    } catch {
      setProblem((p) => ({ ...p, [kind]: isEn ? 'Could not open this photo. Try another.' : 'यह फ़ोटो नहीं खुली। दूसरी फ़ोटो चुनें।' }));
    } finally {
      setBusy(null);
      onBusyChange(false);
    }
  };

  return (
    <fieldset className="flex flex-col gap-2 pt-1">
      <legend className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant pb-1.5">
        {isEn ? 'Photos (optional). They stay on this device.' : 'फ़ोटो (ज़रूरी नहीं)। ये इसी डिवाइस में रहती हैं।'}
      </legend>
      {ROWS.map((row) => {
        const mine = pending[row.kind];
        const saved = profileId && mine !== 'remove' ? savedPhotoOf(row.kind, profileId) : null;
        const shown = mine && mine !== 'remove' ? { thumbnail: mine.thumbnail } : saved;
        const working = busy === row.kind;
        return (
          <div
            key={row.kind}
            data-photo-row={row.kind}
            data-photo-state={working ? 'busy' : shown ? 'added' : 'empty'}
            className="flex items-center gap-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-2.5"
          >
            {shown?.thumbnail && <img src={shown.thumbnail} alt="" className="w-11 h-11 rounded-md object-cover shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className="text-body-sm font-medium leading-snug text-light-on-surface dark:text-dark-on-surface">{isEn ? row.en : row.hi}</p>
              <p
                role="status"
                className={`text-xs leading-snug ${problem[row.kind] ? 'text-light-error dark:text-dark-error' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'}`}
              >
                {working
                  ? isEn ? 'Checking the photo…' : 'फ़ोटो जाँच रहे हैं…'
                  : problem[row.kind] ??
                    (shown
                      ? mine
                        ? isEn ? 'Ready. It is saved with the kundali.' : 'फ़ोटो ठीक है। कुंडली के साथ सेव होगी।'
                        : isEn ? 'Saved' : 'सेव है'
                      : isEn ? row.tipEn : row.tipHi)}
              </p>
            </div>
            <input
              ref={(el) => {
                inputs.current[row.kind] = el;
              }}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label={isEn ? row.en : row.hi}
              onChange={(e) => {
                void pick(row.kind, e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <div className="flex flex-col items-end shrink-0">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => inputs.current[row.kind]?.click()}
                className="min-h-[44px] px-2 text-xs font-semibold whitespace-nowrap text-light-primary dark:text-dark-primary disabled:opacity-50"
              >
                {shown ? (isEn ? 'Change' : 'बदलें') : isEn ? 'Add photo' : 'फ़ोटो जोड़ें'}
              </button>
              {shown && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => onChange((p) => ({ ...p, [row.kind]: profileId ? 'remove' : undefined }))}
                  className="min-h-[36px] px-2 text-xs whitespace-nowrap text-light-error dark:text-dark-error disabled:opacity-50"
                >
                  {isEn ? 'Remove' : 'हटाएँ'}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </fieldset>
  );
};
