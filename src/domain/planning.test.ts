/**
 * Executable P0 domain proofs with independent expected results.
 * Run with: npx --yes tsx --test src/domain/planning.test.ts
 *
 * Covers:
 * - Half-open interval overlap & adjacent boundaries (ARCHITECTURE §3, TC-001/002)
 * - Overnight explicit instants & all-day non-UTC date handling (TC-002)
 * - Stable original occurrence identity & one-occurrence moves (TC-015)
 * - Effective-interval lookup of moved exceptions across month/query boundaries (TC-015)
 * - Bounded daily/weekly recurrence expansion & hard window/count limits (TC-018)
 * - Specified DST handling: America/New_York spring-forward gap & fall-back fold + elapsed duration (TC-017)
 * - Leap day, year boundary, Asia/Bangkok & UTC fixtures (TEST_PLAN §2)
 * - Safe future-series split guard (ARCHITECTURE §4.4, TC-016)
 * - Immutable template versions & idempotent template application retries (TC-012/013/014)
 * - Distinct personal template copy (resets completion/authority) vs personal backup restore
 *   (preserves owned history, remaps internal references, strips external grants) (TC-005/008/020)
 * - Selected D-REM=A & D-SYNC=A boundary guards (sign-in without upload, busy-only join rejection)
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatInstantInZone,
  intervalsOverlap,
  resolveLocalWallTime,
  scheduleToEffectiveInterval,
  schedulesOverlap,
  validateSchedule,
} from './time';
import {
  buildOccurrenceKey,
  evaluateFutureSeriesSplitGuard,
  expandRoutineOccurrences,
  moveSingleOccurrence,
} from './recurrence';
import {
  copyActivityAsPrivateCopy,
  createSanitizedTemplateVersion,
  previewTemplateApplication,
  restorePersonalBackupIntoNewWorkspace,
} from './templates';
import { applyTemplateVersionIdempotent } from './repositories';
import { InMemoryTestPlannerRepository } from './memoryRepository';
import {
  assertValidPublicationContract,
  createAccountSessionWithoutLocalUpload,
  evaluatePersonalBackgroundReminderEligibility,
  SELECTED_ARCHITECTURE_DECISIONS,
} from './ports';
import {
  CURRENT_SCHEMA_VERSION,
  DomainError,
  type Activity,
  type OccurrenceException,
  type PersonalBackupEnvelope,
  type RoutineSeries,
  type Schedule,
  type Workspace,
} from './types';

test('Half-open intervals: adjacent blocks do not overlap; partial overlap is detected; invalid durations throw', () => {
  const blockA: Schedule = {
    kind: 'timed',
    start: '2026-11-26T02:00:00.000Z', // 09:00 Asia/Bangkok
    end: '2026-11-26T03:00:00.000Z',   // 10:00 Asia/Bangkok
    displayZone: 'Asia/Bangkok',
  };
  const blockAdjacent: Schedule = {
    kind: 'timed',
    start: '2026-11-26T03:00:00.000Z', // 10:00 Asia/Bangkok
    end: '2026-11-26T04:00:00.000Z',   // 11:00 Asia/Bangkok
    displayZone: 'Asia/Bangkok',
  };
  const blockOverlapping: Schedule = {
    kind: 'timed',
    start: '2026-11-26T02:45:00.000Z', // 09:45 Asia/Bangkok
    end: '2026-11-26T03:30:00.000Z',   // 10:30 Asia/Bangkok
    displayZone: 'Asia/Bangkok',
  };

  assert.equal(schedulesOverlap(blockA, blockAdjacent), false);
  assert.equal(schedulesOverlap(blockAdjacent, blockA), false);
  assert.equal(schedulesOverlap(blockA, blockOverlapping), true);
  assert.equal(schedulesOverlap(blockAdjacent, blockOverlapping), true);

  // Zero-duration and negative-duration intervals must be rejected
  assert.throws(
    () =>
      validateSchedule({
        kind: 'timed',
        start: '2026-11-26T02:00:00.000Z',
        end: '2026-11-26T02:00:00.000Z',
        displayZone: 'Asia/Bangkok',
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'INVALID_INTERVAL',
  );

  assert.throws(
    () =>
      validateSchedule({
        kind: 'timed',
        start: '2026-11-26T03:00:00.000Z',
        end: '2026-11-26T02:00:00.000Z',
        displayZone: 'Asia/Bangkok',
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'INVALID_INTERVAL',
  );
});

test('Overnight timed blocks and all-day dates do not shift through UTC conversion', () => {
  // All-day 2026-11-26 in Asia/Bangkok (+07:00) spans 2026-11-25T17:00:00.000Z to 2026-11-26T17:00:00.000Z
  const allDayBkk: Schedule = {
    kind: 'allDay',
    startDate: '2026-11-26',
    endDateExclusive: '2026-11-27',
    zone: 'Asia/Bangkok',
  };
  const interval = scheduleToEffectiveInterval(allDayBkk);
  assert.equal(interval.start, '2026-11-25T17:00:00.000Z');
  assert.equal(interval.end, '2026-11-26T17:00:00.000Z');

  // Overnight 23:30 Asia/Bangkok on 2026-12-31 to 00:30 on 2027-01-01 (year boundary)
  const startYearEnd = resolveLocalWallTime('2026-12-31', '23:30', 'Asia/Bangkok');
  assert.equal(startYearEnd.instant, '2026-12-31T16:30:00.000Z');
  const endNewYearMs = startYearEnd.millis + 60 * 60_000;
  assert.equal(new Date(endNewYearMs).toISOString(), '2026-12-31T17:30:00.000Z');
  const formattedEnd = formatInstantInZone('2026-12-31T17:30:00.000Z', 'Asia/Bangkok');
  assert.equal(formattedEnd.localDate, '2027-01-01');
  assert.equal(formattedEnd.localClock, '00:30');

  // Leap day 2024-02-29 is valid; nonexistent 2026-02-29 is rejected
  const leapValid = resolveLocalWallTime('2024-02-29', '08:00', 'UTC');
  assert.equal(leapValid.instant, '2024-02-29T08:00:00.000Z');

  assert.throws(
    () => resolveLocalWallTime('2026-02-29', '08:00', 'UTC'),
    (err: unknown) => err instanceof DomainError && err.code === 'INVALID_DATE',
  );
});

test('DST policy (TC-017): New York spring-forward gap shifts forward by gap; fall-back fold picks earlier offset; elapsed duration holds', () => {
  // Independent expected result from TEST_PLAN §2 & ARCHITECTURE §4.3:
  // 2026-03-08 02:30 America/New_York does not exist (02:00 EST -> 03:00 EDT).
  // Must shift forward by 60-minute gap to 03:30 EDT = 2026-03-08T07:30:00.000Z.
  const springRes = resolveLocalWallTime('2026-03-08', '02:30', 'America/New_York');
  assert.equal(springRes.adjustment, 'shifted_gap');
  assert.equal(springRes.resolvedLocalDate, '2026-03-08');
  assert.equal(springRes.resolvedLocalClock, '03:30');
  assert.equal(springRes.resolvedOffsetMinutes, -240);
  assert.equal(springRes.instant, '2026-03-08T07:30:00.000Z');

  // 2026-11-01 01:30 America/New_York repeats (01:30 EDT = 05:30Z, 01:30 EST = 06:30Z).
  // Must select earlier occurrence (EDT, -240 min) = 2026-11-01T05:30:00.000Z.
  const fallRes = resolveLocalWallTime('2026-11-01', '01:30', 'America/New_York');
  assert.equal(fallRes.adjustment, 'ambiguous_earlier');
  assert.equal(fallRes.resolvedLocalDate, '2026-11-01');
  assert.equal(fallRes.resolvedLocalClock, '01:30');
  assert.equal(fallRes.resolvedOffsetMinutes, -240);
  assert.equal(fallRes.instant, '2026-11-01T05:30:00.000Z');
  assert.deepEqual(fallRes.candidateOffsetsMinutes, [-240, -300]);

  // Daily routine across spring-forward maintains wall clock 02:30 (adjusted on Mar 8 only)
  // and keeps 90 elapsed minutes without 24-hour UTC drift.
  const nySeries: RoutineSeries = {
    id: 'ser-ny-dst',
    workspaceId: 'ws-test',
    slotId: 'slot-ny',
    contentSnapshot: {
      title: 'NY Night Shift Check',
      busy: true,
      reminder: { enabled: false, offsetMinutes: 0 },
    },
    startLocalDate: '2026-03-07',
    localStart: '02:30',
    zone: 'America/New_York',
    durationMinutes: 90,
    repeat: { frequency: 'daily', interval: 1 },
    endLocalDateInclusive: '2026-03-09',
    revision: 1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const expanded = expandRoutineOccurrences([nySeries], [], {
    start: '2026-03-07T00:00:00.000Z',
    end: '2026-03-10T00:00:00.000Z',
  });

  assert.equal(expanded.length, 3);
  // Mar 7: 02:30 EST (-05:00) = 07:30Z -> +90m = 09:00Z
  assert.equal(expanded[0].effectiveInterval.start, '2026-03-07T07:30:00.000Z');
  assert.equal(expanded[0].effectiveInterval.end, '2026-03-07T09:00:00.000Z');
  assert.equal(expanded[0].dstAdjustment, 'exact');

  // Mar 8: 02:30 nonexistent -> shifted to 03:30 EDT (-04:00) = 07:30Z -> +90m = 09:00Z
  assert.equal(expanded[1].effectiveInterval.start, '2026-03-08T07:30:00.000Z');
  assert.equal(expanded[1].effectiveInterval.end, '2026-03-08T09:00:00.000Z');
  assert.equal(expanded[1].dstAdjustment, 'shifted_gap');

  // Mar 9: 02:30 EDT (-04:00) = 06:30Z (NOT 07:30Z UTC drift!) -> +90m = 08:00Z
  assert.equal(expanded[2].effectiveInterval.start, '2026-03-09T06:30:00.000Z');
  assert.equal(expanded[2].effectiveInterval.end, '2026-03-09T08:00:00.000Z');
  assert.equal(expanded[2].dstAdjustment, 'exact');

  // Changing displayZone does not mutate source series instants
  const viewedInBangkok = expandRoutineOccurrences(
    [nySeries],
    [],
    { start: '2026-03-09T00:00:00.000Z', end: '2026-03-10T00:00:00.000Z' },
    { displayZone: 'Asia/Bangkok' },
  );
  assert.equal(viewedInBangkok.length, 1);
  assert.equal(viewedInBangkok[0].effectiveInterval.start, '2026-03-09T06:30:00.000Z');
  assert.equal(
    viewedInBangkok[0].schedule.kind === 'timed' ? viewedInBangkok[0].schedule.displayZone : '',
    'Asia/Bangkok',
  );
});

test('Recurrence identity & effective-interval lookup (TC-015): moving Wednesday across a month boundary preserves key, appears once in destination, and suppresses original slot', () => {
  // Weekly Wednesday series in Asia/Bangkok: 2026-10-28 (Wed) moved to 2026-11-02 (Mon, next month!)
  const weeklySeries: RoutineSeries = {
    id: 'ser-wed',
    workspaceId: 'ws-test',
    slotId: 'slot-run',
    contentSnapshot: {
      title: 'Wednesday Run',
      busy: true,
      reminder: { enabled: true, offsetMinutes: 15 },
    },
    startLocalDate: '2026-10-01',
    localStart: '18:00',
    zone: 'Asia/Bangkok',
    durationMinutes: 60,
    repeat: { frequency: 'weekly', interval: 1, weekdays: [3] }, // ISO Wednesday = 3
    revision: 1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const expectedOriginalKey = buildOccurrenceKey({
    seriesId: 'ser-wed',
    slotId: 'slot-run',
    originalLocalDate: '2026-10-28',
    originalLocalStart: '18:00',
  });

  const movedEx = moveSingleOccurrence({
    id: 'ex-1',
    series: weeklySeries,
    originalLocalDate: '2026-10-28',
    newSchedule: {
      kind: 'timed',
      start: '2026-11-02T12:00:00.000Z', // 19:00 Asia/Bangkok on Nov 2
      end: '2026-11-02T13:00:00.000Z',   // 20:00 Asia/Bangkok on Nov 2
      displayZone: 'Asia/Bangkok',
    },
    completion: 'done',
    now: '2026-10-27T05:00:00.000Z',
  });

  // Identity survives move
  assert.equal(movedEx.occurrenceKey, expectedOriginalKey);

  // Query October 25–31 ONLY: original Oct 28 slot must be suppressed (0 occurrences in that week)
  const octWindow = expandRoutineOccurrences([weeklySeries], [movedEx], {
    start: '2026-10-24T17:00:00.000Z', // 2026-10-25 00:00 BKK
    end: '2026-10-31T17:00:00.000Z',   // 2026-11-01 00:00 BKK
  });
  assert.equal(octWindow.length, 0);

  // Query November 1–7 ONLY (source month Oct is completely outside the query window!):
  // Effective-interval lookup must find moved Oct 28 occurrence on Nov 2 ONCE + nominal Nov 4 Wednesday.
  const novWindow = expandRoutineOccurrences([weeklySeries], [movedEx], {
    start: '2026-10-31T17:00:00.000Z', // 2026-11-01 00:00 BKK
    end: '2026-11-07T17:00:00.000Z',   // 2026-11-08 00:00 BKK
  });

  assert.equal(novWindow.length, 2);
  // First item is the moved Oct 28 occurrence on Nov 2 with its ORIGINAL occurrenceKey and done status
  assert.equal(novWindow[0].occurrenceKey, expectedOriginalKey);
  assert.equal(novWindow[0].isMoved, true);
  assert.equal(novWindow[0].completion, 'done');
  assert.equal(novWindow[0].effectiveInterval.start, '2026-11-02T12:00:00.000Z');

  // Second item is next Wednesday (2026-11-04 18:00 BKK = 11:00Z), untouched
  assert.equal(novWindow[1].originalLocalDate, '2026-11-04');
  assert.equal(novWindow[1].isMoved, false);
  assert.equal(novWindow[1].completion, 'planned');
  assert.equal(novWindow[1].effectiveInterval.start, '2026-11-04T11:00:00.000Z');
});

test('Bounded recurrence expansion (TC-018): overnight overlap margin works; exceeding 90 days or occurrence limit fails explicitly', () => {
  const overnightDaily: RoutineSeries = {
    id: 'ser-overnight',
    workspaceId: 'ws-test',
    slotId: 'slot-night',
    contentSnapshot: {
      title: 'Late Read',
      busy: false,
      reminder: { enabled: false, offsetMinutes: 0 },
    },
    startLocalDate: '2026-11-20',
    localStart: '23:30',
    zone: 'Asia/Bangkok',
    durationMinutes: 60, // 23:30 -> 00:30 next day
    repeat: { frequency: 'daily', interval: 1 },
    revision: 1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // Query ONLY 2026-11-26 local day [2026-11-25T17:00Z, 2026-11-26T17:00Z):
  // Must include BOTH 2026-11-25 23:30->00:30 (bleeds into 26th) AND 2026-11-26 23:30->00:30.
  const day26 = expandRoutineOccurrences([overnightDaily], [], {
    start: '2026-11-25T17:00:00.000Z',
    end: '2026-11-26T17:00:00.000Z',
  });
  assert.equal(day26.length, 2);
  assert.equal(day26[0].originalLocalDate, '2026-11-25');
  assert.equal(day26[1].originalLocalDate, '2026-11-26');

  // Exceeding 90-day window throws EXPANSION_WINDOW_EXCEEDED
  assert.throws(
    () =>
      expandRoutineOccurrences([overnightDaily], [], {
        start: '2026-01-01T00:00:00.000Z',
        end: '2026-04-15T00:00:00.000Z', // 104 days
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'EXPANSION_WINDOW_EXCEEDED',
  );

  // Exceeding occurrence cap throws EXPANSION_COUNT_EXCEEDED (never silently truncates)
  assert.throws(
    () =>
      expandRoutineOccurrences(
        [overnightDaily],
        [],
        {
          start: '2026-11-20T00:00:00.000Z',
          end: '2026-12-20T00:00:00.000Z',
        },
        { maxOccurrences: 10 },
      ),
    (err: unknown) => err instanceof DomainError && err.code === 'EXPANSION_COUNT_EXCEEDED',
  );
});

test('Future-series split guard (ARCHITECTURE §4.4, TC-016): blocks unsafe split when future exceptions or published occurrences exist', () => {
  const series: RoutineSeries = {
    id: 'ser-split',
    workspaceId: 'ws-test',
    slotId: 'slot-1',
    contentSnapshot: { title: 'Yoga', busy: true, reminder: { enabled: false, offsetMinutes: 0 } },
    startLocalDate: '2026-11-01',
    localStart: '07:00',
    zone: 'Asia/Bangkok',
    durationMinutes: 60,
    repeat: { frequency: 'daily', interval: 1 },
    revision: 1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const pastDoneEx: OccurrenceException = {
    id: 'ex-past',
    workspaceId: 'ws-test',
    seriesId: 'ser-split',
    slotId: 'slot-1',
    occurrenceKey: 'ser-split/slot-1/2026-11-05/07:00',
    originalLocalDate: '2026-11-05',
    originalLocalStart: '07:00',
    cancelled: false,
    completion: 'done',
    updatedAt: '2026-11-05T02:00:00.000Z',
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const futureMovedEx: OccurrenceException = {
    id: 'ex-future',
    workspaceId: 'ws-test',
    seriesId: 'ser-split',
    slotId: 'slot-1',
    occurrenceKey: 'ser-split/slot-1/2026-11-20/07:00',
    originalLocalDate: '2026-11-20',
    originalLocalStart: '07:00',
    cancelled: false,
    completion: 'planned',
    updatedAt: '2026-11-10T02:00:00.000Z',
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // Splitting at 2026-11-10 with only past exception -> allowed
  const safeRes = evaluateFutureSeriesSplitGuard(series, '2026-11-10', [pastDoneEx], []);
  assert.equal(safeRes.allowed, true);

  // Splitting at 2026-11-10 when a future exception exists -> blocked
  const blockedByEx = evaluateFutureSeriesSplitGuard(
    series,
    '2026-11-10',
    [pastDoneEx, futureMovedEx],
    [],
  );
  assert.equal(blockedByEx.allowed, false);
  assert.deepEqual(blockedByEx.blockedByExceptionKeys, ['ser-split/slot-1/2026-11-20/07:00']);

  // Splitting when a future occurrence is published -> blocked
  const blockedByPub = evaluateFutureSeriesSplitGuard(
    series,
    '2026-11-10',
    [pastDoneEx],
    ['ser-split/slot-1/2026-11-25/07:00'],
  );
  assert.equal(blockedByPub.allowed, false);
  assert.deepEqual(blockedByPub.blockedByPublishedKeys, ['ser-split/slot-1/2026-11-25/07:00']);
});

test('Idempotent template application & immutable versions (TC-012, TC-013, TC-014)', async () => {
  const repo = new InMemoryTestPlannerRepository();
  assert.equal(repo.durabilityKind, 'inMemoryTestOnly');

  const workspaceId = 'ws-tpl';
  await repo.saveWorkspace({
    id: workspaceId,
    kind: 'localOnly',
    label: 'Test Local',
    cloudSyncOptedIn: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });

  // Existing activity on 2026-11-26 from 09:00-10:00 BKK (02:00Z-03:00Z)
  await repo.saveActivity({
    id: 'existing-1',
    workspaceId,
    title: 'Existing Morning Call',
    schedule: {
      kind: 'timed',
      start: '2026-11-26T02:00:00.000Z',
      end: '2026-11-26T03:00:00.000Z',
      displayZone: 'Asia/Bangkok',
    },
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  });

  const v1 = createSanitizedTemplateVersion({
    id: 'tv-1',
    templateId: 'tpl-workday',
    workspaceId,
    versionNumber: 1,
    name: 'Focus Day',
    createdAt: '2026-11-20T00:00:00.000Z',
    items: [
      {
        id: 'item-deep',
        title: 'Deep Work',
        dayOffset: 0,
        localStart: '09:30',
        durationMinutes: 90, // overlaps existing-1!
        busy: true,
        reminder: { enabled: true, offsetMinutes: 10 },
      },
      {
        id: 'item-night',
        title: 'Wind Down',
        dayOffset: 0,
        localStart: '23:30',
        durationMinutes: 60, // overnight!
        busy: false,
        reminder: { enabled: false, offsetMinutes: 0 },
      },
    ],
  });

  const existing = await repo.listActivities(workspaceId);
  const preview = previewTemplateApplication({
    applicationId: 'app-1',
    workspaceId,
    templateVersion: v1,
    targetDates: ['2026-11-26'],
    zone: 'Asia/Bangkok',
    existingActivities: existing,
  });

  assert.equal(preview.hasOverlaps, true);
  assert.equal(preview.hasOvernightItems, true);
  assert.deepEqual(preview.proposedItems[0].overlappingActivityIds, ['existing-1']);
  assert.equal(preview.proposedItems[1].isOvernight, true);
  assert.equal(preview.proposedItems[1].resolvedEndDate, '2026-11-27');

  // Apply with default 'skip' policy: overlapping item skipped, overnight item created
  const firstRun = await applyTemplateVersionIdempotent(repo, {
    applicationId: 'app-1',
    workspaceId,
    templateVersion: v1,
    targetDates: ['2026-11-26'],
    zone: 'Asia/Bangkok',
    defaultConflictPolicy: 'skip',
    now: '2026-11-26T00:00:00.000Z',
  });
  assert.equal(firstRun.wasIdempotentRetry, false);
  assert.equal(firstRun.activities.length, 1);
  assert.equal(firstRun.record.skippedItemKeys.length, 1);

  // Retry exact same applicationId => idempotent retry, NO duplicates
  const retryRun = await applyTemplateVersionIdempotent(repo, {
    applicationId: 'app-1',
    workspaceId,
    templateVersion: v1,
    targetDates: ['2026-11-26'],
    zone: 'Asia/Bangkok',
    defaultConflictPolicy: 'skip',
    now: '2026-11-26T00:00:05.000Z',
  });
  assert.equal(retryRun.wasIdempotentRetry, true);
  assert.deepEqual(
    retryRun.activities.map((a) => a.id),
    firstRun.activities.map((a) => a.id),
  );
  assert.equal((await repo.listActivities(workspaceId)).length, 2); // existing-1 + 1 applied

  // Reusing same applicationId with a different payload must throw IDEMPOTENCY_CONFLICT
  await assert.rejects(
    () =>
      applyTemplateVersionIdempotent(repo, {
        applicationId: 'app-1',
        workspaceId,
        templateVersion: v1,
        targetDates: ['2026-11-27'],
        zone: 'Asia/Bangkok',
        defaultConflictPolicy: 'skip',
        now: '2026-11-26T00:01:00.000Z',
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'IDEMPOTENCY_CONFLICT',
  );

  // Creating V2 with edited title leaves V1 and already-applied activities unchanged
  const v2 = createSanitizedTemplateVersion({
    id: 'tv-2',
    templateId: 'tpl-workday',
    workspaceId,
    versionNumber: 2,
    name: 'Focus Day V2',
    createdAt: '2026-11-26T01:00:00.000Z',
    items: [{ ...v1.items[1], title: 'Renamed Wind Down V2' }],
  });
  assert.equal(v1.items[1].title, 'Wind Down');
  assert.equal(v2.items[0].title, 'Renamed Wind Down V2');
  const appliedBefore = await repo.getActivity(workspaceId, firstRun.activities[0].id);
  assert.equal(appliedBefore?.title, 'Wind Down');
});

test('Personal copy resets completion/authority whereas personal backup restore preserves owned history & remaps internal references (TC-005, TC-008, TC-020)', () => {
  const completedSource: Activity = {
    id: 'act-orig-1',
    workspaceId: 'ws-source',
    title: 'Saturday Run',
    schedule: {
      kind: 'timed',
      start: '2026-11-21T00:00:00.000Z',
      end: '2026-11-21T01:00:00.000Z',
      displayZone: 'Asia/Bangkok',
    },
    categoryId: 'cat-1',
    busy: true,
    completion: 'done',
    origin: {
      seriesId: 'ser-1',
      occurrenceKey: 'ser-1/slot-1/2026-11-21/07:00',
    },
    reminder: { enabled: true, offsetMinutes: 15 },
    revision: 7,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // 1. Personal copy MUST reset completion, strip revision/origin, assign fresh ID
  const copied = copyActivityAsPrivateCopy({
    source: completedSource,
    targetWorkspaceId: 'ws-source',
    newId: 'act-copy-1',
  });
  assert.equal(copied.id, 'act-copy-1');
  assert.equal(copied.completion, 'planned');
  assert.equal(copied.revision, undefined);
  assert.equal(copied.origin, undefined);

  // 2. Personal backup restore MUST preserve owned completion & exceptions while remapping ALL internal IDs
  const envelope: PersonalBackupEnvelope = {
    product: 'Yompaa',
    exportType: 'personalBackup',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: '2026-11-26T00:00:00.000Z',
    sourceZone: 'Asia/Bangkok',
    categories: [
      {
        id: 'cat-1',
        workspaceId: 'ws-source',
        label: 'Move',
        colorToken: 'orange',
        icon: 'activity',
        defaultDurationMinutes: 60,
        defaultReminder: { enabled: true, offsetMinutes: 15 },
        sharingSuggestion: { suggestedVisibility: 'permittedDetail', suggestedOpenToJoin: true },
        archived: false,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
    ],
    activities: [completedSource],
    tasks: [
      {
        id: 'task-1',
        workspaceId: 'ws-source',
        title: 'Pack shoes',
        completed: true,
        linkedActivityId: 'act-orig-1',
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
    ],
    templateVersions: [],
    series: [
      {
        id: 'ser-1',
        workspaceId: 'ws-source',
        slotId: 'slot-1',
        contentSnapshot: {
          title: 'Saturday Run',
          categoryId: 'cat-1',
          busy: true,
          reminder: { enabled: true, offsetMinutes: 15 },
        },
        startLocalDate: '2026-11-07',
        localStart: '07:00',
        zone: 'Asia/Bangkok',
        durationMinutes: 60,
        repeat: { frequency: 'weekly', interval: 1, weekdays: [6] },
        revision: 4,
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
    ],
    exceptions: [
      {
        id: 'ex-1',
        workspaceId: 'ws-source',
        seriesId: 'ser-1',
        slotId: 'slot-1',
        occurrenceKey: 'ser-1/slot-1/2026-11-21/07:00',
        originalLocalDate: '2026-11-21',
        originalLocalStart: '07:00',
        cancelled: false,
        completion: 'done',
        updatedAt: '2026-11-21T02:00:00.000Z',
        schemaVersion: CURRENT_SCHEMA_VERSION,
      },
    ],
  };

  let seq = 0;
  const restored = restorePersonalBackupIntoNewWorkspace({
    envelope,
    targetWorkspaceId: 'ws-restored',
    nextId: (prefix) => `${prefix}_new_${++seq}`,
  });

  // Preserves owned history
  assert.equal(restored.activities[0].completion, 'done');
  assert.equal(restored.exceptions[0].completion, 'done');
  assert.equal(restored.tasks[0].completed, true);

  // Strips external authority & keeps reminder delivery disabled
  assert.equal(restored.activities[0].revision, undefined);
  assert.equal(restored.series[0].revision, 0);
  assert.equal(restored.reminderDeliveryAuthorized, false);
  assert.equal(restored.externalGrantsRestored, false);

  // Remaps every internal reference consistently
  const newCatId = restored.categories[0].id;
  const newSeriesId = restored.series[0].id;
  const newSlotId = restored.series[0].slotId;
  const newActId = restored.activities[0].id;
  const expectedNewOccKey = `${newSeriesId}/${newSlotId}/2026-11-21/07:00`;

  assert.notEqual(newCatId, 'cat-1');
  assert.notEqual(newSeriesId, 'ser-1');
  assert.notEqual(newActId, 'act-orig-1');
  assert.equal(restored.activities[0].categoryId, newCatId);
  assert.equal(restored.series[0].contentSnapshot.categoryId, newCatId);
  assert.equal(restored.exceptions[0].seriesId, newSeriesId);
  assert.equal(restored.exceptions[0].slotId, newSlotId);
  assert.equal(restored.exceptions[0].occurrenceKey, expectedNewOccKey);
  assert.equal(restored.activities[0].origin?.seriesId, newSeriesId);
  assert.equal(restored.activities[0].origin?.occurrenceKey, expectedNewOccKey);
  assert.equal(restored.tasks[0].linkedActivityId, newActId);
});

test('Selected D-REM=A and D-SYNC=A boundaries: sign-in never uploads local workspace; local-only stays foreground-only; busyOnly forbids openToJoin', () => {
  assert.equal(SELECTED_ARCHITECTURE_DECISIONS.reminderMode, 'D-REM=A');
  assert.equal(SELECTED_ARCHITECTURE_DECISIONS.syncMode, 'D-SYNC=A');

  const localWs: Workspace = {
    id: 'ws-local-1',
    kind: 'localOnly',
    label: 'My Local Planner',
    cloudSyncOptedIn: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // Sign-in alone does not upload or opt-in the local workspace
  const { session, localWorkspace } = createAccountSessionWithoutLocalUpload(
    'acct-alice',
    '2026-11-26T08:00:00.000Z',
    localWs,
  );
  assert.equal(session.localWorkspaceUploadedOnSignIn, false);
  assert.equal(localWorkspace.cloudSyncOptedIn, false);

  // Unsynced local workspace remains foregroundOnly even if browser permission is granted
  const localRemState = evaluatePersonalBackgroundReminderEligibility({
    workspace: localWorkspace,
    hasSeparateDeviceReminderAuth: true,
    browserNotificationPermission: 'granted',
    hasActivePushSubscription: true,
    backendEnabled: true,
  });
  assert.equal(localRemState.state, 'foregroundOnly');
  assert.equal(localRemState.bestEffortBackgroundEligible, false);
  assert.equal(localRemState.exactOfflineAlarmSupported, false);

  // Opted-in synced workspace still needs separate device auth
  const syncedWs: Workspace = {
    ...localWs,
    kind: 'syncedOptIn',
    cloudSyncOptedIn: true,
  };
  const missingDeviceAuth = evaluatePersonalBackgroundReminderEligibility({
    workspace: syncedWs,
    hasSeparateDeviceReminderAuth: false,
    browserNotificationPermission: 'granted',
    hasActivePushSubscription: true,
    backendEnabled: true,
  });
  assert.equal(missingDeviceAuth.state, 'permissionNeeded');
  assert.equal(missingDeviceAuth.exactOfflineAlarmSupported, false);

  // Busy-only publication with openToJoin=true MUST be rejected (YP-13, TC-034)
  assert.throws(
    () =>
      assertValidPublicationContract({
        id: 'pub-1',
        ownerId: 'acct-alice',
        sourceWorkspaceId: 'ws-local-1',
        visibility: 'busyOnly',
        schedule: {
          kind: 'timed',
          start: '2026-11-26T02:00:00.000Z',
          end: '2026-11-26T03:00:00.000Z',
          displayZone: 'Asia/Bangkok',
        },
        contentRevision: 1,
        scheduleRevision: 1,
        openToJoin: true,
        audienceRecipientIds: ['acct-ben'],
        status: 'active',
      }),
    (err: unknown) => err instanceof DomainError && err.code === 'INVALID_PARTICIPATION_POLICY',
  );
});

test('Half-open interval guard rejects non-positive intervals directly', () => {
  assert.throws(
    () => intervalsOverlap({ startMs: 1000, endMs: 1000 }, { startMs: 900, endMs: 1100 }),
    (err: unknown) => err instanceof DomainError && err.code === 'INVALID_INTERVAL',
  );
});

test('Boundary validation schemas reject invalid dates, blank titles, and inverted timed intervals', async () => {
  const { activityInputSchema } = await import('./validation');

  const valid = activityInputSchema.safeParse({
    id: 'act-valid',
    workspaceId: 'ws-1',
    title: 'Morning Walk',
    schedule: {
      kind: 'timed',
      start: '2026-11-26T00:00:00.000Z',
      end: '2026-11-26T00:45:00.000Z',
      displayZone: 'Asia/Bangkok',
    },
    busy: true,
    completion: 'planned',
    reminder: { enabled: true, offsetMinutes: 10 },
    schemaVersion: 1,
  });
  assert.equal(valid.success, true);

  const invalidLeapDay = activityInputSchema.safeParse({
    id: 'act-bad-date',
    workspaceId: 'ws-1',
    title: 'Bad Leap Day',
    schedule: {
      kind: 'allDay',
      startDate: '2026-02-29',
      endDateExclusive: '2026-03-01',
      zone: 'Asia/Bangkok',
    },
    busy: false,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: 1,
  });
  assert.equal(invalidLeapDay.success, false);

  const invertedTimes = activityInputSchema.safeParse({
    id: 'act-inverted',
    workspaceId: 'ws-1',
    title: 'Inverted',
    schedule: {
      kind: 'timed',
      start: '2026-11-26T05:00:00.000Z',
      end: '2026-11-26T04:00:00.000Z',
      displayZone: 'Asia/Bangkok',
    },
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: 1,
  });
  assert.equal(invertedTimes.success, false);
});
