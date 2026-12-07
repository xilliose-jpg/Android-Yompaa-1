/**
 * Bounded daily/weekly recurrence expansion, stable occurrence identity,
 * one-occurrence moves/exceptions, effective-interval lookup, and safe future-split guard.
 * Authority: ARCHITECTURE.md §3, §4.2–4.4; PRD.md YP-06, YP-07.
 * Framework-independent: zero DOM/React/browser APIs.
 */

import { DateTime } from 'luxon';
import {
  addCalendarDays,
  assertValidIanaZone,
  diffCalendarDays,
  getIsoWeekday,
  intervalsOverlap,
  parseISODateStrict,
  parseLocalClockStrict,
  resolveLocalWallTime,
  scheduleToEffectiveInterval,
  toUtcInstant,
  validateSchedule,
} from './time';
import {
  CURRENT_SCHEMA_VERSION,
  DOMAIN_LIMITS,
  DomainError,
  type CompletionState,
  type EffectiveInterval,
  type EntityId,
  type IanaZone,
  type Instant,
  type ISODate,
  type LocalClock,
  type OccurrenceException,
  type ResolvedOccurrence,
  type RoutineContentSnapshot,
  type RoutineSeries,
  type Schedule,
} from './types';

export interface OccurrenceKeyParts {
  seriesId: EntityId;
  slotId: EntityId;
  originalLocalDate: ISODate;
  originalLocalStart: LocalClock;
}

/**
 * Immutable occurrence identity that survives rescheduling/moves (ARCHITECTURE §4.2).
 */
export function buildOccurrenceKey(parts: OccurrenceKeyParts): string {
  parseISODateStrict(parts.originalLocalDate);
  parseLocalClockStrict(parts.originalLocalStart);
  if (!parts.seriesId || !parts.slotId) {
    throw new DomainError('VALIDATION_ERROR', 'seriesId and slotId are required for occurrence keys.');
  }
  return `${parts.seriesId}/${parts.slotId}/${parts.originalLocalDate}/${parts.originalLocalStart}`;
}

export function parseOccurrenceKey(key: string): OccurrenceKeyParts {
  const segments = key.split('/');
  if (segments.length !== 4) {
    throw new DomainError('VALIDATION_ERROR', `Malformed occurrence key: "${key}"`);
  }
  const [seriesId, slotId, originalLocalDate, originalLocalStart] = segments;
  parseISODateStrict(originalLocalDate);
  parseLocalClockStrict(originalLocalStart);
  return { seriesId, slotId, originalLocalDate, originalLocalStart };
}

export function validateRoutineSeries(series: RoutineSeries): void {
  parseISODateStrict(series.startLocalDate);
  parseLocalClockStrict(series.localStart);
  assertValidIanaZone(series.zone);
  if (!Number.isInteger(series.durationMinutes) || series.durationMinutes <= 0) {
    throw new DomainError('INVALID_DURATION', 'Routine durationMinutes must be a positive integer.');
  }
  if (series.repeat.interval !== 1) {
    throw new DomainError('INVALID_RECURRENCE_RULE', 'Only interval=1 is supported in the restricted recurrence grammar.');
  }
  if (series.repeat.frequency === 'weekly') {
    if (!series.repeat.weekdays || series.repeat.weekdays.length === 0) {
      throw new DomainError('INVALID_RECURRENCE_RULE', 'Weekly recurrence requires at least one ISO weekday (1..7).');
    }
    for (const wd of series.repeat.weekdays) {
      if (!Number.isInteger(wd) || wd < 1 || wd > 7) {
        throw new DomainError('INVALID_RECURRENCE_RULE', `Invalid ISO weekday: ${wd}`);
      }
    }
  }
  if (series.endLocalDateInclusive) {
    parseISODateStrict(series.endLocalDateInclusive);
    if (diffCalendarDays(series.startLocalDate, series.endLocalDateInclusive) < 0) {
      throw new DomainError(
        'INVALID_RECURRENCE_RULE',
        `endLocalDateInclusive (${series.endLocalDateInclusive}) cannot precede startLocalDate (${series.startLocalDate}).`,
      );
    }
  }
}

export interface ExpansionWindow {
  start: Instant;
  end: Instant;
}

