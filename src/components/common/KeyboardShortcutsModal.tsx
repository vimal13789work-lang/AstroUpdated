import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { AppLanguageMode } from '../../lib/i18n';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  languageMode: AppLanguageMode;
}

const SHORTCUT_GROUPS: {
  titleEn: string;
  titleHi: string;
  items: { keys: string[]; descEn: string; descHi: string }[];
}[] = [
  {
    titleEn: 'Navigation & Workspaces',
    titleHi: 'नेविगेशन व कार्यक्षेत्र',
    items: [
      { keys: ['Ctrl / ⌘', 'K'], descEn: 'Open Quick Jump & Search', descHi: 'त्वरित खोज (Quick Jump) खोलें' },
      { keys: ['Alt', '1 – 7'], descEn: 'Switch main tabs (Home → Oracles)', descHi: 'मुख्य टैब बदलें (होम → भविष्य)' },
      { keys: ['Alt', 'C'], descEn: 'Open / Close AI Astrologer Chat', descHi: 'आचार्य AI चैट खोलें / बंद करें' },
      { keys: ['?'], descEn: 'Open this Shortcuts Guide', descHi: 'कीबोर्ड शॉर्टकट मार्गदर्शिका खोलें' },
    ],
  },
  {
    titleEn: 'Date, Time & Display',
    titleHi: 'तिथि, समय और दृश्य मोड',
    items: [
      { keys: ['Alt', '← / →'], descEn: 'Previous / Next Panchang Date', descHi: 'पिछली / अगली पंचांग तिथि' },
      { keys: ['Alt', 'T'], descEn: 'Return to Today & Live Clock', descHi: 'आज की तिथि व लाइव समय पर लौटें' },
      { keys: ['Alt', 'F'], descEn: 'Toggle Fullscreen Reading View', descHi: 'पूर्ण स्क्रीन मोड चालू / बंद करें' },
      { keys: ['Esc'], descEn: 'Close active modal or drawer', descHi: 'खुला मॉडेल या ड्रॉअर बंद करें' },
    ],
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
  languageMode,
}) => {
  const isEn = languageMode === 'en';

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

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
      <div className="w-full max-w-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden">
        <header className="px-5 py-3.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn ? 'Keyboard Shortcuts' : 'कीबोर्ड शॉर्टकट मार्गदर्शिका'}
            </h2>
            <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'Navigate Panchang, Kundali, and Acharya AI without lifting your hands.'
                : 'बिना माउस के पंचांग, कुंडली और आचार्य संवाद का त्वरित उपयोग करें।'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close shortcuts guide' : 'बंद करें'}
            className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="p-5 flex flex-col gap-5">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.titleEn} className="flex flex-col gap-2">
              <h3 className="font-title text-label-md font-semibold text-light-primary dark:text-dark-primary">
                {isEn ? group.titleEn : group.titleHi}
              </h3>
              <div className="divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60 border-t border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                {group.items.map((item) => (
                  <div
                    key={item.descEn}
                    className="py-2 flex items-center justify-between gap-3 text-body-xs"
                  >
                    <span className="text-light-on-surface dark:text-dark-on-surface">
                      {isEn ? item.descEn : item.descHi}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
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
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};
