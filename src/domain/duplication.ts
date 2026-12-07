/**
 * Safe private activity and day duplication with target-date preview,
 * half-open overlap detection, and idempotent operation retries (PRD YP-08, TC-005).
 * Framework-independent: zero DOM/React/browser APIs.
 */

import {
  addCalendarDays,
  assertValidIanaZone,
  diffCalendarDays,
  formatInstantInZone,
  intervalsOverlap,
  localDayWindow,
  parseISODateStrict,
  resolveLocalWallTime,
  scheduleToEffectiveInterval,
  schedulesOverlap,
  toUtcInstant,
} from './time';
import type { PlannerRepository } from './repositories';
import {
  CURRENT_SCHEMA_VERSION,
  DOMAIN_LIMITS,
  DomainError,
  type Activity,
  type CopyOperationRecord,
  type EntityId,
  type IanaZone,
  type Instant,
  type ISODate,
  type Schedule,
  type TemplateConflictResolution,
} from './types';

export interface ProposedDuplicateItem {
  sourceActivityId: EntityId;
  deterministicId: EntityId;
  sourceTitle: string;
  resolvedStartDate: ISODate;
  resolvedEndDate: ISODate;
  isOvernight: boolean;
  isAllDay: boolean;
  overlappingActivityIds: readonly EntityId[];
  activity: Activity;
}

export interface DuplicationPreview {
  kind: 'activityCopy' | 'dayCopy';
  targetDate: ISODate;
  zone: IanaZone;
  items: readonly ProposedDuplicateItem[];
  hasOverlaps: boolean;
  hasOvernightItems: boolean;
}

export interface ExecuteDuplicationCommand {
  operationId: EntityId;
  workspaceId: EntityId;
  kind: 'activityCopy' | 'dayCopy';
  sourceActivities: readonly Activity[];
  targetDate: ISODate;
  zone: IanaZone;
  defaultConflictPolicy: TemplateConflictResolution;
  itemConflictPolicies?: Readonly<Record<EntityId, TemplateConflictResolution>>;
  now: Instant;
}

export interface ExecuteDuplicationResult {
  record: CopyOperationRecord;
  createdActivities: readonly Activity[];
  wasIdempotentRetry: boolean;
}

export function deterministicDuplicateActivityId(
  operationId: EntityId,
  sourceActivityId: EntityId,
  targetDate: ISODate,
): EntityId {
  parseISODateStrict(targetDate);
  return `copy_${operationId}__${sourceActivityId}__${targetDate}`;
}

function retargetScheduleToDate(
  sourceSchedule: Schedule,
  targetDate: ISODate,
  zone: IanaZone,
): { schedule: Schedule; resolvedStartDate: ISODate; resolvedEndDate: ISODate; isOvernight: boolean } {
  parseISODateStrict(targetDate);
  assertValidIanaZone(zone);

  if (sourceSchedule.kind === 'allDay') {
    const spanDays = diffCalendarDays(sourceSchedule.startDate, sourceSchedule.endDateExclusive);
    const endDateExclusive = addCalendarDays(targetDate, Math.max(1, spanDays));
    return {
      schedule: {
        kind: 'allDay',
        startDate: targetDate,
        endDateExclusive,
        zone: sourceSchedule.zone,
      },
      resolvedStartDate: targetDate,
      resolvedEndDate: addCalendarDays(endDateExclusive, -1),
      isOvernight: spanDays > 1,
    };
  }

  const displayZone = sourceSchedule.displayZone || zone;
  const origInterval = scheduleToEffectiveInterval(sourceSchedule);
  const durationMs = origInterval.endMs - origInterval.startMs;
  const origStartParts = formatInstantInZone(sourceSchedule.start, displayZone);
  const newStartRes = resolveLocalWallTime(targetDate, origStartParts.localClock, displayZone);
  const newEndMs = newStartRes.millis + durationMs;
  const newEndInstant = toUtcInstant(newEndMs);
  const newEndParts = formatInstantInZone(newEndInstant, displayZone);

  return {
    schedule: {
      kind: 'timed',
      start: newStartRes.instant,
      end: newEndInstant,
      displayZone,
    },
    resolvedStartDate: newStartRes.resolvedLocalDate,
    resolvedEndDate: newEndParts.localDate,
    isOvernight: newEndParts.localDate !== newStartRes.resolvedLocalDate,
  };
}

/**
 * Selects all activities belonging to a source calendar day (excluding overnight carryover
 * that started on the previous day so copying a day duplicates that day's own activities).
 */
export function selectActivitiesForDayCopy(
  allActivities: readonly Activity[],
  sourceDate: ISODate,
  zone: IanaZone,
): Activity[] {
  parseISODateStrict(sourceDate);
  assertValidIanaZone(zone);
  const dayWin = localDayWindow(sourceDate, zone);

  return allActivities
    .filter((act) => {
      if (act.schedule.kind === 'allDay') {
        return act.schedule.startDate === sourceDate;
      }
      const startParts = formatInstantInZone(act.schedule.start, zone);
      const interval = scheduleToEffectiveInterval(act.schedule);
      return startParts.localDate === sourceDate && intervalsOverlap(interval, dayWin);
    })
    .sort((a, b) => {
      const ia = scheduleToEffectiveInterval(a.schedule);
      const ib = scheduleToEffectiveInterval(b.schedule);
      return ia.startMs - ib.startMs || a.id.localeCompare(b.id);
    });
}

