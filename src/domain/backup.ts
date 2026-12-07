/**
 * Versioned personal JSON backup export, strict pre-write validation,
 * dry-run summary, and atomic restoration into a new separate private local workspace.
 * Authority: ARCHITECTURE.md §5; PRD.md YP-09; TEST_PLAN.md TC-008, TC-009, TC-020.
 *
 * Strict guarantees:
 * - Exports one consistent snapshot of one selected real workspace (never mixes demo/real).
 * - Excludes credentials, tokens, push endpoints, and external grants.
 * - Validates file size (<= 5 MiB), entity count (<= 10,000), schema version, strict fields
 *   (never silently drops unsupported fields), dates/zones/intervals, and internal references
 *   BEFORE any storage write.
 * - Restores into a brand-new separate local workspace atomically, preserving owned completion
 *   history and exceptions while remapping every internal reference and keeping reminders disabled.
 */

import { z } from 'zod';
import {
  assertValidIanaZone,
  isValidISODate,
  isValidLocalClock,
  parseInstantStrict,
} from './time';
import { parseOccurrenceKey } from './recurrence';
import { restorePersonalBackupIntoNewWorkspace, type RestoredBackupResult } from './templates';
import type { PlannerRepository } from './repositories';
import {
  CURRENT_SCHEMA_VERSION,
  DOMAIN_LIMITS,
  DomainError,
  type EntityId,
  type IanaZone,
  type Instant,
  type PersonalBackupEnvelope,
  type Workspace,
} from './types';

export const BACKUP_SUPPORTED_SCHEMA_VERSION = CURRENT_SCHEMA_VERSION;

const isoDateStrict = z.string().refine((v) => isValidISODate(v), 'Invalid Gregorian YYYY-MM-DD date');
const localClockStrict = z.string().refine((v) => isValidLocalClock(v), 'Invalid HH:mm local clock');
const ianaZoneStrict = z.string().refine((v) => {
  try {
    assertValidIanaZone(v);
    return true;
  } catch {
    return false;
  }
}, 'Invalid IANA time zone');
const instantStrict = z.string().refine((v) => {
  try {
    parseInstantStrict(v);
    return true;
  } catch {
    return false;
  }
}, 'Invalid explicit ISO-8601 instant');

const reminderPrefStrict = z
  .object({
    enabled: z.boolean(),
    offsetMinutes: z.number().int().min(0).max(1440),
  })
  .strict();

const scheduleStrict = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('timed'),
      start: instantStrict,
      end: instantStrict,
      displayZone: ianaZoneStrict,
    })
    .strict()
    .refine((s) => parseInstantStrict(s.end) > parseInstantStrict(s.start), {
      message: 'Timed schedule end must be strictly after start',
    }),
  z
    .object({
      kind: z.literal('allDay'),
      startDate: isoDateStrict,
      endDateExclusive: isoDateStrict,
      zone: ianaZoneStrict,
    })
    .strict()
    .refine((s) => s.endDateExclusive > s.startDate, {
      message: 'All-day endDateExclusive must be after startDate',
    }),
]);

const categoryStrict = z
  .object({
    id: z.string().min(1).max(128),
    workspaceId: z.string().min(1).max(128),
    label: z.string().trim().min(1).max(80),
    colorToken: z.enum(['blue', 'orange', 'lime', 'brown']),
    icon: z.string().min(1).max(40),
    defaultDurationMinutes: z.number().int().min(5).max(1440),
    defaultReminder: reminderPrefStrict,
    sharingSuggestion: z
      .object({
        suggestedVisibility: z.enum(['private', 'busyOnly', 'permittedDetail']),
        suggestedOpenToJoin: z.boolean(),
      })
      .strict(),
    archived: z.boolean(),
    localVersion: z.number().int().min(1).optional(),
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
  })
  .strict();

