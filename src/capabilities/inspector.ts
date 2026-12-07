/**
 * Browser capability and feasibility inspector for P0.
 * Authority: PRD.md YP-10, YP-22; ARCHITECTURE.md §5, §9; TEST_PLAN.md §6.
 *
 * IMPORTANT:
 * - NEVER requests Notification permission on initial page load.
 * - Reports only what can actually be observed in the current browser runtime.
 * - Explicitly marks real-device scenarios as NOT RUN.
 */

import type { ReminderCapabilityState } from '../domain/ports';

export type InspectionStatus = 'available' | 'unavailable' | 'restricted' | 'notRun';

export interface CapabilityProbeItem {
  id: string;
  apiName: string;
  observedStatus: InspectionStatus;
  rawDetail: string;
  limitationNote: string;
}

export interface RealDeviceCheckItem {
  id: string;
  scenario: string;
  targetPlatform: string;
  status: 'NOT RUN';
  reason: string;
}

export interface RuntimeCapabilityReport {
  inspectedAtIso: string;
  isSecureContext: boolean;
  runtimeOrigin: string;
  detectedZone: string;
  displayModeStandalone: boolean;
  prefersReducedMotion: boolean;
  notificationPermissionObserved: NotificationPermission | 'unsupported';
  derivedReminderStateInP0: ReminderCapabilityState;
  storagePersistenceStatus: string;
  storageQuotaSummary: string;
  probes: CapabilityProbeItem[];
  realDeviceMatrix: RealDeviceCheckItem[];
}

