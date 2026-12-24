import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { timeEffect } from '../../lib/birthTimeTrust';

/** जन्म समय कच्चा हो तो बारीक गणना वाले पेज पर साफ़ लिखें कि यह बदल सकता है */
export const BirthTimeNotice: React.FC = () => {
  const { languageMode } = useAppSettings();
  const { profile, kundali } = useUserProfile();
  const effect = timeEffect(kundali, profile.isDefault ? null : profile.timeTrust);
  if (!effect.noteHi) return null;
  return (
    <p role="note" data-birth-time-notice className="rounded-md border border-amber-600/50 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100">
      {languageMode === 'en' ? effect.noteEn : effect.noteHi}
    </p>
  );
};
