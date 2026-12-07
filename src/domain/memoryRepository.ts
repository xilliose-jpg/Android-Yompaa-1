/**
 * Isolated in-memory repository strictly for automated tests and the separate resettable demo scope.
 * NOT durable storage — real user workspaces use IndexedDbPlannerRepository.
 */

import { validateSchedule } from './time';
import { validateRoutineSeries } from './recurrence';
import type { PlannerRepository } from './repositories';
import type { RestoredBackupResult } from './templates';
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

function clone<T>(value: T): T {
  return structuredClone(value);
}

export class InMemoryTestPlannerRepository implements PlannerRepository {
  /** Explicitly labeled non-durable test/demo repository. */
  readonly durabilityKind = 'inMemoryTestOnly' as const;

  private readonly workspaces = new Map<EntityId, Workspace>();
  private readonly categories = new Map<string, Category>();
  private readonly activities = new Map<string, Activity>();
  private readonly tasks = new Map<string, Task>();
  private readonly templateVersions = new Map<string, TemplateVersion>();
  private readonly templateApplications = new Map<string, TemplateApplicationRecord>();
  private readonly copyOperations = new Map<string, CopyOperationRecord>();
  private readonly series = new Map<string, RoutineSeries>();
  private readonly exceptions = new Map<string, OccurrenceException>();

  private key(workspaceId: EntityId, id: EntityId): string {
    return `${workspaceId}::${id}`;
  }

  async listWorkspaces(): Promise<Workspace[]> {
    return Array.from(this.workspaces.values()).map(clone);
  }

  async getWorkspace(workspaceId: EntityId): Promise<Workspace | undefined> {
    const found = this.workspaces.get(workspaceId);
    return found ? clone(found) : undefined;
  }

  async saveWorkspace(workspace: Workspace): Promise<void> {
    this.workspaces.set(workspace.id, clone({ ...workspace, localVersion: (workspace.localVersion ?? 0) + 1 }));
  }

  async listCategories(workspaceId: EntityId): Promise<Category[]> {
    return Array.from(this.categories.values())
      .filter((c) => c.workspaceId === workspaceId)
      .map(clone);
  }

  async saveCategory(category: Category, expectedLocalVersion?: number): Promise<Category> {
    const k = this.key(category.workspaceId, category.id);
    const current = this.categories.get(k);
    if (expectedLocalVersion !== undefined && current && (current.localVersion ?? 1) !== expectedLocalVersion) {
      throw new DomainError('VERSION_CONFLICT', 'Category was updated in another tab.', { current: clone(current) });
    }
    const next: Category = clone({
      ...category,
      localVersion: current ? (current.localVersion ?? 1) + 1 : 1,
    });
    this.categories.set(k, next);
    return clone(next);
  }

  async listActivities(workspaceId: EntityId): Promise<Activity[]> {
    return Array.from(this.activities.values())
      .filter((a) => a.workspaceId === workspaceId)
      .map(clone);
  }

  async getActivity(workspaceId: EntityId, activityId: EntityId): Promise<Activity | undefined> {
    const found = this.activities.get(this.key(workspaceId, activityId));
    return found ? clone(found) : undefined;
  }

  async saveActivity(activity: Activity, expectedLocalVersion?: number): Promise<Activity> {
    validateSchedule(activity.schedule);
    const k = this.key(activity.workspaceId, activity.id);
    const current = this.activities.get(k);
    if (expectedLocalVersion !== undefined && current && (current.localVersion ?? 1) !== expectedLocalVersion) {
      throw new DomainError('VERSION_CONFLICT', 'Activity was updated in another tab.', { current: clone(current) });
    }
    const next: Activity = clone({
      ...activity,
      localVersion: current ? (current.localVersion ?? 1) + 1 : 1,
    });
    this.activities.set(k, next);
    return clone(next);
  }

  async saveActivitiesBatch(activities: readonly Activity[]): Promise<void> {
    for (const act of activities) {
      validateSchedule(act.schedule);
    }
    for (const act of activities) {
      const k = this.key(act.workspaceId, act.id);
      const current = this.activities.get(k);
      this.activities.set(
        k,
        clone({ ...act, localVersion: current ? (current.localVersion ?? 1) + 1 : 1 }),
      );
    }
  }

  async deleteActivity(workspaceId: EntityId, activityId: EntityId): Promise<void> {
    this.activities.delete(this.key(workspaceId, activityId));
  }

