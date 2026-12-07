/**
 * P1 Durable Local Daily Planner integration test suite (Node + fake-indexeddb).
 * Authority: TEST_PLAN.md TC-001–011, TC-057; ARCHITECTURE.md §5.
 *
 * NOTE: Uses fake-indexeddb as a spec-compliant IndexedDB implementation in Node.
 * Real-browser IndexedDB reload/reopen and multi-tab checks are verified separately in Chromium.
 */

import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  exportWorkspacePersonalBackup,
  importPersonalBackupIntoNewWorkspaceAtomic,
  validateAndPreviewPersonalBackup,
} from '../domain/backup';
import {
  executeDuplicationIdempotent,
  previewDuplication,
  selectActivitiesForDayCopy,
} from '../domain/duplication';
import { buildOccurrenceKey } from '../domain/recurrence';
import {
  createAllDaySchedule,
  createTimedSchedule,
  formatInstantInZone,
  schedulesOverlap,
} from '../domain/time';
import { deriveDayTimeline } from '../domain/timeline';
import {
  CURRENT_SCHEMA_VERSION,
  DomainError,
  type Activity,
  type Category,
  type OccurrenceException,
  type RoutineSeries,
  type Task,
  type Workspace,
} from '../domain/types';
import {
  ensureDefaultRealWorkspace,
  IndexedDbPlannerRepository,
  STORE_NAMES,
} from './indexedDbRepository';

const ZONE = 'Asia/Bangkok';
const NOW = '2026-11-26T08:00:00.000Z';

