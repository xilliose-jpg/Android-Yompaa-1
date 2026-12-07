/**
 * Interfaces and boundary invariants for selected decisions D-REM=A and D-SYNC=A.
 * Authority: PRD.md §3, ARCHITECTURE.md §6–9, LEGAL_SECURITY.md §1.
 *
 * SETTLED DECISIONS (2026-11-26):
 * - D-REM=A: PWA with best-effort online Web Push and honest limitations; no exact offline-alarm promise.
 * - D-SYNC=A: Private planner cloud synchronization after each user explicitly opts in to the
 *   previewed workspace/scope. Sign-in alone never uploads an existing local planner.
 *
 * P0 LIMITATION: These are contract interfaces and pure guard rules only.
 * No cloud upload, production backend provisioning, or live push delivery is active in P0.
 */

import {
  DomainError,
  type EntityId,
  type Instant,
  type Publication,
  type Revision,
  type Workspace,
} from './types';

export const SELECTED_ARCHITECTURE_DECISIONS = {
  reminderMode: 'D-REM=A' as const,
  syncMode: 'D-SYNC=A' as const,
  decidedOn: '2026-11-26' as const,
  localFirstInitialPhases: 'P0-P2' as const,
  cloudAndPushActivationPhase: 'P3' as const,
  metadataOnlyUnsyncedRemindersStatus: 'DEFERRED' as const,
} as const;

/** Exact capability states required by ARCHITECTURE.md §9.1. */
export type ReminderCapabilityState =
  | 'unsupported'
  | 'foregroundOnly'
  | 'permissionNeeded'
  | 'enabledBestEffort'
  | 'denied'
  | 'subscriptionExpired'
  | 'temporarilyUnavailable';

export interface ReminderCapabilitySummary {
  state: ReminderCapabilityState;
  /** True only for in-tab cues while the app is open; never implies background delivery. */
  foregroundCueAvailable: boolean;
  /** True only when opted-in synced workspace + valid device subscription + permission exist (P3+). */
  bestEffortBackgroundEligible: boolean;
  /** Always false under D-REM=A PWA contract. */
  exactOfflineAlarmSupported: false;
  lastServerAcknowledgedRevision?: Revision;
  reasonCode: string;
}

export interface ForegroundCueRequest {
  cueId: EntityId;
  title: string;
  label: string;
  /** Explicitly marks this as a foreground-only cue, never a durable alarm. */
  deliveryClass: 'foregroundOnly';
}

export interface ForegroundCuePort {
  showForegroundCue(cue: ForegroundCueRequest): void;
}

export interface DeviceReminderAuthorization {
  deviceId: EntityId;
  workspaceId: EntityId;
  /** Separate from OS browser permission and separate from legal consent records (ARCHITECTURE §9.2). */
  reminderAuthorizationVersion: number;
  isPrimaryDevice: boolean;
  authorizedAt: Instant;
}

/**
 * Contract for P3 best-effort online Web Push (D-REM=A).
 * Not activated in P0.
 */
export interface BestEffortPushPort {
  readonly phaseAvailability: 'P3_NOT_ACTIVATED_IN_P0';
  inspectCapability(): Promise<ReminderCapabilitySummary>;
  registerPrimaryDevice(auth: DeviceReminderAuthorization): Promise<{
    accepted: boolean;
    routingRevision?: Revision;
    errorCode?: string;
  }>;
  retireDevice(deviceId: EntityId): Promise<void>;
}

/**
 * Preview presented to the user BEFORE any private-planner cloud upload under D-SYNC=A.
 * Sign-in alone never triggers upload (PRD YP-11, LEGAL_SECURITY LS-01).
 */
export interface SyncUploadPreview {
  workspaceId: EntityId;
  activityCount: number;
  categoryCount: number;
  templateVersionCount: number;
  routineSeriesCount: number;
  exceptionCount: number;
  /** Explicitly confirms whether the local original will be preserved until server verification. */
  preservesLocalOriginalUntilVerified: true;
  /** Signing in does not publish any social occurrences. */
  createsSocialPublications: false;
}

export interface AccountSignInSession {
  accountId: EntityId;
  signedInAt: Instant;
  /** Signing in alone NEVER sets private planner upload to authorized. */
  localWorkspaceUploadedOnSignIn: false;
}

export interface PrivateSyncCommandEnvelope {
  operationId: EntityId;
  workspaceId: EntityId;
  replayLeaseId: EntityId;
  creationEpochNamespace: string;
  objectId: EntityId;
  expectedRevision: Revision;
  mutationType: 'create' | 'update' | 'delete';
}

/**
 * Contract for P3 opt-in private cloud synchronization (D-SYNC=A).
 * Not activated in P0.
 */
export interface PrivateCloudSyncPort {
  readonly phaseAvailability: 'P3_NOT_ACTIVATED_IN_P0';
  buildUploadPreview(workspaceId: EntityId): Promise<SyncUploadPreview>;
  optInAndUploadWorkspace(params: {
    workspaceId: EntityId;
    preview: SyncUploadPreview;
    explicitUserConfirmationAt: Instant;
  }): Promise<{ accepted: boolean; batchId?: EntityId; errorCode?: string }>;
  submitPrivateCommand(command: PrivateSyncCommandEnvelope): Promise<{
    status: 'acknowledged' | 'conflict' | 'leaseExpired' | 'rejected';
    resultingRevision?: Revision;
  }>;
}