  async deleteActivityAndHandleTask(
    workspaceId: EntityId,
    activityId: EntityId,
    linkedTaskAction: 'keepUnscheduled' | 'deleteTask',
  ): Promise<void> {
    this.activities.delete(this.key(workspaceId, activityId));
    for (const [k, task] of Array.from(this.tasks.entries())) {
      if (task.workspaceId === workspaceId && task.linkedActivityId === activityId) {
        if (linkedTaskAction === 'deleteTask') {
          this.tasks.delete(k);
        } else {
          this.tasks.set(
            k,
            clone({
              ...task,
              linkedActivityId: undefined,
              localVersion: (task.localVersion ?? 1) + 1,
            }),
          );
        }
      }
    }
  }

  async scheduleTaskWithActivityAtomic(
    task: Task,
    activity: Activity,
  ): Promise<{ task: Task; activity: Activity }> {
    validateSchedule(activity.schedule);
    const savedActivity = await this.saveActivity(activity);
    const savedTask = await this.saveTask({ ...task, linkedActivityId: savedActivity.id });
    return { task: savedTask, activity: savedActivity };
  }

  async toggleTaskCompletionAtomic(
    workspaceId: EntityId,
    taskId: EntityId,
    completed: boolean,
    expectedTaskVersion?: number,
  ): Promise<{ task: Task; activity?: Activity }> {
    const taskKey = this.key(workspaceId, taskId);
    const existingTask = this.tasks.get(taskKey);
    if (!existingTask) {
      throw new DomainError('VALIDATION_ERROR', `Task "${taskId}" not found.`);
    }
    if (
      expectedTaskVersion !== undefined &&
      (existingTask.localVersion ?? 1) !== expectedTaskVersion
    ) {
      throw new DomainError('VERSION_CONFLICT', 'Task was updated in another tab.', {
        current: clone(existingTask),
      });
    }
    const nextTask: Task = clone({
      ...existingTask,
      completed,
      localVersion: (existingTask.localVersion ?? 1) + 1,
    });
    this.tasks.set(taskKey, nextTask);

    let updatedActivity: Activity | undefined;
    if (nextTask.linkedActivityId) {
      const actKey = this.key(workspaceId, nextTask.linkedActivityId);
      const existingAct = this.activities.get(actKey);
      if (existingAct) {
        updatedActivity = clone({
          ...existingAct,
          completion: completed ? 'done' : 'planned',
          localVersion: (existingAct.localVersion ?? 1) + 1,
        });
        this.activities.set(actKey, updatedActivity);
      }
    }

    return { task: clone(nextTask), activity: updatedActivity ? clone(updatedActivity) : undefined };
  }

  async toggleActivityCompletionAtomic(
    workspaceId: EntityId,
    activityId: EntityId,
    completion: CompletionState,
    expectedActivityVersion?: number,
  ): Promise<{ activity: Activity; task?: Task }> {
    const actKey = this.key(workspaceId, activityId);
    const existingAct = this.activities.get(actKey);
    if (!existingAct) {
      throw new DomainError('VALIDATION_ERROR', `Activity "${activityId}" not found.`);
    }
    if (
      expectedActivityVersion !== undefined &&
      (existingAct.localVersion ?? 1) !== expectedActivityVersion
    ) {
      throw new DomainError('VERSION_CONFLICT', 'Activity was updated in another tab.', {
        current: clone(existingAct),
      });
    }

    const nextAct: Activity = clone({
      ...existingAct,
      completion,
      localVersion: (existingAct.localVersion ?? 1) + 1,
    });
    this.activities.set(actKey, nextAct);

    let updatedTask: Task | undefined;
    for (const [tk, task] of Array.from(this.tasks.entries())) {
      if (task.workspaceId === workspaceId && task.linkedActivityId === activityId) {
        updatedTask = clone({
          ...task,
          completed: completion === 'done',
          localVersion: (task.localVersion ?? 1) + 1,
        });
        this.tasks.set(tk, updatedTask);
      }
    }

    return { activity: clone(nextAct), task: updatedTask ? clone(updatedTask) : undefined };
  }

  async listTasks(workspaceId: EntityId): Promise<Task[]> {
    return Array.from(this.tasks.values())
      .filter((t) => t.workspaceId === workspaceId)
      .map(clone);
  }

  async saveTask(task: Task, expectedLocalVersion?: number): Promise<Task> {
    const k = this.key(task.workspaceId, task.id);
    const current = this.tasks.get(k);
    if (expectedLocalVersion !== undefined && current && (current.localVersion ?? 1) !== expectedLocalVersion) {
      throw new DomainError('VERSION_CONFLICT', 'Task was updated in another tab.', { current: clone(current) });
    }
    const next: Task = clone({
      ...task,
      localVersion: current ? (current.localVersion ?? 1) + 1 : 1,
    });
    this.tasks.set(k, next);
    return clone(next);
  }

