import { useMemo } from 'react';
import { PanchangData } from '../lib/vedicPanchang';
import { formatTimeRangeHi } from '../lib/formatTime';

export interface TodayCautionItem {
  key: string;
  titleHi: string;
  timeRangeHi: string;
  variant: 'caution' | 'bad';
  descriptionHi: string;
}

export function useTodayCautions(panchang: PanchangData): TodayCautionItem[] {
  return useMemo(() => {
    const items: TodayCautionItem[] = [];

    // Rahu Kaal
    const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
    if (rahuKaal) {
      const range = formatTimeRangeHi(rahuKaal.startMinutes, rahuKaal.endMinutes);
      items.push({
        key: 'rahu-kaal',
        titleHi: 'राहुकाल',
        timeRangeHi: range,
        variant: 'bad',
        descriptionHi: 'इस अवधि में नए या मांगलिक कार्य वर्जित माने जाते हैं।',
      });
    }

    // Bhadra
    const bhadra = panchang.ashubhKaals.find((w) => w.id.startsWith('bhadra'));
    if (bhadra) {
      const range = formatTimeRangeHi(bhadra.startMinutes, bhadra.endMinutes);
      items.push({
        key: 'bhadra',
        titleHi: bhadra.nameHi || 'भद्रा काल',
        timeRangeHi: range,
        variant: 'caution',
        descriptionHi: bhadra.descriptionHi || 'भद्रा में शुभ कार्य टाले जाते हैं।',
      });
    }

    // Disha Shool
    if (panchang.dishaShoolHi) {
      items.push({
        key: 'disha-shool',
        titleHi: `दिशा शूल: ${panchang.dishaShoolHi}`,
        timeRangeHi: 'आज पूरे दिन',
        variant: 'caution',
        descriptionHi: panchang.dishaShoolRemedyHi
          ? `उपाय: ${panchang.dishaShoolRemedyHi}`
          : 'आज इस दिशा में यात्रा करने से बचें।',
      });
    }

    return items;
  }, [panchang]);
}
