/**
 * Explicitly labeled synthetic demonstration workspace for the P0 Today shell.
 * Separate resettable demo scope — never presented as a user's saved schedule.
 * Contains zero real personal schedules, contacts, tokens, or external credentials.
 */

import { addCalendarDays, resolveLocalWallTime, toUtcInstant } from './time';
import { buildOccurrenceKey, moveSingleOccurrence } from './recurrence';
import type { PlannerRepository } from './repositories';
import {
  CURRENT_SCHEMA_VERSION,
  type Activity,
  type Category,
  type IanaZone,
  type ISODate,
  type OccurrenceException,
  type RoutineSeries,
  type Task,
  type Workspace,
} from './types';

export const DEMO_WORKSPACE_ID = 'demo-workspace-p0' as const;
export const DEMO_DEFAULT_ZONE: IanaZone = 'Asia/Bangkok';
/** Fixed synthetic anchor date matching the specification baseline (2026-11-26, Thursday). */
export const DEMO_ANCHOR_DATE: ISODate = '2026-11-26';

export interface SyntheticDemoBundle {
  workspace: Workspace;
  categories: Category[];
  activities: Activity[];
  tasks: Task[];
  series: RoutineSeries[];
  exceptions: OccurrenceException[];
}

function timedOnDate(
  date: ISODate,
  localStart: string,
  durationMinutes: number,
  zone: IanaZone,
): { kind: 'timed'; start: string; end: string; displayZone: IanaZone } {
  const startRes = resolveLocalWallTime(date, localStart, zone);
  return {
    kind: 'timed',
    start: startRes.instant,
    end: toUtcInstant(startRes.millis + durationMinutes * 60_000),
    displayZone: zone,
  };
}

