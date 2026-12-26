import { isHidden } from '../../data/unverifiedFeatures';
import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { formatDigits } from '../../lib/numeralUtils';
import { useUserProfile } from '../../context/UserProfileContext';
import { SampleChartNotice } from './ReverseChartCard';
import { useCombinedVerdict } from './useCombinedVerdict';

/** सवाल, पत्ते, सपने वाले पेजों पर भी वही कुंडली का हाल दिखे जो बाकी जगह दिखता है। */
export const KundaliLinkStrip: React.FC = () => {
  const { profile } = useUserProfile();
  if (profile.isDefault) return <SampleChartNotice />;
  return isHidden('all-shastra') ? null : <LinkBody />;
};

const LinkBody: React.FC = () => {
  const { languageMode, numeralStyle } = useAppSettings();
  const v = useCombinedVerdict();
  const isEn = languageMode === 'en';
  const fmt = (s: string) => formatDigits(s, numeralStyle);
  return (
    <p
      role="note"
      data-kundali-link={v.score}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low px-4 py-3 text-[13px] leading-relaxed text-light-on-surface dark:text-dark-on-surface"
    >
      <strong className="font-semibold">{isEn ? 'Your kundali now: ' : 'आपकी कुंडली का अभी का हाल: '}</strong>
      {fmt(
        isEn
          ? `${v.score}/100. Strongest: ${v.best.titleEn}. Needs care: ${v.weakest.titleEn}. Read this page together with it.`
          : `100 में ${v.score}। सबसे मज़बूत ‘${v.best.titleHi}’, ध्यान चाहिए ‘${v.weakest.titleHi}’ को। इस पेज का जवाब इसके साथ मिलाकर पढ़ें।`
      )}
    </p>
  );
};
