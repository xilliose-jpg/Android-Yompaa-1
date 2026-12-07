/**
 * Durable transactional IndexedDB implementation of PlannerRepository (P1).
 * Authority: ARCHITECTURE.md §5; PRD.md YP-01, YP-09; TEST_PLAN.md TC-007, TC-010, TC-011.
 *
 * Guarantees:
 * - Workspace isolation via compound primary keys [workspaceId, entityId] and byWorkspace indexes.
 * - Numbered migrations (v0 -> v1 -> v2) with a recorded migrationJournal; never wipes DB on failure.
 * - Atomic multi-record commits acknowledged ONLY after tx.done resolves.
 * - Optimistic concurrency via localVersion checks inside readwrite transactions (prevents two-tab silent overwrites).
 * - Explicit DomainError surfacing for storage unavailable, quota exceeded, aborted writes, blocked upgrades,
 *   incompatible future schemas, and migration failures (never silently falls back to in-memory storage).
 */

import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb';
import type { PlannerRepository } from '../domain/repositories';
import type { RestoredBackupResult } from '../domain/templates';
import {
  CURRENT_SCHEMA_VERSION,
  DomainError,
  type Activity,
  type Category,
  type CompletionState,
  type CopyOperationRecord,
  type EntityId,
  type Instant,
  type MigrationJournalEntry,
  type OccurrenceException,
  type RoutineSeries,
  type Task,
  type TemplateApplicationRecord,
  type TemplateVersion,
  type Workspace,
} from '../domain/types';

export const YOMPAA_DB_NAME = 'yompaa-planner-db';
export const YOMPAA_DB_SCHEMA_VERSION = 2;

export const STORE_NAMES = {
  workspaces: 'workspaces',
  categories: 'categories',
  activities: 'activities',
  tasks: 'tasks',
  templateVersions: 'templateVersions',
  templateApplications: 'templateApplications',
  copyOperations: 'copyOperations',
  series: 'series',
  exceptions: 'exceptions',
  settings: 'settings',
  migrationJournal: 'migrationJournal',
} as const;

export type FaultPoint =
  | 'migration_v2'
  | 'saveActivity'
  | 'saveActivitiesBatch'
  | 'scheduleTaskWithActivityAtomic'
  | 'saveCopyOperationAtomic'
  | 'restoreWorkspaceAtomic';

export interface IndexedDbRepositoryOptions {
  dbName?: string;
  schemaVersion?: number;
  blockedTimeoutMs?: number;
  onUpgradeBlocked?: () => void;
  onConnectionOutdated?: () => void;
  /** Test-only fault injector to deterministically trigger QuotaExceededError, AbortError, or migration failures. */
  faultInjector?: (point: FaultPoint) => void;
}

function classifyIndexedDbError(err: unknown, fallbackMessage: string): DomainError {
  if (err instanceof DomainError) return err;

  const name = (err as { name?: string } | null)?.name ?? '';
  const message = (err as { message?: string } | null)?.message ?? fallbackMessage;
  const code = (err as { code?: number } | null)?.code;

  if (name === 'QuotaExceededError' || code === 22) {
    return new DomainError(
      'STORAGE_QUOTA_EXCEEDED',
      `Browser storage quota exceeded: ${message}`,
      { originalName: name },
    );
  }
  if (name === 'VersionError') {
    return new DomainError(
      'INCOMPATIBLE_SCHEMA',
      `Local database version is newer than this app supports: ${message}`,
      { originalName: name },
    );
  }
  if (name === 'AbortError') {
    return new DomainError(
      'STORAGE_ABORTED',
      `Storage transaction was aborted before commit: ${message}`,
      { originalName: name },
    );
  }
  if (name === 'SecurityError' || name === 'InvalidStateError' || name === 'UnknownError') {
    return new DomainError(
      'STORAGE_UNAVAILABLE',
      `Local IndexedDB storage is unavailable in this browser context: ${message}`,
      { originalName: name },
    );
  }
  return new DomainError('STORAGE_ABORTED', `${fallbackMessage}: ${message}`, {
    originalName: name,
  });
}

function assertNotDemoWorkspace(workspaceId: EntityId): void {
  if (workspaceId === 'demo' || workspaceId.startsWith('demo-')) {
    throw new DomainError(
      'VALIDATION_ERROR',
      `Workspace "${workspaceId}" is reserved for the isolated synthetic demo scope and cannot be written to real IndexedDB storage.`,
    );
  }
}

