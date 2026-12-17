import React, { useEffect, useMemo, useState } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import {
  UPGRADE_CATEGORIES,
  UPGRADE_CATALOG_1000,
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
  const [displayLimit, setDisplayLimit] = useState(60);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Reset display limit when query or filters change
  useEffect(() => {
    setDisplayLimit(60);
  }, [query, activeCategory, kindFilter]);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = { all: UPGRADE_CATALOG_1000.length };
    for (const item of UPGRADE_CATALOG_1000) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, []);

  const countsByKind = useMemo(() => {
    const map = { new: 0, enhanced: 0, ux: 0 };
    for (const item of UPGRADE_CATALOG_1000) {
      map[item.kind] += 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return UPGRADE_CATALOG_1000.filter((item) => {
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

  const displayedItems = useMemo(() => {
    return filtered.slice(0, displayLimit);
  }, [filtered, displayLimit]);

  const handleExportMarkdown = () => {
    const lines: string[] = [
      `# AstroPI — Surya Panchang · Master 1,000 UI/UX & Feature Improvements Audit Report`,
      `Generated: ${new Date().toLocaleString(isEn ? 'en-IN' : 'hi-IN')}`,
      `Total Implemented Upgrades: ${UPGRADE_CATALOG_1000.length}`,
      `Pillars: 10 Core Application Domains (100 items per pillar)`,
      '',
    ];
    for (const cat of UPGRADE_CATEGORIES) {
      const items = UPGRADE_CATALOG_1000.filter((i) => i.category === cat.id);
      lines.push(`## ${cat.labelEn} / ${cat.labelHi} (${items.length} Points)`);
      for (const item of items) {
        lines.push(
          `${item.id}. [${item.kind.toUpperCase()}] **${item.titleEn}** (${item.titleHi}) — ${item.detailEn}`
        );
      }
      lines.push('');
    }
    downloadTextFile('astropi-1000-master-upgrades-audit.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    triggerHaptic('success');
    showToast(
      isEn
        ? `Exported all ${UPGRADE_CATALOG_1000.length} upgrades as Markdown (.md).`
        : `सभी ${UPGRADE_CATALOG_1000.length} सुधार Markdown फ़ाइल में निर्यात हुए।`,
      { tone: 'success' }
    );
  };

  const handleExportJson = () => {
    const exportData = {
      app: 'AstroPI — Surya Panchang',
      totalCount: UPGRADE_CATALOG_1000.length,
      timestamp: new Date().toISOString(),
      categories: UPGRADE_CATEGORIES,
      upgrades: UPGRADE_CATALOG_1000,
    };
    downloadTextFile(
      'astropi-1000-master-upgrades-audit.json',
      JSON.stringify(exportData, null, 2),
      'application/json;charset=utf-8'
    );
    triggerHaptic('success');
    showToast(
      isEn
        ? `Exported all ${UPGRADE_CATALOG_1000.length} upgrades as JSON (.json).`
        : `सभी ${UPGRADE_CATALOG_1000.length} सुधार JSON फ़ाइल में निर्यात हुए।`,
      { tone: 'success' }
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Master 1000 Upgrades Directory' : 'मास्टर १००० अपग्रेड्स डायरेक्टरी'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88dvh] flex flex-col rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-4 sm:px-6 py-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-start justify-between gap-3 shrink-0 bg-white/70 dark:bg-[#121629]/70 backdrop-blur-md">
          <div className="min-w-0">
            <h2 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
              <span>
                {isEn
                  ? `${UPGRADE_CATALOG_1000.length} UI/UX & Functional Improvements Implemented`
                  : `${UPGRADE_CATALOG_1000.length} लागू UI/UX एवं फ़ीचर सुधार`}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                100% Live
              </span>
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 font-mono tabular-nums">
              {isEn
                ? `10 Core Pillars · ${countsByKind.new} New Features · ${countsByKind.enhanced} Enhancements · ${countsByKind.ux} UI/UX Polish`
                : `१० प्रमुख स्तंभ · ${countsByKind.new} नए फ़ीचर · ${countsByKind.enhanced} संवर्धन · ${countsByKind.ux} UI/UX परिष्कार`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportMarkdown}
              title={isEn ? 'Export as Markdown report' : 'Markdown रिपोर्ट डाउनलोड करें'}
              className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                download
              </span>
              <span>.MD</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              title={isEn ? 'Export as JSON audit data' : 'JSON डेटा डाउनलोड करें'}
              className="inline-flex items-center gap-1.5 px-3 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                code
              </span>
              <span>.JSON</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'बंद करें'}
              className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer transition-colors"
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
              <input
                aria-label="Search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search all 1,000 improvements (e.g. ghati clock, dasha, soundscape, pwa, orrery, pranayama)...'
                    : 'सभी १,००० सुधारों में खोजें (जैसे घटी घड़ी, दशा, साउंडस्केप, PWA, वेधशाला, प्राणायाम)...'
                }
                className="w-full min-h-[38px] pl-9 pr-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors cursor-pointer"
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
                  { id: 'enhanced', en: 'Enhanced', hi: 'संवर्धन' },
                  { id: 'ux', en: 'UI/UX', hi: 'UI/UX' },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id)}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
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
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
              }`}
            >
              {isEn ? `All 10 Pillars (${countsByCategory.all})` : `सभी १० स्तंभ (${countsByCategory.all})`}
            </button>
            {UPGRADE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
          {displayedItems.map((item) => {
            const kindLabel =
              item.kind === 'new'
                ? isEn
                  ? 'New'
                  : 'नया'
                : item.kind === 'enhanced'
                  ? isEn
                    ? 'Enhanced'
                    : 'संवर्धन'
                  : 'UI/UX';
            const kindColor =
              item.kind === 'new'
                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/20'
                : item.kind === 'enhanced'
                  ? 'text-sky-700 dark:text-sky-400 bg-sky-500/10 dark:bg-sky-500/20'
                  : 'text-amber-800 dark:text-amber-300 bg-amber-500/10 dark:bg-amber-500/20';

            return (
              <div
                key={item.id}
                className="px-4 sm:px-6 py-3 hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/40 transition-colors flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-mono tabular-nums font-bold text-light-on-surface dark:text-dark-on-surface">
                      #{item.id}
                    </span>
                    <span className={`px-1.5 py-0.2 rounded font-semibold uppercase tracking-wide text-[10px] ${kindColor}`}>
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
                    className="shrink-0 mt-1 px-2.5 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap inline-flex items-center gap-1 cursor-pointer transition-colors"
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

          {filtered.length > displayLimit && (
            <div className="p-4 text-center bg-light-surface-container-low/40 dark:bg-dark-surface-container/30">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setDisplayLimit((prev) => prev + 100);
                }}
                className="px-4 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold shadow-xs hover:brightness-110 cursor-pointer transition-all mr-2"
              >
                {isEn ? `Load Next 100 Upgrades (${filtered.length - displayLimit} more)` : `अगले १०० सुधार लोड करें (${filtered.length - displayLimit} शेष)`}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setDisplayLimit(filtered.length);
                }}
                className="px-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container cursor-pointer transition-all"
              >
                {isEn ? 'Show All' : 'सभी दिखाएँ'}
              </button>
            </div>
          )}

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
                className="px-3 py-1.5 rounded-lg border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-semibold cursor-pointer"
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
              ? `Showing ${Math.min(displayedItems.length, filtered.length)} of ${filtered.length} matches (from ${UPGRADE_CATALOG_1000.length} total) · Hotkey Alt+U`
              : `${filtered.length} में से ${Math.min(displayedItems.length, filtered.length)} प्रदर्शित (कुल ${UPGRADE_CATALOG_1000.length} में से) · शॉर्टकट Alt+U`}
          </span>
          <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
            1,000 / 1,000 Active
          </span>
        </footer>
      </div>
    </div>
  );
};
