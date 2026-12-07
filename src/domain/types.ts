/**
 * Framework-independent Yompaa planning domain types.
 * Authority: ARCHITECTURE.md §3–7, PRD.md §6.
 * Contains zero React, DOM, browser API, or cloud provider dependencies.
 */

export type EntityId = string; // local UUID or opaque URL-safe cloud identity
export type ISODate = string; // strict YYYY-MM-DD, Gregorian storage
export type LocalClock = string; // strict HH:mm (24-hour); seconds excluded initially
export type Instant = string; // UTC ISO-8601 instant (e.g. 2026-11-26T02:00:00.000Z)
export type IanaZone = string; // validated IANA identifier (e.g. Asia/Bangkok)
export type Revision = number; // server-issued monotonic integer

export const CURRENT_SCHEMA_VERSION = 1 as const;

/** Defensive engineering bounds from ARCHITECTURE.md §3, §4.2, §5 (not paid tiers). */
export const DOMAIN_LIMITS = {
  maxTemplateItemsPerApplication: 100,
  maxExpansionWindowDays: 90,
  maxExpansionOccurrences: 2000,
  /** Conservative P1 backup import limits (5 MiB file size, 10,000 total entities). */
  maxBackupFileBytes: 5 * 1024 * 1024,
  maxBackupEntitiesTotal: 10_000,
} as const;

export type DomainErrorCode =
  | 'INVALID_DATE'
  | 'INVALID_TIME'
  | 'INVALID_INSTANT'
  | 'INVALID_ZONE'
  | 'INVALID_INTERVAL'
  | 'INVALID_DURATION'
  | 'INVALID_RECURRENCE_RULE'
  | 'EXPANSION_WINDOW_EXCEEDED'
  | 'EXPANSION_COUNT_EXCEEDED'
  | 'TEMPLATE_ITEM_LIMIT_EXCEEDED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'UNSAFE_FUTURE_SPLIT'
  | 'INVALID_PARTICIPATION_POLICY'
  | 'VALIDATION_ERROR'
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_QUOTA_EXCEEDED'
  | 'STORAGE_ABORTED'
  | 'MIGRATION_FAILED'
  | 'UPGRADE_BLOCKED'
  | 'VERSION_CONFLICT'
  | 'INCOMPATIBLE_SCHEMA'
  | 'BACKUP_TOO_LARGE'
  | 'UNSUPPORTED_BACKUP_DATA';

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: DomainErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.details = details;
  }
}

export type Schedule =
  | {
      kind: 'timed';
      start: Instant;
      end: Instant;
      displayZone: IanaZone;
    }
  | {
      kind: 'allDay';
      startDate: ISODate;
      endDateExclusive: ISODate;
      zone: IanaZone;
    };

export interface EffectiveInterval {
  startMs: number;
  endMs: number;
  start: Instant;
  end: Instant;
}

export type CompletionState = 'planned' | 'done' | 'skipped';

export interface ReminderPreference {
  enabled: boolean;
  offsetMinutes: number;
}

export type CategoryColorToken = 'blue' | 'orange' | 'lime' | 'brown';

export type SharingVisibility = 'private' | 'busyOnly' | 'permittedDetail';

export interface CategorySharingSuggestion {
  suggestedVisibility: SharingVisibility;
  suggestedOpenToJoin: boolean;
}

export interface Category {
  id: EntityId;
  workspaceId: EntityId;
  label: string;
  colorToken: CategoryColorToken;
  icon: string;
  defaultDurationMinutes: number;
  defaultReminder: ReminderPreference;
  /** Suggestions only — never authorize automatic publication (ARCHITECTURE §3, YP-03). */
  sharingSuggestion: CategorySharingSuggestion;
  archived: boolean;
  localVersion?: number;
  schemaVersion: number;
}

export interface ActivityOrigin {
  seriesId: EntityId;
  occurrenceKey: string;
}

export interface Activity {
  id: EntityId;
  workspaceId: EntityId;
  title: string;
  schedule: Schedule;
  categoryId?: EntityId;
  categoryLabelSnapshot?: string;
  categoryColorSnapshot?: CategoryColorToken;
  privateNotes?: string;
  privateLocation?: string;
  busy: boolean;
  completion: CompletionState;
  origin?: ActivityOrigin;
  /** Preference only — saving this is NOT proof of background reminder delivery (YP-10). */
  reminder: ReminderPreference;
  revision?: Revision;
  localVersion?: number;
  schemaVersion: number;
}

export interface Task {
  id: EntityId;
  workspaceId: EntityId;
  title: string;
  /** Due date is NOT a timed activity (ARCHITECTURE §3, YP-04). */
  dueDate?: ISODate;
  completed: boolean;
  linkedActivityId?: EntityId;
  localVersion?: number;
  schemaVersion: number;
}

export interface TemplateItem {
  id: EntityId;
  title: string;
  dayOffset: number; // 0 = target day, 1 = next day (for overnight/multi-day)
  localStart: LocalClock;
  durationMinutes: number;
  categoryId?: EntityId;
  categoryLabelSnapshot?: string;
  categoryColorSnapshot?: CategoryColorToken;
  busy: boolean;
  reminder: ReminderPreference;
}

/**
 * Immutable template version snapshot (ARCHITECTURE §3 & §4.1).
 * Contains no participants, permission grants, completion history, or calendar dates.
 */
export interface TemplateVersion {
  id: EntityId;
  templateId: EntityId;
  workspaceId: EntityId;
  versionNumber: number;
  name: string;
  items: readonly TemplateItem[];
  createdAt: Instant;
  schemaVersion: number;
}

export type TemplateConflictResolution = 'skip' | 'keepOverlap';

