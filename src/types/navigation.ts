export type WorkspaceTabId =
  | 'home'
  | 'panchang'
  | 'kundali'
  | 'sadhana'
  | 'mann'
  | 'pooja'
  | 'jyotish'
  | 'settings';

export type KundaliSubViewId =
  | 'overview'
  | 'charts'
  | 'varshaphal-prashna'
  | 'yogas-doshas'
  | 'gochar-dasha'
  | 'life-events'
  | 'compatibility'
  | 'baby-names'
  | 'acharya-qa'
  | 'orrery'
  | 'dasha-psychology'
  | 'gemstones-remedies';

export type ChartSubModeId =
  | 'main'
  | 'varga-chalit'
  | 'south'
  | 'sky'
  | 'ashtakavarga';

export type DashboardWidgetId =
  | 'avakahada'
  | 'panchang'
  | 'sky'
  | 'ashtakavarga'
  | 'yogas'
  | 'doshas'
  | 'dasha'
  | 'remedies';

export type DashboardWidgetVisibility = Record<DashboardWidgetId, boolean>;

const STORAGE_WIDGET_VISIBILITY_KEY = 'astropi_dashboard_widgets_v1';

export const DEFAULT_DASHBOARD_WIDGET_VISIBILITY: DashboardWidgetVisibility = {
  avakahada: true,
  panchang: true,
  sky: true,
  ashtakavarga: true,
  yogas: true,
  doshas: true,
  dasha: true,
  remedies: true,
};

export function loadDashboardWidgetVisibility(): DashboardWidgetVisibility {
  try {
    const raw = localStorage.getItem(STORAGE_WIDGET_VISIBILITY_KEY);
    if (!raw) return { ...DEFAULT_DASHBOARD_WIDGET_VISIBILITY };
    const parsed = JSON.parse(raw) as Partial<DashboardWidgetVisibility>;
    return {
      ...DEFAULT_DASHBOARD_WIDGET_VISIBILITY,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_DASHBOARD_WIDGET_VISIBILITY };
  }
}

export function saveDashboardWidgetVisibility(
  vis: DashboardWidgetVisibility
): void {
  try {
    localStorage.setItem(STORAGE_WIDGET_VISIBILITY_KEY, JSON.stringify(vis));
  } catch {
    // Ignore storage quota errors
  }
}
