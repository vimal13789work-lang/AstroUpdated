import { PanchangData, formatTimeShortHi } from './vedicPanchang';
import {
  AstroLeadDays,
  AstroTransitionAlert,
  DashaAlertDepth,
  GocharPlanetScope,
  GocharReferenceBasis,
} from './astroAlerts';

export type MorningScheduleMode = 'sunrise' | 'brahma' | 'custom';
export type BrowserPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface NotificationPreferences {
  enabled: boolean;
  morningMode: MorningScheduleMode;
  customTime: string; // "HH:MM" 24-hour format
  includePanchangSummary: boolean;
  includeAbhijitAlert: boolean;
  includeRahuKaalAlert: boolean;
  includeFestivalAlert: boolean;
  // Birth-chart Gochar (Planetary Transit) & Vimshottari Dasha transition alerts
  includeGocharAlerts: boolean;
  gocharPlanetScope: GocharPlanetScope;
  gocharRefMode: GocharReferenceBasis;
  includeDashaAlerts: boolean;
  dashaAlertDepth: DashaAlertDepth;
  astroLeadDays: AstroLeadDays;
  lastMorningSentDateKey: string | null;
  sentSlotKeys: string[];
  sentAstroEventKeys: string[];
}

export interface PanchangNotificationPayload {
  id: string;
  title: string;
  body: string;
  tag: string;
  url: string;
  categoryHi: string;
  sentAtHi: string;
  actionLabelHi?: string;
  targetTab?: 'home' | 'panchang' | 'kundali' | 'pooja' | 'jyotish' | 'settings';
  targetSectionId?: string;
}

export interface DeliveryResult {
  channel: 'service-worker' | 'window-notification' | 'in-app-fallback';
  nativeDelivered: boolean;
  payload: PanchangNotificationPayload;
  noteHi: string;
}

const PREFS_STORAGE_KEY = 'surya_panchang_notifications_v1';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  enabled: false,
  morningMode: 'sunrise',
  customTime: '06:30',
  includePanchangSummary: true,
  includeAbhijitAlert: true,
  includeRahuKaalAlert: true,
  includeFestivalAlert: true,
  includeGocharAlerts: true,
  gocharPlanetScope: 'major',
  gocharRefMode: 'moon',
  includeDashaAlerts: true,
  dashaAlertDepth: 'maha-antar',
  astroLeadDays: 7,
  lastMorningSentDateKey: null,
  sentSlotKeys: [],
  sentAstroEventKeys: [],
};

const VALID_LEAD_DAYS: AstroLeadDays[] = [1, 3, 7, 15];

export function loadNotificationPrefs(): NotificationPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPreferences>;
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...parsed,
      gocharPlanetScope: parsed.gocharPlanetScope === 'all' ? 'all' : 'major',
      gocharRefMode: parsed.gocharRefMode === 'lagna' ? 'lagna' : 'moon',
      dashaAlertDepth: parsed.dashaAlertDepth === 'all' ? 'all' : 'maha-antar',
      astroLeadDays:
        typeof parsed.astroLeadDays === 'number' &&
        VALID_LEAD_DAYS.includes(parsed.astroLeadDays as AstroLeadDays)
          ? (parsed.astroLeadDays as AstroLeadDays)
          : DEFAULT_NOTIFICATION_PREFS.astroLeadDays,
      sentSlotKeys: Array.isArray(parsed.sentSlotKeys) ? parsed.sentSlotKeys.slice(-24) : [],
      sentAstroEventKeys: Array.isArray(parsed.sentAstroEventKeys)
        ? parsed.sentAstroEventKeys.slice(-40)
        : [],
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPrefs(prefs: NotificationPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getBrowserPermissionState(): BrowserPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function parseTimeStringToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 390; // 06:30 fallback
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function getMorningTriggerMinutes(
  panchang: PanchangData,
  prefs: NotificationPreferences
): number {
  if (prefs.morningMode === 'brahma') {
    const brahma = panchang.shubhMuhurats.find((w) => w.id === 'brahma');
    return brahma ? brahma.startMinutes : Math.max(0, panchang.sunriseMinutes - 96);
  }
  if (prefs.morningMode === 'custom') {
    return parseTimeStringToMinutes(prefs.customTime);
  }
  return panchang.sunriseMinutes;
}

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration('/panchang-sw.js');
    if (existing) {
      existing.update().catch(() => {});
      return existing;
    }
    return await navigator.serviceWorker.register('/panchang-sw.js', { scope: '/' });
  } catch {
    return null;
  }
}

