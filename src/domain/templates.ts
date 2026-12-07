/**
 * Immutable template versions, preview/conflict detection, idempotent template application,
 * private personal copies (resetting completion/authority), and personal backup restoration
 * (preserving owned history while remapping internal references and stripping external grants).
 * Authority: ARCHITECTURE.md §4.1, §5; PRD.md YP-05, YP-08, YP-09.
 * Framework-independent: zero DOM/React/browser APIs.
 */

import {
  addCalendarDays,
  assertValidIanaZone,
  parseISODateStrict,
  parseLocalClockStrict,
  resolveLocalWallTime,
  scheduleToEffectiveInterval,
  schedulesOverlap,
  toUtcInstant,
} from './time';
import { buildOccurrenceKey, parseOccurrenceKey } from './recurrence';
import {
  CURRENT_SCHEMA_VERSION,
  DOMAIN_LIMITS,
  DomainError,
  type Activity,
  type Category,
  type EntityId,
  type IanaZone,
  type Instant,
  type ISODate,
  type OccurrenceException,
  type PersonalBackupEnvelope,
  type RoutineSeries,
  type Schedule,
  type Task,
  type TemplateApplicationRecord,
  type TemplateConflictResolution,
  type TemplateItem,
  type TemplateVersion,
} from './types';

export interface ProposedTemplateActivity {
  deterministicId: EntityId;
  itemKey: string;
  templateItemId: EntityId;
  targetDate: ISODate;
  resolvedStartDate: ISODate;
  resolvedEndDate: ISODate;
  isOvernight: boolean;
  dstAdjusted: boolean;
  overlappingActivityIds: readonly EntityId[];
  activity: Activity;
}

export interface TemplateApplicationPreview {
  templateVersionId: EntityId;
  targetDates: readonly ISODate[];
  zone: IanaZone;
  proposedItems: readonly ProposedTemplateActivity[];
  hasOverlaps: boolean;
  hasOvernightItems: boolean;
}

export interface ApplyTemplateCommand {
  applicationId: EntityId;
  workspaceId: EntityId;
  templateVersion: TemplateVersion;
  targetDates: readonly ISODate[];
  zone: IanaZone;
  /** Per-itemKey conflict overrides, defaulting to `defaultConflictPolicy`. */
  itemConflictPolicies?: Readonly<Record<string, TemplateConflictResolution>>;
  defaultConflictPolicy?: TemplateConflictResolution;
  now: Instant;
}

export interface ApplyTemplateResult {
  record: TemplateApplicationRecord;
  activities: readonly Activity[];
  wasIdempotentRetry: boolean;
}

/**
 * Deterministic item ID derived from (applicationId, templateItemId, targetDate)
 * so retrying an interrupted template application produces the exact same item set.
 */
export function deterministicApplicationItemId(
  applicationId: EntityId,
  templateItemId: EntityId,
  targetDate: ISODate,
): EntityId {
  parseISODateStrict(targetDate);
  return `tplapp_${applicationId}__${templateItemId}__${targetDate}`;
}

export function buildTemplateItemKey(templateItemId: EntityId, targetDate: ISODate): string {
  return `${templateItemId}@${targetDate}`;
}

