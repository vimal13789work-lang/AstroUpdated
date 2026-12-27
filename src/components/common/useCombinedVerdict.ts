import { useEffect, useMemo, useState } from 'react';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { buildCombinedVerdict, type CombinedVerdict } from '../../lib/combinedVerdict';
import { SHASTRA_CALIBRATION_EVENT } from '../../lib/shastraCalibration';

/** चुनी हुई कुंडली और तारीख का मिला-जुला नतीजा; हर स्क्रीन यही लेती है। */
export function useCombinedVerdict(): CombinedVerdict {
  const { kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, selectedDate, profile } = useUserProfile();
  const timeTrust = profile.isDefault ? null : profile.timeTrust;
  const bodyScans = useBodyScans();
  const [calibrationRev, setCalibrationRev] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onChanged = () => setCalibrationRev((r) => r + 1);
    window.addEventListener(SHASTRA_CALIBRATION_EVENT, onChanged);
    return () => window.removeEventListener(SHASTRA_CALIBRATION_EVENT, onChanged);
  }, []);

  return useMemo(
    () => buildCombinedVerdict({ kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, date: selectedDate, bodyScans, timeTrust }),
    // calibrationRev intentionally invalidates memo when user records accuracy feedback
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, selectedDate, bodyScans, timeTrust, calibrationRev]
  );
}