export async function requestBrowserNotificationPermission(): Promise<BrowserPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission || 'denied';
  }
}

function getCurrentTimeLabelHi(): string {
  const now = new Date();
  return formatTimeShortHi(now.getHours() * 60 + now.getMinutes());
}

export function buildMorningSummaryPayload(
  panchang: PanchangData,
  prefs: NotificationPreferences
): PanchangNotificationPayload {
  const tithi = panchang.limbs[0]?.nameHi ?? '';
  const nakshatra = panchang.limbs[2]?.nameHi ?? '';
  const yoga = panchang.limbs[3]?.nameHi ?? '';
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const firstShubhChog = panchang.dayChoghadiya.find(
    (c) => c.quality === 'ati-shubh' || c.quality === 'shubh'
  );

  const lines: string[] = [];
  if (prefs.includePanchangSummary) {
    lines.push(`${tithi} · ${nakshatra} नक्षत्र · ${yoga} योग`);
  }
  lines.push(
    `सूर्योदय: ${formatTimeShortHi(panchang.sunriseMinutes)} · सूर्यास्त: ${formatTimeShortHi(
      panchang.sunsetMinutes
    )}`
  );
  if (abhijit) {
    lines.push(
      `अभिजित मुहूर्त: ${formatTimeShortHi(abhijit.startMinutes)} – ${formatTimeShortHi(
        abhijit.endMinutes
      )}`
    );
  } else if (firstShubhChog) {
    lines.push(
      `प्रमुख शुभ समय: ${firstShubhChog.nameHi} (${formatTimeShortHi(
        firstShubhChog.startMinutes
      )} – ${formatTimeShortHi(firstShubhChog.endMinutes)})`
    );
  }
  if (rahu) {
    lines.push(
      `राहुकाल (वर्ज्य): ${formatTimeShortHi(rahu.startMinutes)} – ${formatTimeShortHi(
        rahu.endMinutes
      )}`
    );
  }
  if (prefs.includeFestivalAlert && panchang.specialNoteHi) {
    lines.push(`विशेष पर्व: ${panchang.specialNoteHi}`);
  }

  return {
    id: `morning-${getDateKey(panchang.date)}-${Date.now()}`,
    title: `सूर्य पंचांग · ${panchang.dateStrHi} (${panchang.weekdayHi})`,
    body: lines.join(' | '),
    tag: `surya-panchang-morning-${getDateKey(panchang.date)}`,
    url: '/#shubh-muhurat',
    categoryHi: 'प्रातःकालीन पंचांग सारांश',
    sentAtHi: getCurrentTimeLabelHi(),
  };
}

export function buildAbhijitAlertPayload(panchang: PanchangData): PanchangNotificationPayload {
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rangeStr = abhijit
    ? `${formatTimeShortHi(abhijit.startMinutes)} से ${formatTimeShortHi(abhijit.endMinutes)}`
    : 'मध्याह्न वेला';

  return {
    id: `abhijit-${getDateKey(panchang.date)}-${Date.now()}`,
    title: 'शुभ मुहूर्त स्मरण — अभिजित मुहूर्त',
    body: `${panchang.city.nameHi} में अभिजित मुहूर्त ${rangeStr} तक रहेगा। नवीन कार्य, व्यापार, यात्रा व महत्वपूर्ण निर्णयों के लिए यह सर्वोत्तम समय है।`,
    tag: `surya-panchang-abhijit-${getDateKey(panchang.date)}`,
    url: '/#shubh-muhurat',
    categoryHi: 'शुभ मुहूर्त पूर्व-सूचना',
    sentAtHi: getCurrentTimeLabelHi(),
  };
}

export function buildRahuKaalAlertPayload(panchang: PanchangData): PanchangNotificationPayload {
  const rahu = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');
  const rangeStr = rahu
    ? `${formatTimeShortHi(rahu.startMinutes)} से ${formatTimeShortHi(rahu.endMinutes)}`
    : 'राहुकाल अवधि';

  return {
    id: `rahu-${getDateKey(panchang.date)}-${Date.now()}`,
    title: 'सावधानी सूचना — राहुकाल प्रारंभ होने वाला है',
    body: `${panchang.city.nameHi} में राहुकाल ${rangeStr} तक रहेगा। इस अवधि में नए शुभ या मांगलिक कार्य का आरंभ टालना उचित है।`,
    tag: `surya-panchang-rahu-${getDateKey(panchang.date)}`,
    url: '/#shubh-muhurat',
    categoryHi: 'अशुभ काल सावधानी',
    sentAtHi: getCurrentTimeLabelHi(),
  };
}