const activityStrict = z
  .object({
    id: z.string().min(1).max(128),
    workspaceId: z.string().min(1).max(128),
    title: z.string().trim().min(1).max(200),
    schedule: scheduleStrict,
    categoryId: z.string().min(1).max(128).optional(),
    categoryLabelSnapshot: z.string().max(80).optional(),
    categoryColorSnapshot: z.enum(['blue', 'orange', 'lime', 'brown']).optional(),
    privateNotes: z.string().max(4000).optional(),
    privateLocation: z.string().max(300).optional(),
    busy: z.boolean(),
    completion: z.enum(['planned', 'done', 'skipped']),
    origin: z
      .object({
        seriesId: z.string().min(1).max(128),
        occurrenceKey: z.string().min(1).max(256),
      })
      .strict()
      .optional(),
    reminder: reminderPrefStrict,
    revision: z.number().int().min(0).optional(),
    localVersion: z.number().int().min(1).optional(),
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
  })
  .strict();

const taskStrict = z
  .object({
    id: z.string().min(1).max(128),
    workspaceId: z.string().min(1).max(128),
    title: z.string().trim().min(1).max(200),
    dueDate: isoDateStrict.optional(),
    completed: z.boolean(),
    linkedActivityId: z.string().min(1).max(128).optional(),
    localVersion: z.number().int().min(1).optional(),
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
  })
  .strict();

const templateItemStrict = z
  .object({
    id: z.string().min(1).max(128),
    title: z.string().trim().min(1).max(200),
    dayOffset: z.number().int().min(0).max(7),
    localStart: localClockStrict,
    durationMinutes: z.number().int().min(1).max(1440 * 7),
    categoryId: z.string().min(1).max(128).optional(),
    categoryLabelSnapshot: z.string().max(80).optional(),
    categoryColorSnapshot: z.enum(['blue', 'orange', 'lime', 'brown']).optional(),
    busy: z.boolean(),
    reminder: reminderPrefStrict,
  })
  .strict();

const templateVersionStrict = z
  .object({
    id: z.string().min(1).max(128),
    templateId: z.string().min(1).max(128),
    workspaceId: z.string().min(1).max(128),
    versionNumber: z.number().int().min(1),
    name: z.string().trim().min(1).max(120),
    items: z.array(templateItemStrict).max(DOMAIN_LIMITS.maxTemplateItemsPerApplication),
    createdAt: instantStrict,
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
  })
  .strict();

const routineContentSnapshotStrict = z
  .object({
    title: z.string().trim().min(1).max(200),
    categoryId: z.string().min(1).max(128).optional(),
    categoryLabel: z.string().max(80).optional(),
    categoryColorToken: z.enum(['blue', 'orange', 'lime', 'brown']).optional(),
    privateNotes: z.string().max(4000).optional(),
    privateLocation: z.string().max(300).optional(),
    busy: z.boolean(),
    reminder: reminderPrefStrict,
  })
  .strict();

const routineSeriesStrict = z
  .object({
    id: z.string().min(1).max(128),
    workspaceId: z.string().min(1).max(128),
    slotId: z.string().min(1).max(128),
    contentSnapshot: routineContentSnapshotStrict,
    startLocalDate: isoDateStrict,
    localStart: localClockStrict,
    zone: ianaZoneStrict,
    durationMinutes: z.number().int().min(1).max(1440 * 7),
    repeat: z
      .object({
        frequency: z.enum(['daily', 'weekly']),
        interval: z.literal(1),
        weekdays: z.array(z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7)])).optional(),
      })
      .strict(),
    endLocalDateInclusive: isoDateStrict.optional(),
    templateVersionId: z.string().min(1).max(128).optional(),
    revision: z.number().int().min(0),
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
  })
  .strict();

const occurrenceExceptionStrict = z
  .object({
    id: z.string().min(1).max(128),
    workspaceId: z.string().min(1).max(128),
    seriesId: z.string().min(1).max(128),
    slotId: z.string().min(1).max(128),
    occurrenceKey: z.string().min(1).max(256),
    originalLocalDate: isoDateStrict,
    originalLocalStart: localClockStrict,
    scheduleOverride: scheduleStrict.optional(),
    contentOverride: routineContentSnapshotStrict.partial().optional(),
    cancelled: z.boolean(),
    completion: z.enum(['planned', 'done', 'skipped']),
    updatedAt: instantStrict,
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
  })
  .strict();

