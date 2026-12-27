import { isHidden } from '../../data/unverifiedFeatures';
import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { useBodyScans } from '../../hooks/useBodyScans';
import { formatDigits } from '../../lib/numeralUtils';
import type { KundaliData } from '../../lib/vedicKundali';
import type { PanchangData } from '../../lib/vedicPanchang';
import type { VimshottariResult } from '../../lib/vimshottariDasha';
import type { PlainTone } from '../../lib/plainReading';
import { buildShastraReadings, type ShastraReading } from '../../lib/shastraHub';
import { SampleChartNotice } from './ReverseChartCard';
import { PlainMeaning } from './PlainMeaning';

const DOT: Record<PlainTone, string> = {
  good: 'bg-emerald-600 dark:bg-emerald-400',
  mixed: 'bg-amber-500 dark:bg-amber-400',
  care: 'bg-rose-600 dark:bg-rose-400',
};

const GROUPS: { hi: string; en: string; has: (r: ShastraReading) => boolean }[] = [
  { hi: 'कुल अंक में गिने गए', en: 'Counted in the total', has: (r) => r.counted },
  { hi: 'फ़ोटो देने पर गिने जाएँगे', en: 'Counted once you add a photo', has: (r) => r.basis === 'photo' && !r.counted },
  { hi: 'कुंडली से जुड़े, पर अंक में नहीं', en: 'Linked to the chart, not in the total', has: (r) => !r.counted && r.basis !== 'photo' },
];
/** मिला-जुला अंक छिपा हो तो "गिने गए" वाला बँटवारा बेमतलब है */
const SHOWN_GROUPS = isHidden('all-shastra') ? [{ hi: 'हर शास्त्र का अपना नतीजा', en: 'Each shastra’s own result', has: () => true }] : GROUPS;

/** ऐप के अंदर ही दूसरे पेज पर जाएँ (पेज दोबारा लोड किए बिना) */
function openPath(path: string): void {
  window.history.pushState(null, '', path + window.location.search);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
}

interface Props {
  panchang: PanchangData;
  nowMinutes: number;
  date: Date;
  transitKundali: KundaliData;
  dasha: VimshottariResult;
}

export const ShastraHubCard: React.FC<Props> = ({ panchang, nowMinutes, date, transitKundali, dasha }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { kundali, ashtakavargaReport, doshReport, yogasReport, selectedPartnerProfile } = useUserProfile();
  const bodyScans = useBodyScans();
  const isEn = languageMode === 'en';
  const fmt = (v: string) => formatDigits(v, numeralStyle);
  const readings = useMemo(
    () => buildShastraReadings({ kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, date, bodyScans, panchang, nowMinutes, partner: selectedPartnerProfile }),
    [kundali, transitKundali, ashtakavargaReport, doshReport, yogasReport, dasha, date, bodyScans, panchang, nowMinutes, selectedPartnerProfile]
  );

  return (
    <section
      data-shastra-hub={readings.length}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4"
    >
      <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
        {isEn ? `All ${readings.length} shastras, from one kundali` : fmt(`सभी ${readings.length} शास्त्र, एक ही कुंडली से`)}
      </h3>
      <SampleChartNotice />
      {SHOWN_GROUPS.map((g) => {
        const list = readings.filter(g.has);
        if (!list.length) return null;
        return (
          <details key={g.en} open={g.en === SHOWN_GROUPS[0].en} className="flex flex-col">
            <summary className="min-h-[44px] flex items-center justify-between gap-3 cursor-pointer text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
              <span>{isEn ? g.en : g.hi}</span>
              <span className="tabular-nums">{fmt(String(list.length))}</span>
            </summary>
            <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-6 items-start">
              {list.map((r) => (
                <details key={r.id} data-shastra={r.id} className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <summary className="min-h-[44px] py-2 flex items-center gap-2.5 cursor-pointer text-sm text-light-on-surface dark:text-dark-on-surface">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${DOT[r.plain.tone]}`} aria-hidden="true" />
                    <span className="flex-1 min-w-0">
                      <strong className="font-semibold">{isEn ? r.nameEn : r.nameHi}</strong>
                      <span className="block text-xs leading-snug text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {fmt(isEn ? r.technicalEn : r.technicalHi)}
                      </span>
                    </span>
                  </summary>
                  <div className="pb-3 flex flex-col gap-1">
                    <PlainMeaning reading={r.plain} />
                    <button
                      type="button"
                      onClick={() => openPath(r.path)}
                      className="self-start min-h-[44px] text-xs font-semibold underline underline-offset-4 text-light-primary dark:text-dark-primary"
                    >
                      {isEn ? `Open ${r.nameEn}` : `${r.nameHi} का पेज खोलें`}
                    </button>
                  </div>
                </details>
              ))}
            </div>
          </details>
        );
      })}
    </section>
  );
};
