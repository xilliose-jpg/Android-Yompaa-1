/**
 * Framework-independent continuous daily timeline & derived unscheduled gap engine.
 * Authority: ARCHITECTURE.md §3, §4.3; PRD.md YP-01/YP-02/YP-09; P1 refinement rules.
 *
 * Key invariants:
 * - Gaps are strictly derived view values — NEVER persisted as Activity records,
 *   NEVER exported in backups, and NEVER treated as confirmed social availability.
 * - Uses actual local calendar day boundaries via `localDayWindow(localDate, zone)`
 *   (handles 23h spring-forward and 25h fall-back DST days accurately).
 * - Clips overnight/spanning timed activities to the viewed day.
 * - Merges overlapping and adjacent occupied intervals ONLY for computing the gap
 *   complement; underlying scheduled Activity objects are never mutated or merged.
 * - Completed (`done`) scheduled timed activities still occupy their scheduled time;
 *   `skipped` activities do not; unscheduled tasks do not; informational all-day items
 *   remain separate and do not consume timed clock slots.
 */

import { DateTime } from 'luxon';
import {
  formatInstantInZone,
  intervalsOverlap,
  localDayWindow,
  parseInstantStrict,
  resolveLocalWallTime,
  scheduleToEffectiveInterval,
  schedulesOverlap,
  toUtcInstant,
} from './time';
import type { Activity, EntityId, IanaZone, Instant, ISODate, LocalClock } from './types';

/** Editor supports 1-minute HH:mm precision. Gaps below 1 minute cannot produce a valid draft. */
export const MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES = 1;
export const DEFAULT_INITIAL_DURATION_MINUTES = 30;

export interface DerivedGap {
  /** Deterministic ephemeral view key (never persisted). */
  readonly id: string;
  readonly localDate: ISODate;
  readonly zone: IanaZone;
  readonly startMs: number;
  readonly endMs: number;
  readonly start: Instant;
  readonly end: Instant;
  /** 24-hour local clock label in `zone` (e.g. "00:00", "13:30"). */
  readonly startClock: LocalClock;
  /** 24-hour local clock label in `zone`, or "24:00" when ending at exact local day end. */
  readonly endClock: string;
  /** True when the gap ends at the exact local end boundary of `localDate`. */
  readonly endsAtDayBoundary: boolean;
  /** Exact elapsed duration in minutes (may be fractional if source instants include seconds). */
  readonly durationMinutes: number;
  /** Floor whole minutes usable in minute-precision editor inputs. */
  readonly wholeMinutes: number;
  /** False when gap is shorter than MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES (1 min). */
  readonly canSchedule: boolean;
}

export type ChronologicalTimelineItem =
  | {
      readonly kind: 'gap';
      readonly key: string;
      readonly startMs: number;
      readonly gap: DerivedGap;
    }
  | {
      readonly kind: 'activity';
      readonly key: string;
      readonly startMs: number;
      readonly activity: Activity;
      readonly clippedStartMs: number;
      readonly clippedEndMs: number;
      readonly hasOverlap: boolean;
    };

export interface DayTimelineResult {
  readonly localDate: ISODate;
  readonly zone: IanaZone;
  readonly dayStartMs: number;
  readonly dayEndMs: number;
  readonly dayDurationMinutes: number;
  /** Informational all-day items covering `localDate` (kept separate from timed clock slots). */
  readonly allDayItems: readonly Activity[];
  /** Scheduled timed items intersecting `localDate` (chronologically sorted, never merged). */
  readonly timedItems: readonly Activity[];
  /** IDs of timed items on `localDate` that overlap another timed item (half-open). */
  readonly overlappingIds: ReadonlySet<EntityId>;
  /** Derived unscheduled intervals within `[dayStartMs, dayEndMs)`. */
  readonly gaps: readonly DerivedGap[];
  /** Interleaved chronological sequence of derived gaps and scheduled timed activities. */
  readonly entries: readonly ChronologicalTimelineItem[];
}