export interface ExpansionOptions {
  displayZone?: IanaZone;
  maxWindowDays?: number;
  maxOccurrences?: number;
}

/**
 * Expands bounded daily/weekly routines across [window.start, window.end) with:
 * - Overlap margin for overnight routines starting before window.start.
 * - Explicit DST policy (ARCHITECTURE §4.3) and elapsed durationMinutes.
 * - Suppression of nominal slots when an OccurrenceException moves/cancels them.
 * - Effective-interval lookup of moved exceptions even when their original date lies outside the window.
 * - Hard bounds (90 days / 2,000 occurrences) failing explicitly instead of silently truncating.
 */
export function expandRoutineOccurrences(
  seriesList: readonly RoutineSeries[],
  exceptions: readonly OccurrenceException[],
  window: ExpansionWindow,
  options: ExpansionOptions = {},
): ResolvedOccurrence[] {
  const maxWindowDays = options.maxWindowDays ?? DOMAIN_LIMITS.maxExpansionWindowDays;
  const maxOccurrences = options.maxOccurrences ?? DOMAIN_LIMITS.maxExpansionOccurrences;

  const windowInterval = scheduleToEffectiveInterval({
    kind: 'timed',
    start: window.start,
    end: window.end,
    displayZone: options.displayZone ?? 'UTC',
  });

  const windowDurationDays = (windowInterval.endMs - windowInterval.startMs) / 86_400_000;
  if (windowDurationDays > maxWindowDays) {
    throw new DomainError(
      'EXPANSION_WINDOW_EXCEEDED',
      `Expansion window (${windowDurationDays.toFixed(1)} days) exceeds maximum allowed ${maxWindowDays} days.`,
      { windowDurationDays, maxWindowDays },
    );
  }

  const seriesById = new Map<EntityId, RoutineSeries>();
  for (const s of seriesList) {
    validateRoutineSeries(s);
    seriesById.set(s.id, s);
  }

  const exceptionsByKey = new Map<string, OccurrenceException>();
  for (const ex of exceptions) {
    if (ex.scheduleOverride) {
      validateSchedule(ex.scheduleOverride);
    }
    exceptionsByKey.set(ex.occurrenceKey, ex);
  }

  const emittedByKey = new Map<string, ResolvedOccurrence>();

  const pushOccurrence = (occ: ResolvedOccurrence): void => {
    if (!emittedByKey.has(occ.occurrenceKey) && emittedByKey.size >= maxOccurrences) {
      throw new DomainError(
        'EXPANSION_COUNT_EXCEEDED',
        `Expansion exceeded maximum ${maxOccurrences} occurrences; narrow the query window.`,
        { maxOccurrences },
      );
    }
    emittedByKey.set(occ.occurrenceKey, occ);
  };

  // 1. Expand nominal occurrences for each series within its local calendar window (+ overlap margin).
  for (const series of seriesList) {
    // Allow overlap margin covering routines up to ceil(durationMinutes/1440) + 1 days before window start.
    const overlapMarginDays = Math.ceil(series.durationMinutes / 1440) + 1;
    const windowStartInSeriesZone = DateTime.fromMillis(windowInterval.startMs, {
      zone: series.zone,
    }).toISODate()!;
    const windowEndInSeriesZone = DateTime.fromMillis(windowInterval.endMs, {
      zone: series.zone,
    }).toISODate()!;

    const rawScanStart = addCalendarDays(windowStartInSeriesZone, -overlapMarginDays);
    const scanStart =
      diffCalendarDays(series.startLocalDate, rawScanStart) > 0 ? rawScanStart : series.startLocalDate;
    const rawScanEnd = addCalendarDays(windowEndInSeriesZone, 1);
    const scanEnd =
      series.endLocalDateInclusive &&
      diffCalendarDays(series.endLocalDateInclusive, rawScanEnd) > 0
        ? series.endLocalDateInclusive
        : rawScanEnd;

    if (diffCalendarDays(scanStart, scanEnd) < 0) {
      continue;
    }

    const totalDays = diffCalendarDays(scanStart, scanEnd);
    for (let dayIdx = 0; dayIdx <= totalDays; dayIdx += 1) {
      const localDate = addCalendarDays(scanStart, dayIdx);

      if (series.repeat.frequency === 'weekly') {
        const weekday = getIsoWeekday(localDate);
        if (!series.repeat.weekdays?.includes(weekday)) {
          continue;
        }
      }

      const occurrenceKey = buildOccurrenceKey({
        seriesId: series.id,
        slotId: series.slotId,
        originalLocalDate: localDate,
        originalLocalStart: series.localStart,
      });

      const exception = exceptionsByKey.get(occurrenceKey);
      if (exception) {
        // Cancelled or moved exceptions suppress the nominal slot here;
        // non-cancelled exceptions are evaluated via effective-interval lookup in step 2.
        continue;
      }

      const resolution = resolveLocalWallTime(localDate, series.localStart, series.zone);
      const startMs = resolution.millis;
      const endMs = startMs + series.durationMinutes * 60_000;
      const effectiveInterval: EffectiveInterval = {
        startMs,
        endMs,
        start: toUtcInstant(startMs),
        end: toUtcInstant(endMs),
      };

      if (!intervalsOverlap(effectiveInterval, windowInterval)) {
        continue;
      }

      const displayZone = options.displayZone ?? series.zone;
      pushOccurrence({
        occurrenceKey,
        seriesId: series.id,
        slotId: series.slotId,
        workspaceId: series.workspaceId,
        originalLocalDate: localDate,
        originalLocalStart: series.localStart,
        schedule: {
          kind: 'timed',
          start: effectiveInterval.start,
          end: effectiveInterval.end,
          displayZone,
        },
        effectiveInterval,
        title: series.contentSnapshot.title,
        categoryId: series.contentSnapshot.categoryId,
        categoryLabel: series.contentSnapshot.categoryLabel,
        categoryColorToken: series.contentSnapshot.categoryColorToken,
        privateNotes: series.contentSnapshot.privateNotes,
        privateLocation: series.contentSnapshot.privateLocation,
        busy: series.contentSnapshot.busy,
        completion: 'planned',
        reminder: { ...series.contentSnapshot.reminder },
        isMoved: false,
        isException: false,
        dstAdjustment: resolution.adjustment,
        resolvedOffsetMinutes: resolution.resolvedOffsetMinutes,
      });
    }
  }

  // 2. Effective-interval lookup of all non-cancelled exceptions (including those moved from outside the window).
  for (const exception of exceptions) {
    if (exception.cancelled) {
      continue;
    }

    const series = seriesById.get(exception.seriesId);
    if (!series) {
      continue;
    }

    const nominalResolution = resolveLocalWallTime(
      exception.originalLocalDate,
      exception.originalLocalStart,
      series.zone,
    );
    const nominalStartMs = nominalResolution.millis;
    const nominalEndMs = nominalStartMs + series.durationMinutes * 60_000;

    const displayZone = options.displayZone ?? series.zone;
    const effectiveSchedule: Schedule = exception.scheduleOverride
      ? exception.scheduleOverride.kind === 'timed'
        ? { ...exception.scheduleOverride, displayZone: options.displayZone ?? exception.scheduleOverride.displayZone }
        : exception.scheduleOverride
      : {
          kind: 'timed',
          start: toUtcInstant(nominalStartMs),
          end: toUtcInstant(nominalEndMs),
          displayZone,
        };

    const effectiveInterval = scheduleToEffectiveInterval(effectiveSchedule);
    if (!intervalsOverlap(effectiveInterval, windowInterval)) {
      continue;
    }

    const isMoved =
      exception.scheduleOverride !== undefined &&
      (effectiveInterval.startMs !== nominalStartMs || effectiveInterval.endMs !== nominalEndMs);

    const mergedContent: RoutineContentSnapshot = {
      ...series.contentSnapshot,
      ...exception.contentOverride,
      reminder: {
        ...series.contentSnapshot.reminder,
        ...(exception.contentOverride?.reminder ?? {}),
      },
    };

    pushOccurrence({
      occurrenceKey: exception.occurrenceKey,
      seriesId: series.id,
      slotId: exception.slotId,
      workspaceId: exception.workspaceId,
      originalLocalDate: exception.originalLocalDate,
      originalLocalStart: exception.originalLocalStart,
      schedule: effectiveSchedule,
      effectiveInterval,
      title: mergedContent.title,
      categoryId: mergedContent.categoryId,
      categoryLabel: mergedContent.categoryLabel,
      categoryColorToken: mergedContent.categoryColorToken,
      privateNotes: mergedContent.privateNotes,
      privateLocation: mergedContent.privateLocation,
      busy: mergedContent.busy,
      completion: exception.completion,
      reminder: mergedContent.reminder,
      isMoved,
      isException: true,
      dstAdjustment: exception.scheduleOverride ? 'exact' : nominalResolution.adjustment,
      resolvedOffsetMinutes: exception.scheduleOverride
        ? undefined
        : nominalResolution.resolvedOffsetMinutes,
    });
  }

  return Array.from(emittedByKey.values()).sort(
    (a, b) => a.effectiveInterval.startMs - b.effectiveInterval.startMs || a.occurrenceKey.localeCompare(b.occurrenceKey),
  );
}

