import { useEffect, useMemo, useState } from 'react';
import { useUserProfile } from '../context/UserProfileContext';
import { loadBodyScans, type BodyScans } from '../lib/bodyScans';
import { BODY_SCANS_CHANGED_EVENT } from '../lib/scanOwner';

/** चुने हुए व्यक्ति के हथेली, अंगूठे और चेहरे के स्कैन; नया स्कैन होते ही ताज़ा। */
export function useBodyScans(): BodyScans {
  const { activeProfileId } = useUserProfile();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    window.addEventListener(BODY_SCANS_CHANGED_EVENT, bump);
    return () => window.removeEventListener(BODY_SCANS_CHANGED_EVENT, bump);
  }, []);
  return useMemo(() => {
    void version;
    return loadBodyScans(activeProfileId);
  }, [activeProfileId, version]);
}
