import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  RefreshCw,
  Settings,
  Tag,
  WifiOff,
  X,
} from 'lucide-react';
import { DateTime } from 'luxon';
import {
  inspectRuntimeCapabilities,
  type RuntimeCapabilityReport,
} from './capabilities/inspector';
import { ActivityEditorSheet } from './components/ActivityEditorSheet';
import { CategoryManagerView } from './components/CategoryManagerView';
import { DuplicateModal } from './components/DuplicateModal';
import { SettingsScopeView } from './components/SettingsScopeView';
import { TaskEditorModal } from './components/TaskEditorModal';
import { TodayView } from './components/TodayView';
import {
  exportWorkspacePersonalBackup,
  importPersonalBackupIntoNewWorkspaceAtomic,
} from './domain/backup';
import { seedSyntheticDemoRepository, DEMO_WORKSPACE_ID } from './domain/demoData';
import {
  executeDuplicationIdempotent,
  selectActivitiesForDayCopy,
} from './domain/duplication';
import type { DerivedGap } from './domain/timeline';
import { InMemoryTestPlannerRepository } from './domain/memoryRepository';
import {
  CURRENT_SCHEMA_VERSION,
  DomainError,
  type Activity,
  type Category,
  type EntityId,
  type ISODate,
  type Task,
  type TemplateConflictResolution,
  type Workspace,
} from './domain/types';
import { STRINGS, type AppLocale, type ThemePreference } from './i18n/strings';
import { usePwaLifecycle } from './pwa/usePwaLifecycle';
import {
  DEFAULT_LOCAL_WORKSPACE_ID,
  ensureDefaultRealWorkspace,
  IndexedDbPlannerRepository,
  inspectStoragePersistence,
  requestPersistentStorageSafe,
  type StoragePersistenceStatus,
} from './storage/indexedDbRepository';
import { TabCoordinator } from './storage/tabCoordinator';

type ActiveTab = 'today' | 'categories' | 'settings';

const THEME_PREF_KEY = 'yompaa.ui.theme';
const LOCALE_PREF_KEY = 'yompaa.ui.locale';

function detectLocalZone(): string {
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return z && z.length > 0 ? z : 'Asia/Bangkok';
  } catch {
    return 'Asia/Bangkok';
  }
}

function getTodayIso(zone: string): ISODate {
  return DateTime.now().setZone(zone).toISODate() ?? '2026-11-26';
}