/**
 * Contract for P4 single-occurrence publication (independent of whole-workspace cloud sync).
 * Not activated in P0.
 */
export interface SingleOccurrencePublicationPort {
  readonly phaseAvailability: 'P4_NOT_ACTIVATED_IN_P0';
  publishApprovedSnapshot(params: {
    sourceWorkspaceId: EntityId;
    publication: Publication;
    explicitOwnerApprovalAt: Instant;
  }): Promise<{ acknowledged: boolean; publicationId?: EntityId; scheduleRevision?: Revision }>;
}

/**
 * Pure policy guard enforcing D-REM=A + D-SYNC=A staging contract:
 * Initial personal background reminders require an explicitly opted-in synced workspace
 * AND separate device/reminder authorization. Local-only workspaces retain foreground cues only.
 */
export function evaluatePersonalBackgroundReminderEligibility(params: {
  workspace: Workspace;
  hasSeparateDeviceReminderAuth: boolean;
  browserNotificationPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  hasActivePushSubscription: boolean;
  backendEnabled: boolean;
}): ReminderCapabilitySummary {
  if (!params.backendEnabled) {
    return {
      state: 'foregroundOnly',
      foregroundCueAvailable: true,
      bestEffortBackgroundEligible: false,
      exactOfflineAlarmSupported: false,
      reasonCode: 'P0_LOCAL_ONLY_NO_BACKEND',
    };
  }

  if (params.workspace.kind !== 'syncedOptIn' || !params.workspace.cloudSyncOptedIn) {
    return {
      state: 'foregroundOnly',
      foregroundCueAvailable: true,
      bestEffortBackgroundEligible: false,
      exactOfflineAlarmSupported: false,
      reasonCode: 'WORKSPACE_NOT_OPTED_IN_TO_SYNC',
    };
  }

  if (params.browserNotificationPermission === 'unsupported') {
    return {
      state: 'unsupported',
      foregroundCueAvailable: true,
      bestEffortBackgroundEligible: false,
      exactOfflineAlarmSupported: false,
      reasonCode: 'BROWSER_NOTIFICATIONS_UNSUPPORTED',
    };
  }

  if (params.browserNotificationPermission === 'denied') {
    return {
      state: 'denied',
      foregroundCueAvailable: true,
      bestEffortBackgroundEligible: false,
      exactOfflineAlarmSupported: false,
      reasonCode: 'BROWSER_PERMISSION_DENIED',
    };
  }

  if (!params.hasSeparateDeviceReminderAuth || params.browserNotificationPermission === 'default') {
    return {
      state: 'permissionNeeded',
      foregroundCueAvailable: true,
      bestEffortBackgroundEligible: false,
      exactOfflineAlarmSupported: false,
      reasonCode: 'DEVICE_OR_PERMISSION_AUTH_REQUIRED',
    };
  }

  if (!params.hasActivePushSubscription) {
    return {
      state: 'subscriptionExpired',
      foregroundCueAvailable: true,
      bestEffortBackgroundEligible: false,
      exactOfflineAlarmSupported: false,
      reasonCode: 'PUSH_SUBSCRIPTION_MISSING_OR_EXPIRED',
    };
  }

  return {
    state: 'enabledBestEffort',
    foregroundCueAvailable: true,
    bestEffortBackgroundEligible: true,
    exactOfflineAlarmSupported: false,
    reasonCode: 'BEST_EFFORT_ONLINE_WEB_PUSH_ELIGIBLE',
  };
}

/**
 * Enforces PRD YP-13 & ARCHITECTURE §7.1:
 * Private or busy-only publications MUST NEVER allow openToJoin participation,
 * and busy-only publications must omit publicTitle and publicLocation structurally.
 */
export function assertValidPublicationContract(publication: Publication): void {
  if (publication.visibility === 'busyOnly') {
    if (publication.openToJoin) {
      throw new DomainError(
        'INVALID_PARTICIPATION_POLICY',
        'Busy-only publications cannot enable Open to Join participation.',
      );
    }
    if (publication.publicTitle !== undefined || publication.publicLocation !== undefined) {
      throw new DomainError(
        'VALIDATION_ERROR',
        'Busy-only publications must structurally omit publicTitle and publicLocation.',
      );
    }
  }
  if (
    publication.additionalCapacity !== undefined &&
    (!Number.isInteger(publication.additionalCapacity) || publication.additionalCapacity < 1)
  ) {
    throw new DomainError(
      'VALIDATION_ERROR',
      'additionalCapacity (excluding organizer) must be a positive integer when set.',
    );
  }
}

/**
 * Proves the D-SYNC=A sign-in boundary: signing in does not mutate or upload an existing local workspace.
 */
export function createAccountSessionWithoutLocalUpload(
  accountId: EntityId,
  signedInAt: Instant,
  existingLocalWorkspace: Workspace,
): { session: AccountSignInSession; localWorkspace: Workspace } {
  return {
    session: {
      accountId,
      signedInAt,
      localWorkspaceUploadedOnSignIn: false,
    },
    localWorkspace: {
      ...existingLocalWorkspace,
      // Explicitly unchanged: sign-in never sets cloudSyncOptedIn to true.
      cloudSyncOptedIn: existingLocalWorkspace.cloudSyncOptedIn,
    },
  };
}
