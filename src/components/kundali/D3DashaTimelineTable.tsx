import React from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';

interface D3DashaTimelineTableProps {
  languageMode: AppLanguageMode;
}

export const D3DashaTimelineTable: React.FC<D3DashaTimelineTableProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';

  const dashaTable = [
    { maha: 'गुरु (Jupiter)', antar: 'शनि (Saturn)', pratyantar: 'बुध (Mercury)', start: '12 Jan 2024', end: '24 Aug 2024', active: true },
    { maha: 'गुरु (Jupiter)', antar: 'शनि (Saturn)', pratyantar: 'केतु (Ketu)', start: '24 Aug 2024', end: '18 Nov 2024', active: false },
    { maha: 'गुरु (Jupiter)', antar: 'शनि (Saturn)', pratyantar: 'शुक्र (Venus)', start: '18 Nov 2024', end: '20 Apr 2025', active: false },
    { maha: 'गुरु (Jupiter)', antar: 'बुध (Mercury)', pratyantar: 'सूर्य (Sun)', start: '20 Apr 2025', end: '05 Jun 2025', active: false },
    { maha: 'गुरु (Jupiter)', antar: 'बुध (Mercury)', pratyantar: 'चन्द्र (Moon)', start: '05 Jun 2025', end: '22 Aug 2025', active: false },
  ];

  return (
    <div className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-headline font-bold text-base text-light-on-surface dark:text-dark-on-surface">
            {pickLang(languageMode, 'विंशोत्तरी दशा कालक्रम सारणी (Timeline Table)', 'Vimshottari Dasha Scrollable Timeline Table')}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {pickLang(languageMode, 'महादशा, अंतर्दशा व प्रत्यंतर्दशा की तिथिवार अनुसूची', 'Chronological schedule of Mahadasha, Antardasha & Pratyantar')}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 overscroll-x-contain">
        <table aria-label="Vimshottari Dasha periods table" className="w-full text-left text-xs font-mono tabular-nums">
          <thead className="bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <tr>
              <th scope="col" className="p-3 font-semibold">{isEn ? 'Mahadasha' : 'महादशा'}</th>
              <th scope="col" className="p-3 font-semibold">{isEn ? 'Antardasha' : 'अंतर्दशा'}</th>
              <th scope="col" className="p-3 font-semibold">{isEn ? 'Pratyantar' : 'प्रत्यंतर्दशा'}</th>
              <th scope="col" className="p-3 font-semibold">{isEn ? 'Start Date' : 'प्रारंभ तिथि'}</th>
              <th scope="col" className="p-3 font-semibold">{isEn ? 'End Date' : 'समाप्ति तिथि'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
            {dashaTable.map((row, idx) => (
              <tr
                key={idx}
                className={row.active ? 'bg-amber-500/10 font-bold text-amber-900 dark:text-amber-200' : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container/50'}
              >
                <td className="p-3">{row.maha}</td>
                <td className="p-3">{row.antar}</td>
                <td className="p-3">{row.pratyantar}</td>
                <td className="p-3">{row.start}</td>
                <td className="p-3">{row.end}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
