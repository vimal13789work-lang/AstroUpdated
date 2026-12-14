import React from 'react';
import { ChevronRight, Home, Sparkles } from 'lucide-react';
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
    <div className="mb-4 pb-2.5 border-b border-border/70 flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
      <nav
        aria-label={isEn ? 'Breadcrumb' : 'मार्गदर्शक पथ'}
        className="flex items-center gap-1.5 min-w-0 text-muted-foreground"
      >
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1 hover:text-primary font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <Home className="h-3.5 w-3.5 text-orange-500" />
          <span>{isEn ? 'Today' : 'आज'}</span>
        </button>
        <ChevronRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
        <span className="font-bold text-foreground whitespace-nowrap shrink-0">
          {sectionLabel}
        </span>
        {subLabel && subLabel !== sectionLabel && (
          <>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span className="truncate text-primary font-semibold">{subLabel}</span>
          </>
        )}
        {activeProfileName && (
          <>
            <span className="hidden sm:inline opacity-50" aria-hidden="true">·</span>
            <span className="hidden sm:inline truncate text-[11px] text-muted-foreground">
              {activeProfileName}
            </span>
          </>
        )}
      </nav>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 overscroll-x-contain">
        {otherRecents.length > 0 && (
          <div className="hidden md:flex items-center gap-1.5 text-[11px]">
            <span className="text-muted-foreground whitespace-nowrap">
              {isEn ? 'Recent:' : 'हाल ही में:'}
            </span>
            {otherRecents.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onJumpRecent(item)}
                className="px-2.5 py-1 rounded-lg border border-border bg-card hover:border-orange-400 text-foreground font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? item.labelEn : item.labelHi}
              </button>
            ))}
          </div>
        )}
        {/* "264 upgrades" developer changelog badge hidden from everyday users (still opens with Alt+U / search). */}
        <button
          type="button"
          hidden
          onClick={onOpenUpgrades}
          className="text-[11px] font-bold text-primary hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          title={isEn ? 'Browse all 264 implemented upgrades (Alt+U)' : 'सभी २६४ लागू सुधार देखें (Alt+U)'}
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>{isEn ? '264 Upgrades' : '२६४ सुधार'}</span>
        </button>
      </div>
    </div>
  );
};