const personalBackupEnvelopeStrict = z
  .object({
    product: z.literal('Yompaa'),
    exportType: z.literal('personalBackup'),
    schemaVersion: z.number().int().min(1).max(BACKUP_SUPPORTED_SCHEMA_VERSION),
    exportedAt: instantStrict,
    sourceZone: ianaZoneStrict,
    categories: z.array(categoryStrict),
    activities: z.array(activityStrict),
    tasks: z.array(taskStrict),
    templateVersions: z.array(templateVersionStrict),
    series: z.array(routineSeriesStrict),
    exceptions: z.array(occurrenceExceptionStrict),
  })
  .strict();

export interface BackupDryRunSummary {
  envelope: PersonalBackupEnvelope;
  schemaVersion: number;
  exportedAt: Instant;
  sourceZone: IanaZone;
  totalEntities: number;
  counts: {
    categories: number;
    activities: number;
    completedActivities: number;
    tasks: number;
    completedTasks: number;
    templateVersions: number;
    series: number;
    exceptions: number;
  };
  containsPrivateNotes: boolean;
}

/**
 * Exports a consistent snapshot of ONE selected real workspace.
 * Explicitly rejects demo workspaces so demo and real data are never mixed.
 */
export async function exportWorkspacePersonalBackup(params: {
  repo: PlannerRepository;
  workspaceId: EntityId;
  sourceZone: IanaZone;
  now: Instant;
}): Promise<PersonalBackupEnvelope> {
  assertValidIanaZone(params.sourceZone);
  const workspace = await params.repo.getWorkspace(params.workspaceId);
  if (!workspace) {
    throw new DomainError('VALIDATION_ERROR', `Workspace "${params.workspaceId}" does not exist.`);
  }
  if (workspace.kind === 'demo') {
    throw new DomainError(
      'VALIDATION_ERROR',
      'Cannot export a synthetic demo workspace as a personal backup.',
    );
  }

  const [categories, activities, tasks, templateVersions, series, exceptions] = await Promise.all([
    params.repo.listCategories(params.workspaceId),
    params.repo.listActivities(params.workspaceId),
    params.repo.listTasks(params.workspaceId),
    params.repo.listTemplateVersions(params.workspaceId),
    params.repo.listRoutineSeries(params.workspaceId),
    params.repo.listOccurrenceExceptions(params.workspaceId),
  ]);

  // Strip server revisions / external authority fields if any exist.
  const sanitizedActivities = activities.map(({ revision: _rev, ...rest }) => ({
    ...rest,
    schedule: rest.schedule.kind === 'timed' ? { ...rest.schedule } : { ...rest.schedule },
    reminder: { ...rest.reminder },
  }));

  return {
    product: 'Yompaa',
    exportType: 'personalBackup',
    schemaVersion: BACKUP_SUPPORTED_SCHEMA_VERSION,
    exportedAt: params.now,
    sourceZone: params.sourceZone,
    categories,
    activities: sanitizedActivities,
    tasks,
    templateVersions,
    series: series.map((s) => ({ ...s, revision: 0 })),
    exceptions,
  };
}

/**
 * Strictly validates raw backup JSON before ANY storage write.
 * Rejects oversized files, corrupt JSON, unknown schema versions, unsupported extra fields,
 * duplicate IDs, and broken internal references with actionable DomainErrors.
 */
