import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyUntouchedCategoryDuration,
  computeDurationMinutesBetween,
  computeEndFromStartAndDuration,
  computeGapEditorDefaults,
  computeInitialTimedDefaults,
  deriveDayTimeline,
} from './timeline';
import { createAllDaySchedule, createTimedSchedule } from './time';
import { CURRENT_SCHEMA_VERSION, type Activity, type IanaZone, type ISODate } from './types';

function makeTimedActivity(params: {
  id: string;
  title?: string;
  startDate: ISODate;
  startClock: string;
  endDate?: ISODate;
  endClock: string;
  zone?: IanaZone;
  completion?: Activity['completion'];
}): Activity {
  const zone = params.zone ?? 'Asia/Bangkok';
  return {
    id: params.id,
    workspaceId: 'ws-test',
    title: params.title ?? params.id,
    schedule: createTimedSchedule(
      params.startDate,
      params.startClock,
      params.endDate ?? params.startDate,
      params.endClock,
      zone,
    ),
    busy: true,
    completion: params.completion ?? 'planned',
    reminder: { enabled: false, offsetMinutes: 15 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

function makeAllDayActivity(params: {
  id: string;
  startDate: ISODate;
  days?: number;
  zone?: IanaZone;
}): Activity {
  const zone = params.zone ?? 'Asia/Bangkok';
  return {
    id: params.id,
    workspaceId: 'ws-test',
    title: params.id,
    schedule: createAllDaySchedule(params.startDate, params.days ?? 1, zone),
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
}

test('Empty day produces one full-day gap (00:00–24:00, 1440 min) and informational all-day items do not consume timed slots', () => {
  const allDay = makeAllDayActivity({ id: 'holiday', startDate: '2026-11-26' });
  const result = deriveDayTimeline([allDay], '2026-11-26', 'Asia/Bangkok');

  assert.equal(result.allDayItems.length, 1);
  assert.equal(result.timedItems.length, 0);
  assert.equal(result.gaps.length, 1);
  assert.equal(result.gaps[0].startClock, '00:00');
  assert.equal(result.gaps[0].endClock, '24:00');
  assert.equal(result.gaps[0].endsAtDayBoundary, true);
  assert.equal(result.gaps[0].durationMinutes, 1440);
  assert.equal(result.gaps[0].canSchedule, true);
  assert.equal(result.entries.length, 1);
  assert.equal(result.entries[0].kind, 'gap');
});

test('Leading, intermediate, trailing gaps and adjacent blocks (no zero-minute gap between adjacent items)', () => {
  const a1 = makeTimedActivity({ id: 'a1', startDate: '2026-11-26', startClock: '09:00', endClock: '10:00' });
  const a2 = makeTimedActivity({ id: 'a2', startDate: '2026-11-26', startClock: '10:00', endClock: '11:30' });
  const a3 = makeTimedActivity({ id: 'a3', startDate: '2026-11-26', startClock: '14:00', endClock: '15:15' });

  const result = deriveDayTimeline([a3, a1, a2], '2026-11-26', 'Asia/Bangkok');

  // Adjacent blocks a1 and a2 do NOT overlap
  assert.equal(result.overlappingIds.size, 0);

  // Gaps: 00:00–09:00 (540m), 11:30–14:00 (150m), 15:15–24:00 (525m)
  assert.equal(result.gaps.length, 3);
  assert.deepEqual(
    result.gaps.map((g) => [g.startClock, g.endClock, g.durationMinutes]),
    [
      ['00:00', '09:00', 540],
      ['11:30', '14:00', 150],
      ['15:15', '24:00', 525],
    ],
  );

  // Chronological entries: gap, a1, a2, gap, a3, gap
  assert.deepEqual(
    result.entries.map((e) => (e.kind === 'gap' ? `gap:${e.gap.startClock}-${e.gap.endClock}` : `act:${e.activity.id}`)),
    ['gap:00:00-09:00', 'act:a1', 'act:a2', 'gap:11:30-14:00', 'act:a3', 'gap:15:15-24:00'],
  );
});

test('Nested and overlapping blocks merge for gap complement without mutating or hiding underlying activities', () => {
  const outer = makeTimedActivity({ id: 'outer', startDate: '2026-11-26', startClock: '09:00', endClock: '12:00' });
  const nested = makeTimedActivity({ id: 'nested', startDate: '2026-11-26', startClock: '10:00', endClock: '10:30' });
  const partial = makeTimedActivity({ id: 'partial', startDate: '2026-11-26', startClock: '11:30', endClock: '13:00' });

  const result = deriveDayTimeline([partial, nested, outer], '2026-11-26', 'Asia/Bangkok');

  // All 3 activities preserved individually and flagged accurately
  assert.deepEqual(
    result.timedItems.map((a) => a.id),
    ['outer', 'nested', 'partial'],
  );
  assert.equal(result.overlappingIds.has('outer'), true);
  assert.equal(result.overlappingIds.has('nested'), true);
  assert.equal(result.overlappingIds.has('partial'), true);

  // Merged occupied range is 09:00–13:00 => gaps are 00:00–09:00 and 13:00–24:00
  assert.deepEqual(
    result.gaps.map((g) => [g.startClock, g.endClock, g.durationMinutes]),
    [
      ['00:00', '09:00', 540],
      ['13:00', '24:00', 660],
    ],
  );
  assert.deepEqual(
    result.entries.map((e) => (e.kind === 'gap' ? `gap:${e.gap.startClock}` : `act:${e.activity.id}`)),
    ['gap:00:00', 'act:outer', 'act:nested', 'act:partial', 'gap:13:00'],
  );
});

test('Completed blocks still occupy time; skipped blocks do not', () => {
  const doneBlock = makeTimedActivity({
    id: 'done-morning',
    startDate: '2026-11-26',
    startClock: '08:00',
    endClock: '09:00',
    completion: 'done',
  });
  const skippedBlock = makeTimedActivity({
    id: 'skipped-noon',
    startDate: '2026-11-26',
    startClock: '12:00',
    endClock: '13:00',
    completion: 'skipped',
  });

  const result = deriveDayTimeline([doneBlock, skippedBlock], '2026-11-26', 'Asia/Bangkok');

  assert.deepEqual(result.timedItems.map((a) => a.id), ['done-morning']);
  assert.deepEqual(
    result.gaps.map((g) => [g.startClock, g.endClock, g.durationMinutes]),
    [
      ['00:00', '08:00', 480],
      ['09:00', '24:00', 900],
    ],
  );
});

test('Overnight blocks clip cleanly on both start day and next day; multi-day span fills whole middle day', () => {
  const overnight = makeTimedActivity({
    id: 'late-shift',
    startDate: '2026-11-26',
    startClock: '23:30',
    endDate: '2026-11-27',
    endClock: '01:30',
  });

  const day1 = deriveDayTimeline([overnight], '2026-11-26', 'Asia/Bangkok');
  assert.deepEqual(
    day1.gaps.map((g) => [g.startClock, g.endClock, g.durationMinutes]),
    [['00:00', '23:30', 1410]],
  );

  const day2 = deriveDayTimeline([overnight], '2026-11-27', 'Asia/Bangkok');
  assert.deepEqual(
    day2.gaps.map((g) => [g.startClock, g.endClock, g.durationMinutes]),
    [['01:30', '24:00', 1350]],
  );

  // Spanning 3 days completely covers middle day -> 0 gaps
  const multiDay = makeTimedActivity({
    id: 'retreat',
    startDate: '2026-11-25',
    startClock: '12:00',
    endDate: '2026-11-27',
    endClock: '12:00',
  });
  const middle = deriveDayTimeline([multiDay], '2026-11-26', 'Asia/Bangkok');
  assert.equal(middle.timedItems.length, 1);
  assert.equal(middle.gaps.length, 0);
});

test('DST boundaries use actual local day length: America/New_York 2026-03-08 is 23h (1380m) and 2026-11-01 is 25h (1500m)', () => {
  const springEmpty = deriveDayTimeline([], '2026-03-08', 'America/New_York');
  assert.equal(springEmpty.dayDurationMinutes, 1380);
  assert.equal(springEmpty.gaps.length, 1);
  assert.equal(springEmpty.gaps[0].startClock, '00:00');
  assert.equal(springEmpty.gaps[0].endClock, '24:00');
  assert.equal(springEmpty.gaps[0].durationMinutes, 1380);

  // Block from 01:00 EST to 04:00 EDT spans 2 elapsed hours (because 02:00–03:00 doesn't exist)
  const acrossGap = makeTimedActivity({
    id: 'spring-block',
    startDate: '2026-03-08',
    startClock: '01:00',
    endClock: '04:00',
    zone: 'America/New_York',
  });
  const springWithBlock = deriveDayTimeline([acrossGap], '2026-03-08', 'America/New_York');
  assert.deepEqual(
    springWithBlock.gaps.map((g) => [g.startClock, g.endClock, g.durationMinutes]),
    [
      ['00:00', '01:00', 60],
      ['04:00', '24:00', 1200],
    ],
  );
  // Total = 60 + 120 (block) + 1200 = 1380 min
  assert.equal(60 + 120 + 1200, springWithBlock.dayDurationMinutes);

  const fallEmpty = deriveDayTimeline([], '2026-11-01', 'America/New_York');
  assert.equal(fallEmpty.dayDurationMinutes, 1500);
  assert.equal(fallEmpty.gaps[0].durationMinutes, 1500);
});

test('Selecting a short gap caps default duration and untouched category default to fit gap without overlap; sub-minute gap rejected safely', () => {
  const a1 = makeTimedActivity({ id: 'a1', startDate: '2026-11-26', startClock: '09:00', endClock: '10:00' });
  const a2 = makeTimedActivity({ id: 'a2', startDate: '2026-11-26', startClock: '10:20', endClock: '11:00' });

  const timeline = deriveDayTimeline([a1, a2], '2026-11-26', 'Asia/Bangkok');
  const shortGap = timeline.gaps[1]; // 10:00–10:20 (20 min)
  assert.equal(shortGap.durationMinutes, 20);

  const defaults = computeGapEditorDefaults(shortGap, 30);
  assert.equal(defaults.canSchedule, true);
  if (defaults.canSchedule) {
    assert.equal(defaults.startClock, '10:00');
    assert.equal(defaults.endClock, '10:20');
    assert.equal(defaults.durationMinutes, 20);
    assert.equal(defaults.maxGapMinutes, 20);
    // Untouched 60-minute category default also caps to 20 min
    assert.equal(applyUntouchedCategoryDuration(60, defaults.maxGapMinutes), 20);
    // Untouched 15-minute category default remains 15 min
    assert.equal(applyUntouchedCategoryDuration(15, defaults.maxGapMinutes), 15);
  }

  // Long gap uses 30-min default
  const longGap = timeline.gaps[0]; // 00:00–09:00 (540 min)
  const longDefaults = computeGapEditorDefaults(longGap, 30);
  assert.equal(longDefaults.canSchedule, true);
  if (longDefaults.canSchedule) {
    assert.equal(longDefaults.startClock, '00:00');
    assert.equal(longDefaults.endClock, '00:30');
    assert.equal(longDefaults.durationMinutes, 30);
  }

  // Sub-minute gap (30 seconds between timestamps) cannot produce an invalid draft
  const subMinA: Activity = {
    id: 'sub-a',
    workspaceId: 'ws-test',
    title: 'A',
    schedule: {
      kind: 'timed',
      start: '2026-11-26T02:00:00.000Z',
      end: '2026-11-26T02:30:00.000Z',
      displayZone: 'Asia/Bangkok',
    },
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const subMinB: Activity = {
    id: 'sub-b',
    workspaceId: 'ws-test',
    title: 'B',
    schedule: {
      kind: 'timed',
      start: '2026-11-26T02:30:30.000Z',
      end: '2026-11-26T03:00:00.000Z',
      displayZone: 'Asia/Bangkok',
    },
    busy: true,
    completion: 'planned',
    reminder: { enabled: false, offsetMinutes: 0 },
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  const subTimeline = deriveDayTimeline([subMinA, subMinB], '2026-11-26', 'Asia/Bangkok');
  const tinyGap = subTimeline.gaps[1];
  assert.equal(tinyGap.durationMinutes, 0.5);
  assert.equal(tinyGap.canSchedule, false);
  const tinyDefaults = computeGapEditorDefaults(tinyGap);
  assert.equal(tinyDefaults.canSchedule, false);
});

test('Synchronized start + duration <-> end helpers handle overnight and DST elapsed duration cleanly', () => {
  // Overnight rollover: 23:45 + 45 min => next day 00:30
  const ov = computeEndFromStartAndDuration('2026-11-26', '23:45', 45, 'Asia/Bangkok');
  assert.equal(ov.endDate, '2026-11-27');
  assert.equal(ov.endClock, '00:30');
  assert.equal(
    computeDurationMinutesBetween('2026-11-26', '23:45', '2026-11-27', '00:30', 'Asia/Bangkok'),
    45,
  );

  // Spring-forward DST: 01:30 EST + 60 min elapsed => 03:30 EDT (same calendar day)
  const dst = computeEndFromStartAndDuration('2026-03-08', '01:30', 60, 'America/New_York');
  assert.equal(dst.endDate, '2026-03-08');
  assert.equal(dst.endClock, '03:30');
  assert.equal(
    computeDurationMinutesBetween('2026-03-08', '01:30', '2026-03-08', '03:30', 'America/New_York'),
    60,
  );

  // Initial defaults use 30 min fallback
  const initNonToday = computeInitialTimedDefaults('2026-11-27', '2026-11-26', 'Asia/Bangkok');
  assert.equal(initNonToday.startClock, '09:00');
  assert.equal(initNonToday.endClock, '09:30');
  assert.equal(initNonToday.durationMinutes, 30);
});