export function buildGocharTransitionAlertPayload(
  alert: AstroTransitionAlert,
  profileLabelHi: string
): PanchangNotificationPayload {
  const timingPrefix =
    alert.daysUntil <= 0
      ? `आज (${alert.eventDateStrHi})`
      : `${alert.eventDateStrHi} (${alert.countdownHi})`;
  const milestoneNote = alert.specialMilestoneHi ? ` · ${alert.specialMilestoneHi}` : '';

  return {
    id: `${alert.id}-${Date.now()}`,
    title: `${alert.titleHi}${milestoneNote}`,
    body: `${profileLabelHi} · ${timingPrefix} — ${alert.summaryHi} सुझाव: ${alert.guidanceHi}`,
    tag: `surya-panchang-${alert.id}`,
    url: '/#gochar-timeline',
    categoryHi: 'जन्म कुंडली गोचर सूचना',
    sentAtHi: getCurrentTimeLabelHi(),
    actionLabelHi: 'गोचर समयरेखा देखें',
    targetTab: 'kundali',
    targetSectionId: 'gochar-timeline',
  };
}

export function buildDashaTransitionAlertPayload(
  alert: AstroTransitionAlert,
  profileLabelHi: string
): PanchangNotificationPayload {
  const timingPrefix =
    alert.daysUntil <= 0
      ? `आज (${alert.eventDateStrHi})`
      : `${alert.eventDateStrHi} (${alert.countdownHi})`;

  return {
    id: `${alert.id}-${Date.now()}`,
    title: `${alert.titleHi}`,
    body: `${profileLabelHi} · ${timingPrefix} — ${alert.summaryHi} साधना सुझाव: ${alert.guidanceHi}`,
    tag: `surya-panchang-${alert.id}`,
    url: '/#vimshottari-dasha',
    categoryHi: 'विंशोत्तरी दशा संधि सूचना',
    sentAtHi: getCurrentTimeLabelHi(),
    actionLabelHi: 'विंशोत्तरी दशा देखें',
    targetTab: 'kundali',
    targetSectionId: 'vimshottari-dasha',
  };
}

export async function deliverPanchangNotification(
  payload: PanchangNotificationPayload
): Promise<DeliveryResult> {
  const perm = getBrowserPermissionState();

  if (perm === 'granted') {
    // 1. Prefer Service Worker showNotification (true browser push pipeline)
    try {
      const reg = await registerNotificationServiceWorker();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(payload.title, {
          body: payload.body,
          icon: '/surya-icon.svg',
          badge: '/surya-icon.svg',
          tag: payload.tag,
          lang: 'hi',
          data: { url: payload.url },
        });
        return {
          channel: 'service-worker',
          nativeDelivered: true,
          payload,
          noteHi: 'ब्राउज़र पुश नोटिफिकेशन सफलतापूर्वक भेजा गया।',
        };
      }
    } catch {
      // Fallback to direct Window Notification API
    }

    // 2. Fallback to Window Notification API
    try {
      const n = new Notification(payload.title, {
        body: payload.body,
        icon: '/surya-icon.svg',
        tag: payload.tag,
        lang: 'hi',
      });
      n.onclick = () => {
        window.focus();
        n.close();
      };
      return {
        channel: 'window-notification',
        nativeDelivered: true,
        payload,
        noteHi: 'ब्राउज़र सूचना सफलतापूर्वक प्रदर्शित की गई।',
      };
    } catch {
      // Fall through to in-app fallback
    }
  }

  // 3. In-app notification fallback (e.g., if permission not yet granted or restricted in iframe preview)
  return {
    channel: 'in-app-fallback',
    nativeDelivered: false,
    payload,
    noteHi:
      perm === 'denied'
        ? 'ब्राउज़र में नोटिफिकेशन अनुमति बंद है — सूचना ऐप के भीतर प्रदर्शित की गई है।'
        : 'प्रीव्यू / अनुमति के बिना भी सूचना ऐप के भीतर प्रदर्शित की गई है।',
  };
}
