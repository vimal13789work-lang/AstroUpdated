import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { getPlanetNameEn } from '../../lib/dashaTransitionEngine';
import type { PanchangData } from '../../lib/vedicPanchang';
import { AstrologerChatPanel } from '../common/AstrologerChatAssistant';

interface AcharyaQaViewProps {
  panchang: PanchangData;
}

export const AcharyaQaView: React.FC<AcharyaQaViewProps> = ({ panchang }) => {
  const { languageMode } = useAppSettings();
  const { kundali, dasha, ashtakavargaReport, yogasReport } = useUserProfile();
  const isEn = languageMode === 'en';

  const mahaName = isEn
    ? getPlanetNameEn(dasha.activeMahadasha.planet.key)
    : dasha.activeMahadasha.planet.nameHi;
  const antarName = isEn
    ? getPlanetNameEn(dasha.activeAntardasha.planet.key)
    : dasha.activeAntardasha.planet.nameHi;
  const pratName = isEn
    ? getPlanetNameEn(dasha.activePratyantardasha.planet.key)
    : dasha.activePratyantardasha.planet.nameHi;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <section className="flex flex-col gap-gutter-xs">
        <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
          {isEn
            ? 'Live Conversational Jyotish Counseling · Hindi & English'
            : 'व्यक्तिगत वैदिक ज्योतिष संवाद · हिन्दी एवं अंग्रेज़ी'}
        </span>
        <h1 className="font-headline text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          {isEn ? 'AI Astrologer Consultation' : 'आचार्य ज्योतिष संवाद एवं परामर्श'}
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
          {isEn
            ? `Grounded in ${kundali.name.trim() || 'your'} ${kundali.lagnaRashiNameHi} Lagna, ${kundali.avakahada.janmaRashiHi} Moon, active ${mahaName}/${antarName}/${pratName} Dasha, ${yogasReport.activeAuspicious.length} active Yogas, and ${ashtakavargaReport.totalSavBindus}-Bindu Ashtakavarga.`
            : `यह संवाद आपकी वास्तविक जन्म कुंडली (${kundali.lagnaRashiNameHi} लग्न, ${kundali.avakahada.janmaRashiHi} राशि), वर्तमान ${mahaName}/${antarName}/${pratName} दशा, ${yogasReport.activeAuspicious.length} सक्रिय योग और ${ashtakavargaReport.totalSavBindus}-बिंदु अष्टकवर्ग पर आधारित है।`}
        </p>
      </section>

      {/* Full-Page Streaming Conversational AI Astrologer */}
      <AstrologerChatPanel panchang={panchang} mode="page" />
    </div>
  );
};
