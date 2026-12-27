import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { SampleChartNotice } from './ReverseChartCard';
import type { BodyPhotoKind } from '../../lib/scanPhoto';

const PART: Record<BodyPhotoKind, readonly [string, string]> = {
  palm: ['हथेली', 'palm'],
  thumb: ['अंगूठे', 'thumb'],
  face: ['चेहरे', 'face'],
};

/** फ़ोटो न हो तो सबसे ऊपर साफ़ लिखें कि नतीजा कुंडली से बना है। */
export const ChartOnlyNotice: React.FC<{ kind: BodyPhotoKind }> = ({ kind }) => {
  const { languageMode } = useAppSettings();
  const { profile } = useUserProfile();
  const scans = useBodyScans();
  const isEn = languageMode === 'en';
  if (kind === 'face' ? scans.face?.facial.faceDetected : scans[kind]) return null;
  if (scans.partial?.[kind])
    return (
      <p
        role="note"
        data-photo-partial={kind}
        className="rounded-md border border-amber-600/50 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100"
      >
        {isEn
          ? `The ${PART[kind][1]} photos are not complete yet, so they are not counted. ${profile.isDefault ? 'The result below is a sample.' : 'The result below is from the kundali.'}`
          : `${PART[kind][0]} की फ़ोटो अभी पूरी नहीं हुईं, इसलिए उनसे नतीजा नहीं बनाया। नीचे का नतीजा ${profile.isDefault ? 'नमूने की कुंडली का है' : 'कुंडली से है'}।`}
      </p>
    );
  if (profile.isDefault) return <SampleChartNotice />;
  return (
    <p
      role="note"
      data-chart-only={kind}
      className="rounded-md border border-amber-600/50 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100"
    >
      {isEn
        ? `No ${PART[kind][1]} photo has been given${profile.name ? ` for ${profile.name}` : ''}. This result is generated from the kundali analysis.`
        : `${profile.name ? `${profile.name} ${kind === 'palm' ? 'की' : 'के'} ` : ''}${PART[kind][0]} की फ़ोटो नहीं दी गई है। यह नतीजा कुंडली के विश्लेषण से बनाया गया है।`}
    </p>
  );
};