function abortTxSafely(tx: { abort: () => void; done: Promise<void> }): void {
  tx.done.catch(() => {
    // Expected AbortError when transaction is explicitly rolled back; handled by caller's thrown error.
  });
  try {
    tx.abort();
  } catch {
    // Transaction may already be inactive or aborting.
  }
}

export class IndexedDbPlannerRepository implements PlannerRepository {
  readonly durabilityKind = 'indexedDbDurable' as const;

  private readonly dbName: string;
  private readonly targetSchemaVersion: number;
  private readonly blockedTimeoutMs: number;
  private readonly onUpgradeBlocked?: () => void;
  private readonly onConnectionOutdated?: () => void;
  private readonly faultInjector?: (point: FaultPoint) => void;

  private dbInstance: IDBPDatabase | null = null;
  private openingPromise: Promise<IDBPDatabase> | null = null;
  private connectionOutdated = false;

  constructor(options: IndexedDbRepositoryOptions = {}) {
    this.dbName = options.dbName ?? YOMPAA_DB_NAME;
    this.targetSchemaVersion = options.schemaVersion ?? YOMPAA_DB_SCHEMA_VERSION;
    this.blockedTimeoutMs = options.blockedTimeoutMs ?? 3000;
    this.onUpgradeBlocked = options.onUpgradeBlocked;
    this.onConnectionOutdated = options.onConnectionOutdated;
    this.faultInjector = options.faultInjector;
  }

  isConnectionOutdated(): boolean {
    return this.connectionOutdated;
  }

  async close(): Promise<void> {
    if (this.dbInstance) {
      this.dbInstance.close();
      this.dbInstance = null;
    }
    this.openingPromise = null;
  }

  private async getDb(): Promise<IDBPDatabase> {
    if (this.connectionOutdated) {
      throw new DomainError(
        'UPGRADE_BLOCKED',
        'A newer tab updated local storage. Reload this tab before saving further changes.',
      );
    }

    if (this.dbInstance) {
      return this.dbInstance;
    }

    if (typeof globalThis.indexedDB === 'undefined') {
      throw new DomainError(
        'STORAGE_UNAVAILABLE',
        'IndexedDB is not available in this browser or runtime context.',
      );
    }

    if (!this.openingPromise) {
      this.openingPromise = this.openDatabaseWithGuards();
    }

    try {
      const db = await this.openingPromise;
      this.dbInstance = db;
      return db;
    } catch (err) {
      this.openingPromise = null;
      throw err;
    }
  }

  private async openDatabaseWithGuards(): Promise<IDBPDatabase> {
    let blockedTimer: ReturnType<typeof setTimeout> | undefined;
    let migrationError: unknown = null;

    const openTask = new Promise<IDBPDatabase>((resolve, reject) => {
      let settled = false;
      const finishResolve = (db: IDBPDatabase) => {
        if (settled) {
          db.close();
          return;
        }
        settled = true;
        if (blockedTimer) clearTimeout(blockedTimer);
        resolve(db);
      };
      const finishReject = (err: unknown) => {
        if (settled) return;
        settled = true;
        if (blockedTimer) clearTimeout(blockedTimer);
        reject(err);
      };

      openDB(this.dbName, this.targetSchemaVersion, {
        upgrade: (db, oldVersion, newVersion, transaction) => {
          try {
            runNumberedMigrations(
              db,
              oldVersion,
              newVersion ?? this.targetSchemaVersion,
              transaction,
              this.faultInjector,
            );
          } catch (err) {
            migrationError = err;
            transaction.done.catch(() => {});
            try {
              transaction.abort();
            } catch {
              // transaction may already be aborting
            }
            throw err;
          }
        },
        blocked: () => {
          this.onUpgradeBlocked?.();
          if (!blockedTimer) {
            blockedTimer = setTimeout(() => {
              finishReject(
                new DomainError(
                  'UPGRADE_BLOCKED',
                  'Database upgrade is blocked by another open Yompaa tab. Close or reload other tabs to continue.',
                ),
              );
            }, this.blockedTimeoutMs);
          }
        },
        blocking: () => {
          // Close obsolete connection promptly so newer tab can complete upgrade safely.
          this.connectionOutdated = true;
          if (this.dbInstance) {
            this.dbInstance.close();
            this.dbInstance = null;
          }
          this.openingPromise = null;
          this.onConnectionOutdated?.();
        },
        terminated: () => {
          this.dbInstance = null;
          this.openingPromise = null;
        },
      })
        .then(finishResolve)
        .catch((err) => {
          if (migrationError) {
            const detail =
              migrationError instanceof Error ? migrationError.message : String(migrationError);
            finishReject(
              new DomainError(
                'MIGRATION_FAILED',
                `Local storage schema migration failed safely without wiping existing data: ${detail}`,
              ),
            );
            return;
          }
          finishReject(classifyIndexedDbError(err, 'Failed to open local IndexedDB database'));
        });
    });

    return openTask;
  }