export function computeApplicationPayloadFingerprint(
  templateVersionId: EntityId,
  targetDates: readonly ISODate[],
  zone: IanaZone,
  defaultPolicy: TemplateConflictResolution,
  itemPolicies?: Readonly<Record<string, TemplateConflictResolution>>,
): string {
  const sortedDates = [...targetDates].sort();
  const sortedOverrides = Object.entries(itemPolicies ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`);
  return JSON.stringify({
    templateVersionId,
    targetDates: sortedDates,
    zone,
    defaultPolicy,
    overrides: sortedOverrides,
  });
}

/**
 * Previews applying an immutable TemplateVersion to targetDates in `zone`,
 * showing overlaps with existing schedules and explicit overnight boundaries.
 */
export function previewTemplateApplication(params: {
  applicationId: EntityId;
  workspaceId: EntityId;
  templateVersion: TemplateVersion;
  targetDates: readonly ISODate[];
  zone: IanaZone;
  existingActivities: readonly Activity[];
}): TemplateApplicationPreview {
  assertValidIanaZone(params.zone);

  const totalProposedCount = params.templateVersion.items.length * params.targetDates.length;
  if (totalProposedCount > DOMAIN_LIMITS.maxTemplateItemsPerApplication) {
    throw new DomainError(
      'TEMPLATE_ITEM_LIMIT_EXCEEDED',
      `Template application of ${totalProposedCount} items exceeds maximum allowed ${DOMAIN_LIMITS.maxTemplateItemsPerApplication} items.`,
      { totalProposedCount, max: DOMAIN_LIMITS.maxTemplateItemsPerApplication },
    );
  }

  const proposedItems: ProposedTemplateActivity[] = [];

  for (const targetDate of params.targetDates) {
    parseISODateStrict(targetDate);
    for (const item of params.templateVersion.items) {
      parseLocalClockStrict(item.localStart);
      if (!Number.isInteger(item.durationMinutes) || item.durationMinutes <= 0) {
        throw new DomainError('INVALID_DURATION', `Template item "${item.id}" must have positive durationMinutes.`);
      }

      const startLocalDate = addCalendarDays(targetDate, item.dayOffset);
      const resolution = resolveLocalWallTime(startLocalDate, item.localStart, params.zone);
      const startMs = resolution.millis;
      const endMs = startMs + item.durationMinutes * 60_000;

      const schedule: Schedule = {
        kind: 'timed',
        start: toUtcInstant(startMs),
        end: toUtcInstant(endMs),
        displayZone: params.zone,
      };

      const endInZone = new Intl.DateTimeFormat('en-CA', {
        timeZone: params.zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(endMs));

      const isOvernight = endInZone !== resolution.resolvedLocalDate;

      const overlappingActivityIds = params.existingActivities
        .filter((existing) => schedulesOverlap(existing.schedule, schedule))
        .map((existing) => existing.id);

      const deterministicId = deterministicApplicationItemId(
        params.applicationId,
        item.id,
        targetDate,
      );

      // Snapshot activity: private, completion reset to 'planned', no external authority.
      const activity: Activity = {
        id: deterministicId,
        workspaceId: params.workspaceId,
        title: item.title,
        schedule,
        categoryId: item.categoryId,
        categoryLabelSnapshot: item.categoryLabelSnapshot,
        categoryColorSnapshot: item.categoryColorSnapshot,
        busy: item.busy,
        completion: 'planned',
        reminder: { ...item.reminder },
        schemaVersion: CURRENT_SCHEMA_VERSION,
      };

      proposedItems.push({
        deterministicId,
        itemKey: buildTemplateItemKey(item.id, targetDate),
        templateItemId: item.id,
        targetDate,
        resolvedStartDate: resolution.resolvedLocalDate,
        resolvedEndDate: endInZone,
        isOvernight,
        dstAdjusted: resolution.adjustment !== 'exact',
        overlappingActivityIds,
        activity,
      });
    }
  }

  return {
    templateVersionId: params.templateVersion.id,
    targetDates: [...params.targetDates],
    zone: params.zone,
    proposedItems,
    hasOverlaps: proposedItems.some((p) => p.overlappingActivityIds.length > 0),
    hasOvernightItems: proposedItems.some((p) => p.isOvernight),
  };
}

/**
 * Copies a single personal or previously shared/completed activity into a fresh private copy.
 * Explicitly resets completion to 'planned', assigns a fresh ID, and drops any external share authority.
 * (PRD YP-08, ARCHITECTURE §4.1, TEST_PLAN TC-005).
 */
export function copyActivityAsPrivateCopy(params: {
  source: Activity;
  targetWorkspaceId: EntityId;
  newId: EntityId;
}): Activity {
  return {
    id: params.newId,
    workspaceId: params.targetWorkspaceId,
    title: params.source.title,
    schedule:
      params.source.schedule.kind === 'timed'
        ? { ...params.source.schedule }
        : { ...params.source.schedule },
    categoryId: params.source.categoryId,
    categoryLabelSnapshot: params.source.categoryLabelSnapshot,
    categoryColorSnapshot: params.source.categoryColorSnapshot,
    privateNotes: params.source.privateNotes,
    privateLocation: params.source.privateLocation,
    busy: params.source.busy,
    completion: 'planned', // Explicitly reset completion
    origin: undefined, // Detached fresh personal copy
    reminder: { ...params.source.reminder },
    revision: undefined, // Fresh local copy has no remote revision
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

/**
 * Extracts a sanitized reusable TemplateVersion from activities:
 * removes real calendar dates, completion history, private notes/locations, and participants.
 * (PRD YP-05, YP-08; TEST_PLAN TC-020).
 */
export function createSanitizedTemplateVersion(params: {
  id: EntityId;
  templateId: EntityId;
  workspaceId: EntityId;
  versionNumber: number;
  name: string;
  items: readonly TemplateItem[];
  createdAt: Instant;
}): TemplateVersion {
  if (params.items.length > DOMAIN_LIMITS.maxTemplateItemsPerApplication) {
    throw new DomainError(
      'TEMPLATE_ITEM_LIMIT_EXCEEDED',
      `Template cannot contain more than ${DOMAIN_LIMITS.maxTemplateItemsPerApplication} items.`,
    );
  }
  const clonedItems: TemplateItem[] = params.items.map((item) => {
    parseLocalClockStrict(item.localStart);
    if (!Number.isInteger(item.durationMinutes) || item.durationMinutes <= 0) {
      throw new DomainError('INVALID_DURATION', `Template item "${item.id}" must have positive durationMinutes.`);
    }
    return {
      id: item.id,
      title: item.title,
      dayOffset: item.dayOffset,
      localStart: item.localStart,
      durationMinutes: item.durationMinutes,
      categoryId: item.categoryId,
      categoryLabelSnapshot: item.categoryLabelSnapshot,
      categoryColorSnapshot: item.categoryColorSnapshot,
      busy: item.busy,
      reminder: { ...item.reminder },
    };
  });

  return {
    id: params.id,
    templateId: params.templateId,
    workspaceId: params.workspaceId,
    versionNumber: params.versionNumber,
    name: params.name,
    items: Object.freeze(clonedItems),
    createdAt: params.createdAt,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

export interface RestoredBackupResult {
  workspaceId: EntityId;
  categories: Category[];
  activities: Activity[];
  tasks: Task[];
  templateVersions: TemplateVersion[];
  series: RoutineSeries[];
  exceptions: OccurrenceException[];
  /** Reminder delivery is always disabled after backup restore until explicitly authorized. */
  reminderDeliveryAuthorized: false;
  /** External grants/publications/credentials are structurally excluded on restore. */
  externalGrantsRestored: false;
}

/**
 * Restores a validated PersonalBackupEnvelope into a new private local workspace.
 * DISTINCT from template copies:
 * - Preserves owned completion history, categories, tasks, series, and recurrence exceptions.
 * - Remaps EVERY internal reference consistently (workspaceId, categoryId, seriesId, slotId,
 *   occurrenceKey, activity.origin, task.linkedActivityId).
 * - Strips server revisions, external grants, publications, and keeps reminder delivery disabled.
 * (ARCHITECTURE §5, PRD YP-09, TEST_PLAN TC-008, TC-020).
 */
export function restorePersonalBackupIntoNewWorkspace(params: {
  envelope: PersonalBackupEnvelope;
  targetWorkspaceId: EntityId;
  nextId: (prefix: string) => EntityId;
}): RestoredBackupResult {
  const { envelope, targetWorkspaceId, nextId } = params;
  if (envelope.product !== 'Yompaa' || envelope.exportType !== 'personalBackup') {
    throw new DomainError('VALIDATION_ERROR', 'Unsupported backup envelope header.');
  }
  if (envelope.schemaVersion > CURRENT_SCHEMA_VERSION || envelope.schemaVersion < 1) {
    throw new DomainError(
      'VALIDATION_ERROR',
      `Incompatible backup schema version: ${envelope.schemaVersion}`,
    );
  }

  const categoryIdMap = new Map<EntityId, EntityId>();
  const templateIdMap = new Map<EntityId, EntityId>();
  const templateVersionIdMap = new Map<EntityId, EntityId>();
  const seriesIdMap = new Map<EntityId, EntityId>();
  const slotIdMap = new Map<EntityId, EntityId>();
  const activityIdMap = new Map<EntityId, EntityId>();

  const categories: Category[] = envelope.categories.map((cat) => {
    const newCatId = nextId('cat');
    categoryIdMap.set(cat.id, newCatId);
    return {
      ...cat,
      id: newCatId,
      workspaceId: targetWorkspaceId,
      defaultReminder: { ...cat.defaultReminder },
      sharingSuggestion: { ...cat.sharingSuggestion },
    };
  });

  const templateVersions: TemplateVersion[] = envelope.templateVersions.map((tv) => {
    const newTvId = nextId('tv');
    const newTemplateId = templateIdMap.get(tv.templateId) ?? nextId('tpl');
    templateIdMap.set(tv.templateId, newTemplateId);
    templateVersionIdMap.set(tv.id, newTvId);
    return {
      ...tv,
      id: newTvId,
      templateId: newTemplateId,
      workspaceId: targetWorkspaceId,
      items: tv.items.map((item) => ({
        ...item,
        id: nextId('titem'),
        categoryId: item.categoryId ? categoryIdMap.get(item.categoryId) : undefined,
        reminder: { ...item.reminder },
      })),
    };
  });

  const series: RoutineSeries[] = envelope.series.map((s) => {
    const newSeriesId = nextId('ser');
    const newSlotId = slotIdMap.get(s.slotId) ?? nextId('slot');
    seriesIdMap.set(s.id, newSeriesId);
    slotIdMap.set(s.slotId, newSlotId);
    return {
      ...s,
      id: newSeriesId,
      workspaceId: targetWorkspaceId,
      slotId: newSlotId,
      templateVersionId: s.templateVersionId ? templateVersionIdMap.get(s.templateVersionId) : undefined,
      contentSnapshot: {
        ...s.contentSnapshot,
        categoryId: s.contentSnapshot.categoryId
          ? categoryIdMap.get(s.contentSnapshot.categoryId)
          : undefined,
        reminder: { ...s.contentSnapshot.reminder },
      },
      repeat: {
        ...s.repeat,
        weekdays: s.repeat.weekdays ? [...s.repeat.weekdays] : undefined,
      },
      revision: 0, // Local restored workspace starts without server sync revision
    };
  });

  const remapOccurrenceKey = (oldKey: string): string => {
    const parsed = parseOccurrenceKey(oldKey);
    const remappedSeriesId = seriesIdMap.get(parsed.seriesId);
    const remappedSlotId = slotIdMap.get(parsed.slotId);
    if (!remappedSeriesId || !remappedSlotId) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Backup references unknown series/slot in occurrenceKey "${oldKey}".`,
      );
    }
    return buildOccurrenceKey({
      seriesId: remappedSeriesId,
      slotId: remappedSlotId,
      originalLocalDate: parsed.originalLocalDate,
      originalLocalStart: parsed.originalLocalStart,
    });
  };

  const exceptions: OccurrenceException[] = envelope.exceptions.map((ex) => {
    const newSeriesId = seriesIdMap.get(ex.seriesId);
    const newSlotId = slotIdMap.get(ex.slotId);
    if (!newSeriesId || !newSlotId) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Backup exception "${ex.id}" references missing series "${ex.seriesId}" or slot "${ex.slotId}".`,
      );
    }
    const newKey = remapOccurrenceKey(ex.occurrenceKey);
    return {
      ...ex,
      id: nextId('ex'),
      workspaceId: targetWorkspaceId,
      seriesId: newSeriesId,
      slotId: newSlotId,
      occurrenceKey: newKey,
      scheduleOverride: ex.scheduleOverride
        ? ex.scheduleOverride.kind === 'timed'
          ? { ...ex.scheduleOverride }
          : { ...ex.scheduleOverride }
        : undefined,
      contentOverride: ex.contentOverride
        ? {
            ...ex.contentOverride,
            categoryId: ex.contentOverride.categoryId
              ? categoryIdMap.get(ex.contentOverride.categoryId)
              : undefined,
            reminder: ex.contentOverride.reminder ? { ...ex.contentOverride.reminder } : undefined,
          }
        : undefined,
      completion: ex.completion, // Preserves owned completion history!
    };
  });

  const activities: Activity[] = envelope.activities.map((act) => {
    // Validate schedule before accepting into workspace
    scheduleToEffectiveInterval(act.schedule);
    const newActId = nextId('act');
    activityIdMap.set(act.id, newActId);
    return {
      ...act,
      id: newActId,
      workspaceId: targetWorkspaceId,
      schedule: act.schedule.kind === 'timed' ? { ...act.schedule } : { ...act.schedule },
      categoryId: act.categoryId ? categoryIdMap.get(act.categoryId) : undefined,
      origin: act.origin
        ? {
            seriesId: seriesIdMap.get(act.origin.seriesId) ?? act.origin.seriesId,
            occurrenceKey: remapOccurrenceKey(act.origin.occurrenceKey),
          }
        : undefined,
      completion: act.completion, // Preserves owned completion history!
      reminder: { ...act.reminder },
      revision: undefined, // Stripped server revision
    };
  });

  const tasks: Task[] = envelope.tasks.map((task) => ({
    ...task,
    id: nextId('task'),
    workspaceId: targetWorkspaceId,
    completed: task.completed, // Preserves owned completion history!
    linkedActivityId: task.linkedActivityId ? activityIdMap.get(task.linkedActivityId) : undefined,
  }));

  return {
    workspaceId: targetWorkspaceId,
    categories,
    activities,
    tasks,
    templateVersions,
    series,
    exceptions,
    reminderDeliveryAuthorized: false,
    externalGrantsRestored: false,
  };
}