export function previewDuplication(params: {
  operationId: EntityId;
  workspaceId: EntityId;
  kind: 'activityCopy' | 'dayCopy';
  sourceActivities: readonly Activity[];
  targetDate: ISODate;
  zone: IanaZone;
  existingActivities: readonly Activity[];
}): DuplicationPreview {
  parseISODateStrict(params.targetDate);
  assertValidIanaZone(params.zone);

  if (params.sourceActivities.length > DOMAIN_LIMITS.maxTemplateItemsPerApplication) {
    throw new DomainError(
      'TEMPLATE_ITEM_LIMIT_EXCEEDED',
      `Duplication of ${params.sourceActivities.length} items exceeds maximum ${DOMAIN_LIMITS.maxTemplateItemsPerApplication}.`,
    );
  }

  const items: ProposedDuplicateItem[] = params.sourceActivities.map((source) => {
    const retargeted = retargetScheduleToDate(source.schedule, params.targetDate, params.zone);
    const overlappingActivityIds =
      retargeted.schedule.kind === 'timed'
        ? params.existingActivities
            .filter(
              (existing) =>
                existing.schedule.kind === 'timed' &&
                schedulesOverlap(existing.schedule, retargeted.schedule),
            )
            .map((existing) => existing.id)
        : [];

    const deterministicId = deterministicDuplicateActivityId(
      params.operationId,
      source.id,
      params.targetDate,
    );

    // Fresh private copy: completion reset to 'planned', detached from routine/share/revision.
    const activity: Activity = {
      id: deterministicId,
      workspaceId: params.workspaceId,
      title: source.title,
      schedule: retargeted.schedule,
      categoryId: source.categoryId,
      categoryLabelSnapshot: source.categoryLabelSnapshot,
      categoryColorSnapshot: source.categoryColorSnapshot,
      privateNotes: source.privateNotes,
      privateLocation: source.privateLocation,
      busy: source.busy,
      completion: 'planned',
      origin: undefined,
      reminder: { ...source.reminder },
      revision: undefined,
      localVersion: 1,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    return {
      sourceActivityId: source.id,
      deterministicId,
      sourceTitle: source.title,
      resolvedStartDate: retargeted.resolvedStartDate,
      resolvedEndDate: retargeted.resolvedEndDate,
      isOvernight: retargeted.isOvernight,
      isAllDay: retargeted.schedule.kind === 'allDay',
      overlappingActivityIds,
      activity,
    };
  });

  return {
    kind: params.kind,
    targetDate: params.targetDate,
    zone: params.zone,
    items,
    hasOverlaps: items.some((i) => i.overlappingActivityIds.length > 0),
    hasOvernightItems: items.some((i) => i.isOvernight),
  };
}

function computeCopyFingerprint(command: ExecuteDuplicationCommand): string {
  const sourceIds = command.sourceActivities.map((a) => a.id).sort();
  const overrides = Object.entries(command.itemConflictPolicies ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`);
  return JSON.stringify({
    kind: command.kind,
    sourceIds,
    targetDate: command.targetDate,
    zone: command.zone,
    defaultConflictPolicy: command.defaultConflictPolicy,
    overrides,
  });
}

/**
 * Executes activity/day duplication atomically and idempotently:
 * - Same operationId + identical payload returns committed activities without duplicates.
 * - Reusing operationId with different payload throws IDEMPOTENCY_CONFLICT.
 */
export async function executeDuplicationIdempotent(
  repo: PlannerRepository,
  command: ExecuteDuplicationCommand,
): Promise<ExecuteDuplicationResult> {
  const fingerprint = computeCopyFingerprint(command);
  const existingRecord = await repo.getCopyOperation(command.workspaceId, command.operationId);

  if (existingRecord) {
    if (existingRecord.payloadFingerprint !== fingerprint) {
      throw new DomainError(
        'IDEMPOTENCY_CONFLICT',
        `Copy operation ID "${command.operationId}" was already committed with different parameters.`,
      );
    }
    const existingActivities: Activity[] = [];
    for (const id of existingRecord.createdActivityIds) {
      const act = await repo.getActivity(command.workspaceId, id);
      if (act) existingActivities.push(act);
    }
    return {
      record: existingRecord,
      createdActivities: existingActivities,
      wasIdempotentRetry: true,
    };
  }

  const currentActivities = await repo.listActivities(command.workspaceId);
  const preview = previewDuplication({
    operationId: command.operationId,
    workspaceId: command.workspaceId,
    kind: command.kind,
    sourceActivities: command.sourceActivities,
    targetDate: command.targetDate,
    zone: command.zone,
    existingActivities: currentActivities,
  });

  const toCreate: Activity[] = [];
  const skippedSourceIds: EntityId[] = [];

  for (const item of preview.items) {
    if (item.overlappingActivityIds.length > 0) {
      const policy = command.itemConflictPolicies?.[item.sourceActivityId] ?? command.defaultConflictPolicy;
      if (policy === 'skip') {
        skippedSourceIds.push(item.sourceActivityId);
        continue;
      }
    }
    toCreate.push(item.activity);
  }

  const record: CopyOperationRecord = {
    operationId: command.operationId,
    workspaceId: command.workspaceId,
    kind: command.kind,
    payloadFingerprint: fingerprint,
    createdActivityIds: toCreate.map((a) => a.id),
    skippedSourceIds,
    createdAt: command.now,
  };

  await repo.saveCopyOperationAtomic(record, toCreate);

  return {
    record,
    createdActivities: toCreate,
    wasIdempotentRetry: false,
  };
}
