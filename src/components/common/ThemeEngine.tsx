import { appNow } from '../../lib/cityTime';
import React, { useLayoutEffect, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { paint } from '../../themes/looks';
import { buildKundaliTheme, chartTones, resolveThemeVars, type KundaliTheme } from '../../lib/kundaliTheme';
import type { PlanetKey } from '../../lib/vedicKundali';

/** चुने हुए व्यक्ति की थीम; असली जन्म विवरण न हो तो null */
export function useKundaliTheme(): KundaliTheme | null {
  const { profile, kundali, dasha } = useUserProfile();
  const lord = dasha.activeMahadasha.planet.key as PlanetKey;
  return useMemo(
    () => (profile.isDefault ? null : buildKundaliTheme(kundali, lord, appNow())),
    [profile.isDefault, kundali, lord]
  );
}

/** थीम के रंग पूरी साइट पर लगाता है; खुद कुछ नहीं दिखाता */
export const ThemeEngine: React.FC = () => {
  const { autoTheme, accentPalette, isDarkMode, highContrast, goldLook, look } = useAppSettings();
  const theme = useKundaliTheme();
  const auto = autoTheme ? theme : null;

  useLayoutEffect(() => {
    const root = document.documentElement;
    const vars = resolveThemeVars({ auto, chart: theme, palette: accentPalette === 'gold' && !goldLook ? 'classic' : accentPalette, dark: isDarkMode, highContrast });
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) root.style.removeProperty(name);
    };
  }, [auto, theme, accentPalette, isDarkMode, highContrast, goldLook]);

  // स्वर्ण रात का अपना रूप, और फ़ोन की ऊपरी पट्टी भी काली
  useLayoutEffect(() => {
    if (!goldLook) return;
    const root = document.documentElement;
    const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => ({ m, old: m.content }));
    root.dataset.look = 'gold';
    for (const b of bars) b.m.content = '#0B0B0C';
    return () => {
      delete root.dataset.look;
      for (const b of bars) b.m.content = b.old;
    };
  }, [goldLook]);

  // src/themes की थीम: आकार, खाली जगह और अक्षर index.css में html[data-look="studio"] से
  useLayoutEffect(() => {
    if (!look) return;
    const root = document.documentElement;
    const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((m) => ({ m, old: m.content }));
    const marks = { look: 'studio', head: look.heading, space: look.space, box: look.box, title: look.title, button: look.button, tabs: look.tabs, frame: look.header === 'bottom' ? 'bottom' : look.menu, tone: look.light ? 'light' : 'dark' };
    Object.assign(root.dataset, marks);
    for (const b of bars) b.m.content = paint(look, theme ? chartTones(theme) : null).colors.page;
    return () => {
      for (const key of Object.keys(marks)) delete root.dataset[key];
      for (const b of bars) b.m.content = b.old;
    };
  }, [look, theme]);

  return null;
};

/** सेटिंग: कुंडली के हिसाब से ऑटोमेटिक थीम */
export const AutoThemeOption: React.FC = () => {
  const { languageMode, autoTheme, setAutoTheme } = useAppSettings();
  const theme = useKundaliTheme();
  const isEn = languageMode === 'en';
  return (
    <button
      type="button"
      data-auto-theme
      aria-pressed={autoTheme}
      onClick={() => setAutoTheme(!autoTheme)}
      className={`w-full min-h-[44px] p-3 rounded-xl border text-left flex items-start gap-3 text-foreground ${
        autoTheme ? 'border-theme-600 bg-theme-500/10' : 'border-border'
      }`}
    >
      <span className="flex -space-x-2 shrink-0 pt-0.5" aria-hidden="true">
        {theme ? (
          theme.swatches.map((c) => <span key={c} className="w-6 h-6 rounded-full border-2 border-card" style={{ backgroundColor: c }} />)
        ) : (
          <Sparkles className="w-6 h-6 text-theme-700 dark:text-theme-300" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2 text-sm font-bold">
          {isEn ? 'Automatic theme' : 'ऑटोमेटिक थीम'}
          <span className={`shrink-0 text-xs font-bold ${autoTheme ? 'text-theme-800 dark:text-theme-300' : 'text-foreground/70'}`}>
            {autoTheme ? (isEn ? 'On' : 'चालू') : isEn ? 'Off' : 'बंद'}
          </span>
        </span>
        <span className="block mt-0.5 text-xs leading-snug text-foreground/75">
          {theme
            ? isEn ? theme.reasonEn : theme.reasonHi
            : isEn
              ? 'Add birth details and the site takes the lucky colours of your chart.'
              : 'जन्म विवरण भरते ही साइट आपकी कुंडली के शुभ रंगों में आ जाएगी।'}
        </span>
      </span>
    </button>
  );
};
