import React, { useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { removePhotosOf, type PhotoSlot } from '../../lib/scanPhoto';
import { BodyPhotoPicker } from './BodyPhotoPicker';

/** हस्तरेखा, अंगूठा और सामुद्रिक पेज पर फ़ोटो देने की जगह: देते ही सेव, और कुंडली वाले पॉपअप जैसी ही जाँच। */
export const PhotoIntake: React.FC<{ slots: PhotoSlot[] }> = ({ slots }) => {
  const { languageMode } = useAppSettings();
  const { activeProfileId } = useUserProfile();
  const [isBusy, setIsBusy] = useState(false);
  // नई फ़ोटो सेव होते ही यह हिस्सा ताज़ा हो
  useBodyScans();
  return (
    <section
      data-photo-intake
      data-processing={isBusy ? 'true' : undefined}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4"
    >
      <BodyPhotoPicker
        key={activeProfileId}
        languageMode={languageMode}
        profileId={activeProfileId}
        slots={slots}
        pending={{}}
        savesNow
        onBusyChange={setIsBusy}
        onChange={(update) => {
          for (const [slot, item] of Object.entries(update({}))) {
            if (item === 'remove') removePhotosOf(slot as PhotoSlot, activeProfileId);
            else item?.save(activeProfileId);
          }
        }}
      />
    </section>
  );
};