export type GapDraftDefaults =
  | {
      readonly canSchedule: true;
      readonly startDate: ISODate;
      readonly startClock: LocalClock;
      readonly endDate: ISODate;
      readonly endClock: LocalClock;
      readonly durationMinutes: number;
      readonly maxGapMinutes: number;
    }
  | {
      readonly canSchedule: false;
      readonly reason: 'GAP_BELOW_MINIMUM';
      readonly durationMinutes: number;
    };

interface OccupiedSlice {
  startMs: number;
  endMs: number;
}

function mergeOccupiedSlices(slices: readonly OccupiedSlice[]): OccupiedSlice[] {
  if (slices.length === 0) return [];
  const sorted = [...slices].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  const merged: OccupiedSlice[] = [{ startMs: sorted[0].startMs, endMs: sorted[0].endMs }];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = merged[merged.length - 1];
    // Merge overlapping OR directly adjacent intervals so zero-length gaps are never emitted.
    if (current.startMs <= last.endMs) {
      if (current.endMs > last.endMs) {
        last.endMs = current.endMs;
      }
    } else {
      merged.push({ startMs: current.startMs, endMs: current.endMs });
    }
  }

  return merged;
}

function buildDerivedGap(
  localDate: ISODate,
  zone: IanaZone,
  startMs: number,
  endMs: number,
  dayEndMs: number,
): DerivedGap {
  const startInstant = toUtcInstant(startMs);
  const endInstant = toUtcInstant(endMs);
  const startParts = formatInstantInZone(startInstant, zone);
  const endsAtDayBoundary = endMs === dayEndMs;
  const endClock = endsAtDayBoundary
    ? '24:00'
    : formatInstantInZone(endInstant, zone).localClock;
  const durationMinutes = (endMs - startMs) / 60_000;
  const wholeMinutes = Math.floor(durationMinutes);

  return {
    id: `gap:${localDate}:${startMs}:${endMs}`,
    localDate,
    zone,
    startMs,
    endMs,
    start: startInstant,
    end: endInstant,
    startClock: startParts.localClock,
    endClock,
    endsAtDayBoundary,
    durationMinutes,
    wholeMinutes,
    canSchedule: wholeMinutes >= MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES,
  };
}

/**
 * Derives the continuous chronological timeline for `localDate` in `zone`:
 * - Keeps informational all-day items separate without consuming timed slots.
 * - Clips timed activities to `[dayStartMs, dayEndMs)`.
 * - Preserves completed (`done`) timed activities as occupied; excludes `skipped` items.
 * - Merges overlapping/adjacent slices ONLY for gap derivation; never mutates activities.
 */