/**
 * Creates or updates a single-occurrence move exception while preserving immutable occurrenceKey.
 */
export function moveSingleOccurrence(params: {
  id: EntityId;
  series: RoutineSeries;
  originalLocalDate: ISODate;
  newSchedule: Schedule;
  existingException?: OccurrenceException;
  completion?: CompletionState;
  now: Instant;
}): OccurrenceException {
  validateRoutineSeries(params.series);
  validateSchedule(params.newSchedule);

  const occurrenceKey =
    params.existingException?.occurrenceKey ??
    buildOccurrenceKey({
      seriesId: params.series.id,
      slotId: params.series.slotId,
      originalLocalDate: params.originalLocalDate,
      originalLocalStart: params.series.localStart,
    });

  return {
    id: params.existingException?.id ?? params.id,
    workspaceId: params.series.workspaceId,
    seriesId: params.series.id,
    slotId: params.series.slotId,
    occurrenceKey,
    originalLocalDate: params.existingException?.originalLocalDate ?? params.originalLocalDate,
    originalLocalStart: params.existingException?.originalLocalStart ?? params.series.localStart,
    scheduleOverride: params.newSchedule,
    contentOverride: params.existingException?.contentOverride,
    cancelled: false,
    completion: params.completion ?? params.existingException?.completion ?? 'planned',
    updatedAt: params.now,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

export interface FutureSplitGuardResult {
  allowed: boolean;
  blockedByExceptionKeys: readonly string[];
  blockedByPublishedKeys: readonly string[];
  reason?: string;
}

/**
 * Evaluates ARCHITECTURE §4.4 safe future-split guard:
 * Initial bulk "this and future" split is allowed ONLY when the future segment has no
 * individually modified/completed/skipped exceptions and no published/pinned references.
 */
export function evaluateFutureSeriesSplitGuard(
  series: RoutineSeries,
  splitAtOriginalDate: ISODate,
  exceptions: readonly OccurrenceException[],
  publishedOccurrenceKeys: readonly string[] = [],
): FutureSplitGuardResult {
  parseISODateStrict(splitAtOriginalDate);
  const blockedByExceptionKeys = exceptions
    .filter(
      (ex) =>
        ex.seriesId === series.id &&
        diffCalendarDays(splitAtOriginalDate, ex.originalLocalDate) >= 0,
    )
    .map((ex) => ex.occurrenceKey);

  const blockedByPublishedKeys = publishedOccurrenceKeys.filter((key) => {
    try {
      const parsed = parseOccurrenceKey(key);
      return (
        parsed.seriesId === series.id &&
        diffCalendarDays(splitAtOriginalDate, parsed.originalLocalDate) >= 0
      );
    } catch {
      return false;
    }
  });

  if (blockedByExceptionKeys.length > 0 || blockedByPublishedKeys.length > 0) {
    return {
      allowed: false,
      blockedByExceptionKeys,
      blockedByPublishedKeys,
      reason:
        'Bulk future-series split is blocked because affected future occurrences have materialized exceptions or published references. Edit individual occurrences instead.',
    };
  }

  return {
    allowed: true,
    blockedByExceptionKeys: [],
    blockedByPublishedKeys: [],
  };
}
