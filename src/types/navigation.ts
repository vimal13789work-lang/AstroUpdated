export type WorkspaceTabId =
  | 'home'
  | 'universe'
  | 'ask'
  | 'time'
  | 'rashi'
  | 'panchang'
  | 'kundali'
  | 'transits'
  | 'sadhana'
  | 'mann'
  | 'bhavishya'
  | 'pooja'
  | 'jyotish'
  | 'settings';

/** साधना के दस हिस्से */
export type SadhanaModeId =
  | 'library'
  | 'katha'
  | 'shastra'
  | 'prashnavali'
  | 'mala'
  | 'mantra-rituals'
  | 'yantra'
  | 'tracker'
  | 'sankalp'
  | 'anushthan';

export type BhavishyaSubViewId =
  | 'kundali-jyotish'
  | 'lal-kitab'
  | 'ganitiya-ank'
  | 'nandi-nadi'
  | 'panch-pakshi'
  | 'hastarekha'
  | 'nakshatra-kp'
  | 'angootha'
  | 'samudrika'
  | 'chinese'
  | 'tarot'
  | 'guhya'
  | 'prana'
  | 'ramal-shalaka'
  | 'vastu';

export type KhagolStageTab = 'sphere' | 'ingress';
export type KhagolSphereMode = 'natal' | 'sky' | 'synastry';

export interface KhagolLaunchOptions {
  mode?: KhagolSphereMode;
  stage?: KhagolStageTab;
  focusIngressId?: string;
  filterGroup?: string;
  horizonDays?: 30 | 180 | 365 | 730;
}

export type KundaliSubViewId =
  | 'overview'
  | 'charts'
  | 'varshaphal-prashna'
  | 'yogas-doshas'
  | 'dasha-now'
  | 'gochar-dasha'
  | 'dasha-calendar'
  | 'life-events'
  | 'compatibility'
  | 'baby-names'
  | 'rashi-psychology'
  | 'dasha-tree'
  | 'acharya-qa'
  | 'dasha-psychology'
  | 'gemstones-remedies'
  | 'family-pulse'
  | 'learn-chart'
  | 'rectification'
  | 'timing-muhurat'
  | 'lal-kitab';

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