  async getMigrationJournal(): Promise<MigrationJournalEntry[]> {
    const db = await this.getDb();
    try {
      const entries = (await db.getAll(STORE_NAMES.migrationJournal)) as MigrationJournalEntry[];
      return entries.sort((a, b) => a.toVersion - b.toVersion || a.recordedAt.localeCompare(b.recordedAt));
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to read migration journal');
    }
  }

  async getSetting<T>(key: string): Promise<T | undefined> {
    const db = await this.getDb();
    try {
      const row = (await db.get(STORE_NAMES.settings, key)) as { key: string; value: T } | undefined;
      return row?.value;
    } catch (err) {
      throw classifyIndexedDbError(err, `Failed to read setting "${key}"`);
    }
  }

  async setSetting<T>(key: string, value: T): Promise<void> {
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.settings, 'readwrite');
      tx.store.put({ key, value });
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, `Failed to save setting "${key}"`);
    }
  }

  async listWorkspaces(): Promise<Workspace[]> {
    const db = await this.getDb();
    try {
      const rows = (await db.getAll(STORE_NAMES.workspaces)) as Workspace[];
      return rows.sort((a, b) => a.id.localeCompare(b.id));
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list workspaces');
    }
  }

  async getWorkspace(workspaceId: EntityId): Promise<Workspace | undefined> {
    const db = await this.getDb();
    try {
      return (await db.get(STORE_NAMES.workspaces, workspaceId)) as Workspace | undefined;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to read workspace');
    }
  }

  async saveWorkspace(workspace: Workspace): Promise<void> {
    assertNotDemoWorkspace(workspace.id);
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.workspaces, 'readwrite');
      const existing = (await tx.store.get(workspace.id)) as Workspace | undefined;
      tx.store.put({
        ...workspace,
        localVersion: (existing?.localVersion ?? 0) + 1,
      });
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to save workspace');
    }
  }

  async listCategories(workspaceId: EntityId): Promise<Category[]> {
    const db = await this.getDb();
    try {
      return (await db.getAllFromIndex(
        STORE_NAMES.categories,
        'byWorkspace',
        workspaceId,
      )) as Category[];
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list categories');
    }
  }

  async saveCategory(category: Category, expectedLocalVersion?: number): Promise<Category> {
    assertNotDemoWorkspace(category.workspaceId);
    const db = await this.getDb();
    const tx = db.transaction(STORE_NAMES.categories, 'readwrite');
    try {
      const existing = (await tx.store.get([category.workspaceId, category.id])) as
        | Category
        | undefined;

      if (expectedLocalVersion !== undefined) {
        const currentVer = existing?.localVersion ?? (existing ? 1 : 0);
        if (currentVer !== expectedLocalVersion) {
          throw new DomainError(
            'VERSION_CONFLICT',
            `Category "${category.id}" was updated elsewhere (expected v${expectedLocalVersion}, found v${currentVer}).`,
            { entityType: 'category', entityId: category.id, current: existing },
          );
        }
      }

      const saved: Category = {
        ...category,
        defaultReminder: { ...category.defaultReminder },
        sharingSuggestion: { ...category.sharingSuggestion },
        localVersion: (existing?.localVersion ?? 0) + 1,
      };
      tx.store.put(saved);
      await tx.done;
      return saved;
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to save category');
    }
  }

  async listActivities(workspaceId: EntityId): Promise<Activity[]> {
    const db = await this.getDb();
    try {
      return (await db.getAllFromIndex(
        STORE_NAMES.activities,
        'byWorkspace',
        workspaceId,
      )) as Activity[];
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list activities');
    }
  }

  async getActivity(workspaceId: EntityId, activityId: EntityId): Promise<Activity | undefined> {
    const db = await this.getDb();
    try {
      return (await db.get(STORE_NAMES.activities, [workspaceId, activityId])) as
        | Activity
        | undefined;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to read activity');
    }
  }

  async saveActivity(activity: Activity, expectedLocalVersion?: number): Promise<Activity> {
    assertNotDemoWorkspace(activity.workspaceId);
    const db = await this.getDb();
    const tx = db.transaction(STORE_NAMES.activities, 'readwrite');
    try {
      const existing = (await tx.store.get([activity.workspaceId, activity.id])) as
        | Activity
        | undefined;

      if (expectedLocalVersion !== undefined) {
        const currentVer = existing?.localVersion ?? (existing ? 1 : 0);
        if (currentVer !== expectedLocalVersion) {
          throw new DomainError(
            'VERSION_CONFLICT',
            `Activity "${activity.id}" was updated in another tab (expected v${expectedLocalVersion}, found v${currentVer}).`,
            { entityType: 'activity', entityId: activity.id, current: existing },
          );
        }
      }

      const saved: Activity = {
        ...activity,
        schedule:
          activity.schedule.kind === 'timed' ? { ...activity.schedule } : { ...activity.schedule },
        reminder: { ...activity.reminder },
        localVersion: (existing?.localVersion ?? 0) + 1,
      };

      await tx.store.put(saved);
      this.faultInjector?.('saveActivity');
      await tx.done;
      return saved;
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to save activity');
    }
  }

  async saveActivitiesBatch(activities: readonly Activity[]): Promise<void> {
    if (activities.length === 0) return;
    for (const a of activities) assertNotDemoWorkspace(a.workspaceId);

    const db = await this.getDb();
    const tx = db.transaction(STORE_NAMES.activities, 'readwrite');
    try {
      for (const act of activities) {
        const existing = (await tx.store.get([act.workspaceId, act.id])) as Activity | undefined;
        await tx.store.put({
          ...act,
          localVersion: (existing?.localVersion ?? 0) + 1,
        });
      }
      this.faultInjector?.('saveActivitiesBatch');
      await tx.done;
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to save activities batch');
    }
  }

  async deleteActivity(workspaceId: EntityId, activityId: EntityId): Promise<void> {
    assertNotDemoWorkspace(workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.activities, 'readwrite');
      tx.store.delete([workspaceId, activityId]);
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to delete activity');
    }
  }

  async deleteActivityAndHandleTask(
    workspaceId: EntityId,
    activityId: EntityId,
    linkedTaskAction: 'keepUnscheduled' | 'deleteTask',
  ): Promise<void> {
    assertNotDemoWorkspace(workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction([STORE_NAMES.activities, STORE_NAMES.tasks], 'readwrite');
      const actStore = tx.objectStore(STORE_NAMES.activities);
      const taskStore = tx.objectStore(STORE_NAMES.tasks);

      actStore.delete([workspaceId, activityId]);
      const workspaceTasks = (await taskStore.index('byWorkspace').getAll(workspaceId)) as Task[];
      for (const task of workspaceTasks) {
        if (task.linkedActivityId === activityId) {
          if (linkedTaskAction === 'deleteTask') {
            taskStore.delete([workspaceId, task.id]);
          } else {
            taskStore.put({
              ...task,
              linkedActivityId: undefined,
              localVersion: (task.localVersion ?? 1) + 1,
            });
          }
        }
      }
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to delete activity and update linked task');
    }
  }

  async scheduleTaskWithActivityAtomic(
    task: Task,
    activity: Activity,
  ): Promise<{ task: Task; activity: Activity }> {
    assertNotDemoWorkspace(task.workspaceId);
    assertNotDemoWorkspace(activity.workspaceId);
    if (task.workspaceId !== activity.workspaceId) {
      throw new DomainError('VALIDATION_ERROR', 'Task and activity must belong to the same workspace.');
    }

    const db = await this.getDb();
    const tx = db.transaction([STORE_NAMES.tasks, STORE_NAMES.activities], 'readwrite');
    try {
      const taskStore = tx.objectStore(STORE_NAMES.tasks);
      const actStore = tx.objectStore(STORE_NAMES.activities);

      const existingTask = (await taskStore.get([task.workspaceId, task.id])) as Task | undefined;
      const existingAct = (await actStore.get([activity.workspaceId, activity.id])) as
        | Activity
        | undefined;

      const savedActivity: Activity = {
        ...activity,
        completion: task.completed ? 'done' : activity.completion,
        localVersion: (existingAct?.localVersion ?? 0) + 1,
      };
      const savedTask: Task = {
        ...task,
        linkedActivityId: savedActivity.id,
        completed: savedActivity.completion === 'done',
        localVersion: (existingTask?.localVersion ?? 0) + 1,
      };

      await actStore.put(savedActivity);
      await taskStore.put(savedTask);
      this.faultInjector?.('scheduleTaskWithActivityAtomic');
      await tx.done;

      return { task: savedTask, activity: savedActivity };
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to schedule task atomically');
    }
  }

  async toggleTaskCompletionAtomic(
    workspaceId: EntityId,
    taskId: EntityId,
    completed: boolean,
    expectedTaskVersion?: number,
  ): Promise<{ task: Task; activity?: Activity }> {
    assertNotDemoWorkspace(workspaceId);
    const db = await this.getDb();
    const tx = db.transaction([STORE_NAMES.tasks, STORE_NAMES.activities], 'readwrite');
    try {
      const taskStore = tx.objectStore(STORE_NAMES.tasks);
      const actStore = tx.objectStore(STORE_NAMES.activities);

      const existingTask = (await taskStore.get([workspaceId, taskId])) as Task | undefined;
      if (!existingTask) {
        throw new DomainError('VALIDATION_ERROR', `Task "${taskId}" was not found.`);
      }
      if (
        expectedTaskVersion !== undefined &&
        (existingTask.localVersion ?? 1) !== expectedTaskVersion
      ) {
        throw new DomainError(
          'VERSION_CONFLICT',
          `Task "${taskId}" was updated in another tab.`,
          { entityType: 'task', entityId: taskId, current: existingTask },
        );
      }

      const savedTask: Task = {
        ...existingTask,
        completed,
        localVersion: (existingTask.localVersion ?? 1) + 1,
      };
      taskStore.put(savedTask);

      let savedActivity: Activity | undefined;
      if (savedTask.linkedActivityId) {
        const linked = (await actStore.get([workspaceId, savedTask.linkedActivityId])) as
          | Activity
          | undefined;
        if (linked) {
          savedActivity = {
            ...linked,
            completion: completed ? 'done' : 'planned',
            localVersion: (linked.localVersion ?? 1) + 1,
          };
          actStore.put(savedActivity);
        }
      }

      await tx.done;
      return { task: savedTask, activity: savedActivity };
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to toggle task completion');
    }
  }

  async toggleActivityCompletionAtomic(
    workspaceId: EntityId,
    activityId: EntityId,
    completion: CompletionState,
    expectedActivityVersion?: number,
  ): Promise<{ activity: Activity; task?: Task }> {
    assertNotDemoWorkspace(workspaceId);
    const db = await this.getDb();
    const tx = db.transaction([STORE_NAMES.activities, STORE_NAMES.tasks], 'readwrite');
    try {
      const actStore = tx.objectStore(STORE_NAMES.activities);
      const taskStore = tx.objectStore(STORE_NAMES.tasks);

      const existingAct = (await actStore.get([workspaceId, activityId])) as Activity | undefined;
      if (!existingAct) {
        throw new DomainError('VALIDATION_ERROR', `Activity "${activityId}" was not found.`);
      }
      if (
        expectedActivityVersion !== undefined &&
        (existingAct.localVersion ?? 1) !== expectedActivityVersion
      ) {
        throw new DomainError(
          'VERSION_CONFLICT',
          `Activity "${activityId}" was updated in another tab.`,
          { entityType: 'activity', entityId: activityId, current: existingAct },
        );
      }

      const savedActivity: Activity = {
        ...existingAct,
        completion,
        localVersion: (existingAct.localVersion ?? 1) + 1,
      };
      actStore.put(savedActivity);

      let savedTask: Task | undefined;
      const tasks = (await taskStore.index('byWorkspace').getAll(workspaceId)) as Task[];
      for (const t of tasks) {
        if (t.linkedActivityId === activityId) {
          savedTask = {
            ...t,
            completed: completion === 'done',
            localVersion: (t.localVersion ?? 1) + 1,
          };
          taskStore.put(savedTask);
        }
      }

      await tx.done;
      return { activity: savedActivity, task: savedTask };
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to toggle activity completion');
    }
  }

  async listTasks(workspaceId: EntityId): Promise<Task[]> {
    const db = await this.getDb();
    try {
      return (await db.getAllFromIndex(STORE_NAMES.tasks, 'byWorkspace', workspaceId)) as Task[];
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list tasks');
    }
  }

  async saveTask(task: Task, expectedLocalVersion?: number): Promise<Task> {
    assertNotDemoWorkspace(task.workspaceId);
    const db = await this.getDb();
    const tx = db.transaction(STORE_NAMES.tasks, 'readwrite');
    try {
      const existing = (await tx.store.get([task.workspaceId, task.id])) as Task | undefined;

      if (expectedLocalVersion !== undefined) {
        const currentVer = existing?.localVersion ?? (existing ? 1 : 0);
        if (currentVer !== expectedLocalVersion) {
          throw new DomainError(
            'VERSION_CONFLICT',
            `Task "${task.id}" was updated in another tab (expected v${expectedLocalVersion}, found v${currentVer}).`,
            { entityType: 'task', entityId: task.id, current: existing },
          );
        }
      }

      const saved: Task = {
        ...task,
        localVersion: (existing?.localVersion ?? 0) + 1,
      };
      tx.store.put(saved);
      await tx.done;
      return saved;
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to save task');
    }
  }

  async deleteTask(workspaceId: EntityId, taskId: EntityId): Promise<void> {
    assertNotDemoWorkspace(workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.tasks, 'readwrite');
      tx.store.delete([workspaceId, taskId]);
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to delete task');
    }
  }

  async listTemplateVersions(workspaceId: EntityId): Promise<TemplateVersion[]> {
    const db = await this.getDb();
    try {
      return (await db.getAllFromIndex(
        STORE_NAMES.templateVersions,
        'byWorkspace',
        workspaceId,
      )) as TemplateVersion[];
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list template versions');
    }
  }

  async saveTemplateVersion(version: TemplateVersion): Promise<void> {
    assertNotDemoWorkspace(version.workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.templateVersions, 'readwrite');
      tx.store.put(version);
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to save template version');
    }
  }

  async getTemplateApplication(
    workspaceId: EntityId,
    applicationId: EntityId,
  ): Promise<TemplateApplicationRecord | undefined> {
    const db = await this.getDb();
    try {
      return (await db.get(STORE_NAMES.templateApplications, [
        workspaceId,
        applicationId,
      ])) as TemplateApplicationRecord | undefined;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to read template application record');
    }
  }

  async saveTemplateApplicationAtomic(
    record: TemplateApplicationRecord,
    activities: readonly Activity[],
  ): Promise<void> {
    assertNotDemoWorkspace(record.workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction(
        [STORE_NAMES.templateApplications, STORE_NAMES.activities],
        'readwrite',
      );
      const appStore = tx.objectStore(STORE_NAMES.templateApplications);
      const actStore = tx.objectStore(STORE_NAMES.activities);

      appStore.put(record);
      for (const act of activities) {
        actStore.put({ ...act, localVersion: act.localVersion ?? 1 });
      }
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to commit template application');
    }
  }

  async getCopyOperation(
    workspaceId: EntityId,
    operationId: EntityId,
  ): Promise<CopyOperationRecord | undefined> {
    const db = await this.getDb();
    try {
      return (await db.get(STORE_NAMES.copyOperations, [workspaceId, operationId])) as
        | CopyOperationRecord
        | undefined;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to read copy operation record');
    }
  }

  async saveCopyOperationAtomic(
    record: CopyOperationRecord,
    activities: readonly Activity[],
  ): Promise<void> {
    assertNotDemoWorkspace(record.workspaceId);
    const db = await this.getDb();
    const tx = db.transaction([STORE_NAMES.copyOperations, STORE_NAMES.activities], 'readwrite');
    try {
      const copyStore = tx.objectStore(STORE_NAMES.copyOperations);
      const actStore = tx.objectStore(STORE_NAMES.activities);

      await copyStore.put(record);
      for (const act of activities) {
        await actStore.put({ ...act, localVersion: act.localVersion ?? 1 });
      }
      this.faultInjector?.('saveCopyOperationAtomic');
      await tx.done;
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to commit duplication operation');
    }
  }

  async listRoutineSeries(workspaceId: EntityId): Promise<RoutineSeries[]> {
    const db = await this.getDb();
    try {
      return (await db.getAllFromIndex(
        STORE_NAMES.series,
        'byWorkspace',
        workspaceId,
      )) as RoutineSeries[];
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list routine series');
    }
  }

  async saveRoutineSeries(series: RoutineSeries): Promise<void> {
    assertNotDemoWorkspace(series.workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.series, 'readwrite');
      tx.store.put(series);
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to save routine series');
    }
  }

  async listOccurrenceExceptions(workspaceId: EntityId): Promise<OccurrenceException[]> {
    const db = await this.getDb();
    try {
      return (await db.getAllFromIndex(
        STORE_NAMES.exceptions,
        'byWorkspace',
        workspaceId,
      )) as OccurrenceException[];
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to list occurrence exceptions');
    }
  }

  async saveOccurrenceException(exception: OccurrenceException): Promise<void> {
    assertNotDemoWorkspace(exception.workspaceId);
    const db = await this.getDb();
    try {
      const tx = db.transaction(STORE_NAMES.exceptions, 'readwrite');
      tx.store.put(exception);
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to save occurrence exception');
    }
  }

  async restoreWorkspaceAtomic(
    workspace: Workspace,
    restored: RestoredBackupResult,
  ): Promise<void> {
    assertNotDemoWorkspace(workspace.id);
    const db = await this.getDb();
    const tx = db.transaction(
      [
        STORE_NAMES.workspaces,
        STORE_NAMES.categories,
        STORE_NAMES.activities,
        STORE_NAMES.tasks,
        STORE_NAMES.templateVersions,
        STORE_NAMES.series,
        STORE_NAMES.exceptions,
      ],
      'readwrite',
    );
    try {
      const wsStore = tx.objectStore(STORE_NAMES.workspaces);
      const existing = await wsStore.get(workspace.id);
      if (existing) {
        throw new DomainError(
          'VALIDATION_ERROR',
          `Restore target workspace "${workspace.id}" already exists; backups must restore into a brand-new separate workspace.`,
        );
      }

      await wsStore.put({ ...workspace, localVersion: 1 });
      const catStore = tx.objectStore(STORE_NAMES.categories);
      for (const c of restored.categories) await catStore.put({ ...c, localVersion: 1 });

      const actStore = tx.objectStore(STORE_NAMES.activities);
      for (const a of restored.activities) await actStore.put({ ...a, localVersion: 1 });

      const taskStore = tx.objectStore(STORE_NAMES.tasks);
      for (const t of restored.tasks) await taskStore.put({ ...t, localVersion: 1 });

      const tvStore = tx.objectStore(STORE_NAMES.templateVersions);
      for (const tv of restored.templateVersions) await tvStore.put(tv);

      const serStore = tx.objectStore(STORE_NAMES.series);
      for (const s of restored.series) await serStore.put(s);

      const exStore = tx.objectStore(STORE_NAMES.exceptions);
      for (const e of restored.exceptions) await exStore.put(e);

      this.faultInjector?.('restoreWorkspaceAtomic');
      await tx.done;
    } catch (err) {
      abortTxSafely(tx);
      throw classifyIndexedDbError(err, 'Failed to restore backup into new workspace');
    }
  }

  async clearWorkspace(workspaceId: EntityId): Promise<void> {
    assertNotDemoWorkspace(workspaceId);
    const db = await this.getDb();
    try {
      const scopedStores = [
        STORE_NAMES.categories,
        STORE_NAMES.activities,
        STORE_NAMES.tasks,
        STORE_NAMES.templateVersions,
        STORE_NAMES.templateApplications,
        STORE_NAMES.copyOperations,
        STORE_NAMES.series,
        STORE_NAMES.exceptions,
      ] as const;

      const tx = db.transaction([...scopedStores], 'readwrite');
      for (const storeName of scopedStores) {
        const store = tx.objectStore(storeName);
        const keys = await store.index('byWorkspace').getAllKeys(workspaceId);
        for (const key of keys) {
          store.delete(key);
        }
      }
      await tx.done;
    } catch (err) {
      throw classifyIndexedDbError(err, 'Failed to clear workspace');
    }
  }
}