function loadThemePref(): ThemePreference {
  try {
    const v = window.localStorage.getItem(THEME_PREF_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    // ignore storage access restrictions
  }
  return 'system';
}

function loadLocalePref(): AppLocale {
  try {
    const v = window.localStorage.getItem(LOCALE_PREF_KEY);
    if (v === 'th' || v === 'en') return v;
  } catch {
    // ignore
  }
  return 'th';
}

function makeUuid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const zone = useMemo(() => detectLocalZone(), []);
  const todayIso = useMemo(() => getTodayIso(zone), [zone]);

  const [theme, setTheme] = useState<ThemePreference>(loadThemePref);
  const [locale, setLocale] = useState<AppLocale>(loadLocalePref);
  const strings = STRINGS[locale];

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [selectedDate, setSelectedDate] = useState<ISODate>(todayIso);

  // Storage & workspace state
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<EntityId>(DEFAULT_LOCAL_WORKSPACE_ID);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [activities, setActivities] = useState<Activity[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Error, conflict, outdated tab, and status feedback
  const [storageError, setStorageError] = useState<{ code: string; message: string } | null>(null);
  const [connectionOutdated, setConnectionOutdated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [foregroundCueVisible, setForegroundCueVisible] = useState(false);

  // Editor & modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [editorGapContext, setEditorGapContext] = useState<DerivedGap | null>(null);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);

  const [duplicateState, setDuplicateState] = useState<{
    open: boolean;
    kind: 'activityCopy' | 'dayCopy';
    sources: Activity[];
  }>({ open: false, kind: 'activityCopy', sources: [] });

  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit' | 'schedule';
    task: Task | null;
  }>({ open: false, mode: 'create', task: null });

  // Capabilities & storage persistence status
  const [storageStatus, setStorageStatus] = useState<StoragePersistenceStatus>({
    supported: false,
    persisted: null,
    usageBytes: null,
    quotaBytes: null,
  });
  const [capabilityReport, setCapabilityReport] = useState<RuntimeCapabilityReport | null>(null);

  const pwa = usePwaLifecycle();

  // Strictly separated repositories: durable IndexedDB vs isolated in-memory demo
  const realRepoRef = useRef<IndexedDbPlannerRepository | null>(null);
  if (!realRepoRef.current) {
    realRepoRef.current = new IndexedDbPlannerRepository({
      onUpgradeBlocked: () => {
        setStorageError({
          code: 'UPGRADE_BLOCKED',
          message: STRINGS[loadLocalePref()].status.storageBlockedHint,
        });
      },
      onConnectionOutdated: () => {
        setConnectionOutdated(true);
      },
    });
  }

  const demoRepoRef = useRef<InMemoryTestPlannerRepository | null>(null);
  if (!demoRepoRef.current) {
    demoRepoRef.current = new InMemoryTestPlannerRepository();
  }
  const demoSeededRef = useRef(false);

  const tabCoordRef = useRef<TabCoordinator | null>(null);
  if (!tabCoordRef.current) {
    tabCoordRef.current = new TabCoordinator();
  }

  const activeRepo = isDemoMode ? demoRepoRef.current : realRepoRef.current;
  const currentWorkspaceId = isDemoMode ? DEMO_WORKSPACE_ID : activeWorkspaceId;

  // Apply theme preference to <html> element
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      root.classList.toggle('dark', dark);
    };
    apply();
    mq.addEventListener?.('change', apply);
    try {
      window.localStorage.setItem(THEME_PREF_KEY, theme);
    } catch {
      // ignore
    }
    return () => mq.removeEventListener?.('change', apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_PREF_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  const describeStorageError = useCallback(
    (err: unknown): { code: string; message: string } => {
      if (err instanceof DomainError) {
        switch (err.code) {
          case 'STORAGE_QUOTA_EXCEEDED':
            return { code: err.code, message: strings.status.storageQuotaHint };
          case 'STORAGE_UNAVAILABLE':
            return { code: err.code, message: strings.status.storageUnavailableHint };
          case 'MIGRATION_FAILED':
            return { code: err.code, message: strings.status.storageMigrationHint };
          case 'UPGRADE_BLOCKED':
            return { code: err.code, message: strings.status.storageBlockedHint };
          case 'INCOMPATIBLE_SCHEMA':
            return { code: err.code, message: strings.status.storageIncompatibleHint };
          case 'STORAGE_ABORTED':
            return { code: err.code, message: strings.status.storageAbortedHint };
          default:
            return { code: err.code, message: err.message };
        }
      }
      return {
        code: 'STORAGE_ABORTED',
        message: err instanceof Error ? err.message : strings.status.storageAbortedHint,
      };
    },
    [strings],
  );

  const describeStorageErrorRef = useRef(describeStorageError);
  describeStorageErrorRef.current = describeStorageError;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const loadWorkspaceData = useCallback(
    async (wsId: EntityId, demo: boolean) => {
      const repo = demo ? demoRepoRef.current! : realRepoRef.current!;
      const [acts, cats, tks] = await Promise.all([
        repo.listActivities(wsId),
        repo.listCategories(wsId),
        repo.listTasks(wsId),
      ]);
      setActivities(acts);
      setCategories(cats);
      setTasks(tks);
    },
    [],
  );

  const initializeRealStorage = useCallback(async () => {
    setLoading(true);
    setStorageError(null);
    try {
      const realRepo = realRepoRef.current!;
      const nowIso = new Date().toISOString();
      const wsList = await ensureDefaultRealWorkspace(
        realRepo,
        nowIso,
        STRINGS[loadLocalePref()].common.defaultWorkspaceLabel,
      );
      setWorkspaces(wsList);

      const savedWsId = await realRepo.getSetting<string>('activeWorkspaceId');
      const targetWs =
        wsList.find((w) => w.id === savedWsId)?.id ?? wsList[0].id;
      setActiveWorkspaceId(targetWs);
      await loadWorkspaceData(targetWs, false);

      const persistInfo = await inspectStoragePersistence();
      setStorageStatus(persistInfo);
    } catch (err) {
      setStorageError(describeStorageErrorRef.current(err));
    } finally {
      setLoading(false);
    }
  }, [loadWorkspaceData]);

  // Mount-only bootstrap and unmount-only resource cleanup (never tear down BroadcastChannel on locale change)
  useEffect(() => {
    void initializeRealStorage();
    void inspectRuntimeCapabilities().then(setCapabilityReport);

    const realRepo = realRepoRef.current;
    const coord = tabCoordRef.current;
    return () => {
      coord?.close();
      void realRepo?.close();
    };
  }, [initializeRealStorage]);

  // Listen to advisory multi-tab refresh messages + window focus/visibility refresh
  useEffect(() => {
    const coord = tabCoordRef.current;
    const unsubscribe = coord?.subscribe((msg) => {
      if (isDemoMode) return;
      if (msg.type === 'DATA_CHANGED' && msg.workspaceId === activeWorkspaceId) {
        void loadWorkspaceData(activeWorkspaceId, false).catch(() => {});
      }
      if (msg.type === 'WORKSPACES_CHANGED') {
        void realRepoRef.current
          ?.listWorkspaces()
          .then((list) => setWorkspaces(list.filter((w) => w.kind !== 'demo')))
          .catch(() => {});
      }
    });

    const handleVisibleRefresh = () => {
      if (isDemoMode) return;
      if (document.visibilityState === 'visible') {
        void loadWorkspaceData(activeWorkspaceId, false).catch(() => {});
      }
    };
    window.addEventListener('focus', handleVisibleRefresh);
    document.addEventListener('visibilitychange', handleVisibleRefresh);

    return () => {
      unsubscribe?.();
      window.removeEventListener('focus', handleVisibleRefresh);
      document.removeEventListener('visibilitychange', handleVisibleRefresh);
    };
  }, [isDemoMode, activeWorkspaceId, loadWorkspaceData]);

  const refreshPersistenceAndBroadcast = useCallback(
    async (wsId: EntityId, workspacesChanged = false) => {
      if (!isDemoMode) {
        tabCoordRef.current?.notifyWorkspaceChanged(wsId);
        if (workspacesChanged) tabCoordRef.current?.notifyWorkspacesListChanged();
        const info = await inspectStoragePersistence();
        setStorageStatus(info);
      }
    },
    [isDemoMode],
  );

  // Switch between real workspaces
  const handleSelectWorkspace = async (wsId: EntityId) => {
    setStorageError(null);
    setIsDemoMode(false);
    setActiveWorkspaceId(wsId);
    try {
      await realRepoRef.current!.setSetting('activeWorkspaceId', wsId);
      await loadWorkspaceData(wsId, false);
    } catch (err) {
      setStorageError(describeStorageError(err));
    }
  };

  const handleCreateWorkspace = async (label: string) => {
    setStorageError(null);
    try {
      const realRepo = realRepoRef.current!;
      const newWs: Workspace = {
        id: makeUuid('local'),
        kind: 'localOnly',
        label,
        cloudSyncOptedIn: false,
        createdAt: new Date().toISOString(),
        localVersion: 1,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      };
      await realRepo.saveWorkspace(newWs);
      const list = (await realRepo.listWorkspaces()).filter((w) => w.kind !== 'demo');
      setWorkspaces(list);
      setIsDemoMode(false);
      setActiveWorkspaceId(newWs.id);
      await realRepo.setSetting('activeWorkspaceId', newWs.id);
      await loadWorkspaceData(newWs.id, false);
      await refreshPersistenceAndBroadcast(newWs.id, true);
    } catch (err) {
      setStorageError(describeStorageError(err));
    }
  };

  // Strictly isolated Demo Sandbox controls (never touches IndexedDB)
  const handleToggleDemoMode = async (enabled: boolean) => {
    setStorageError(null);
    if (enabled) {
      if (!demoSeededRef.current) {
        await seedSyntheticDemoRepository(demoRepoRef.current!, todayIso, zone);
        demoSeededRef.current = true;
      }
      setIsDemoMode(true);
      await loadWorkspaceData(DEMO_WORKSPACE_ID, true);
      setActiveTab('today');
    } else {
      setIsDemoMode(false);
      await loadWorkspaceData(activeWorkspaceId, false);
    }
  };

  const handleResetDemo = async () => {
    if (!isDemoMode) return;
    await seedSyntheticDemoRepository(demoRepoRef.current!, todayIso, zone);
    demoSeededRef.current = true;
    await loadWorkspaceData(DEMO_WORKSPACE_ID, true);
  };

  const handleClearDemo = async () => {
    if (!isDemoMode) return;
    await demoRepoRef.current!.clearWorkspace(DEMO_WORKSPACE_ID);
    await loadWorkspaceData(DEMO_WORKSPACE_ID, true);
  };

  // Revalidate freshest persisted activities before save (catches changes from another tab)
  const handleRevalidateActivities = useCallback(async (): Promise<readonly Activity[]> => {
    const fresh = await activeRepo.listActivities(currentWorkspaceId);
    setActivities(fresh);
    return fresh;
  }, [activeRepo, currentWorkspaceId]);

  // Activity CRUD handlers
  const handleSaveActivity = async (activity: Activity, expectedLocalVersion?: number) => {
    try {
      await activeRepo.saveActivity(activity, expectedLocalVersion);
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      if (err instanceof DomainError && err.code === 'VERSION_CONFLICT') {
        throw err; // Handled inline inside ActivityEditorSheet with draft preserved
      }
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  const handleDeleteActivity = async (
    activityId: EntityId,
    linkedTaskAction: 'keepUnscheduled' | 'deleteTask',
  ) => {
    try {
      await activeRepo.deleteActivityAndHandleTask(currentWorkspaceId, activityId, linkedTaskAction);
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  // Duplication handler (activity or whole day)
  const handleConfirmDuplicate = async (params: {
    operationId: EntityId;
    targetDate: ISODate;
    conflictPolicy: TemplateConflictResolution;
  }) => {
    try {
      const res = await executeDuplicationIdempotent(activeRepo, {
        operationId: params.operationId,
        workspaceId: currentWorkspaceId,
        kind: duplicateState.kind,
        sourceActivities: duplicateState.sources,
        targetDate: params.targetDate,
        zone,
        defaultConflictPolicy: params.conflictPolicy,
        now: new Date().toISOString(),
      });
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
      setSelectedDate(params.targetDate);
      showToast(
        strings.duplicate.successNotice(
          res.createdActivities.length,
          res.record.skippedSourceIds.length,
        ),
      );
    } catch (err) {
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  // Task handlers
  const handleSaveTask = async (task: Task, expectedLocalVersion?: number) => {
    try {
      await activeRepo.saveTask(task, expectedLocalVersion);
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  const handleScheduleTask = async (task: Task, activity: Activity) => {
    try {
      await activeRepo.scheduleTaskWithActivityAtomic(task, activity);
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  const handleDeleteTask = async (taskId: EntityId) => {
    try {
      await activeRepo.deleteTask(currentWorkspaceId, taskId);
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  const handleToggleTaskCompletion = async (task: Task) => {
    try {
      await activeRepo.toggleTaskCompletionAtomic(
        currentWorkspaceId,
        task.id,
        !task.completed,
      );
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      setStorageError(describeStorageError(err));
    }
  };

  // Category handler
  const handleSaveCategory = async (category: Category, expectedLocalVersion?: number) => {
    try {
      await activeRepo.saveCategory(category, expectedLocalVersion);
      setStorageError(null);
      await loadWorkspaceData(currentWorkspaceId, isDemoMode);
      await refreshPersistenceAndBroadcast(currentWorkspaceId);
    } catch (err) {
      setStorageError(describeStorageError(err));
      throw err;
    }
  };

  // Backup Export & Restore (strictly real IndexedDB repository)
  const handleExportBackup = async () => {
    const realRepo = realRepoRef.current!;
    const envelope = await exportWorkspacePersonalBackup({
      repo: realRepo,
      workspaceId: activeWorkspaceId,
      sourceZone: zone,
      now: new Date().toISOString(),
    });
    const stamp = envelope.exportedAt.slice(0, 10);
    return {
      filename: `yompaa-backup-${stamp}.json`,
      json: JSON.stringify(envelope, null, 2),
    };
  };

  const handleRestoreBackup = async (
    rawJson: string,
    byteLength: number,
    newWorkspaceLabel: string,
  ) => {
    const realRepo = realRepoRef.current!;
    const result = await importPersonalBackupIntoNewWorkspaceAtomic({
      repo: realRepo,
      rawJson,
      byteLength,
      newWorkspaceId: makeUuid('restored'),
      newWorkspaceLabel,
      now: new Date().toISOString(),
      nextId: makeUuid,
    });
    const list = (await realRepo.listWorkspaces()).filter((w) => w.kind !== 'demo');
    setWorkspaces(list);
    setIsDemoMode(false);
    setActiveWorkspaceId(result.workspace.id);
    await realRepo.setSetting('activeWorkspaceId', result.workspace.id);
    await loadWorkspaceData(result.workspace.id, false);
    await refreshPersistenceAndBroadcast(result.workspace.id, true);
  };

  const handleRequestPersistentStorage = async () => {
    const updated = await requestPersistentStorageSafe();
    setStorageStatus(updated);
  };

  const activeWorkspaceLabel = isDemoMode
    ? strings.today.demoBannerTitle
    : workspaces.find((w) => w.id === activeWorkspaceId)?.label ??
      strings.common.defaultWorkspaceLabel;

  const editingLinkedTask = useMemo(() => {
    if (!editingActivity) return undefined;
    return tasks.find((t) => t.linkedActivityId === editingActivity.id);
  }, [editingActivity, tasks]);

  const navItems: ReadonlyArray<{ id: ActiveTab; label: string; Icon: typeof CalendarDays }> = [
    { id: 'today', label: strings.nav.today, Icon: CalendarDays },
    { id: 'categories', label: strings.nav.categories, Icon: Tag },
    { id: 'settings', label: strings.nav.settings, Icon: Settings },
  ];

  return (
    <div className="min-h-dvh bg-[var(--yompaa-canvas)] text-[var(--yompaa-text)] flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-[var(--yompaa-border-subtle)] bg-[var(--yompaa-canvas)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon.svg"
              alt=""
              aria-hidden="true"
              className="h-8 w-8 rounded-lg shrink-0"
            />
            <span className="text-lg font-extrabold tracking-tight">{strings.brandName}</span>
            {!pwa.isOnline && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--yompaa-border)] bg-[var(--yompaa-surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--yompaa-text-muted)]">
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                <span>{strings.status.offlineBadge}</span>
              </span>
            )}
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label={strings.nav.primaryNavLabel}
            className="hidden sm:flex items-center gap-1"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                      : 'text-[var(--yompaa-text-muted)] hover:bg-[var(--yompaa-surface-muted)] hover:text-[var(--yompaa-text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Language Switcher */}
          <button
            type="button"
            onClick={() => setLocale((l) => (l === 'th' ? 'en' : 'th'))}
            aria-label={strings.settings.languageHeading}
            className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-2.5 text-xs font-bold hover:bg-[var(--yompaa-surface-muted)]"
          >
            {locale === 'th' ? 'EN' : 'ไทย'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 sm:px-6 sm:pb-12 space-y-4">
        {/* Outdated connection lock banner (another tab upgraded DB schema) */}
        {connectionOutdated && (
          <div
            role="alert"
            className="rounded-2xl border border-[#FF7800] bg-[var(--yompaa-tint-orange)] p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="space-y-0.5">
              <p className="text-sm font-bold">{strings.status.outdatedTabTitle}</p>
              <p className="text-xs text-[var(--yompaa-text-muted)]">
                {strings.status.outdatedTabBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--yompaa-action)] px-4 py-2 text-xs font-bold text-[var(--yompaa-on-action)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{strings.status.reloadTabButton}</span>
            </button>
          </div>
        )}

        {/* Controlled Service Worker Update Banner (never unconditionally skips waiting or drops unsaved edits) */}
        {pwa.updateAvailable && (
          <div
            role="status"
            className="rounded-2xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] p-4 space-y-2.5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold">{strings.status.updateBannerTitle}</p>
                <p className="text-xs text-[var(--yompaa-text-muted)]">
                  {strings.status.updateBannerBody}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => pwa.applyUpdate(hasUnsavedEdits)}
                  className="min-h-[44px] rounded-xl bg-[var(--yompaa-action)] px-3.5 py-2 text-xs font-bold text-[var(--yompaa-on-action)]"
                >
                  {strings.status.applyUpdateButton}
                </button>
                <button
                  type="button"
                  onClick={pwa.dismissUpdateNotice}
                  className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] px-3 py-2 text-xs font-semibold"
                >
                  {strings.status.laterButton}
                </button>
              </div>
            </div>
            {pwa.updateBlockedByUnsaved && (
              <p className="text-xs font-semibold text-[#925B38] dark:text-[#FF7800]">
                {strings.status.updateBlockedUnsaved}
              </p>
            )}
          </div>
        )}

        {/* Truthful Storage Error Recovery Banner (never silently falls back to memory or wipes DB) */}
        {storageError && (
          <div
            role="alert"
            className="rounded-2xl border border-[var(--yompaa-danger-border)] bg-[var(--yompaa-danger-surface)] p-4 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yompaa-danger)]"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[var(--yompaa-danger)]">
                    {strings.status.storageErrorTitle}
                  </p>
                  <p className="text-xs text-[var(--yompaa-text)]">{storageError.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStorageError(null)}
                aria-label={strings.common.close}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => void initializeRealStorage()}
              className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3.5 py-2 text-xs font-bold"
            >
              {strings.status.storageRetryButton}
            </button>
          </div>
        )}

        {/* Foreground-Only Cue Banner (when explicitly triggered from Settings diagnostics) */}
        {foregroundCueVisible && (
          <div
            role="status"
            className="rounded-2xl border border-[#0047FF] dark:border-[#BBF500] bg-[var(--yompaa-tint-blue)] dark:bg-[var(--yompaa-surface)] p-4 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--yompaa-link)]" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-bold">{strings.foregroundCue.activeBannerTitle}</p>
                <p className="text-xs text-[var(--yompaa-text-muted)]">
                  {strings.foregroundCue.activeBannerBody}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setForegroundCueVisible(false)}
              className="min-h-[44px] rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-surface)] px-3 py-1.5 text-xs font-bold shrink-0"
            >
              {strings.foregroundCue.dismissButton}
            </button>
          </div>
        )}

        {/* Action Toast */}
        {toastMessage && (
          <div
            role="status"
            className="rounded-xl border border-[var(--yompaa-border)] bg-[var(--yompaa-tint-lime)] px-4 py-2.5 text-xs font-bold text-[#101820] dark:text-[var(--yompaa-text)]"
          >
            {toastMessage}
          </div>
        )}

        {/* Active Route View */}
        {loading ? (
          <div className="space-y-3 py-8" aria-busy="true">
            <div className="h-8 w-48 rounded-xl bg-[var(--yompaa-surface-muted)]" />
            <div className="h-24 w-full rounded-2xl bg-[var(--yompaa-surface-muted)]" />
            <div className="h-32 w-full rounded-2xl bg-[var(--yompaa-surface-muted)]" />
          </div>
        ) : activeTab === 'today' ? (
          <TodayView
            workspaceLabel={activeWorkspaceLabel}
            isDemoMode={isDemoMode}
            todayIso={todayIso}
            selectedDate={selectedDate}
            zone={zone}
            locale={locale}
            strings={strings}
            activities={activities}
            categories={categories}
            tasks={tasks}
            onSelectDate={setSelectedDate}
            onAddActivity={() => {
              setEditingActivity(null);
              setEditorGapContext(null);
              setEditorOpen(true);
            }}
            onAddActivityFromGap={(gap) => {
              if (!gap.canSchedule) return;
              setEditingActivity(null);
              setEditorGapContext(gap);
              setEditorOpen(true);
            }}
            onEditActivity={(act) => {
              setEditingActivity(act);
              setEditorGapContext(null);
              setEditorOpen(true);
            }}
            onDuplicateActivity={(act) => {
              setDuplicateState({ open: true, kind: 'activityCopy', sources: [act] });
            }}
            onDuplicateDay={() => {
              const sources = selectActivitiesForDayCopy(activities, selectedDate, zone);
              setDuplicateState({ open: true, kind: 'dayCopy', sources });
            }}
            onAddTask={() => setTaskModalState({ open: true, mode: 'create', task: null })}
            onEditTask={(task) => setTaskModalState({ open: true, mode: 'edit', task })}
            onScheduleTask={(task) => setTaskModalState({ open: true, mode: 'schedule', task })}
            onReopenTask={(task) => void handleToggleTaskCompletion(task)}
            onResetDemo={() => void handleResetDemo()}
            onClearDemo={() => void handleClearDemo()}
            onExitDemo={() => void handleToggleDemoMode(false)}
          />
        ) : activeTab === 'categories' ? (
          <CategoryManagerView
            workspaceId={currentWorkspaceId}
            categories={categories}
            strings={strings}
            onSaveCategory={handleSaveCategory}
          />
        ) : (
          <SettingsScopeView
            theme={theme}
            locale={locale}
            zone={zone}
            strings={strings}
            workspaces={workspaces}
            activeWorkspaceId={activeWorkspaceId}
            isDemoMode={isDemoMode}
            storageStatus={storageStatus}
            capabilityReport={capabilityReport}
            pwa={pwa}
            onChangeTheme={setTheme}
            onChangeLocale={setLocale}
            onSelectWorkspace={(wsId) => void handleSelectWorkspace(wsId)}
            onCreateWorkspace={handleCreateWorkspace}
            onToggleDemoMode={(enabled) => void handleToggleDemoMode(enabled)}
            onRequestPersistentStorage={handleRequestPersistentStorage}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
            onRecheckCapabilities={() => void inspectRuntimeCapabilities().then(setCapabilityReport)}
            onTriggerForegroundCue={() => setForegroundCueVisible(true)}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={strings.nav.primaryNavLabel}
        className="sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[var(--yompaa-border)] bg-[var(--yompaa-surface)]/95 backdrop-blur-sm px-2 pt-1.5 pb-safe"
      >
        <div className="grid grid-cols-3 gap-1">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[var(--yompaa-action)] text-[var(--yompaa-on-action)]'
                    : 'text-[var(--yompaa-text-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Editor Sheets (rendered at z-50 above bottom nav) */}
      <ActivityEditorSheet
        isOpen={editorOpen}
        workspaceId={currentWorkspaceId}
        zone={zone}
        todayIso={todayIso}
        defaultDate={selectedDate}
        editingActivity={editingActivity}
        gapContext={editorGapContext}
        linkedTask={editingLinkedTask}
        categories={categories}
        existingActivities={activities}
        locale={locale}
        strings={strings}
        onClose={() => {
          setEditorOpen(false);
          setEditingActivity(null);
          setEditorGapContext(null);
          setHasUnsavedEdits(false);
        }}
        onDirtyChange={setHasUnsavedEdits}
        onRevalidateActivities={handleRevalidateActivities}
        onSave={handleSaveActivity}
        onDelete={handleDeleteActivity}
      />

      <DuplicateModal
        isOpen={duplicateState.open}
        kind={duplicateState.kind}
        workspaceId={currentWorkspaceId}
        sourceDate={selectedDate}
        sourceActivities={duplicateState.sources}
        existingActivities={activities}
        zone={zone}
        locale={locale}
        strings={strings}
        onClose={() => setDuplicateState((prev) => ({ ...prev, open: false }))}
        onConfirm={handleConfirmDuplicate}
      />

      <TaskEditorModal
        isOpen={taskModalState.open}
        mode={taskModalState.mode}
        workspaceId={currentWorkspaceId}
        defaultDate={selectedDate}
        zone={zone}
        editingTask={taskModalState.task}
        existingActivities={activities}
        strings={strings}
        onClose={() => setTaskModalState((prev) => ({ ...prev, open: false }))}
        onSaveTask={handleSaveTask}
        onScheduleTask={handleScheduleTask}
        onToggleTaskCompletion={handleToggleTaskCompletion}
        onDeleteTask={handleDeleteTask}
      />
    </div>
  );
}