export function deriveDayTimeline(
  activities: readonly Activity[],
  localDate: ISODate,
  zone: IanaZone,
): DayTimelineResult {
  const dayWin = localDayWindow(localDate, zone);
  const dayStartMs = dayWin.startMs;
  const dayEndMs = dayWin.endMs;

  const allDayItems: Activity[] = [];
  const timedWithIntervals: Array<{
    activity: Activity;
    effStartMs: number;
    effEndMs: number;
    clippedStartMs: number;
    clippedEndMs: number;
  }> = [];

  for (const act of activities) {
    if (act.completion === 'skipped') {
      continue;
    }

    if (act.schedule.kind === 'allDay') {
      if (localDate >= act.schedule.startDate && localDate < act.schedule.endDateExclusive) {
        allDayItems.push(act);
      }
      continue;
    }

    const eff = scheduleToEffectiveInterval(act.schedule);
    if (!intervalsOverlap(eff, dayWin)) {
      continue;
    }

    const clippedStartMs = Math.max(eff.startMs, dayStartMs);
    const clippedEndMs = Math.min(eff.endMs, dayEndMs);
    if (clippedEndMs <= clippedStartMs) {
      continue;
    }

    timedWithIntervals.push({
      activity: act,
      effStartMs: eff.startMs,
      effEndMs: eff.endMs,
      clippedStartMs,
      clippedEndMs,
    });
  }

  timedWithIntervals.sort(
    (a, b) =>
      a.clippedStartMs - b.clippedStartMs ||
      a.effStartMs - b.effStartMs ||
      a.effEndMs - b.effEndMs ||
      a.activity.id.localeCompare(b.activity.id),
  );

  const timedItems = timedWithIntervals.map((item) => item.activity);

  const overlappingIds = new Set<EntityId>();
  for (let i = 0; i < timedItems.length; i++) {
    for (let j = i + 1; j < timedItems.length; j++) {
      if (schedulesOverlap(timedItems[i].schedule, timedItems[j].schedule)) {
        overlappingIds.add(timedItems[i].id);
        overlappingIds.add(timedItems[j].id);
      }
    }
  }

  const mergedOccupied = mergeOccupiedSlices(
    timedWithIntervals.map((item) => ({
      startMs: item.clippedStartMs,
      endMs: item.clippedEndMs,
    })),
  );

  const gaps: DerivedGap[] = [];
  let cursorMs = dayStartMs;

  for (const occ of mergedOccupied) {
    if (occ.startMs > cursorMs) {
      gaps.push(buildDerivedGap(localDate, zone, cursorMs, occ.startMs, dayEndMs));
    }
    if (occ.endMs > cursorMs) {
      cursorMs = occ.endMs;
    }
  }

  if (cursorMs < dayEndMs) {
    gaps.push(buildDerivedGap(localDate, zone, cursorMs, dayEndMs, dayEndMs));
  }

  // Interleave gaps and timed activities chronologically.
  // Each activity starts within one merged occupied interval; placing gaps before activities
  // whose clippedStartMs >= gap.endMs yields exact chronological flow without dropping overlaps.
  const entries: ChronologicalTimelineItem[] = [];
  let gapIdx = 0;
  let actIdx = 0;

  while (gapIdx < gaps.length || actIdx < timedWithIntervals.length) {
    const nextGap = gapIdx < gaps.length ? gaps[gapIdx] : null;
    const nextAct = actIdx < timedWithIntervals.length ? timedWithIntervals[actIdx] : null;

    if (nextGap && (!nextAct || nextGap.startMs < nextAct.clippedStartMs)) {
      entries.push({
        kind: 'gap',
        key: nextGap.id,
        startMs: nextGap.startMs,
        gap: nextGap,
      });
      gapIdx++;
    } else if (nextAct) {
      entries.push({
        kind: 'activity',
        key: nextAct.activity.id,
        startMs: nextAct.clippedStartMs,
        activity: nextAct.activity,
        clippedStartMs: nextAct.clippedStartMs,
        clippedEndMs: nextAct.clippedEndMs,
        hasOverlap: overlappingIds.has(nextAct.activity.id),
      });
      actIdx++;
    }
  }

  return {
    localDate,
    zone,
    dayStartMs,
    dayEndMs,
    dayDurationMinutes: (dayEndMs - dayStartMs) / 60_000,
    allDayItems,
    timedItems,
    overlappingIds,
    gaps,
    entries,
  };
}

/**
 * Adds an elapsed duration in minutes to a local start date/clock using real zone-aware
 * instant arithmetic (preserving exact elapsed duration across DST transitions & midnight).
 */
export function computeEndFromStartAndDuration(
  startDate: ISODate,
  startClock: LocalClock,
  durationMinutes: number,
  zone: IanaZone,
): { endDate: ISODate; endClock: LocalClock; endInstant: Instant; startInstant: Instant } {
  const safeMinutes = Math.max(
    MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES,
    Math.round(durationMinutes),
  );
  const startRes = resolveLocalWallTime(startDate, startClock, zone);
  const endMs = startRes.millis + safeMinutes * 60_000;
  const endInstant = toUtcInstant(endMs);
  const endParts = formatInstantInZone(endInstant, zone);

  return {
    endDate: endParts.localDate,
    endClock: endParts.localClock,
    endInstant,
    startInstant: startRes.instant,
  };
}

/**
 * Computes exact elapsed duration in minutes between a local start and local end in `zone`.
 * Returns null if end is not strictly after start.
 */