export interface TemplateApplicationRecord {
  applicationId: EntityId;
  workspaceId: EntityId;
  templateVersionId: EntityId;
  targetDates: readonly ISODate[];
  zone: IanaZone;
  payloadFingerprint: string;
  createdActivityIds: readonly EntityId[];
  skippedItemKeys: readonly string[];
  appliedAt: Instant;
}

export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7; // ISO Monday=1 ... Sunday=7

export interface RoutineContentSnapshot {
  title: string;
  categoryId?: EntityId;
  categoryLabel?: string;
  categoryColorToken?: CategoryColorToken;
  privateNotes?: string;
  privateLocation?: string;
  busy: boolean;
  reminder: ReminderPreference;
}

export interface RoutineRepeatRule {
  frequency: 'daily' | 'weekly';
  interval: 1;
  weekdays?: readonly IsoWeekday[];
}

export interface RoutineSeries {
  id: EntityId;
  workspaceId: EntityId;
  slotId: EntityId;
  contentSnapshot: RoutineContentSnapshot;
  startLocalDate: ISODate;
  localStart: LocalClock;
  zone: IanaZone;
  durationMinutes: number;
  repeat: RoutineRepeatRule;
  endLocalDateInclusive?: ISODate;
  templateVersionId?: EntityId;
  revision: Revision;
  schemaVersion: number;
}

export interface OccurrenceException {
  id: EntityId;
  workspaceId: EntityId;
  seriesId: EntityId;
  slotId: EntityId;
  /** Immutable identity surviving moves: `${seriesId}/${slotId}/${originalLocalDate}/${originalLocalStart}` */
  occurrenceKey: string;
  originalLocalDate: ISODate;
  originalLocalStart: LocalClock;
  /** Optional schedule override; effective interval is derived from this when present. */
  scheduleOverride?: Schedule;
  contentOverride?: Partial<RoutineContentSnapshot>;
  cancelled: boolean;
  completion: CompletionState;
  updatedAt: Instant;
  schemaVersion: number;
}

export type DstAdjustmentKind = 'exact' | 'ambiguous_earlier' | 'shifted_gap';

export interface ResolvedOccurrence {
  occurrenceKey: string;
  seriesId: EntityId;
  slotId: EntityId;
  workspaceId: EntityId;
  originalLocalDate: ISODate;
  originalLocalStart: LocalClock;
  schedule: Schedule;
  effectiveInterval: EffectiveInterval;
  title: string;
  categoryId?: EntityId;
  categoryLabel?: string;
  categoryColorToken?: CategoryColorToken;
  privateNotes?: string;
  privateLocation?: string;
  busy: boolean;
  completion: CompletionState;
  reminder: ReminderPreference;
  isMoved: boolean;
  isException: boolean;
  dstAdjustment: DstAdjustmentKind;
  resolvedOffsetMinutes?: number;
}

/**
 * Publication & Participation contracts (ARCHITECTURE §3 & §7).
 * Defined as domain contracts in P0; online P4 endpoints are NOT active in P0.
 */
export interface Publication {
  id: EntityId;
  ownerId: EntityId;
  sourceWorkspaceId: EntityId;
  sourceActivityId?: EntityId;
  sourceOccurrenceKey?: string;
  visibility: Exclude<SharingVisibility, 'private'>;
  /** Structurally absent on busyOnly publications (ARCHITECTURE §7.1). */
  publicTitle?: string;
  publicLocation?: string;
  schedule: Schedule;
  contentRevision: Revision;
  scheduleRevision: Revision;
  openToJoin: boolean;
  /** Additional joining participants excluding the organizer (ARCHITECTURE §7.2). */
  additionalCapacity?: number;
  audienceRecipientIds: readonly EntityId[];
  status: 'active' | 'cancelled' | 'revoked';
  expiresAt?: Instant;
}

export type ParticipationResponse = 'interested' | 'going' | 'notGoing' | 'withdrawn';
export type ParticipationApproval = 'pending' | 'approved' | 'declined' | 'notRequired';

export interface Participation {
  id: EntityId;
  publicationId: EntityId;
  requesterIdentityId: EntityId; // verified account or resource-scoped guest ID, never display name
  response: ParticipationResponse;
  approval: ParticipationApproval;
  requestedScheduleRevision: Revision;
  acceptedScheduleRevision?: Revision;
}

export type WorkspaceKind = 'demo' | 'localOnly' | 'syncedOptIn';

export interface Workspace {
  id: EntityId;
  kind: WorkspaceKind;
  label: string;
  /** True only when user explicitly opted this workspace into D-SYNC=A cloud sync (never true in P0/P1). */
  cloudSyncOptedIn: boolean;
  createdAt?: Instant;
  localVersion?: number;
  schemaVersion: number;
}

export interface CopyOperationRecord {
  operationId: EntityId;
  workspaceId: EntityId;
  kind: 'activityCopy' | 'dayCopy';
  payloadFingerprint: string;
  createdActivityIds: readonly EntityId[];
  skippedSourceIds: readonly EntityId[];
  createdAt: Instant;
}

export interface MigrationJournalEntry {
  id: string;
  fromVersion: number;
  toVersion: number;
  status: 'completed' | 'failed';
  recordedAt: Instant;
  note?: string;
}

export interface PersonalBackupEnvelope {
  product: 'Yompaa';
  exportType: 'personalBackup';
  schemaVersion: number;
  exportedAt: Instant;
  sourceZone: IanaZone;
  categories: readonly Category[];
  activities: readonly Activity[];
  tasks: readonly Task[];
  templateVersions: readonly TemplateVersion[];
  series: readonly RoutineSeries[];
  exceptions: readonly OccurrenceException[];
}
