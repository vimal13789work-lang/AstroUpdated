import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import type { PlanetKey } from '../../lib/vedicKundali';
import { jaiminiDifferences } from '../../lib/why';
import { TwoViews } from '../common/Why';

/** जैमिनि में जहाँ टीकाएँ अलग चलती हैं, आपकी कुंडली पर दोनों का नतीजा साथ */
export const JaiminiDifferences: React.FC<{ karakas: { code: string; planetKey: PlanetKey }[] }> = ({ karakas }) => {
  const { kundali } = useUserProfile();
  const { languageMode } = useAppSettings();
  const l = languageMode === 'en' ? 1 : 0;
  const list = useMemo(() => jaiminiDifferences(kundali, karakas), [kundali, karakas]);
  return (
    <section data-jaimini-differences className="flex flex-col gap-3 rounded-xl border border-light-outline-variant p-3.5 text-base leading-snug text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface">
      <h3 className="text-lg font-bold">{['जहाँ आचार्य अलग बोलते हैं', 'Where the teachers differ'][l]}</h3>
      {list.map((d) => (
        <div key={d.title[1]}>
          <TwoViews views={d.views} title={d.title} />
          <p className="mt-1">{d.same ? ['आपकी कुंडली में दोनों से एक ही नतीजा आता है।', 'In your chart both give the same result.'][l] : ['आपकी कुंडली में दोनों का नतीजा अलग है, इसलिए इसे पक्का न मानें।', 'In your chart the two differ, so do not take this as settled.'][l]}</p>
        </div>
      ))}
    </section>
  );
};
