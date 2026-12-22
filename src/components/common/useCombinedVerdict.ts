import { useMemo } from 'react';
import { useBodyScans, useUserProfile } from '../../context/UserProfileContext';
import { buildCombinedVerdict, type CombinedVerdict } from '../../lib/combinedVerdict';

/** चुनी हुई कुंडली और तारीख का मिला-जुला नतीजा; हर स्क्रीन यही लेती है। */
export function useCombinedVerdict(): CombinedVerdict {
  const { kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, selectedDate } = useUserProfile();
  const bodyScans = useBodyScans();
  return useMemo(
    () => buildCombinedVerdict({ kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, date: selectedDate, bodyScans }),
    [kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, selectedDate, bodyScans]
  );
}