export function validateAndPreviewPersonalBackup(
  rawJson: string,
  byteLength?: number,
): BackupDryRunSummary {
  const actualBytes = byteLength ?? new TextEncoder().encode(rawJson).byteLength;
  if (actualBytes > DOMAIN_LIMITS.maxBackupFileBytes) {
    throw new DomainError(
      'BACKUP_TOO_LARGE',
      `Backup file (${(actualBytes / (1024 * 1024)).toFixed(2)} MiB) exceeds maximum allowed 5 MiB.`,
      { actualBytes, maxBytes: DOMAIN_LIMITS.maxBackupFileBytes },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new DomainError('VALIDATION_ERROR', 'Backup file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new DomainError('VALIDATION_ERROR', 'Backup root must be a JSON object.');
  }

  const rawObj = parsed as Record<string, unknown>;
  if (rawObj.product !== 'Yompaa' || rawObj.exportType !== 'personalBackup') {
    throw new DomainError(
      'UNSUPPORTED_BACKUP_DATA',
      'File is not a supported Yompaa personal backup envelope.',
    );
  }

  if (
    typeof rawObj.schemaVersion !== 'number' ||
    !Number.isInteger(rawObj.schemaVersion) ||
    rawObj.schemaVersion < 1 ||
    rawObj.schemaVersion > BACKUP_SUPPORTED_SCHEMA_VERSION
  ) {
    throw new DomainError(
      'INCOMPATIBLE_SCHEMA',
      `Unsupported backup schemaVersion "${String(rawObj.schemaVersion)}". Supported version: ${BACKUP_SUPPORTED_SCHEMA_VERSION}.`,
    );
  }

  const check = personalBackupEnvelopeStrict.safeParse(parsed);
  if (!check.success) {
    const firstIssue = check.error.issues[0];
    const isUnrecognized = firstIssue?.code === 'unrecognized_keys';
    throw new DomainError(
      isUnrecognized ? 'UNSUPPORTED_BACKUP_DATA' : 'VALIDATION_ERROR',
      isUnrecognized
        ? `Backup contains unsupported fields (${firstIssue.message}); unsupported data cannot be silently dropped.`
        : `Invalid backup data at "${firstIssue?.path.join('.') || 'root'}": ${firstIssue?.message ?? 'schema validation failed'}`,
    );
  }

  const envelope = check.data as PersonalBackupEnvelope;
  const totalEntities =
    envelope.categories.length +
    envelope.activities.length +
    envelope.tasks.length +
    envelope.templateVersions.length +
    envelope.series.length +
    envelope.exceptions.length;

  if (totalEntities > DOMAIN_LIMITS.maxBackupEntitiesTotal) {
    throw new DomainError(
      'BACKUP_TOO_LARGE',
      `Backup contains ${totalEntities} entities, exceeding maximum allowed ${DOMAIN_LIMITS.maxBackupEntitiesTotal}.`,
      { totalEntities, max: DOMAIN_LIMITS.maxBackupEntitiesTotal },
    );
  }

  // Enforce unique IDs and internal referential integrity before writes
  const categoryIds = new Set<string>();
  for (const cat of envelope.categories) {
    if (categoryIds.has(cat.id)) {
      throw new DomainError('VALIDATION_ERROR', `Duplicate category ID "${cat.id}" in backup.`);
    }
    categoryIds.add(cat.id);
  }

  const templateVersionIds = new Set<string>();
  for (const tv of envelope.templateVersions) {
    if (templateVersionIds.has(tv.id)) {
      throw new DomainError('VALIDATION_ERROR', `Duplicate templateVersion ID "${tv.id}" in backup.`);
    }
    templateVersionIds.add(tv.id);
  }

  const seriesMap = new Map<string, string>(); // seriesId -> slotId
  for (const ser of envelope.series) {
    if (seriesMap.has(ser.id)) {
      throw new DomainError('VALIDATION_ERROR', `Duplicate routine series ID "${ser.id}" in backup.`);
    }
    if (ser.contentSnapshot.categoryId && !categoryIds.has(ser.contentSnapshot.categoryId)) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Routine series "${ser.id}" references missing category "${ser.contentSnapshot.categoryId}".`,
      );
    }
    if (ser.templateVersionId && !templateVersionIds.has(ser.templateVersionId)) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Routine series "${ser.id}" references missing templateVersion "${ser.templateVersionId}".`,
      );
    }
    seriesMap.set(ser.id, ser.slotId);
  }

  const exceptionKeys = new Set<string>();
  for (const ex of envelope.exceptions) {
    if (exceptionKeys.has(ex.occurrenceKey)) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Duplicate occurrence exception key "${ex.occurrenceKey}" in backup.`,
      );
    }
    const expectedSlot = seriesMap.get(ex.seriesId);
    if (!expectedSlot || expectedSlot !== ex.slotId) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Exception "${ex.id}" references unknown series "${ex.seriesId}" or mismatched slot "${ex.slotId}".`,
      );
    }
    const parsedKey = parseOccurrenceKey(ex.occurrenceKey);
    if (parsedKey.seriesId !== ex.seriesId || parsedKey.slotId !== ex.slotId) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Exception occurrenceKey "${ex.occurrenceKey}" does not match series/slot fields.`,
      );
    }
    exceptionKeys.add(ex.occurrenceKey);
  }

  const activityIds = new Set<string>();
  for (const act of envelope.activities) {
    if (activityIds.has(act.id)) {
      throw new DomainError('VALIDATION_ERROR', `Duplicate activity ID "${act.id}" in backup.`);
    }
    if (act.categoryId && !categoryIds.has(act.categoryId)) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Activity "${act.id}" references missing category "${act.categoryId}".`,
      );
    }
    if (act.origin) {
      const slot = seriesMap.get(act.origin.seriesId);
      const parsedKey = parseOccurrenceKey(act.origin.occurrenceKey);
      if (!slot || parsedKey.seriesId !== act.origin.seriesId || parsedKey.slotId !== slot) {
        throw new DomainError(
          'VALIDATION_ERROR',
          `Activity "${act.id}" has invalid routine origin "${act.origin.occurrenceKey}".`,
        );
      }
    }
    activityIds.add(act.id);
  }

  const taskIds = new Set<string>();
  for (const task of envelope.tasks) {
    if (taskIds.has(task.id)) {
      throw new DomainError('VALIDATION_ERROR', `Duplicate task ID "${task.id}" in backup.`);
    }
    if (task.linkedActivityId && !activityIds.has(task.linkedActivityId)) {
      throw new DomainError(
        'VALIDATION_ERROR',
        `Task "${task.id}" references missing linkedActivityId "${task.linkedActivityId}".`,
      );
    }
    taskIds.add(task.id);
  }

  return {
    envelope,
    schemaVersion: envelope.schemaVersion,
    exportedAt: envelope.exportedAt,
    sourceZone: envelope.sourceZone,
    totalEntities,
    counts: {
      categories: envelope.categories.length,
      activities: envelope.activities.length,
      completedActivities: envelope.activities.filter((a) => a.completion === 'done').length,
      tasks: envelope.tasks.length,
      completedTasks: envelope.tasks.filter((t) => t.completed).length,
      templateVersions: envelope.templateVersions.length,
      series: envelope.series.length,
      exceptions: envelope.exceptions.length,
    },
    containsPrivateNotes: envelope.activities.some((a) => Boolean(a.privateNotes?.trim())),
  };
}

