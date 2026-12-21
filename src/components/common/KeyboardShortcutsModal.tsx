import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AppLanguageMode } from '../../lib/i18n';
import { triggerHaptic } from '../../lib/uxEnhancements';

export type ShortcutActionId =
  | 'quick-jump'
  | 'chat'
  | 'today'
  | 'fullscreen'
  | 'theme'
  | 'language'
  | 'share'
  | 'glossary'
  | 'upgrades'
  | 'settings';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  languageMode: AppLanguageMode;
  onRunAction?: (action: ShortcutActionId) => void;
}

const SHORTCUT_GROUPS: {
  titleEn: string;
  titleHi: string;
  items: {
    keys: string[];
    descEn: string;
    descHi: string;
    action?: ShortcutActionId;
  }[];
}[] = [
  {
    titleEn: 'Navigation & Workspaces',
    titleHi: 'नेविगेशन व कार्यक्षेत्र',
    items: [
      { keys: ['Ctrl / ⌘', 'K'], descEn: 'Open Quick Jump & Command Palette', descHi: 'त्वरित खोज (Command Palette) खोलें', action: 'quick-jump' },
      { keys: ['Alt', '1 – 8'], descEn: 'Switch main tabs (Home → 3D Vedshala → Settings)', descHi: 'मुख्य टैब बदलें (होम → ३D वेधशाला → सेटिंग्स)' },
      { keys: ['Alt', '8'], descEn: 'Jump directly to Settings', descHi: 'सीधे सेटिंग्स अनुभाग खोलें', action: 'settings' },
      { keys: ['Alt', 'C'], descEn: 'Open / Close AI Astrologer Chat', descHi: 'आचार्य AI चैट खोलें / बंद करें', action: 'chat' },
      { keys: ['Alt', 'U'], descEn: 'Open 1,000 Upgrades Explorer', descHi: '१,००० लागू सुधार एक्सप्लोरर खोलें', action: 'upgrades' },
      { keys: ['?'], descEn: 'Open this Shortcuts Guide', descHi: 'कीबोर्ड शॉर्टकट मार्गदर्शिका खोलें' },
    ],
  },
  {
    titleEn: 'Date, Time & Tools',
    titleHi: 'तिथि, समय व प्रमुख उपकरण',
    items: [
      { keys: ['Alt', '← / →'], descEn: 'Previous / Next Panchang Date (±1 day)', descHi: 'पिछली / अगली पंचांग तिथि (±१ दिन)' },
      { keys: ['Alt', 'Shift', '← / →'], descEn: 'Jump ±7 Days (Weekly Step)', descHi: '±७ दिन (साप्ताहिक तिथि छलांग)' },
      { keys: ['Alt', 'T'], descEn: 'Return to Today & Live Clock', descHi: 'आज की तिथि व लाइव समय पर लौटें', action: 'today' },
      { keys: ['Alt', 'S'], descEn: 'Open Visual Share Card Studio', descHi: 'विजुअल शेयर कार्ड स्टूडियो खोलें', action: 'share' },
      { keys: ['Alt', 'G'], descEn: 'Open Vedic Jyotish Glossary', descHi: 'वैदिक ज्योतिष शब्दकोश खोलें', action: 'glossary' },
    ],
  },
  {
    titleEn: 'Display, Theme & Audio',
    titleHi: 'थीम, भाषा, स्क्रीन व ध्वनि',
    items: [
      { keys: ['Alt', 'D'], descEn: 'Toggle Surya Utsav Light / Nakshatra Deep Dark', descHi: 'सूर्य उत्सव / नक्षत्र दीप थीम बदलें', action: 'theme' },
      { keys: ['Alt', 'L'], descEn: 'Cycle Language (Hindi / Hinglish / En)', descHi: 'भाषा बदलें (हिन्दी / हिंग्लिश / En)', action: 'language' },
      { keys: ['Alt', 'F'], descEn: 'Toggle Fullscreen Reading View', descHi: 'पूर्ण स्क्रीन मोड चालू / बंद करें', action: 'fullscreen' },
      { keys: ['Esc'], descEn: 'Close active modal or drawer', descHi: 'खुला मॉडेल या ड्रॉअर बंद करें' },
    ],
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
  languageMode,
  onRunAction,
}) => {
  const isEn = languageMode === 'en';
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SHORTCUT_GROUPS;
    return SHORTCUT_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          item.descEn.toLowerCase().includes(q) ||
          item.descHi.toLowerCase().includes(q) ||
          item.keys.join(' ').toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Keyboard Shortcuts' : 'कीबोर्ड शॉर्टकट'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[86dvh] flex flex-col rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden">
        <header className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Keyboard Shortcuts' : 'कीबोर्ड शॉर्टकट मार्गदर्शिका'}
            </h2>
            <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Press any shortcut or click a row to run it immediately.'
                : 'किसी भी शॉर्टकट का उपयोग करें या सीधे चलाने हेतु पंक्ति पर क्लिक करें।'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close shortcuts guide' : 'बंद करें'}
            className="p-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="px-5 py-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 shrink-0">
          <div className="relative">
            <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && query) {
                  e.stopPropagation();
                  setQuery('');
                }
              }}
              aria-label={isEn ? 'Filter keyboard shortcuts' : 'कीबोर्ड शॉर्टकट खोजें'}
              placeholder={isEn ? 'Filter shortcuts (e.g. theme, date, glossary, Alt+U)...' : 'शॉर्टकट खोजें (जैसे थीम, तिथि, शब्दकोश)...'}
              className="w-full min-h-[34px] pl-8 pr-7 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">close</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-5 flex flex-col gap-5 overflow-y-auto overscroll-contain">
          {filteredGroups.map((group) => (
            <section key={group.titleEn} className="flex flex-col gap-2">
              <h3 className="font-title text-label-md font-semibold text-light-primary dark:text-dark-primary">
                {isEn ? group.titleEn : group.titleHi}
              </h3>
              <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 border-t border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                {group.items.map((item) => {
                  const canRun = Boolean(item.action && onRunAction);
                  const rowContent = (
                    <>
                      <span className="text-light-on-surface dark:text-dark-on-surface text-left">
                        {isEn ? item.descEn : item.descHi}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {canRun && (
                          <span className="text-[10px] font-semibold text-light-primary dark:text-dark-primary opacity-80 hidden sm:inline">
                            {isEn ? 'Try' : 'चलाएँ'}
                          </span>
                        )}
                        {item.keys.map((k, kIdx) => (
                          <React.Fragment key={k}>
                            {kIdx > 0 && (
                              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                                +
                              </span>
                            )}
                            <kbd className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                              {k}
                            </kbd>
                          </React.Fragment>
                        ))}
                      </div>
                    </>
                  );

                  return canRun ? (
                    <button
                      key={item.descEn}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onClose();
                        onRunAction?.(item.action!);
                      }}
                      className="w-full py-2 px-1 -mx-1 rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container flex items-center justify-between gap-3 text-body-xs transition-colors"
                    >
                      {rowContent}
                    </button>
                  ) : (
                    <div
                      key={item.descEn}
                      className="py-2 flex items-center justify-between gap-3 text-body-xs"
                    >
                      {rowContent}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          {filteredGroups.length === 0 && (
            <p className="text-xs text-center py-6 text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? 'No shortcuts match that filter.' : 'इस खोज के अनुसार कोई शॉर्टकट नहीं मिला।'}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