export function createSyntheticDemoBundle(
  anchorDate: ISODate = DEMO_ANCHOR_DATE,
  zone: IanaZone = DEMO_DEFAULT_ZONE,
): SyntheticDemoBundle {
  const tomorrow = addCalendarDays(anchorDate, 1);
  const dayAfter = addCalendarDays(anchorDate, 2);
  const previousDay = addCalendarDays(anchorDate, -1);

  const workspace: Workspace = {
    id: DEMO_WORKSPACE_ID,
    kind: 'demo',
    label: 'Demo Scope (P0 Synthetic)',
    cloudSyncOptedIn: false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  const categories: Category[] = [
    {
      id: 'demo-cat-focus',
      workspaceId: DEMO_WORKSPACE_ID,
      label: 'โฟกัสงาน',
      colorToken: 'blue',
      icon: 'briefcase',
      defaultDurationMinutes: 90,
      defaultReminder: { enabled: true, offsetMinutes: 10 },
      sharingSuggestion: { suggestedVisibility: 'private', suggestedOpenToJoin: false },
      archived: false,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-cat-move',
      workspaceId: DEMO_WORKSPACE_ID,
      label: 'ออกกำลังกาย',
      colorToken: 'orange',
      icon: 'activity',
      defaultDurationMinutes: 60,
      defaultReminder: { enabled: true, offsetMinutes: 15 },
      sharingSuggestion: { suggestedVisibility: 'permittedDetail', suggestedOpenToJoin: true },
      archived: false,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-cat-rest',
      workspaceId: DEMO_WORKSPACE_ID,
      label: 'พักผ่อน',
      colorToken: 'lime',
      icon: 'coffee',
      defaultDurationMinutes: 45,
      defaultReminder: { enabled: false, offsetMinutes: 0 },
      sharingSuggestion: { suggestedVisibility: 'private', suggestedOpenToJoin: false },
      archived: false,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-cat-errand',
      workspaceId: DEMO_WORKSPACE_ID,
      label: 'ธุระส่วนตัว',
      colorToken: 'brown',
      icon: 'bookmark',
      defaultDurationMinutes: 60,
      defaultReminder: { enabled: false, offsetMinutes: 0 },
      sharingSuggestion: { suggestedVisibility: 'private', suggestedOpenToJoin: false },
      archived: false,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  ];

  const activities: Activity[] = [
    {
      id: 'demo-act-allday',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'ตัวอย่าง: งานตลอดวัน (ไม่เลื่อนตาม UTC)',
      schedule: {
        kind: 'allDay',
        startDate: anchorDate,
        endDateExclusive: tomorrow,
        zone,
      },
      categoryId: 'demo-cat-errand',
      categoryLabelSnapshot: 'ธุระส่วนตัว',
      categoryColorSnapshot: 'brown',
      busy: false,
      completion: 'planned',
      reminder: { enabled: false, offsetMinutes: 0 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-morning-focus',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'วางแผนงานสัปดาห์นี้ (ตัวอย่าง)',
      schedule: timedOnDate(anchorDate, '09:00', 90, zone),
      categoryId: 'demo-cat-focus',
      categoryLabelSnapshot: 'โฟกัสงาน',
      categoryColorSnapshot: 'blue',
      privateNotes: 'บันทึกส่วนตัวจำลอง — ไม่มีการส่งออกหรืออัปโหลด',
      busy: true,
      completion: 'done',
      reminder: { enabled: true, offsetMinutes: 10 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-adjacent-break',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'พักดื่มกาแฟ (ช่วงติดกัน 10:30–11:00 ไม่ถือว่าชนกัน)',
      schedule: timedOnDate(anchorDate, '10:30', 30, zone),
      categoryId: 'demo-cat-rest',
      categoryLabelSnapshot: 'พักผ่อน',
      categoryColorSnapshot: 'lime',
      busy: false,
      completion: 'planned',
      reminder: { enabled: false, offsetMinutes: 0 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-overlap-a',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'อ่านหนังสือเตรียมพรีเซนต์ (ตัวอย่างเวลาซ้อน)',
      schedule: timedOnDate(anchorDate, '14:00', 60, zone),
      categoryId: 'demo-cat-focus',
      categoryLabelSnapshot: 'โฟกัสงาน',
      categoryColorSnapshot: 'blue',
      busy: true,
      completion: 'planned',
      reminder: { enabled: false, offsetMinutes: 0 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-overlap-b',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'คุยสรุปทริปสั้น ๆ (ซ้อน 14:30–15:15)',
      schedule: timedOnDate(anchorDate, '14:30', 45, zone),
      categoryId: 'demo-cat-errand',
      categoryLabelSnapshot: 'ธุระส่วนตัว',
      categoryColorSnapshot: 'brown',
      busy: true,
      completion: 'planned',
      reminder: { enabled: true, offsetMinutes: 5 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-overnight',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'อ่านนิยายก่อนนอน (ตัวอย่างข้ามเที่ยงคืน 23:30–00:30)',
      schedule: timedOnDate(anchorDate, '23:30', 60, zone),
      categoryId: 'demo-cat-rest',
      categoryLabelSnapshot: 'พักผ่อน',
      categoryColorSnapshot: 'lime',
      busy: false,
      completion: 'planned',
      reminder: { enabled: false, offsetMinutes: 0 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-tomorrow-run',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'วิ่งสวนลุมตอนเช้า (ตัวอย่างวันพรุ่งนี้)',
      schedule: timedOnDate(tomorrow, '07:00', 60, zone),
      categoryId: 'demo-cat-move',
      categoryLabelSnapshot: 'ออกกำลังกาย',
      categoryColorSnapshot: 'orange',
      busy: true,
      completion: 'planned',
      reminder: { enabled: true, offsetMinutes: 15 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-act-day-after-market',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'เดินตลาดนัดช่วงบ่าย (ตัวอย่างวันถัดไป)',
      schedule: timedOnDate(dayAfter, '16:00', 90, zone),
      categoryId: 'demo-cat-rest',
      categoryLabelSnapshot: 'พักผ่อน',
      categoryColorSnapshot: 'lime',
      busy: false,
      completion: 'planned',
      reminder: { enabled: false, offsetMinutes: 0 },
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  ];

  // Weekly routine (Wednesdays) with one moved occurrence from yesterday (Wed) -> today (Thu),
  // demonstrating effective-interval lookup while preserving original Wednesday occurrence identity.
  const weeklyWorkoutSeries: RoutineSeries = {
    id: 'demo-series-workout',
    workspaceId: DEMO_WORKSPACE_ID,
    slotId: 'slot-evening-workout',
    contentSnapshot: {
      title: 'ยืดเหยียดและเวทเทรนนิ่ง (รูทีนตัวอย่าง)',
      categoryId: 'demo-cat-move',
      categoryLabel: 'ออกกำลังกาย',
      categoryColorToken: 'orange',
      busy: true,
      reminder: { enabled: true, offsetMinutes: 15 },
    },
    startLocalDate: addCalendarDays(anchorDate, -14),
    localStart: '18:30',
    zone,
    durationMinutes: 60,
    repeat: {
      frequency: 'weekly',
      interval: 1,
      weekdays: [3], // ISO Wednesday
    },
    revision: 0,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  // Move Wednesday's occurrence (previousDay = 2026-11-25) to Today (2026-11-26 19:00-20:00)
  const movedWorkoutException = moveSingleOccurrence({
    id: 'demo-ex-moved-wed',
    series: weeklyWorkoutSeries,
    originalLocalDate: previousDay,
    newSchedule: timedOnDate(anchorDate, '19:00', 60, zone),
    now: '2026-11-25T10:00:00.000Z',
  });

  // Confirm occurrence key stays anchored to Wednesday's original slot
  const expectedKey = buildOccurrenceKey({
    seriesId: weeklyWorkoutSeries.id,
    slotId: weeklyWorkoutSeries.slotId,
    originalLocalDate: previousDay,
    originalLocalStart: '18:30',
  });
  if (movedWorkoutException.occurrenceKey !== expectedKey) {
    throw new Error('Demo fixture invariant violation: occurrence key changed on move.');
  }

  const tasks: Task[] = [
    {
      id: 'demo-task-1',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'เตรียมรองเท้าวิ่งและขวดน้ำ (งานที่ยังไม่ลงเวลา)',
      dueDate: anchorDate,
      completed: false,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
    {
      id: 'demo-task-2',
      workspaceId: DEMO_WORKSPACE_ID,
      title: 'เช็กตารางสัปดาห์นี้เรียบร้อย',
      completed: true,
      linkedActivityId: 'demo-act-morning-focus',
      schemaVersion: CURRENT_SCHEMA_VERSION,
    },
  ];

  return {
    workspace,
    categories,
    activities,
    tasks,
    series: [weeklyWorkoutSeries],
    exceptions: [movedWorkoutException],
  };
}

export async function seedSyntheticDemoRepository(
  repo: PlannerRepository,
  anchorDate: ISODate = DEMO_ANCHOR_DATE,
  zone: IanaZone = DEMO_DEFAULT_ZONE,
): Promise<SyntheticDemoBundle> {
  const bundle = createSyntheticDemoBundle(anchorDate, zone);
  await repo.clearWorkspace(DEMO_WORKSPACE_ID);
  await repo.saveWorkspace(bundle.workspace);
  for (const cat of bundle.categories) {
    await repo.saveCategory(cat);
  }
  await repo.saveActivitiesBatch(bundle.activities);
  for (const task of bundle.tasks) {
    await repo.saveTask(task);
  }
  for (const ser of bundle.series) {
    await repo.saveRoutineSeries(ser);
  }
  for (const ex of bundle.exceptions) {
    await repo.saveOccurrenceException(ex);
  }
  return bundle;
}
