import React from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import { RecentViewItem } from '../../lib/uxEnhancements';
import { WorkspaceTabId } from '../../types/navigation';

interface WorkspaceBreadcrumbsBarProps {
  sectionLabel: string;
  subLabel: string;
  activeTab: WorkspaceTabId;
  activeProfileName?: string;
  recentViews: RecentViewItem[];
  languageMode: AppLanguageMode;
  onGoHome: () => void;
  onJumpRecent: (item: RecentViewItem) => void;
  onOpenUpgrades: () => void;
}

export const WorkspaceBreadcrumbsBar: React.FC<WorkspaceBreadcrumbsBarProps> = ({
  sectionLabel,
  subLabel,
  activeTab,
  activeProfileName,
  recentViews,
  languageMode,
  onGoHome,
  onJumpRecent,
  onOpenUpgrades,
}) => {
  const isEn = languageMode === 'en';
  if (activeTab === 'home' || activeTab === 'observatory') return null;

  const otherRecents = recentViews.filter((r) => r.tab !== activeTab).slice(0, 3);

  return (
    <div className="mb-4 pb-2.5 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
      <nav
        aria-label={isEn ? 'Breadcrumb' : 'मार्गदर्शक पथ'}
        className="flex items-center gap-1.5 min-w-0 text-light-on-surface-variant dark:text-dark-on-surface-variant"
      >
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1 hover:text-light-primary dark:hover:text-dark-primary font-medium whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            home
          </span>
          <span>{isEn ? 'Home' : 'होम'}</span>
        </button>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap shrink-0">
          {sectionLabel}
        </span>
        {subLabel && subLabel !== sectionLabel && (
          <>
            <span aria-hidden="true">·</span>
            <span className="truncate text-light-primary dark:text-dark-primary font-medium">
              {subLabel}
            </span>
          </>
        )}
        {activeProfileName && (
          <>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline truncate text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {activeProfileName}
            </span>
          </>
        )}
      </nav>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        {otherRecents.length > 0 && (
          <div className="hidden md:flex items-center gap-1.5 text-[11px]">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
              {isEn ? 'Recent:' : 'हाल ही में:'}
            </span>
            {otherRecents.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onJumpRecent(item)}
                className="px-2 py-0.5 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/70 dark:bg-dark-surface-container/60 text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? item.labelEn : item.labelHi}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onOpenUpgrades}
          className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
          title={isEn ? 'Browse all 264 implemented upgrades (Alt+U)' : 'सभी २६४ लागू सुधार देखें (Alt+U)'}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>{isEn ? '264 Upgrades' : '२६४ सुधार'}</span>
        </button>
      </div>
    </div>
  );
};