/**
 * Numbered, additive schema migrations executed inside IndexedDB's versionchange transaction.
 * Any thrown error aborts the versionchange transaction automatically, preserving prior version data intact.
 */
function runNumberedMigrations(
  db: IDBPDatabase,
  oldVersion: number,
  newVersion: number,
  transaction: IDBPTransaction<unknown, ArrayLike<string>, 'versionchange'>,
  faultInjector?: (point: FaultPoint) => void,
): void {
  const nowIso = new Date().toISOString();

  if (oldVersion < 1 && newVersion >= 1) {
    if (!db.objectStoreNames.contains(STORE_NAMES.workspaces)) {
      db.createObjectStore(STORE_NAMES.workspaces, { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.categories)) {
      const store = db.createObjectStore(STORE_NAMES.categories, {
        keyPath: ['workspaceId', 'id'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.activities)) {
      const store = db.createObjectStore(STORE_NAMES.activities, {
        keyPath: ['workspaceId', 'id'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.tasks)) {
      const store = db.createObjectStore(STORE_NAMES.tasks, {
        keyPath: ['workspaceId', 'id'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.templateVersions)) {
      const store = db.createObjectStore(STORE_NAMES.templateVersions, {
        keyPath: ['workspaceId', 'id'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.templateApplications)) {
      const store = db.createObjectStore(STORE_NAMES.templateApplications, {
        keyPath: ['workspaceId', 'applicationId'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.series)) {
      const store = db.createObjectStore(STORE_NAMES.series, {
        keyPath: ['workspaceId', 'id'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.exceptions)) {
      const store = db.createObjectStore(STORE_NAMES.exceptions, {
        keyPath: ['workspaceId', 'occurrenceKey'],
      });
      store.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.settings)) {
      db.createObjectStore(STORE_NAMES.settings, { keyPath: 'key' });
    }
    if (!db.objectStoreNames.contains(STORE_NAMES.migrationJournal)) {
      db.createObjectStore(STORE_NAMES.migrationJournal, { keyPath: 'id' });
    }

    const journal = transaction.objectStore(STORE_NAMES.migrationJournal);
    const v1Entry: MigrationJournalEntry = {
      id: `v0_to_v1_${nowIso}`,
      fromVersion: 0,
      toVersion: 1,
      status: 'completed',
      recordedAt: nowIso,
      note: 'Created core Yompaa local stores with workspace isolation.',
    };
    journal.put(v1Entry);
  }

  if (oldVersion < 2 && newVersion >= 2) {
    // Allow deterministic test simulation of migration failure before completing v2.
    faultInjector?.('migration_v2');

    if (!db.objectStoreNames.contains(STORE_NAMES.copyOperations)) {
      const copyStore = db.createObjectStore(STORE_NAMES.copyOperations, {
        keyPath: ['workspaceId', 'operationId'],
      });
      copyStore.createIndex('byWorkspace', 'workspaceId', { unique: false });
    }

    // Backfill localVersion = 1 for any v1 records during v1 -> v2 upgrade.
    if (oldVersion === 1) {
      const backfillStores = [
        STORE_NAMES.workspaces,
        STORE_NAMES.categories,
        STORE_NAMES.activities,
        STORE_NAMES.tasks,
      ] as const;

      for (const storeName of backfillStores) {
        if (!db.objectStoreNames.contains(storeName)) continue;
        const store = transaction.objectStore(storeName);
        void store.openCursor().then(async function iterate(cursor) {
          if (!cursor) return;
          const val = cursor.value as { localVersion?: number };
          if (typeof val.localVersion !== 'number') {
            cursor.update({ ...val, localVersion: 1 });
          }
          const next = await cursor.continue();
          if (next) await iterate(next);
        });
      }
    }

    const journal = transaction.objectStore(STORE_NAMES.migrationJournal);
    const v2Entry: MigrationJournalEntry = {
      id: `v${oldVersion}_to_v2_${nowIso}`,
      fromVersion: oldVersion,
      toVersion: 2,
      status: 'completed',
      recordedAt: nowIso,
      note: 'Added copyOperations store and localVersion concurrency field.',
    };
    journal.put(v2Entry);
  }
}

export const DEFAULT_LOCAL_WORKSPACE_ID = 'local-default';

/**
 * Ensures at least one real local workspace exists.
 * Starts completely empty — NEVER seeds synthetic P0 demo activities into a real workspace.
 */
export async function ensureDefaultRealWorkspace(
  repo: PlannerRepository,
  now: Instant,
  defaultLabel: string,
): Promise<Workspace[]> {
  const existing = (await repo.listWorkspaces()).filter((w) => w.kind !== 'demo');
  if (existing.length > 0) {
    return existing;
  }

  const initial: Workspace = {
    id: DEFAULT_LOCAL_WORKSPACE_ID,
    kind: 'localOnly',
    label: defaultLabel,
    cloudSyncOptedIn: false,
    createdAt: now,
    localVersion: 1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  await repo.saveWorkspace(initial);
  return [initial];
}

export interface StoragePersistenceStatus {
  supported: boolean;
  persisted: boolean | null;
  usageBytes: number | null;
  quotaBytes: number | null;
}

export async function inspectStoragePersistence(): Promise<StoragePersistenceStatus> {
  if (typeof navigator === 'undefined' || !navigator.storage) {
    return { supported: false, persisted: null, usageBytes: null, quotaBytes: null };
  }
  let persisted: boolean | null = null;
  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;

  try {
    if (typeof navigator.storage.persisted === 'function') {
      persisted = await navigator.storage.persisted();
    }
  } catch {
    persisted = null;
  }

  try {
    if (typeof navigator.storage.estimate === 'function') {
      const est = await navigator.storage.estimate();
      usageBytes = typeof est.usage === 'number' ? est.usage : null;
      quotaBytes = typeof est.quota === 'number' ? est.quota : null;
    }
  } catch {
    // ignore estimate restriction
  }

  return {
    supported: typeof navigator.storage.persist === 'function',
    persisted,
    usageBytes,
    quotaBytes,
  };
}

export async function requestPersistentStorageSafe(): Promise<StoragePersistenceStatus> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.persist === 'function'
  ) {
    try {
      await navigator.storage.persist();
    } catch {
      // ignore rejection; inspectStoragePersistence below reports actual observed result
    }
  }
  return inspectStoragePersistence();
}