  async deleteTask(workspaceId: EntityId, taskId: EntityId): Promise<void> {
    this.tasks.delete(this.key(workspaceId, taskId));
  }

  async listTemplateVersions(workspaceId: EntityId): Promise<TemplateVersion[]> {
    return Array.from(this.templateVersions.values())
      .filter((tv) => tv.workspaceId === workspaceId)
      .map(clone);
  }

  async saveTemplateVersion(version: TemplateVersion): Promise<void> {
    this.templateVersions.set(this.key(version.workspaceId, version.id), clone(version));
  }

  async getTemplateApplication(
    workspaceId: EntityId,
    applicationId: EntityId,
  ): Promise<TemplateApplicationRecord | undefined> {
    const found = this.templateApplications.get(this.key(workspaceId, applicationId));
    return found ? clone(found) : undefined;
  }

  async saveTemplateApplicationAtomic(
    record: TemplateApplicationRecord,
    activities: readonly Activity[],
  ): Promise<void> {
    for (const act of activities) {
      validateSchedule(act.schedule);
    }
    for (const act of activities) {
      this.activities.set(this.key(act.workspaceId, act.id), clone({ ...act, localVersion: 1 }));
    }
    this.templateApplications.set(this.key(record.workspaceId, record.applicationId), clone(record));
  }

  async getCopyOperation(
    workspaceId: EntityId,
    operationId: EntityId,
  ): Promise<CopyOperationRecord | undefined> {
    const found = this.copyOperations.get(this.key(workspaceId, operationId));
    return found ? clone(found) : undefined;
  }

  async saveCopyOperationAtomic(
    record: CopyOperationRecord,
    activities: readonly Activity[],
  ): Promise<void> {
    for (const act of activities) {
      validateSchedule(act.schedule);
    }
    for (const act of activities) {
      this.activities.set(this.key(act.workspaceId, act.id), clone({ ...act, localVersion: 1 }));
    }
    this.copyOperations.set(this.key(record.workspaceId, record.operationId), clone(record));
  }

  async listRoutineSeries(workspaceId: EntityId): Promise<RoutineSeries[]> {
    return Array.from(this.series.values())
      .filter((s) => s.workspaceId === workspaceId)
      .map(clone);
  }

  async saveRoutineSeries(series: RoutineSeries): Promise<void> {
    validateRoutineSeries(series);
    this.series.set(this.key(series.workspaceId, series.id), clone(series));
  }

  async listOccurrenceExceptions(workspaceId: EntityId): Promise<OccurrenceException[]> {
    return Array.from(this.exceptions.values())
      .filter((ex) => ex.workspaceId === workspaceId)
      .map(clone);
  }

  async saveOccurrenceException(exception: OccurrenceException): Promise<void> {
    if (exception.scheduleOverride) {
      validateSchedule(exception.scheduleOverride);
    }
    this.exceptions.set(this.key(exception.workspaceId, exception.occurrenceKey), clone(exception));
  }

  async restoreWorkspaceAtomic(
    workspace: Workspace,
    restored: RestoredBackupResult,
  ): Promise<void> {
    for (const act of restored.activities) {
      validateSchedule(act.schedule);
    }
    for (const ser of restored.series) {
      validateRoutineSeries(ser);
    }
    this.workspaces.set(workspace.id, clone(workspace));
    for (const cat of restored.categories) {
      this.categories.set(this.key(workspace.id, cat.id), clone(cat));
    }
    for (const act of restored.activities) {
      this.activities.set(this.key(workspace.id, act.id), clone(act));
    }
    for (const task of restored.tasks) {
      this.tasks.set(this.key(workspace.id, task.id), clone(task));
    }
    for (const tv of restored.templateVersions) {
      this.templateVersions.set(this.key(workspace.id, tv.id), clone(tv));
    }
    for (const ser of restored.series) {
      this.series.set(this.key(workspace.id, ser.id), clone(ser));
    }
    for (const ex of restored.exceptions) {
      this.exceptions.set(this.key(workspace.id, ex.occurrenceKey), clone(ex));
    }
  }

  async clearWorkspace(workspaceId: EntityId): Promise<void> {
    const removeByPrefix = (map: Map<string, unknown>) => {
      for (const k of Array.from(map.keys())) {
        if (k.startsWith(`${workspaceId}::`)) {
          map.delete(k);
        }
      }
    };
    removeByPrefix(this.categories);
    removeByPrefix(this.activities);
    removeByPrefix(this.tasks);
    removeByPrefix(this.templateVersions);
    removeByPrefix(this.templateApplications);
    removeByPrefix(this.copyOperations);
    removeByPrefix(this.series);
    removeByPrefix(this.exceptions);
  }
}