export function computeDurationMinutesBetween(
  startDate: ISODate,
  startClock: LocalClock,
  endDate: ISODate,
  endClock: LocalClock,
  zone: IanaZone,
): number | null {
  try {
    const startRes = resolveLocalWallTime(startDate, startClock, zone);
    const endRes = resolveLocalWallTime(endDate, endClock, zone);
    const diffMs = endRes.millis - startRes.millis;
    if (diffMs <= 0) return null;
    return Math.round(diffMs / 60_000);
  } catch {
    return null;
  }
}

/**
 * Derives safe initial editor defaults when a user opens the activity editor from a timeline gap.
 * - Uses `min(fallbackMinutes, wholeGapMinutes)` so a short gap never silently creates an overlap.
 * - Rejects sub-minute gaps (`< 1` min) rather than producing an invalid draft.
 */
export function computeGapEditorDefaults(
  gap: DerivedGap,
  fallbackMinutes: number = DEFAULT_INITIAL_DURATION_MINUTES,
): GapDraftDefaults {
  if (!gap.canSchedule || gap.wholeMinutes < MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES) {
    return {
      canSchedule: false,
      reason: 'GAP_BELOW_MINIMUM',
      durationMinutes: gap.durationMinutes,
    };
  }

  const maxGapMinutes = gap.wholeMinutes;
  const durationMinutes = Math.min(
    Math.max(MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES, Math.round(fallbackMinutes)),
    maxGapMinutes,
  );

  // Use gap's exact start instant + elapsed minutes (handles DST transitions accurately).
  const startParts = formatInstantInZone(gap.start, gap.zone);
  const startMs = parseInstantStrict(gap.start);
  const endMs = startMs + durationMinutes * 60_000;
  const endParts = formatInstantInZone(toUtcInstant(endMs), gap.zone);

  return {
    canSchedule: true,
    startDate: startParts.localDate,
    startClock: startParts.localClock,
    endDate: endParts.localDate,
    endClock: endParts.localClock,
    durationMinutes,
    maxGapMinutes,
  };
}

/**
 * Applies an untouched category default duration, optionally capped to a selected gap's remaining length.
 */
export function applyUntouchedCategoryDuration(
  categoryDefaultMinutes: number,
  gapMaxMinutes?: number,
): number {
  const base = Math.max(MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES, Math.round(categoryDefaultMinutes));
  if (gapMaxMinutes !== undefined && gapMaxMinutes >= MIN_SUPPORTED_ACTIVITY_DURATION_MINUTES) {
    return Math.min(base, gapMaxMinutes);
  }
  return base;
}

/**
 * Picks a sensible, visible, editable initial start clock & 30-minute default duration
 * when creating a normal timed activity (outside a gap).
 * - If viewing today: next 30-minute boundary from `nowMs` (or 09:00 if past 23:30).
 * - Otherwise: 09:00.
 */
export function computeInitialTimedDefaults(
  selectedDate: ISODate,
  todayIso: ISODate,
  zone: IanaZone,
  nowMs: number = Date.now(),
): {
  startDate: ISODate;
  startClock: LocalClock;
  endDate: ISODate;
  endClock: LocalClock;
  durationMinutes: number;
} {
  let startClock: LocalClock = '09:00';

  if (selectedDate === todayIso) {
    const nowDt = DateTime.fromMillis(nowMs, { zone });
    if (nowDt.isValid && nowDt.toISODate() === selectedDate) {
      const totalMins = nowDt.hour * 60 + nowDt.minute;
      const nextHalfHour = Math.ceil((totalMins + 1) / 30) * 30;
      if (nextHalfHour <= 23 * 60 + 30) {
        const hh = String(Math.floor(nextHalfHour / 60)).padStart(2, '0');
        const mm = String(nextHalfHour % 60).padStart(2, '0');
        startClock = `${hh}:${mm}`;
      }
    }
  }

  const end = computeEndFromStartAndDuration(
    selectedDate,
    startClock,
    DEFAULT_INITIAL_DURATION_MINUTES,
    zone,
  );

  return {
    startDate: selectedDate,
    startClock,
    endDate: end.endDate,
    endClock: end.endClock,
    durationMinutes: DEFAULT_INITIAL_DURATION_MINUTES,
  };
}