export interface AtomicImportResult {
  workspace: Workspace;
  restored: RestoredBackupResult;
  summary: BackupDryRunSummary;
}

/**
 * Validates and atomically restores a personal backup into a NEW separate private local workspace.
 * Never merges into or overwrites existing workspaces.
 */
export async function importPersonalBackupIntoNewWorkspaceAtomic(params: {
  repo: PlannerRepository;
  rawJson: string;
  byteLength?: number;
  newWorkspaceId: EntityId;
  newWorkspaceLabel: string;
  now: Instant;
  nextId: (prefix: string) => EntityId;
}): Promise<AtomicImportResult> {
  const summary = validateAndPreviewPersonalBackup(params.rawJson, params.byteLength);
  const restored = restorePersonalBackupIntoNewWorkspace({
    envelope: summary.envelope,
    targetWorkspaceId: params.newWorkspaceId,
    nextId: params.nextId,
  });

  const newWorkspace: Workspace = {
    id: params.newWorkspaceId,
    kind: 'localOnly',
    label: params.newWorkspaceLabel,
    cloudSyncOptedIn: false,
    createdAt: params.now,
    localVersion: 1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // Ensure every restored record begins cleanly at localVersion = 1
  const normalizedRestored: RestoredBackupResult = {
    ...restored,
    categories: restored.categories.map((c) => ({ ...c, localVersion: 1 })),
    activities: restored.activities.map((a) => ({ ...a, localVersion: 1 })),
    tasks: restored.tasks.map((t) => ({ ...t, localVersion: 1 })),
  };

  await params.repo.restoreWorkspaceAtomic(newWorkspace, normalizedRestored);

  return {
    workspace: newWorkspace,
    restored: normalizedRestored,
    summary,
  };
}