function uniqueDbName(prefix: string): string {
  return `yompaa_test_${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeCounterId() {
  let n = 0;
  return (prefix: string) => `${prefix}_${++n}`;
}

test('TC-001/TC-002/TC-006: Empty real workspace start, timed/all-day/overnight CRUD, and reopen persistence', async () => {
  const dbName = uniqueDbName('crud_reopen');
  const repo1 = new IndexedDbPlannerRepository({ dbName });

  const workspaces = await ensureDefaultRealWorkspace(repo1, NOW, 'ตารางของฉัน');
  assert.equal(workspaces.length, 1);
  const wsId = workspaces[0].id;
  assert.equal(workspaces[0].kind, 'localOnly');
  assert.equal(workspaces[0].cloudSyncOptedIn, false);

  // Real workspace starts completely empty (never seeded with synthetic P0 demo items)
  assert.deepEqual(await repo1.listActivities(wsId), []);
  assert.deepEqual(await repo1.listTasks(wsId), []);
  assert.deepEqual(await repo1.listCategories(wsId), []);

  // Demo workspace IDs are strictly forbidden in real IndexedDB repository
  await assert.rejects(
    () =>
      repo1.saveWorkspace({
        id: 'demo',
        kind: 'demo',
        label: 'Demo',
        cloudSyncOptedIn: false,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'VALIDATION_ERROR',
  );

  // Create timed, adjacent timed, all-day, and overnight (23:30 -> 00:30) blocks
  const timed1: Activity = {
    id: 'act_timed_1',
    workspaceId: wsId,
    title: 'โฟกัสงานออกแบบ',
    schedule: createTimedSchedule('2026-11-26', '09:00', '2026-11-26', '10:30', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: true, offsetMinutes: 15 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const adjacent: Activity = {
    id: 'act_adjacent',
    workspaceId: wsId,
    title: 'สรุปงานต่อทันที',
    schedule: createTimedSchedule('2026-11-26', '10:30', '2026-11-26', '11:30', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 10 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const overnight: Activity = {
    id: 'act_overnight',
    workspaceId: wsId,
    title: 'อัปเดตระบบรอบดึก',
    schedule: createTimedSchedule('2026-11-26', '23:30', '2026-11-27', '00:30', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 10 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const allDay: Activity = {
    id: 'act_allday',
    workspaceId: wsId,
    title: 'วันหยุดพักผ่อน',
    schedule: createAllDaySchedule('2026-11-26', 1, ZONE),
    busy: false,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // Adjacent half-open blocks [09:00, 10:30) and [10:30, 11:30) do NOT overlap
  assert.equal(schedulesOverlap(timed1.schedule, adjacent.schedule), false);

  // Overnight start and end local dates are explicit
  assert.equal(overnight.schedule.kind, 'timed');
  assert.equal(formatInstantInZone(overnight.schedule.start, ZONE).localDate, '2026-11-26');
  assert.equal(formatInstantInZone(overnight.schedule.end, ZONE).localDate, '2026-11-27');

  const savedTimed = await repo1.saveActivity(timed1);
  assert.equal(savedTimed.localVersion, 1);
  await repo1.saveActivity(adjacent);
  await repo1.saveActivity(overnight);
  await repo1.saveActivity(allDay);

  // Close DB handle and reopen a fresh repository instance on the same database name
  await repo1.close();
  const repo2 = new IndexedDbPlannerRepository({ dbName });

  const reloaded = await repo2.listActivities(wsId);
  assert.equal(reloaded.length, 4);
  const reloadedOvernight = reloaded.find((a) => a.id === 'act_overnight');
  assert.ok(reloadedOvernight);
  assert.equal(reloadedOvernight.title, 'อัปเดตระบบรอบดึก');
  assert.equal(reloadedOvernight.localVersion, 1);

  const journal = await repo2.getMigrationJournal();
  assert.ok(journal.length >= 2);
  assert.equal(journal[journal.length - 1].toVersion, 2);
  await repo2.close();
});

test('TC-003: Category default snapshot on create, non-destructive edit, and safe archive', async () => {
  const dbName = uniqueDbName('categories');
  const repo = new IndexedDbPlannerRepository({ dbName });
  const [ws] = await ensureDefaultRealWorkspace(repo, NOW, 'My Plan');

  const workCat: Category = {
    id: 'cat_work',
    workspaceId: ws.id,
    label: 'งานโฟกัส',
    colorToken: 'blue',
    icon: 'briefcase',
    defaultDurationMinutes: 60,
    defaultReminder: { enabled: true, offsetMinutes: 15 },
    sharingSuggestion: { suggestedVisibility: 'busyOnly', suggestedOpenToJoin: false },
    archived: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const savedCat = await repo.saveCategory(workCat);

  // Activity snapshots category label/color at creation
  const act: Activity = {
    id: 'act_snap',
    workspaceId: ws.id,
    title: 'เขียนเอกสารสถาปัตยกรรม',
    schedule: createTimedSchedule('2026-11-26', '13:00', '2026-11-26', '14:00', ZONE),
    categoryId: savedCat.id,
    categoryLabelSnapshot: savedCat.label,
    categoryColorSnapshot: savedCat.colorToken,
    busy: true,
    completion: 'planned',
    reminder: { ...savedCat.defaultReminder },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  await repo.saveActivity(act);

  // Rename and archive category later
  await repo.saveCategory(
    {
      ...savedCat,
      label: 'งานเดิม (เก็บถาวร)',
      colorToken: 'orange',
      archived: true,
    },
    savedCat.localVersion,
  );

  // Historical activity keeps its readable snapshot intact
  const historical = await repo.getActivity(ws.id, 'act_snap');
  assert.ok(historical);
  assert.equal(historical.categoryLabelSnapshot, 'งานโฟกัส');
  assert.equal(historical.categoryColorSnapshot, 'blue');
  assert.equal(historical.categoryId, 'cat_work');

  const cats = await repo.listCategories(ws.id);
  assert.equal(cats.find((c) => c.id === 'cat_work')?.archived, true);
  await repo.close();
});

test('TC-004: Task scheduling atomicity, synchronized completion/reopen, and safe linked deletion', async () => {
  const dbName = uniqueDbName('tasks');
  const repo = new IndexedDbPlannerRepository({ dbName });
  const [ws] = await ensureDefaultRealWorkspace(repo, NOW, 'My Plan');

  const task1: Task = {
    id: 'task_1',
    workspaceId: ws.id,
    title: 'ซื้อเมล็ดกาแฟ',
    dueDate: '2026-11-26',
    completed: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const savedTask1 = await repo.saveTask(task1);
  assert.equal(savedTask1.linkedActivityId, undefined);

  // Schedule task atomically into a timed block
  const block1: Activity = {
    id: 'act_from_task_1',
    workspaceId: ws.id,
    title: savedTask1.title,
    schedule: createTimedSchedule('2026-11-26', '15:00', '2026-11-26', '15:30', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 10 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const scheduled = await repo.scheduleTaskWithActivityAtomic(savedTask1, block1);
  assert.equal(scheduled.task.linkedActivityId, block1.id);
  assert.equal(scheduled.activity.completion, 'planned');

  // Complete activity -> linked task becomes completed atomically
  const doneRes = await repo.toggleActivityCompletionAtomic(ws.id, block1.id, 'done');
  assert.equal(doneRes.activity.completion, 'done');
  assert.equal(doneRes.task?.completed, true);

  // Reopen task -> linked activity returns to planned atomically
  const reopenRes = await repo.toggleTaskCompletionAtomic(ws.id, task1.id, false);
  assert.equal(reopenRes.task.completed, false);
  assert.equal(reopenRes.activity?.completion, 'planned');

  // Delete block choosing keepUnscheduled -> block removed, task stays unscheduled
  await repo.deleteActivityAndHandleTask(ws.id, block1.id, 'keepUnscheduled');
  assert.equal(await repo.getActivity(ws.id, block1.id), undefined);
  const remainingTasks = await repo.listTasks(ws.id);
  assert.equal(remainingTasks.length, 1);
  assert.equal(remainingTasks[0].linkedActivityId, undefined);

  // Re-schedule and delete choosing deleteTask -> both removed atomically
  const block2: Activity = { ...block1, id: 'act_from_task_1_b' };
  await repo.scheduleTaskWithActivityAtomic(remainingTasks[0], block2);
  await repo.deleteActivityAndHandleTask(ws.id, block2.id, 'deleteTask');
  assert.equal(await repo.getActivity(ws.id, block2.id), undefined);
  assert.equal((await repo.listTasks(ws.id)).length, 0);

  await repo.close();
});

test('TC-005: Activity & day duplication preview, overlap choices, completion reset, and idempotent retry', async () => {
  const dbName = uniqueDbName('duplication');
  const repo = new IndexedDbPlannerRepository({ dbName });
  const [ws] = await ensureDefaultRealWorkspace(repo, NOW, 'My Plan');

  const srcMorning: Activity = {
    id: 'src_morning',
    workspaceId: ws.id,
    title: 'วิ่งเช้า',
    schedule: createTimedSchedule('2026-11-26', '07:00', '2026-11-26', '08:00', ZONE),
    busy: true,
    completion: 'done', // completion MUST reset to 'planned' on duplicate
    reminder: { enabled: true, offsetMinutes: 10 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const srcOvernight: Activity = {
    id: 'src_overnight',
    workspaceId: ws.id,
    title: 'ตรวจงานดึก',
    schedule: createTimedSchedule('2026-11-26', '23:30', '2026-11-27', '00:30', ZONE),
    busy: true,
    completion: 'done',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  // Existing conflict on target date 2026-11-27 at 07:30–08:30
  const targetExisting: Activity = {
    id: 'existing_target',
    workspaceId: ws.id,
    title: 'นัดหมอ',
    schedule: createTimedSchedule('2026-11-27', '07:30', '2026-11-27', '08:30', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  await repo.saveActivitiesBatch([srcMorning, srcOvernight, targetExisting]);

  const all = await repo.listActivities(ws.id);
  const daySources = selectActivitiesForDayCopy(all, '2026-11-26', ZONE);
  assert.equal(daySources.length, 2);

  const preview = previewDuplication({
    operationId: 'op_day_1',
    workspaceId: ws.id,
    kind: 'dayCopy',
    sourceActivities: daySources,
    targetDate: '2026-11-27',
    zone: ZONE,
    existingActivities: all,
  });
  assert.equal(preview.hasOverlaps, true);
  assert.equal(preview.hasOvernightItems, true);
  assert.deepEqual(preview.items[0].overlappingActivityIds, ['existing_target']);
  assert.equal(preview.items[1].isOvernight, true);
  assert.equal(preview.items[1].resolvedEndDate, '2026-11-28');

  // Execute with 'skip' on overlap: skips morning, creates overnight with reset completion
  const first = await executeDuplicationIdempotent(repo, {
    operationId: 'op_day_1',
    workspaceId: ws.id,
    kind: 'dayCopy',
    sourceActivities: daySources,
    targetDate: '2026-11-27',
    zone: ZONE,
    defaultConflictPolicy: 'skip',
    now: NOW,
  });
  assert.equal(first.wasIdempotentRetry, false);
  assert.equal(first.createdActivities.length, 1);
  assert.equal(first.createdActivities[0].completion, 'planned');
  assert.notEqual(first.createdActivities[0].id, srcOvernight.id);
  assert.deepEqual(first.record.skippedSourceIds, ['src_morning']);

  // Idempotent retry with same operationId + same payload creates zero extra items
  const retry = await executeDuplicationIdempotent(repo, {
    operationId: 'op_day_1',
    workspaceId: ws.id,
    kind: 'dayCopy',
    sourceActivities: daySources,
    targetDate: '2026-11-27',
    zone: ZONE,
    defaultConflictPolicy: 'skip',
    now: NOW,
  });
  assert.equal(retry.wasIdempotentRetry, true);
  assert.equal(retry.createdActivities.length, 1);
  assert.equal((await repo.listActivities(ws.id)).length, 4); // 3 original + 1 copied

  // Reusing same operationId with different payload throws IDEMPOTENCY_CONFLICT
  await assert.rejects(
    () =>
      executeDuplicationIdempotent(repo, {
        operationId: 'op_day_1',
        workspaceId: ws.id,
        kind: 'dayCopy',
        sourceActivities: daySources,
        targetDate: '2026-11-28',
        zone: ZONE,
        defaultConflictPolicy: 'keepOverlap',
        now: NOW,
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'IDEMPOTENCY_CONFLICT',
  );

  await repo.close();
});

test('TC-007: Simulated QuotaExceededError & aborted multi-record writes leave zero partial corruption', async () => {
  const dbName = uniqueDbName('fault_quota');
  let failMode: 'none' | 'quota' | 'abort' = 'none';

  const repo = new IndexedDbPlannerRepository({
    dbName,
    faultInjector: (point) => {
      if (failMode === 'quota' && point === 'scheduleTaskWithActivityAtomic') {
        const err = new Error('Simulated storage full');
        err.name = 'QuotaExceededError';
        throw err;
      }
      if (failMode === 'abort' && point === 'saveCopyOperationAtomic') {
        const err = new Error('Simulated transaction abort');
        err.name = 'AbortError';
        throw err;
      }
    },
  });

  const [ws] = await ensureDefaultRealWorkspace(repo, NOW, 'My Plan');
  const existingTask = await repo.saveTask({
    id: 't_keep',
    workspaceId: ws.id,
    title: 'งานสำคัญ',
    completed: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });

  // Trigger QuotaExceededError mid-transaction during scheduleTaskWithActivityAtomic
  failMode = 'quota';
  await assert.rejects(
    () =>
      repo.scheduleTaskWithActivityAtomic(existingTask, {
        id: 'act_should_rollback',
        workspaceId: ws.id,
        title: existingTask.title,
        schedule: createTimedSchedule('2026-11-26', '10:00', '2026-11-26', '11:00', ZONE),
        busy: true,
        completion: 'planned',
        reminder: { enabled: false, offsetMinutes: 0 },
        schemaVersion: CURRENT_SCHEMA_VERSION,
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'STORAGE_QUOTA_EXCEEDED',
  );

  // Verify transaction rolled back completely: no activity written, task still unlinked
  failMode = 'none';
  assert.equal((await repo.listActivities(ws.id)).length, 0);
  const reloadedTask = (await repo.listTasks(ws.id))[0];
  assert.equal(reloadedTask.linkedActivityId, undefined);

  // Seed one activity and simulate abort during day copy
  const srcAct = await repo.saveActivity({
    id: 'act_src_ok',
    workspaceId: ws.id,
    title: 'ประชุมเช้า',
    schedule: createTimedSchedule('2026-11-26', '09:00', '2026-11-26', '10:00', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });

  failMode = 'abort';
  await assert.rejects(
    () =>
      executeDuplicationIdempotent(repo, {
        operationId: 'op_aborted',
        workspaceId: ws.id,
        kind: 'activityCopy',
        sourceActivities: [srcAct],
        targetDate: '2026-11-27',
        zone: ZONE,
        defaultConflictPolicy: 'keepOverlap',
        now: NOW,
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'STORAGE_ABORTED',
  );

  // Zero copy record and zero copied activity left behind
  failMode = 'none';
  assert.equal(await repo.getCopyOperation(ws.id, 'op_aborted'), undefined);
  assert.equal((await repo.listActivities(ws.id)).length, 1);

  await repo.close();
});

test('TC-010: Seeded v1->v2 migration preserves data, failed migration does not wipe DB, future schema & blocked upgrades rejected safely', async () => {
  const seedV1Database = async (name: string) => {
    const db = await openDB(name, 1, {
      upgrade(udb) {
        udb.createObjectStore(STORE_NAMES.workspaces, { keyPath: 'id' });
        const actStore = udb.createObjectStore(STORE_NAMES.activities, {
          keyPath: ['workspaceId', 'id'],
        });
        actStore.createIndex('byWorkspace', 'workspaceId');
        const catStore = udb.createObjectStore(STORE_NAMES.categories, {
          keyPath: ['workspaceId', 'id'],
        });
        catStore.createIndex('byWorkspace', 'workspaceId');
        const taskStore = udb.createObjectStore(STORE_NAMES.tasks, {
          keyPath: ['workspaceId', 'id'],
        });
        taskStore.createIndex('byWorkspace', 'workspaceId');
        const tvStore = udb.createObjectStore(STORE_NAMES.templateVersions, {
          keyPath: ['workspaceId', 'id'],
        });
        tvStore.createIndex('byWorkspace', 'workspaceId');
        const taStore = udb.createObjectStore(STORE_NAMES.templateApplications, {
          keyPath: ['workspaceId', 'applicationId'],
        });
        taStore.createIndex('byWorkspace', 'workspaceId');
        const serStore = udb.createObjectStore(STORE_NAMES.series, {
          keyPath: ['workspaceId', 'id'],
        });
        serStore.createIndex('byWorkspace', 'workspaceId');
        const exStore = udb.createObjectStore(STORE_NAMES.exceptions, {
          keyPath: ['workspaceId', 'occurrenceKey'],
        });
        exStore.createIndex('byWorkspace', 'workspaceId');
        udb.createObjectStore(STORE_NAMES.settings, { keyPath: 'key' });
        udb.createObjectStore(STORE_NAMES.migrationJournal, { keyPath: 'id' });
      },
    });
    await db.put(STORE_NAMES.workspaces, {
      id: 'local-v1',
      kind: 'localOnly',
      label: 'ตารางเดิม v1',
      cloudSyncOptedIn: false,
      schemaVersion: 1,
    });
    await db.put(STORE_NAMES.activities, {
      id: 'act_v1_kept',
      workspaceId: 'local-v1',
      title: 'ข้อมูลเดิมจาก v1',
      schedule: createTimedSchedule('2026-11-26', '08:00', '2026-11-26', '09:00', ZONE),
      busy: true,
      completion: 'done',
      reminder: { enabled: false, offsetMinutes: 0 },
      schemaVersion: 1,
    });
    return db;
  };

  // 1) Blocked upgrade test on its own seeded v1 database while v1 handle stays open
  const blockedDbName = uniqueDbName('migrations_blocked');
  const openV1 = await seedV1Database(blockedDbName);
  let blockedCallbackFired = false;
  const blockedRepo = new IndexedDbPlannerRepository({
    dbName: blockedDbName,
    blockedTimeoutMs: 120,
    onUpgradeBlocked: () => {
      blockedCallbackFired = true;
    },
  });
  await assert.rejects(
    () => blockedRepo.listWorkspaces(),
    (err: unknown) => err instanceof DomainError && err.code === 'UPGRADE_BLOCKED',
  );
  assert.equal(blockedCallbackFired, true);
  openV1.close();

  // 2) Failed v1->v2 migration aborts safely WITHOUT wiping v1 data
  const migrateDbName = uniqueDbName('migrations_upgrade');
  const v1ForMigration = await seedV1Database(migrateDbName);
  v1ForMigration.close();

  const failingMigrationRepo = new IndexedDbPlannerRepository({
    dbName: migrateDbName,
    faultInjector: (point) => {
      if (point === 'migration_v2') {
        throw new Error('Injected v2 migration crash');
      }
    },
  });
  await assert.rejects(
    () => failingMigrationRepo.listWorkspaces(),
    (err: unknown) => err instanceof DomainError && err.code === 'MIGRATION_FAILED',
  );

  // 3) Clean v1->v2 migration succeeds and preserves v1 data + backfills localVersion
  const cleanRepo = new IndexedDbPlannerRepository({ dbName: migrateDbName });
  const acts = await cleanRepo.listActivities('local-v1');
  assert.equal(acts.length, 1);
  assert.equal(acts[0].title, 'ข้อมูลเดิมจาก v1');
  assert.equal(acts[0].completion, 'done');
  assert.equal(acts[0].localVersion, 1);

  const journal = await cleanRepo.getMigrationJournal();
  assert.ok(journal.some((e) => e.fromVersion === 1 && e.toVersion === 2 && e.status === 'completed'));
  await cleanRepo.close();

  // 4) Newer schema version (v3) opened by v2 client fails with INCOMPATIBLE_SCHEMA (never wipes)
  const v3Db = await openDB(migrateDbName, 3, {
    upgrade() {
      // simulate future version bump
    },
  });
  v3Db.close();

  const olderClientRepo = new IndexedDbPlannerRepository({ dbName: migrateDbName, schemaVersion: 2 });
  await assert.rejects(
    () => olderClientRepo.listWorkspaces(),
    (err: unknown) => err instanceof DomainError && err.code === 'INCOMPATIBLE_SCHEMA',
  );
});

test('TC-011: Two-tab optimistic concurrency detects stale overwrite and preserves latest record', async () => {
  const dbName = uniqueDbName('two_tabs');
  const tabA = new IndexedDbPlannerRepository({ dbName });
  const tabB = new IndexedDbPlannerRepository({ dbName });

  const [ws] = await ensureDefaultRealWorkspace(tabA, NOW, 'Shared Local');
  const initial = await tabA.saveActivity({
    id: 'act_shared',
    workspaceId: ws.id,
    title: 'หัวข้อเริ่มต้น',
    schedule: createTimedSchedule('2026-11-26', '10:00', '2026-11-26', '11:00', ZONE),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });
  assert.equal(initial.localVersion, 1);

  // Both Tab A and Tab B read v1
  const loadedInA = await tabA.getActivity(ws.id, initial.id);
  const loadedInB = await tabB.getActivity(ws.id, initial.id);
  assert.equal(loadedInA?.localVersion, 1);
  assert.equal(loadedInB?.localVersion, 1);

  // Tab A saves first -> becomes v2
  const savedByA = await tabA.saveActivity(
    { ...loadedInA!, title: 'แก้ไขจากแท็บ A' },
    loadedInA!.localVersion,
  );
  assert.equal(savedByA.localVersion, 2);

  // Tab B attempts to save stale v1 draft -> rejected with VERSION_CONFLICT + latest v2 snapshot
  let conflictCurrentTitle: string | undefined;
  await assert.rejects(
    () => tabB.saveActivity({ ...loadedInB!, title: 'แก้ไขจากแท็บ B' }, loadedInB!.localVersion),
    (err: unknown) => {
      if (err instanceof DomainError && err.code === 'VERSION_CONFLICT') {
        const cur = err.details?.current as Activity | undefined;
        conflictCurrentTitle = cur?.title;
        return true;
      }
      return false;
    },
  );
  assert.equal(conflictCurrentTitle, 'แก้ไขจากแท็บ A');

  // Verify Tab A's committed edit was NOT silently overwritten
  const persisted = await tabA.getActivity(ws.id, initial.id);
  assert.equal(persisted?.title, 'แก้ไขจากแท็บ A');
  assert.equal(persisted?.localVersion, 2);

  await tabA.close();
  await tabB.close();
});

test('TC-008/TC-009/TC-057: Personal backup export, strict validation, hostile payload safety, and atomic restore into new workspace', async () => {
  const dbName = uniqueDbName('backup_roundtrip');
  const repo = new IndexedDbPlannerRepository({ dbName });
  const [ws] = await ensureDefaultRealWorkspace(repo, NOW, 'หลักของฉัน');

  const cat = await repo.saveCategory({
    id: 'cat_1',
    workspaceId: ws.id,
    label: 'สุขภาพ',
    colorToken: 'lime',
    icon: 'heart',
    defaultDurationMinutes: 45,
    defaultReminder: { enabled: true, offsetMinutes: 15 },
    sharingSuggestion: { suggestedVisibility: 'private', suggestedOpenToJoin: false },
    archived: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });

  const series: RoutineSeries = {
    id: 'ser_1',
    workspaceId: ws.id,
    slotId: 'slot_1',
    contentSnapshot: {
      title: 'เดินออกกำลังกาย',
      categoryId: cat.id,
      categoryLabel: cat.label,
      categoryColorToken: cat.colorToken,
      busy: true,
      reminder: { enabled: true, offsetMinutes: 10 },
    },
    startLocalDate: '2026-11-26',
    localStart: '18:00',
    zone: ZONE,
    durationMinutes: 45,
    repeat: { frequency: 'daily', interval: 1 },
    revision: 3,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  await repo.saveRoutineSeries(series);

  const occKey = buildOccurrenceKey({
    seriesId: series.id,
    slotId: series.slotId,
    originalLocalDate: '2026-11-26',
    originalLocalStart: '18:00',
  });
  const exception: OccurrenceException = {
    id: 'ex_1',
    workspaceId: ws.id,
    seriesId: series.id,
    slotId: series.slotId,
    occurrenceKey: occKey,
    originalLocalDate: '2026-11-26',
    originalLocalStart: '18:00',
    cancelled: false,
    completion: 'done',
    updatedAt: NOW,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  await repo.saveOccurrenceException(exception);

  // Include hostile HTML/script string to verify it is treated strictly as inert plain text
  const hostileText = '<script>alert("xss")</script> โน้ตส่วนตัว';
  const scheduled = await repo.scheduleTaskWithActivityAtomic(
    {
      id: 'task_linked',
      workspaceId: ws.id,
      title: 'เตรียมรองเท้าวิ่ง',
      completed: true,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'act_linked',
      workspaceId: ws.id,
      title: 'วิ่งสวนสาธารณะ',
      schedule: createTimedSchedule('2026-11-26', '06:30', '2026-11-26', '07:15', ZONE),
      categoryId: cat.id,
      categoryLabelSnapshot: cat.label,
      categoryColorSnapshot: cat.colorToken,
      privateNotes: hostileText,
      busy: true,
      completion: 'done',
      reminder: { enabled: true, offsetMinutes: 15 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  );
  assert.equal(scheduled.task.completed, true);

  // Derive timeline for the day (produces leading & trailing gaps) and verify gaps are NEVER stored or exported
  const timeline = deriveDayTimeline(await repo.listActivities(ws.id), '2026-11-26', ZONE);
  assert.equal(timeline.entries.filter((e) => e.kind === 'gap').length, 2);

  // Export single real workspace
  const envelope = await exportWorkspacePersonalBackup({
    repo,
    workspaceId: ws.id,
    sourceZone: ZONE,
    now: NOW,
  });
  assert.equal(envelope.activities.length, 1);
  assert.equal(Object.prototype.hasOwnProperty.call(envelope, 'gaps'), false);
  const exportedJson = JSON.stringify(envelope, null, 2);
  assert.equal(exportedJson.includes('"kind":"gap"'), false);
  assert.equal(exportedJson.includes('"kind": "gap"'), false);

  // Dry-run validation preview
  const preview = validateAndPreviewPersonalBackup(exportedJson);
  assert.equal(preview.counts.categories, 1);
  assert.equal(preview.counts.activities, 1);
  assert.equal(preview.counts.completedActivities, 1);
  assert.equal(preview.counts.tasks, 1);
  assert.equal(preview.counts.completedTasks, 1);
  assert.equal(preview.counts.series, 1);
  assert.equal(preview.counts.exceptions, 1);
  assert.equal(preview.containsPrivateNotes, true);

  // Atomic restore into a brand-new separate local workspace
  const imported = await importPersonalBackupIntoNewWorkspaceAtomic({
    repo,
    rawJson: exportedJson,
    newWorkspaceId: 'restored-ws-1',
    newWorkspaceLabel: 'กู้คืน 26 พ.ย.',
    now: NOW,
    nextId: makeCounterId(),
  });

  assert.equal(imported.restored.reminderDeliveryAuthorized, false);
  assert.equal(imported.restored.externalGrantsRestored, false);

  const workspacesAfter = await repo.listWorkspaces();
  assert.equal(workspacesAfter.length, 2);

  // Original workspace untouched, restored workspace has remapped IDs and preserved history
  const restoredActs = await repo.listActivities('restored-ws-1');
  const restoredTasks = await repo.listTasks('restored-ws-1');
  const restoredCats = await repo.listCategories('restored-ws-1');
  const restoredExceptions = await repo.listOccurrenceExceptions('restored-ws-1');

  assert.equal(restoredActs.length, 1);
  assert.notEqual(restoredActs[0].id, 'act_linked');
  assert.equal(restoredActs[0].completion, 'done');
  assert.equal(restoredActs[0].privateNotes, hostileText);
  assert.equal(restoredActs[0].categoryId, restoredCats[0].id);
  assert.equal(restoredTasks[0].linkedActivityId, restoredActs[0].id);
  assert.equal(restoredTasks[0].completed, true);
  assert.equal(restoredExceptions[0].completion, 'done');
  assert.ok(restoredExceptions[0].occurrenceKey.startsWith(imported.restored.series[0].id));

  // Negative validation cases (TC-009): never mutate existing workspaces
  assert.throws(
    () => validateAndPreviewPersonalBackup('{ broken json'),
    (err: unknown) => err instanceof DomainError && err.code === 'VALIDATION_ERROR',
  );
  assert.throws(
    () => validateAndPreviewPersonalBackup(exportedJson, 6 * 1024 * 1024),
    (err: unknown) => err instanceof DomainError && err.code === 'BACKUP_TOO_LARGE',
  );
  assert.throws(
    () =>
      validateAndPreviewPersonalBackup(
        JSON.stringify({ ...envelope, schemaVersion: 99 }),
      ),
    (err: unknown) => err instanceof DomainError && err.code === 'INCOMPATIBLE_SCHEMA',
  );
  // Extra unsupported field MUST be rejected (never silently dropped)
  assert.throws(
    () =>
      validateAndPreviewPersonalBackup(
        JSON.stringify({ ...envelope, unsupportedFutureField: { secret: 123 } }),
      ),
    (err: unknown) => err instanceof DomainError && err.code === 'UNSUPPORTED_BACKUP_DATA',
  );
  // Broken internal category reference rejected pre-write
  assert.throws(
    () =>
      validateAndPreviewPersonalBackup(
        JSON.stringify({
          ...envelope,
          activities: [{ ...envelope.activities[0], categoryId: 'non_existent_cat' }],
        }),
      ),
    (err: unknown) => err instanceof DomainError && err.code === 'VALIDATION_ERROR',
  );

  // Original workspaces remain intact after all rejected imports
  assert.equal((await repo.listWorkspaces()).length, 2);
  assert.equal((await repo.listActivities(ws.id)).length, 1);

  await repo.close();
});
