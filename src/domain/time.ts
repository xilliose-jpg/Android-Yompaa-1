/**
 * Strict calendar date, local wall-clock, IANA zone, half-open interval,
 * and DST resolution utilities using Luxon (wrapping standard Intl tzdata).
 * Authority: ARCHITECTURE.md §3, §4.3; TEST_PLAN.md §2.
 * Framework-independent: zero DOM/React/browser APIs.
 */

import { DateTime, IANAZone } from 'luxon';
import {
  DomainError,
  type DstAdjustmentKind,
  type EffectiveInterval,
  type IanaZone,
  type Instant,
  type ISODate,
  type IsoWeekday,
  type LocalClock,
  type Schedule,
} from './types';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_CLOCK_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export interface ParsedISODate {
  year: number;
  month: number;
  day: number;
}

export interface ParsedLocalClock {
  hour: number;
  minute: number;
}

export function parseISODateStrict(value: string): ParsedISODate {
  const match = ISO_DATE_RE.exec(value);
  if (!match) {
    throw new DomainError('INVALID_DATE', `Invalid ISO date format (expected YYYY-MM-DD): "${value}"`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new DomainError('INVALID_DATE', `Nonexistent Gregorian calendar date: "${value}"`);
  }

  return { year, month, day };
}

export function isValidISODate(value: string): value is ISODate {
  try {
    parseISODateStrict(value);
    return true;
  } catch {
    return false;
  }
}

export function parseLocalClockStrict(value: string): ParsedLocalClock {
  const match = LOCAL_CLOCK_RE.exec(value);
  if (!match) {
    throw new DomainError('INVALID_TIME', `Invalid 24-hour local clock (expected HH:mm): "${value}"`);
  }
  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
}

export function isValidLocalClock(value: string): value is LocalClock {
  try {
    parseLocalClockStrict(value);
    return true;
  } catch {
    return false;
  }
}

export function assertValidIanaZone(zone: string): IanaZone {
  if (!zone || typeof zone !== 'string' || !IANAZone.isValidZone(zone)) {
    throw new DomainError('INVALID_ZONE', `Invalid IANA time zone: "${zone}"`);
  }
  return zone;
}

export function parseInstantStrict(value: string): number {
  const dt = DateTime.fromISO(value, { setZone: true });
  // Require an explicit timezone designator (Z or ±HH:mm) so local strings cannot masquerade as instants.
  const hasZoneDesignator = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  if (!dt.isValid || !hasZoneDesignator) {
    throw new DomainError('INVALID_INSTANT', `Invalid explicit UTC/offset ISO-8601 instant: "${value}"`);
  }
  return dt.toMillis();
}

export function toUtcInstant(ms: number): Instant {
  const dt = DateTime.fromMillis(ms, { zone: 'utc' });
  if (!dt.isValid) {
    throw new DomainError('INVALID_INSTANT', `Invalid timestamp milliseconds: ${ms}`);
  }
  return dt.toISO()!;
}

export function addCalendarDays(date: ISODate, days: number): ISODate {
  const { year, month, day } = parseISODateStrict(date);
  const dt = DateTime.utc(year, month, day).plus({ days });
  return dt.toISODate()!;
}

export function diffCalendarDays(startDate: ISODate, endDate: ISODate): number {
  const s = parseISODateStrict(startDate);
  const e = parseISODateStrict(endDate);
  const startUtc = Date.UTC(s.year, s.month - 1, s.day);
  const endUtc = Date.UTC(e.year, e.month - 1, e.day);
  return Math.round((endUtc - startUtc) / 86_400_000);
}

export function getIsoWeekday(date: ISODate): IsoWeekday {
  const { year, month, day } = parseISODateStrict(date);
  const dt = DateTime.utc(year, month, day);
  return dt.weekday as IsoWeekday;
}

export interface LocalWallResolution {
  instant: Instant;
  millis: number;
  resolvedLocalDate: ISODate;
  resolvedLocalClock: LocalClock;
  resolvedOffsetMinutes: number;
  adjustment: DstAdjustmentKind;
  candidateOffsetsMinutes: readonly number[];
  gapMinutes?: number;
}

/**
 * Resolves a local calendar date + wall clock in an IANA zone according to ARCHITECTURE §4.3:
 * - Normal unambiguous local clock -> exact instant.
 * - Repeated local clock (fall-back fold) -> earlier occurrence (larger UTC offset).
 * - Nonexistent local clock (spring-forward gap) -> shift forward by exact transition gap.
 * - Invalid calendar date -> throws DomainError('INVALID_DATE').
 */
export function resolveLocalWallTime(
  localDate: ISODate,
  localStart: LocalClock,
  zone: IanaZone,
): LocalWallResolution {
  const { year, month, day } = parseISODateStrict(localDate);
  const { hour, minute } = parseLocalClockStrict(localStart);
  assertValidIanaZone(zone);

  const utcWallMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  // Sample offsets around the target wall time to find every active offset across any DST transition.
  const sampleOffsetsMs = [-18, -12, -6, -2, -1, 0, 1, 2, 6, 12, 18].map((h) => h * 3_600_000);
  const offsetSet = new Set<number>();
  for (const deltaMs of sampleOffsetsMs) {
    const sample = DateTime.fromMillis(utcWallMs + deltaMs, { zone });
    offsetSet.add(sample.offset);
  }

  // Test every distinct offset to find all real UTC instants that format to this exact wall time.
  const matchingInstants: Array<{ millis: number; offset: number }> = [];
  for (const offsetMin of offsetSet) {
    const candidateMs = utcWallMs - offsetMin * 60_000;
    const zoned = DateTime.fromMillis(candidateMs, { zone });
    if (
      zoned.year === year &&
      zoned.month === month &&
      zoned.day === day &&
      zoned.hour === hour &&
      zoned.minute === minute &&
      zoned.offset === offsetMin
    ) {
      matchingInstants.push({ millis: candidateMs, offset: offsetMin });
    }
  }

  matchingInstants.sort((a, b) => a.millis - b.millis);

  if (matchingInstants.length === 1) {
    const match = matchingInstants[0];
    return {
      instant: toUtcInstant(match.millis),
      millis: match.millis,
      resolvedLocalDate: localDate,
      resolvedLocalClock: localStart,
      resolvedOffsetMinutes: match.offset,
      adjustment: 'exact',
      candidateOffsetsMinutes: [match.offset],
    };
  }

  if (matchingInstants.length >= 2) {
    // Fall-back fold: pick the earlier occurrence per ARCHITECTURE §4.3.
    const earlier = matchingInstants[0];
    return {
      instant: toUtcInstant(earlier.millis),
      millis: earlier.millis,
      resolvedLocalDate: localDate,
      resolvedLocalClock: localStart,
      resolvedOffsetMinutes: earlier.offset,
      adjustment: 'ambiguous_earlier',
      candidateOffsetsMinutes: matchingInstants.map((m) => m.offset),
    };
  }

  // Spring-forward gap: find exact offset before and after the gap and shift forward by the gap.
  const beforeDt = DateTime.fromMillis(utcWallMs - 12 * 3_600_000, { zone });
  const afterDt = DateTime.fromMillis(utcWallMs + 12 * 3_600_000, { zone });
  const beforeOffset = beforeDt.offset;
  const afterOffset = afterDt.offset;
  const gapMinutes = Math.max(0, afterOffset - beforeOffset);

  // Shifted wall time = requested wall time + gapMinutes, evaluated at afterOffset:
  // (utcWallMs + (afterOffset - beforeOffset) * 60_000) - afterOffset * 60_000 = utcWallMs - beforeOffset * 60_000
  const shiftedMillis = utcWallMs - beforeOffset * 60_000;
  const shiftedZoned = DateTime.fromMillis(shiftedMillis, { zone });

  return {
    instant: toUtcInstant(shiftedMillis),
    millis: shiftedMillis,
    resolvedLocalDate: shiftedZoned.toISODate()!,
    resolvedLocalClock: shiftedZoned.toFormat('HH:mm'),
    resolvedOffsetMinutes: shiftedZoned.offset,
    adjustment: 'shifted_gap',
    candidateOffsetsMinutes: [],
    gapMinutes,
  };
}

/**
 * Validates schedule invariants:
 * - timed: explicit UTC/offset instants, start < end (strictly positive duration), valid displayZone.
 * - allDay: valid Gregorian dates, startDate < endDateExclusive, valid zone.
 */
export function validateSchedule(schedule: Schedule): void {
  if (schedule.kind === 'timed') {
    assertValidIanaZone(schedule.displayZone);
    const startMs = parseInstantStrict(schedule.start);
    const endMs = parseInstantStrict(schedule.end);
    if (endMs <= startMs) {
      throw new DomainError(
        'INVALID_INTERVAL',
        `Timed schedule end (${schedule.end}) must be strictly after start (${schedule.start}).`,
      );
    }
    return;
  }

  assertValidIanaZone(schedule.zone);
  parseISODateStrict(schedule.startDate);
  parseISODateStrict(schedule.endDateExclusive);
  if (diffCalendarDays(schedule.startDate, schedule.endDateExclusive) <= 0) {
    throw new DomainError(
      'INVALID_INTERVAL',
      `All-day endDateExclusive (${schedule.endDateExclusive}) must be after startDate (${schedule.startDate}).`,
    );
  }
}

/**
 * Computes the half-open effective interval [start, end) in UTC milliseconds.
 * For all-day schedules, resolves local midnight in schedule.zone (never UTC midnight).
 */
export function scheduleToEffectiveInterval(schedule: Schedule): EffectiveInterval {
  validateSchedule(schedule);

  if (schedule.kind === 'timed') {
    const startMs = parseInstantStrict(schedule.start);
    const endMs = parseInstantStrict(schedule.end);
    return {
      startMs,
      endMs,
      start: toUtcInstant(startMs),
      end: toUtcInstant(endMs),
    };
  }

  const startRes = resolveLocalWallTime(schedule.startDate, '00:00', schedule.zone);
  const endRes = resolveLocalWallTime(schedule.endDateExclusive, '00:00', schedule.zone);
  return {
    startMs: startRes.millis,
    endMs: endRes.millis,
    start: startRes.instant,
    end: endRes.instant,
  };
}

/**
 * Half-open interval overlap check: [a.start, a.end) ∩ [b.start, b.end) ≠ ∅.
 * Adjacent intervals (a.end === b.start) do NOT overlap (ARCHITECTURE §3).
 */
export function intervalsOverlap(a: Pick<EffectiveInterval, 'startMs' | 'endMs'>, b: Pick<EffectiveInterval, 'startMs' | 'endMs'>): boolean {
  if (a.endMs <= a.startMs || b.endMs <= b.startMs) {
    throw new DomainError('INVALID_INTERVAL', 'Half-open intervals must have strictly positive duration.');
  }
  return a.startMs < b.endMs && b.startMs < a.endMs;
}

export function schedulesOverlap(a: Schedule, b: Schedule): boolean {
  return intervalsOverlap(scheduleToEffectiveInterval(a), scheduleToEffectiveInterval(b));
}

/**
 * Returns the local calendar window [00:00 of localDate, 00:00 of localDate + 1 day) in zone.
 */
export function localDayWindow(localDate: ISODate, zone: IanaZone): EffectiveInterval {
  const nextDate = addCalendarDays(localDate, 1);
  return scheduleToEffectiveInterval({
    kind: 'allDay',
    startDate: localDate,
    endDateExclusive: nextDate,
    zone,
  });
}

/**
 * Formats an instant as local date/time parts in a target display zone without mutating the source schedule.
 */
export function formatInstantInZone(
  instant: Instant,
  displayZone: IanaZone,
): { localDate: ISODate; localClock: LocalClock; offsetMinutes: number } {
  assertValidIanaZone(displayZone);
  const ms = parseInstantStrict(instant);
  const dt = DateTime.fromMillis(ms, { zone: displayZone });
  return {
    localDate: dt.toISODate()!,
    localClock: dt.toFormat('HH:mm'),
    offsetMinutes: dt.offset,
  };
}

/**
 * Builds and validates a timed Schedule from explicit local start/end dates & 24-hour clocks.
 * Supports overnight blocks cleanly (e.g. 2026-11-26 23:30 -> 2026-11-27 00:30).
 */
export function createTimedSchedule(
  startDate: ISODate,
  startClock: LocalClock,
  endDate: ISODate,
  endClock: LocalClock,
  displayZone: IanaZone,
): Extract<Schedule, { kind: 'timed' }> {
  assertValidIanaZone(displayZone);
  const startRes = resolveLocalWallTime(startDate, startClock, displayZone);
  const endRes = resolveLocalWallTime(endDate, endClock, displayZone);
  const schedule: Extract<Schedule, { kind: 'timed' }> = {
    kind: 'timed',
    start: startRes.instant,
    end: endRes.instant,
    displayZone,
  };
  validateSchedule(schedule);
  return schedule;
}

/**
 * Builds and validates an all-day Schedule spanning `dayCount` Gregorian days (default 1).
 */
export function createAllDaySchedule(
  startDate: ISODate,
  dayCount: number,
  zone: IanaZone,
): Extract<Schedule, { kind: 'allDay' }> {
  assertValidIanaZone(zone);
  parseISODateStrict(startDate);
  if (!Number.isInteger(dayCount) || dayCount < 1) {
    throw new DomainError('INVALID_DURATION', `All-day span must be at least 1 day, got ${dayCount}.`);
  }
  const schedule: Extract<Schedule, { kind: 'allDay' }> = {
    kind: 'allDay',
    startDate,
    endDateExclusive: addCalendarDays(startDate, dayCount),
    zone,
  };
  validateSchedule(schedule);
  return schedule;
}

