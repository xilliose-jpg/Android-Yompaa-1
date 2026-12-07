/**
 * Repository interfaces for the Yompaa planning domain.
 * Authority: ARCHITECTURE.md §2, §4.1, §5.
 * Implemented by:
 * - IndexedDbPlannerRepository (durable P1 local storage)
 * - InMemoryTestPlannerRepository (isolated P0/P1 tests and separate demo scope only)
 */

import {
  computeApplicationPayloadFingerprint,
  previewTemplateApplication,
  type ApplyTemplateCommand,
  type ApplyTemplateResult,
  type RestoredBackupResult,
} from './templates';
import {
  DomainError,
  type Activity,
  type Category,
  type CompletionState,
  type CopyOperationRecord,
  type EntityId,
  type OccurrenceException,
  type RoutineSeries,
  type Task,
  type TemplateApplicationRecord,
  type TemplateVersion,
  type Workspace,
} from './types';

export type RepositoryDurabilityKind = 'inMemoryTestOnly' | 'indexedDbDurable';

export interface PlannerRepository {
  readonly durabilityKind: RepositoryDurabilityKind;

  listWorkspaces(): Promise<Workspace[]>;
  getWorkspace(workspaceId: EntityId): Promise<Workspace | undefined>;
  saveWorkspace(workspace: Workspace): Promise<void>;

  listCategories(workspaceId: EntityId): Promise<Category[]>;
  saveCategory(category: Category, expectedLocalVersion?: number): Promise<Category>;

  listActivities(workspaceId: EntityId): Promise<Activity[]>;
  getActivity(workspaceId: EntityId, activityId: EntityId): Promise<Activity | undefined>;
  saveActivity(activity: Activity, expectedLocalVersion?: number): Promise<Activity>;
  saveActivitiesBatch(activities: readonly Activity[]): Promise<void>;
  deleteActivity(workspaceId: EntityId, activityId: EntityId): Promise<void>;

  /** Atomically deletes an activity and either unschedules or deletes its linked task (YP-04, TC-004). */
  deleteActivityAndHandleTask(
    workspaceId: EntityId,
    activityId: EntityId,
    linkedTaskAction: 'keepUnscheduled' | 'deleteTask',
  ): Promise<void>;

  /** Atomically schedules an existing or new task into a linked activity block (YP-04, TC-004). */
  scheduleTaskWithActivityAtomic(task: Task, activity: Activity): Promise<{ task: Task; activity: Activity }>;

  /** Atomically toggles task completion and keeps its linked activity completion in sync (TC-004). */
  toggleTaskCompletionAtomic(
    workspaceId: EntityId,
    taskId: EntityId,
    completed: boolean,
    expectedTaskVersion?: number,
  ): Promise<{ task: Task; activity?: Activity }>;

  /** Atomically toggles activity completion and keeps any linked task in sync (TC-004). */
  toggleActivityCompletionAtomic(
    workspaceId: EntityId,
    activityId: EntityId,
    completion: CompletionState,
    expectedActivityVersion?: number,
  ): Promise<{ activity: Activity; task?: Task }>;

  listTasks(workspaceId: EntityId): Promise<Task[]>;
  saveTask(task: Task, expectedLocalVersion?: number): Promise<Task>;
  deleteTask(workspaceId: EntityId, taskId: EntityId): Promise<void>;

  listTemplateVersions(workspaceId: EntityId): Promise<TemplateVersion[]>;
  saveTemplateVersion(version: TemplateVersion): Promise<void>;

  getTemplateApplication(
    workspaceId: EntityId,
    applicationId: EntityId,
  ): Promise<TemplateApplicationRecord | undefined>;
  saveTemplateApplicationAtomic(
    record: TemplateApplicationRecord,
    activities: readonly Activity[],
  ): Promise<void>;

  getCopyOperation(
    workspaceId: EntityId,
    operationId: EntityId,
  ): Promise<CopyOperationRecord | undefined>;
  saveCopyOperationAtomic(
    record: CopyOperationRecord,
    activities: readonly Activity[],
  ): Promise<void>;

  listRoutineSeries(workspaceId: EntityId): Promise<RoutineSeries[]>;
  saveRoutineSeries(series: RoutineSeries): Promise<void>;

  listOccurrenceExceptions(workspaceId: EntityId): Promise<OccurrenceException[]>;
  saveOccurrenceException(exception: OccurrenceException): Promise<void>;

  /** Single atomic transaction creating a new restored workspace and all its personal entities (TC-008). */
  restoreWorkspaceAtomic(workspace: Workspace, restored: RestoredBackupResult): Promise<void>;

  clearWorkspace(workspaceId: EntityId): Promise<void>;
}

/**
 * Idempotent template application use-case built on PlannerRepository (ARCHITECTURE §4.1, TC-013):
 * - Same applicationId + identical payload => returns previously created item set without duplicates.
 * - Same applicationId + different payload => throws DomainError('IDEMPOTENCY_CONFLICT').
 * - New intentional application => caller supplies a new applicationId after preview.
 */
export async function applyTemplateVersionIdempotent(
  repo: PlannerRepository,
  command: ApplyTemplateCommand,
): Promise<ApplyTemplateResult> {
  const defaultPolicy = command.defaultConflictPolicy ?? 'skip';
  const payloadFingerprint = computeApplicationPayloadFingerprint(
    command.templateVersion.id,
    command.targetDates,
    command.zone,
    defaultPolicy,
    command.itemConflictPolicies,
  );

  const existingRecord = await repo.getTemplateApplication(
    command.workspaceId,
    command.applicationId,
  );

  if (existingRecord) {
    if (existingRecord.payloadFingerprint !== payloadFingerprint) {
      throw new DomainError(
        'IDEMPOTENCY_CONFLICT',
        `Application ID "${command.applicationId}" was already used with different template parameters.`,
      );
    }

    const existingActivities: Activity[] = [];
    for (const id of existingRecord.createdActivityIds) {
      const found = await repo.getActivity(command.workspaceId, id);
      if (found) {
        existingActivities.push(found);
      }
    }

    return {
      record: existingRecord,
      activities: existingActivities,
      wasIdempotentRetry: true,
    };
  }

  const currentActivities = await repo.listActivities(command.workspaceId);
  const preview = previewTemplateApplication({
    applicationId: command.applicationId,
    workspaceId: command.workspaceId,
    templateVersion: command.templateVersion,
    targetDates: command.targetDates,
    zone: command.zone,
    existingActivities: currentActivities,
  });

  const toCreate: Activity[] = [];
  const skippedItemKeys: string[] = [];

  for (const item of preview.proposedItems) {
    if (item.overlappingActivityIds.length > 0) {
      const policy = command.itemConflictPolicies?.[item.itemKey] ?? defaultPolicy;
      if (policy === 'skip') {
        skippedItemKeys.push(item.itemKey);
        continue;
      }
    }
    toCreate.push(item.activity);
  }

  const record: TemplateApplicationRecord = {
    applicationId: command.applicationId,
    workspaceId: command.workspaceId,
    templateVersionId: command.templateVersion.id,
    targetDates: [...command.targetDates],
    zone: command.zone,
    payloadFingerprint,
    createdActivityIds: toCreate.map((a) => a.id),
    skippedItemKeys,
    appliedAt: command.now,
  };

  await repo.saveTemplateApplicationAtomic(record, toCreate);

  return {
    record,
    activities: toCreate,
    wasIdempotentRetry: false,
  };
}