export async function inspectRuntimeCapabilities(): Promise<RuntimeCapabilityReport> {
  const win = typeof window !== 'undefined' ? window : undefined;
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;

  const isSecureContext = Boolean(win?.isSecureContext);
  const runtimeOrigin = win?.location?.origin ?? 'non-browser';
  const detectedZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown';
  const displayModeStandalone = Boolean(
    win?.matchMedia?.('(display-mode: standalone)').matches ||
      (nav as Navigator & { standalone?: boolean } | undefined)?.standalone === true,
  );
  const prefersReducedMotion = Boolean(
    win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  // 1. IndexedDB presence check (read-only feature detection; P1 implements transactional IDB)
  const hasIndexedDb = typeof indexedDB !== 'undefined';

  // 2. StorageManager persistence & estimate (read-only check; does not request persist() on load)
  let storagePersistenceStatus = 'unavailable';
  let storageQuotaSummary = 'unavailable';
  if (nav?.storage) {
    try {
      if (typeof nav.storage.persisted === 'function') {
        const persisted = await nav.storage.persisted();
        storagePersistenceStatus = persisted ? 'persisted=true' : 'persisted=false (best-effort)';
      } else {
        storagePersistenceStatus = 'persisted() unavailable';
      }
      if (typeof nav.storage.estimate === 'function') {
        const est = await nav.storage.estimate();
        const usageMb = est.usage !== undefined ? (est.usage / (1024 * 1024)).toFixed(2) : '?';
        const quotaMb = est.quota !== undefined ? (est.quota / (1024 * 1024)).toFixed(0) : '?';
        storageQuotaSummary = `${usageMb} MB used / ${quotaMb} MB quota (estimate)`;
      }
    } catch {
      storagePersistenceStatus = 'restricted in current context';
      storageQuotaSummary = 'restricted';
    }
  }

  // 3. Service Worker & PushManager presence check (no registration activated in P0)
  const hasServiceWorker = Boolean(nav && 'serviceWorker' in nav);
  const hasPushManager = Boolean(win && 'PushManager' in win);
  let swControllerDetail = hasServiceWorker ? 'API present; not registered in P0' : 'API unavailable';
  if (hasServiceWorker && nav?.serviceWorker?.controller) {
    swControllerDetail = 'API present; active controller detected';
  }

  // 4. Notification API presence & current permission ONLY (NEVER call requestPermission on load!)
  const hasNotificationApi = typeof Notification !== 'undefined';
  const notificationPermissionObserved: NotificationPermission | 'unsupported' = hasNotificationApi
    ? Notification.permission
    : 'unsupported';

  // 5. BeforeInstallPrompt / Standalone installability observation
  const hasBeforeInstallPromptHook = Boolean(win && 'onbeforeinstallprompt' in win);

  // Under P0 (no backend push worker, no opted-in cloud sync), effective state is foregroundOnly or unsupported/denied.
  let derivedReminderStateInP0: ReminderCapabilityState = 'foregroundOnly';
  if (!hasNotificationApi) {
    derivedReminderStateInP0 = 'foregroundOnly';
  } else if (notificationPermissionObserved === 'denied') {
    derivedReminderStateInP0 = 'denied';
  }

  const probes: CapabilityProbeItem[] = [
    {
      id: 'indexeddb',
      apiName: 'IndexedDB',
      observedStatus: hasIndexedDb ? 'available' : 'unavailable',
      rawDetail: hasIndexedDb
        ? `window.indexedDB present · ${storagePersistenceStatus} · ${storageQuotaSummary}`
        : 'indexedDB is not available in this runtime',
      limitationNote:
        'P0 uses an isolated in-memory demo repository only. Durable IndexedDB storage, migrations, and quota-failure handling are P1 work. Even with navigator.storage.persist(), browser storage is not a backup.',
    },
    {
      id: 'service-worker',
      apiName: 'Service Worker & PWA Shell',
      observedStatus: hasServiceWorker && isSecureContext ? 'available' : 'restricted',
      rawDetail: `${swControllerDetail} · secureContext=${String(isSecureContext)}`,
      limitationNote:
        'Service workers can be terminated by the OS/browser and do not provide durable local timers. Embedded editor previews do not substitute for intended HTTPS origin testing.',
    },
    {
      id: 'pwa-install',
      apiName: 'PWA Installation / Display Mode',
      observedStatus: displayModeStandalone
        ? 'available'
        : hasBeforeInstallPromptHook
          ? 'available'
          : 'restricted',
      rawDetail: `standalone=${String(displayModeStandalone)} · beforeinstallpromptHook=${String(hasBeforeInstallPromptHook)}`,
      limitationNote:
        'iOS Safari does not expose beforeinstallprompt and requires manual Add to Home Screen. Standalone installability must be verified on real target origins and devices.',
    },
    {
      id: 'notifications',
      apiName: 'Notifications & Web Push (D-REM=A)',
      observedStatus: hasNotificationApi && hasPushManager ? 'available' : 'restricted',
      rawDetail: `Notification=${String(hasNotificationApi)} (permission=${notificationPermissionObserved}, never prompted on load) · PushManager=${String(hasPushManager)}`,
      limitationNote:
        'Chrome Notification Triggers is discontinued. P0 provides foreground-only cues while the tab is open. Best-effort online Web Push requires P3 opted-in sync + separate device authorization + server worker, with no exact offline-alarm promise.',
    },
  ];

  const realDeviceMatrix: RealDeviceCheckItem[] = [
    {
      id: 'dev-ios-home-push',
      scenario: 'iPhone Safari Home Screen Web Push (installed standalone mode, permission, tap-to-open)',
      targetPlatform: 'Physical iPhone (iOS Safari Home Screen)',
      status: 'NOT RUN',
      reason: 'Requires physical iOS device, HTTPS target origin, and P3 Web Push backend.',
    },
    {
      id: 'dev-android-push',
      scenario: 'Android Chrome browser & installed PWA push delivery (open, hidden, closed app)',
      targetPlatform: 'Physical Android (Chrome)',
      status: 'NOT RUN',
      reason: 'Requires physical Android device, HTTPS target origin, and P3 Web Push backend.',
    },
    {
      id: 'dev-locked-offline',
      scenario: 'Locked phone, offline at due time, reconnection expiry, and stale-alert drop',
      targetPlatform: 'Physical Android + iPhone',
      status: 'NOT RUN',
      reason: 'Cannot be simulated credibly in desktop/headless preview; P3 device qualification required.',
    },
    {
      id: 'dev-os-power',
      scenario: 'OS battery saver / Low Power Mode / Doze / background restriction delay envelope',
      targetPlatform: 'Physical Android + iPhone',
      status: 'NOT RUN',
      reason: 'OS power managers vary by manufacturer and require real-device observation.',
    },
    {
      id: 'dev-revoke-race',
      scenario: 'Reschedule/cancel near due time & subscription expiry / primary device switch',
      targetPlatform: 'Physical Android + iPhone + Desktop',
      status: 'NOT RUN',
      reason: 'Requires P3 durable server dispatch worker and real push subscription lifecycle.',
    },
  ];

  return {
    inspectedAtIso: new Date().toISOString(),
    isSecureContext,
    runtimeOrigin,
    detectedZone,
    displayModeStandalone,
    prefersReducedMotion,
    notificationPermissionObserved,
    derivedReminderStateInP0,
    storagePersistenceStatus,
    storageQuotaSummary,
    probes,
    realDeviceMatrix,
  };
}
