export type NumeralStyle = 'western' | 'devanagari';

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function formatDigits(
  value: string | number,
  style: NumeralStyle = 'western'
): string {
  const str = String(value);
  if (style !== 'devanagari') return str;
  return str.replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)] ?? d);
}

/**
 * Unified local companion storage keys for Export/Import backup (Feature #50).
 */
export const COMPANION_STORAGE_KEYS = [
  'astropi_fav_cities_v1',
  'astropi_quickjump_recent_v1',
  'astropi_quickjump_pinned_v1',
  'astropi_kundali_notes_v1',
  'astropi_chat_pinned_insights_v1',
  'astropi_custom_upaay_v1',
  'astropi_mala_history_v1',
  'astropi_micro_journal_v1',
  'astropi_recent_views_v1',
  'astropi_pinned_tools_v1',
  'astropi_daily_sankalp_v1',
  'astropi_oracle_readings_v1',
  'astropi_recent_scriptures_v1',
  'astropi_paath_stats_v1',
  'astropi_recent_cities_v1',
  'astropi_collapsed_widgets_v1',
  'astropi_bhakti_reader_theme_v1',
  'ui.reducedMotion',
  'ui.highContrast',
  'ui.zenReading',
  'ui.numeralStyle',
  'ui.narrationStyle',
  'ui.accentPalette',
  'ui.autoTheme',
  'ui.lookMoved',
  'ui.myLooks',
  'ui.chartStyle',
  'ui.followSystemTheme',
  'ui.density',
  'ui.readingComfort',
  'ui.hapticsEnabled',
  'ui.showShortcutHints',
] as const;

export function exportCompanionPreferencesBundle(): string {
  const payload: Record<string, string | null> = {};
  for (const key of COMPANION_STORAGE_KEYS) {
    try {
      payload[key] = localStorage.getItem(key);
    } catch {
      payload[key] = null;
    }
  }
  return JSON.stringify(
    {
      schema: 'astropi_companion_bundle_v1',
      exportedAt: new Date().toISOString(),
      entries: payload,
    },
    null,
    2
  );
}

export function importCompanionPreferencesBundle(jsonText: string): {
  restoredCount: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as {
      schema?: string;
      entries?: Record<string, unknown>;
    };
    if (
      !parsed ||
      parsed.schema !== 'astropi_companion_bundle_v1' ||
      typeof parsed.entries !== 'object' ||
      parsed.entries === null
    ) {
      return { restoredCount: 0, error: 'Invalid companion backup file format.' };
    }
    const allowed = new Set<string>(COMPANION_STORAGE_KEYS);
    let restoredCount = 0;
    for (const [k, v] of Object.entries(parsed.entries)) {
      if (!allowed.has(k)) continue;
      if (typeof v === 'string' && v.length <= 200_000) {
        try {
          localStorage.setItem(k, v);
          restoredCount += 1;
        } catch {
          // Skip key if storage quota is exceeded
        }
      }
    }
    window.dispatchEvent(new CustomEvent('astropi-cloud-hydrated'));
    return { restoredCount };
  } catch {
    return { restoredCount: 0, error: 'Could not parse JSON backup file.' };
  }
}
