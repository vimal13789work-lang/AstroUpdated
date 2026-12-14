import React, { useEffect, useMemo, useState } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import {
  UPGRADE_CATEGORIES,
  UPGRADE_CATALOG_250,
  UpgradeCategoryId,
  UpgradeCatalogItem,
  UpgradeKind,
} from '../../data/upgradesCatalog250';
import { downloadTextFile, triggerHaptic } from '../../lib/uxEnhancements';
import { useToast } from '../../context/ToastContext';

interface UpgradesExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  languageMode: AppLanguageMode;
  onLaunchUpgrade: (item: UpgradeCatalogItem) => void;
}

export const UpgradesExplorerModal: React.FC<UpgradesExplorerModalProps> = ({
  isOpen,
  onClose,
  languageMode,
  onLaunchUpgrade,
}) => {
  const isEn = languageMode === 'en';
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<UpgradeCategoryId | 'all'>('all');
  const [kindFilter, setKindFilter] = useState<UpgradeKind | 'all'>('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = { all: UPGRADE_CATALOG_250.length };
    for (const item of UPGRADE_CATALOG_250) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, []);

  const countsByKind = useMemo(() => {
    const map = { new: 0, enhanced: 0, ux: 0 };
    for (const item of UPGRADE_CATALOG_250) {
      map[item.kind] += 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return UPGRADE_CATALOG_250.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        String(item.id).includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.titleHi.toLowerCase().includes(q) ||
        item.detailEn.toLowerCase().includes(q) ||
        item.detailHi.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory, kindFilter]);

  const handleExportMarkdown = () => {
    const lines: string[] = [
      `# AstroPI — Surya Panchang · ${UPGRADE_CATALOG_250.length} Implemented UX/UI & Feature Upgrades`,
      `Generated: ${new Date().toLocaleString(isEn ? 'en-IN' : 'hi-IN')}`,
      '',
    ];
    for (const cat of UPGRADE_CATEGORIES) {
      const items = UPGRADE_CATALOG_250.filter((i) => i.category === cat.id);
      lines.push(`## ${cat.labelEn} / ${cat.labelHi} (${items.length})`);
      for (const item of items) {
        lines.push(
          `${item.id}. [${item.kind.toUpperCase()}] **${item.titleEn}** (${item.titleHi}) — ${item.detailEn}`
        );
      }
      lines.push('');
    }
    downloadTextFile('astropi-264-upgrades-changelog.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    triggerHaptic('success');
    showToast(
      isEn
        ? `Exported all ${UPGRADE_CATALOG_250.length} implemented upgrades as Markdown.`
        : `सभी ${UPGRADE_CATALOG_250.length} लागू सुधार Markdown फ़ाइल में निर्यात हुए।`,
      { tone: 'success' }
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Implemented Upgrades Directory' : 'लागू अपग्रेड्स डायरेक्टरी'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88dvh] flex flex-col rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-4 sm:px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
              {isEn
                ? `${UPGRADE_CATALOG_250.length} UX/UI & Feature Upgrades Implemented`
                : `${UPGRADE_CATALOG_250.length} लागू UX/UI एवं नए फ़ीचर अपग्रेड्स`}
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 font-mono tabular-nums">
              {isEn
                ? `${countsByKind.new} New Features · ${countsByKind.enhanced} Enhancements · ${countsByKind.ux} UI/UX Refinements`
                : `${countsByKind.new} नए फ़ीचर · ${countsByKind.enhanced} संवर्धन · ${countsByKind.ux} UI/UX परिष्कार`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                download
              </span>
              <span>{isEn ? 'Export .md' : 'रिपोर्ट .md'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
            </button>
          </div>
        </header>

        {/* Search + Kind Filter */}
        <div className="px-4 sm:px-6 py-3 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/60 dark:bg-dark-surface-container/50 flex flex-col gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <span className="material-symbols-outlined text-[17px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
                search
              </span>
              <input aria-label="Search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search any of the 264 upgrades (e.g. teleprompter, pranayama, palette, .ics, sankalp)...'
                    : 'सभी २६४ सुधारों में खोजें (जैसे टेलीप्रॉम्प्टर, प्राणायाम, पैलेट, संकल्प)...'
                }
                className="w-full min-h-[38px] pl-9 pr-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant p-0.5 bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-[11px] shrink-0">
              {(
                [
                  { id: 'all', en: 'All', hi: 'सभी' },
                  { id: 'new', en: 'New', hi: 'नए' },
                  { id: 'enhanced', en: 'Enhanced', hi: 'सुधार' },
                  { id: 'ux', en: 'UI/UX', hi: 'UI/UX' },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id)}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap ${
                    kindFilter === k.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {isEn ? k.en : k.hi}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 overscroll-x-contain">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeCategory === 'all'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
              }`}
            >
              {isEn ? `All (${countsByCategory.all})` : `सभी (${countsByCategory.all})`}
            </button>
            {UPGRADE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat.id
                    ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                    : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  {cat.icon}
                </span>
                <span>
                  {isEn ? cat.labelEn : cat.labelHi} ({countsByCategory[cat.id] ?? 0})
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable List */}
        <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-light-outline-variant/60 dark:divide-dark-outline-variant/60">
          {filtered.map((item) => {
            const kindLabel =
              item.kind === 'new'
                ? isEn
                  ? 'New'
                  : 'नया'
                : item.kind === 'enhanced'
                  ? isEn
                    ? 'Enhanced'
                    : 'सुधार'
                  : 'UI/UX';
            const kindColor =
              item.kind === 'new'
                ? 'text-emerald-700 dark:text-emerald-400'
                : item.kind === 'enhanced'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-light-primary dark:text-dark-primary';

            return (
              <div
                key={item.id}
                className="px-4 sm:px-6 py-3 flex items-start justify-between gap-3 hover:bg-light-surface-container-low/70 dark:hover:bg-dark-surface-container/60 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-mono tabular-nums font-bold text-light-primary dark:text-dark-primary">
                      #{String(item.id).padStart(3, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold uppercase tracking-wide ${kindColor}`}>
                      {kindLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isEn
                        ? UPGRADE_CATEGORIES.find((c) => c.id === item.category)?.labelEn
                        : UPGRADE_CATEGORIES.find((c) => c.id === item.category)?.labelHi}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {isEn ? item.titleEn : item.titleHi}
                  </div>
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">
                    {isEn ? item.detailEn : item.detailHi}
                  </p>
                </div>
                {item.targetTab && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onLaunchUpgrade(item);
                      onClose();
                    }}
                    className="shrink-0 mt-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{isEn ? 'Open' : 'खोलें'}</span>
                    <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="px-6 py-10 text-center flex flex-col items-center gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>
                {isEn
                  ? 'No upgrades match your filter criteria.'
                  : 'आपकी खोज के अनुसार कोई अपग्रेड नहीं मिला।'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCategory('all');
                  setKindFilter('all');
                }}
                className="px-3 py-1.5 rounded-lg border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-semibold"
              >
                {isEn ? 'Reset Filters' : 'फ़िल्टर रीसेट करें'}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="px-4 sm:px-6 py-2.5 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 flex items-center justify-between gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
          <span>
            {isEn
              ? `Showing ${filtered.length} of ${UPGRADE_CATALOG_250.length} implemented changes · Shortcut Alt+U`
              : `${UPGRADE_CATALOG_250.length} में से ${filtered.length} लागू सुधार · शॉर्टकट Alt+U`}
          </span>
          <span className="font-mono tabular-nums">100% Live</span>
        </footer>
      </div>
    </div>
  );
};
